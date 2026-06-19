import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/core/compare.js';
import { batchCompare } from '../src/core/batch.js';
import { formatResult, formatBatch } from '../src/cli/format.js';

test('formatResult shows match header without diffs', () => {
  const out = formatResult(compare({ a: 1 }, { a: 1 }));
  assert.match(out, /✓ match/);
  assert.match(out, /score 100\.0%/);
  assert.equal(out.includes('\n'), false);
});

test('formatResult lists diffs with paths and values', () => {
  const out = formatResult(compare({ a: 1, b: 2 }, { a: 1, b: 9 }));
  assert.match(out, /✗ mismatch/);
  assert.match(out, /\$\.b/);
  assert.match(out, /expected 2/);
  assert.match(out, /actual 9/);
});

test('plain output contains no ANSI escapes by default', () => {
  const out = formatResult(compare({ a: 1 }, { a: 2 }));
  // eslint-disable-next-line no-control-regex
  assert.doesNotMatch(out, /\[/);
});

test('color output contains ANSI escapes when requested', () => {
  const out = formatResult(compare({ a: 1 }, { a: 2 }), { color: true });
  // eslint-disable-next-line no-control-regex
  assert.match(out, /\[/);
});

test('formatBatch summarizes pass rate', () => {
  const summary = batchCompare([{ a: 1 }, { a: 2 }], [{ a: 1 }, { a: 0 }]);
  const out = formatBatch(summary);
  assert.match(out, /1\/2 passed/);
  assert.match(out, /50\.0% pass rate/);
});
