import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from '../src/cli/args.js';

test('parses two files with defaults', () => {
  const { config } = parseArgs(['a.json', 'b.json']);
  assert.deepEqual(config.files, ['a.json', 'b.json']);
  assert.equal(config.minScore, 1);
  assert.equal(config.compare.arrays, 'ordered');
});

test('parses numeric and enum options', () => {
  const { config } = parseArgs([
    'a.json', 'b.json',
    '--tolerance', '0.01',
    '--arrays', 'set',
    '--min-score', '0.9',
    '--ignore-keys', 'ts, id',
  ]);
  assert.equal(config.compare.tolerance, 0.01);
  assert.equal(config.compare.arrays, 'set');
  assert.equal(config.minScore, 0.9);
  assert.deepEqual(config.compare.ignoreKeys, ['ts', 'id']);
});

test('boolean flags', () => {
  const { config } = parseArgs(['a.json', 'b.json', '--trim', '--ignore-case', '--batch', '--json']);
  assert.equal(config.compare.trim, true);
  assert.equal(config.compare.ignoreCase, true);
  assert.equal(config.batch, true);
  assert.equal(config.json, true);
});

test('--help and --version short-circuit', () => {
  assert.equal(parseArgs(['--help']).help, true);
  assert.equal(parseArgs(['-v']).version, true);
});

test('rejects unknown option', () => {
  assert.match(parseArgs(['--nope', 'a', 'b']).error, /unknown option: --nope/);
});

test('rejects bad enum and missing value', () => {
  assert.match(parseArgs(['a', 'b', '--arrays', 'weird']).error, /expects one of ordered\|set/);
  assert.match(parseArgs(['a', 'b', '--tolerance']).error, /missing value for --tolerance/);
});

test('requires exactly two files', () => {
  assert.match(parseArgs(['only.json']).error, /expected exactly 2 file arguments/);
});
