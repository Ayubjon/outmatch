/**
 * Human-readable rendering of comparison results for the terminal.
 * Pure string building — colour is opt-in so output is clean when piped.
 */

import { DiffKind } from '../core/types.js';

const SYMBOL = {
  [DiffKind.VALUE]: '~',
  [DiffKind.TYPE]: '≠',
  [DiffKind.MISSING]: '-',
  [DiffKind.UNEXPECTED]: '+',
  [DiffKind.ARRAY_LENGTH]: '#',
};

const ANSI = {
  red: (s) => `[31m${s}[0m`,
  green: (s) => `[32m${s}[0m`,
  yellow: (s) => `[33m${s}[0m`,
  dim: (s) => `[2m${s}[0m`,
};

function paint(color, fn, s) {
  return color ? ANSI[fn](s) : s;
}

function preview(v, max = 60) {
  if (v === undefined) return '∅';
  let s = JSON.stringify(v);
  if (s === undefined) s = String(v);
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/**
 * Render one diff line.
 * @param {import('../core/types.js').Diff} d
 * @param {boolean} color
 */
export function formatDiff(d, color = false) {
  const sym = SYMBOL[d.kind] ?? '?';
  const head = `  ${sym} ${d.path}  ${paint(color, 'dim', d.kind)}`;
  const parts = [];
  if ('expected' in d) parts.push(`expected ${paint(color, 'green', preview(d.expected))}`);
  if ('actual' in d) parts.push(`actual ${paint(color, 'red', preview(d.actual))}`);
  return parts.length ? `${head}  ${parts.join('  ')}` : head;
}

/**
 * Render a full {@link import('../core/types.js').Result}.
 * @param {import('../core/types.js').Result} result
 * @param {{color?:boolean}} [opts]
 */
export function formatResult(result, opts = {}) {
  const color = !!opts.color;
  const pct = (result.score * 100).toFixed(1);
  const status = result.equal
    ? paint(color, 'green', '✓ match')
    : paint(color, 'red', '✗ mismatch');
  const header = `${status}  score ${pct}%  (${result.matched}/${result.total} leaves)`;
  if (result.diffs.length === 0) return header;
  return [header, ...result.diffs.map((d) => formatDiff(d, color))].join('\n');
}

/**
 * Render a batch summary.
 * @param {import('../core/batch.js').batchCompare extends (...a:any)=>infer R ? R : never} summary
 * @param {{color?:boolean, showRows?:boolean}} [opts]
 */
export function formatBatch(summary, opts = {}) {
  const color = !!opts.color;
  const rate = (summary.passRate * 100).toFixed(1);
  const mean = (summary.meanScore * 100).toFixed(1);
  const lines = [];
  if (opts.showRows) {
    for (const row of summary.rows) {
      const mark = row.passed
        ? paint(color, 'green', '✓')
        : paint(color, 'red', '✗');
      lines.push(`${mark} #${row.index}  score ${(row.score * 100).toFixed(1)}%`);
    }
  }
  const tail = `${summary.passed}/${summary.total} passed  (${rate}% pass rate, mean score ${mean}%)`;
  lines.push(summary.failed === 0 ? paint(color, 'green', tail) : paint(color, 'yellow', tail));
  return lines.join('\n');
}
