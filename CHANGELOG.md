# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/), and the
project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-06-19

### Added
- Recursive, weighted JSON comparison with a `0–1` similarity score.
- Numeric `tolerance` and `relTolerance` for float-noisy model output.
- `arrays: ordered | set` for sequence- vs membership-style array fields.
- `extraKeys: penalize | ignore` for keys the model adds beyond the expected shape.
- `ignoreKeys`, `ignoreCase`, `trim`, and `coerceNumbers` normalization.
- `batchCompare` for JSONL eval sets with pass-rate, mean-score, and threshold gating.
- CLI with text/JSON output, opt-in color, `--batch`/`--rows`, and CI-friendly exit codes.
- 59 unit tests, zero runtime dependencies.
