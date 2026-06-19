import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/core/compare.js';
import { DiffKind } from '../src/core/types.js';

test('null is distinct from a missing key', () => {
  const withNull = compare({ a: null }, { a: null });
  assert.equal(withNull.equal, true);
  const missing = compare({ a: null }, {});
  assert.equal(missing.equal, false);
  assert.equal(missing.diffs[0].kind, DiffKind.MISSING);
});

test('null vs scalar is a value mismatch, not a crash', () => {
  const r = compare({ a: null }, { a: 0 });
  assert.equal(r.equal, false);
  assert.equal(r.diffs[0].kind, DiffKind.VALUE);
});

test('empty containers match their twins', () => {
  assert.equal(compare({}, {}).equal, true);
  assert.equal(compare([], []).equal, true);
  assert.equal(compare({ a: [] }, { a: [] }).equal, true);
});

test('empty vs non-empty container is a type-compatible diff', () => {
  const r = compare({ a: [] }, { a: [1] });
  assert.equal(r.equal, false);
});

test('deeply nested mismatch reports a precise path', () => {
  const exp = { a: { b: { c: { d: 1 } } } };
  const act = { a: { b: { c: { d: 2 } } } };
  const r = compare(exp, act);
  assert.equal(r.diffs[0].path, '$.a.b.c.d');
});

test('array of objects in set mode gives partial credit to the best pairing', () => {
  const exp = [{ id: 1, v: 10 }, { id: 2, v: 20 }];
  const act = [{ id: 2, v: 20 }, { id: 1, v: 99 }]; // id:1 has wrong v
  const r = compare(exp, act, { arrays: 'set' });
  assert.equal(r.equal, false);
  assert.ok(r.score > 0.5 && r.score < 1); // most fields matched
});

test('keys with special characters get bracketed paths', () => {
  const r = compare({ 'a.b': 1 }, { 'a.b': 2 });
  assert.equal(r.diffs[0].path, '$["a.b"]');
});

test('relative tolerance handles large magnitudes', () => {
  const r = compare({ tokens: 1_000_000 }, { tokens: 1_000_500 }, { relTolerance: 0.001 });
  assert.equal(r.equal, true);
});

test('NaN compares equal to NaN', () => {
  assert.equal(compare({ x: NaN }, { x: NaN }).equal, true);
});
