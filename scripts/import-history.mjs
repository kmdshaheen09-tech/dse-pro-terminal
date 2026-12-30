#!/usr/bin/env node
/**
 * Import real DSE daily history into a RUNNING DSE Pro server.
 *
 *   node scripts/import-history.mjs /path/to/csv-folder
 *   node scripts/import-history.mjs /path/to/LB_1__06_12_2026.csv
 *   node scripts/import-history.mjs /path/to/folder --clear
 *   API_URL=http://localhost:3001 node scripts/import-history.mjs /path/to/folder
 *
 * The import goes through POST /api/history/import so the running server
 * invalidates its caches and starts serving the real bars immediately.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('-'));
const clear = args.includes('--clear') || args.includes('-c');
const base = (process.env.API_URL || 'http://localhost:3001').replace(/\/+$/, '');

if (!target) {
  console.error('Usage: node scripts/import-history.mjs <folder-or-csv> [--clear]');
  process.exit(1);
}

const resolved = path.resolve(target);
if (!fs.existsSync(resolved)) {
  console.error(`Path not found: ${resolved}`);
  process.exit(1);
}

const isDir = fs.statSync(resolved).isDirectory();
const payload = isDir
  ? { folder: resolved, clear }
  : { csv: fs.readFileSync(resolved, 'utf8'), filename: path.basename(resolved), clear };

console.log(`→ ${isDir ? 'folder' : 'file'}: ${resolved}`);
if (clear) console.log('→ clearing existing daily store first');

try {
  const res = await fetch(`${base}/api/history/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.ok === false) {
    console.error(`Import failed (${res.status}):`, body.error || body);
    process.exit(1);
  }
  console.log(JSON.stringify(body, null, 2));
} catch (e) {
  console.error(`Could not reach the API at ${base}:`, e.message);
  console.error('Start the server first (npm run start) or pass API_URL=...');
  process.exit(1);
}
