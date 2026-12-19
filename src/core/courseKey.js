// Normalize UniTime course strings to match bundled grade-data keys (e.g. "MA 26100").

/**
 * @param {string} course  Raw text like "MA 26100" or "ma  26100"
 * @returns {string}
 */
export function normalizeCourseKey(course) {
  const t = String(course || '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  // Allow section suffixes like "MA 26100-001" (common in UniTime spillover rows).
  const m = t.match(/^([A-Za-z&]{2,})\s+(\d{3,5})/);
  if (!m) return t.toUpperCase();
  return `${m[1].toUpperCase()} ${m[2]}`;
}

/**
 * Daniels renamed former MGMT courses onto department prefixes (QM, ACCT, FIN, …)
 * while BoilerGrades history is still keyed by MGMT. Keep the live UniTime key
 * first, then fall back to the historical MGMT number when that is the only
 * bundled GPA record.
 * @param {string} course
 * @returns {string[]}
 */
const DANIELS_MGMT_PREFIXES = new Set([
  'QM',
  'ACCT',
  'FIN',
  'MKTG',
  'MIS',
  'STRT',
  'SCOM',
  'REAL',
  'OBHR',
]);

export function gradesLookupKeys(course) {
  const key = normalizeCourseKey(course);
  if (!key) return [];
  const keys = [key];
  const m = key.match(/^([A-Z&]{2,})\s+(\d{3,5})$/);
  if (m && DANIELS_MGMT_PREFIXES.has(m[1])) {
    const legacy = `MGMT ${m[2]}`;
    if (legacy !== key) keys.push(legacy);
  }
  return keys;
}
