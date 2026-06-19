import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOptions, scalarsEqual, numbersEqual } from '../src/core/normalize.js';

test('numbersEqual: exact match', () => {
  assert.equal(numbersEqual(1, 1, normalizeOptions({})), true);
  assert.equal(numbersEqual(1, 2, normalizeOptions({})), false);
});

test('numbersEqual: absolute tolerance', () => {
  const o = normalizeOptions({ tolerance: 0.01 });
  assert.equal(numbersEqual(1.0, 1.005, o), true);
  assert.equal(numbersEqual(1.0, 1.05, o), false);
});

test('numbersEqual: relative tolerance for large numbers', () => {
  const o = normalizeOptions({ relTolerance: 0.01 });
  assert.equal(numbersEqual(1000, 1005, o), true);
  assert.equal(numbersEqual(1000, 1500, o), false);
});

test('scalarsEqual: string trim and case', () => {
  assert.equal(scalarsEqual(' Hi ', 'hi', normalizeOptions({ trim: true, ignoreCase: true })), true);
  assert.equal(scalarsEqual(' Hi ', 'hi', normalizeOptions({})), false);
});

test('scalarsEqual: coerce numbers from strings', () => {
  assert.equal(scalarsEqual('5', 5, normalizeOptions({ coerceNumbers: true })), true);
  assert.equal(scalarsEqual('5', 5, normalizeOptions({})), false);
});

test('scalarsEqual: null and boolean handling', () => {
  assert.equal(scalarsEqual(null, null, normalizeOptions({})), true);
  assert.equal(scalarsEqual(true, true, normalizeOptions({})), true);
  assert.equal(scalarsEqual(true, false, normalizeOptions({})), false);
  assert.equal(scalarsEqual(null, 0, normalizeOptions({})), false);
});

test('normalizeOptions: fills sensible defaults', () => {
  const o = normalizeOptions({});
  assert.equal(o.tolerance, 0);
  assert.equal(o.relTolerance, 0);
  assert.equal(o.arrays, 'ordered');
  assert.equal(o.extraKeys, 'penalize');
  assert.deepEqual(o.ignoreKeys, []);
});
