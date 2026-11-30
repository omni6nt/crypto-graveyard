/**
 * departure.js — the Exit branch: leaving the graveyard early.
 *
 * Shows, honestly, which Autopsy Theatres were opened and which were not.
 * Progress is preserved; no case is ever reported as complete here. The
 * full completion and consequences experience is Stage 5.
 */
import { applyResponsiveVideo, primeResponsiveVideo } from '../responsive-video.js';

export function initDeparture(ctx, el) {
  if (!el) return {};
  const closingVideo = el.querySelector('#closing-video');
  let returning = false;
  let run = 0;

  // Load only the closing clip's index once Exit can be used (the cemetery
  // arrival or any room), so pressing Exit does not wait for it. One
  // orientation only; playback itself still starts on Exit.
  const prime = () => { if (ctx.currentScene() !== 'departure') primeResponsiveVideo(closingVideo); };
  window.addEventListener('crypto-graveyard:introstage', (event) => { if (event.detail?.stage === 'cemetery-arrival') prime(); });
  window.addEventListener('crypto-graveyard:scenechange', (event) => { if (!['cemetery', 'departure'].includes(event.detail?.to)) prime(); });

  // Opaque void-black stage until this run's first real frame is presented:
  // never the old art plate underneath, never the previous run's last frame.
  function revealOnFirstFrame(token) {
    const reveal = () => { if (token === run) el.classList.remove('is-film-pending'); };
    if (typeof closingVideo.requestVideoFrameCallback === 'function') {
      const onFrame = (now, meta) => {
        if (token !== run) return;
        if (meta.mediaTime > 1.5) { closingVideo.requestVideoFrameCallback(onFrame); return; }
        reveal();
      };
      closingVideo.requestVideoFrameCallback(onFrame);
    }
    // Fallback for browsers without requestVideoFrameCallback, and a safety net if it never fires.
    const onTime = () => {
      if (token !== run) { closingVideo.removeEventListener('timeupdate', onTime); return; }
      if (closingVideo.currentTime > 0.25 && closingVideo.readyState >= 2) { closingVideo.removeEventListener('timeupdate', onTime); reveal(); }
    };
    closingVideo.addEventListener('timeupdate', onTime);
  }

  // A lost connection can freeze the film without an 'error' event, and this
  // room has no Skip, so treat 12 s with neither playback nor download progress
  // like an error. A slow connection still fires 'progress' while it rebuffers
  // (measured: Fast 3G rebuffer pauses of 13–15 s), so slow films are not cut off.
  const STALL_MS = 12000;
  let watchdog = 0, onDownload = null;
  function stopWatchdog() {
    window.clearInterval(watchdog); watchdog = 0;
    if (onDownload) { closingVideo.removeEventListener('progress', onDownload); onDownload = null; }
  }
  function startWatchdog(token) {
    stopWatchdog();
    let last = -1, since = performance.now();
    onDownload = () => { since = performance.now(); };
    closingVideo.addEventListener('progress', onDownload);
    watchdog = window.setInterval(() => {
      if (token !== run || returning || closingVideo.ended) { stopWatchdog(); return; }
      if (document.hidden) { since = performance.now(); return; }
      if (closingVideo.currentTime > last + 0.01) { last = closingVideo.currentTime; since = performance.now(); return; }
      if (performance.now() - since > STALL_MS) { stopWatchdog(); returnToEntrance(); }
    }, 1000);
  }

  function returnToEntrance() {
    if (returning) return;
    returning = true;
    stopWatchdog();
    const navigate = () => {
      if (ctx.isBusy()) { window.setTimeout(navigate, 80); return; }
      // Reset the gate before the cemetery is shown, so the veil lifts onto the closed
      // gate and never on the previous arrival scene. With the intro idle, the
      // restore-arrival events fired by go('cemetery') leave the gate untouched.
      window.dispatchEvent(new Event('crypto-graveyard:reset-gate'));
      ctx.go('cemetery', {}, { transition: 'dusk' });
    };
    navigate();
  }

  return {
    enter() {
      if (!closingVideo) return;
      const token = ++run;
      el.classList.add('is-film-active', 'is-film-pending');
      // Landscape or portrait closing clip, chosen each time Exit is used.
      applyResponsiveVideo(closingVideo);
      closingVideo.muted = true;
      closingVideo.volume = 0;
      closingVideo.currentTime = 0;
      returning = false;
      revealOnFirstFrame(token);
      closingVideo.onended = returnToEntrance;
      closingVideo.onerror = returnToEntrance;
      closingVideo.play().catch(() => {
        closingVideo.muted = true;
        closingVideo.play().catch(returnToEntrance);
      });
      startWatchdog(token);
    },
    leave() { run++; stopWatchdog(); closingVideo?.pause(); },
  };
}
