/**
 * Market data engine.
 *
 * Price source priority:
 *   1. Real DSE live snapshot (dsebd.org/api/live/snapshot) — applied by applySnapshot()
 *   2. Deterministic demo fallback (clearly flagged in the UI)
 *
 * Historical OHLC is not published by DSE's public API, so candles are modelled
 * deterministically but are always anchored to the REAL last price, previous
 * close, open, high, low and volume from the live feed. That guarantees the
 * chart, quote, screener and calculator all show one consistent price.
 *
 * Real history (imported daily CSV + live-recorded intraday) lives in
 * realHistory.js. When it is available it replaces the modelled bars and is
 * merged with modelled history only for older warm-up bars.
 */
import { realDaily, realIntraday, realHistoryStatus, realDailyVersion, realIntradayVersion, liveSessionDate } from './realHistory.js';

/** Real symbols + prices captured from the live feed; used only when offline. */
export const SYMBOLS = [
  { symbol: 'GP', name: 'Grameenphone Ltd.', sector: 'Telecom', ref: 226.7, div: 0, cap: 'Large' },
  { symbol: 'ROBI', name: 'Robi Axiata PLC.', sector: 'Telecom', ref: 30.0, div: 0, cap: 'Large' },
  { symbol: 'SQURPHARMA', name: 'Square Pharmaceuticals PLC.', sector: 'Pharmaceuticals', ref: 209.7, div: 0, cap: 'Medium' },
  { symbol: 'BEXIMCO', name: 'Bangladesh Export Import Company Ltd.', sector: 'Miscellaneous', ref: 22.3, div: 0, cap: 'Large' },
  { symbol: 'EBL', name: 'Eastern Bank PLC.', sector: 'Banking', ref: 24.5, div: 0, cap: 'Large' },
  { symbol: 'BRACBANK', name: 'BRAC Bank PLC.', sector: 'Banking', ref: 66.8, div: 0, cap: 'Large' },
  { symbol: 'CITYBANK', name: 'City Bank PLC.', sector: 'Banking', ref: 30.0, div: 0, cap: 'Large' },
  { symbol: 'PUBALIBANK', name: 'Pubali Bank PLC.', sector: 'Banking', ref: 49.0, div: 0, cap: 'Large' },
  { symbol: 'UCB', name: 'United Commercial Bank PLC', sector: 'Banking', ref: 8.7, div: 0, cap: 'Large' },
  { symbol: 'IDLC', name: 'IDLC Finance PLC.', sector: 'Financial Institutions', ref: 43.2, div: 0, cap: 'Medium' },
  { symbol: 'LANKABAFIN', name: 'LankaBangla Finance PLC.', sector: 'Financial Institutions', ref: 12.1, div: 0, cap: 'Medium' },
  { symbol: 'SQUARETEXT', name: 'Square Textiles PLC.', sector: 'Textile', ref: 56.4, div: 0, cap: 'Large' },
  { symbol: 'ACI', name: 'Advanced Chemical Industries PLC', sector: 'Pharmaceuticals', ref: 175.5, div: 0, cap: 'Medium' },
  { symbol: 'APEXFOODS', name: 'Apex Foods Limited', sector: 'Food & Allied', ref: 332.9, div: 0, cap: 'Medium' },
  { symbol: 'OLYMPIC', name: 'Olympic Industries PLC.', sector: 'Food & Allied', ref: 138.1, div: 0, cap: 'Large' },
  { symbol: 'JAMUNAOIL', name: 'Jamuna Oil PLC.', sector: 'Energy & Power', ref: 174.9, div: 0, cap: 'Medium' },
  { symbol: 'SPCL', name: 'Shahjibazar Power Co. Ltd.', sector: 'Energy & Power', ref: 72.0, div: 0, cap: 'Large' },
  { symbol: 'TITASGAS', name: 'Titas Gas Transmission and Distribution PLC.', sector: 'Energy & Power', ref: 24.0, div: 0, cap: 'Large' },
  { symbol: 'GPHISPAT', name: 'GPH Ispat Ltd.', sector: 'Engineering', ref: 16.0, div: 0, cap: 'Large' },
  { symbol: 'WALTONHIL', name: 'Walton Hi-Tech Industries PLC', sector: 'Engineering', ref: 329.3, div: 0, cap: 'Medium' },
  { symbol: 'IBNSINA', name: 'The IBN SINA Pharmaceutical Industry PLC', sector: 'Pharmaceuticals', ref: 300.0, div: 0, cap: 'Medium' },
  { symbol: 'PRIMEBANK', name: 'Prime Bank PLC.', sector: 'Banking', ref: 33.4, div: 0, cap: 'Large' },
  { symbol: 'ACMEPL', name: 'ACME Pesticides Limited', sector: 'Pharmaceuticals', ref: 26.1, div: 0, cap: 'Large' },
  { symbol: 'BXPHARMA', name: 'Beximco Pharmaceuticals PLC.', sector: 'Pharmaceuticals', ref: 145.1, div: 0, cap: 'Large' },
  { symbol: 'JAMUNABANK', name: 'Jamuna Bank PLC.', sector: 'Banking', ref: 25.8, div: 0, cap: 'Large' },
  { symbol: 'BSRMSTEEL', name: 'BSRM Steels Limited', sector: 'Engineering', ref: 95.9, div: 0, cap: 'Large' },
  { symbol: 'SONALIANSH', name: 'Sonali Aansh Industries Limited', sector: 'Jute', ref: 197.3, div: 0, cap: 'Medium' },
  { symbol: 'SIMTEX', name: 'Simtex Industries PLC.', sector: 'Textile', ref: 26.6, div: 0, cap: 'Large' },
  { symbol: 'DGIC', name: 'Desh General Insurance Company Limited', sector: 'Insurance', ref: 44.0, div: 0, cap: 'Large' },
  { symbol: 'TRUSTBANK', name: 'Trust Bank PLC.', sector: 'Banking', ref: 13.8, div: 0, cap: 'Large' },
];

const SECTOR_COLORS = {
  Telecom: '#38bdf8',
  Pharmaceuticals: '#16c784',
  Banking: '#a78bfa',
  'Financial Institutions': '#f5b942',
  'Food & Allied': '#fb7185',
  'Energy & Power': '#fb923c',
  Engineering: '#94a3b8',
  Miscellaneous: '#2dd4bf',
  Textile: '#f472b6',
  Insurance: '#facc15',
  Cement: '#c084fc',
  'Information Technology': '#60a5fa',
};

/** Mutable metadata map — imported by the API server as a live object. */
export const META = Object.fromEntries(SYMBOLS.map((s) => [s.symbol, { ...s }]));

export const allSymbols = () => Object.values(META).map((s) => ({ symbol: s.symbol, name: s.name, sector: s.sector, cap: s.cap, div: s.div }));

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(rng) {
  return (rng() + rng() + rng() + rng() - 2) / 1.4;
}

/** Current calendar date in Dhaka (DSE's timezone, UTC+6), independent of host TZ. */
function dhakaDate(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function tradingDates(count) {
  const dates = [];
  const [y, m, d] = liveSessionDate().split('-').map(Number);
  let ms = Date.UTC(y, m - 1, d);
  while (dates.length < count) {
    const day = new Date(ms).getUTCDay();
    if (day !== 5 && day !== 6) dates.unshift(new Date(ms).toISOString().slice(0, 10));
    ms -= 86400000;
  }
  return dates;
}

const dailyCache = new Map();
const intradayCache = new Map();
/** Pure modelled bars, cached separately so real-history merges never pollute them. */
const modelledDailyCache = new Map();
const modelledIntradayCache = new Map();
const live = new Map();

let liveMode = false;
let sessionInfo = null;
let lastQuoteUpdate = 0;
let dseIndices = [];
let globalIndices = [];
let breadthInfo = null;
let sectorInfo = [];
let disclosureCache = new Map();

/* ------------------------------------------------------------------- live */

export function initLive() {
  for (const s of SYMBOLS) {
    live.set(s.symbol, {
      ...s,
      price: s.ref,
      prevClose: +(s.ref * (1 - (hash(s.symbol) % 30 - 10) / 1000)).toFixed(2),
      open: s.ref,
      high: s.ref,
      low: s.ref,
      volume: 0,
      change: 0,
      changePct: 0,
      updatedAt: Date.now(),
    });
  }
  dseIndices = [
    { symbol: 'DSEX', name: 'DSEX', region: 'Bangladesh', value: 5565.59, prevClose: 5505.64, change: 59.95, changePct: 1.09, decimals: 2, updatedAt: Date.now() },
    { symbol: 'DS30', name: 'DS 30', region: 'Bangladesh', value: 2100.25, prevClose: 2085.73, change: 14.51, changePct: 0.7, decimals: 2, updatedAt: Date.now() },
    { symbol: 'DSES', name: 'DSES (Shariah)', region: 'Bangladesh', value: 1075.52, prevClose: 1074.08, change: 1.44, changePct: 0.13, decimals: 2, updatedAt: Date.now() },
  ];
  breadthInfo = { advancers: 0, decliners: 0, unchanged: 0, traded: 0, totalVolume: 0, updatedAt: Date.now() };
  sectorInfo = [];
}

export function liveQuote(symbol) {
  return live.get(symbol) ?? null;
}

export function allQuotes() {
  return Array.from(live.values());
}

/** Apply the real DSE snapshot. Replaces the entire symbol universe. */
export function applySnapshot(snapshot) {
  if (!snapshot?.quotes?.length) return 0;
  liveMode = true;
  lastQuoteUpdate = snapshot.fetchedAt ?? Date.now();
  sessionInfo = snapshot.session ?? null;
  breadthInfo = snapshot.breadth ?? breadthInfo;
  sectorInfo = snapshot.sectors ?? [];
  dseIndices = snapshot.indices ?? dseIndices;

  const active = new Set();
  for (const q of snapshot.quotes) {
    active.add(q.symbol);
    const previous = META[q.symbol];
    // The snapshot has no real names (name === code); preserve a resolved name.
    const name = previous?.name && previous.name !== q.symbol && previous.name !== previous?.symbol ? previous.name : q.name;
    const meta = {
      ...(previous ?? {}),
      ...q,
      symbol: q.symbol,
      name,
      ref: q.price,
      div: previous?.div ?? q.div ?? 0,
    };
    META[q.symbol] = meta;
    const old = live.get(q.symbol);
    if (old && (old.price !== q.price || old.prevClose !== q.prevClose || old.open !== q.open || old.high !== q.high || old.low !== q.low || old.volume !== q.volume)) {
      for (const key of dailyCache.keys()) if (key === q.symbol || key.startsWith(`${q.symbol}|`)) dailyCache.delete(key);
      for (const key of intradayCache.keys()) if (key === q.symbol || key.startsWith(`${q.symbol}|`)) intradayCache.delete(key);
      for (const key of modelledDailyCache.keys()) if (key === q.symbol || key.startsWith(`${q.symbol}|`)) modelledDailyCache.delete(key);
      for (const key of modelledIntradayCache.keys()) if (key === q.symbol || key.startsWith(`${q.symbol}|`)) modelledIntradayCache.delete(key);
    }
    live.set(q.symbol, { ...q, name, div: meta.div, updatedAt: q.updatedAt ?? Date.now() });
  }
  // Drop symbols that are no longer in the feed (e.g. delisted).
  for (const key of Array.from(live.keys())) if (!active.has(key)) live.delete(key);
  for (const key of Object.keys(META)) if (!active.has(key)) delete META[key];
  return live.size;
}

export function applyCompanyNames(map) {
  let applied = 0;
  for (const [symbol, name] of Object.entries(map ?? {})) {
    if (!name || name === symbol) continue;
    const meta = META[symbol];
    if (!meta) continue;
    meta.name = name;
    const q = live.get(symbol);
    if (q) {
      q.name = name;
      applied++;
    }
  }
  return applied;
}

export function applyGlobalIndices(list) {
  if (!Array.isArray(list) || !list.length) return;
  // Keep the last good value for any index whose refresh failed this round.
  const next = new Map(globalIndices.map((i) => [i.symbol, i]));
  for (const i of list) next.set(i.symbol, i);
  globalIndices = Array.from(next.values());
}

export function setDisclosures(symbol, items) {
  if (Array.isArray(items)) disclosureCache.set(symbol, items);
}

export function disclosures(symbol) {
  return disclosureCache.get(symbol) ?? [];
}

export function isLiveMode() {
  return liveMode;
}

export function sourceInfo() {
  const real = realHistoryStatus();
  const dailyReal = real.daily.bars > 0;
  const intradayReal = real.intraday.bars > 0;
  let historySource;
  if (dailyReal && intradayReal) historySource = 'Real DSE daily history + live-recorded intraday';
  else if (dailyReal) historySource = 'Real DSE daily history + modelled intraday';
  else if (intradayReal) historySource = 'Modelled daily + live-recorded intraday';
  else historySource = liveMode ? 'Modelled OHLC anchored to live prices' : 'Modelled OHLC anchored to DEMO prices';

  return {
    priceSource: liveMode ? 'DSE LIVE (dsebd.org)' : 'DEMO / SIMULATED',
    historySource,
    live: liveMode,
    quoteAgeMs: Date.now() - lastQuoteUpdate,
    stale: liveMode && Date.now() - lastQuoteUpdate > 5 * 60 * 1000,
    session: sessionInfo,
    lastQuoteUpdate,
    symbolCount: live.size,
    indices: globalIndices.length + dseIndices.length,
    dailyReal,
    intradayReal,
    realHistory: real,
  };
}

/** Drop every OHLC cache after a real-history import or reset. */
export function invalidateHistoryCaches() {
  dailyCache.clear();
  intradayCache.clear();
  modelledDailyCache.clear();
  modelledIntradayCache.clear();
}

/** In demo mode prices drift; in live mode they are never altered locally. */
export function tick() {
  const now = Date.now();
  if (liveMode) return now;
  for (const q of live.values()) {
    const vol = q.cap === 'Large' ? 0.0011 : q.cap === 'Medium' ? 0.0018 : 0.0028;
    const move = (Math.random() - 0.49) * 2 * vol * q.price;
    const pull = (q.prevClose - q.price) * 0.0015;
    q.price = +Math.max(0.5, q.price + move + pull).toFixed(2);
    q.high = Math.max(q.high, q.price);
    q.low = Math.min(q.low, q.price);
    q.change = +(q.price - q.prevClose).toFixed(2);
    q.changePct = +((q.change / q.prevClose) * 100).toFixed(2);
    q.volume += Math.round(Math.random() * 900);
    q.updatedAt = now;
  }
  return now;
}

export function indices() {
  return [...dseIndices, ...globalIndices].map((i) => ({ ...i, updatedAt: i.updatedAt ?? Date.now() }));
}

export function sectors() {
  if (sectorInfo.length) return sectorInfo;
  const map = new Map();
  for (const q of live.values()) {
    if (!map.has(q.sector)) map.set(q.sector, { sector: q.sector, color: SECTOR_COLORS[q.sector] ?? '#64748b', changePct: 0, count: 0, advancers: 0, decliners: 0, leaders: [] });
    const s = map.get(q.sector);
    s.changePct += q.changePct;
    s.count++;
    if (q.changePct > 0) s.advancers++;
    if (q.changePct < 0) s.decliners++;
    s.leaders.push({ symbol: q.symbol, changePct: q.changePct });
  }
  return Array.from(map.values())
    .map((s) => {
      s.changePct = +(s.changePct / s.count).toFixed(2);
      s.leaders = s.leaders.sort((a, b) => b.changePct - a.changePct).slice(0, 3);
      return s;
    })
    .sort((a, b) => b.changePct - a.changePct);
}

export function marketBreadth() {
  return { ...(breadthInfo ?? { advancers: 0, decliners: 0, unchanged: 0, totalVolume: 0, updatedAt: Date.now() }) };
}

/* --------------------------------------------------------------- history */

function anchorKey(symbol) {
  const q = liveQuote(symbol);
  if (!q) return symbol;
  return `${symbol}|${q.price}|${q.prevClose}|${q.open}|${q.high}|${q.low}|${q.volume}`;
}

/** Pure modelled daily bars — never contains imported real data or live quotes. */
function modelledDaily(symbol) {
  // Keyed by symbol + Dhaka calendar date only: stable across every quote tick
  // and every intraday session event. dailyCandles() applies the live bar.
  const key = `${symbol}|${dhakaDate()}`;
  if (modelledDailyCache.has(key)) return modelledDailyCache.get(key);
  const meta = META[symbol];
  if (!meta) return [];

  // Stable seed and stable price base: historical warm-up bars must NOT be
  // regenerated when the session date rolls over or the live quote ticks.
  // Otherwise the analogue forecast (EMA regime + ATR + sample set) silently
  // changes at market open/close even though no real candle was added.
  const real = realDaily(symbol);
  const realAnchor = real.length ? (real[0].open > 0 ? real[0].open : real[0].close) : 0;
  const base = realAnchor > 0 ? realAnchor : 20 + (hash(symbol) % 180);
  const rng = mulberry32(hash(`daily-${symbol}`));
  const dates = tradingDates(620);
  const candles = [];
  let price = base * (0.55 + rng() * 0.35);
  let drift = 0.0016;
  let vol = 0.016;
  let regimeLeft = 40 + Math.floor(rng() * 60);

  for (let i = 0; i < dates.length; i++) {
    if (--regimeLeft <= 0) {
      const regime = rng();
      drift = regime < 0.22 ? -0.0035 : regime < 0.42 ? -0.0015 : regime < 0.62 ? 0.0006 : regime < 0.86 ? 0.0028 : 0.005;
      vol = 0.011 + rng() * 0.019;
      regimeLeft = 35 + Math.floor(rng() * 70);
    }
    const ret = drift + noise(rng) * vol;
    const p = price;
    price = Math.max(0.5, p * (1 + ret));
    const spread = Math.abs(noise(rng)) * vol * price * 0.75 + price * 0.003;
    const open = p * (1 + noise(rng) * 0.003);
    const close = price;
    const high = Math.max(open, close) + spread * (0.4 + rng() * 0.9);
    const low = Math.min(open, close) - spread * (0.4 + rng() * 0.9);
    candles.push({
      time: dates[i],
      open: +open.toFixed(2),
      high: +high.toFixed(2),
      low: +Math.max(0.5, low).toFixed(2),
      close: +close.toFixed(2),
      volume: Math.round((meta.cap === 'Large' ? 420000 : meta.cap === 'Medium' ? 160000 : 55000) * (0.45 + rng() * 1.1 + Math.abs(ret) * 38)),
    });
  }

  // Anchor the generated series to a stable base (real first open when known),
  // never to the intraday quote.
  const factor = base / candles[candles.length - 1].close;
  for (const c of candles) {
    c.open = +(c.open * factor).toFixed(2);
    c.high = +(c.high * factor).toFixed(2);
    c.low = +(c.low * factor).toFixed(2);
    c.close = +(c.close * factor).toFixed(2);
  }
  // Keep OHLC invariant after rounding.
  for (const c of candles) {
    c.high = +Math.max(c.high, c.open, c.close).toFixed(2);
    c.low = +Math.max(0.5, Math.min(c.low, c.open, c.close)).toFixed(2);
  }
  if (modelledDailyCache.size > 2000) modelledDailyCache.delete(modelledDailyCache.keys().next().value);
  modelledDailyCache.set(key, candles);
  return candles;
}

/**
 * Merge imported real daily bars on top of the modelled series:
 *   - modelled bars before the first real bar keep indicator warm-up intact
 *   - modelled bars between the last real bar and the live session keep
 *     the chart continuous
 *   - the live session bar is refreshed from the current DSE quote
 */
export function dailyCandles(symbol) {
  const key = `${anchorKey(symbol)}|real${realDailyVersion()}`;
  if (dailyCache.has(key)) return dailyCache.get(key);

  const modelled = modelledDaily(symbol);
  if (!modelled.length) return [];
  const q = liveQuote(symbol);
  const real = realDaily(symbol);
  // DSE's snapshot `sessionDate` is the last *completed* session, so using it
  // during live trading would stamp today's quote onto yesterday's real bar.
  // The Dhaka-clock trading date matches the daily history recorder.
  const sessionDate = liveSessionDate();
  let candles;

  if (real.length >= 1) {
    const firstReal = String(real[0].time);
    const lastReal = String(real[real.length - 1].time);

    const older = modelled
      .filter((c) => String(c.time) < firstReal)
      .map((c) => ({ ...c, modelled: true }));
    // Scale the stable modelled warm-up to meet the first real bar.
    if (older.length) {
      const modelClose = older[older.length - 1].close;
      const anchor = real[0].open > 0 ? real[0].open : real[0].close;
      const factor = modelClose > 0 ? anchor / modelClose : 1;
      if (Number.isFinite(factor) && factor > 0) {
        for (const c of older) {
          c.open = +(c.open * factor).toFixed(2);
          c.high = +(c.high * factor).toFixed(2);
          c.low = +(c.low * factor).toFixed(2);
          c.close = +(c.close * factor).toFixed(2);
        }
      }
    }
    candles = older.concat(real.map((c) => ({ ...c })));

    if (sessionDate > lastReal) {
      const gap = modelled.filter((c) => String(c.time) > lastReal && String(c.time) < sessionDate);
      if (gap.length) {
        for (const c of gap) c.modelled = true;
        const modelAtLastReal = modelled.filter((c) => String(c.time) <= lastReal).at(-1) ?? modelled[0];
        const endPrice = q && Number.isFinite(q.price) && q.price > 0 ? q.price : real[real.length - 1].close;
        const f0 = modelAtLastReal.close > 0 ? real[real.length - 1].close / modelAtLastReal.close : 1;
        const fEnd = gap[gap.length - 1].close > 0 ? endPrice / gap[gap.length - 1].close : 1;
        gap.forEach((c, i) => {
          // Bridge from the last real close to the live price without a cliff.
          const t = (i + 1) / gap.length;
          const f = Number.isFinite(f0) && f0 > 0 ? f0 + (fEnd - f0) * t : 1;
          candles.push({
            time: c.time,
            open: +(c.open * f).toFixed(2),
            high: +(c.high * f).toFixed(2),
            low: +(c.low * f).toFixed(2),
            close: +(c.close * f).toFixed(2),
            volume: c.volume,
          });
        });
      }
    }
  } else {
    candles = modelled.map((c) => ({ ...c }));
    // Without real daily history, scale the stable modelled tail to the
    // official previous close (constant within a session), never to LTP.
    const prevClose = q?.prevClose;
    if (prevClose > 0 && candles.length >= 2) {
      const prev = candles[candles.length - 2];
      const factor = prev.close > 0 ? prevClose / prev.close : 1;
      if (Number.isFinite(factor) && factor > 0) {
        for (const c of candles) {
          c.open = +(c.open * factor).toFixed(2);
          c.high = +(c.high * factor).toFixed(2);
          c.low = +(c.low * factor).toFixed(2);
          c.close = +(c.close * factor).toFixed(2);
        }
      }
    }
  }

  const last = candles[candles.length - 1];
  if (q && Number.isFinite(q.price) && q.price > 0 && q.volume > 0 && last) {
    if (sessionDate === String(last.time)) {
      last.open = +(q.open ?? last.open).toFixed(2);
      last.high = +Math.max(q.high ?? last.high, last.open, q.price).toFixed(2);
      last.low = +Math.max(0.01, Math.min(q.low ?? last.low, last.open, q.price)).toFixed(2);
      last.close = +q.price.toFixed(2);
      last.volume = Math.max(1, Math.round(q.volume ?? last.volume));
    } else if (sessionDate > String(last.time)) {
      candles.push({
        time: sessionDate,
        open: +(q.open ?? q.price).toFixed(2),
        high: +Math.max(q.high ?? q.price, q.open ?? q.price, q.price).toFixed(2),
        low: +Math.max(0.01, Math.min(q.low ?? q.price, q.open ?? q.price, q.price)).toFixed(2),
        close: +q.price.toFixed(2),
        volume: Math.max(1, Math.round(q.volume ?? 0)),
      });
    }
  }

  // Close-only recovered bars (flat OHLC, volume 0) are kept in the raw store
  // for circuit-guard bookkeeping, but must never pollute ATR, RSI, candlestick
  // patterns or the analogue forecast used by charts and screeners.
  candles = candles.filter((c) => !c.provisional);

  // Keep the OHLC invariant after any merge/rounding.
  for (const c of candles) {
    c.high = +Math.max(c.high, c.open, c.close).toFixed(2);
    c.low = +Math.max(0.01, Math.min(c.low, c.open, c.close)).toFixed(2);
  }

  if (dailyCache.size > 2000) dailyCache.delete(dailyCache.keys().next().value);
  dailyCache.set(key, candles);
  return candles;
}

/** Pure modelled intraday bars — never contains live-recorded data. */
function modelledIntradayBase(symbol, sessions = 40) {
  const key = `${symbol}|${liveSessionDate()}`;
  if (modelledIntradayCache.has(key)) return modelledIntradayCache.get(key);
  const daily = dailyCandles(symbol).slice(-sessions);
  const rng = mulberry32(hash(`intraday-${symbol}`));
  const out = [];
  const minutes = 300;
  let prevClose = daily[0].open;

  daily.forEach((day, index) => {
    const base = new Date(`${day.time}T09:30:00Z`).getTime() / 1000;
    const target = day.close;
    const step = (target - prevClose) / minutes;
    const bridge = [];
    let cumulative = 0;
    for (let m = 0; m < minutes; m++) {
      cumulative += noise(rng) * day.close * 0.0011;
      bridge.push(cumulative);
    }
    const lastBridge = bridge[bridge.length - 1];
    let price = prevClose;
    for (let m = 0; m < minutes; m++) {
      const open = price;
      price = Math.max(0.5, prevClose + step * (m + 1) + bridge[m] - (lastBridge * m) / minutes);
      const close = m === minutes - 1 ? target : price;
      const wiggle = day.close * (0.0004 + rng() * 0.0012);
      out.push({
        time: base + m * 60,
        open: +open.toFixed(2),
        high: +(Math.max(open, close, price) + wiggle).toFixed(2),
        low: +Math.max(0.4, Math.min(open, close, price) - wiggle).toFixed(2),
        close: +close.toFixed(2),
        volume: Math.round((day.volume / minutes) * (0.35 + rng() * 1.6)),
      });
    }
    prevClose = target;
  });
  if (modelledIntradayCache.size > 2000) modelledIntradayCache.delete(modelledIntradayCache.keys().next().value);
  modelledIntradayCache.set(key, out);
  return out;
}

/**
 * Merge live-recorded 5-minute bars on top of the modelled intraday series.
 * Modelled bars before the first recorded bar keep alignment (the morning of
 * the first recorded day is included) and warm-up history intact.
 */
function intradayBase(symbol, sessions = 40) {
  const key = `${anchorKey(symbol)}|intraday|real${realIntradayVersion()}`;
  if (intradayCache.has(key)) return intradayCache.get(key);

  const modelled = modelledIntradayBase(symbol, sessions);
  const real = realIntraday(symbol);
  let out = modelled;

  if (real.length >= 6) {
    const firstReal = real[0].time;
    const older = modelled.filter((c) => c.time < firstReal).map((c) => ({ ...c }));
    out = older.concat(real.map((c) => ({ ...c })));
  }

  if (intradayCache.size > 2000) intradayCache.delete(intradayCache.keys().next().value);
  intradayCache.set(key, out);
  return out;
}

const INTRADAY_FACTOR = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '2h': 120, '3h': 180, '4h': 240 };
// Daily timeframes group on the DSE calendar (Sunday–Thursday weeks, calendar
// months) instead of fixed-size chunks, so a "1W" bar never mixes two weeks.
const DAILY_GROUP = { '1D': 'day', '1d': 'day', '1W': 'week', '1w': 'week', '2w': 'biweek', '1M': 'month' };
const DAY_MS = 86400000;
const SUNDAY_EPOCH = Date.UTC(1970, 0, 4); // 1970-01-04 was a Sunday

function dailyBarTime(time) {
  const t = typeof time === 'number' ? time : Date.parse(`${String(time).slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(t) ? t : null;
}

function dailyGroupKey(time, kind) {
  const t = dailyBarTime(time);
  if (t == null) return String(time);
  if (kind === 'month') return new Date(t).toISOString().slice(0, 7);
  const day = Math.round((t - SUNDAY_EPOCH) / DAY_MS);
  if (kind === 'week') return `w${Math.floor(day / 7)}`;
  if (kind === 'biweek') return `b${Math.floor(day / 14)}`;
  return new Date(t).toISOString().slice(0, 10);
}

/** Per-symbol real-data flags, so the UI never claims "real" for a symbol without it. */
export function historyMeta(symbol, tf = '1D') {
  const intraday = !(tf in DAILY_GROUP);
  return {
    daily: realDaily(symbol).length >= 1,
    intraday: realIntraday(symbol).length >= 6,
    intradayTf: intraday,
  };
}

export function history(symbol, tf = '1D') {
  if (tf in DAILY_GROUP) {
    const daily = dailyCandles(symbol);
    const kind = DAILY_GROUP[tf];
    if (kind === 'day') return daily;
    const out = [];
    let key = null;
    let group = [];
    const flush = () => {
      if (!group.length) return;
      out.push({
        time: group[0].time,
        open: group[0].open,
        high: Math.max(...group.map((c) => c.high)),
        low: Math.min(...group.map((c) => c.low)),
        close: group[group.length - 1].close,
        volume: group.reduce((a, c) => a + c.volume, 0),
      });
      group = [];
    };
    for (const c of daily) {
      const k = dailyGroupKey(c.time, kind);
      if (key != null && k !== key) flush();
      key = k;
      group.push(c);
    }
    flush();
    return out;
  }
  const base = intradayBase(symbol);
  const factor = INTRADAY_FACTOR[tf] ?? 5;
  return aggregateIntraday(base, factor);
}

/** Session-relative intraday aggregation (each day starts at 09:30Z). */
function aggregateIntraday(base, factorMinutes) {
  if (factorMinutes <= 1) return base;
  const step = factorMinutes * 60;
  const day = 86400;
  const axis = 9 * 3600 + 30 * 60; // 09:30Z, the same axis modelled bars use
  const out = [];
  let cur = null;

  for (const c of base) {
    const dayStart = Math.floor((c.time - axis) / day) * day + axis;
    const bucket = dayStart + Math.floor((c.time - dayStart) / step) * step;
    if (!cur || cur.time !== bucket) {
      if (cur) out.push(cur);
      cur = { time: bucket, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume };
    } else {
      cur.high = Math.max(cur.high, c.high);
      cur.low = Math.min(cur.low, c.low);
      cur.close = c.close;
      cur.volume += c.volume;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/* ------------------------------------------------------------ best month */

const MONTH_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

function monthStats(series) {
  if (!series?.length) return null;
  const months = new Map();
  for (const c of series) {
    const key = c.time.slice(0, 7);
    let g = months.get(key);
    if (!g) {
      g = { key, first: c.close, last: c.close, from: c.time, to: c.time };
      months.set(key, g);
    } else {
      g.last = c.close;
      g.to = c.time;
    }
  }
  const list = [];
  for (const g of months.values()) {
    if (g.first > 0) {
      list.push({
        ...g,
        month: Number(g.key.slice(5, 7)) - 1,
        year: Number(g.key.slice(0, 4)),
        ret: (g.last / g.first - 1) * 100,
      });
    }
  }
  if (!list.length) return null;

  const byMonth = new Map();
  for (const m of list) {
    const cur = byMonth.get(m.month) || { sum: 0, n: 0, best: -Infinity };
    cur.sum += m.ret;
    cur.n++;
    cur.best = Math.max(cur.best, m.ret);
    byMonth.set(m.month, cur);
  }
  let calendar = null;
  for (const [month, v] of byMonth) {
    const avg = v.sum / v.n;
    if (!calendar || avg > calendar.avg) calendar = { month, avg, samples: v.n, best: v.best };
  }
  const instance = list.reduce((a, b) => (b.ret > a.ret ? b : a));

  return {
    bestMonth: calendar.month,
    bestMonthLabel: MONTH_BN[calendar.month],
    bestMonthAvg: +calendar.avg.toFixed(2),
    bestMonthSamples: calendar.samples,
    bestMonthBest: +calendar.best.toFixed(2),
    bestYear: instance.year,
    bestReturn: +instance.ret.toFixed(2),
    bestFrom: instance.from,
    bestTo: instance.to,
  };
}

/** Latest local low that was followed by at least a 15% rise in the next 30 sessions. */
function trendStartDate(series) {
  if (!series?.length) return '';
  if (series.length < 60) return series[0].time;
  const n = series.length;
  for (let i = n - 31; i >= 30; i--) {
    let base = Infinity;
    for (let j = i - 20; j <= i; j++) base = Math.min(base, series[j].close);
    let future = 0;
    for (let j = i + 1; j <= Math.min(n - 1, i + 30); j++) future = Math.max(future, series[j].close);
    if (base > 0 && future / base - 1 >= 0.15) return series[i].time;
  }
  return '';
}

export function bestMonthAllStocks() {
  const rows = [];
  for (const q of allQuotes()) {
    const candles = dailyCandles(q.symbol);
    const stats = monthStats(candles);
    if (!stats) continue;
    rows.push({
      symbol: q.symbol,
      name: q.name,
      sector: q.sector,
      price: q.price,
      changePct: q.changePct,
      trendStart: trendStartDate(candles),
      ...stats,
    });
  }
  return rows.sort((a, b) => b.bestReturn - a.bestReturn || b.bestMonthAvg - a.bestMonthAvg);
}

export function bestMonthAllSectors() {
  const groups = new Map();
  for (const q of allQuotes()) {
    const candles = dailyCandles(q.symbol);
    if (candles.length < 120) continue;
    if (!groups.has(q.sector)) groups.set(q.sector, []);
    groups.get(q.sector).push({ symbol: q.symbol, candles, stats: monthStats(candles) });
  }

  const rows = [];
  for (const [sector, members] of groups) {
    const n = Math.min(...members.map((m) => m.candles.length));
    if (n < 120) continue;
    const series = [];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (const m of members) sum += m.candles[i].close / m.candles[0].close;
      series.push({ time: members[0].candles[i].time, close: sum / members.length });
    }
    const stats = monthStats(series);
    if (!stats) continue;
    const leaders = members
      .filter((m) => m.stats)
      .sort((a, b) => b.stats.bestReturn - a.stats.bestReturn)
      .slice(0, 3)
      .map((m) => m.symbol);
    rows.push({
      sector,
      count: members.length,
      leaders,
      trendStart: trendStartDate(series),
      ...stats,
    });
  }
  return rows.sort((a, b) => b.bestReturn - a.bestReturn || b.bestMonthAvg - a.bestMonthAvg);
}

/* ------------------------------------------------------------------- news */

const NEWS_TEMPLATES = [
  { headline: '{sym}: বড় অর্ডার পেল, আয়ের সম্ভাবনা বৃদ্ধি', source: 'Market Desk', sentiment: 0.82, tag: 'Earnings' },
  { headline: '{sym} এর ত্রৈমাসিক মুনাফা বৃদ্ধি, লভ্যাংশ ঘোষণা', source: 'Market Desk', sentiment: 0.9, tag: 'Dividend' },
  { headline: '{sym} শেয়ারে বিনিয়োগকারীদের আগ্রহ, ট্রেডিং volume বাড়ল', source: 'Market Desk', sentiment: 0.63, tag: 'Volume' },
  { headline: '{sym}: বোর্ড সভায় নতুন প্রকল্প অনুমোদন', source: 'Market Desk', sentiment: 0.55, tag: 'Corporate' },
  { headline: '{sym} এর বিক্রয় কমল, মার্জিন চাপ বাড়ল', source: 'Market Desk', sentiment: -0.7, tag: 'Earnings' },
  { headline: '{sym} শেয়ারে বিক্রয় চাপ, বড় বিনিয়োগকারীর শেয়ার হ্রাস', source: 'Market Desk', sentiment: -0.58, tag: 'Flow' },
  { headline: '{sym}: নতুন উৎপাদন ইউনিট চালু, দীর্ঘমেয়াদী দৃষ্টিভঙ্গি ইতিবাচক', source: 'Market Desk', sentiment: 0.71, tag: 'Expansion' },
  { headline: '{sym} এর লভ্যাংশ প্রস্তাব বিনিয়োগকারীদের সন্তুষ্ট করল', source: 'Market Desk', sentiment: 0.76, tag: 'Dividend' },
];

let realNews = [];
let newsCounter = 0;

export function setRealNews(items) {
  if (Array.isArray(items) && items.length) realNews = items;
}

export function news(limit = 30) {
  if (realNews.length) return realNews.slice(0, limit);
  const rng = mulberry32(hash(`news-${Math.floor(Date.now() / 600000)}`));
  const items = [];
  const now = Date.now();
  const symbols = allSymbols().map((s) => s.symbol);
  for (let i = 0; i < limit; i++) {
    const t = NEWS_TEMPLATES[(i * 3 + newsCounter) % NEWS_TEMPLATES.length];
    const sym = symbols[Math.floor(rng() * symbols.length)] ?? 'GP';
    items.push({
      id: `news-${i}-${Math.floor(now / 600000)}`,
      demo: true,
      headline: t.headline.replace('{sym}', sym),
      source: t.source,
      sentiment: +(t.sentiment + (rng() - 0.5) * 0.14).toFixed(2),
      tag: t.tag,
      symbol: sym,
      publishedAt: now - i * (18 + Math.floor(rng() * 40)) * 60000,
    });
  }
  return items.sort((a, b) => b.publishedAt - a.publishedAt);
}

export function rotateNews() {
  newsCounter++;
}

export function dividends(symbol) {
  const items = disclosures(symbol).filter((d) => d.type === 'Dividend' || /dividend/i.test(d.summary));
  if (items.length) {
    return items.slice(0, 8).map((d) => {
      const match = `${d.summary} ${d.body}`.match(/(\d+(?:\.\d+)?)\s*%/);
      return {
        year: d.date.match(/\d{4}/)?.[0] ?? '—',
        type: d.type,
        rate: match ? Number(match[1]) : null,
        summary: d.summary,
        body: d.body,
        date: d.date,
        exDate: '—',
        recordDate: '—',
        paymentDate: '—',
        status: 'Disclosed',
        demo: false,
      };
    });
  }
  // Offline fallback — clearly marked so it is never mistaken for live data.
  const meta = META[symbol];
  if (!meta) return [];
  return [
    { year: '—', type: 'Cash', rate: meta.div || null, summary: 'অফলাইন ডেমো ডাটা', body: 'লাইভ ফিডে লভ্যাংশের তথ্য পাওয়া যায়নি।', date: '—', exDate: '—', recordDate: '—', paymentDate: '—', status: 'Demo', demo: true },
  ];
}

export { SECTOR_COLORS };
