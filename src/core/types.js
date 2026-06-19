/**
 * Shared constants and JSDoc typedefs for outmatch.
 */

/** Kinds of differences the engine can report. */
export const DiffKind = Object.freeze({
  VALUE: 'value_mismatch', // both present, scalars differ
  TYPE: 'type_mismatch', // expected container vs actual scalar (or vice-versa)
  MISSING: 'missing_key', // present in expected, absent in actual
  UNEXPECTED: 'unexpected_key', // present in actual, absent in expected
  ARRAY_LENGTH: 'array_length', // ordered arrays of different length
});

/**
 * @typedef {Object} Options
 * @property {number} tolerance      Absolute numeric tolerance.
 * @property {number} relTolerance   Relative numeric tolerance (0..1).
 * @property {boolean} ignoreCase    Case-insensitive string compare.
 * @property {boolean} trim          Trim strings before compare.
 * @property {boolean} coerceNumbers Treat numeric strings as numbers.
 * @property {'ordered'|'set'} arrays        Array comparison mode.
 * @property {'penalize'|'ignore'} extraKeys How to treat keys only in actual.
 * @property {string[]} ignoreKeys   Key names/paths to skip entirely.
 */

/**
 * @typedef {Object} Diff
 * @property {string} path     Dotted JSON path, e.g. "user.tags[0]".
 * @property {string} kind     One of {@link DiffKind}.
 * @property {*} [expected]    Expected value at this path (when relevant).
 * @property {*} [actual]      Actual value at this path (when relevant).
 */

/**
 * @typedef {Object} Result
 * @property {boolean} equal   True when there are no diffs.
 * @property {number} score    Similarity in [0,1] (matched leaves / total leaves).
 * @property {number} matched  Weighted count of matching leaves.
 * @property {number} total    Weighted count of compared leaves.
 * @property {Diff[]} diffs    All differences found.
 */
