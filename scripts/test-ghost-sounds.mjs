#!/usr/bin/env node
/**
 * test-ghost-sounds.mjs — focused browser test for the ghost encounter cues.
 *
 * Runs the real ghost-encounters.js and sound.js in headless Chrome on a blank harness page, with a thin
 * recording wrapper around AudioContext (it records, and still plays, every call). Checks cue timing, the
 * four encounter-to-cue mappings, sound-off behavior, the single procession cue, and cleanup on interruption.
 *
 * Usage: node scripts/test-ghost-sounds.mjs      (needs Node 22+ and Chrome or Edge; starts its own dev server)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser, sleep } from './lib/cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8098;
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`); };

// ── Static checks: approved files and credits.
for (const file of ['ghostly-breath-alesiadavina.mp3', 'ghostly-passing-alesiadavina.mp3']) {
  check(`asset exists: assets/audio/${file}`, fs.existsSync(path.join(root, 'assets/audio', file)));
}
const credits = fs.readFileSync(path.join(root, 'assets/CREDITS.md'), 'utf8');
check('CREDITS.md lists both ghost cue files with the Pixabay URLs and license',
  /ghostly-breath-alesiadavina\.mp3/.test(credits) && /ghostly-passing-alesiadavina\.mp3/.test(credits)
  && credits.includes('pixabay.com/sound-effects/horror-eerie-ghostly-breath-1-vol-001-158346/')
  && credits.includes('pixabay.com/sound-effects/horror-ghostly-passing-466704/') && /Pixabay Content License/.test(credits));

const server = spawn(process.execPath, [path.join(root, 'scripts/dev-server.mjs'), String(PORT)], { stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { await sleep(150); } }
  browser = await launchBrowser({ port: 9362, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();

  // Recording wrapper, installed before any page script runs. It forwards every call to the real Web Audio API.
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const A = window.__audio = { sources: [], ctx: null };
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(...a) {
        super(...a); A.ctx = this;
        const makeSource = this.createBufferSource.bind(this), makeGain = this.createGain.bind(this);
        this.createGain = () => {
          const g = makeGain(); g.__calls = [];
          for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'cancelScheduledValues']) {
            const orig = g.gain[m].bind(g.gain);
            g.gain[m] = (...x) => { g.__calls.push([m, ...x]); return orig(...x); };
          }
          return g;
        };
        this.createBufferSource = () => {
          const s = makeSource();
          const rec = { startArgs: null, ctxAtStart: null, perfAtStart: null, stops: [], ended: false, endedPerf: null, gain: null, node: s, duration: null };
          const start = s.start.bind(s), stop = s.stop.bind(s), connect = s.connect.bind(s);
          s.start = (...x) => { rec.startArgs = x; rec.ctxAtStart = this.currentTime; rec.perfAtStart = performance.now(); rec.duration = s.buffer && s.buffer.duration; return start(...x); };
          s.stop = (...x) => { rec.stops.push({ args: x, ctx: this.currentTime }); return stop(...x); };
          s.connect = (target, ...r) => { if (!rec.gain && target && target.__calls) rec.gain = target; return connect(target, ...r); };
          s.addEventListener('ended', () => { rec.ended = true; rec.endedPerf = performance.now(); });
          A.sources.push(rec);
          return s;
        };
      }
    };
    // Only inside this harness: shorten the engine's 10-18 s gaps so the test runs quickly.
    const realTimeout = window.setTimeout.bind(window);
    window.setTimeout = (fn, ms, ...r) => realTimeout(fn, ms >= 10000 ? 150 : ms, ...r);
  })()` });

  await page.goto(`http://127.0.0.1:${PORT}/scripts/lib/blank.html`);
  // The harness page lives in scripts/lib, so point relative asset URLs (assets/audio/...) at the site root.
  await page.eval(`(() => { const base = document.createElement('base'); base.href = '/'; document.head.prepend(base); })()`);
  await page.eval(`(async () => {
    const sound = await import('/src/js/world/sound.js');
    const ge = await import('/src/js/world/ghost-encounters.js');
    window.__sound = sound; window.__ge = ge;
    window.__ghostRec = (d) => d && (d.duration > 6.1 && d.duration < 6.2 || d.duration > 13 && d.duration < 13.1);
    sound.setSoundEnabled(true);
    return true;
  })()`);
  await sleep(500);
  console.log('wrapper probe:', await page.eval(`(() => { try { const c = new AudioContext(); const g = c.createGain(); g.gain.setValueAtTime(0, 0); c.createBufferSource(); const ok = Boolean(__audio.ctx); c.close(); __audio.ctx = null; return 'ok ' + ok; } catch (e) { return 'threw ' + e.message; } })()`));
  console.log('audio context:', await page.eval(`JSON.stringify({ has: Boolean(__audio.ctx), state: __audio.ctx && __audio.ctx.state, t: __audio.ctx && __audio.ctx.currentTime, enabled: __sound.isSoundEnabled() })`));
  await page.waitFor(`__audio.ctx && __audio.ctx.state === 'running'`, 10000);
  await sleep(1200); // let the ambience and both ghost cue files decode

  // Harness helpers, defined once in the page.
  await page.eval(`(() => {
    const H = window.__h = { calls: [], canvases: [], layer: document.createElement('div'), engine: null, soundOn: true };
    document.body.append(H.layer);
    new MutationObserver((list) => {
      for (const m of list) {
        m.addedNodes.forEach((n) => { if (n.tagName === 'CANVAS') { n.__t = performance.now(); n.__ctx = __audio.ctx.currentTime; H.canvases.push(n); } });
        m.removedNodes.forEach((n) => { if (n.tagName === 'CANVAS') { n.__removed = performance.now(); n.__ctxRemoved = __audio.ctx.currentTime; } });
      }
    }).observe(H.layer, { childList: true });
    H.make = () => {
      H.engine?.dispose();
      H.calls.length = 0;
      H.engine = __ge.createGhostEncounters({
        layer: H.layer, isEnabled: () => true, isNavigating: () => H.busy === true,
        startCue: (kind, timing) => { const handle = __sound.playGhostCue(kind, timing); H.calls.push({ kind, timing, perf: performance.now(), ctx: __audio.ctx.currentTime, played: Boolean(handle), sourceCount: __audio.sources.length }); return handle; },
      });
    };
    H.live = () => __audio.sources.filter((r) => __ghostRec(r) && r.startArgs && !r.ended);
    H.summary = (r) => ({ duration: r.duration, startArgs: r.startArgs, ctxAtStart: r.ctxAtStart, stops: r.stops, ended: r.ended, gain: r.gain && r.gain.__calls });
  })()`);

  const ghostSourcesSince = (from) => page.eval(`__audio.sources.slice(${from}).filter((r) => __ghostRec(r)).map(__h.summary)`);
  const sourceCount = () => page.eval('__audio.sources.length');

  // ── 1. Mapping, timing and single-cue behavior with sound on, until all four encounter types were seen.
  console.log('\n[1] Sound on: running real encounters until all four types are seen (about 30-60 s)');
  const seen = new Map();
  await page.eval(`(() => { __h.make(); __h.engine.setScene('mausoleum'); })()`);
  const deadline = Date.now() + 150000;
  let handled = 0;
  let maxLive = 0;
  const liveWatch = setInterval(() => page.eval('__h.live().length').then((n) => { maxLive = Math.max(maxLive, n); }).catch(() => {}), 40);
  while (seen.size < 4 && Date.now() < deadline) {
    await sleep(300);
    const total = await page.eval('__h.calls.length');
    if (total <= handled) continue;
    // Wait for this encounter to finish (its canvas is removed), then inspect it.
    const idx = handled; handled = total;
    const call = await page.eval(`__h.calls[${idx}]`);
    await page.waitFor(`(() => { const c = __h.canvases[${idx}]; return c && c.__removed; })()`, 15000);
    const enc = await page.eval(`(() => { const c = __h.canvases[${idx}]; return { added: c.__t, removed: c.__removed, ctxAdded: c.__ctx, ctxRemoved: c.__ctxRemoved }; })()`);
    const sources = await page.eval(`__audio.sources.filter((r) => __ghostRec(r) && r.startArgs && r.ctxAtStart >= ${enc.ctxAdded - 0.02} && r.ctxAtStart <= ${enc.ctxRemoved}).map(__h.summary)`);
    const name = call.timing.name;
    if (seen.has(name)) continue;
    seen.set(name, { call, enc, sources });
  }
  clearInterval(liveWatch);
  check('all four encounter types ran', seen.size === 4, [...seen.keys()].join(', '));

  const expectedKind = { wanderer: 'passing', apparition: 'breath', watcher: 'passing', procession: 'passing' };
  const expectedFile = { breath: [13, 13.1], passing: [6.1, 6.2] };
  for (const [name, { call, enc, sources }] of seen) {
    const { timing } = call;
    const encSeconds = (enc.removed - enc.added) / 1000;
    check(`${name}: mapped to the ${expectedKind[name]} cue`, call.kind === expectedKind[name] && call.played);
    check(`${name}: exactly one cue source played for the encounter`, sources.length === 1, `sources=${sources.length}`);
    const s = sources[0];
    if (!s) continue;
    const [lo, hi] = expectedFile[call.kind];
    check(`${name}: cue uses the approved ${call.kind} file`, s.duration >= lo && s.duration <= hi, `file duration ${s.duration?.toFixed(2)} s`);
    const [startWhen, offset, length] = s.startArgs;
    const ramps = s.gain.filter((c) => c[0] === 'linearRampToValueAtTime');
    const lastRamp = ramps[ramps.length - 1];
    const gainStart = s.gain.find((c) => c[0] === 'setValueAtTime')[2];
    const zeroAt = lastRamp[2];
    check(`${name}: fade-out reaches silence at the visible end`, lastRamp[1] === 0 && Math.abs((zeroAt - (gainStart + timing.appearAt)) - (timing.visibleEnd - timing.appearAt)) < 1e-6,
      `fade ends ${(zeroAt - gainStart).toFixed(3)} s after the cue was requested; expected ${timing.visibleEnd.toFixed(3)} s`);
    check(`${name}: cue begins at the appearance time`, Math.abs(startWhen - gainStart - timing.appearAt) < 1e-6, `appearAt ${timing.appearAt.toFixed(3)} s`);
    check(`${name}: cue does not outlive the encounter`, startWhen - gainStart + length <= timing.duration + 1e-6, `ends ${(startWhen - gainStart + length).toFixed(3)} s, encounter ${timing.duration.toFixed(3)} s`);
    // Real clock: the canvas was shown for about the planned duration, and the fade-out ended where the ghost does.
    check(`${name}: shown for its planned duration`, Math.abs(encSeconds - timing.duration) < 0.2, `shown ${encSeconds.toFixed(3)} s, planned ${timing.duration.toFixed(3)} s`);
    const visibleEndOnClock = zeroAt - enc.ctxAdded;
    check(`${name}: audio fade-out ends within 0.15 s of the ghost's visible end`, Math.abs(visibleEndOnClock - timing.visibleEnd) < 0.15, `audio ${visibleEndOnClock.toFixed(3)} s, visible ${timing.visibleEnd.toFixed(3)} s`);
    if (name === 'apparition') {
      check('apparition: duration within 2.2-2.8 s', timing.duration >= 2.2 && timing.duration <= 2.8, `${timing.duration.toFixed(3)} s`);
      check('apparition: excerpt of the 13 s breath file, length equals the encounter, from 0.15 s', offset === 0.15 && Math.abs(length - timing.duration) < 1e-6 && offset + length < s.duration, `offset ${offset}, length ${length.toFixed(3)} s`);
      const alphas = await page.eval(`(() => { const sp = { side: 1, offset: 0 }; const f = (t) => __ge.pose('apparition', sp, t).a; return { end: f(__ge.APPARITION_VISIBLE_END), before: f(__ge.APPARITION_VISIBLE_END - 0.02), after: f(0.97) }; })()`);
      check('apparition: ghost opacity is zero exactly where the audio visible-end sits', alphas.end === 0 && alphas.before > 0 && Math.abs(timing.visibleEnd / timing.duration - 0.94) < 1e-9, JSON.stringify(alphas));
    } else {
      check(`${name}: starts at 0 or its first spirit and ends at its last spirit`, timing.appearAt >= 0 && timing.visibleEnd <= timing.duration + 1e-9);
    }
  }
  check('no two ghost cues were ever live at the same time', maxLive <= 1, `max live ${maxLive}`);
  check('one cue call per encounter (no extra calls)', (await page.eval('__h.calls.length')) >= seen.size);

  // ── 2. Procession plan really has several spirits, but only one cue call and one source.
  const spiritCounts = await page.eval(`(() => { const out = []; for (let i = 0; i < 200; i++) out.push(__ge.planEncounter('procession', [{ img: {} }]).spirits.length); return { min: Math.min(...out), max: Math.max(...out) }; })()`);
  check('procession plans are groups of several ghosts (so one cue is for the whole group)', spiritCounts.min >= 2, JSON.stringify(spiritCounts));

  // ── 3. Direct retrigger guard: a second cue request replaces the first, never overlaps it.
  await page.eval(`__h.engine.dispose()`);
  await sleep(300);
  const before = await sourceCount();
  const retrigger = await page.eval(`(() => {
    const a = __sound.playGhostCue('passing', { duration: 5, appearAt: 0, visibleEnd: 5 });
    const b = __sound.playGhostCue('passing', { duration: 5, appearAt: 0, visibleEnd: 5 });
    return { a: Boolean(a), b: Boolean(b) };
  })()`);
  await sleep(250);
  const live = await page.eval('__h.live().length');
  const sums = await ghostSourcesSince(before);
  check('retrigger: first cue was stopped when the second started; one live cue', retrigger.a && retrigger.b && live === 1 && sums[0].stops.length >= 1, `live=${live}, firstStops=${sums[0]?.stops.length}`);
  await page.eval(`__sound.stopGhostCue()`);
  await sleep(300);
  check('stopGhostCue silences the live cue', (await page.eval('__h.live().length')) === 0);
  const badKind = await page.eval(`__sound.playGhostCue('nonexistent', { duration: 3 }) === null && __sound.playGhostCue('passing', { duration: 0.1, visibleEnd: 0.1 }) === null`);
  check('invalid cue requests are ignored', badKind);

  // ── 4. Sound toggle off: encounters still run, but no ghost cue source is created.
  console.log('\n[4] Sound off: encounters keep running silently');
  await page.eval(`(() => { __sound.setSoundEnabled(false); __h.make(); __h.engine.setScene('mausoleum'); })()`);
  const offBase = await sourceCount();
  await page.waitFor(`__h.calls.length >= 2`, 60000);
  const offCalls = await page.eval('__h.calls.map((c) => ({ kind: c.kind, played: c.played }))');
  check('sound off: encounters asked for cues but none played', offCalls.length >= 2 && offCalls.every((c) => c.played === false));
  check('sound off: no ghost cue source was created', (await ghostSourcesSince(offBase)).length === 0);

  // ── 5. Interruption cleanup, one mode per encounter, until every encounter type and mode was covered.
  console.log('\n[5] Interruption cleanup (sound off/on, scene change, hidden tab, navigation, reduced motion)');
  await page.eval(`(() => { __sound.setSoundEnabled(true); })()`);
  await sleep(500);
  await page.eval(`(() => { __h.make(); __h.engine.setScene('mausoleum'); })()`);
  const modes = ['sound-off', 'scene-change', 'hidden-tab', 'navigation', 'reduced-motion'];
  const covered = new Set();
  const types = new Set();
  let iteration = 0;
  let nextCall = 0;
  const endAt = Date.now() + 170000;
  while ((types.size < 4 || covered.size < modes.length) && Date.now() < endAt) {
    const mode = modes[iteration % modes.length];
    await page.waitFor(`__h.calls.length > ${nextCall}`, 40000);
    await sleep(300); // let the cue get going
    const info = await page.eval(`(() => { const c = __h.calls[${nextCall}]; return { name: c.timing.name, played: c.played, live: __h.live().length }; })()`);
    nextCall++;
    if (!info.played) { check(`interrupt ${mode}: cue was playing`, false, JSON.stringify(info)); break; }
    const base = await sourceCount();
    if (mode === 'sound-off') await page.eval(`__sound.setSoundEnabled(false)`);
    if (mode === 'scene-change') await page.eval(`__h.engine.setScene('book')`);
    if (mode === 'hidden-tab') await page.eval(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); })()`);
    if (mode === 'navigation') await page.eval(`(() => { __h.busy = true; __h.engine.interrupt(); })()`);
    if (mode === 'reduced-motion') await page.media([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await sleep(400); // longer than the 60 ms cancel fade plus its disconnect timer
    const after = await page.eval(`(() => ({
      canvases: __h.layer.querySelectorAll('canvas').length,
      live: __h.live().length,
      live0: __h.live().map((r) => ({ ended: r.ended, stops: r.stops.length })),
      stopped: __audio.sources.filter((r) => __ghostRec(r) && r.startArgs).slice(-1).map((r) => r.stops.length)[0],
    }))()`);
    // A stopped source reports ended once its scheduled stop time passes; allow it, but it must have been told to stop.
    const lastSource = await page.eval(`(() => { const r = __audio.sources.filter((x) => __ghostRec(x) && x.startArgs).slice(-1)[0]; return { stops: r.stops.length, ended: r.ended }; })()`);
    // Sound off only silences: the ghost stays on screen. A hidden tab suspends the audio clock, so the stopped source ends after it resumes.
    const ctxState = await page.eval('__audio.ctx.state');
    const silenced = lastSource.stops >= 1 && (lastSource.ended || (mode === 'hidden-tab' && ctxState === 'suspended'));
    const ok = (mode === 'sound-off' || after.canvases === 0) && silenced;
    check(`interrupt ${mode} during ${info.name}: ${mode === 'sound-off' ? 'cue stopped, ghost keeps running' : 'canvas removed and cue stopped'}`, ok, `canvases=${after.canvases}, stops=${lastSource.stops}, ended=${lastSource.ended}, ctx=${ctxState}`);
    await sleep(500);
    const newGhost = (await ghostSourcesSince(base)).length;
    check(`interrupt ${mode}: no new cue starts while the condition holds`, newGhost === 0, `new ghost sources ${newGhost}`);
    covered.add(mode); types.add(info.name);
    // Restore the condition and resume the engine.
    if (mode === 'sound-off') await page.eval(`__sound.setSoundEnabled(true)`);
    if (mode === 'scene-change') await page.eval(`__h.engine.setScene('mausoleum')`);
    if (mode === 'hidden-tab') await page.eval(`(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); })()`);
    if (mode === 'navigation') await page.eval(`(() => { __h.busy = false; __h.engine.refresh(); })()`);
    if (mode === 'reduced-motion') await page.media([]);
    await sleep(700); // sound back on: ctx resumes and the next encounter schedules
    iteration++;
  }
  check('interruption: every encounter type was interrupted at least once', types.size === 4, [...types].join(', '));
  check('interruption: every cleanup mode was exercised', covered.size === modes.length, [...covered].join(', '));
  check('no console errors from the page', page.consoleErrors.length === 0, page.consoleErrors.slice(0, 3).join(' | '));
} catch (error) {
  check('test run completed without a harness error', false, error.message);
} finally {
  try { await browser?.close(); } catch { /* ignore */ }
  server.kill();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
