import type { Candle, } from '../types';
import type { EngineResult, MtfBars, Series, SummaryRow } from './indicatorEngine';

/** Faithful port of "MACD with HTF Panels [theUltimator5]" (TradingView pUwmpOyc). */
export interface HtfMacdOptions {
  fast?: number;
  slow?: number;
  signal?: number;
  panelCount?: number;      // 1..4 (Pine default 4)
  panelBars?: number;       // 5..40 (Pine default 30)
  showPanelCandles?: boolean;
  showPanelLabels?: boolean;
  showSignalTable?: boolean;
  showPanelValuesTable?: boolean;
  tablePosition?: string;
  htfAuto?: boolean;
  htfManualTfs?: string[];
  chartTfMinutes?: number;
}

/** One HTF mini-chart panel's rolling window, newest-first (Pine array order). */
export interface HtfPanelData {
  tf: string;                    // display label, e.g. "1W", "3M"
  tfKey: string;                 // ladder key, e.g. "W", "3M"
  o: number[]; h: number[]; l: number[]; c: number[];
  s1: (number | null)[];         // MACD line
  s2: (number | null)[];         // Signal line
  s3: (number | null)[];         // Histogram
  histColors: string[];
}

export interface HtfPanelInfo {
  panelCount: number;
  panelBars: number;
  showPanelCandles: boolean;
  showPanelLabels: boolean;
  showSignalTable: boolean;
  showPanelValuesTable: boolean;
  tablePosition: string;
  activeTfs: string[];
  main: { macd: number | null; signal: number | null; hist: number | null; histColor: string };
}

export const DEFAULT_HTF_MACD_OPTIONS = {
  fast: 12,
  slow: 26,
  signal: 9,
  panelCount: 4,
  panelBars: 30,
  showPanelCandles: false,
  showPanelLabels: true,
  showSignalTable: true,
  showPanelValuesTable: true,
  tablePosition: 'Bottom Right',
  htfAuto: true,
  htfManualTfs: ['D', 'W', 'M', '3M'],
};

const HIST_POS_UP = '#00FF00';          // color.lime
const HIST_POS_DOWN = 'rgba(0,128,0,0.5)';  // color.new(color.green, 50)
const HIST_NEG_UP = 'rgba(255,0,0,0.5)';    // color.new(color.red, 50)
const HIST_NEG_DOWN = '#FF0000';        // color.red
const HIST_ZERO = '#808080';            // color.gray
const HIST_NA = '#C0C0C0';              // color.silver

const cleanNum = (v: number | null | undefined): number | null =>
  v != null && Number.isFinite(v) ? v : null;
const fmt2 = (v: number | null | undefined) =>
  cleanNum(v) == null ? '—' : cleanNum(v)!.toFixed(2);

/** Pine `f_histColor`: colour by zero side and rising/falling of the histogram. */
export function tvHistColor(v: number | null | undefined, vPrev: number | null | undefined, table = false): string {
  const cur = cleanNum(v);
  if (cur == null) return HIST_NA;
  if (table && Math.round(cur * 100) === 0) return HIST_ZERO;
  if (cur === 0) return HIST_ZERO;
  const prev = cleanNum(vPrev);
  const rising = prev != null && cur >= prev;
  if (cur > 0) return rising ? HIST_POS_UP : HIST_POS_DOWN;
  return rising ? HIST_NEG_UP : HIST_NEG_DOWN;
}

/** Pine `ta.ema` semantics: leading na skipped, seeded with SMA of first `len` valid values. */
function pineEma(values: (number | null)[], len: number): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  const k = 2 / (L + 1);
  let seedSum = 0, count = 0, prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    const v = cleanNum(values[i]);
    if (v == null) continue;
    if (prev == null) {
      seedSum += v;
      count++;
      if (count === L) { prev = seedSum / L; out[i] = prev; }
    } else {
      prev = v * k + prev * (1 - k);
      out[i] = prev;
    }
  }
  return out;
}

/** Pine `ta.macd(close, fast, slow, signal)`. */
function pineMacd(closes: number[], fast: number, slow: number, signal: number) {
  const ef = pineEma(closes, fast);
  const es = pineEma(closes, slow);
  const line = closes.map((_, i) => (ef[i] == null || es[i] == null ? null : ef[i]! - es[i]!));
  const sig = pineEma(line, signal);
  const hist = line.map((v, i) => (v == null || sig[i] == null ? null : v - sig[i]!));
  return { macd: line, signal: sig, hist };
}

const LADDER = ['5', '15', '30', '60', '240', 'D', 'W', 'M', '3M', '6M', '12M'] as const;
const LADDER_MINUTES: Record<string, number> = {
  '5': 5, '15': 15, '30': 30, '60': 60, '240': 240,
  D: 1440, W: 10080, M: 43200, '3M': 129600, '6M': 259200, '12M': 518400,
};
const TF_DISPLAY: Record<string, string> = {
  '5': '5m', '15': '15m', '30': '30m', '60': '1H', '240': '4H',
  D: 'D', W: 'W', M: 'M', '3M': '3M', '6M': '6M', '12M': '12M',
};
const fmtTf = (tf: string) => TF_DISPLAY[tf] ?? tf;

/** Pine `f_autoHtfTimeframe(step)`: first ladder TF strictly above chart TF, then step out. */
function autoHtfTimeframe(chartMinutes: number, step: number): string {
  let start = LADDER.findIndex((tf) => LADDER_MINUTES[tf] > chartMinutes);
  if (start < 0) start = LADDER.length - 1;
  return LADDER[Math.min(start + step - 1, LADDER.length - 1)];
}

const barTimeMs = (b: Candle): number => {
  if (typeof b.time === 'number') return b.time < 1e12 ? b.time * 1000 : b.time;
  const s = String(b.time);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : Date.parse(s);
};

/** Calendar/epoch bucket key matching TradingView timeframes (D/W/M/3M/6M/12M calendar-aligned). */
function bucketKey(ms: number, tfKey: string): number {
  const mins = LADDER_MINUTES[tfKey];
  if (mins && mins < 1440) return Math.floor(ms / (mins * 60_000));
  const d = new Date(ms);
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  switch (tfKey) {
    case 'D': return Date.UTC(y, m, day);
    case 'W': {
      const dow = (d.getUTCDay() + 6) % 7;
      return Date.UTC(y, m, day - dow);
    }
    case 'M': return y * 12 + m;
    case '3M': return y * 4 + Math.floor(m / 3);
    case '6M': return y * 2 + Math.floor(m / 6);
    case '12M': return y;
    default: return Math.floor(ms / 1440 / 60_000);
  }
}

/** Resample OHLCV into a higher timeframe (no lookahead; partial last bucket is the live bar). */
function resampleBars(bars: Candle[], tfKey: string): Candle[] {
  if (!bars.length) return [];
  const out: Candle[] = [];
  let key = NaN, cur: Candle | null = null;
  for (const b of bars) {
    const k = bucketKey(barTimeMs(b), tfKey);
    if (!Number.isFinite(k)) continue;
    if (cur && k === key) {
      cur.high = Math.max(cur.high, b.high);
      cur.low = Math.min(cur.low, b.low);
      cur.close = b.close;
      cur.volume += b.volume;
      cur.time = b.time;
    } else {
      if (cur) out.push(cur);
      key = k;
      cur = { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume };
    }
  }
  if (cur) out.push(cur);
  return out;
}

function sourceBarsFor(tfKey: string, bars: Candle[], mtf?: MtfBars | null): Candle[] {
  const need = LADDER_MINUTES[tfKey] ?? 1440;
  const candidates: Array<[keyof MtfBars, number]> = [
    ['5m', 5], ['15m', 15], ['1h', 60], ['4h', 240], ['1D', 1440], ['1w', 10080],
  ];
  if (need < 1440) {
    // Finest available intraday feed no coarser than the target TF.
    for (const [key, mins] of candidates.filter(([, m]) => m < 1440)) {
      const arr = mtf?.[key];
      if (arr && arr.length >= 40 && mins <= need) return arr;
    }
    return bars;
  }
  const daily = mtf?.['1D'];
  if (daily && daily.length >= 40) return daily;
  const weekly = mtf?.['1w'];
  if (weekly && weekly.length >= 40 && need >= 10080) return weekly;
  return bars;
}

/** Chart TF in minutes from IndicatorLab's tfLabel, or inferred from bar spacing. */
function inferChartMinutes(bars: Candle[]): number {
  if (bars.length < 2) return 1440;
  const diffs: number[] = [];
  for (let i = Math.max(1, bars.length - 20); i < bars.length; i++) {
    const d = (barTimeMs(bars[i]) - barTimeMs(bars[i - 1])) / 60_000;
    if (d > 0 && d < 100_000) diffs.push(d);
  }
  if (!diffs.length) return 1440;
  diffs.sort((a, b) => a - b);
  return Math.max(1, Math.round(diffs[Math.floor(diffs.length / 2)]));
}

export function computeHtfMacdPanels(
  bars: Candle[],
  mtf?: MtfBars | null,
  opts?: HtfMacdOptions,
): EngineResult {
  const o = { ...DEFAULT_HTF_MACD_OPTIONS, ...opts };
  const fast = Math.max(1, Math.min(200, Math.round(o.fast)));
  const slow = Math.max(2, Math.min(400, Math.round(o.slow)));
  const signalLen = Math.max(1, Math.min(100, Math.round(o.signal)));
  const panelCount = Math.max(1, Math.min(4, Math.round(o.panelCount)));
  const panelBars = Math.max(5, Math.min(40, Math.round(o.panelBars)));
  const closes = bars.map((b) => b.close);

  // 1) Chart-timeframe MACD (main oscillator pane).
  const main = pineMacd(closes, fast, slow, signalLen);
  const mainHistColors = main.hist.map((v, i) => tvHistColor(v, main.hist[i - 1]));
  const macdLast = cleanNum(main.macd.at(-1));
  const sigLast = cleanNum(main.signal.at(-1));
  const histLast = cleanNum(main.hist.at(-1));

  const series: Series[] = [
    {
      name: 'Histogram', values: main.hist, color: '#FF00FF', pane: 'osc',
      kind: 'hist', scale: 'hist', colors: mainHistColors,
    },
    { name: 'MACD', values: main.macd, color: '#FFEB3B', pane: 'osc', width: 2 },
    { name: 'Signal', values: main.signal, color: '#00FFFF', pane: 'osc', width: 1 },
    {
      name: 'Zero Line', values: bars.map(() => 0), color: 'rgba(128,128,128,0.5)',
      pane: 'osc', width: 1, style: 'dashed',
    },
  ];

  // 2) HTF ladder + rolling panel windows (newest-first, like Pine collectPanelData).
  const chartMinutes = opts?.chartTfMinutes && opts.chartTfMinutes > 0
    ? opts.chartTfMinutes : inferChartMinutes(bars);
  const activeTfs: string[] = o.htfAuto
    ? Array.from({ length: panelCount }, (_, i) => autoHtfTimeframe(chartMinutes, i + 1))
    : (o.htfManualTfs ?? DEFAULT_HTF_MACD_OPTIONS.htfManualTfs).slice(0, panelCount);

  const panels: HtfPanelData[] = activeTfs.map((tfKey) => {
    const htfBars = resampleBars(sourceBarsFor(tfKey, bars, mtf), tfKey);
    const htfMacd = pineMacd(htfBars.map((b) => b.close), fast, slow, signalLen);
    const start = Math.max(0, htfBars.length - panelBars);
    const slice = htfBars.slice(start).reverse(); // index 0 = current HTF bar
    const s1 = htfMacd.macd.slice(start).reverse();
    const s2 = htfMacd.signal.slice(start).reverse();
    const s3 = htfMacd.hist.slice(start).reverse();
    return {
      tf: fmtTf(tfKey),
      tfKey,
      o: slice.map((b) => b.open),
      h: slice.map((b) => b.high),
      l: slice.map((b) => b.low),
      c: slice.map((b) => b.close),
      s1, s2, s3,
      histColors: s3.map((v, i) => tvHistColor(v, s3[i + 1])),
    };
  });

  // 3) Summary rows = Pine's signal table values + HTF alignment verdict.
  const htfBull = panels.filter((pn) => (cleanNum(pn.s3[0]) ?? 0) > 0).length;
  const htfBear = panels.filter((pn) => (cleanNum(pn.s3[0]) ?? 0) < 0).length;
  const mainBull = (histLast ?? 0) > 0;
  const verdict = htfBull === panelCount && mainBull
    ? `BULL · ${htfBull}/${panelCount} HTF`
    : htfBear === panelCount && !mainBull
      ? `BEAR · ${htfBear}/${panelCount} HTF`
      : `MIXED · ${htfBull}▲ ${htfBear}▼`;
  const verdictTone: SummaryRow['tone'] = htfBull === panelCount && mainBull
    ? 'up' : htfBear === panelCount && !mainBull ? 'down' : 'neutral';

  const rows: SummaryRow[] = [
    { label: 'Chart MACD / Signal', value: `${fmt2(macdLast)} / ${fmt2(sigLast)}`, tone: toneOf(macdLast) },
    { label: 'Main Histogram', value: fmt2(histLast), tone: toneOf(histLast) },
    ...panels.map((pn) => ({
      label: `${pn.tf} MACD / Signal / Hist`,
      value: `${fmt2(pn.s1[0])} / ${fmt2(pn.s2[0])} / ${fmt2(pn.s3[0])}`,
      tone: toneOf(pn.s3[0]),
    })),
    { label: 'HTF alignment', value: `${htfBull}▲ / ${htfBear}▼ (${panelCount} HTF)`, tone: verdictTone },
  ];

  return {
    series,
    markers: [],
    verdict,
    verdictTone,
    badge: `${htfBull}/${panelCount} ▲`,
    rows,
    htfPanels: panels,
    htfPanelInfo: {
      panelCount,
      panelBars,
      showPanelCandles: o.showPanelCandles,
      showPanelLabels: o.showPanelLabels,
      showSignalTable: o.showSignalTable,
      showPanelValuesTable: o.showPanelValuesTable,
      tablePosition: o.tablePosition,
      activeTfs,
      main: { macd: macdLast, signal: sigLast, hist: histLast, histColor: tvHistColor(histLast, main.hist.at(-2), true) },
    },
    note: 'TheUltimator5-এর "MACD with HTF Panels" (pUwmpOyc) ডিফল্ট Pine v6 সেটিংয়ের পোর্ট: MACD(12,26,9), হিস্টোগ্রাম ৪-কালার অবস্থা (লাইম/গ্রিন/রেড/সিলভার), এবং চার্ট TF-এর উপরের ল্যাডার থেকে স্বয়ংক্রিয় HTF প্যানেল (১/২/৩/৪) — প্রতিটিতে রোলিং ওএইচএলসি, MACD/Signal লাইন ও হিস্টোগ্রাম + সিগন্যাল টেবিল। HTF D ও তার উপরের টাইমফ্রেম আসল DSE daily history থেকে, ইন্ট্রাডে HTF রেকর্ড করা 5m থেকে resample করা; সাইড প্যানেলগুলো চার্টের ডান পাশে TradingView-এর মতোই আঁকা হয়। M/3M/6M-এ MACD ওয়ার্ম-আপের জন্য পর্যাপ্ত HTF বার না থাকলে Signal/Histogram `—` থাকবে (Pine-এর na-র সমতুল্য)।',
  };
}

function toneOf(v: number | null | undefined): SummaryRow['tone'] {
  const x = cleanNum(v);
  return x == null || x === 0 ? 'neutral' : x > 0 ? 'up' : 'down';
}
