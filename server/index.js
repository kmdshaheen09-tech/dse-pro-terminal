import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { strengthScore, trendState } from '../shared/indicators.js';
import { forecast, tradeSetup, detectPatterns, nextDayOutlook, signalAccuracy } from '../shared/analysis.js';
import { fetchDseSnapshot, fetchGlobalIndices, fetchIndexChart, fetchCompanyName, fetchCompanyDisclosures, fetchRealNews } from './dse.js';
import {
  SYMBOLS,
  META,
  allSymbols,
  initLive,
  allQuotes,
  liveQuote,
  dailyCandles,
  history,
  indices,
  sectors,
  marketBreadth,
  news,
  rotateNews,
  dividends,
  tick,
  applySnapshot,
  applyCompanyNames,
  applyGlobalIndices,
  setDisclosures,
  setRealNews,
  disclosures,
  bestMonthAllStocks,
  bestMonthAllSectors,
  isLiveMode,
  sourceInfo,
  invalidateHistoryCaches,
  historyMeta,
} from './data.js';
import { autoBackfillRealDaily, backfillOfficialDaily, defaultBackfillFrom } from './backfill.js';
import { momentumScreens } from './momentum.js';
import { aiAnswer, buildGroundedPacket } from './ai.js';
import {
  recordTick,
  recordDailySnapshot,
  flushRealHistory,
  importDailyCsv,
  importDailyFolder,
  importDailyRecords,
  realHistoryStatus,
  clearRealDaily,
  clearRealIntraday,
  dropDailyDates,
  recoverMissingSession,
} from './realHistory.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_FILE = path.join(__dirname, 'store.json');
const GLOBAL_CACHE_FILE = path.join(__dirname, 'global-cache.json');
const SNAPSHOT_CACHE_FILE = path.join(__dirname, 'snapshot-cache.json');

/** Dedicated port locally (host reserves generic PORT); cloud uses PORT when CLOUD=1. */
const PORT = Number(process.env.API_PORT || (process.env.CLOUD === '1' ? process.env.PORT : 0) || 3001);

const app = express();
app.use(cors());
// Daily CSV imports (3–6 months × 300+ symbols) can be large.
app.use(express.json({ limit: '60mb' }));

/* ------------------------------------------------------------- persistence */

function loadStore() {
  try {
    return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  } catch {
    return { alerts: [], holdings: [] };
  }
}
let store = loadStore();
function saveStore() {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
  } catch (e) {
    console.error('store write failed:', e.message);
  }
}
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ------------------------------------------------------------------- SSE */

const clients = new Set();
function broadcast(event, payload) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(data);
    } catch {
      clients.delete(res);
    }
  }
}

function pushTick() {
  broadcast('tick', {
    time: Date.now(),
    quotes: allQuotes(),
    indices: indices(),
    breadth: marketBreadth(),
    sectors: sectors(),
  });
}

app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write(`event: hello\ndata: ${JSON.stringify({ ok: true, time: Date.now(), source: sourceInfo().priceSource })}\n\n`);
  clients.add(res);
  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      /* ignored */
    }
  }, 20000);
  req.on('close', () => {
    clearInterval(ping);
    clients.delete(res);
  });
});

/* ------------------------------------------------------------------ routes */

app.get('/api/health', (_req, res) => res.json({ ok: true, time: Date.now(), clients: clients.size, ...sourceInfo() }));
app.get('/api/source', (_req, res) => res.json(sourceInfo()));

app.get('/api/quotes', (_req, res) => res.json(allQuotes()));

app.get('/api/quote/:symbol', (req, res) => {
  const q = liveQuote(req.params.symbol.toUpperCase());
  if (!q) return res.status(404).json({ error: 'Symbol not found' });
  res.json(q);
});

app.get('/api/symbols', (_req, res) => res.json(allSymbols()));

app.get('/api/history', (req, res) => {
  const symbol = String(req.query.symbol ?? 'GP').toUpperCase();
  const tf = String(req.query.tf ?? '1D');
  if (!META[symbol]) return res.status(404).json({ error: 'Symbol not found' });
  res.json({ symbol, tf, bars: history(symbol, tf), real: historyMeta(symbol, tf) });
});

/** Real-history status: imported daily CSV + live-recorded intraday counts. */
app.get('/api/history/status', (_req, res) => {
  res.json({ ok: true, ...realHistoryStatus(), source: sourceInfo() });
});

/**
 * Import real daily history.
 *   { folder: "/path/to/csv-folder" }  — recursive CSV import (server-local)
 *   { csv: "symbol,date,open,high,low,close,volume\n..." , date?, filename? }
 *   { records: [{symbol,date,open,high,low,close,volume}] }
 * Optional: clear: true to replace the existing daily store first.
 */
app.post('/api/history/import', (req, res) => {
  const body = req.body ?? {};
  try {
    let result;
    if (typeof body.folder === 'string' && body.folder.trim()) {
      result = importDailyFolder(body.folder, { clear: !!body.clear });
    } else if (typeof body.csv === 'string' && body.csv.trim()) {
      result = importDailyCsv(body.csv, { date: body.date, filename: body.filename, clear: !!body.clear });
    } else if (Array.isArray(body.records)) {
      result = importDailyRecords(body.records, { clear: !!body.clear });
    } else {
      return res.status(400).json({ ok: false, error: 'Provide {folder}, {csv} or {records}.' });
    }
    invalidateHistoryCaches();
    res.json({ ok: true, ...result, source: sourceInfo(), status: realHistoryStatus() });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

/**
 * Backfill real daily OHLCV from the official DSE day-end archive.
 *   {}                       — full 2-year backfill for all live symbols
 *   { incremental: true }    — boot-style full or recent top-up
 *   { symbols: ["GP"], from: "2025-01-01", to: "2026-12-31" }
 * Optional DSE_BACKFILL_TOKEN guards this endpoint if configured.
 */
app.post('/api/history/backfill', async (req, res) => {
  const guard = (process.env.DSE_BACKFILL_TOKEN || '').trim();
  if (guard && String(req.body?.token ?? req.headers['x-backfill-token'] ?? '') !== guard) {
    return res.status(401).json({ ok: false, error: 'Backfill token required.' });
  }
  try {
    const liveSymbols = allQuotes().map((q) => q.symbol);
    const body = req.body ?? {};
    const symbols = Array.isArray(body.symbols) && body.symbols.length ? body.symbols : liveSymbols;
    const result = body.incremental
      ? await autoBackfillRealDaily(symbols)
      : await backfillOfficialDaily({
          symbols,
          from: body.from || defaultBackfillFrom(),
          to: body.to || new Date().toISOString().slice(0, 10),
        });
    invalidateHistoryCaches();
    res.json({ ok: true, ...result, source: sourceInfo() });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

/** Delete whole dates from the daily store (bad/duplicated session cleanup). */
app.post('/api/history/drop-dates', (req, res) => {
  const dates = req.body?.dates ?? req.query.dates;
  const list = Array.isArray(dates) ? dates : String(dates ?? '').split(',');
  try {
    const result = dropDailyDates(list);
    invalidateHistoryCaches();
    res.json({ ok: true, ...result, source: sourceInfo() });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

/** Drop stored real data (used before a full re-import). */
app.delete('/api/history/import', (req, res) => {
  const scope = String(req.query.scope ?? 'daily');
  if (scope === 'all' || scope === 'intraday') clearRealIntraday();
  if (scope === 'all' || scope === 'daily') clearRealDaily();
  invalidateHistoryCaches();
  res.json({ ok: true, scope, source: sourceInfo(), status: realHistoryStatus() });
});

/* --------------------------------------------------- grounded live AI chat */
app.get('/api/ai/context', (req, res) => {
  const pkt = buildGroundedPacket(String(req.query.symbol ?? '').toUpperCase());
  if (!pkt) return res.status(404).json({ ok: false, error: 'Symbol not found' });
  res.json({ ok: true, packet: pkt });
});

app.post('/api/ai/chat', async (req, res) => {
  const symbol = String(req.body?.symbol ?? '').toUpperCase();
  const question = String(req.body?.question ?? '').trim();
  if (!question) return res.status(400).json({ ok: false, error: 'Question is required.' });
  try {
    const result = await aiAnswer(symbol, question);
    if (!result.ok) return res.status(404).json(result);
    res.json(result);
  } catch (e) {
    res.status(500).json({ ok: false, error: 'AI response failed.' });
  }
});

app.get('/api/indices', (_req, res) => res.json(indices()));

app.get('/api/index/chart', async (req, res) => {
  const code = String(req.query.code ?? 'DSEX').toUpperCase();
  const range = String(req.query.range ?? '1D');
  const data = await fetchIndexChart(code, range);
  if (!data) return res.status(502).json({ error: 'Index chart unavailable from upstream' });
  res.json(data);
});

app.get('/api/sectors', (_req, res) => res.json(sectors()));

app.get('/api/momentum', (req, res) => {
  const limit = Math.min(60, Number(req.query.limit) || 20);
  const window = Number(req.query.window) || 5;
  res.json(momentumScreens(limit, window));
});

app.get('/api/tomorrow-candidates', (req, res) => {
  const limit = Math.max(1, Math.min(40, Number(req.query.limit) || 20));
  const info = sourceInfo();
  const quotes = allQuotes().filter((q) => {
    const p = Number(q.price), pc = Number(q.prevClose), hi = Number(q.high), lo = Number(q.low), v = Number(q.volume);
    return Number.isFinite(p) && p >= 5 && Number.isFinite(pc) && pc > 0 &&
      Number.isFinite(hi) && Number.isFinite(lo) && hi > lo &&
      Number.isFinite(v) && v >= 100000 &&
      p > pc && p >= hi * 0.98 &&
      !!q.sector && (!q.board || String(q.board).toUpperCase().includes('PUBLIC'));
  });
  const rows = quotes.map((q) => {
    const p = Number(q.price), pc = Number(q.prevClose), o = Number(q.open), hi = Number(q.high), lo = Number(q.low);
    const upper = Math.round(pc * 1.1 * 100) / 100;
    return {
      symbol: q.symbol, name: q.name, sector: q.sector, price: p, prevClose: pc,
      changePct: Math.round(((p - pc) / pc) * 10000) / 100,
      gapPct: Number.isFinite(o) ? Math.round(((o - pc) / pc) * 10000) / 100 : null,
      closeLoc: Math.round(((p - lo) / (hi - lo)) * 1000) / 1000,
      upperCircuitApprox: upper,
      headroomPct: Math.round(Math.max(0, (upper - p) / pc) * 10000) / 100,
      volume: Number(q.volume), trades: Number(q.trades) || 0,
      board: q.board || '', category: q.category || '',
    };
  });
  rows.sort((a, b) => b.changePct - a.changePct || b.closeLoc - a.closeLoc || b.volume - a.volume);
  res.json({
    generatedAt: Date.now(), session: info.session, priceSource: info.priceSource,
    live: !!info.live, demo: !info.live, stale: !!info.stale,
    historyVerified: false, modelledFields: [],
    caveats: [
      'DSE public API provides no historical OHLC; no real streak/trend is verified.',
      '10% upper circuit is an approximation; DSE rules may differ by board/category.',
      'Single-session liquidity only; no order book or fundamentals verification.',
      'Ranking is educational monitoring, not investment advice.',
      ...(info.live ? [] : ['DEMO DATA — prices are simulated, not real DSE quotes.']),
    ],
    rows: rows.slice(0, limit).map((r, i) => ({ ...r, rank: i + 1 })),
  });
});

app.get('/api/best-month', (_req, res) => {
  res.json({
    stocks: bestMonthAllStocks(),
    sectors: bestMonthAllSectors(),
    generatedAt: Date.now(),
  });
});
app.get('/api/breadth', (_req, res) => res.json(marketBreadth()));

app.get('/api/news', (req, res) => {
  const limit = Math.min(60, Number(req.query.limit) || 30);
  const symbol = req.query.symbol ? String(req.query.symbol).toUpperCase() : null;
  let items = news(Math.max(limit, 60));
  if (symbol) {
    const direct = items.filter((n) => n.symbol === symbol || n.headline.includes(symbol));
    const discl = disclosures(symbol).map((d) => ({
      id: `d-${symbol}-${d.id}`,
      headline: `${symbol} — ${d.summary}`,
      source: 'DSE Corporate Disclosure',
      sentiment: 0,
      sentimentUnverified: true,
      tag: d.type,
      symbol,
      publishedAt: Date.parse(d.date) || Date.now(),
    }));
    items = [...discl, ...direct];
  }
  res.json(items.slice(0, limit));
});

app.get('/api/company/:symbol', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const meta = META[symbol];
  if (!meta) return res.status(404).json({ error: 'Symbol not found' });

  // Snapshot gives codes only — resolve the readable name once, on demand.
  if (meta.name === symbol) {
    const resolved = await fetchCompanyName(symbol);
    if (resolved && resolved !== symbol) {
      applyCompanyNames({ [symbol]: resolved });
      meta.name = resolved;
    }
  }
  if (!disclosures(symbol).length) {
    const items = await fetchCompanyDisclosures(symbol);
    if (items) setDisclosures(symbol, items);
  }
  const daily = dailyCandles(symbol);
  // 52-week high/low and average volume must come from REAL daily bars only;
  // modelled warm-up prices are scaled synthetically and would invent a fake
  // 52-week extreme (e.g. GP showed 362.88 while real bars never exceeded 244.9).
  const real = daily.filter((c) => !c.modelled && !c.provisional);
  const realSource = real.length >= 20;
  const year = (realSource ? real : daily).slice(-250);
  const highs = year.map((c) => c.high);
  const lows = year.map((c) => c.low);
  const avgVolume = Math.round(year.reduce((a, c) => a + c.volume, 0) / year.length);
  const quote = liveQuote(symbol);
  res.json({
    symbol,
    name: meta.name,
    sector: meta.sector,
    cap: meta.cap,
    div: meta.div ?? 0,
    quote,
    dividends: dividends(symbol),
    disclosures: disclosures(symbol).slice(0, 8),
    stats: {
      high52: +Math.max(...highs).toFixed(2),
      low52: +Math.min(...lows).toFixed(2),
      avgVolume,
      yieldPct: meta.div && quote ? +((meta.div / 100 / quote.price) * 100).toFixed(2) : 0,
      realBars: real.length,
      realSource,
    },
    historyNote: realSource
      ? 'আসল DSE দৈনিক OHLC (প্রভিশনাল বাদে) ব্যবহৃত; পুরনো ওয়ার্ম-আপ সিমুলেটেড।'
      : 'OHLC patterns are modelled; latest price, prev close, open/high/low and volume come from the live DSE feed.',
  });
});

app.get('/api/screener', (req, res) => {
  const type = String(req.query.type ?? 'strong');
  const limit = Math.min(60, Number(req.query.limit) || 24);
  const sector = req.query.sector ? String(req.query.sector).toLowerCase() : null;
  const quotes = sector ? allQuotes().filter((q) => String(q.sector).toLowerCase() === sector) : allQuotes();
  // Screen the most active names first — avoids generating history for illiquid instruments.
  const candidates = [...quotes]
    .filter((q) => type !== 'fast' || q.changePct > 0)
    .sort((a, b) => Math.abs(b.changePct) * b.volume - Math.abs(a.changePct) * a.volume)
    .slice(0, 140);

  const rows = candidates.map((quote) => {
    const daily = dailyCandles(quote.symbol);
    const analysis = strengthScore(daily.slice(-260));
    const closes = daily.slice(-260).map((c) => c.close);
    let streak = 0;
    for (let i = closes.length - 1; i > 0; i--) {
      if (closes[i] > closes[i - 1]) streak++;
      else break;
    }
    const fastScore = Math.round(
      Math.min(
        100,
        Math.min(20, Math.max(0, quote.changePct) * 4) +
        analysis.parts.volume * 1.9 +
          Math.max(0, Math.min(30, analysis.ret5 * 400)) +
          (streak >= 2 ? 14 : 0) +
          (analysis.trend === 'UPTREND' ? 18 : 0) +
          analysis.parts.momentum * 0.6,
      ),
    );
    return {
      symbol: quote.symbol,
      name: quote.name,
      sector: quote.sector,
      price: quote.price,
      changePct: quote.changePct,
      volume: quote.volume,
      score: type === 'fast' ? fastScore : analysis.score,
      strengthScore: analysis.score,
      fastScore,
      rsi: +(analysis.rsi ?? 50).toFixed(1),
      ret5: +(analysis.ret5 * 100).toFixed(2),
      ret20: +(analysis.ret20 * 100).toFixed(2),
      volSpike: +(analysis.volSpike ?? 1).toFixed(2),
      trend: analysis.trend,
      streak,
      atr: +(analysis.atr ?? 0).toFixed(2),
    };
  });
  rows.sort((a, b) => b.score - a.score);
  res.json(rows.slice(0, limit).map((r, i) => ({ ...r, rank: i + 1 })));
});

app.get('/api/analysis/:symbol', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const tf = String(req.query.tf ?? '1D');
  if (!META[symbol]) return res.status(404).json({ error: 'Symbol not found' });
  const bars = history(symbol, tf);
  const daily = dailyCandles(symbol);
  const fc = forecast(daily);
  const accuracy = signalAccuracy(daily);
  const setup = tradeSetup(daily, liveQuote(symbol)?.prevClose ?? null);
  // Keep support/resistance identical across the forecast, outlook and trade-setup cards.
  if (setup) {
    fc.support = setup.support;
    fc.resistance = setup.resistance;
  }
  res.json({
    symbol,
    tf,
    signalTf: '1D',
    price: liveQuote(symbol)?.price ?? daily.at(-1)?.close,
    forecast: fc,
    nextDay: nextDayOutlook(daily, fc, accuracy, liveQuote(symbol)?.prevClose ?? null),
    accuracy,
    setup,
    patterns: detectPatterns(daily).slice(0, 8),
  });
});

/* ------------------------------------------------- batch data for 6th sheet */
// One cached call for the indicator-weight sheet: bars for every symbol plus
// the shared 1D forecast / trade setup / accuracy. The browser computes the
// selected indicator(s) locally from these bars, so no indicator logic is
// duplicated on the server.
const rankBatchCache = new Map();
let rankBatchInFlight = null;

// Async + yielding: the 300+ symbol forecast/setup pass takes ~20s of CPU.
// Doing it in one synchronous loop blocks Express, so health checks and page
// loads hang and the watchdogs restart the proxy/API. Yielding every chunk
// keeps the server responsive the whole time.
async function buildRankBatch(tf) {
  const symbols = {};
  let done = 0;
  for (const meta of allSymbols()) {
    const sym = meta.symbol;
    const daily = dailyCandles(sym);
    const q = liveQuote(sym);
    const weekly = history(sym, '1W');
    const htf = trendState(weekly.map((c) => c.close));
    // Compact OHLCV arrays keep the payload small enough for mobile/tunnel use.
    // Most indicators need at most 252 bars; 300 leaves a safety margin.
    const bars = history(sym, tf)
      .slice(-300)
      .map((c) => [c.open, c.high, c.low, c.close, c.volume].map((v) => +Number(v).toFixed(2)));
    const fc = forecast(daily);
    const setup = tradeSetup(daily, q?.prevClose ?? null);
    if (setup) {
      fc.support = setup.support;
      fc.resistance = setup.resistance;
    }
    symbols[sym] = {
      symbol: sym,
      name: meta.name,
      sector: meta.sector,
      price: q?.price ?? daily.at(-1)?.close ?? 0,
      prevClose: q?.prevClose ?? null,
      volume: q?.volume ?? 0,
      changePct: q?.changePct ?? 0,
      board: q?.board ?? null,
      bars,
      forecast: fc,
      setup,
      accuracy: signalAccuracy(daily),
      htf: { trend: htf.trend, strength: Math.round(htf.strength) },
    };
    done += 1;
    // Yield often enough to keep health checks under ~1s, but not so often
    // that the yield overhead doubles the build time.
    if (done % 30 === 0) await new Promise((resolve) => setImmediate(resolve));
  }

  const payload = { tf, signalTf: '1D', generatedAt: Date.now(), symbols };
  rankBatchCache.set(tf, { at: Date.now(), payload });
  return payload;
}

function getRankBatch(tf, force) {
  const cached = rankBatchCache.get(tf);
  // Daily bars change once a day; a 15-minute cache keeps the 6th sheet fast
  // without rebuilding the 20s dataset every few minutes on a phone.
  if (!force && cached && Date.now() - cached.at < 15 * 60 * 1000) {
    return Promise.resolve(cached.payload);
  }
  if (rankBatchInFlight && rankBatchInFlight.tf === tf) return rankBatchInFlight.promise;
  const promise = buildRankBatch(tf).finally(() => {
    if (rankBatchInFlight && rankBatchInFlight.promise === promise) rankBatchInFlight = null;
  });
  rankBatchInFlight = { tf, promise };
  return promise;
}

app.get('/api/rank-batch', async (req, res) => {
  const tf = String(req.query.tf ?? '1D');
  const force = String(req.query.force ?? '') === '1';
  try {
    res.json(await getRankBatch(tf, force));
  } catch (err) {
    console.error('rank-batch failed:', err);
    res.status(500).json({ error: 'rank batch failed' });
  }
});

/* ------------------------------------------------------------------ alerts */

app.get('/api/alerts', (_req, res) => res.json(store.alerts));

app.post('/api/alerts', (req, res) => {
  const { symbol, type, value, note, enabled = true } = req.body ?? {};
  if (!META[String(symbol ?? '').toUpperCase()]) return res.status(400).json({ error: 'Valid symbol required' });
  if (!['priceAbove', 'priceBelow', 'changeAbove', 'changeBelow', 'stopLoss'].includes(type))
    return res.status(400).json({ error: 'Invalid alert type' });
  const alert = {
    id: uid(),
    symbol: symbol.toUpperCase(),
    type,
    value: Number(value),
    note: String(note ?? ''),
    enabled: !!enabled,
    triggered: false,
    createdAt: Date.now(),
  };
  if (!Number.isFinite(alert.value)) return res.status(400).json({ error: 'Invalid value' });
  store.alerts.unshift(alert);
  saveStore();
  res.status(201).json(alert);
});

app.patch('/api/alerts/:id', (req, res) => {
  const alert = store.alerts.find((a) => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Not found' });
  Object.assign(alert, req.body ?? {}, { id: alert.id });
  saveStore();
  res.json(alert);
});

app.delete('/api/alerts/:id', (req, res) => {
  store.alerts = store.alerts.filter((a) => a.id !== req.params.id);
  saveStore();
  res.status(204).end();
});

/* --------------------------------------------------------------- portfolio */

app.get('/api/portfolio', (_req, res) => {
  const holdings = store.holdings.map((h) => {
    const q = liveQuote(h.symbol);
    const price = q?.price ?? h.avgCost;
    const value = price * h.quantity;
    const invested = h.avgCost * h.quantity;
    return {
      ...h,
      name: META[h.symbol]?.name ?? h.symbol,
      price,
      changePct: q?.changePct ?? 0,
      value: +value.toFixed(2),
      invested: +invested.toFixed(2),
      pnl: +(value - invested).toFixed(2),
      pnlPct: invested ? +(((value - invested) / invested) * 100).toFixed(2) : 0,
      stopLossHit: h.stopLoss ? price <= h.stopLoss : false,
    };
  });
  const invested = holdings.reduce((a, h) => a + h.invested, 0);
  const value = holdings.reduce((a, h) => a + h.value, 0);
  res.json({
    holdings,
    totals: {
      invested: +invested.toFixed(2),
      value: +value.toFixed(2),
      pnl: +(value - invested).toFixed(2),
      pnlPct: invested ? +(((value - invested) / invested) * 100).toFixed(2) : 0,
      dayPnl: +holdings.reduce((a, h) => a + (h.price - (h.prevClose ?? h.price / (1 + (h.changePct ?? 0) / 100))) * h.quantity, 0).toFixed(2),
      stopLossHits: holdings.filter((h) => h.stopLossHit).length,
    },
  });
});

app.post('/api/portfolio', (req, res) => {
  const { symbol, quantity, avgCost, stopLoss } = req.body ?? {};
  if (!META[String(symbol ?? '').toUpperCase()]) return res.status(400).json({ error: 'Valid symbol required' });
  const holding = {
    id: uid(),
    symbol: symbol.toUpperCase(),
    quantity: Math.max(1, Math.floor(Number(quantity))),
    avgCost: Math.max(0.01, Number(avgCost)),
    stopLoss: stopLoss ? Math.max(0, Number(stopLoss)) : null,
    addedAt: Date.now(),
  };
  store.holdings.unshift(holding);
  saveStore();
  res.status(201).json(holding);
});

app.patch('/api/portfolio/:id', (req, res) => {
  const h = store.holdings.find((x) => x.id === req.params.id);
  if (!h) return res.status(404).json({ error: 'Not found' });
  Object.assign(h, req.body ?? {}, { id: h.id });
  saveStore();
  res.json(h);
});

app.delete('/api/portfolio/:id', (req, res) => {
  store.holdings = store.holdings.filter((h) => h.id !== req.params.id);
  saveStore();
  res.status(204).end();
});

/* ------------------------------------------------------------------- boot */

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeJsonAtomic(file, value) {
  const tmp = `${file}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(value));
    fs.renameSync(tmp, file);
  } catch (e) {
    console.warn(`cache write failed for ${path.basename(file)}:`, e.message);
  }
}

initLive();
// Last good real snapshot lets the UI open instantly even if upstream is slow.
const cachedSnapshot = readJsonFile(SNAPSHOT_CACHE_FILE);
if (cachedSnapshot?.quotes?.length) {
  const n = applySnapshot(cachedSnapshot);
  console.log(`[dse-live] restored ${n} cached real quotes`);
}
const cachedGlobal = readJsonFile(GLOBAL_CACHE_FILE);
if (Array.isArray(cachedGlobal) && cachedGlobal.length) applyGlobalIndices(cachedGlobal);

async function refreshUpstream() {
  const snapshot = await fetchDseSnapshot();
  if (snapshot) {
    const count = applySnapshot(snapshot);
    writeJsonAtomic(SNAPSHOT_CACHE_FILE, snapshot);
    // Build real 5-minute intraday candles while the session is open.
    let recorded = 0;
    let dailyCaptured = 0;
    try {
      recorded = recordTick(allQuotes(), snapshot.session);
      // Recover a session the app was offline for from the official previous
      // close every snapshot carries — must run before today's bar is written.
      const recovered = recoverMissingSession(allQuotes());
      if (recovered.written) {
        console.log(`[real-history] recovered ${recovered.date} close for ${recovered.written} symbols`);
      }
      // The snapshot also carries the session's official open/high/low/close,
      // so the daily history keeps itself without any CSV import.
      dailyCaptured = recordDailySnapshot(allQuotes(), snapshot.session);
    } catch (e) {
      console.warn('history recorder failed:', e.message);
    }
    console.log(
      `[dse-live] applied ${count} real quotes · session: ${snapshot.session?.phase ?? 'unknown'}${recorded ? ` · recorded ${recorded} candles` : ''}${dailyCaptured ? ` · saved ${dailyCaptured} daily bars` : ''}`,
    );
    pushTick();
    return true;
  }
  if (!isLiveMode()) console.warn('[dse-live] upstream unavailable — using demo prices');
  return false;
}

async function refreshGlobal() {
  const list = await fetchGlobalIndices();
  if (list?.length) {
    applyGlobalIndices(list);
    writeJsonAtomic(GLOBAL_CACHE_FILE, indices().filter((i) => i.region !== 'Bangladesh'));
    pushTick();
  }
}

async function refreshNews() {
  const symbols = allQuotes().slice(0, 6).map((q) => q.symbol);
  const items = await fetchRealNews(symbols);
  if (items.length) {
    setRealNews(items);
    broadcast('news', { items: items.slice(0, 12) });
  }
}

setInterval(() => {
  tick();
  pushTick();

  for (const a of store.alerts) {
    if (!a.enabled || a.triggered) continue;
    const q = liveQuote(a.symbol);
    if (!q) continue;
    const hit =
      (a.type === 'priceAbove' && q.price >= a.value) ||
      (a.type === 'priceBelow' && q.price <= a.value) ||
      (a.type === 'changeAbove' && q.changePct >= a.value) ||
      (a.type === 'changeBelow' && q.changePct <= a.value) ||
      (a.type === 'stopLoss' && q.price <= a.value);
    if (hit) {
      a.triggered = true;
      a.triggeredAt = Date.now();
      saveStore();
      broadcast('alert', {
        ...a,
        message: `${a.symbol} ${a.type === 'stopLoss' ? 'STOP LOSS' : 'alert'} triggered at ৳${q.price} (${q.changePct >= 0 ? '+' : ''}${q.changePct}%)`,
      });
    }
  }

  for (const h of store.holdings) {
    if (!h.stopLoss) continue;
    const q = liveQuote(h.symbol);
    if (q && q.price <= h.stopLoss && !h.slNotified) {
      h.slNotified = true;
      saveStore();
      broadcast('alert', {
        id: `sl-${h.id}`,
        symbol: h.symbol,
        type: 'stopLoss',
        value: h.stopLoss,
        message: `STOP LOSS HIT — ${h.symbol} ৳${q.price} ≤ ৳${h.stopLoss}`,
      });
    } else if (q && q.price > h.stopLoss && h.slNotified) {
      h.slNotified = false;
      saveStore();
    }
  }
}, 2000);

// Real DSE prices every 10s; global indices every 5 min (Yahoo rate limits); disclosures every 15 min.
setInterval(() => void refreshUpstream(), 10000);
setInterval(() => void refreshGlobal(), 300000);
// The recorder persists at most once every 5 minutes (and on shutdown) so a
// 300+ symbol store never turns into a disk-write storm.
setInterval(() => flushRealHistory(), 60000);

/**
 * Optional watched CSV folder. Set DSE_CSV_DIR=/path/to/csv and every new or
 * changed day-end file is imported automatically (the app reads the folder
 * itself — no external scraper runs behind the user's back).
 */
const CSV_WATCH_DIR = (process.env.DSE_CSV_DIR || process.env.DSE_HISTORY_DIR || '').trim();
function scanCsvFolder(initial = false) {
  if (!CSV_WATCH_DIR) return;
  try {
    const r = importDailyFolder(CSV_WATCH_DIR, { onlyChanged: !initial });
    if (r.imported) {
      invalidateHistoryCaches();
      console.log(
        `[history] ${initial ? 'imported' : 'auto-imported'} ${r.imported} rows from ${r.files} file(s) · ${r.storeSymbols} symbols · ${r.from ?? '?'} → ${r.to ?? '?'}`,
      );
    }
  } catch (e) {
    // A missing folder should not stop the API; the user can add it later.
    if (initial) console.warn(`[history] CSV folder ${CSV_WATCH_DIR}: ${e.message}`);
  }
}
if (CSV_WATCH_DIR) {
  scanCsvFolder(true);
  setInterval(() => scanCsvFolder(false), 10 * 60 * 1000);
}
setInterval(() => {
  rotateNews();
  void refreshNews();
}, 900000);

const dist = path.resolve(__dirname, '../dist');
if (fs.existsSync(dist)) {
  // Public tunnels are slow on large JS bundles. Serve precompressed static assets.
  const compressed = new Map();
  app.use((req, res, next) => {
    if (req.method !== 'GET' || !req.path.startsWith('/assets/')) return next();
    const accept = String(req.headers['accept-encoding'] ?? '');
    const encoding = accept.includes('br') ? 'br' : accept.includes('gzip') ? 'gzip' : null;
    if (!encoding) return next();
    const file = path.join(dist, req.path);
    if (!file.startsWith(`${dist}${path.sep}`) || !fs.existsSync(file)) return next();

    const stat = fs.statSync(file);
    const key = `${file}|${encoding}|${stat.mtimeMs}|${stat.size}`;
    let body = compressed.get(key);
    if (!body) {
      const raw = fs.readFileSync(file);
      body = encoding === 'br'
        ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
        : zlib.gzipSync(raw, { level: 6 });
      compressed.set(key, body);
    }

    res.setHeader('Content-Encoding', encoding);
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (req.path.endsWith('.css')) res.setHeader('Content-Type', 'text/css; charset=utf-8');
    else if (req.path.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    else if (req.path.endsWith('.json')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).end(body);
  });

  app.use(express.static(dist, {
    etag: false,
    setHeaders: (res, file) => {
      if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    },
  }));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = app.listen(PORT, '0.0.0.0', async () => {
  console.log(`DSE Pro API listening on http://localhost:${PORT}`);
  console.log(`Fallback universe: ${SYMBOLS.length} real symbols`);
  await refreshUpstream();
  await refreshGlobal();
  void refreshNews();
  // Restore ~2 years of finalized real DSE daily OHLCV on a fresh instance so
  // walk-forward accuracy never has to wait 24 trading days for 80 real bars.
  setTimeout(() => {
    void autoBackfillRealDaily(allQuotes().map((q) => q.symbol))
      .then((r) => { if (r) invalidateHistoryCaches(); })
      .catch((e) => console.warn('[backfill] boot sync failed:', e.message));
  }, 1200).unref();
  // Prewarm the 6th-sheet cache in the background so the first user request
  // does not have to wait ~20s for 300+ symbols of forecast/setup computation.
  setTimeout(() => {
    void getRankBatch('1D', true).catch((e) => console.error('rank prewarm failed:', e));
  }, 1500).unref();
});

server.on('error', (err) => {
  if (err?.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} already in use — exiting so the supervisor can retry cleanly.`);
    process.exit(1);
  }
  console.error('Fatal server error:', err);
  process.exit(1);
});

/* Flush recorded candles before the supervisor restarts us. */
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  try {
    flushRealHistory(true);
  } catch (e) {
    console.error('history flush on shutdown failed:', e.message);
  }
  console.log(`[dse-live] ${signal} — history flushed, exiting.`);
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
