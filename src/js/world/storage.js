/**
 * storage.js — versioned, fault-tolerant persistence for world state.
 *
 * Stored under one key. Everything read back is validated; malformed,
 * unknown-version or unavailable storage falls back to safe defaults and an
 * in-memory copy, so a storage failure never blocks the experience.
 *
 * Stored fields (no personal data):
 *   selectedCase  — id of the last selected grave, or null
 *   opened        — ids of cases whose Autopsy Theatre has been opened
 *   sound         — boolean sound preference (default true on first visit)
 *   bookPage      — { [caseId]: pageIndex } (used by the case book, Stage 2)
 *   evidenceViewed— { [caseId]: [evidenceId] } (used by the laboratory, Stage 3)
 */
const KEY = 'cg.world';
const VERSION = 2;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const defaults = () => ({ v: VERSION, selectedCase: null, opened: [], completed: [], sound: true, apparition: true, bookPage: {}, evidenceViewed: {}, evidenceLinks: {}, evidenceRoom: {} });

let memory = defaults();
let persistent = false;

function storageAvailable() {
  try {
    const probe = '__cg_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

function sanitize(raw) {
  const state = defaults();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || ![1, VERSION].includes(raw.v)) return state;
  if (typeof raw.selectedCase === 'string' && SLUG.test(raw.selectedCase)) state.selectedCase = raw.selectedCase;
  if (Array.isArray(raw.opened)) state.opened = [...new Set(raw.opened.filter((id) => typeof id === 'string' && SLUG.test(id)))];
  if (Array.isArray(raw.completed)) state.completed = [...new Set(raw.completed.filter((id) => typeof id === 'string' && SLUG.test(id)))];
  if (typeof raw.sound === 'boolean') state.sound = raw.sound;
  if (typeof raw.apparition === 'boolean') state.apparition = raw.apparition;
  if (raw.bookPage && typeof raw.bookPage === 'object' && !Array.isArray(raw.bookPage)) {
    for (const [id, page] of Object.entries(raw.bookPage)) {
      if (SLUG.test(id) && Number.isInteger(page) && page >= 0 && page < 10000) state.bookPage[id] = page;
    }
  }
  if (raw.evidenceViewed && typeof raw.evidenceViewed === 'object' && !Array.isArray(raw.evidenceViewed)) {
    for (const [id, list] of Object.entries(raw.evidenceViewed)) {
      if (SLUG.test(id) && Array.isArray(list)) state.evidenceViewed[id] = [...new Set(list.filter((e) => typeof e === 'string' && e.length < 120))];
    }
  }
  if (raw.evidenceLinks && typeof raw.evidenceLinks === 'object' && !Array.isArray(raw.evidenceLinks)) {
    for (const [id, links] of Object.entries(raw.evidenceLinks)) {
      if (!SLUG.test(id) || !links || typeof links !== 'object' || Array.isArray(links)) continue;
      state.evidenceLinks[id] = Object.fromEntries(Object.entries(links).filter(([claim, source]) => /^[A-Za-z][A-Za-z0-9-]*$/.test(claim) && typeof source === 'string' && source.length < 120));
    }
  }
  if (raw.evidenceRoom && typeof raw.evidenceRoom === 'object' && !Array.isArray(raw.evidenceRoom)) {
    for (const [id, links] of Object.entries(raw.evidenceRoom)) {
      if (SLUG.test(id) && Array.isArray(links)) {
        state.evidenceRoom[id] = [...new Set(links.filter((link) => typeof link === 'string' && link.length < 160))];
      }
    }
  }
  return state;
}

export function loadState() {
  persistent = storageAvailable();
  if (!persistent) { memory = defaults(); return getState(); }
  try {
    const text = window.localStorage.getItem(KEY);
    memory = text ? sanitize(JSON.parse(text)) : defaults();
  } catch {
    memory = defaults(); // malformed JSON: start clean rather than crash
  }
  return getState();
}

export function getState() {
  return structuredClone(memory);
}

export function updateState(mutator) {
  const next = structuredClone(memory);
  mutator(next);
  memory = sanitize(next);
  if (persistent) {
    try { window.localStorage.setItem(KEY, JSON.stringify(memory)); }
    catch { persistent = false; } // quota or privacy mode: keep working in memory
  }
  return getState();
}

export function isPersistent() {
  return persistent;
}
