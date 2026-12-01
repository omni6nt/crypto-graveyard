/**
 * warm.js — prepares the NEXT room's artwork, one file at a time.
 *
 * Startup only needs the gate. Every other room's artwork is held back (see the
 * html:not(.warm-*) rules in design-lab.css) and released in a chain that follows
 * the visitor's route:
 *
 *   gate film ends (arrival dialogue begins) -> Mausoleum room + grave art
 *     -> (in Mausoleum) Case Book -> (in Case Book) Evidence Room -> (in Evidence Room) Case Closed
 *   The Coroner stills load on their own (see warmIntroStills); nothing here waits for them.
 *
 * Files inside a step load sequentially and at low priority, so they never compete
 * with the film or the scene on screen. When a room is actually entered, world.js
 * calls ensureTier(), which finishes (or starts) that room's step first, so its
 * artwork is ready when the veil lifts. Nothing is removed or resized: the same
 * files load, only earlier for the next room and later for distant ones.
 */
import { PORTRAIT_QUERY } from './responsive-video.js';

const A = 'assets/';
// Same files, same order as the Mausoleum renders them (scenes/mausoleum.js `logos`).
const LOGOS = ['ftx.svg', 'mt-gox.png', 'terra-luna-pre-collapse.svg', 'bitconnect.png', 'onecoin.png', 'three-arrows-capital.png', 'celsius-network.png', 'thodex.png'].map((f) => `${A}logos/${f}`);

// cls is added to <html> once the step's `urls` are cached. `urls` is what the room needs to be shown
// (loaded together, and the only thing a reveal waits for). `small` files load alongside without ever
// blocking. `late` files load after the visitor has arrived (see prepareAfter).
const TIERS = {
  mausoleum: { cls: 'warm-mausoleum', urls: () => [`${A}mausoleum/room.webp`, `${A}mausoleum/grave.webp`], small: () => LOGOS, late: () => [`${A}mausoleum/nominate.webp`] },
  book: { cls: 'warm-book', urls: () => [`${A}casebook-scene-background.png`, `${A}casebook-front-cover.png`, `${A}casebook-back-cover.png`] },
  evidence: { cls: 'warm-evidence', urls: () => [`${A}evidence-board-reference.png`, `${A}evidence-room/board.png`] },
  'case-closed': { cls: 'warm-case-closed', urls: () => [`${A}case-closed-reference.png`, window.matchMedia(PORTRAIT_QUERY).matches ? `${A}case-closed-coroner-mobile.jpg` : `${A}evidence-room/verdict.png`] },
  // Shared small backdrop (368 KB) used behind the information rooms, plus the Exit plate.
  rooms: { cls: 'rooms-warm', urls: () => [`${A}cemetery-environment.webp`] },
};
// Which step a scene needs, and which step to prepare once the visitor is in that scene.
const ROOM_TIER = { mausoleum: 'mausoleum', book: 'book', evidence: 'evidence', 'case-closed': 'case-closed', departure: 'rooms', journal: 'rooms', about: 'rooms' };
const NEXT_TIER = { mausoleum: 'book', book: 'evidence', evidence: 'case-closed' };

const kept = new Map();   // url -> loaded <img>, kept so the decoded bitmap stays available
const started = new Map(); // tier -> Promise
let chain = Promise.resolve();
let stillsDone = Promise.resolve();
const failed = new Set(); // tiers whose critical files failed or timed out (see ensureTier)
const warned = new Set();

/** True if the tier's critical art failed to load (after one retry) or timed out. */
export function tierFailed(name) { return failed.has(name); }

function warnOnce(name, message) {
  if (warned.has(name)) return;
  warned.add(name);
  console.warn(`[warm] ${name}: ${message}. Continuing with the existing dark background fallback.`);
}

/** Resolves true when the file loaded, false when it errored. Never rejects. */
function loadImage(url, priority) {
  if (kept.has(url)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    if (priority) img.fetchPriority = priority;
    const finish = () => { kept.set(url, img); resolve(true); };
    img.onload = () => { (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(finish); };
    img.onerror = () => resolve(false); // a missing file must never block navigation
    img.src = url;
  });
}

function releaseImages(urls) {
  document.querySelectorAll('img[data-deferred-src]').forEach((img) => {
    if (!urls.includes(img.dataset.deferredSrc)) return;
    img.src = img.dataset.deferredSrc;
    img.removeAttribute('data-deferred-src');
  });
}

function release(name) {
  document.documentElement.classList.add(TIERS[name].cls);
  releaseImages(TIERS[name].urls());
}

function startTier(name, priority) {
  if (!TIERS[name]) return Promise.resolve();
  if (!started.has(name)) {
    started.set(name, (async () => {
      // Small files (logos) start at once and are never awaited, so they cannot hold the room back.
      TIERS[name].small?.().forEach((url) => { loadImage(url, priority); });
      const urls = TIERS[name].urls();
      let ok = await Promise.all(urls.map((url) => loadImage(url, priority)));
      if (ok.includes(false)) {
        // One retry for the files that errored, then carry on: navigation is never blocked by a missing file.
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
        ok = await Promise.all(urls.map((url, i) => (ok[i] ? true : loadImage(url, priority))));
      }
      if (ok.includes(false)) {
        failed.add(name);
        warnOnce(name, `could not load ${urls.filter((url, i) => !ok[i]).join(', ')}`);
      }
      release(name);
    })());
  }
  return started.get(name);
}

/** Queues a step behind any other queued step (background, low priority so it cannot interrupt a film). */
export function prepareTier(name) {
  if (!TIERS[name] || started.has(name)) return;
  chain = chain.then(() => startTier(name, 'low')).catch(() => {});
}

/**
 * Finishes this scene's step before the scene is shown (used by world.js under the veil).
 * Waits at most maxMs. For the Mausoleum a timeout is recorded and warned once (fail-open: the room is
 * shown with the dark fallback and its art appears if it arrives later). Other scenes just stop waiting.
 */
export async function ensureTier(sceneName, maxMs = 8000) {
  const name = ROOM_TIER[sceneName];
  if (!name) return;
  let timer = 0;
  const guard = new Promise((resolve) => { timer = window.setTimeout(() => resolve('timeout'), maxMs); });
  const run = (async () => {
    await startTier(name, 'high');
    if (name !== 'rooms' && name !== 'mausoleum') await startTier('rooms', 'high');
    return 'done';
  })();
  const result = await Promise.race([run, guard]);
  window.clearTimeout(timer);
  if (result === 'timeout' && name === 'mausoleum') {
    failed.add(name);
    warnOnce(name, `art still loading after ${maxMs / 1000} s`);
  }
}

/** Once the visitor is in a scene, load its late files, then prepare the room they are most likely to open next. */
export function prepareAfter(sceneName) {
  const name = ROOM_TIER[sceneName];
  const next = NEXT_TIER[sceneName];
  const late = name && TIERS[name].late?.();
  if (!late && !next) return;
  window.setTimeout(() => {
    chain = chain.then(async () => {
      if (late) { await Promise.all(late.map((url) => loadImage(url, 'low'))); releaseImages(late); }
      if (next) await startTier(next, 'low');
    }).catch(() => {});
  }, 1200);
}

/**
 * Starts the Coroner stills that follow the gate film (they ship with loading="lazy" while hidden).
 * Resolves when they have loaded, so queued steps wait behind them. Safe to call repeatedly.
 */
export function warmIntroStills() {
  const images = [...document.querySelectorAll('img.cinematic__scene-art')];
  const waiting = images.filter((img) => img.loading === 'lazy');
  if (!waiting.length) return stillsDone;
  waiting.forEach((img) => { img.loading = 'eager'; });
  stillsDone = Promise.race([
    Promise.all(waiting.map((img) => (img.complete ? null : new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    })))),
    new Promise((resolve) => window.setTimeout(resolve, 20000)),
  ]);
  return stillsDone;
}

/** True once the intro is past the closed gate and its film. */
export function pastGate(stage) {
  return Boolean(stage) && stage !== 'idle' && stage !== 'gates';
}
