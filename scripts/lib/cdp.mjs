/**
 * cdp.mjs — minimal Chrome DevTools Protocol driver with no dependencies.
 *
 * Launches an installed Chrome or Edge in headless mode and exposes a small
 * page-automation API used by the browser test suite and media tools.
 * Requires Node 22+ (global WebSocket). The remote-debugging endpoint is
 * bound to 127.0.0.1 only.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launchBrowser({ port = 9333, args = [] } = {}) {
  const exe = CANDIDATES.find((p) => existsSync(p));
  if (!exe) throw new Error('No Chrome or Edge executable found. Set CHROME_PATH.');
  const profile = mkdtempSync(join(tmpdir(), 'cg-cdp-'));
  const proc = spawn(exe, [
    '--headless=new', `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--mute-audio', ...args, 'about:blank',
  ], { stdio: 'ignore' });

  let version;
  for (let i = 0; i < 80; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; }
    catch { await sleep(250); }
  }
  if (!version) { proc.kill(); throw new Error('Browser did not start.'); }

  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      data.error ? reject(new Error(data.error.message)) : resolve(data.result);
    } else if (data.method) {
      listeners.forEach((fn) => fn(data));
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

  async function newPage() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    const consoleErrors = [];
    const consoleMessages = [];
    const handlers = new Set();
    const onEvent = (data) => {
      if (data.sessionId !== sessionId) return;
      if (data.method === 'Runtime.exceptionThrown') {
        const d = data.params.exceptionDetails;
        consoleErrors.push(`exception: ${d.exception?.description || d.text}`);
      }
      if (data.method === 'Runtime.consoleAPICalled') {
        const text = data.params.args.map((a) => a.value ?? a.description).join(' ');
        consoleMessages.push(`${data.params.type}: ${text}`);
        if (data.params.type === 'error') consoleErrors.push(`console.error: ${text}`);
      }
      if (data.method === 'Log.entryAdded' && data.params.entry.level === 'error') {
        consoleErrors.push(`log: ${data.params.entry.text} ${data.params.entry.url || ''}`);
      }
      handlers.forEach((fn) => fn(data));
    };
    listeners.add(onEvent);
    await s('Page.enable'); await s('Runtime.enable'); await s('Log.enable');

    const page = {
      consoleErrors,
      consoleMessages,
      send: s,
      async eval(expr) {
        const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(`eval failed: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}\n  in: ${expr.slice(0, 200)}`);
        return r.result.value;
      },
      async goto(url) {
        const loaded = new Promise((res) => {
          const fn = (d) => { if (d.method === 'Page.loadEventFired') { handlers.delete(fn); res(); } };
          handlers.add(fn);
        });
        await s('Page.navigate', { url });
        await loaded;
      },
      async viewport(width, height = 800, mobile = width < 768) {
        await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
        await s('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
      },
      async media(features) { await s('Emulation.setEmulatedMedia', { features }); },
      async waitFor(expr, timeout = 8000) {
        const end = Date.now() + timeout;
        let last;
        while (Date.now() < end) {
          try { if (await page.eval(`Boolean(${expr})`)) return true; } catch (e) { last = e; }
          await sleep(50);
        }
        throw new Error(`Timed out waiting for: ${expr}${last ? ` (${last.message})` : ''}`);
      },
      async key(key, { shift = false } = {}) {
        const codes = { Tab: 9, Enter: 13, Escape: 27, ' ': 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, PageUp: 33, PageDown: 34 };
        const code = key === ' ' ? 'Space' : key;
        const base = { key, code, windowsVirtualKeyCode: codes[key] || 0, nativeVirtualKeyCode: codes[key] || 0, modifiers: shift ? 8 : 0 };
        if (shift) await s('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, modifiers: 8 });
        await s('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
        if (key === 'Enter' || key === ' ') await s('Input.dispatchKeyEvent', { type: 'char', ...base, text: key === 'Enter' ? '\r' : ' ' });
        await s('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
        if (shift) await s('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
        await sleep(50);
      },
      async boxOf(selector) {
        return page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return {x:r.x, y:r.y, w:r.width, h:r.height, cx:r.x+r.width/2, cy:r.y+r.height/2}; })()`);
      },
      async mouseMove(x, y) { await s('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(30); },
      async clickAt(x, y) {
        await s('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        await s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
        await s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
        await sleep(60);
      },
      async click(selector) {
        const b = await page.boxOf(selector);
        if (!b) throw new Error(`No element for click: ${selector}`);
        await page.clickAt(b.cx, b.cy);
      },
      async tap(x, y) {
        await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(80);
      },
      async swipe(x1, y, x2, steps = 6) {
        await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y }] });
        for (let i = 1; i <= steps; i++) {
          await s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + ((x2 - x1) * i) / steps, y }] });
          await sleep(16);
        }
        await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(80);
      },
      async screenshot() {
        const { data } = await s('Page.captureScreenshot', { format: 'png' });
        return Buffer.from(data, 'base64');
      },
      async close() { listeners.delete(onEvent); await send('Target.closeTarget', { targetId }).catch(() => {}); },
    };
    return page;
  }

  async function close() {
    try { await send('Browser.close'); } catch { /* ignore */ }
    ws.close();
    proc.kill();
    await sleep(400);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  return { newPage, close, executable: exe };
}
