/**
 * Structural sizing helpers used to weight the similarity score.
 *
 * A "leaf" is any scalar value. The score is matched-leaves / total-leaves, so
 * a wrong field deep in a big object costs less than getting the whole object
 * wrong — which matches how a human grades structured output.
 */

/**
 * @param {*} v
 * @returns {boolean} true for primitives (string, number, boolean, null/undefined).
 */
export function isScalar(v) {
  return v === null || typeof v !== 'object';
}

/**
 * Number of scalar leaves in a value. Empty containers count as 1 so that an
 * expected `[]` or `{}` is still a unit that can match or mismatch.
 * @param {*} v
 * @returns {number}
 */
export function leafCount(v) {
  if (isScalar(v)) return 1;
  if (Array.isArray(v)) {
    if (v.length === 0) return 1;
    let n = 0;
    for (const item of v) n += leafCount(item);
    return n;
  }
  const keys = Object.keys(v);
  if (keys.length === 0) return 1;
  let n = 0;
  for (const k of keys) n += leafCount(v[k]);
  return n;
}
