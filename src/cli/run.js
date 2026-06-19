/**
 * CLI orchestration: parse args, read files, run the comparison, render output,
 * and compute an exit code. Returns { code, stdout, stderr } instead of touching
 * process directly so it can be unit-tested.
 */

import { parseArgs, helpText } from './args.js';
import { readJsonFile, readJsonlFile } from '../io/readJson.js';
import { compare } from '../core/compare.js';
import { batchCompare } from '../core/batch.js';
import { formatResult, formatBatch } from './format.js';

/**
 * @param {string[]} argv  process.argv.slice(2)
 * @param {{version?:string, colorAuto?:boolean}} [env]
 * @returns {{code:number, stdout?:string, stderr?:string}}
 */
export function run(argv, env = {}) {
  const parsed = parseArgs(argv);
  if (parsed.help) return { code: 0, stdout: helpText() };
  if (parsed.version) return { code: 0, stdout: env.version ?? '0.0.0' };
  if (parsed.error) return { code: 2, stderr: `outmatch: ${parsed.error}\n\n${helpText()}` };

  const cfg = parsed.config;
  const color = cfg.color === undefined ? !!env.colorAuto : cfg.color;

  try {
    return cfg.batch ? runBatch(cfg, color) : runSingle(cfg, color);
  } catch (err) {
    return { code: 2, stderr: err.message };
  }
}

function runSingle(cfg, color) {
  const [expPath, actPath] = cfg.files;
  const expected = readJsonFile(expPath);
  const actual = readJsonFile(actPath);
  const result = compare(expected, actual, cfg.compare);
  const pass = result.score >= cfg.minScore;
  const stdout = cfg.json
    ? JSON.stringify({ ...result, pass, minScore: cfg.minScore }, null, 2)
    : formatResult(result, { color });
  return { code: pass ? 0 : 1, stdout };
}

function runBatch(cfg, color) {
  const [expPath, actPath] = cfg.files;
  const expected = readJsonlFile(expPath);
  const actual = readJsonlFile(actPath);
  const summary = batchCompare(expected, actual, { ...cfg.compare, minScore: cfg.minScore });
  const pass = summary.failed === 0;
  const stdout = cfg.json
    ? JSON.stringify(toJsonSummary(summary, cfg.minScore), null, 2)
    : formatBatch(summary, { color, showRows: cfg.rows });
  return { code: pass ? 0 : 1, stdout };
}

function toJsonSummary(summary, minScore) {
  return {
    total: summary.total,
    passed: summary.passed,
    failed: summary.failed,
    passRate: summary.passRate,
    meanScore: summary.meanScore,
    minScore,
    rows: summary.rows.map((r) => ({ index: r.index, score: r.score, passed: r.passed })),
  };
}
