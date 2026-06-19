/**
 * File reading helpers. Kept separate from the pure core so the comparison
 * logic never touches the filesystem and stays trivially testable.
 */

import { readFileSync } from 'node:fs';

/**
 * Parse a single JSON document.
 * @param {string} text
 * @param {string} [label] for error messages
 */
export function parseJson(text, label = 'input') {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`outmatch: failed to parse ${label} as JSON: ${err.message}`);
  }
}

/**
 * Parse JSON Lines (one JSON value per non-empty line) into an array.
 * @param {string} text
 * @param {string} [label]
 * @returns {any[]}
 */
export function parseJsonl(text, label = 'input') {
  const out = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') continue;
    try {
      out.push(JSON.parse(line));
    } catch (err) {
      throw new Error(`outmatch: ${label} line ${i + 1} is not valid JSON: ${err.message}`);
    }
  }
  return out;
}

/** Read and parse a JSON file from disk. */
export function readJsonFile(path) {
  return parseJson(readFileSync(path, 'utf8'), path);
}

/** Read and parse a JSONL file from disk. */
export function readJsonlFile(path) {
  return parseJsonl(readFileSync(path, 'utf8'), path);
}
