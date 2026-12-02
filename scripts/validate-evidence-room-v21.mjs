#!/usr/bin/env node
/** Structural integration check for the approved Evidence Room V2.1 dataset. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceCases } from '../src/js/world/evidence-data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(fs.readFileSync(path.join(root, 'data/cases/index.json'), 'utf8'));
const expected = new Set(index.map(({ id }) => id));
const actual = new Set(Object.keys(evidenceCases));
const fail = (message) => { throw new Error(message); };

if (expected.size !== actual.size || [...expected].some((id) => !actual.has(id))) {
  fail('Evidence Room cases do not match the canonical case index.');
}

for (const { id, name } of index) {
  const record = evidenceCases[id];
  if (!record || record.id !== id || record.name !== name) fail(`${id}: case identity mismatch.`);
  if (!record.cards?.length || !record.edges?.length) fail(`${id}: missing cards or required relationships.`);
  if (!record.verdict?.trim() || !record.logo?.trim()) fail(`${id}: missing verdict or logo.`);
  if (!fs.existsSync(path.join(root, 'assets/logos', record.logo))) fail(`${id}: missing logo asset ${record.logo}.`);

  const cardIds = new Set(record.cards.map(({ id: cardId }) => cardId));
  if (cardIds.size !== record.cards.length) fail(`${id}: duplicate evidence card IDs.`);
  for (const card of record.cards) {
    if (!card.title?.trim() || !card.text?.trim() || !card.preview?.trim()) fail(`${id}/${card.id}: incomplete evidence card.`);
    if (!card.sources?.length || card.sources.some(({ url }) => !/^https?:\/\//.test(url || ''))) fail(`${id}/${card.id}: missing linked source records.`);
  }

  const relations = new Set();
  for (const edge of record.edges) {
    if (!cardIds.has(edge.a) || !cardIds.has(edge.b) || edge.a === edge.b) fail(`${id}: relationship points to an invalid card.`);
    if (!edge.explanation?.trim()) fail(`${id}: relationship has no explanatory feedback.`);
    const pair = [edge.a, edge.b].sort().join('|');
    if (relations.has(pair)) fail(`${id}: duplicate relationship ${pair}.`);
    relations.add(pair);
  }
}

for (const asset of ['verdict.png']) {
  if (!fs.existsSync(path.join(root, 'assets/evidence-room', asset))) fail(`Missing shared Evidence Room asset ${asset}.`);
}
for (const [folder, asset] of [['assets', 'evidence-board-reference.png'], ['assets/fonts', 'JollyLodger-Regular.ttf']]) {
  if (!fs.existsSync(path.join(root, folder, asset))) fail(`Missing shared Evidence Room asset ${asset}.`);
}

console.log(`PASS — V2.1 evidence identity, sources, assets, and relationship references are structurally valid for ${expected.size} cases.`);
console.log('NOTE — this check does not independently verify the historical claims or linked source contents.');
