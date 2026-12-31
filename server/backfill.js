/**
 * Real DSE daily-history backfill from the official day-end archive API.
 *
 * The old CSV inbox only covered a few recent months, which kept the
 * walk-forward accuracy gate (80+ real daily bars) closed for ~24 trading
 * days. DSE's official JSON archive exposes ~2 years of finalized daily
 * OHLCV per symbol, so we backfill it once at boot (and incrementally on
 * later restarts). Only real, non-provisional sessions are stored.
 */

import { fetchDseDayEndArchive } from './dse.js';
import { importDailyRecords, realHistoryStatus } from './realHistory.js';

const DAY_MS = 86400000;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

export function defaultBackfillFrom() {
  const env = (process.env.DSE_BACKFILL_FROM || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(env)) return env;
  // Official archive rolls ~2 years; 1 Jan of last year covers everything it serves.
  return `${new Date().getUTCFullYear() - 1}-01-01`;
}

export function normalizeArchiveRows(rows = []) {
  const out = [];
  for (const r of rows) {
    const symbol = String(r?.tradingCode ?? '').trim().toUpperCase();
    const date = String(r?.date ?? '').slice(0, 10);
    const close = Number(r?.closep);
    if (!symbol || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !(close > 0)) continue;
    const open = Number(r?.openp);
    const high = Number(r?.high);
    const low = Number(r?.low);
    const volume = Number(r?.volume);
    out.push({
      symbol,
      date,
      open: Number.isFinite(open) && open > 0 ? open : close,
      high: Number.isFinite(high) && high > 0 ? high : close,
      low: Number.isFinite(low) && low > 0 ? low : close,
      close,
      volume: Number.isFinite(volume) && volume >= 0 ? Math.round(volume) : 0,
    });
  }
  return out;
}

async function fetchSymbolArchive(symbol, from, to) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await fetchDseDayEndArchive({ from, to, inst: symbol, page: 1 });
    if (!raw) continue;
    const rows = normalizeArchiveRows(raw.rows);
    // A single symbol never exceeds the 500-row page size in a 2-year window.
    if (rows.length || !raw.total) return rows;
  }
  return null; // null = fetch failed, [] = symbol genuinely has no rows
}

let inFlight = null;

/**
 * Fetch finalized daily OHLCV for `symbols` and upsert into the real store.
 * Idempotent, bounded concurrency, never overwrites with modelled data.
 */
export async function backfillOfficialDaily({
  symbols = [],
  from = defaultBackfillFrom(),
  to = isoDay(Date.now()),
  concurrency = 8,
  batchSize = 6000,
  onProgress,
} = {}) {
  if (inFlight) return inFlight;
  const list = [...new Set(symbols.map((s) => String(s).trim().toUpperCase()).filter(Boolean))];
  if (!list.length) return { ok: true, symbols: 0, fetched: 0, imported: 0, failed: 0, status: realHistoryStatus() };

  const run = (async () => {
    const records = [];
    let failed = 0;
    for (let i = 0; i < list.length; i += concurrency) {
      const parts = await Promise.all(list.slice(i, i + concurrency).map((s) => fetchSymbolArchive(s, from, to)));
      for (const p of parts) {
        if (p === null) failed++;
        else if (p.length) records.push(...p);
      }
      onProgress?.({ done: Math.min(i + concurrency, list.length), total: list.length, records: records.length });
    }
    let imported = 0;
    for (let i = 0; i < records.length; i += batchSize) {
      const r = importDailyRecords(records.slice(i, i + batchSize));
      imported += r.imported || 0;
    }
    console.log(
      `[backfill] official DSE day-end ${from} → ${to}: ${list.length} symbols, ${records.length} rows (${imported} upserted, ${failed} fetch failures)`,
    );
    return { ok: true, from, to, symbols: list.length, fetched: records.length, imported, failed, status: realHistoryStatus() };
  })().finally(() => {
    inFlight = null;
  });
  inFlight = run;
  return run;
}

/**
 * Boot-time sync: full backfill when the real store is empty/short (e.g. a
 * fresh cloud instance), otherwise a small incremental top-up of recent days.
 */
export async function autoBackfillRealDaily(symbols = []) {
  if (process.env.DSE_BACKFILL === '0') return null;
  const from = defaultBackfillFrom();
  const st = realHistoryStatus().daily;
  const active = symbols.length;
  const needFull =
    !st.from ||
    st.from > from ||
    st.symbols < active * 0.8 ||
    st.bars < active * 200 ||
    !st.to ||
    st.to < isoDay(Date.now() - 20 * DAY_MS);
  const rangeFrom = needFull ? from : isoDay(Date.now() - 12 * DAY_MS);
  return backfillOfficialDaily({ symbols, from: rangeFrom, concurrency: needFull ? 8 : 6 });
}
