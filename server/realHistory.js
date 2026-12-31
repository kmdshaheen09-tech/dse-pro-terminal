/**
 * Real DSE history store + live intraday recorder.
 *
 * Two independent sources feed the indicator engine:
 *   1. Daily OHLCV imported from DSE day-end files (CSV) — real 1D history.
 *   2. Intraday 5-minute bars built from the live DSE snapshot — real MTF.
 *
 * Everything is persisted under server/data/ so a restart keeps the history.
 * The module has no dependency on data.js (avoids import cycles); data.js
 * imports the read helpers from here and decides how to merge with modelled
 * history.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DAILY_FILE = path.join(DATA_DIR, 'real-daily.json');
/** Compressed real daily baseline committed to the repo for ephemeral cloud hosts. */
const DAILY_SEED_FILE = path.join(DATA_DIR, 'real-daily.seed.json.gz');
const INTRADAY_FILE = path.join(DATA_DIR, 'real-intraday.json');
/**
 * Live bars are stored one file per trading day. A single 30-day file would be
 * rewritten in full every few minutes; day shards only rewrite "today".
 */
const INTRADAY_DIR = path.join(DATA_DIR, 'intraday');

const DAY_MS = 86400000;
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
/** Keep the intraday store small enough to persist quickly. */
const INTRADAY_RETENTION_DAYS = 30;
/** Persist the recorder this often even when the session is running. */
const INTRADAY_FLUSH_MS = 5 * 60 * 1000;
/** A DSE trading session is 300 minutes (10:00–14:20 local → 09:30 axis). */
const SESSION_MINUTES = 300;
const DISPLAY_AXIS_START = [9, 30]; // modelled bars start at 09:30Z; keep real bars on the same axis.

/* --------------------------------------------------------------- storage */

/** @type {Map<string, Map<string, any>>} symbol -> (date -> candle) */
let dailyStore = new Map();
/** @type {Map<string, Map<number, any>>} symbol -> (bucket epoch -> candle) */
let intradayStore = new Map();

let dailyVersion = 0;
let intradayVersion = 0;
let intradayDirty = false;
let dailyDirty = false;
/** YYYY-MM-DD shards whose contents changed since the last flush. */
const dirtyDates = new Set();
let lastFlush = 0;
let loaded = false;

let dailyStats = { symbols: 0, bars: 0, from: null, to: null };
let intradayStats = { symbols: 0, bars: 0, from: null, to: null };
const sampleState = new Map(); // symbol -> { date, volume, price }
/** Last seen mtime+size per watched folder, so scheduled scans skip old files. */
const folderSignatures = new Map();

function ensureDataDir() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* ignored */
  }
}

function readJson(file) {
  try {
    const raw = fs.readFileSync(file);
    return JSON.parse(file.endsWith('.gz') ? zlib.gunzipSync(raw).toString('utf8') : raw.toString('utf8'));
  } catch {
    return null;
  }
}

function writeJsonAtomic(file, obj) {
  ensureDataDir();
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, file);
}

function normalizeSymbol(value) {
  return String(value ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function fix2(n) {
  return Number.isFinite(n) ? +n.toFixed(2) : 0;
}

function recomputeStats(store, kind) {
  let symbols = 0;
  let bars = 0;
  let lo = null;
  let hi = null;
  const compare = kind === 'daily' ? (a, b) => String(a).localeCompare(String(b)) : (a, b) => a - b;

  for (const map of store.values()) {
    if (!map.size) continue;
    symbols++;
    bars += map.size;
    for (const c of map.values()) {
      if (lo == null || compare(c.time, lo) < 0) lo = c.time;
      if (hi == null || compare(c.time, hi) > 0) hi = c.time;
    }
  }

  if (kind === 'daily') {
    dailyStats = { symbols, bars, from: lo, to: hi };
  } else {
    intradayStats = {
      symbols,
      bars,
      from: lo == null ? null : new Date(lo * 1000).toISOString().slice(0, 10),
      to: hi == null ? null : new Date(hi * 1000).toISOString().slice(0, 10),
    };
  }
}

function loadStore(file, kind, opts = {}) {
  const raw = readJson(file);
  const map = new Map();
  const minDaily = typeof opts.minDaily === 'string' ? opts.minDaily : null;
  if (raw?.symbols && typeof raw.symbols === 'object') {
    for (const [symbol, list] of Object.entries(raw.symbols)) {
      if (!Array.isArray(list) || !list.length) continue;
      const inner = new Map();
      for (const c of list) {
        if (!c) continue;
        if (kind === 'daily') {
          const time = normDate(c.time ?? c.date);
          if (!time) continue;
          if (minDaily && time < minDaily) continue;
          const bar = {
            time,
            open: fix2(Number(c.open)),
            high: fix2(Number(c.high)),
            low: fix2(Number(c.low)),
            close: fix2(Number(c.close)),
            volume: Math.max(0, Math.round(Number(c.volume) || 0)),
          };
          // Close-only bar recovered from the next session's official prev close.
          if (c.provisional === true) bar.provisional = true;
          inner.set(time, bar);
        } else {
          const time = Number(c.time);
          if (!Number.isFinite(time)) continue;
          inner.set(time, {
            time,
            open: fix2(Number(c.open)),
            high: fix2(Number(c.high)),
            low: fix2(Number(c.low)),
            close: fix2(Number(c.close)),
            volume: Math.max(0, Math.round(Number(c.volume) || 0)),
          });
        }
      }
      if (inner.size) map.set(normalizeSymbol(symbol), inner);
    }
  }
  recomputeStats(map, kind);
  return map;
}

/** Compact shard rows are [time, open, high, low, close, volume]. */
function readIntradayCandle(raw) {
  let time;
  let open;
  let high;
  let low;
  let close;
  let volume;
  if (Array.isArray(raw)) {
    [time, open, high, low, close, volume] = raw;
  } else if (raw && typeof raw === 'object') {
    ({ time, open, high, low, close, volume } = raw);
  } else {
    return null;
  }
  const t = Number(time);
  if (!Number.isFinite(t)) return null;
  return {
    time: t,
    open: fix2(Number(open)),
    high: fix2(Number(high)),
    low: fix2(Number(low)),
    close: fix2(Number(close)),
    volume: Math.max(0, Math.round(Number(volume) || 0)),
  };
}

/**
 * Load intraday bars from per-day shard files. Also reads the older
 * single-file store once and returns `migrated: true` so it can be rewritten.
 */
function loadIntradayStore() {
  const map = new Map();
  let migrated = false;

  const addList = (symbol, list) => {
    if (!Array.isArray(list) || !list.length) return;
    const key = normalizeSymbol(symbol);
    if (!key) return;
    let inner = map.get(key);
    if (!inner) {
      inner = new Map();
      map.set(key, inner);
    }
    for (const raw of list) {
      const candle = readIntradayCandle(raw);
      if (candle) inner.set(candle.time, candle);
    }
  };

  try {
    for (const file of fs.readdirSync(INTRADAY_DIR)) {
      const m = file.match(/^real-intraday-(\d{4}-\d{2}-\d{2})\.json$/);
      if (!m) continue;
      const shard = readJson(path.join(INTRADAY_DIR, file));
      if (!shard?.symbols || typeof shard.symbols !== 'object') continue;
      for (const [symbol, list] of Object.entries(shard.symbols)) addList(symbol, list);
    }
  } catch {
    /* no shard directory yet */
  }

  const legacy = readJson(INTRADAY_FILE);
  if (legacy?.symbols && typeof legacy.symbols === 'object') {
    for (const [symbol, list] of Object.entries(legacy.symbols)) addList(symbol, list);
    migrated = true;
  }

  recomputeStats(map, 'intraday');
  return { map, migrated };
}

export function loadRealHistory() {
  if (loaded) return realHistoryStatus();
  ensureDataDir();
  dailyStore = loadStore(DAILY_FILE, 'daily');
  // Ephemeral cloud hosts lose server/data on restart; load the committed
  // real DSE baseline so accuracy is ready immediately without a 350-request
  // network backfill. Live-store bars always take precedence over the seed.
  // On tight-memory hosts (Render Free 512MB) keep only recent real bars so the
  // accuracy gate (80+ bars) stays ready without OOM restart loops.
  const seedMinDaily = (process.env.DSE_SEED_MIN_DAYS || (process.env.RENDER ? '220' : '')).trim();
  const minDaily = /^\d{4}-\d{2}-\d{2}$/.test(seedMinDaily)
    ? seedMinDaily
    : (seedMinDaily && Number(seedMinDaily) > 0 ? isoDay(Date.now() - Number(seedMinDaily) * DAY_MS) : null);
  if (dailyStats.bars < 80000 && fs.existsSync(DAILY_SEED_FILE)) {
    const seed = loadStore(DAILY_SEED_FILE, 'daily', { minDaily });
    for (const [symbol, inner] of seed) {
      const dst = dailyStore.get(symbol) || new Map();
      for (const [time, bar] of inner) if (!dst.has(time)) dst.set(time, bar);
      dailyStore.set(symbol, dst);
    }
    recomputeStats(dailyStore, 'daily');
    // Do not flush the seed to disk: it's already the committed baseline.
    console.log(`[real-history] loaded seed: ${dailyStats.bars} real daily bars (${dailyStats.from} → ${dailyStats.to})${minDaily ? ` min=${minDaily}` : ''}`);
  }
  const intraday = loadIntradayStore();
  intradayStore = intraday.map;
  loaded = true;
  // A legacy single-file store is converted to day shards once.
  if (intraday.migrated) {
    markAllDatesDirty();
    intradayDirty = true;
    flushRealHistory(true);
  }
  return realHistoryStatus();
}

// Load on first import so the API can serve status immediately.
loadRealHistory();

/* --------------------------------------------------------------- numbers */

function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const cleaned = String(value ?? '')
    .replace(/[\u09e6-\u09ef]/g, (d) => String(d.charCodeAt(0) - 0x09e6)) // Bengali digits
    .replace(/[,\s%৳$]/g, '')
    .trim();
  if (!cleaned) return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** Normalise common DSE date forms to YYYY-MM-DD. */
export function normDate(value) {
  const s = String(value ?? '').trim();
  if (!s) return null;

  // 2026-12-06 / 2026/12/06 / 2026.12.06
  let m = s.match(/(\d{4})[-/._](\d{1,2})[-/._](\d{1,2})/);
  if (m) {
    const d = `${m[1]}-${pad2(m[2])}-${pad2(m[3])}`;
    return validDate(d) ? d : null;
  }
  // 06-12-2026 (DSE day-end filenames are DD_MM_YYYY)
  m = s.match(/(?:^|[^0-9])(\d{1,2})[-/._](\d{1,2})[-/._](\d{4})(?:[^0-9]|$)/);
  if (m) {
    const d = `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`;
    return validDate(d) ? d : null;
  }
  // 06 Dec 2026 / 06-December-2026
  m = s.match(/(\d{1,2})[\s-]+([A-Za-z]{3,9})[\s-]+(\d{4})/);
  if (m) {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const mi = months.indexOf(m[2].slice(0, 3).toLowerCase());
    if (mi >= 0) {
      const d = `${m[3]}-${pad2(mi + 1)}-${pad2(m[1])}`;
      return validDate(d) ? d : null;
    }
  }
  return null;
}

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

function fileDate(file) {
  const base = path.basename(file).replace(/\.[^.]+$/, '');
  return normDate(base);
}

/* ------------------------------------------------------------------ CSV */

function splitCsvLine(line, delim) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delim) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function detectDelimiter(lines) {
  const sample = lines.slice(0, 30).filter((l) => l.trim()).join('\n');
  const counts = [
    [',', (sample.match(/,/g) ?? []).length],
    [';', (sample.match(/;/g) ?? []).length],
    ['\t', (sample.match(/\t/g) ?? []).length],
  ];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

const HEAD_ALIASES = {
  symbol: ['symbol', 'code', 'tradingcode', 'trading code', 'instrument', 'scrip', 'ticker', 'security', 'securitycode'],
  date: ['date', 'tradingdate', 'trading date', 'tradedate', 'trade date', 'day', 'marketdate', 'businessdate'],
  open: ['open', 'openp', 'open price', 'openprice', 'opening', 'openingprice'],
  high: ['high', 'highp', 'dayhigh', 'high price', 'highprice'],
  low: ['low', 'lowp', 'daylow', 'low price', 'lowprice'],
  // CLOSEP is the official DSE close; LTP/LAST are fallbacks.
  close: ['close', 'closep', 'closing', 'closingprice', 'close price', 'ltp', 'last', 'lastprice', 'last traded price', 'lasttradedprice'],
  volume: ['volume', 'vol', 'tradevolume', 'totalvolume', 'qty', 'quantity', 'shares', 'totaltrade'],
};

const normHead = (s) => String(s ?? '').replace(/^\uFEFF/, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function mapHeader(cells) {
  const heads = cells.map(normHead);
  const map = {};
  for (const [field, aliases] of Object.entries(HEAD_ALIASES)) {
    const normalized = aliases.map(normHead);
    let idx = -1;
    for (const alias of normalized) {
      idx = heads.indexOf(alias);
      if (idx >= 0) break;
    }
    if (idx >= 0) map[field] = idx;
  }
  if (map.symbol == null || map.close == null) return null;
  return map;
}

/** Index rows in day-end files carry levels + turnover, not a tradable OHLC. */
const INDEX_CODES = new Set(['DSEX', 'DS30', 'DSES']);

/**
 * Many day-end exports have no header row at all:
 *   GP,2026-11-30,233.0,233.5,232.0,232.9,58807
 * Recognise that shape so the folder watcher imports them as-is.
 */
function mapHeadlessRow(lines, delim) {
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    if (!lines[i].trim()) continue;
    const cells = splitCsvLine(lines[i], delim);
    if (cells.length < 6) return null;
    const symbol = normalizeSymbol(cells[0]);
    if (!symbol || !/^[A-Z0-9][A-Z0-9._-]*$/.test(symbol)) return null;
    if (!normDate(cells[1])) return null;
    if (!(toNumber(cells[5]) > 0)) return null;
    const map = { symbol: 0, date: 1, open: 2, high: 3, low: 4, close: 5 };
    if (cells.length >= 7) map.volume = 6;
    return { index: i, map };
  }
  return null;
}

/**
 * Parse a daily CSV. Accepts the app's own format
 * (symbol,date,open,high,low,close,volume) and DSE day-end files
 * (TRADING CODE, LTP, HIGH, LOW, OPENP, CLOSEP, ..., VOLUME) where the
 * date is in the filename.
 */
export function parseDailyCsv(text, opts = {}) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = clean.split('\n');
  const delim = detectDelimiter(lines);

  let headerIndex = -1;
  let map = null;
  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    if (!lines[i].trim()) continue;
    const candidate = mapHeader(splitCsvLine(lines[i], delim));
    if (candidate) {
      headerIndex = i;
      map = candidate;
      break;
    }
  }
  if (!map) {
    const headless = mapHeadlessRow(lines, delim);
    if (headless) {
      headerIndex = headless.index - 1;
      map = headless.map;
    }
  }
  if (!map) {
    throw new Error('CSV header চেনা যায়নি — symbol/trading code এবং close/LTP কলাম দরকার।');
  }

  const fallbackDate = normDate(opts.date) ?? fileDate(opts.filename ?? '');
  const rows = [];
  let skipped = 0;

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const cells = splitCsvLine(line, delim);
    const get = (idx) => (idx == null ? '' : String(cells[idx] ?? '').trim());

    const symbol = normalizeSymbol(get(map.symbol));
    if (!symbol || INDEX_CODES.has(symbol) || /^(TOTAL|GRAND|MARKET|SUM|SUMMARY)$/.test(symbol)) {
      skipped++;
      continue;
    }

    const date = map.date != null ? normDate(get(map.date)) : null;
    const finalDate = date ?? fallbackDate;
    if (!finalDate) {
      skipped++;
      continue;
    }

    const close = toNumber(get(map.close));
    if (!(close > 0)) {
      skipped++;
      continue;
    }
    const open = toNumber(get(map.open));
    const high = toNumber(get(map.high));
    const low = toNumber(get(map.low));
    const volume = toNumber(get(map.volume));

    const o = Number.isFinite(open) && open > 0 ? open : close;
    const h = Number.isFinite(high) && high > 0 ? high : Math.max(o, close);
    const l = Number.isFinite(low) && low > 0 ? low : Math.min(o, close);

    rows.push({
      symbol,
      date: finalDate,
      open: fix2(o),
      high: fix2(Math.max(h, o, close)),
      low: fix2(Math.max(0.01, Math.min(l, o, close))),
      close: fix2(close),
      volume: Number.isFinite(volume) ? Math.max(0, Math.round(volume)) : 0,
    });
  }

  return { rows, skipped, delimiter: delim };
}

/* --------------------------------------------------------------- import */

function upsertDaily(records) {
  let imported = 0;
  let skipped = 0;
  const symbols = new Set();
  for (const r of records ?? []) {
    const symbol = normalizeSymbol(r?.symbol);
    const time = normDate(r?.date ?? r?.time);
    const close = Number(r?.close);
    if (!symbol || INDEX_CODES.has(symbol) || !time || !(close > 0)) {
      skipped++;
      continue;
    }
    const open = Number(r.open);
    const high = Number(r.high);
    const low = Number(r.low);
    const o = Number.isFinite(open) && open > 0 ? open : close;
    const h = Number.isFinite(high) && high > 0 ? high : Math.max(o, close);
    const l = Number.isFinite(low) && low > 0 ? low : Math.min(o, close);
    let inner = dailyStore.get(symbol);
    if (!inner) {
      inner = new Map();
      dailyStore.set(symbol, inner);
    }
    inner.set(time, {
      time,
      open: fix2(o),
      high: fix2(Math.max(h, o, close)),
      low: fix2(Math.max(0.01, Math.min(l, o, close))),
      close: fix2(close),
      volume: Number.isFinite(Number(r.volume)) ? Math.max(0, Math.round(Number(r.volume))) : 0,
    });
    imported++;
    symbols.add(symbol);
  }
  return { imported, skipped, symbols: symbols.size };
}

function saveDaily() {
  const symbols = {};
  for (const [symbol, inner] of dailyStore) {
    if (!inner.size) continue;
    symbols[symbol] = Array.from(inner.values()).sort((a, b) => String(a.time).localeCompare(String(b.time)));
  }
  writeJsonAtomic(DAILY_FILE, { version: 1, updatedAt: new Date().toISOString(), symbols });
}

export function importDailyRecords(records, opts = {}) {
  if (opts.clear) {
    dailyStore = new Map();
  }
  const res = upsertDaily(records);
  recomputeStats(dailyStore, 'daily');
  dailyVersion++;
  saveDaily();
  return {
    ...res,
    bars: dailyStats.bars,
    storeSymbols: dailyStats.symbols,
    from: dailyStats.from,
    to: dailyStats.to,
  };
}

/** Upsert a large backfill in chunks with a single full store write (low heap). */
export function importDailyRecordsBatched(records, chunkSize = 8000) {
  let imported = 0;
  let skipped = 0;
  for (let i = 0; i < records.length; i += chunkSize) {
    const r = upsertDaily(records.slice(i, i + chunkSize));
    imported += r.imported || 0;
    skipped += r.skipped || 0;
  }
  recomputeStats(dailyStore, 'daily');
  dailyVersion++;
  saveDaily();
  return { imported, skipped, ...dailyStats };
}

export function importDailyCsv(text, opts = {}) {
  const parsed = parseDailyCsv(text, opts);
  if (!parsed.rows.length) {
    return { imported: 0, skipped: parsed.skipped, symbols: 0, bars: dailyStats.bars, storeSymbols: dailyStats.symbols, from: dailyStats.from, to: dailyStats.to };
  }
  const res = importDailyRecords(parsed.rows, { clear: !!opts.clear });
  return { ...res, skipped: res.skipped + parsed.skipped, fileRows: parsed.rows.length };
}

function walkCsvFiles(dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkCsvFiles(full, out);
    } else if (/\.(csv|tsv|txt)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Import every CSV in a folder (recursively). Each file can be either
 * long format with a date column, or a DSE day-end file whose date is in
 * the filename (e.g. LB_1__06_12_2026.csv).
 */
export function importDailyFolder(folder, opts = {}) {
  const target = path.resolve(String(folder ?? '').trim());
  if (!target) throw new Error('folder path is required');
  const stat = fs.statSync(target);
  let files = stat.isDirectory() ? walkCsvFiles(target) : [target];
  if (!files.length) throw new Error('no .csv/.tsv/.txt files found');

  const prev = folderSignatures.get(target);
  const next = new Map();
  for (const file of files) {
    try {
      const st = fs.statSync(file);
      next.set(file, `${st.mtimeMs}:${st.size}`);
    } catch {
      /* file vanished between listing and stat */
    }
  }
  if (opts.onlyChanged && !opts.clear && prev) {
    files = files.filter((file) => prev.get(file) !== next.get(file));
    if (!files.length) {
      folderSignatures.set(target, next);
      return {
        files: 0,
        changed: 0,
        fileErrors: 0,
        imported: 0,
        skipped: 0,
        symbols: 0,
        bars: dailyStats.bars,
        storeSymbols: dailyStats.symbols,
        from: dailyStats.from,
        to: dailyStats.to,
        errors: [],
      };
    }
  }

  if (opts.clear) {
    dailyStore = new Map();
    dailyVersion++;
  }

  let imported = 0;
  let skipped = 0;
  let fileErrors = 0;
  const symbols = new Set();
  const errors = [];

  for (const file of files) {
    try {
      const text = fs.readFileSync(file, 'utf8');
      const parsed = parseDailyCsv(text, { filename: file });
      const res = upsertDaily(parsed.rows);
      imported += res.imported;
      skipped += res.skipped + parsed.skipped;
      for (const row of parsed.rows) symbols.add(row.symbol);
    } catch (e) {
      fileErrors++;
      errors.push({ file: path.basename(file), error: e.message });
    }
  }

  recomputeStats(dailyStore, 'daily');
  dailyVersion++;
  saveDaily();
  folderSignatures.set(target, next);

  return {
    files: files.length,
    changed: files.length,
    fileErrors,
    imported,
    skipped,
    symbols: symbols.size,
    bars: dailyStats.bars,
    storeSymbols: dailyStats.symbols,
    from: dailyStats.from,
    to: dailyStats.to,
    errors: errors.slice(0, 20),
  };
}

/* ------------------------------------------------------------ read side */

export function realDaily(symbol) {
  const inner = dailyStore.get(normalizeSymbol(symbol));
  if (!inner?.size) return [];
  return Array.from(inner.values()).sort((a, b) => String(a.time).localeCompare(String(b.time)));
}

export function realIntraday(symbol) {
  const inner = intradayStore.get(normalizeSymbol(symbol));
  if (!inner?.size) return [];
  return Array.from(inner.values()).sort((a, b) => a.time - b.time);
}

export function realDailyVersion() {
  return dailyVersion;
}

export function realIntradayVersion() {
  return intradayVersion;
}

export function realVersion() {
  return `${dailyVersion}.${intradayVersion}`;
}

export function realHistoryStatus() {
  return {
    daily: { ...dailyStats, version: dailyVersion },
    intraday: { ...intradayStats, version: intradayVersion },
    updatedAt: Date.now(),
  };
}

/* -------------------------------------------------------------- recorder */

function dhakaParts(ms) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(ms));
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const hour = Number(map.hour) % 24;
    return {
      date: `${map.year}-${map.month}-${map.day}`,
      minuteOfDay: hour * 60 + Number(map.minute),
    };
  } catch {
    const d = new Date(ms);
    return {
      date: d.toISOString().slice(0, 10),
      minuteOfDay: d.getUTCHours() * 60 + d.getUTCMinutes(),
    };
  }
}

function parseHHMM(value, fallback) {
  const m = String(value ?? '').match(/(\d{1,2}):(\d{2})/);
  if (!m) return fallback;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * The trading day a live snapshot belongs to.
 *
 * DSE's `market.session.sessionDate` is the last *completed* session, so during
 * a live session it still points at the previous trading day. Writing today's
 * prices under that date silently overwrites the previous day's bar, so the
 * date is taken from the clock instead: before the opening bell the snapshot
 * still belongs to the previous session, after it, to today.
 */
export function liveSessionDate(now = Date.now()) {
  const { date, minuteOfDay } = dhakaParts(now);
  const [y, m, d] = date.split('-').map(Number);
  let ms = Date.UTC(y, m - 1, d);
  const isHoliday = (t) => [5, 6].includes(new Date(t).getUTCDay()); // Fri, Sat
  if (isHoliday(ms) || minuteOfDay < 9 * 60 + 55) {
    do {
      ms -= 86400000;
    } while (isHoliday(ms));
  }
  return new Date(ms).toISOString().slice(0, 10);
}

/** The trading day before the one `liveSessionDate()` points at. */
function prevTradingDate(now) {
  const [y, m, d] = liveSessionDate(now).split('-').map(Number);
  let ms = Date.UTC(y, m - 1, d);
  const isHoliday = (t) => [5, 6].includes(new Date(t).getUTCDay()); // Fri, Sat
  do {
    ms -= 86400000;
  } while (isHoliday(ms));
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Recover a session the app missed (downtime, or a bar lost to a bad snapshot).
 *
 * DSE's live snapshot carries every symbol's *official previous close* — the
 * real closing price of the last session. So the missing day can be restored as
 * a close-only bar: `close` is official, while open/high/low are set equal to it
 * and the bar is flagged `provisional` so range-based rules (halt = close at the
 * day's high) never treat the invented flat range as a circuit.
 *
 * Two guards keep holidays out: the date is a Mon–Thu weekday, and at least a
 * third of the symbols must have moved versus their last stored close. On a
 * holiday the previous close equals the stored close for nearly every symbol.
 */
export function recoverMissingSession(quotes, now = Date.now()) {
  if (process.env.DSE_RECORD === '0') return { written: 0, date: null };
  if (!Array.isArray(quotes) || !quotes.length) return { written: 0, date: null };
  const date = prevTradingDate(now);
  if (!date) return { written: 0, date: null };

  for (const inner of dailyStore.values()) {
    if (inner.has(date)) return { written: 0, date: null }; // already recorded
  }

  const pending = [];
  let compared = 0;
  let moved = 0;
  for (const q of quotes) {
    const symbol = normalizeSymbol(q?.symbol);
    const close = Number(q?.prevClose);
    if (!symbol || !(close > 0) || !Number.isFinite(close)) continue;

    const inner = dailyStore.get(symbol);
    let last = null;
    if (inner) {
      for (const c of inner.values()) if (!last || String(c.time) > String(last.time)) last = c;
    }
    if (last) {
      compared += 1;
      if (Math.abs(last.close - close) > 0.005) moved += 1;
    }
    pending.push({ symbol, close: fix2(close) });
  }

  if (compared < 20 || moved / compared < 0.3) return { written: 0, date: null };

  let written = 0;
  for (const row of pending) {
    let inner = dailyStore.get(row.symbol);
    if (!inner) {
      inner = new Map();
      dailyStore.set(row.symbol, inner);
    }
    inner.set(date, {
      time: date,
      open: row.close,
      high: row.close,
      low: row.close,
      close: row.close,
      volume: 0,
      provisional: true,
    });
    written += 1;
  }

  if (written) {
    recomputeStats(dailyStore, 'daily');
    dailyDirty = true;
    dailyVersion++;
    flushRealHistory(true);
  }
  return { written, date };
}

/**
 * Record one live snapshot into 5-minute bars.
 * Only runs while the DSE session is open and prices are real.
 */
export function recordTick(quotes, session, now = Date.now()) {
  if (process.env.DSE_RECORD === '0') return 0;
  if (!Array.isArray(quotes) || !quotes.length) return 0;
  const open = session?.isOpen === true || /open|trad/i.test(String(session?.phase ?? ''));
  if (!open) return 0;

  const { date, minuteOfDay } = dhakaParts(now);
  const openMin = parseHHMM(session?.opening, 10 * 60);
  const closeMin = parseHHMM(session?.closing, 14 * 60 + 20);
  if (minuteOfDay < openMin - 10 || minuteOfDay > closeMin + 15) return 0;

  const minuteIndex = Math.max(0, Math.min(SESSION_MINUTES - 1, minuteOfDay - openMin));
  const bucketMinute = Math.floor(minuteIndex / 5) * 5;
  const [y, mo, d] = date.split('-').map(Number);
  const barStart =
    Date.UTC(y, mo - 1, d, DISPLAY_AXIS_START[0], DISPLAY_AXIS_START[1], 0) / 1000 +
    bucketMinute * 60;

  let written = 0;
  for (const q of quotes) {
    const symbol = normalizeSymbol(q?.symbol);
    const price = Number(q?.price);
    if (!symbol || !(price > 0) || !Number.isFinite(price)) continue;
    const cumVolume = Math.max(0, Number(q?.volume) || 0);
    const prev = sampleState.get(symbol);
    let delta = 0;
    if (prev && prev.date === date) delta = Math.max(0, cumVolume - prev.volume);
    sampleState.set(symbol, { date, volume: cumVolume, price });

    let inner = intradayStore.get(symbol);
    if (!inner) {
      inner = new Map();
      intradayStore.set(symbol, inner);
      intradayStats.symbols += 1;
    }
    const existing = inner.get(barStart);
    if (!existing) {
      intradayStats.bars += 1;
      if (!intradayStats.from || date < intradayStats.from) intradayStats.from = date;
      if (!intradayStats.to || date > intradayStats.to) intradayStats.to = date;
      inner.set(barStart, {
        time: barStart,
        open: fix2(price),
        high: fix2(price),
        low: fix2(price),
        close: fix2(price),
        volume: delta,
      });
      written++;
    } else {
      const samePrice = existing.close === fix2(price);
      if (samePrice && delta === 0 && prev?.date === date && prev?.price === price) continue;
      existing.high = fix2(Math.max(existing.high, price));
      existing.low = fix2(Math.min(existing.low, price));
      existing.close = fix2(price);
      existing.volume += delta;
      written++;
    }
  }

  if (written) {
    intradayDirty = true;
    intradayVersion++;
    dirtyDates.add(date);
  }
  return written;
}

/**
 * Save the official daily OHLC of the latest session straight from the live
 * DSE snapshot the app already polls. No CSV is needed for any session the
 * app observes — past sessions can still be imported from day-wise files.
 */
export function recordDailySnapshot(quotes, session, now = Date.now()) {
  if (!Array.isArray(quotes) || !quotes.length) return 0;
  // Never trust the exchange's "last completed session" during a live session.
  const date = liveSessionDate(now) ?? normDate(session?.sessionDate ?? session?.today?.date);
  if (!date) return 0;
  if (process.env.DSE_RECORD === '0') return 0;

  let written = 0;
  for (const q of quotes) {
    const symbol = normalizeSymbol(q?.symbol);
    const close = Number(q?.close ?? q?.price);
    const volume = Math.max(0, Math.round(Number(q?.volume) || 0));
    // Zero volume means nothing has traded yet (pre-open), so a snapshot row
    // must not be mistaken for a finished daily bar.
    if (!symbol || !(close > 0) || !Number.isFinite(close) || volume <= 0) continue;

    const open = Number(q?.open) > 0 ? Number(q.open) : close;
    const high = Number(q?.high) > 0 ? Number(q.high) : Math.max(open, close);
    const low = Number(q?.low) > 0 ? Number(q.low) : Math.min(open, close);
    const bar = {
      time: date,
      open: fix2(open),
      high: fix2(Math.max(high, open, close)),
      low: fix2(Math.max(0.01, Math.min(low, open, close))),
      close: fix2(close),
      volume,
    };

    let inner = dailyStore.get(symbol);
    if (!inner) {
      inner = new Map();
      dailyStore.set(symbol, inner);
    }
    const prev = inner.get(date);
    if (
      prev &&
      prev.open === bar.open &&
      prev.high === bar.high &&
      prev.low === bar.low &&
      prev.close === bar.close &&
      prev.volume === bar.volume
    ) {
      continue;
    }
    inner.set(date, bar);
    written++;
    if (!prev) {
      dailyStats.bars += 1;
      dailyStats.symbols = dailyStore.size;
      if (!dailyStats.from || date < dailyStats.from) dailyStats.from = date;
      if (!dailyStats.to || date > dailyStats.to) dailyStats.to = date;
    }
  }

  if (written) {
    dailyDirty = true;
    dailyVersion++;
  }
  return written;
}

function dateOfBar(time) {
  return new Date(Number(time) * 1000).toISOString().slice(0, 10);
}

function markAllDatesDirty() {
  dirtyDates.clear();
  for (const inner of intradayStore.values()) {
    for (const c of inner.values()) dirtyDates.add(dateOfBar(c.time));
  }
}

/** Write only the day shards that changed; prune shards past retention. */
function saveIntraday(force) {
  ensureDataDir();
  try {
    fs.mkdirSync(INTRADAY_DIR, { recursive: true });
  } catch (e) {
    console.error('real intraday directory failed:', e.message);
    return false;
  }

  const dates = new Set(dirtyDates);
  if (force) {
    for (const inner of intradayStore.values()) {
      for (const c of inner.values()) dates.add(dateOfBar(c.time));
    }
  }

  if (dates.size) {
    const byDate = new Map();
    for (const [symbol, inner] of intradayStore) {
      for (const c of inner.values()) {
        const date = dateOfBar(c.time);
        if (!dates.has(date)) continue;
        let bucket = byDate.get(date);
        if (!bucket) {
          bucket = {};
          byDate.set(date, bucket);
        }
        (bucket[symbol] ??= []).push([c.time, c.open, c.high, c.low, c.close, c.volume]);
      }
    }
    for (const [date, symbols] of byDate) {
      for (const list of Object.values(symbols)) list.sort((a, b) => a[0] - b[0]);
      writeJsonAtomic(path.join(INTRADAY_DIR, `real-intraday-${date}.json`), { date, symbols });
    }
  }

  // Remove shards outside the retention window.
  const cutoffDate = new Date((Date.now() / 1000 - INTRADAY_RETENTION_DAYS * 86400) * 1000)
    .toISOString()
    .slice(0, 10);
  try {
    for (const file of fs.readdirSync(INTRADAY_DIR)) {
      const m = file.match(/^real-intraday-(\d{4}-\d{2}-\d{2})\.json$/);
      if (m && m[1] < cutoffDate) {
        try {
          fs.rmSync(path.join(INTRADAY_DIR, file));
        } catch {
          /* ignored */
        }
      }
    }
    // The pre-shard single file is no longer needed.
    if (fs.existsSync(INTRADAY_FILE)) fs.rmSync(INTRADAY_FILE);
  } catch {
    /* ignored */
  }

  dirtyDates.clear();
  return true;
}

export function flushRealHistory(force = false) {
  if (!intradayDirty && !dailyDirty && !force) return false;
  if (!force && Date.now() - lastFlush < INTRADAY_FLUSH_MS) return false;

  const cutoff = Date.now() / 1000 - INTRADAY_RETENTION_DAYS * 86400;
  for (const [symbol, inner] of Array.from(intradayStore.entries())) {
    for (const t of Array.from(inner.keys())) if (t < cutoff) inner.delete(t);
    if (!inner.size) intradayStore.delete(symbol);
  }
  recomputeStats(intradayStore, 'intraday');

  try {
    if (intradayDirty || force) {
      if (!saveIntraday(force)) return false;
      intradayDirty = false;
    }
    if (dailyDirty || force) {
      saveDaily();
      dailyDirty = false;
    }
    lastFlush = Date.now();
    return true;
  } catch (e) {
    console.error('real history write failed:', e.message);
    return false;
  }
}

export function clearRealIntraday() {
  intradayStore = new Map();
  intradayDirty = false;
  dirtyDates.clear();
  intradayVersion++;
  recomputeStats(intradayStore, 'intraday');
  try {
    for (const file of fs.readdirSync(INTRADAY_DIR)) {
      if (/^real-intraday-.*\.json$/.test(file)) fs.rmSync(path.join(INTRADAY_DIR, file));
    }
    if (fs.existsSync(INTRADAY_FILE)) fs.rmSync(INTRADAY_FILE);
  } catch {
    /* directory may not exist yet */
  }
}

export function clearRealDaily() {
  dailyStore = new Map();
  dailyDirty = false;
  dailyVersion++;
  recomputeStats(dailyStore, 'daily');
  saveDaily();
}

/**
 * Delete whole dates from the daily store. Used to clean a session that was
 * recorded under the wrong date (e.g. a live snapshot overwriting the previous
 * trading day because DSE still reported that day as the session date).
 */
export function dropDailyDates(dates = []) {
  const set = new Set(
    (Array.isArray(dates) ? dates : [dates]).map((d) => normDate(d)).filter(Boolean),
  );
  if (!set.size) return { removed: 0, dates: [], status: realHistoryStatus() };

  let removed = 0;
  for (const inner of dailyStore.values()) {
    for (const date of set) {
      if (inner.delete(date)) removed += 1;
    }
  }
  if (removed) {
    recomputeStats(dailyStore, 'daily');
    dailyDirty = true;
    dailyVersion++;
    flushRealHistory(true);
  }
  return { removed, dates: [...set], status: realHistoryStatus() };
}
