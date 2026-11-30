/**
 * sound.js — the single global sound system for the world environments.
 *
 * Sound is synthesised with the Web Audio API. The one file-based cue is
 * playFile(), used for the book-to-Evidence-Room page pull.
 *   ambience — night wind (filtered noise with slow gusts) and a faint low drone
 *   effects  — fog transition, bell, gate groan, crow/howl, laughter, and a
 *              breathy spectral tone when the Coroner apparition appears
 *
 * Default is muted. One master gain controls everything, so ambience and
 * effects can never play over each other at uncontrolled volume. The audio
 * context is only created after the visitor turns sound on (a user gesture),
 * and is suspended while the tab is hidden.
 */
let ctx = null;
let master = null;
let enabled = false;
let ambienceStarted = false;
let currentScene = 'cemetery';
let nightCallTimer = 0;

// Temporary project-wide mute while the final sound palette is being planned.
// Keep this single switch so the existing sound design can be restored later.
const AUDIO_PAUSED = true;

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

function rampMaster(target) {
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(target, now + 0.6);
}

export function setSoundEnabled(on) {
  if (AUDIO_PAUSED) {
    enabled = false;
    clearTimeout(nightCallTimer);
    nightCallTimer = 0;
    rampMaster(0);
    if (ctx?.state === 'running') ctx.suspend().catch(() => {});
    return false;
  }
  enabled = Boolean(on);
  if (enabled) {
    if (!ensureContext()) { enabled = false; return false; }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    startAmbience();
    rampMaster(0.55);
    scheduleNightCall();
  } else {
    rampMaster(0);
    clearTimeout(nightCallTimer);
    nightCallTimer = 0;
  }
  return enabled;
}

export function isSoundEnabled() {
  return enabled;
}

export function soundSupported() {
  return !AUDIO_PAUSED && Boolean(window.AudioContext || window.webkitAudioContext);
}

export function setSoundScene(name) {
  currentScene = name;
  clearTimeout(nightCallTimer);
  nightCallTimer = 0;
  scheduleNightCall();
}

function scheduleNightCall() {
  if (!enabled || !ctx || !['grounds', 'mausoleum'].includes(currentScene)) return;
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

/**
 * Play one audio file through the shared master gain, so the global sound
 * toggle and fades apply to it like every other effect. Returns null when
 * sound is off. Load or decode failures are logged and play nothing.
 * @returns {{stop():void}|null}
 */
export function playFile(url) {
  if (AUDIO_PAUSED || !enabled || !ctx || !master) return null;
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

/** Play a short effect. Silent when sound is off. */
export function playEffect(name) {
  if (AUDIO_PAUSED || !enabled || !ctx) return;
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
  if (document.hidden) ctx.suspend().catch(() => {});
  else if (enabled) ctx.resume().catch(() => {});
});
