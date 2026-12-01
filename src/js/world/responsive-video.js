/**
 * responsive-video.js — chooses the landscape or portrait clip for a <video>.
 *
 * The choice is made each time a film starts (ENTER, Exit), using the same
 * media query as the Coroner stills' <picture> sources, so the video and the
 * stills always agree. <source media> is not used because browsers pick a
 * source only once, at page load, and would keep it after a rotation.
 *
 * Markup: data-landscape-src / data-portrait-src (required) and, optionally,
 * data-landscape-poster / data-portrait-poster. The <source> child stays as the
 * landscape fallback. Audio is not touched; callers keep videos muted.
 */
export const PORTRAIT_QUERY = '(orientation: portrait) and (max-width: 1024px)';

/**
 * Loads only the metadata (sample index) of the clip for the current
 * orientation, ahead of playback, so play() can start without first fetching
 * the index. The other orientation's file is never requested. Safe to call
 * repeatedly; it does nothing once the chosen clip is primed.
 */
export function primeResponsiveVideo(video, { preload = 'metadata' } = {}) {
  if (!video) return false;
  // Point the element at the right clip first, then allow the metadata fetch.
  // Raising preload before the src swap would resume the suspended fetch of
  // the landscape fallback <source> chosen at page load, so portrait devices
  // would download both files.
  return applyResponsiveVideo(video, { preload });
}

export function applyResponsiveVideo(video, { preload } = {}) {
  if (!video) return false;
  const portrait = window.matchMedia(PORTRAIT_QUERY).matches;
  const src = video.dataset[portrait ? 'portraitSrc' : 'landscapeSrc'];
  const poster = video.dataset[portrait ? 'portraitPoster' : 'landscapePoster'];
  if (poster && video.getAttribute('poster') !== poster) video.setAttribute('poster', poster);
  const rank = { none: 0, metadata: 1, auto: 2 };
  const raise = () => { if (preload && (rank[video.preload] ?? 0) < (rank[preload] ?? 0)) video.preload = preload; };
  if (!src || video.getAttribute('src') === src) { raise(); return false; }
  video.setAttribute('src', src);
  raise();
  video.load();
  return true;
}
