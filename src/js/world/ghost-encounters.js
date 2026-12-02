/**
 * ghost-encounters.js — ghost encounter engine.
 *
 * Silent, decorative ghost encounters for the cemetery arrival scene and the
 * Mausoleum only. One encounter at a time, drawn on a canvas inside the
 * existing non-interactive #wraith-flight-layer (below the control rail).
 *
 * The first encounter starts as soon as the ghost artwork is ready after
 * entering a supported scene. Artwork preloads during initial app setup.
 * Later encounters use a shuffled four-behavior
 * cycle and begin after a random 10–18 second wait:
 *   wanderer    one ghost drifts across the scene
 *   apparition  one ghost advances continuously toward the viewer, then
 *               dissolves (fade from 65% to 94%) before it reaches them
 *   watcher     one ghost lingers at the edge of the frame
 *   procession  1–4 ghosts, each with its own direction, speed, lane and timing
 *
 * Sound: each encounter starts at most one quiet cue through the optional startCue callback, chosen by CUE_FOR
 * (apparition: breath excerpt; wanderer, watcher and the whole procession: one passing cue each). The cue handle
 * is stopped whenever the encounter stops, so no cue outlives its encounter.
 *
 * The router owns the lifecycle: setScene() on every scene change, interrupt()
 * when navigation starts, and refresh() when it ends.
 * The engine also stops itself for hidden tabs and reduced motion.
 */
export const GHOST_SCENES = new Set(['cemetery', 'mausoleum']);
export const BEHAVIORS = ['wanderer', 'apparition', 'watcher', 'procession'];
export const MIN_DELAY_MS = 10000;
export const MAX_DELAY_MS = 18000;
export const FIRST_ENCOUNTER_DELAY_MS = 0;
const SOURCES = [0, 1, 2].map((n) => `assets/ghosts/ghost-spirit-${n}.webp`);
const DURATION_S = { wanderer: [5, 7], apparition: [2.2, 2.8], watcher: [4, 5.5], procession: [6, 8] };
const BANDS = 48;
/** Progress at which the apparition's opacity reaches zero (it is invisible from here to the end). */
export const APPARITION_VISIBLE_END = .94;
/** Which cue each encounter type uses. */
export const CUE_FOR = { wanderer: 'passing', apparition: 'breath', watcher: 'passing', procession: 'passing' };

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const v = clamp(x); return v * v * (3 - 2 * v); };
const between = (min, max, rand = Math.random) => min + rand() * (max - min);
const pickOne = (list, rand = Math.random) => list[Math.floor(rand() * list.length)];

/** Randomize the four encounter types without letting one type repeat until a full cycle passes. */
export function createBehaviorPicker(rand = Math.random) {
  let bag = [];
  let previous = '';
  return () => {
    if (!bag.length) {
      bag = [...BEHAVIORS];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag[bag.length - 1] === previous) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
    }
    previous = bag.pop();
    return previous;
  };
}

/** Random wait before the next encounter: 10–18 seconds. */
export function nextDelay(rand = Math.random) {
  return between(MIN_DELAY_MS, MAX_DELAY_MS, rand);
}

/** Position, size (share of the base height), opacity and tilt at progress t. */
export function pose(name, spirit, t) {
  const { side, offset } = spirit;
  if (name === 'wanderer') {
    return { x: .5 + side * (.68 - 1.36 * t), y: .54 + offset + .045 * Math.sin(t * 13), s: .55 + .1 * Math.sin(t * 3),
      a: .85 * smooth(t / .2) * smooth((1 - t) / .24), r: side * .035 * Math.sin(t * 11) };
  }
  if (name === 'apparition') {
    const q = Math.pow(clamp(t), 1.85);  // accelerates, never stops advancing
    return { x: .5 + side * .16 * (1 - q), y: .45 + .09 * q, s: .23 + 1.42 * q,
      a: smooth(t / .2) * smooth((APPARITION_VISIBLE_END - t) / .29), r: .025 * Math.sin(t * 22) };
  }
  if (name === 'watcher') {
    return { x: .5 + side * (.42 + .01 * Math.sin(t * 3)), y: .46 + offset, s: .42,
      a: .6 * smooth(t / .4) * smooth((1 - t) / .3), r: side * .02 * Math.sin(t * 4) };
  }
  // procession: every spirit has its own start, span, direction, lane and bob.
  const u = (t - spirit.start) / spirit.span;
  if (u <= 0 || u >= 1) return { x: 0, y: 0, s: spirit.size, a: 0, r: 0 };
  return { x: .5 + side * (.72 - 1.44 * u), y: spirit.lane + .025 * Math.sin(u * spirit.bob + spirit.phase), s: spirit.size,
    a: .65 * smooth(u / .2) * smooth((1 - u) / .2), r: .035 * Math.sin(u * 10 + spirit.phase) };
}

/** Builds one encounter; images are chosen at random from those that loaded. */
export function planEncounter(name, images, rand = Math.random) {
  const [min, max] = DURATION_S[name];
  const duration = between(min, max, rand);
  const spirit = () => ({ image: pickOne(images, rand), side: rand() < .5 ? -1 : 1, offset: between(-.06, .06, rand), phase: rand() * 6 });
  // Preserve the selected motion. Only procession uses multiple spirits.
  if (name !== 'procession') return { name, duration, spirits: [spirit()] };
  const count = 2 + Math.floor(rand() * 3);
  const lanes = Array.from({ length: count }, (_, i) => .26 + (i + rand() * .6) * (.46 / count));
  const spirits = lanes.map((lane) => {
    const span = between(.55, .8, rand);
    return { ...spirit(), lane, span, start: between(0, Math.min(.3, 1 - span), rand), size: between(.26, .42, rand), bob: between(9, 15, rand) };
  });
  return { name: 'procession', duration, spirits };
}

/**
 * When the encounter is visible, in seconds from its start: the cue begins at `appearAt` and its fade-out
 * ends at `visibleEnd`. Procession is one group, so it spans its first appearance to its last disappearance.
 */
export function cueTiming(encounter) {
  const { name, duration, spirits } = encounter;
  if (name === 'procession') {
    return { name, duration, appearAt: Math.min(...spirits.map((s) => s.start)) * duration, visibleEnd: Math.max(...spirits.map((s) => s.start + s.span)) * duration };
  }
  return { name, duration, appearAt: 0, visibleEnd: duration * (name === 'apparition' ? APPARITION_VISIBLE_END : 1) };
}

export function createGhostEncounters({ layer, isEnabled, isNavigating = () => false, startCue = null }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene = '';
  let timer = 0;
  let frame = 0;
  let active = null;
  let canvas = null;
  let context = null;
  let images = null;
  let disposed = false;
  let urgentStart = false;
  let cue = null;
  const takeBehavior = createBehaviorPicker();

  // #cemetery also hosts the gate intro. Ghosts are allowed there only once the
  // intro has reached the cemetery arrival scene, never during the gate, crawl or Coroner stages.
  const sceneReady = () => scene !== 'cemetery' || document.body.dataset.introStage === 'cemetery-arrival';
  const allowed = () => Boolean(layer) && !disposed && GHOST_SCENES.has(scene) && sceneReady() && isEnabled() && !document.hidden && !reduced.matches;

  function loadImages() {
    if (images) return;
    images = SOURCES.map((src) => {
      const img = new Image();
      img.decoding = 'async';
      const entry = { img, echo: null };
      img.onload = () => {
        // A tiny copy, scaled back up when drawn, gives a soft trailing echo
        // without a per-frame blur filter.
        const echo = document.createElement('canvas');
        echo.height = 40;
        echo.width = Math.max(1, Math.round(40 * img.naturalWidth / img.naturalHeight));
        echo.getContext('2d')?.drawImage(img, 0, 0, echo.width, echo.height);
        entry.echo = echo;
        refresh();
      };
      img.onerror = () => console.warn('[ghosts] could not load', src);
      img.src = src;
      return entry;
    });
  }
  const readyImages = () => (images || []).filter((entry) => entry.img.complete && entry.img.naturalWidth > 0);

  function clearTimer() { window.clearTimeout(timer); timer = 0; }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = null;
    cue?.stop();
    cue = null;
    canvas?.remove();
    canvas = null;
    context = null;
  }
  function interrupt() { clearTimer(); stop(); }

  function schedule(delay = nextDelay()) {
    clearTimer();
    if (!allowed()) return;
    timer = window.setTimeout(() => { timer = 0; begin(takeBehavior()); }, delay);
  }

  function refresh() {
    if (!allowed()) { interrupt(); return; }
    loadImages();
    if (active || timer || isNavigating()) return;
    if (urgentStart) {
      if (readyImages().length) {
        urgentStart = false;
        schedule(FIRST_ENCOUNTER_DELAY_MS);
      }
      return;
    }
    schedule();
  }

  function begin(name) {
    if (!allowed()) { interrupt(); return; }
    const ready = readyImages();
    if (isNavigating() || !ready.length) {
      urgentStart = true;
      return;
    }
    stop();
    canvas = document.createElement('canvas');
    canvas.className = 'ghost-encounter-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    context = canvas.getContext('2d');
    if (!context) { stop(); schedule(); return; }
    layer.append(canvas);
    active = { ...planEncounter(name, ready), startedAt: performance.now() };
    // One cue per encounter (procession included), tied to this encounter's handle.
    try { cue = startCue?.(CUE_FOR[name], cueTiming(active)) ?? null; } catch (error) { console.warn('[ghosts] cue failed', error); cue = null; }
    frame = requestAnimationFrame(draw);
  }

  function drawSpirit(spirit, p, w, h, seconds, motionSide) {
    const { img, echo } = spirit.image;
    if (p.a <= .002) return;
    const base = Math.min(h, w * 1.25);
    const H = base * p.s;
    const W = H * img.naturalWidth / img.naturalHeight;
    context.save();
    context.translate(p.x * w, p.y * h);
    context.rotate(p.r);
    if (echo) {
      for (let k = 3; k >= 1; k--) {
        context.globalAlpha = p.a * .06;
        context.drawImage(echo, -W / 2 + motionSide * k * W * .055, -H / 2 + k * H * .025, W, H);
      }
    }
    // The robe ripples in horizontal bands, more strongly toward the hem.
    context.globalAlpha = p.a * .82;
    const sh = img.naturalHeight / BANDS;
    const dh = H / BANDS;
    for (let j = 0; j < BANDS; j++) {
      const v = j / BANDS;
      const bend = W * (.012 + .075 * v * v) * Math.sin(seconds * 3 + spirit.phase - v * 7);
      context.drawImage(img, 0, j * sh, img.naturalWidth, sh, -W / 2 + bend, -H / 2 + j * dh, W, dh + .65);
    }
    context.restore();
  }

  function draw(now) {
    frame = 0;
    if (!active || !canvas) return;
    if (!allowed()) { interrupt(); return; }
    const seconds = (now - active.startedAt) / 1000;
    const t = seconds / active.duration;
    if (t >= 1) { stop(); schedule(); return; }
    const w = layer.clientWidth || window.innerWidth;
    const h = layer.clientHeight || window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * ratio);
    const ph = Math.round(h * ratio);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, w, h);
    for (const spirit of active.spirits) {
      const p = pose(active.name, spirit, t);
      // Spirits start on `side` and travel away from it, so echoes offset
      // toward `side` trail behind them (as in the prototype).
      drawSpirit(spirit, p, w, h, seconds, spirit.side);
    }
    frame = requestAnimationFrame(draw);
  }

  const onVisibility = () => refresh();
  const onMotion = () => refresh();
  document.addEventListener('visibilitychange', onVisibility);
  reduced.addEventListener('change', onMotion);
  // The intro publishes its stage; start or stop cemetery encounters when it changes.
  const onIntroStage = (event) => {
    if (scene !== 'cemetery') return;
    // Artwork loads once the intro leaves the gate film, not while it competes with it.
    const introStage = event?.detail?.stage;
    if (introStage && introStage !== 'idle' && introStage !== 'gates') loadImages();
    interrupt();
    urgentStart = allowed();
    refresh();
  };
  window.addEventListener('crypto-graveyard:introstage', onIntroStage);

  // The artwork loads when the intro leaves the gate film (see onIntroStage) or when a
  // haunted scene first becomes active (refresh), not at page startup.

  return {
    /** Called on every scene activation. A different scene ends the current encounter. */
    setScene(name) {
      if (name !== scene) {
        scene = name;
        interrupt();
        urgentStart = GHOST_SCENES.has(name);
      }
      refresh();
    },
    refresh,
    interrupt,
    dispose() {
      disposed = true;
      interrupt();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('crypto-graveyard:introstage', onIntroStage);
      reduced.removeEventListener('change', onMotion);
    },
  };
}
