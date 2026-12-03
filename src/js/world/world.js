/**
 * world.js — world navigation, cinematic room transitions and global controls.
 *
 * Routes (URL hash, so Back/Forward and deep links work):
 *   #cemetery           gate intro, then the single cemetery arrival scene
 *   #mausoleum          Environment B — Mausoleum (eight graves)
 *   #theatre/<caseId>   Environment C — Autopsy Theatre for one case
 *   #departure          Exit branch — leaving the graveyard
 *   #journal, #about    existing information scenes
 *
 * Transitions: a fog veil covers the stage, the next room is prepared while
 * covered (so there is never a blank screen), the rooms swap, and the camera
 * settles into the new room as the veil lifts. Navigation requests made
 * during a transition are ignored, so double navigation cannot happen.
 * Reduced motion swaps rooms instantly.
 */
import { loadState, getState, updateState, isPersistent } from './storage.js';
import { setSoundEnabled, playEffect, playUiClick, soundSupported, setSoundScene, playGhostCue, playGateCue } from './sound.js';
import { fitPlates } from './plate.js';
import { ensureTier } from './warm.js';
import { initMausoleum } from './scenes/mausoleum.js';
import { initTheatre } from './scenes/theatre.js';
import { initDeparture } from './scenes/departure.js';
import { initArchive } from './archive.js';
import { initEvidenceController } from './evidence-controller.js';
import { createGhostEncounters } from './ghost-encounters.js';
import { applyResponsiveVideo } from './responsive-video.js';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NAV_SECTION = { cemetery: 'cemetery', mausoleum: 'mausoleum', theatre: 'mausoleum', book: 'book', evidence: 'evidence', 'case-closed': 'evidence' };

export function initWorld() {
  loadState();
  // Reset the live audio engine after a page load, but keep the visitor's
  // saved preference so the Sound control remains on across refreshes.
  setSoundEnabled(false);
  document.querySelectorAll('video').forEach((video) => { video.muted = true; video.volume = 0; });
  const scenes = new Map([...document.querySelectorAll('[data-scene]')].map((el) => [el.dataset.scene, el]));
  const veil = document.querySelector('.world-veil');
  let current = document.querySelector('.app-scene--active')?.dataset.scene || 'cemetery';
  let busy = false;
  let queuedNavigation = false;
  const routeStack = [];
  // The haunt is part of the world atmosphere, with encounters limited to
  // the cemetery arrival scene and Mausoleum by the encounter engine.
  function apparitionEnabled() { return true; }

  // Ghost encounters: on the cemetery arrival and in the mausoleum only.
  // Hauntings are always on in their approved scenes; no scare toggle.
  // Each encounter has one quiet cue that follows the Sound button (playGhostCue returns null while sound is off).
  const ghosts = createGhostEncounters({
    layer: document.querySelector('#wraith-flight-layer'),
    isEnabled: apparitionEnabled,
    isNavigating: () => busy,
    startCue: playGhostCue,
  });

  const ctx = { go, getState, updateState, playEffect, isBusy: () => busy, currentScene: () => current };
  const controllers = {
    mausoleum: initMausoleum(ctx, scenes.get('mausoleum')),
    theatre: initTheatre(ctx, scenes.get('theatre')),
    departure: initDeparture(ctx, scenes.get('departure')),
  };
  Object.assign(controllers, initArchive(ctx, scenes));
  const evidenceControllers = initEvidenceController(ctx, scenes);
  controllers.evidence = evidenceControllers.evidence;
  controllers['case-closed'] = evidenceControllers.caseClosed;
  fitPlates();

  function hashFor(name, params) {
    if (name === 'theatre' && params.id) return `#theatre/${params.id}`;
    if ((name === 'book' || name === 'evidence') && (params.id || getState().selectedCase)) return `#${name === 'evidence' ? 'lab' : name}/${params.id || getState().selectedCase}`;
    return `#${name}`;
  }

  function parseHash() {
    const raw = decodeURIComponent(location.hash.slice(1));
    if (!raw) return { name: 'cemetery', params: {} };
    const [name, id] = raw.split('/');
    if (name === 'case-archives') return { name: 'mausoleum', params: {} }; // legacy link
    if (name === 'exam') return { name:'mausoleum', params:{} };
    if (name === 'theatre' || name === 'book' || name === 'evidence' || name === 'lab') return { name:name === 'lab' ? 'evidence' : name, params: { id: id || '' } };
    return scenes.has(name) ? { name, params: {} } : { name: 'cemetery', params: {} };
  }

  function activate(name) {
    scenes.forEach((el, key) => {
      const active = key === name;
      el.classList.toggle('app-scene--active', active);
      el.setAttribute('aria-hidden', String(!active));
      if (active) el.removeAttribute('inert'); else el.setAttribute('inert', '');
    });
    current = name;
    const fromScene = document.body.dataset.currentScene || null;
    window.dispatchEvent(new CustomEvent('crypto-graveyard:scenechange', { detail:{ from:fromScene, to:name } }));
    setSoundScene(name);
    ghosts.setScene(name);
    document.body.dataset.currentScene = name;
    if (name === 'cemetery') document.body.classList.remove('is-departing');
    if (name === 'cemetery') window.dispatchEvent(new CustomEvent('crypto-graveyard:restore-arrival', { detail:{ force:['mausoleum', 'journal'].includes(fromScene) } }));
    document.querySelectorAll('.nav-list a[data-scene-target]').forEach((a) => {
      if (a.dataset.sceneTarget === NAV_SECTION[name]) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = titleFor(name);
  }

  function titleFor(name) {
    const titles = { cemetery: 'The Cemetery', mausoleum: 'The Mausoleum', theatre: 'The Autopsy Theatre', departure: 'Leaving the Graveyard', book: 'Case Book', evidence: 'Evidence Lab', 'case-closed': 'Case Closed' };
    return titles[name] ? `${titles[name]}: Crypto Graveyard` : 'Crypto Graveyard: Where Failed Projects Rest in Peace';
  }

  function focusHeading(name) {
    const heading = scenes.get(name)?.querySelector('[data-scene-heading]') || scenes.get(name)?.querySelector('h1, h2');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }

  /**
   * Navigate to a room.
   * @param {string} name
   * @param {object} params    e.g. { id: 'ftx' } for the theatre
   * @param {object} options   { transition: 'fog'|'grave'|'dusk'|'thread', fromHistory, initial }
   */
  async function go(name, params = {}, options = {}) {
    if (busy || !scenes.has(name)) return false;
    const sameRoom = name === current && (name !== 'theatre' || params.id === controllers.theatre.currentId());
    if (sameRoom && !options.initial) return false;
    busy = true;
    ghosts.interrupt();
    document.body.classList.add('is-world-transitioning');
    const from = current;
    // The Mausoleum's Back control always returns to the one cemetery arrival
    // scene (#cemetery). There is no second cemetery route.
    if (from === 'mausoleum' && name === 'cemetery') options = { ...options, fromBack: true };
    if ((name === 'book' || name === 'evidence') && params.id) updateState(state => { state.selectedCase = params.id; });
    const controller = controllers[name];
    const instant = options.initial || reducedMotion();
    const kind = options.transition || 'fog';
    // 'curl': the caller draws its own full-viewport cover (the book-to-Evidence
    // Room page curl), so the room swaps with no veil, wait or arrival animation.
    const bare = kind === 'curl' && !instant;
    try {
      if (!instant && !bare) {
        if (kind === 'grave' && controllers[from]?.beforeLeave) await controllers[from].beforeLeave(params);
        playEffect('transition');
        veil.dataset.kind = kind;
        veil.classList.add('is-covering');
        await wait(kind === 'dusk' ? 1100 : kind === 'thread' ? 620 : 560);
      }
      // Prepare while covered: data loads behind the veil, never on a blank screen.
      // The room's own artwork is finished (usually long since) before the veil lifts, so it never
      // appears as bare placeholders. Bounded, so a stalled file cannot trap the visitor: 8 s for
      // every room, and for the Mausoleum a 30 s fail-open guard (its art is the room).
      await ensureTier(name, name === 'mausoleum' ? 30000 : 8000).catch(() => {});
      if (controller?.prepare) {
        try { await controller.prepare(params); }
        catch (error) { console.error(error); }
      }
      controllers[from]?.leave?.();
      document.querySelectorAll('video').forEach((video) => {
        if (!scenes.get(name)?.contains(video)) { video.pause(); try { video.currentTime = 0; } catch {} }
      });
      if (!options.fromHistory && !options.fromBack && !options.initial && from !== name && name !== 'departure') routeStack.push({ name: from, params: from === 'theatre' ? { id: controllers.theatre.currentId() } : {} });
      if (name === 'departure') routeStack.length = 0;
      activate(name);
      if (!options.fromHistory && !options.initial) history.pushState({ name, params }, '', hashFor(name, params));
      if (options.initial) history.replaceState({ name, params }, '', hashFor(name, params));
      const el = scenes.get(name);
      if (!instant && !bare) {
        el.classList.remove('is-arriving');
        void el.offsetWidth;
        el.classList.add('is-arriving');
        if (kind === 'thread') el.classList.add('is-thread-pulling');
      }
      controller?.enter?.(params, { instant: instant || bare });
      if (name === 'cemetery') window.dispatchEvent(new Event('crypto-graveyard:restore-arrival'));
      if (!options.initial) focusHeading(name);
      if (!instant && !bare) {
        veil.classList.remove('is-covering');
        await wait(kind === 'dusk' ? 1200 : kind === 'thread' ? 960 : 820);
        el.classList.remove('is-arriving');
        el.classList.remove('is-thread-pulling');
      }
    } finally {
      busy = false;
        document.body.classList.remove('is-world-transitioning');
      ghosts.refresh();
    }
    return true;
  }

  // ── Delegated navigation: nav links, return buttons and [data-go] controls ──
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-scene-target], [data-go]');
    if (!target) return;
    const name = target.dataset.go || target.dataset.sceneTarget;
    if (!scenes.has(name)) return;
    event.preventDefault();
    const toggle = document.querySelector('.nav-toggle');
    if (toggle?.getAttribute('aria-expanded') === 'true') toggle.click();
    const params = target.dataset.case ? { id: target.dataset.case } : {};
    const options = { transition: target.dataset.transition || 'fog' };
    if (busy) {
      if (queuedNavigation) return;
      queuedNavigation = true;
      const retry = async () => {
        while (busy) await wait(50);
        queuedNavigation = false;
        go(name, params, options);
      };
      retry();
      return;
    }
    go(name, params, options);
  });

  window.addEventListener('popstate', () => {
    const { name, params } = parseHash();
    go(name, params, { fromHistory: true, transition: 'fog' });
  });

  // Exit plays the supplied closing film, then returns to the entrance.
  const exitButton = document.querySelector('#world-exit');
  exitButton?.addEventListener('click', () => {
    if (busy || current === 'departure') return;
    document.body.classList.add('is-departing');
    // The dusk transition awaits before the departure controller is entered,
    // which can outlast Chrome's user-activation window. Start the muted film
    // in the Exit click itself so the later controller play() remains allowed.
    const closingVideo = scenes.get('departure')?.querySelector('#closing-video');
    if (closingVideo) {
      applyResponsiveVideo(closingVideo);
      closingVideo.muted = true;
      closingVideo.volume = 0;
      let gateCueFrame = null;
      let gateCueStarted = false;
      const stopWaitingForGateFrame = () => {
        gateCueStarted = true;
        closingVideo.removeEventListener('timeupdate', playClosingCueAtGateMotion);
        if (gateCueFrame !== null) closingVideo.cancelVideoFrameCallback?.(gateCueFrame);
      };
      const playClosingCueAtGateMotion = (_now, metadata) => {
        if (gateCueStarted) return;
        const filmTime = metadata?.mediaTime ?? closingVideo.currentTime;
        if (filmTime < 3.3) {
          if (typeof closingVideo.requestVideoFrameCallback === 'function') {
            gateCueFrame = closingVideo.requestVideoFrameCallback(playClosingCueAtGateMotion);
          }
          return;
        }
        stopWaitingForGateFrame();
        playGateCue('close');
      };
      if (typeof closingVideo.requestVideoFrameCallback === 'function') {
        gateCueFrame = closingVideo.requestVideoFrameCallback(playClosingCueAtGateMotion);
      } else {
        closingVideo.addEventListener('timeupdate', playClosingCueAtGateMotion);
      }
      ['ended', 'error'].forEach((eventName) => closingVideo.addEventListener(eventName, () => {
        stopWaitingForGateFrame();
      }, { once: true }));
      closingVideo.play().catch(() => {});
    }
    go('departure', {}, { transition: 'dusk' }).then((started) => {
      if (!started && current !== 'departure') document.body.classList.remove('is-departing');
    });
  });

  // ── Sound button: controls the enabled sound palette (see sound.js).
  const soundButton = document.querySelector('#world-sound');
  const soundLabel = soundButton?.querySelector('.world-sound__label');
  const renderSound = (on) => {
    if (!soundButton) return;
    // Without Web Audio support the icon stays visible as an inactive control.
    const available = soundSupported();
    soundButton.hidden = false;
    if (!available) on = false;
    soundButton.setAttribute('aria-disabled', String(!available));
    soundButton.setAttribute('aria-pressed', String(on));
    soundButton.setAttribute('aria-label', !available ? 'Sound is temporarily unavailable' : on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on');
    soundButton.title = !available ? 'Sound is temporarily unavailable' : '';
    if (soundLabel) soundLabel.textContent = !available ? 'Sound unavailable' : on ? 'Sound on' : 'Sound off';
    // Video soundtracks are not part of the enabled sound palette; keep them muted.
    document.querySelectorAll('video').forEach((video) => { video.muted = true; video.volume = 0; });
  };
  if (soundButton) {
    const wantsSound = getState().sound;
    renderSound(wantsSound);
    if (wantsSound) {
      // Browsers suspend audio after refresh until a user gesture. Resume on
      // the visitor's first interaction, except when they are toggling sound
      // itself, so the button's own click never immediately reverses state.
      const resume = (event) => {
        if (soundButton.contains(event.target)) return;
        const on = setSoundEnabled(true);
        if (!on) return;
        updateState((state) => { state.sound = true; });
        renderSound(true);
        window.removeEventListener('pointerdown', resume);
        window.removeEventListener('keydown', resume);
      };
      window.addEventListener('pointerdown', resume);
      window.addEventListener('keydown', resume);
    }
    soundButton.addEventListener('click', () => {
      if (soundButton.getAttribute('aria-disabled') === 'true') return;
      const next = soundButton.getAttribute('aria-pressed') !== 'true';
      const on = setSoundEnabled(next);
      updateState((state) => { state.sound = on; });
      renderSound(on);
    });
  }
  window.addEventListener('crypto-graveyard:sound-start', () => {
    const on = setSoundEnabled(true);
    updateState((state) => { state.sound = on; });
    renderSound(on);
  });

  // A small click gives button presses tactile feedback. Book navigation has
  // its own page-turn sound, so don't layer a second cue over that movement.
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('button') : null;
    if (!target || target.disabled || target.hidden || target.id === 'book-prev' || target.id === 'book-next' || target.classList.contains('book-open')) return;
    playUiClick();
  });

  // Header height drives nothing in the frozen stage; it is exposed for rooms.
  const header = document.querySelector('.site-header');
  const syncHeader = () => document.documentElement.style.setProperty('--world-header', `${header?.offsetHeight || 0}px`);
  if (header) new ResizeObserver(syncHeader).observe(header);
  syncHeader();

  document.documentElement.dataset.storage = isPersistent() ? 'persistent' : 'memory';

  // Initial route.
  const initial = parseHash();
  if (initial.name === 'cemetery') {
    activate('cemetery');
  } else {
    go(initial.name, initial.params, { initial: true });
  }

  // Compatibility for the frozen intro, which calls showScene('mausoleum').
  return (name) => go(name, {}, { transition: 'fog' });
}
