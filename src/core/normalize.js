/**
 * Option normalization and scalar equality rules.
 *
 * The comparison engine never decides "are these two leaves equal?" itself —
 * it delegates to {@link scalarsEqual}, which applies the user's tolerance and
 * normalization options. Keeping that logic here keeps the engine pure.
 */

/** @typedef {import('./types.js').Options} Options */

const DEFAULTS = {
  tolerance: 0, // absolute numeric tolerance
  relTolerance: 0, // relative numeric tolerance (fraction of the larger magnitude)
  ignoreCase: false,
  trim: false,
  coerceNumbers: false, // treat "5" and 5 as equal
  arrays: 'ordered', // 'ordered' | 'set'
  extraKeys: 'penalize', // 'penalize' | 'ignore' — keys in actual but not expected
  ignoreKeys: [], // key names (or dotted paths) excluded from comparison
};

/**
 * Merge user options over the defaults, validating enumerated fields.
 * @param {Partial<Options>} [opts]
 * @returns {Options}
 */
export function normalizeOptions(opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  if (o.arrays !== 'ordered' && o.arrays !== 'set') {
    throw new Error(`outmatch: invalid arrays mode "${o.arrays}" (expected "ordered" or "set")`);
  }
  if (o.extraKeys !== 'penalize' && o.extraKeys !== 'ignore') {
    throw new Error(`outmatch: invalid extraKeys mode "${o.extraKeys}" (expected "penalize" or "ignore")`);
  }
  if (!Array.isArray(o.ignoreKeys)) {
    throw new Error('outmatch: ignoreKeys must be an array of strings');
  }
  return o;
}

/**
 * Numeric equality under absolute and relative tolerance.
 * @param {number} a
 * @param {number} b
 * @param {Options} o
 */
export function numbersEqual(a, b, o) {
  if (a === b) return true;
  if (Number.isNaN(a) && Number.isNaN(b)) return true;
  const diff = Math.abs(a - b);
  if (o.tolerance > 0 && diff <= o.tolerance) return true;
  if (o.relTolerance > 0) {
    const scale = Math.max(Math.abs(a), Math.abs(b));
    if (scale > 0 && diff <= o.relTolerance * scale) return true;
  }
  return false;
}

function normString(s, o) {
  let out = s;
  if (o.trim) out = out.trim();
  if (o.ignoreCase) out = out.toLowerCase();
  return out;
}

/**
 * Equality for primitive (non-container) values under the active options.
 * @param {*} a expected scalar
 * @param {*} b actual scalar
 * @param {Options} o
 */
export function scalarsEqual(a, b, o) {
  if (o.coerceNumbers) {
    const na = toNumber(a);
    const nb = toNumber(b);
    if (na !== null && nb !== null) return numbersEqual(na, nb, o);
  }
  if (typeof a === 'number' && typeof b === 'number') return numbersEqual(a, b, o);
  if (typeof a === 'string' && typeof b === 'string') return normString(a, o) === normString(b, o);
  return a === b;
}

function toNumber(v) {
  if (typeof v === 'number') return Number.isNaN(v) ? null : v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
}
