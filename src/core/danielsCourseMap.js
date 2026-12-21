// Purdue Daniels moved school-wide and IBE courses off the MGMT prefix.
// Bundled BoilerGrades rows are still keyed by the historical MGMT numbers.
// DSB 25500 / DSB 29500 remain required Daniels core courses; IBE seminars
// keep the former MGMT 291xx numbers.

import { normalizeCourseKey } from './courseKey.js';

/** Prefixes whose course numbers still match the historical MGMT catalog. */
const MGMT_SUCCESSOR_PREFIXES = new Set(['DSB', 'IBE']);

/**
 * Course keys to try for GPA / review matching, live UniTime key first.
 * @param {string} [course]
 * @returns {string[]}
 */
export function courseLookupKeys(course) {
  const key = normalizeCourseKey(course);
  if (!key) return [];

  const keys = [key];
  const m = key.match(/^([A-Z&]{2,})\s+(\d{3,5})$/);
  if (m && MGMT_SUCCESSOR_PREFIXES.has(m[1])) {
    keys.push(`MGMT ${m[2]}`);
  }
  return [...new Set(keys)];
}
