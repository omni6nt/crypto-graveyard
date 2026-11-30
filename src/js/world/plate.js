/**
 * plate.js — fits a fixed-aspect "art plate" (painted environment plus its
 * positioned hotspots) to cover its scene, keeping a focal point in view.
 *
 * Hotspots are positioned in percentages of the plate, so they stay locked
 * to the painting at every viewport size. On narrow portrait screens the
 * plate is panned so the focal point (e.g. the Mausoleum) stays visible.
 *
 * Markup: <div data-plate data-aspect="1.7768" data-fx="0.68" data-fy="0.4">
 */
export function fitPlates(root = document) {
  const plates = [...root.querySelectorAll('[data-plate]')];
  const fit = (plate) => {
    const stage = plate.parentElement;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const aspect = Number(plate.dataset.aspect) || 16 / 9;
    const fx = Number(plate.dataset.fx ?? 0.5);
    const fy = Number(plate.dataset.fy ?? 0.5);
    let pw = w;
    let ph = w / aspect;
    if (ph < h) { ph = h; pw = h * aspect; }
    const left = Math.min(0, Math.max(w - pw, w / 2 - fx * pw));
    const top = Math.min(0, Math.max(h - ph, h / 2 - fy * ph));
    plate.style.width = `${pw}px`;
    plate.style.height = `${ph}px`;
    plate.style.left = `${left}px`;
    plate.style.top = `${top}px`;
  };
  const observer = new ResizeObserver(() => plates.forEach(fit));
  plates.forEach((plate) => { observer.observe(plate.parentElement); fit(plate); });
  return () => plates.forEach(fit);
}
