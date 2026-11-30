/**
 * inspect-media.mjs — inspects a project video in a real browser engine.
 *
 * Usage: node scripts/inspect-media.mjs [video-path] [frame-output-dir]
 * (default video: assets/opening-scene-landscape.mp4)
 *
 * Reports duration, dimensions, decodability and whether the browser decodes
 * an audio track, and saves evenly spaced still frames as PNGs so the
 * content can be reviewed (for captions, poster selection and flashing).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from './dev-server.mjs';
import { launchBrowser } from './lib/cdp.mjs';

const videoPath = process.argv[2] || 'assets/opening-scene-landscape.mp4';
const outDir = process.argv[3];
const server = createServer().listen(8191, '127.0.0.1');
const browser = await launchBrowser({ port: 9341 });
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:8191/scripts/lib/blank.html');
  const meta = await page.eval(`new Promise((resolve) => {
    const v = document.createElement('video');
    v.muted = true; v.preload = 'auto'; v.src = ${JSON.stringify('/' + videoPath)};
    v.onerror = () => resolve({ error: v.error && v.error.code });
    v.onloadeddata = async () => {
      try { await v.play(); } catch (e) {}
      setTimeout(() => {
        v.pause();
        resolve({ duration: v.duration, width: v.videoWidth, height: v.videoHeight,
          audioBytes: v.webkitAudioDecodedByteCount, videoBytes: v.webkitVideoDecodedByteCount,
          canPlayMp4: v.canPlayType('video/mp4') });
      }, 1500);
    };
    document.body.append(v); window.__v = v;
  })`);
  console.log(JSON.stringify(meta));
  if (outDir && !meta.error) {
    mkdirSync(outDir, { recursive: true });
    const n = 8;
    for (let i = 0; i < n; i++) {
      const t = Math.min(meta.duration - 0.05, (meta.duration * i) / (n - 1));
      const dataUrl = await page.eval(`new Promise((resolve) => {
        const v = window.__v; v.currentTime = ${t};
        v.onseeked = () => { const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * v.videoHeight / v.videoWidth);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); resolve(c.toDataURL('image/png')); };
      })`);
      writeFileSync(join(outDir, `frame-${String(i).padStart(2, '0')}-${t.toFixed(2)}s.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
    }
    // Mean frame-to-frame luminance change, sampled at 10 fps, to screen for flashing.
    const flash = await page.eval(`new Promise(async (resolve) => {
      const v = window.__v; const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d');
      const lum = []; for (let t = 0; t < v.duration; t += 0.1) {
        await new Promise((r) => { v.onseeked = r; v.currentTime = t; });
        g.drawImage(v, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let s = 0;
        for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        lum.push(s / (d.length / 4) / 255);
      }
      let maxJump = 0, bigJumps = 0; for (let i = 1; i < lum.length; i++) { const j = Math.abs(lum[i] - lum[i - 1]); maxJump = Math.max(maxJump, j); if (j > 0.1) bigJumps++; }
      resolve({ samples: lum.length, maxLuminanceJump: +maxJump.toFixed(3), jumpsOver10pct: bigJumps });
    })`);
    console.log(JSON.stringify(flash));
  }
  await page.close();
} finally {
  await browser.close();
  server.close();
}
