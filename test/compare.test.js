import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/core/compare.js';
import { DiffKind } from '../src/core/types.js';

test('identical scalars and objects are equal with score 1', () => {
  assert.deepEqual(compare(5, 5), { equal: true, score: 1, matched: 1, total: 1, diffs: [] });
  const r = compare({ a: 1, b: 'x' }, { a: 1, b: 'x' });
  assert.equal(r.equal, true);
  assert.equal(r.score, 1);
});

test('scalar mismatch reports a value diff and partial score', () => {
  const r = compare({ a: 1, b: 2 }, { a: 1, b: 99 });
  assert.equal(r.equal, false);
  assert.equal(r.score, 0.5); // 1 of 2 leaves matched
  assert.equal(r.diffs.length, 1);
  assert.equal(r.diffs[0].kind, DiffKind.VALUE);
  assert.equal(r.diffs[0].path, '$.b');
  assert.equal(r.diffs[0].expected, 2);
  assert.equal(r.diffs[0].actual, 99);
});

test('missing key in actual', () => {
  const r = compare({ a: 1, b: { c: 2, d: 3 } }, { a: 1 });
  assert.equal(r.equal, false);
  const d = r.diffs.find((x) => x.kind === DiffKind.MISSING);
  assert.equal(d.path, '$.b');
  // 1 matched leaf out of 3 total
  assert.equal(r.matched, 1);
  assert.equal(r.total, 3);
});

test('unexpected key penalized by default, ignorable via option', () => {
  const exp = { a: 1 };
  const act = { a: 1, extra: 'noise' };
  const pen = compare(exp, act);
  assert.equal(pen.equal, false);
  assert.equal(pen.diffs[0].kind, DiffKind.UNEXPECTED);
  const ign = compare(exp, act, { extraKeys: 'ignore' });
  assert.equal(ign.equal, true);
  assert.equal(ign.score, 1);
});

test('type mismatch: expected object, actual scalar', () => {
  const r = compare({ a: { b: 1, c: 2 } }, { a: 'oops' });
  const d = r.diffs.find((x) => x.kind === DiffKind.TYPE);
  assert.equal(d.path, '$.a');
  assert.equal(r.matched, 0);
  assert.equal(r.total, 2); // size of expected subtree
});

test('ordered arrays: length mismatch reported', () => {
  const r = compare([1, 2, 3], [1, 2]);
  assert.equal(r.equal, false);
  assert.ok(r.diffs.some((d) => d.kind === DiffKind.ARRAY_LENGTH));
  assert.ok(r.diffs.some((d) => d.kind === DiffKind.MISSING && d.path === '$[2]'));
});

test('set arrays: order does not matter', () => {
  const exp = [{ id: 1 }, { id: 2 }];
  const act = [{ id: 2 }, { id: 1 }];
  assert.equal(compare(exp, act).equal, false); // ordered: positions differ
  assert.equal(compare(exp, act, { arrays: 'set' }).equal, true);
});

test('numeric tolerance flows into nested comparison', () => {
  const r = compare({ score: 0.9 }, { score: 0.905 }, { tolerance: 0.01 });
  assert.equal(r.equal, true);
});

test('ignoreKeys removes fields from scoring entirely', () => {
  const r = compare({ a: 1, ts: 'whenever' }, { a: 1, ts: 'different' }, { ignoreKeys: ['ts'] });
  assert.equal(r.equal, true);
  assert.equal(r.total, 1);
});

test('score is monotonic: more correct fields -> higher score', () => {
  const exp = { a: 1, b: 2, c: 3, d: 4 };
  const half = compare(exp, { a: 1, b: 2, c: 0, d: 0 }).score;
  const most = compare(exp, { a: 1, b: 2, c: 3, d: 0 }).score;
  assert.ok(most > half);
});
