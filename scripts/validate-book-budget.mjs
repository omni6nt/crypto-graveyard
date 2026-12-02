// Checks the short, page-sized "book" text in each case file.
//  - Page budget to reduce clipping risk on narrow phone layouts.
//  - Every source id exists in the case.
//  - Every evidence-room card's fact is present in the book text.
// Cases without a "book" block are reported as SKIPPED (the book falls back to the long text).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET = {
  identity:   { max: 3, words: 14 },
  background: { max: 5, words: 16 },
  incident:   { max: 6, words: 17 },
  causes:     { max: 6, words: 16 },
  timeline:   { max: 6, words: 12, dateWords: 3 },
  warnings:   { max: 6, words: 17 },
  aftermath:  { max: 6, words: 17 },
  lessons:    { max: 6, words: 17 },
};
// Character ceilings follow the supplied FTX pilot's measured text limits.
const MAX_PAGE_CHARS = 570, MAX_BULLET_CHARS = 115, MAX_IDENTITY_CHARS = 220;
const wc = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const words = (s) => new Set(String(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));
const sim = (a, b) => { const A = words(a), B = words(b); let n = 0; for (const w of A) if (B.has(w)) n++; return A.size ? n / A.size : 0; };

const evSrc = fs.readFileSync(path.join(root, 'src/js/world/evidence-data.js'), 'utf8');
const ev = JSON.parse(evSrc.slice(evSrc.indexOf('{'), evSrc.lastIndexOf('}') + 1));
const index = JSON.parse(fs.readFileSync(path.join(root, 'data/cases/index.json'), 'utf8'));

let errors = 0, checked = 0;
const fail = (m) => { errors++; console.error('FAIL', m); };

for (const entry of index) {
  const d = JSON.parse(fs.readFileSync(path.join(root, `data/cases/${entry.id}.json`), 'utf8'));
  if (!d.book) { console.log(`SKIPPED ${entry.id}: no "book" block yet`); continue; }
  checked++;
  const ids = new Set((d.sources || []).map((s) => s.id));
  const all = [];
  for (const [key, rule] of Object.entries(BUDGET)) {
    const block = d.book[key];
    if (!block) { fail(`${entry.id}.book.${key} is missing`); continue; }
    for (const id of block.sourceIds || []) if (!ids.has(id)) fail(`${entry.id}.book.${key}: unknown sourceId ${id}`);
    if (!block.sourceIds?.length) fail(`${entry.id}.book.${key}: sourceIds empty`);
    const rows = key === 'timeline' ? block.items : block.bullets;
    if (!Array.isArray(rows) || !rows.length) { fail(`${entry.id}.book.${key}: no ${key === 'timeline' ? 'items' : 'bullets'}`); continue; }
    if (rows.length > rule.max) fail(`${entry.id}.book.${key}: ${rows.length} entries, max ${rule.max}`);
    const texts = rows.map((r) => (key === 'timeline' ? `${r.date} ${r.text}` : r));
    const total = texts.reduce((a, t) => a + t.length, 0);
    const cap = key === 'identity' ? MAX_IDENTITY_CHARS : MAX_PAGE_CHARS;
    if (total > cap) fail(`${entry.id}.book.${key}: ${total} characters on the page, max ${cap}`);
    rows.forEach((r, i) => {
      const text = key === 'timeline' ? r.text : r;
      if (key === 'timeline' && wc(r.date) > rule.dateWords) fail(`${entry.id}.book.timeline[${i}] date too long`);
      if (wc(text) > rule.words) fail(`${entry.id}.book.${key}[${i}] has ${wc(text)} words, max ${rule.words}: "${text}"`);
      if (text.length > MAX_BULLET_CHARS) fail(`${entry.id}.book.${key}[${i}] is ${text.length} characters, max ${MAX_BULLET_CHARS}`);
      if (/\.\.\.|…/.test(text)) fail(`${entry.id}.book.${key}[${i}] contains an ellipsis`);
      all.push(text);
    });
  }
  // Coverage: each evidence-room card id must be declared in some block's "covers",
  // and the card's wording must overlap with that block's text (guards wrong mappings).
  const covered = new Map();
  for (const [key] of Object.entries(BUDGET)) {
    const block = d.book[key]; if (!block) continue;
    const rows = (key === 'timeline' ? block.items.map((r) => r.text) : block.bullets) || [];
    for (const id of block.covers || []) {
      if (!covered.has(id)) covered.set(id, []);
      covered.get(id).push(...rows);
    }
  }
  for (const card of ev[entry.id]?.cards || []) {
    const rows = covered.get(card.id);
    if (!rows) { fail(`${entry.id}: evidence card ${card.id} "${card.title}" is not listed in any book block's "covers"`); continue; }
    const best = Math.max(...rows.map((t) => sim(card.text, t)));
    if (best < 0.3) fail(`${entry.id}: card ${card.id} "${card.title}" is listed as covered but the text barely matches (best ${best.toFixed(2)})`);
  }
}
console.log(errors ? `\n${errors} problem(s).` : `\nPASS: book budget and card coverage OK for ${checked} case(s).`);
process.exit(errors ? 1 : 0);
