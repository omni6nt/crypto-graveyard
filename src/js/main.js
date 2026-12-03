import { initNav } from './nav.js';
import { loadState } from './world/storage.js';
import { applyResponsiveVideo, primeResponsiveVideo } from './world/responsive-video.js';
import { prepareTier, prepareAfter, warmIntroStills, pastGate } from './world/warm.js';
import { playGateCue } from './world/sound.js';
import './world/coroner-notice.js';

function initGateCinematic(showScene) {
  const root = document.querySelector('#cemetery');
  const enter = document.querySelector('#begin-cinematic');
  const skip = document.querySelector('#skip-cinematic');
  const gateFilm = document.querySelector('#gate-film');
  const gateVideo = document.querySelector('#gate-video');
  const gateArt = document.querySelector('#gate-art');
  const dialogue = document.querySelector('#coroner-dialogue');
  const dialogueLabel = document.querySelector('#opening-dialogue-label');
  const dialogueText = document.querySelector('#opening-dialogue-text');
  const arrivalActions = document.querySelector('#cinematic-arrival-actions');
  const approachButton = document.querySelector('#approach-mausoleum');
  const images = {
    crawling: document.querySelector('#crawler-art'),
    coroner: document.querySelector('#coroner-art'),
    arrival: document.querySelector('#cemetery-arrival-art'),
  };
  if (!root || !enter || !gateVideo) return;
  // Skip is offered only while the gate video is actually playing.
  if (skip) skip.hidden = true;

  let stage = 'idle';
  // Publishes the intro stage so the ghost engine only runs once the arrival scene is showing.
  function publishStage() {
    document.body.dataset.introStage = stage;
    rememberIntroStage(stage);
    window.dispatchEvent(new CustomEvent('crypto-graveyard:introstage', { detail: { stage } }));
  }
  publishStage();
  let typingTimer = 0;
  let advanceTimer = 0;
  let revealTimer = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  gateVideo.muted = true;
  let openingCuePlayed = false;
  const playOpeningCueAtGateMotion = () => {
    if (stage !== 'gates' || openingCuePlayed || gateVideo.currentTime < 3.65) return;
    openingCuePlayed = true;
    gateVideo.removeEventListener('timeupdate', playOpeningCueAtGateMotion);
    playGateCue('open');
  };
  gateVideo.addEventListener('timeupdate', playOpeningCueAtGateMotion);
  const syncSkip = () => { if (skip) skip.hidden = !(stage === 'gates' && !gateVideo.paused && !gateVideo.ended); };
  ['playing', 'pause', 'ended', 'error'].forEach((type) => gateVideo.addEventListener(type, syncSkip));
  // Once the film is fully buffered, nothing is left competing with it: fetch the Coroner stills.
  // The Mausoleum's room and grave art start only when the film has ended and the arrival dialogue
  // begins (see the introstage listener below), at low priority, so the film is never interrupted.
  const filmBuffered = () => {
    const ranges = gateVideo.buffered;
    return gateVideo.duration > 0 && ranges.length > 0 && ranges.end(ranges.length - 1) >= gateVideo.duration - 0.3;
  };
  const prepareAfterFilm = () => {
    if (stage !== 'gates' || !filmBuffered()) return;
    warmIntroStills();
  };
  ['progress', 'playing', 'canplaythrough'].forEach((type) => gateVideo.addEventListener(type, prepareAfterFilm));
  skip?.addEventListener('click', () => showArrival());

  function typeLine(copy, done) {
    clearInterval(typingTimer);
    dialogueText.textContent = '';
    if (reducedMotion || window.matchMedia('(orientation: portrait) and (max-width: 1024px)').matches) { dialogueText.textContent = copy; done?.(); return; }
    let i = 0;
    typingTimer = window.setInterval(() => {
      dialogueText.textContent += copy[i++];
      if (i >= copy.length) { clearInterval(typingTimer); done?.(); }
    }, 25);
  }
  function showDialogue(label, copy, done) {
    dialogue.hidden = false;
    dialogueLabel.textContent = label;
    dialogueLabel.hidden = !label;
    typeLine(copy, done);
  }
  function transitionTo(name) {
    root.classList.remove('is-crawling', 'is-coroner', 'is-cemetery-arrival');
    root.classList.add(name === 'arrival' ? 'is-cemetery-arrival' : `is-${name}`);
    Object.entries(images).forEach(([key, image]) => {
      image.hidden = key !== name;
      image.setAttribute('aria-hidden', String(key !== name));
    });
  }
  function fromDark(reveal) {
    clearTimeout(revealTimer);
    root.classList.remove('is-revealing');
    root.classList.add('is-blackout');
    revealTimer = window.setTimeout(() => {
      reveal();
      root.classList.add('is-revealing');
      revealTimer = window.setTimeout(() => {
        root.classList.remove('is-blackout', 'is-revealing');
      }, 130);
    }, reducedMotion ? 0 : 420);
  }
  function showArrival() {
    if (['arrival', 'coroner', 'cemetery-arrival', 'mausoleum'].includes(stage)) return;
    gateVideo.removeEventListener('timeupdate', playOpeningCueAtGateMotion);
    warmIntroStills();
    stage = 'arrival';
    publishStage();
    clearInterval(typingTimer); clearTimeout(advanceTimer);
    gateVideo.pause();
    skip.hidden = true;
    arrivalActions.hidden = true;
    fromDark(() => {
      root.classList.remove('is-playing', 'is-entering');
      gateFilm.hidden = true;
      transitionTo('crawling');
      showDialogue('', 'What is that sound?');
      advanceTimer = window.setTimeout(showCoroner, reducedMotion ? 700 : 2600);
    });
  }
  function showCoroner() {
    if (stage !== 'arrival') return;
    stage = 'coroner';
    publishStage();
    fromDark(() => {
      transitionTo('coroner');
      // Two passages in the same dialogue box. Reading pauses start after typing finishes
      // (instantly in reduced motion), so reading time is the same in every mode.
      showDialogue('', 'Ah, another curious soul. I am the Coroner. Welcome to Crypto Graveyard.', () => {
        advanceTimer = window.setTimeout(() => {
          if (stage !== 'coroner') return;
          typeLine('The fallen leave more than names behind. Their records whisper of choices, warnings, and the moment everything changed. Come closer… shall we hear what the evidence has to say?', () => {
            advanceTimer = window.setTimeout(showCemeteryArrival, 6500);
          });
        }, 3500);
      });
    });
  }
  function showCemeteryArrival() {
    if (stage !== 'coroner') return;
    stage = 'cemetery-arrival';
    publishStage();
    fromDark(() => {
      transitionTo('arrival');
      showDialogue('The Coroner · Keeper of the Records', 'The fallen are kept in the Mausoleum, past the chapel lamps. Each grave holds a record. Read it the way a coroner would, evidence first.');
      arrivalActions.hidden = false;
    });
  }
  approachButton.addEventListener('click', () => {
    if (stage !== 'cemetery-arrival') return;
    stage = 'mausoleum';
    publishStage();
    clearInterval(typingTimer);
    showScene('mausoleum');
  });
  function resetGate() {
    clearInterval(typingTimer); clearTimeout(advanceTimer); clearTimeout(revealTimer);
    openingCuePlayed = false;
    gateVideo.removeEventListener('timeupdate', playOpeningCueAtGateMotion);
    gateVideo.pause(); gateVideo.currentTime = 0;
    stage = 'idle';
    publishStage();
    root.classList.remove('is-playing', 'is-entering', 'is-crawling', 'is-coroner', 'is-cemetery-arrival', 'is-blackout', 'is-revealing');
    gateFilm.hidden = true; enter.hidden = false; enter.disabled = false;
    skip.hidden = true; dialogue.hidden = true; arrivalActions.hidden = true;
    Object.values(images).forEach((image) => { image.hidden = true; image.setAttribute('aria-hidden', 'true'); });
  }
  window.addEventListener('crypto-graveyard:reset-gate', resetGate);
  window.addEventListener('crypto-graveyard:restore-arrival', (event) => {
    // Returning from another room (for example the Mausoleum) shows the arrival scene even if the gate intro never ran in this session.
    if (stage === 'idle' && !event.detail?.force) return;
    warmIntroStills();
    clearInterval(typingTimer); clearTimeout(advanceTimer); clearTimeout(revealTimer);
    stage = 'cemetery-arrival';
    publishStage();
    root.classList.remove('is-playing', 'is-entering', 'is-crawling', 'is-coroner', 'is-blackout', 'is-revealing');
    root.classList.add('is-cemetery-arrival');
    gateFilm.hidden = true;
    enter.hidden = true;
    skip.hidden = true;
    images.crawling.hidden = true; images.coroner.hidden = true;
    images.arrival.hidden = false; images.arrival.setAttribute('aria-hidden', 'false');
    dialogue.hidden = false;
    dialogueLabel.textContent = 'The Coroner · Keeper of the Records'; dialogueLabel.hidden = false;
    dialogueText.textContent = 'The fallen are kept in the Mausoleum, past the chapel lamps. Each grave holds a record. Read it the way a coroner would, evidence first.';
    arrivalActions.hidden = false;
  });
  function beginVideos() {
    stage = 'gates';
    openingCuePlayed = false;
    gateVideo.addEventListener('timeupdate', playOpeningCueAtGateMotion);
    gateFilm.hidden = false;
    root.classList.add('is-playing');
    // Landscape or portrait clip and matching gate poster, chosen at ENTER.
    applyResponsiveVideo(gateVideo);
    gateVideo.muted = true;
    gateVideo.onended = showArrival;
    gateVideo.onerror = showArrival;
    // The first ENTER happens while preload="none" may still leave the
    // media element without a seekable timeline. Starting playback itself
    // loads the source from the beginning, so do not seek before metadata.
    try {
      const playback = gateVideo.play();
      playback?.catch(showArrival);
    } catch {
      showArrival();
    }
  }
  enter.addEventListener('click', () => {
    if (stage !== 'idle') return;
    // ENTER is a deliberate user gesture, so start the ambience here; browsers
    // that allow playback can begin immediately while the gate film starts.
    window.dispatchEvent(new Event('crypto-graveyard:sound-start'));
    stage = 'gates';
    enter.disabled = true;
    root.classList.add('is-entering');
    // Start media in the same user gesture. Some browsers block video with
    // audio if playback waits until the button fade timer has elapsed.
    beginVideos();
    window.setTimeout(() => { enter.hidden = true; }, reducedMotion ? 0 : 340);
  });
  // While the visitor is on the closed gate, load only the entrance clip's index
  // for the current orientation (after the page and gate still have loaded).
  // ENTER re-checks the orientation and switches clip if the device rotated.
  const primeEntrance = () => {
    const onEntrance = !location.hash || location.hash === '#cemetery';
    // Keep the closed gate responsive while the visitor decides to enter. Fetch only
    // clip metadata here; play() on the ENTER gesture starts the selected film without
    // making the page's load event wait on megabytes of video data.
    if (stage === 'idle' && onEntrance) primeResponsiveVideo(gateVideo, { preload: 'metadata' });
  };
  if (document.readyState === 'complete') primeEntrance();
  else window.addEventListener('load', primeEntrance, { once: true });
}

// Refresh keeps the cemetery arrival scene. The flag lives in sessionStorage, so it
// survives a reload of this tab but a new tab starts at the closed gate. It is set
// once the intro reaches the arrival scene (kept while in the Mausoleum) and cleared
// when the gate resets or the film starts. Storage failures fall back to the gate.
const ARRIVAL_KEY = 'cg.entrance.arrived';
function rememberIntroStage(stage) {
  try {
    if (stage === 'cemetery-arrival') sessionStorage.setItem(ARRIVAL_KEY, '1');
    else if (stage === 'idle' || stage === 'gates' || stage === 'arrival' || stage === 'coroner') sessionStorage.removeItem(ARRIVAL_KEY);
  } catch { /* storage unavailable: refresh returns to the gate */ }
}
function arrivedThisTab() {
  try { return sessionStorage.getItem(ARRIVAL_KEY) === '1'; } catch { return false; }
}

function init() {
  initNav();
  loadState();
  // Read before the cinematic publishes its initial 'idle' stage, which clears the flag.
  const restoreArrival = arrivedThisTab() && (!location.hash || location.hash === '#cemetery');
  // Wire the entrance before constructing the archive rooms. This keeps the
  // supplied gate and video usable even if a later room fails to initialize.
  let showScene = () => {};
  initGateCinematic((name) => showScene(name));
  // Room artwork waits until the visitor is past the gate or heads to another room.
  // Past the gate (or after a refresh on the arrival scene) the Mausoleum is the next stop. Inside a
  // room, the room after it is prepared. world.js finishes a room's own artwork before showing it.
  window.addEventListener('crypto-graveyard:introstage', (event) => {
    if (!pastGate(event.detail?.stage)) return;
    warmIntroStills();
    prepareTier('mausoleum');
  });
  window.addEventListener('crypto-graveyard:scenechange', (event) => prepareAfter(event.detail?.to));
  // The rooms load after the gate is wired, so ENTER is live as soon as main.js runs.
  import('./world/world.js').then(({ initWorld }) => {
    try {
      showScene = initWorld();
    } catch (error) {
      console.error('The graveyard rooms could not initialize.', error);
    }
    // Show the arrival scene directly, without replaying the opening film.
    if (restoreArrival) window.dispatchEvent(new CustomEvent('crypto-graveyard:restore-arrival', { detail: { force: true } }));
  }).catch((error) => console.error('The graveyard rooms could not load.', error));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
