import { test } from 'node:test';
import assert from 'node:assert/strict';
import { batchCompare } from '../src/core/batch.js';

test('batchCompare summarizes pass rate at exact threshold', () => {
  const exp = [{ a: 1 }, { a: 2 }, { a: 3 }];
  const act = [{ a: 1 }, { a: 0 }, { a: 3 }];
  const r = batchCompare(exp, act);
  assert.equal(r.total, 3);
  assert.equal(r.passed, 2);
  assert.equal(r.failed, 1);
  assert.equal(r.passRate, 2 / 3);
});

test('batchCompare honors minScore for partial credit', () => {
  const exp = [{ a: 1, b: 2 }];
  const act = [{ a: 1, b: 999 }]; // score 0.5
  assert.equal(batchCompare(exp, act, { minScore: 1 }).passed, 0);
  assert.equal(batchCompare(exp, act, { minScore: 0.5 }).passed, 1);
});

test('batchCompare forwards compare options', () => {
  const exp = [{ s: 0.9 }];
  const act = [{ s: 0.905 }];
  assert.equal(batchCompare(exp, act, { tolerance: 0.01 }).passed, 1);
});

test('batchCompare rejects mismatched lengths', () => {
  assert.throws(() => batchCompare([1], [1, 2]), /length mismatch/);
});

test('batchCompare reports meanScore', () => {
  const r = batchCompare([{ a: 1, b: 2 }], [{ a: 1, b: 0 }]);
  assert.equal(r.meanScore, 0.5);
});
