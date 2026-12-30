import type { Candle } from '../types';

/**
 * Price-action statistics shown under the chart summary. They are computed
 * from the same candles the indicator uses, so a "real" timeframe also gets
 * real levels — no modelled numbers are invented here.
 */
export interface SummaryStats {
  last: number;
  bars: number;
  immediateSupport: number;
  strongSupport: number;
  immediateResistance: number;
  strongResistance: number;
  supportProjected: boolean;
  resistanceProjected: boolean;
  atr: number | null;
  atrPct: number | null;
  hmaSlopePct: number | null;
  volRatio: number | null;
  rsi: number | null;
  lastTime: string | number | null;
}

const r2 = (v: number) => +v.toFixed(2);

function wma(values: number[], len: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (len <= 0) return out;
  let sum = 0;
  let weight = 0;
  for (let i = 0; i < values.length; i++) {
    const w = i + 1;
    sum += values[i] * w;
    weight += w;
    if (i >= len) {
      const drop = values[i - len];
      sum -= drop * len;
      weight -= len;
    }
    if (i >= len - 1) out[i] = sum / weight;
  }
  return out;
}

function hma(values: number[], len: number): (number | null)[] {
  const half = Math.round(len / 2);
  const root = Math.round(Math.sqrt(len));
  const w1 = wma(values, half);
  const w2 = wma(values, len);
  const raw = values.map((_, i) =>
    w1[i] != null && w2[i] != null ? 2 * (w1[i] as number) - (w2[i] as number) : null,
  );
  const out: (number | null)[] = new Array(values.length).fill(null);
  const w3 = wma(raw.map((v) => v ?? 0), root);
  raw.forEach((v, i) => {
    if (v != null) out[i] = w3[i];
  });
  return out;
}

function wilder(values: number[], len: number): number | null {
  if (values.length < len + 1) return null;
  let avg = values.slice(1, len + 1).reduce((a, b) => a + b, 0) / len;
  for (let i = len + 1; i < values.length; i++) avg = (avg * (len - 1) + values[i]) / len;
  return avg;
}

function rsi(closes: number[], len = 14): number | null {
  if (closes.length < len + 1) return null;
  const gains: number[] = [];
  const losses: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    gains.push(Math.max(0, d));
    losses.push(Math.max(0, -d));
  }
  const g = wilder(gains, len);
  const l = wilder(losses, len);
  if (g == null || l == null || g + l === 0) return null;
  return (g / (g + l)) * 100;
}

export function buildSummaryStats(bars: Candle[]): SummaryStats | null {
  const clean = (bars ?? []).filter(
    (b) =>
      b &&
      Number.isFinite(b.high) &&
      Number.isFinite(b.low) &&
      Number.isFinite(b.close) &&
      b.close > 0,
  );
  if (clean.length < 6) return null;

  const lastBar = clean[clean.length - 1];
  const last = lastBar.close;

  // ATR first: it also sizes the projected level when price sits at a fresh
  // all-time extreme and history holds no level beyond it.
  const trs: number[] = [];
  for (let i = 1; i < clean.length; i++) {
    const prev = clean[i - 1].close;
    const cur = clean[i];
    trs.push(Math.max(cur.high - cur.low, Math.abs(cur.high - prev), Math.abs(cur.low - prev)));
  }
  const atr = trs.length >= 14 ? wilder(trs, 14) : null;
  const atrUnit = atr ?? last * 0.02;
  const eps = 1e-9;

  // Recent swing extremes: short window for the levels an intraday trade
  // tests first, wider window for the structural ones. When the long window
  // sits inside the short one (a fresh high/low), extend it to the full
  // series; if price is still the series extreme, project two ATR beyond.
  const win10 = clean.slice(-10);
  const win120 = clean.slice(-120);
  const immediateSupport = Math.min(...win10.map((b) => b.low));
  const immediateResistance = Math.max(...win10.map((b) => b.high));
  let strongSupport = Math.min(...win120.map((b) => b.low));
  let strongResistance = Math.max(...win120.map((b) => b.high));
  let supportProjected = false;
  let resistanceProjected = false;
  if (strongSupport >= immediateSupport - eps) {
    strongSupport = Math.min(...clean.map((b) => b.low));
    if (strongSupport >= immediateSupport - eps) {
      strongSupport = immediateSupport - atrUnit * 2;
      supportProjected = true;
    }
  }
  if (strongResistance <= immediateResistance + eps) {
    strongResistance = Math.max(...clean.map((b) => b.high));
    if (strongResistance <= immediateResistance + eps) {
      strongResistance = immediateResistance + atrUnit * 2;
      resistanceProjected = true;
    }
  }

  const closes = clean.map((b) => b.close);
  const hmaSeries = hma(closes, 21);
  const hmaNow = hmaSeries[hmaSeries.length - 1];
  const hmaPast = hmaSeries[hmaSeries.length - 6] ?? null;
  const hmaSlopePct =
    hmaNow != null && hmaPast != null && hmaPast > 0
      ? ((hmaNow - hmaPast) / hmaPast) * 100
      : null;

  const vols = clean.slice(-21).map((b) => b.volume);
  const avgVol = vols.length > 1 ? vols.slice(0, -1).reduce((a, b) => a + b, 0) / (vols.length - 1) : 0;
  const volRatio = avgVol > 0 ? lastBar.volume / avgVol : null;

  return {
    last: r2(last),
    bars: clean.length,
    immediateSupport: r2(immediateSupport),
    strongSupport: r2(strongSupport),
    immediateResistance: r2(immediateResistance),
    strongResistance: r2(strongResistance),
    supportProjected,
    resistanceProjected,
    atr: atr == null ? null : r2(atr),
    atrPct: atr == null ? null : +((atr / last) * 100).toFixed(2),
    hmaSlopePct: hmaSlopePct == null ? null : +hmaSlopePct.toFixed(2),
    volRatio: volRatio == null ? null : +volRatio.toFixed(2),
    rsi: rsi(closes),
    lastTime: lastBar.time,
  };
}
