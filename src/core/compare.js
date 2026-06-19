/**
 * The comparison engine.
 *
 * Recursively walks `expected` and `actual` in lock-step, accumulating a
 * weighted (matched, total) leaf tally and a flat list of human-readable diffs.
 * Equality means "no diffs"; the score is matched/total, so partially-correct
 * structured output still earns partial credit — exactly what you want when
 * grading an LLM in CI.
 */

import { normalizeOptions, scalarsEqual } from './normalize.js';
import { isScalar, leafCount } from './size.js';
import { DiffKind } from './types.js';

/** @typedef {import('./types.js').Options} Options */
/** @typedef {import('./types.js').Result} Result */

/**
 * Compare an expected value against an actual value.
 * @param {*} expected
 * @param {*} actual
 * @param {Partial<Options>} [options]
 * @returns {Result}
 */
export function compare(expected, actual, options = {}) {
  const o = normalizeOptions(options);
  const { matched, total, diffs } = walk(expected, actual, '$', o);
  const score = total === 0 ? 1 : matched / total;
  return { equal: diffs.length === 0, score, matched, total, diffs };
}

function walk(exp, act, path, o) {
  const expScalar = isScalar(exp);
  const actScalar = isScalar(act);

  if (expScalar && actScalar) {
    if (scalarsEqual(exp, act, o)) return tally(1, 1, []);
    return tally(0, 1, [{ path, kind: DiffKind.VALUE, expected: exp, actual: act }]);
  }

  const expArr = Array.isArray(exp);
  const actArr = Array.isArray(act);
  if (expScalar !== actScalar || expArr !== actArr) {
    // shape disagreement (scalar vs container, or array vs object)
    return tally(0, leafCount(exp), [{ path, kind: DiffKind.TYPE, expected: exp, actual: act }]);
  }

  return expArr ? walkArray(exp, act, path, o) : walkObject(exp, act, path, o);
}

function walkObject(exp, act, path, o) {
  let matched = 0;
  let total = 0;
  const diffs = [];

  for (const k of Object.keys(exp)) {
    const childPath = joinKey(path, k);
    if (isIgnored(k, childPath, o)) continue;
    if (!Object.prototype.hasOwnProperty.call(act, k)) {
      total += leafCount(exp[k]);
      diffs.push({ path: childPath, kind: DiffKind.MISSING, expected: exp[k] });
      continue;
    }
    const r = walk(exp[k], act[k], childPath, o);
    matched += r.matched;
    total += r.total;
    diffs.push(...r.diffs);
  }

  if (o.extraKeys === 'penalize') {
    for (const k of Object.keys(act)) {
      if (Object.prototype.hasOwnProperty.call(exp, k)) continue;
      const childPath = joinKey(path, k);
      if (isIgnored(k, childPath, o)) continue;
      total += leafCount(act[k]);
      diffs.push({ path: childPath, kind: DiffKind.UNEXPECTED, actual: act[k] });
    }
  }

  return tally(matched, total, diffs);
}

function walkArray(exp, act, path, o) {
  return o.arrays === 'set'
    ? walkArraySet(exp, act, path, o)
    : walkArrayOrdered(exp, act, path, o);
}

function walkArrayOrdered(exp, act, path, o) {
  let matched = 0;
  let total = 0;
  const diffs = [];
  const n = Math.max(exp.length, act.length);

  for (let i = 0; i < n; i++) {
    const childPath = `${path}[${i}]`;
    if (i >= act.length) {
      total += leafCount(exp[i]);
      diffs.push({ path: childPath, kind: DiffKind.MISSING, expected: exp[i] });
    } else if (i >= exp.length) {
      if (o.extraKeys === 'penalize') {
        total += leafCount(act[i]);
        diffs.push({ path: childPath, kind: DiffKind.UNEXPECTED, actual: act[i] });
      }
    } else {
      const r = walk(exp[i], act[i], childPath, o);
      matched += r.matched;
      total += r.total;
      diffs.push(...r.diffs);
    }
  }

  if (exp.length !== act.length && (exp.length > act.length || o.extraKeys === 'penalize')) {
    diffs.push({ path, kind: DiffKind.ARRAY_LENGTH, expected: exp.length, actual: act.length });
  }
  return tally(matched, total, diffs);
}

function walkArraySet(exp, act, path, o) {
  let matched = 0;
  let total = 0;
  const diffs = [];
  const used = new Set();

  for (let i = 0; i < exp.length; i++) {
    const childPath = `${path}[${i}]`;
    let best = -1;
    let bestScore = -1;
    let bestRes = null;
    for (let j = 0; j < act.length; j++) {
      if (used.has(j)) continue;
      const r = walk(exp[i], act[j], childPath, o);
      const s = r.total === 0 ? 1 : r.matched / r.total;
      if (s > bestScore) {
        bestScore = s;
        best = j;
        bestRes = r;
      }
    }
    if (best === -1) {
      total += leafCount(exp[i]);
      diffs.push({ path: childPath, kind: DiffKind.MISSING, expected: exp[i] });
      continue;
    }
    used.add(best);
    matched += bestRes.matched;
    total += bestRes.total;
    diffs.push(...bestRes.diffs);
  }

  if (o.extraKeys === 'penalize') {
    for (let j = 0; j < act.length; j++) {
      if (used.has(j)) continue;
      total += leafCount(act[j]);
      diffs.push({ path: `${path}[?]`, kind: DiffKind.UNEXPECTED, actual: act[j] });
    }
  }
  return tally(matched, total, diffs);
}

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
function joinKey(path, key) {
  return IDENT.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`;
}

function isIgnored(key, path, o) {
  if (o.ignoreKeys.length === 0) return false;
  const bare = path.startsWith('$.') ? path.slice(2) : path;
  return o.ignoreKeys.includes(key) || o.ignoreKeys.includes(path) || o.ignoreKeys.includes(bare);
}

function tally(matched, total, diffs) {
  return { matched, total, diffs };
}
