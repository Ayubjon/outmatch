/**
 * Minimal, dependency-free CLI argument parser tailored to outmatch.
 * Returns a structured, validated config — no side effects.
 */

const HELP = `outmatch — structured-output diff & scoring for LLM evals

Usage:
  outmatch <expected.json> <actual.json> [options]
  outmatch --batch <expected.jsonl> <actual.jsonl> [options]

Options:
  --tolerance <n>      Absolute numeric tolerance (default 0)
  --rel-tolerance <n>  Relative numeric tolerance, 0..1 (default 0)
  --arrays <mode>      "ordered" (default) or "set" (order-insensitive)
  --extra-keys <mode>  "penalize" (default) or "ignore" keys only in actual
  --ignore-keys <a,b>  Comma-separated key names/paths to skip
  --ignore-case        Case-insensitive string comparison
  --trim               Trim strings before comparing
  --coerce-numbers     Treat "5" and 5 as equal
  --min-score <n>      Pass threshold in 0..1 (default 1 = exact). Drives exit code.
  --batch              Compare two JSONL files line-by-line
  --rows               In batch mode, print a line per row
  --json               Emit machine-readable JSON instead of text
  --color / --no-color Force colour on/off (auto-detected otherwise)
  -h, --help           Show this help
  -v, --version        Show version

Exit code: 0 when score >= min-score (all rows pass in batch mode), else 1.`;

/**
 * @param {string[]} argv  process.argv.slice(2)
 * @returns {{help?:boolean, version?:boolean, error?:string, config?:object}}
 */
export function parseArgs(argv) {
  const cfg = {
    files: [],
    batch: false,
    rows: false,
    json: false,
    color: undefined, // undefined => auto
    minScore: 1,
    compare: {
      tolerance: 0,
      relTolerance: 0,
      arrays: 'ordered',
      extraKeys: 'penalize',
      ignoreKeys: [],
      ignoreCase: false,
      trim: false,
      coerceNumbers: false,
    },
  };

  try {
    parseLoop(argv, cfg);
  } catch (err) {
    if (err instanceof ArgError) return { error: err.message };
    throw err;
  }

  if (cfg.help) return { help: true };
  if (cfg.version) return { version: true };

  if (cfg.files.length !== 2) {
    return { error: `expected exactly 2 file arguments, got ${cfg.files.length}` };
  }
  return { config: cfg };
}

function parseLoop(argv, cfg) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new ArgError(`missing value for ${a}`);
      return v;
    };
    switch (a) {
      case '-h':
      case '--help':
        cfg.help = true;
        break;
      case '-v':
      case '--version':
        cfg.version = true;
        break;
      case '--batch':
        cfg.batch = true;
        break;
      case '--rows':
        cfg.rows = true;
        break;
      case '--json':
        cfg.json = true;
        break;
      case '--color':
        cfg.color = true;
        break;
      case '--no-color':
        cfg.color = false;
        break;
      case '--ignore-case':
        cfg.compare.ignoreCase = true;
        break;
      case '--trim':
        cfg.compare.trim = true;
        break;
      case '--coerce-numbers':
        cfg.compare.coerceNumbers = true;
        break;
      case '--tolerance':
        cfg.compare.tolerance = num(next(), a);
        break;
      case '--rel-tolerance':
        cfg.compare.relTolerance = num(next(), a);
        break;
      case '--min-score':
        cfg.minScore = num(next(), a);
        break;
      case '--arrays':
        cfg.compare.arrays = enumv(next(), ['ordered', 'set'], a);
        break;
      case '--extra-keys':
        cfg.compare.extraKeys = enumv(next(), ['penalize', 'ignore'], a);
        break;
      case '--ignore-keys':
        cfg.compare.ignoreKeys = next()
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        break;
      default:
        if (a.startsWith('-')) throw new ArgError(`unknown option: ${a}`);
        cfg.files.push(a);
    }
  }
}

class ArgError extends Error {}

function num(v, flag) {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new ArgError(`${flag} expects a number, got "${v}"`);
  return n;
}

function enumv(v, allowed, flag) {
  if (!allowed.includes(v)) throw new ArgError(`${flag} expects one of ${allowed.join('|')}, got "${v}"`);
  return v;
}

export function helpText() {
  return HELP;
}
