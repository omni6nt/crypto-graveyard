/**
 * page-curl-transition.js — V2 hand-off from the last book page to the
 * Evidence Room.
 *
 * No screenshot is taken. The real, live book scene is the page: the router is
 * switched to the Evidence Room first (so the room really is underneath), the
 * book scene is lifted back on top, and each frame it is clipped at the fold
 * line while a shaded roll and the page's back face are drawn at the fold. A
 * crimson thread runs from the clicked button to the curl's leading edge.
 *
 * Fold geometry and the three-pass thread stroke are adapted from the V2
 * prototype's curl.js. Colours are project palette values only.
 *
 * Whatever happens, the visitor ends up in the Evidence Room: reduced motion,
 * any exception, or a refused router call all use navigateDirect().
 */
import { playFile } from './sound.js';

export const AUDIO_URL = 'assets/transition/page-pull.wav';
export const CURL_MS = 1550;

const PARCHMENT = '#D7C3A0';      // Aged parchment (back of the page)
const VOID_RGB = '16,13,22';      // Void black #100D16 (shading)
const BONE_RGB = '231,221,207';   // Bone ivory #E7DDCF (thread highlight)
const BLOOD_RED = '#8E252B';      // Blood red (thread)
const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** Fold position and roll radius for width w at progress t (0..1). */
export function fold(w, t) {
  const r = w * .15;
  return { r, a: w - (w + Math.PI * r) * t };
}

/** Cylindrical roll: where the page point at x ends up (prototype geometry). */
export function geometry(w, t, x) {
  const { r, a } = fold(w, t);
  const u = x - a;
  if (u <= 0) return { x, z: 0, back: false, shade: 0 };
  const theta = u / r;
  if (theta < Math.PI) return { x: a + r * Math.sin(theta), z: r * (1 - Math.cos(theta)), back: theta > Math.PI / 2, shade: Math.sin(theta) * .40 };
  return { x: a - (u - Math.PI * r), z: 2 * r, back: true, shade: .17 };
}

const ease = (p) => {
  const q = Math.max(0, (p - .18) / .82);
  return q * q * (3 - 2 * q);
};

let active = null;

/**
 * @param {{ctx:object, bookScene:HTMLElement, button:HTMLButtonElement, caseId:string}} deps
 * @returns {Promise<'curl'|'direct'|'fallback'|'cancelled'|'ignored'>}
 */
export async function startEvidenceCurl({ ctx, bookScene, button, caseId }) {
  if (active) return 'ignored';
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const direct = () => ctx.go('evidence', { id: caseId }, { transition: 'thread' });

  /** Last resort chain that always ends in the Evidence Room. */
  async function navigateDirect() {
    if (ctx.currentScene() === 'evidence') return;
    try { if (await direct()) return; } catch (error) { console.error('[page-curl] direct navigation failed', error); }
    for (let i = 0; i < 60 && ctx.isBusy(); i++) await sleep(50);
    if (ctx.currentScene() === 'evidence') return;
    try { if (await direct()) return; } catch (error) { console.error('[page-curl] retry failed', error); }
    if (ctx.currentScene() !== 'evidence') window.location.hash = `#lab/${encodeURIComponent(caseId)}`;
  }

  if (reducedQuery.matches) {
    if (ctx.isBusy()) return 'ignored';
    active = { reduced: true };
    try { await navigateDirect(); } finally { active = null; }
    return 'direct';
  }
  if (ctx.isBusy()) return 'ignored';

  const run = {
    size: { w: window.innerWidth, h: window.innerHeight },
    cancel: null, cleaned: false, overlay: null, audio: null,
    raf: 0, timers: new Set(), stopAnimation: null, addedInert: false,
    hadFocus: document.activeElement === button,
  };
  active = run;

  const cancel = (reason, navigate) => {
    if (run.cancel || run.cleaned) return;
    run.cancel = { reason, navigate };
    run.stopAnimation?.();
  };
  const onMotion = () => { if (reducedQuery.matches) cancel('reduced-motion', true); };
  const onResize = () => { if (window.innerWidth !== run.size.w || window.innerHeight !== run.size.h) cancel('resize', true); };
  const onPop = () => cancel('history', false);
  const onScene = (event) => { if (event.detail?.to !== 'evidence') cancel('route-change', false); };
  reducedQuery.addEventListener('change', onMotion);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('popstate', onPop);
  window.addEventListener('crypto-graveyard:scenechange', onScene);

  function cleanup() {
    if (run.cleaned) return;
    run.cleaned = true;
    cancelAnimationFrame(run.raf);
    run.timers.forEach((id) => window.clearTimeout(id));
    run.timers.clear();
    try { run.audio?.stop(); } catch { /* audio is optional */ }
    run.audio = null;
    run.overlay?.remove();
    run.overlay = null;
    // Hide the outgoing scene while transitions are still disabled, so it
    // cannot fade back in over the room once its clip is removed.
    bookScene.classList.remove('curl-leaving');
    void bookScene.offsetWidth;
    bookScene.style.removeProperty('clip-path');
    document.body.classList.remove('is-curl-handoff');
    reducedQuery.removeEventListener('change', onMotion);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('popstate', onPop);
    window.removeEventListener('crypto-graveyard:scenechange', onScene);
    if (ctx.currentScene() === 'book') {
      if (run.addedInert) bookScene.removeAttribute('inert');
      button.disabled = false;
      const focused = document.activeElement;
      if (run.hadFocus && (!focused || focused === document.body)) button.focus({ preventScroll: true });
    }
    if (active === run) active = null;
  }

  function animate(duration, draw) {
    return new Promise((resolve) => {
      let start = null;
      let settled = false;
      const finish = () => { if (settled) return; settled = true; cancelAnimationFrame(run.raf); resolve(); };
      run.stopAnimation = finish;
      // rAF does not run in hidden tabs; this timer guarantees release.
      run.timers.add(window.setTimeout(finish, duration + 500));
      const frame = (now) => {
        if (settled) return;
        if (run.cancel) { finish(); return; }
        start ??= now;
        const p = Math.min(1, (now - start) / duration);
        if (p >= 1) { finish(); return; }
        try { draw(p); } catch (error) { console.error('[page-curl] frame failed', error); finish(); return; }
        run.raf = requestAnimationFrame(frame);
      };
      run.raf = requestAnimationFrame(frame);
    });
  }

  try {
    // Measure before anything changes.
    const stage = bookScene.getBoundingClientRect();
    const w = stage.width;
    const h = stage.height;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!(w > 0 && h > 0)) throw new Error('book scene has no size');
    const buttonRect = button.getBoundingClientRect();
    const anchor = { x: buttonRect.left + buttonRect.width / 2, y: buttonRect.top + buttonRect.height / 2 };
    const localAnchorX = anchor.x - stage.left;
    const { r } = fold(w, 0);

    const overlay = document.createElement('div');
    overlay.className = 'curl-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    const area = document.createElement('div');
    area.className = 'curl-overlay__stage';
    Object.assign(area.style, { left: `${stage.left}px`, top: `${stage.top}px`, width: `${w}px`, height: `${h}px` });
    const back = document.createElement('div');
    back.className = 'curl-overlay__back';
    const roll = document.createElement('div');
    roll.className = 'curl-overlay__roll';
    roll.style.width = `${r}px`;
    area.append(back, roll);
    const thread = document.createElement('canvas');
    thread.className = 'curl-overlay__thread';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    thread.width = Math.round(vw * dpr);
    thread.height = Math.round(vh * dpr);
    const c = thread.getContext('2d');
    if (!c) throw new Error('thread canvas unavailable');
    overlay.append(area, thread);

    const draw = (p) => {
      const t = ease(p);
      const { a } = fold(w, t);
      bookScene.style.clipPath = `inset(0 ${Math.max(0, w - Math.max(0, a))}px 0 0)`;
      roll.style.transform = `translateX(${a}px)`;
      const backLeft = Math.max(0, 2 * a + Math.PI * r - w);
      const backRight = Math.min(w, Math.max(0, a));
      back.style.left = `${backLeft}px`;
      back.style.width = `${Math.max(0, backRight - backLeft)}px`;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, vw, vh);
      const edge = geometry(w, t, w);
      const anchored = geometry(w, t, localAnchorX);
      const startX = stage.left + anchored.x;
      const endX = stage.left + edge.x;
      const endY = stage.top + h * .72;
      const slack = 25 * Math.max(0, 1 - p / .18);
      const pull = Math.min(1, p / .18);
      c.lineCap = 'round';
      for (const [color, lineWidth, dy] of [[`rgba(${VOID_RGB},.85)`, 5, 2], [BLOOD_RED, 3, 0], [`rgba(${BONE_RGB},.35)`, .7, -.7]]) {
        c.beginPath();
        c.moveTo(startX, anchor.y + dy);
        c.bezierCurveTo(startX + (endX - startX) * .4, anchor.y + slack + dy, endX + 12 * (1 - pull), endY + slack + dy, endX, endY + dy);
        c.strokeStyle = color;
        c.lineWidth = lineWidth;
        c.stroke();
      }
    };

    // Lift the live book scene above the room that is about to become active.
    document.body.classList.add('is-curl-handoff');
    bookScene.classList.add('curl-leaving');
    draw(0);
    document.body.append(overlay);
    run.overlay = overlay;
    button.disabled = true;
    if (!bookScene.hasAttribute('inert')) { bookScene.setAttribute('inert', ''); run.addedInert = true; }

    const went = await ctx.go('evidence', { id: caseId }, { transition: 'curl' });
    if (!went) return 'fallback';
    if (run.cancel) return 'cancelled';

    try { run.audio = playFile(AUDIO_URL); } catch (error) { console.warn('[page-curl] audio unavailable', error); }
    await animate(CURL_MS, draw);
    return 'curl';
  } catch (error) {
    console.error('[page-curl] transition failed:', error);
    return 'fallback';
  } finally {
    cleanup();
    // Always end in the Evidence Room, unless the visitor navigated elsewhere on purpose.
    if (!(run.cancel && !run.cancel.navigate) && ctx.currentScene() !== 'evidence') {
      try { await navigateDirect(); } catch (error) { console.error('[page-curl] could not navigate', error); }
    }
  }
}
