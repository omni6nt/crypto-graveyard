/**
 * sound.js — the single global sound system for the world environments.
 *
 * Enabled sound:
 *   ambience bed — assets/audio/haunted-graveyard-ambience.mp3, looped
 *                  gaplessly at a low level under the whole experience.
 *   evidence cues — playEvidenceCue(): thread twang, thread snap, clue tone.
 *   ghost cues    — playGhostCue(): one quiet cue per ghost encounter, driven by
 *                   ghost-encounters.js and stopped with the encounter.
 *   gate cues     — playGateCue(): the entrance recording and short edited
 *                   closing sequence, with a natural impact decay.
 *
 * Legacy sound design, kept in code but silenced by LEGACY_SOUNDS_PAUSED:
 *   synthesised wind/drone, night calls (crow/howl), playEffect() cues
 *   (fog transition, bell, gate groan, laughter, apparition) and playFile()
 *   (the old book-to-Evidence-Room page pull).
 *
 * Sound starts enabled on a first visit; the saved visitor choice is respected
 * on return. One master gain controls everything, so ambience and
 * effects can never play over each other at uncontrolled volume. The audio
 * context starts after the visitor's first gesture, and is suspended while
 * the tab is hidden. Muting fades the ambience but leaves its loop running.
 */
let ctx = null;
let master = null;
let enabled = false;
let ambienceStarted = false;
let currentScene = 'cemetery';
let nightCallTimer = 0;

// The older synthesised ambience and effects stay silent while the final
// sound palette is introduced one sound at a time. Only the ambience bed
// below is enabled. Keep this switch so the old design can be restored later.
const LEGACY_SOUNDS_PAUSED = true;

export const AMBIENCE_URL = 'assets/audio/haunted-graveyard-ambience.mp3';
const GATE_CUE_URL = 'assets/audio/gate-heavy-open-close-pixabay.mp3';
const GATE_CLOSE_CUE_URL = 'assets/audio/gate-close-sequence.mp3';
const GATE_CUE_SEGMENTS = {
  open: { offset: 0.05, duration: 2.5 },
  close: { offset: 0, duration: 1.9 },
};
const GATE_CUE_PLAYBACK_RATE = { open: 1, close: 0.88 };
const GATE_CUE_LEVEL = 0.16;
const GATE_CLOSE_TAIL_SECONDS = 0.48;
const GATE_CUE_MAX_LATENESS_MS = 300;
let gateCueRequest = 0;
let activeGateCue = null;
const PAGE_TURN_URL = 'assets/transition/page-pull.wav';
let pageTurnSource = null;
// Ghost encounter cues (AlesiaDavina, Pixabay Content License; see assets/CREDITS.md).
// 'breath' is excerpted for the apparition; 'passing' serves wanderer, watcher and procession.
export const GHOST_CUE_URLS = {
  breath: 'assets/audio/ghostly-breath-alesiadavina.mp3',
  passing: 'assets/audio/ghostly-passing-alesiadavina.mp3',
};
// Subtle levels on the shared master gain. The ambience bed plays at about -44 dBFS RMS.
const GHOST_CUE_LEVEL = { breath: 0.07, passing: 0.09 };
const GHOST_CUE_FADE = { breath: { in: 0.45, out: 0.7 }, passing: { in: 0.35, out: 0.9 } };
// The breath recording is silent for its first ~0.1 s; its natural swell starts just after.
export const BREATH_EXCERPT_START = 0.15;
const GHOST_CUE_STOP_FADE = 0.06; // seconds, avoids a click when a cue is cancelled
const ghostBuffers = new Map();
let ghostCue = null; // at most one ghost cue exists at a time
// Gentle bed under the experience (master is 1). The file itself is mastered
// quietly (about -38.5 dBFS RMS), so 0.5 plays at roughly -44.5 dBFS RMS.
const AMBIENCE_LEVEL = 0.5;
const AMBIENCE_FADE_IN = 2.5;  // seconds
const AMBIENCE_FADE_OUT = 0.8; // seconds
// Samples quieter than this at the very start/end are treated as MP3 encoder
// padding and skipped by the loop, so the loop point has no silent gap.
const PADDING_THRESHOLD = 1e-4;

let ambienceBed = null; // { source, gain } once the file has decoded and started
let ambienceLoading = null;
const activeEvidencePulls = new Set();

function makeNoiseBuffer(context, seconds = 4) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown noise: soft, low rumble
    data[i] = last * 3.5;
  }
  return buffer;
}

function ensureContext() {
  if (ctx) return true;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return false;
  try {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    return true;
  } catch {
    ctx = null;
    return false;
  }
}

function startAmbience() {
  if (ambienceStarted || !ctx) return;
  ambienceStarted = true;
  const now = ctx.currentTime;

  // Wind: looping brown noise, low-passed, with a slow gust LFO on its gain.
  const wind = ctx.createBufferSource();
  wind.buffer = makeNoiseBuffer(ctx);
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 520;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.22;
  const gust = ctx.createOscillator();
  gust.frequency.value = 0.07;
  const gustDepth = ctx.createGain();
  gustDepth.gain.value = 0.12;
  gust.connect(gustDepth).connect(windGain.gain);
  wind.connect(windFilter).connect(windGain).connect(master);
  wind.start(now);
  gust.start(now);

  // Drone: two very quiet low sines with a slow tremolo.
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.035;
  const trem = ctx.createOscillator();
  trem.frequency.value = 0.11;
  const tremDepth = ctx.createGain();
  tremDepth.gain.value = 0.015;
  trem.connect(tremDepth).connect(droneGain.gain);
  for (const f of [55, 82.4]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    osc.connect(droneGain);
    osc.start(now);
  }
  droneGain.connect(master);
  trem.start(now);
}

function rampParam(param, target, seconds) {
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(target, now + seconds);
}

function rampMaster(target, seconds = 0.6) {
  if (!ctx || !master) return;
  rampParam(master.gain, target, seconds);
}

/**
 * Find the audible span of a decoded buffer, skipping near-silent encoder
 * padding at either end. Returns loop points in seconds.
 */
function audibleSpan(buffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  const loud = (i) => channels.some((data) => Math.abs(data[i]) > PADDING_THRESHOLD);
  let first = 0;
  while (first < buffer.length - 1 && !loud(first)) first++;
  let last = buffer.length - 1;
  while (last > first && !loud(last)) last--;
  if (last <= first) return { start: 0, end: buffer.duration };
  return { start: first / buffer.sampleRate, end: (last + 1) / buffer.sampleRate };
}

/** Load the ambience file once and start it looping, then fade it in. */
function startAmbienceBed() {
  if (!ctx || !master) return;
  if (ambienceBed) {
    rampParam(ambienceBed.gain.gain, AMBIENCE_LEVEL, AMBIENCE_FADE_IN);
    return;
  }
  if (ambienceLoading) return;
  ambienceLoading = loadSample(AMBIENCE_URL)
    .then((buffer) => {
      if (!ctx || ambienceBed) return;
      const { start, end } = audibleSpan(buffer);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = end;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(master);
      source.start(ctx.currentTime, start);
      ambienceBed = { source, gain };
      // If the visitor turned sound off while the file was loading, stay silent.
      if (enabled) rampParam(gain.gain, AMBIENCE_LEVEL, AMBIENCE_FADE_IN);
    })
    .catch((error) => console.warn('[sound] could not load ambience', AMBIENCE_URL, error))
    .finally(() => { ambienceLoading = null; });
}

function fadeOutAmbienceBed() {
  if (!ctx) return;
  if (ambienceBed) rampParam(ambienceBed.gain.gain, 0, AMBIENCE_FADE_OUT);
  // Keep the looping source and audio clock running while muted. Its gain fades
  // to zero, so unmuting fades in the current point of the loop instead of
  // restarting it. Tab visibility still suspends the context separately.
}

export function setSoundEnabled(on) {
  enabled = Boolean(on);
  if (enabled) {
    if (!ensureContext()) { enabled = false; return false; }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    rampMaster(1, 0.05);
    startAmbienceBed();
    // Decode the short page cue ahead of time so it can begin with the next
    // book gesture instead of waiting for a network fetch during the turn.
    loadSample(PAGE_TURN_URL).catch((error) => console.warn('[sound] could not preload page turn', PAGE_TURN_URL, error));
    loadSample(GATE_CUE_URL).catch((error) => console.warn('[sound] could not preload gate cue', GATE_CUE_URL, error));
    loadSample(GATE_CLOSE_CUE_URL).catch((error) => console.warn('[sound] could not preload closing gate cue', GATE_CLOSE_CUE_URL, error));
    preloadGhostCues();
    if (!LEGACY_SOUNDS_PAUSED) {
      startAmbience();
      scheduleNightCall();
    }
  } else {
    stopGateCue();
    fadeOutAmbienceBed();
    stopGhostCue();
    for (const cue of [...activeEvidencePulls]) cue.stop();
    clearTimeout(nightCallTimer);
    nightCallTimer = 0;
  }
  return enabled;
}

export function isSoundEnabled() {
  return enabled;
}

export function soundSupported() {
  return Boolean(window.AudioContext || window.webkitAudioContext);
}

export function setSoundScene(name) {
  currentScene = name;
  clearTimeout(nightCallTimer);
  nightCallTimer = 0;
  scheduleNightCall();
}

function scheduleNightCall() {
  if (LEGACY_SOUNDS_PAUSED || !enabled || !ctx || !['grounds', 'mausoleum'].includes(currentScene)) return;
  nightCallTimer = window.setTimeout(() => {
    if (!enabled) return;
    playEffect(Math.random() < 0.72 ? 'crow' : 'howl');
    scheduleNightCall();
  }, 18000 + Math.random() * 26000);
}

const sampleBuffers = new Map();
function loadSample(url) {
  let pending = sampleBuffers.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
        return response.arrayBuffer();
      })
      .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)));
    sampleBuffers.set(url, pending);
    pending.catch(() => sampleBuffers.delete(url));
  }
  return pending;
}

/** Stop a gate excerpt cleanly and invalidate any still-loading request. */
function stopGateCue() {
  gateCueRequest++;
  const cue = activeGateCue;
  activeGateCue = null;
  if (!cue) return;
  const now = ctx?.currentTime ?? 0;
  try {
    cue.gain.gain.cancelScheduledValues(now);
    cue.gain.gain.setValueAtTime(cue.gain.gain.value, now);
    cue.gain.gain.linearRampToValueAtTime(0, now + 0.06);
    cue.source.stop(now + 0.07);
  } catch { /* already ended */ }
}

/**
 * Play the entrance excerpt or the edited closing sequence. The closing cue
 * runs slightly slower and adds a quiet, short resonance after the impact.
 * Late loads are skipped so it cannot drift away from the visible movement.
 */
export function playGateCue(direction) {
  if (!['open', 'close'].includes(direction) || !enabled || !ctx || !master || document.hidden) return;
  stopGateCue();
  const cueUrl = direction === 'open' ? GATE_CUE_URL : GATE_CLOSE_CUE_URL;
  const request = gateCueRequest;
  const requestedAt = performance.now();
  loadSample(cueUrl).then((buffer) => {
    if (request !== gateCueRequest || !enabled || !ctx || !master || ctx.state !== 'running' || document.hidden) return;
    if (performance.now() - requestedAt > GATE_CUE_MAX_LATENESS_MS) return;

    const segment = GATE_CUE_SEGMENTS[direction];
    const offset = Math.min(segment.offset, Math.max(0, buffer.duration - 0.1));
    const duration = Math.min(segment.duration, buffer.duration - offset);
    if (!(duration > 0.1)) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    const playbackRate = GATE_CUE_PLAYBACK_RATE[direction];
    source.playbackRate.setValueAtTime(playbackRate, now);
    const playbackDuration = duration / playbackRate;
    const fade = Math.min(direction === 'close' ? 0.42 : 0.28, playbackDuration * 0.22);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(GATE_CUE_LEVEL, now + 0.07);
    gain.gain.setValueAtTime(GATE_CUE_LEVEL, now + playbackDuration - fade);
    gain.gain.linearRampToValueAtTime(0, now + playbackDuration);
    source.connect(gain);
    gain.connect(master);
    let tail = null;
    let tailGain = null;
    if (direction === 'close' && typeof ctx.createConvolver === 'function') {
      // A brief synthetic impulse adds a little outdoor resonance to the slam
      // without adding another downloaded sound file.
      const length = Math.ceil(ctx.sampleRate * GATE_CLOSE_TAIL_SECONDS);
      const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
        const samples = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) {
          samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.8);
        }
      }
      tail = ctx.createConvolver();
      tail.buffer = impulse;
      tailGain = ctx.createGain();
      tailGain.gain.value = 0.13;
      gain.connect(tail).connect(tailGain).connect(master);
    }
    source.onended = () => {
      window.setTimeout(() => {
        try { source.disconnect(); gain.disconnect(); tail?.disconnect(); tailGain?.disconnect(); } catch { /* already disconnected */ }
        if (activeGateCue?.source === source) activeGateCue = null;
      }, tail ? GATE_CLOSE_TAIL_SECONDS * 1000 : 0);
    };
    activeGateCue = { source, gain, tail, tailGain };
    source.start(now, offset, duration);
  }).catch((error) => console.warn('[sound] could not play gate cue', cueUrl, error));
}

/**
 * Play one audio file through the shared master gain, so the global sound
 * toggle and fades apply to it like every other effect. Returns null when
 * sound is off. Load or decode failures are logged and play nothing.
 * @returns {{stop():void}|null}
 */
export function playFile(url) {
  if (LEGACY_SOUNDS_PAUSED || !enabled || !ctx || !master) return null;
  let source = null;
  let stopped = false;
  loadSample(url).then((buffer) => {
    if (stopped || !enabled || !ctx) return;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(master);
    const playing = source;
    source.onended = () => { try { playing.disconnect(); } catch { /* already disconnected */ } if (source === playing) source = null; };
    source.start();
  }).catch((error) => console.warn('[sound] could not play', url, error));
  return {
    stop() {
      stopped = true;
      if (!source) return;
      try { source.stop(); } catch { /* not started or already ended */ }
      try { source.disconnect(); } catch { /* already disconnected */ }
      source = null;
    },
  };
}

/** Decode the ghost cues ahead of time. A cue that is not decoded when an encounter begins is skipped, never started late. */
function preloadGhostCues() {
  if (!ctx) return;
  for (const [kind, url] of Object.entries(GHOST_CUE_URLS)) {
    if (ghostBuffers.has(kind)) continue;
    loadSample(url)
      .then((buffer) => { ghostBuffers.set(kind, buffer); })
      .catch((error) => console.warn('[sound] could not preload ghost cue', url, error));
  }
}

/** Stop the current ghost cue, if any, with a very short fade. */
export function stopGhostCue() {
  ghostCue?.stop();
}

/**
 * Play one ghost encounter cue ('breath' or 'passing') through the master gain.
 * Timing is in seconds from now: the cue begins at `appearAt` and its fade-out reaches silence
 * at `visibleEnd` (when the ghost is no longer visible); the source never outlives `duration`.
 * Returns a handle whose stop() silences the cue, or null when nothing plays: sound off, tab
 * hidden, context not running, or the file not decoded yet. Only one ghost cue exists at once.
 * @returns {{stop():void}|null}
 */
export function playGhostCue(kind, { duration, appearAt = 0, visibleEnd = duration } = {}) {
  if (!GHOST_CUE_URLS[kind] || !enabled || !ctx || !master || ctx.state !== 'running' || document.hidden) return null;
  const buffer = ghostBuffers.get(kind);
  if (!buffer) { preloadGhostCues(); return null; }
  const span = visibleEnd - appearAt;
  if (!(span > 0.3) || !(duration >= visibleEnd) || !(appearAt >= 0)) return null;

  stopGhostCue(); // never overlap
  const offset = kind === 'breath' ? BREATH_EXCERPT_START : 0;
  const length = Math.min(buffer.duration - offset, duration - appearAt);
  const level = GHOST_CUE_LEVEL[kind];
  const fadeIn = Math.min(GHOST_CUE_FADE[kind].in, span * 0.3);
  const fadeOut = Math.min(GHOST_CUE_FADE[kind].out, span * 0.4);
  const t0 = ctx.currentTime;
  const start = t0 + appearAt;
  const end = start + span;

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + fadeIn);
  gain.gain.setValueAtTime(level, end - fadeOut);
  gain.gain.linearRampToValueAtTime(0, end);
  source.connect(gain).connect(master);

  let done = false;
  const release = () => {
    try { source.disconnect(); gain.disconnect(); } catch { /* already disconnected */ }
    if (ghostCue === handle) ghostCue = null;
  };
  const handle = {
    stop() {
      if (done) return;
      done = true;
      const now = ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + GHOST_CUE_STOP_FADE);
        source.stop(now + GHOST_CUE_STOP_FADE + 0.01);
      } catch { /* not started or already ended */ }
      source.onended = null;
      // Disconnect after the short fade so cancelling never clicks.
      window.setTimeout(release, (GHOST_CUE_STOP_FADE + 0.05) * 1000);
      if (ghostCue === handle) ghostCue = null;
    },
  };
  source.onended = () => { done = true; release(); };
  ghostCue = handle;
  source.start(start, offset, length);
  return handle;
}

/** Play the book page-turn cue; other legacy file cues remain muted. */
export function playBookTurn(durationMs = 760) {
  if (!enabled || !ctx || !master) return;
  loadSample(PAGE_TURN_URL).then((buffer) => {
    if (!enabled || !ctx || !master) return;
    const now = ctx.currentTime;
    const duration = Math.min(buffer.duration, Math.max(0.1, durationMs / 1000));

    // Rapid turns should never stack the tail of an earlier page sound.
    if (pageTurnSource) {
      try { pageTurnSource.stop(now); } catch { /* already stopped */ }
      try { pageTurnSource.disconnect(); } catch { /* already disconnected */ }
      pageTurnSource = null;
    }

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    const fadeDuration = Math.min(0.12, duration * 0.2);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.setValueAtTime(0.45, now + duration - fadeDuration);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    source.connect(gain).connect(master);
    source.onended = () => {
      try { source.disconnect(); gain.disconnect(); } catch { /* already disconnected */ }
      if (pageTurnSource === source) pageTurnSource = null;
    };
    pageTurnSource = source;
    // The clip duration matches Grabfold's page-turn animation. The short
    // fade prevents an abrupt cutoff at the exact end of the motion.
    source.start(now, 0, duration);
  }).catch((error) => console.warn('[sound] could not play page turn', PAGE_TURN_URL, error));
}

/**
 * Play the two-part Evidence Room handoff cue: a short rope throw followed by
 * the existing page-pull recording, timed to the visual curl's full duration.
 * Returns a stop handle so a cancelled transition or Sound toggle can silence it.
 */
export function playEvidencePull(durationMs = 1550) {
  if (!enabled || !ctx || !master) return null;

  const duration = Math.max(0.3, durationMs / 1000);
  const throwDuration = Math.min(0.2, duration * 0.16);
  const paperDelay = throwDuration * 0.8;
  const paperDuration = Math.max(0.1, duration - paperDelay);
  const sources = new Set();
  const gains = new Set();
  let stopped = false;

  const disconnectSource = (source, gain) => {
    sources.delete(source);
    gains.delete(gain);
    try { source.disconnect(); gain.disconnect(); } catch { /* already disconnected */ }
    if (!sources.size) activeEvidencePulls.delete(cue);
  };

  const cue = {
    stop() {
      if (stopped) return;
      stopped = true;
      const now = ctx?.currentTime ?? 0;
      for (const gain of gains) {
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0, now + 0.055);
        } catch { /* context may already be closed */ }
      }
      for (const source of sources) {
        try { source.stop(now + 0.06); } catch { /* already stopped */ }
      }
      if (!sources.size) activeEvidencePulls.delete(cue);
    },
  };
  activeEvidencePulls.add(cue);

  // A filtered, descending noise flick gives the red thread a quick throw.
  const now = ctx.currentTime;
  const throwBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * throwDuration), ctx.sampleRate);
  const noise = throwBuffer.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = (Math.random() * 2 - 1) * (1 - i / noise.length);
  const throwSource = ctx.createBufferSource();
  const throwFilter = ctx.createBiquadFilter();
  const throwGain = ctx.createGain();
  throwSource.buffer = throwBuffer;
  throwFilter.type = 'bandpass';
  throwFilter.Q.value = 0.7;
  throwFilter.frequency.setValueAtTime(1500, now);
  throwFilter.frequency.exponentialRampToValueAtTime(620, now + throwDuration);
  throwGain.gain.setValueAtTime(0.0001, now);
  throwGain.gain.linearRampToValueAtTime(0.075, now + 0.025);
  throwGain.gain.exponentialRampToValueAtTime(0.0001, now + throwDuration);
  throwSource.connect(throwFilter).connect(throwGain).connect(master);
  sources.add(throwSource);
  gains.add(throwGain);
  throwSource.onended = () => disconnectSource(throwSource, throwGain);
  throwSource.start(now);
  throwSource.stop(now + throwDuration);

  // The page-pull asset is already preloaded when sound is enabled. A small
  // lead lets the thread cast read first; playback rate fits the paper sound
  // to the remaining curl without changing the animation's timing.
  loadSample(PAGE_TURN_URL).then((buffer) => {
    if (stopped || !enabled || !ctx || !master) return;
    const startAt = ctx.currentTime + paperDelay;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(Math.min(1.2, Math.max(0.8, buffer.duration / paperDuration)), startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(0.28, startAt + 0.045);
    gain.gain.setValueAtTime(0.28, startAt + Math.max(0.05, paperDuration - 0.11));
    gain.gain.linearRampToValueAtTime(0.0001, startAt + paperDuration);
    source.connect(gain).connect(master);
    sources.add(source);
    gains.add(gain);
    source.onended = () => disconnectSource(source, gain);
    source.start(startAt);
    source.stop(startAt + paperDuration + 0.02);
  }).catch((error) => {
    activeEvidencePulls.delete(cue);
    console.warn('[sound] could not play Evidence Room pull', PAGE_TURN_URL, error);
  });

  return cue;
}

// An Evidence Room cue replaces the generic button click for the same gesture.
// The button handler (and a drag's pointerup) runs before the document-level
// click listener, so the cue skips exactly the next click. The short expiry
// stops it from swallowing a later, unrelated click if no click follows.
let uiClickSuppressedUntil = 0;

/** One enveloped voice: fast attack, exponential decay, auto-disconnect. */
function cueVoice(node, gainNode, startAt, stopAt) {
  node.onended = () => { try { node.disconnect(); gainNode.disconnect(); } catch { /* already disconnected */ } };
  node.start(startAt);
  node.stop(stopAt);
}

function cueTone(now, { type = 'sine', freq, bendFrom, bendTime = 0.03, peak, attack = 0.004, decay, filter }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(bendFrom ?? freq, now);
  if (bendFrom) osc.frequency.exponentialRampToValueAtTime(freq, now + bendTime);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
  (filter ? osc.connect(filter) : osc).connect(gain).connect(master);
  cueVoice(osc, gain, now, now + attack + decay + 0.02);
}

function cueNoise(now, { seconds, peak, filterType, frequency, frequencyTo, q = 0.8 }) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = buffer;
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(frequency, now);
  if (frequencyTo) filter.frequency.exponentialRampToValueAtTime(frequencyTo, now + seconds);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  src.connect(filter).connect(gain).connect(master);
  cueVoice(src, gain, now, now + seconds + 0.01);
}

/**
 * Evidence Room feedback cues. Quiet, short and distinct:
 *   'connect' — taut-thread twang after a correct connection
 *   'snap'    — quick thread snap after an incorrect connection
 *   'clue'    — subtle tone when the visitor presses Clue
 * Silent when sound is off.
 */
export function playEvidenceCue(kind) {
  if (!enabled || !ctx || !master || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (kind === 'connect') {
    // A plucked, tightly strung thread: a brief pitch settle from sharp to
    // G3, a softer octave partial, and a tiny fibrous pluck transient.
    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 2200;
    cueTone(now, { type: 'triangle', freq: 196, bendFrom: 204, bendTime: 0.04, peak: 0.055, decay: 0.42, filter: body });
    cueTone(now, { freq: 392, bendFrom: 408, bendTime: 0.04, peak: 0.018, decay: 0.26 });
    cueNoise(now, { seconds: 0.018, peak: 0.02, filterType: 'bandpass', frequency: 3000, q: 1.2 });
  } else if (kind === 'snap') {
    // A sharp, bright crack followed by a dull, falling slack of thread.
    cueNoise(now, { seconds: 0.05, peak: 0.06, filterType: 'highpass', frequency: 2400, q: 0.7 });
    const slack = ctx.createBiquadFilter();
    slack.type = 'lowpass';
    slack.frequency.value = 600;
    cueTone(now + 0.012, { type: 'sawtooth', freq: 70, bendFrom: 170, bendTime: 0.12, peak: 0.028, decay: 0.14, filter: slack });
  } else if (kind === 'clue') {
    // A soft two-partial glint, rounder and longer than the other cues.
    cueTone(now, { freq: 659.3, peak: 0.026, attack: 0.02, decay: 0.75 });
    cueTone(now + 0.06, { freq: 987.8, peak: 0.012, attack: 0.02, decay: 0.6 });
  } else {
    return;
  }
  uiClickSuppressedUntil = performance.now() + 400;
}

/** Play a very short, quiet UI click when the soundscape is enabled. */
export function playUiClick() {
  if (!enabled || !ctx || !master) return;
  if (performance.now() < uiClickSuppressedUntil) { uiClickSuppressedUntil = 0; return; }
  const now = ctx.currentTime;
  const click = ctx.createOscillator();
  const gain = ctx.createGain();
  click.type = 'sine';
  click.frequency.setValueAtTime(1180, now);
  click.frequency.exponentialRampToValueAtTime(620, now + 0.045);
  gain.gain.setValueAtTime(0.022, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  click.connect(gain).connect(master);
  click.onended = () => {
    try { click.disconnect(); gain.disconnect(); } catch { /* already disconnected */ }
  };
  click.start(now);
  click.stop(now + 0.06);
}

/** Play a short effect. Silent when sound is off. */
export function playEffect(name) {
  if (LEGACY_SOUNDS_PAUSED || !enabled || !ctx) return;
  const now = ctx.currentTime;
  if (name === 'transition') {
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, 2);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(260, now);
    band.frequency.exponentialRampToValueAtTime(1100, now + 0.7);
    band.frequency.exponentialRampToValueAtTime(240, now + 1.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.35, now + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
    src.connect(band).connect(g).connect(master);
    src.start(now);
    src.stop(now + 1.8);
  } else if (name === 'select') {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.16, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    g.connect(master);
    for (const [f, level] of [[196, 1], [294.3, 0.5], [523.1, 0.18]]) {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      og.gain.value = level;
      osc.connect(og).connect(g);
      osc.start(now);
      osc.stop(now + 2.7);
    }
  } else if (name === 'gate-open') {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = makeNoiseBuffer(ctx, 3); src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(180, now); filter.frequency.linearRampToValueAtTime(760, now + 2.4);
    const gain = ctx.createGain(); gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.16, now + .35); gain.gain.exponentialRampToValueAtTime(.0001, now + 2.8);
    src.connect(filter).connect(gain).connect(master); src.start(now); src.stop(now + 2.9);
    const hinge = ctx.createOscillator(); hinge.type = 'sawtooth'; hinge.frequency.setValueAtTime(112, now + .15); hinge.frequency.exponentialRampToValueAtTime(47, now + 2.6);
    const hg = ctx.createGain(); hg.gain.setValueAtTime(.0001, now); hg.gain.exponentialRampToValueAtTime(.045, now + .5); hg.gain.exponentialRampToValueAtTime(.0001, now + 2.9);
    const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 230; hinge.connect(hf).connect(hg).connect(master); hinge.start(now); hinge.stop(now + 3);
  } else if (name === 'howl') {
    const now = ctx.currentTime; const osc = ctx.createOscillator(); const gain = ctx.createGain();
    const vibrato = ctx.createOscillator(); const depth = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(310, now); osc.frequency.linearRampToValueAtTime(440, now + 1.4); osc.frequency.linearRampToValueAtTime(225, now + 4.2);
    vibrato.frequency.value = 5.2; depth.gain.value = 6; vibrato.connect(depth).connect(osc.frequency);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.09, now + .7); gain.gain.setValueAtTime(.08, now + 3.2); gain.gain.exponentialRampToValueAtTime(.0001, now + 4.8);
    osc.connect(gain).connect(master); osc.start(now); vibrato.start(now); osc.stop(now + 4.9); vibrato.stop(now + 4.9);
  } else if (name === 'crow') {
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * .34; const osc = ctx.createOscillator(); const gain = ctx.createGain(); const filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(610 - i * 28, start); osc.frequency.exponentialRampToValueAtTime(230, start + .25);
      filter.type = 'bandpass'; filter.frequency.value = 720; filter.Q.value = 1.7;
      gain.gain.setValueAtTime(.0001, start); gain.gain.exponentialRampToValueAtTime(.07, start + .035); gain.gain.exponentialRampToValueAtTime(.0001, start + .29);
      osc.connect(filter).connect(gain).connect(master); osc.start(start); osc.stop(start + .3);
    }
  } else if (name === 'laughter') {
    const now = ctx.currentTime;
    // A sharp, high, uneven cackle. Each syllable bends up, then drops away.
    const beats = [0, .16, .34, .68, .85, 1.02, 1.35, 1.55];
    beats.forEach((offset, i) => {
      const start = now + offset;
      const osc = ctx.createOscillator(); const gain = ctx.createGain(); const filter = ctx.createBiquadFilter();
      const base = 620 + (i % 3) * 115;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.55, start + .055);
      osc.frequency.exponentialRampToValueAtTime(base * .76, start + .2);
      filter.type = 'bandpass'; filter.frequency.value = 1350 + (i % 2) * 340; filter.Q.value = 2.2;
      gain.gain.setValueAtTime(.0001, start); gain.gain.exponentialRampToValueAtTime(.045, start + .018); gain.gain.exponentialRampToValueAtTime(.0001, start + .23);
      osc.connect(filter).connect(gain).connect(master); osc.start(start); osc.stop(start + .24);
    });
  } else if (name === 'apparition') {
    // A sudden thin shriek followed by a short, sinister laugh.
    const shriek = ctx.createOscillator(); const shriekGain = ctx.createGain(); const shriekFilter = ctx.createBiquadFilter();
    shriek.type = 'sawtooth'; shriek.frequency.setValueAtTime(1460, now); shriek.frequency.exponentialRampToValueAtTime(510, now + .46);
    shriekFilter.type = 'bandpass'; shriekFilter.frequency.value = 1750; shriekFilter.Q.value = 1.6;
    shriekGain.gain.setValueAtTime(.0001, now); shriekGain.gain.exponentialRampToValueAtTime(.075, now + .018); shriekGain.gain.exponentialRampToValueAtTime(.0001, now + .48);
    shriek.connect(shriekFilter).connect(shriekGain).connect(master); shriek.start(now); shriek.stop(now + .5);
    [0, .17, .38, .68, .88].forEach((offset, i) => {
      const start = now + .32 + offset; const osc = ctx.createOscillator(); const gain = ctx.createGain(); const filter = ctx.createBiquadFilter();
      const base = 590 + (i % 3) * 130;
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(base, start); osc.frequency.exponentialRampToValueAtTime(base * 1.6, start + .06); osc.frequency.exponentialRampToValueAtTime(base * .72, start + .21);
      filter.type = 'bandpass'; filter.frequency.value = 1460; filter.Q.value = 2.3;
      gain.gain.setValueAtTime(.0001, start); gain.gain.exponentialRampToValueAtTime(.04, start + .02); gain.gain.exponentialRampToValueAtTime(.0001, start + .24);
      osc.connect(filter).connect(gain).connect(master); osc.start(start); osc.stop(start + .25);
    });
  }
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { stopGhostCue(); ctx.suspend().catch(() => {}); }
  else if (enabled) ctx.resume().catch(() => {});
});
