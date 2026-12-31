/**
 * Upstream adapters for the current DSE website (dsebd.org Next.js API)
 * and Yahoo Finance for global index quotes. Every fetch is defensive:
 * failures return null so the terminal can stay on its demo fallback.
 */

const DSE_BASE = process.env.DSE_BASE_URL || 'https://dsebd.org';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function getJson(url, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const SECTOR_LABELS = {
  Bank: 'Banking',
  PharmaChem: 'Pharmaceuticals',
  Telecom: 'Telecom',
  Engineering: 'Engineering',
  FoodAllied: 'Food & Allied',
  FuelPower: 'Energy & Power',
  Textile: 'Textile',
  Insurance: 'Insurance',
  FinancialIn: 'Financial Institutions',
  'Financial In': 'Financial Institutions',
  Cement: 'Cement',
  Ceramic: 'Ceramics',
  IT: 'Information Technology',
  Jute: 'Jute',
  Misc: 'Miscellaneous',
  PaperPrint: 'Paper & Printing',
  ServRealEst: 'Real Estate & Services',
  Tannery: 'Tannery',
  TravelLeisur: 'Travel & Leisure',
  CorpBond: 'Corporate Bond',
  Debenture: 'Debenture',
  MutFund: 'Mutual Fund',
  TBond: 'Treasury Bond',
};

export const GLOBAL_INDEX_MAP = [
  { code: 'DJI', yahoo: '%5EDJI', name: 'Dow Jones', region: 'USA' },
  { code: 'IXIC', yahoo: '%5EIXIC', name: 'NASDAQ', region: 'USA' },
  { code: 'SPX', yahoo: '%5EGSPC', name: 'S&P 500', region: 'USA' },
  { code: 'FTSE', yahoo: '%5EFTSE', name: 'FTSE 100', region: 'UK' },
  { code: 'N225', yahoo: '%5EN225', name: 'Nikkei 225', region: 'Japan' },
  { code: 'BSESN', yahoo: '%5EBSESN', name: 'BSE Sensex', region: 'India' },
  { code: 'NSEI', yahoo: '%5ENSEI', name: 'NIFTY 50', region: 'India' },
  { code: 'HSI', yahoo: '%5EHSI', name: 'Hang Seng', region: 'Hong Kong' },
  { code: 'SET', yahoo: '%5ESET.BK', name: 'SET Composite', region: 'Thailand' },
];

export async function fetchDseSnapshot() {
  const raw = await getJson(`${DSE_BASE}/api/live/snapshot`, 9000);
  if (!raw?.prices?.rows || !raw?.market?.indices) return null;

  const cols = raw.prices.cols;
  const ix = Object.fromEntries(cols.map((c, i) => [c, i]));
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const quotes = [];
  for (const row of raw.prices.rows) {
    // Only ordinary equity shares — skip mutual funds, bonds and debentures.
    if (row[ix.assetType] !== 'EQ') continue;
    const code = String(row[ix.code] ?? '').trim().toUpperCase();
    const price = num(row[ix.ltp]);
    if (!code || price <= 0) continue;
    const volume = num(row[ix.volume]);
    const value = num(row[ix.value]);
    quotes.push({
      symbol: code,
      name: String(row[ix.name] ?? code).trim(),
      sector: SECTOR_LABELS[row[ix.sector]] ?? String(row[ix.sector] ?? 'Other'),
      cap: volume >= 800000 || value >= 100 ? 'Large' : volume >= 120000 || value >= 20 ? 'Medium' : 'Small',
      price,
      prevClose: num(row[ix.ycp]) || price,
      open: num(row[ix.open]) || price,
      high: num(row[ix.high]) || price,
      low: num(row[ix.low]) || price,
      close: num(row[ix.close]) || price,
      volume,
      trades: num(row[ix.trades]),
      change: num(row[ix.ltp]) - num(row[ix.ycp]),
      changePct: num(row[ix.percent]),
      board: row[ix.board],
      category: row[ix.category],
      updatedAt: Date.now(),
    });
  }
  if (!quotes.length) return null;

  const indices = raw.market.indices.map((i) => ({
    symbol: i.key,
    name: i.key === 'DSEX' ? 'DSEX' : i.key === 'DS30' ? 'DS 30' : 'DSES (Shariah)',
    region: 'Bangladesh',
    value: num(i.value),
    prevClose: num(i.prev),
    change: num(i.change),
    changePct: num(i.percent),
    decimals: 2,
    updatedAt: Date.now(),
  }));

  const market = raw.market;
  const sectorMap = new Map();
  for (const q of quotes) {
    if (!sectorMap.has(q.sector)) sectorMap.set(q.sector, { sector: q.sector, changePct: 0, count: 0, advancers: 0, decliners: 0, leaders: [] });
    const s = sectorMap.get(q.sector);
    s.changePct += q.changePct;
    s.count++;
    if (q.changePct > 0) s.advancers++;
    if (q.changePct < 0) s.decliners++;
    s.leaders.push({ symbol: q.symbol, changePct: q.changePct });
  }
  const sectors = Array.from(sectorMap.values())
    .map((s) => {
      s.changePct = +(s.changePct / s.count).toFixed(2);
      s.leaders = s.leaders.sort((a, b) => b.changePct - a.changePct).slice(0, 3);
      s.color = s.changePct >= 0 ? '#16c784' : '#ea3943';
      return s;
    })
    .sort((a, b) => b.changePct - a.changePct);

  return {
    quotes,
    indices,
    sectors,
    breadth: {
      advancers: num(market.breadth?.advanced),
      decliners: num(market.breadth?.declined),
      unchanged: num(market.breadth?.unchanged),
      traded: num(market.breadth?.traded),
      totalVolume: num(market.totals?.volume),
      turnover: num(market.totals?.turnover),
      trades: num(market.totals?.trades),
      marketCap: num(market.totals?.marketCap),
      tradeTime: market.totals?.tradeTime ?? null,
      updatedAt: Date.now(),
    },
    session: market.session ?? null,
    movers: market.movers ?? null,
    fetchedAt: Date.now(),
    source: 'dsebd.org/api/live/snapshot',
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Real DSE index chart series (intraday for 1D, daily points for other ranges). */
const indexChartCache = new Map();
export async function fetchIndexChart(code = 'DSEX', range = '1D') {
  const c = String(code || 'DSEX').toUpperCase();
  const r = ['1D', '1W', '1M', '3M', '1Y'].includes(range) ? range : '1D';
  const key = `${c}:${r}`;
  const cached = indexChartCache.get(key);
  if (cached && Date.now() - cached.at < 60000) return cached.data;

  const url =
    r === '1D'
      ? `${DSE_BASE}/api/live/index-intraday?code=${encodeURIComponent(c)}`
      : `${DSE_BASE}/api/live/index-history?code=${encodeURIComponent(c)}&range=${r}`;
  const raw = await getJson(url, 9000);
  const points = (Array.isArray(raw?.points) ? raw.points : [])
    .map((p) => ({ label: String(p?.t ?? ''), value: Number(p?.value) }))
    .filter((p) => p.label && Number.isFinite(p.value));
  if (!points.length) return cached?.data ?? null;
  const data = { code: c, range: r, points, updatedAt: Date.now(), source: 'dsebd.org' };
  indexChartCache.set(key, { at: Date.now(), data });
  return data;
}

export async function fetchGlobalIndices() {
  // Yahoo rate-limits bursts. Fetch slowly, alternate hosts, and keep the last
  // good value for anything that still fails (handled in data.applyGlobalIndices).
  const list = [];
  for (let n = 0; n < GLOBAL_INDEX_MAP.length; n++) {
    const m = GLOBAL_INDEX_MAP[n];
    if (n) await sleep(180);
    let meta = null;
    for (const host of ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com']) {
      if (meta) break;
      const data = await getJson(`${host}/v8/finance/chart/${m.yahoo}?range=5d&interval=1d`, 8000);
      meta = data?.chart?.result?.[0]?.meta?.regularMarketPrice ? data.chart.result[0].meta : null;
    }
    if (!meta) continue;
    const value = Number(meta.regularMarketPrice);
    const prev = Number(meta.chartPreviousClose ?? meta.previousClose ?? value);
    list.push({
      symbol: m.code,
      name: m.name,
      region: m.region,
      value,
      prevClose: prev,
      change: +(value - prev).toFixed(2),
      changePct: +(meta.regularMarketChangePercent ?? ((value - prev) / prev) * 100).toFixed(2),
      decimals: 2,
      updatedAt: Date.now(),
    });
  }
  return list.length ? list : null;
}

/**
 * Official DSE day-end OHLCV archive (2-year rolling window).
 * Returns { rows, total, page, pageSize } or null on upstream failure.
 * Each row: { date, tradingCode, ltp, high, low, openp, closep, ycp, trade, value, volume }
 */
export async function fetchDseDayEndArchive({ from, to, inst, page = 1 } = {}) {
  if (!from || !to) return null;
  const params = new URLSearchParams({ from: String(from).slice(0, 10), to: String(to).slice(0, 10), page: String(page) });
  if (inst) params.set('inst', String(inst).trim().toUpperCase());
  const url = `${DSE_BASE}/api/live/data-archive/day-end?${params}`;
  const raw = await getJson(url, 18000);
  if (!raw || !Array.isArray(raw.rows)) return null;
  return raw;
}

/** Resolve a single company name on demand (snapshot contains codes only). */
export async function fetchCompanyName(symbol) {
  const data = await getJson(`${DSE_BASE}/api/live/companies/quotes?q=${encodeURIComponent(symbol)}`, 8000);
  const hit = Array.isArray(data?.rows) ? data.rows.find((r) => String(r?.code).toUpperCase() === symbol) : null;
  return hit?.name ? String(hit.name) : null;
}

/**
 * Optional bulk name lookup. Not run at boot — a long burst of upstream
 * requests proved unstable in this environment; individual names are resolved
 * lazily by fetchCompanyName() instead.
 */
export async function fetchCompanyNames(keys = []) {
  const map = {};
  const list = keys.length ? keys : 'abcdefghijklmnopqrstuvwxyz0123456789'.split('');
  for (const key of list) {
    const data = await getJson(`${DSE_BASE}/api/live/companies/quotes?q=${key}`, 8000);
    if (!Array.isArray(data?.rows)) continue;
    for (const row of data.rows) {
      if (row?.code && row?.name) map[String(row.code).toUpperCase()] = String(row.name);
    }
    await sleep(60);
  }
  return map;
}

/** Real corporate disclosures, used for the dividend table and news feed. */
export async function fetchCompanyDisclosures(symbol) {
  const data = await getJson(`${DSE_BASE}/api/live/company-disclosures?code=${encodeURIComponent(symbol)}`, 8000);
  if (!Array.isArray(data?.items)) return null;
  return data.items.map((i) => ({
    id: String(i.id),
    type: String(i.type ?? 'Notice'),
    date: String(i.date ?? ''),
    summary: String(i.summary ?? ''),
    body: String(i.body ?? ''),
  }));
}

const POSITIVE = ['dividend', 'profit', 'growth', 'expansion', 'increase', 'higher', 'bonus', 'award', 'contract', 'agreement', 'recommend', 'rights', 'income'];
const NEGATIVE = ['loss', 'decline', 'decrease', 'lower', 'penalty', 'fine', 'suspension', 'lawsuit', 'reduction', 'impairment', 'default', 'resignation', 'postponed'];

export function sentimentOf(text) {
  const t = String(text).toLowerCase();
  if (/suspend|suspension|halt/i.test(t)) return -0.7;
  if (/resumption|resume/i.test(t)) return 0;
  let pos = 0;
  let neg = 0;
  for (const w of POSITIVE) if (t.includes(w)) pos++;
  for (const w of NEGATIVE) if (t.includes(w)) neg++;
  if (pos === neg) return +(Math.min(0.2, pos * 0.08)).toFixed(2);
  return +Math.max(-0.9, Math.min(0.9, ((pos - neg) / (pos + neg)) * 0.85)).toFixed(2);
}

export async function fetchRealNews(symbols) {
  // Sequential on purpose: parallel upstream bursts proved unstable here.
  const items = [];
  const list = symbols.slice(0, 8);
  for (let i = 0; i < list.length; i++) {
    const symbol = list[i];
    const disclosures = await fetchCompanyDisclosures(symbol);
    if (disclosures) {
      for (const d of disclosures.slice(0, 6)) {
        const text = `${d.summary} ${d.body}`;
        items.push({
          id: `disc-${symbol}-${d.id}`,
          headline: `${symbol} — ${d.summary}`,
          source: 'DSE Corporate Disclosure',
          sentiment: sentimentOf(text),
          tag: d.type,
          symbol,
          publishedAt: Date.parse(d.date) || Date.now() - i * 3600000,
          body: d.body,
        });
      }
    }
    if (i < list.length - 1) await sleep(150);
  }
  return items.sort((a, b) => b.publishedAt - a.publishedAt).slice(0, 40);
}
