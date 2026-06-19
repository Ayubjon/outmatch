import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseJson, parseJsonl } from '../src/io/readJson.js';

test('parseJson parses valid JSON', () => {
  assert.deepEqual(parseJson('{"a":1}'), { a: 1 });
});

test('parseJson throws a labeled error on bad input', () => {
  assert.throws(() => parseJson('{bad', 'expected.json'), /failed to parse expected\.json/);
});

test('parseJsonl skips blank lines and parses each value', () => {
  const text = '{"a":1}\n\n{"a":2}\n';
  assert.deepEqual(parseJsonl(text), [{ a: 1 }, { a: 2 }]);
});

test('parseJsonl reports the offending line number', () => {
  assert.throws(() => parseJsonl('{"a":1}\noops', 'actual.jsonl'), /actual\.jsonl line 2/);
});
