/**
 * cases.js — cached access to the case index and case records, built on the
 * existing validated data-loader. No case content is created here.
 */
import { loadCase, loadCaseIndex } from '../data-loader.js';

let indexPromise = null;
const casePromises = new Map();

export function getIndex() {
  if (!indexPromise) indexPromise = loadCaseIndex().catch((error) => { indexPromise = null; throw error; });
  return indexPromise;
}

export function getCase(id) {
  if (!casePromises.has(id)) {
    casePromises.set(id, loadCase(id).catch((error) => { casePromises.delete(id); throw error; }));
  }
  return casePromises.get(id);
}

/** Resolves every case; individual failures are returned as { id, error }. */
export async function getAllCases() {
  const index = await getIndex();
  return Promise.all(index.map((entry) => getCase(entry.id).then(
    (record) => ({ id: entry.id, name: entry.name, record }),
    (error) => ({ id: entry.id, name: entry.name, error }),
  )));
}

/** Counts the case's sources by type, e.g. { primary: 4, secondary: 5 }. */
export function sourceProfile(record) {
  const profile = { primary: 0, secondary: 0, community: 0, reported: 0, other: 0 };
  for (const source of record.sources || []) {
    const type = source && source.sourceType;
    if (type in profile) profile[type]++;
    else profile.other++;
  }
  return profile;
}
