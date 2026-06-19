#!/usr/bin/env node
/**
 * outmatch CLI entry point.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { run } from '../src/cli/run.js';

const here = dirname(fileURLToPath(import.meta.url));
let version = '0.0.0';
try {
  version = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8')).version;
} catch {
  /* keep fallback */
}

const { code, stdout, stderr } = run(process.argv.slice(2), {
  version,
  colorAuto: process.stdout.isTTY === true,
});

if (stdout) process.stdout.write(stdout.endsWith('\n') ? stdout : `${stdout}\n`);
if (stderr) process.stderr.write(stderr.endsWith('\n') ? stderr : `${stderr}\n`);
process.exit(code);
