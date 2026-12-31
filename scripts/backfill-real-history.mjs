#!/usr/bin/env node
/**
 * Backfill real DSE daily OHLCV into a running DSE Pro server.
 *
 *   node scripts/backfill-real-history.mjs
 *   node scripts/backfill-real-history.mjs 2025-01-01 2026-12-31
 *   API_URL=https://dse-pro-terminal.onrender.com node scripts/backfill-real-history.mjs
 *
 * Uses the official DSE day-end archive via POST /api/history/backfill.
 */
const base = (process.env.API_URL || 'http://localhost:3001').replace(/\/+$/, '');
const body = {};
if (process.argv[2]) body.from = process.argv[2];
if (process.argv[3]) body.to = process.argv[3];
if (process.env.DSE_BACKFILL_TOKEN) body.token = process.env.DSE_BACKFILL_TOKEN;

const res = await fetch(`${base}/api/history/backfill`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const json = await res.json();
if (!res.ok || !json.ok) {
  console.error('[backfill] failed:', json);
  process.exit(1);
}
console.log(
  `[backfill] ${json.imported} rows upserted · ${json.symbols} symbols · ${json.from} → ${json.to} · ${json.status?.daily?.bars} total bars`,
);
