# outmatch

**Structured-output diff & scoring for LLM evals.** Compare the JSON an LLM produced against an expected value, get a `0–1` similarity score, a readable diff, and a CI-friendly exit code — with the tolerances real model output needs (float wobble, reordered arrays, harmless extra keys).

![outmatch demo](assets/demo.svg)

Zero dependencies. No API keys. No network. Pure, deterministic logic that runs anywhere Node 18+ does.

---

## Why

When you test an LLM that emits JSON — function calls, extraction, classification, agent tool args — `assert.deepEqual(expected, actual)` is too brittle and "did it contain the right substring" is too loose:

- `0.95` vs `0.952` should usually **pass** (floating-point + sampling noise).
- `["a","b"]` vs `["b","a"]` should pass when the field is a **set**, fail when it's a sequence.
- A stray `_latency_ms` key the model added shouldn't fail an otherwise-perfect answer.
- A run that got **4 of 5 fields right** deserves a score of `0.8`, not a binary fail — so you can track regressions over time.

`outmatch` gives you exactly that: a tolerant, **weighted** comparison plus a number you can threshold in CI.

## Install

```bash
npm install -g outmatch     # CLI
# or
npm install outmatch        # library
# or run without installing:
npx outmatch expected.json actual.json
```

## CLI quick start

```bash
# Single comparison with tolerance + order-insensitive arrays,
# ignoring extra keys the model added:
outmatch expected.json actual.json --tolerance 0.01 --arrays set --extra-keys ignore
# ✓ match  score 100.0%  (7/7 leaves)

# A genuine mismatch is shown precisely:
outmatch expected.json model_out.json
# ✗ mismatch  score 80.0%  (4/5 leaves)
#   ~ $.age   value_mismatch   expected 36   actual 37
```

Exit code is `0` when `score >= --min-score` (default `1`, i.e. exact), else `1` — drop it straight into a CI step.

### Batch mode (one case per line)

Score a whole eval set of `expected.jsonl` against `runs.jsonl`, line by line:

```bash
outmatch cases.jsonl runs.jsonl --batch --min-score 0.9 --rows
# ✓ #0  score 100.0%
# ✓ #1  score 100.0%
# ✗ #2  score 33.3%
# 2/3 passed  (66.7% pass rate, mean score 77.8%)
```

### Machine-readable output

```bash
outmatch expected.json actual.json --json
```

```json
{
  "equal": false,
  "score": 0.8,
  "matched": 4,
  "total": 5,
  "diffs": [{ "path": "$.age", "kind": "value_mismatch", "expected": 36, "actual": 37 }],
  "pass": false,
  "minScore": 1
}
```

### Options

| Flag | Meaning |
|------|---------|
| `--tolerance <n>` | Absolute numeric tolerance (e.g. `0.01`) |
| `--rel-tolerance <n>` | Relative numeric tolerance, `0..1` (good for large magnitudes) |
| `--arrays ordered\|set` | Position-sensitive (default) or order-insensitive matching |
| `--extra-keys penalize\|ignore` | How to treat keys present only in the actual output |
| `--ignore-keys a,b,c` | Drop these key names/paths from comparison entirely (timestamps, ids…) |
| `--ignore-case` / `--trim` | String normalization before comparison |
| `--coerce-numbers` | Treat `"5"` and `5` as equal |
| `--min-score <n>` | Pass threshold in `0..1` (default `1`). Drives the exit code |
| `--batch` / `--rows` | JSONL pairwise mode, optionally per-row output |
| `--json` | Emit JSON instead of text |

## Library API

```js
import { compare, batchCompare } from 'outmatch';

const result = compare(
  { intent: 'book', conf: 0.95, tags: ['a', 'b'] },
  { intent: 'book', conf: 0.952, tags: ['b', 'a'] },
  { tolerance: 0.01, arrays: 'set' },
);

result.equal;  // true
result.score;  // 1
result.diffs;  // []
```

```js
// Gate an eval suite:
const summary = batchCompare(expectedList, actualList, { tolerance: 0.05, minScore: 0.9 });
if (summary.failed > 0) process.exit(1);
console.log(`pass rate ${(summary.passRate * 100).toFixed(1)}%`);
```

### How the score works

Every scalar (a "leaf") is weighted equally. The score is `matched leaves / total leaves`, computed recursively, so a wrong field deep inside a large object costs proportionally less than getting the whole object wrong — the way a human grader would see it. `equal` is `true` only when there are **no** diffs at all; `score` gives you the partial-credit signal in between.

## Use in CI (GitHub Actions)

```yaml
- run: node run-model.mjs > runs.jsonl
- run: npx outmatch cases.jsonl runs.jsonl --batch --tolerance 0.02 --min-score 0.9
```

The step fails the build the moment your model's pass rate drops below threshold.

## Run the tests

```bash
npm test        # node --test, 50 unit tests, zero dependencies
```

## Support

This project is free and MIT-licensed. If it saves you time, an optional tip is always welcome (never required):

- **USDT — Ethereum (ERC-20) only:** `0xad39bdf2df0b8dd6991150fcea0a156150ed19b8`
- Verify on [Etherscan](https://etherscan.io/address/0xad39bdf2df0b8dd6991150fcea0a156150ed19b8)

> Please send only on the **Ethereum (ERC-20)** network.

## License

[MIT](LICENSE) © 2026 Ayubjon
