/**
 * Batch evaluation: compare two equal-length lists of JSON values pairwise
 * (e.g. expected.jsonl vs actual.jsonl) and summarize a pass rate against a
 * score threshold. This is the shape most LLM eval harnesses need for CI.
 */

import { compare } from './compare.js';

/**
 * @typedef {Object} BatchOptions
 * @property {number} [minScore=1] Score in [0,1] at/above which a row passes.
 *   Default 1 means exact (no-diff) equality is required.
 */

/**
 * @param {any[]} expectedList
 * @param {any[]} actualList
 * @param {import('./types.js').Options & BatchOptions} [options]
 * @returns {{ total:number, passed:number, failed:number, passRate:number, meanScore:number, rows:Array<{index:number, score:number, passed:boolean, result:import('./types.js').Result}> }}
 */
export function batchCompare(expectedList, actualList, options = {}) {
  if (!Array.isArray(expectedList) || !Array.isArray(actualList)) {
    throw new Error('outmatch: batchCompare expects two arrays');
  }
  if (expectedList.length !== actualList.length) {
    throw new Error(
      `outmatch: batch length mismatch (expected ${expectedList.length}, actual ${actualList.length})`,
    );
  }
  const minScore = options.minScore ?? 1;
  const rows = [];
  let passed = 0;
  let scoreSum = 0;

  for (let i = 0; i < expectedList.length; i++) {
    const result = compare(expectedList[i], actualList[i], options);
    const ok = result.score >= minScore;
    if (ok) passed++;
    scoreSum += result.score;
    rows.push({ index: i, score: result.score, passed: ok, result });
  }

  const total = expectedList.length;
  return {
    total,
    passed,
    failed: total - passed,
    passRate: total === 0 ? 1 : passed / total,
    meanScore: total === 0 ? 1 : scoreSum / total,
    rows,
  };
}
