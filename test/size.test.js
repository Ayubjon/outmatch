import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leafCount, isScalar } from '../src/core/size.js';

test('isScalar distinguishes containers from leaves', () => {
  assert.equal(isScalar(1), true);
  assert.equal(isScalar('x'), true);
  assert.equal(isScalar(null), true);
  assert.equal(isScalar(true), true);
  assert.equal(isScalar([]), false);
  assert.equal(isScalar({}), false);
});

test('leafCount counts scalar leaves', () => {
  assert.equal(leafCount(5), 1);
  assert.equal(leafCount('hi'), 1);
  assert.equal(leafCount(null), 1);
  assert.equal(leafCount([1, 2, 3]), 3);
  assert.equal(leafCount({ a: 1, b: { c: 2, d: 3 } }), 3);
});

test('leafCount: empty containers weigh 1 (their own existence)', () => {
  assert.equal(leafCount([]), 1);
  assert.equal(leafCount({}), 1);
});

test('leafCount: nested mix', () => {
  assert.equal(leafCount({ a: [1, 2], b: { c: [3] } }), 3);
});
