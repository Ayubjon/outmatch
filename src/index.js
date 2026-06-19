/**
 * outmatch — public API.
 *
 * @example
 * import { compare } from 'outmatch';
 * const { equal, score, diffs } = compare(expected, actual, { tolerance: 0.01 });
 */

export { compare } from './core/compare.js';
export { batchCompare } from './core/batch.js';
export { normalizeOptions } from './core/normalize.js';
export { DiffKind } from './core/types.js';
