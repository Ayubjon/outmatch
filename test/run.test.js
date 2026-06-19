import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../src/cli/run.js';

function tmp(name, content) {
  const dir = mkdtempSync(join(tmpdir(), 'outmatch-'));
  const p = join(dir, name);
  writeFileSync(p, content);
  return p;
}

test('exit 0 when files match', () => {
  const a = tmp('e.json', '{"x":1}');
  const b = tmp('a.json', '{"x":1}');
  const r = run([a, b]);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /✓ match/);
});

test('exit 1 when below threshold', () => {
  const a = tmp('e.json', '{"x":1,"y":2}');
  const b = tmp('a.json', '{"x":1,"y":9}');
  const r = run([a, b]);
  assert.equal(r.code, 1);
});

test('--min-score allows partial credit to pass', () => {
  const a = tmp('e.json', '{"x":1,"y":2}');
  const b = tmp('a.json', '{"x":1,"y":9}');
  assert.equal(run([a, b, '--min-score', '0.5']).code, 0);
});

test('--json emits machine-readable result', () => {
  const a = tmp('e.json', '{"x":1}');
  const b = tmp('a.json', '{"x":2}');
  const r = run([a, b, '--json']);
  const obj = JSON.parse(r.stdout);
  assert.equal(obj.equal, false);
  assert.equal(obj.pass, false);
  assert.equal(typeof obj.score, 'number');
});

test('--help exits 0 with usage', () => {
  const r = run(['--help']);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /Usage:/);
});

test('bad args exit 2', () => {
  assert.equal(run(['only.json']).code, 2);
});

test('batch mode over JSONL', () => {
  const e = tmp('e.jsonl', '{"a":1}\n{"a":2}\n');
  const a = tmp('a.jsonl', '{"a":1}\n{"a":0}\n');
  const r = run([e, a, '--batch']);
  assert.equal(r.code, 1); // one row fails
  assert.match(r.stdout, /1\/2 passed/);
});

test('missing file surfaces a clean error with exit 2', () => {
  const r = run(['/no/such/file.json', '/also/missing.json']);
  assert.equal(r.code, 2);
  assert.ok(r.stderr);
});
