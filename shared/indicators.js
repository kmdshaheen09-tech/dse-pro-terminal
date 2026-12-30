/**
 * Pure technical-analysis helpers shared by the API server and the browser client.
 * All functions return arrays aligned with the input length (leading values are null).
 */

export function sma(values, period) {
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function ema(values, period) {
  const out = new Array(values.length).fill(null);
  if (!values.length) return out;
  const k = 2 / (period + 1);
  let prev = values[0];
  out[0] = values[0];
  for (let i = 1; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function rsi(closes, period = 14) {
  const out = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const g = diff > 0 ? diff : 0;
    const l = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function macd(closes, fast = 12, slow = 26, signalPeriod = 9) {
  const f = ema(closes, fast);
  const s = ema(closes, slow);
  const line = closes.map((_, i) => (f[i] == null || s[i] == null ? null : f[i] - s[i]));
  const valid = line.filter((v) => v != null);
  const sig = ema(valid, signalPeriod);
  let cursor = 0;
  const signal = line.map((v) => (v == null ? null : sig[cursor++]));
  const histogram = line.map((v, i) => (v == null || signal[i] == null ? null : v - signal[i]));
  return { macd: line, signal, histogram };
}

export function bollinger(closes, period = 20, multiplier = 2) {
  const middle = sma(closes, period);
  const upper = new Array(closes.length).fill(null);
  const lower = new Array(closes.length).fill(null);
  for (let i = period - 1; i < closes.length; i++) {
    let variance = 0;
    const mean = middle[i];
    for (let j = i - period + 1; j <= i; j++) variance += (closes[j] - mean) ** 2;
    const sd = Math.sqrt(variance / period);
    upper[i] = mean + multiplier * sd;
    lower[i] = mean - multiplier * sd;
  }
  return { upper, middle, lower };
}

export function atr(candles, period = 14) {
  const out = new Array(candles.length).fill(null);
  if (!candles.length) return out;
  const tr = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prev = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
  });
  let sum = 0;
  for (let i = 0; i < tr.length; i++) {
    sum += tr[i];
    if (i >= period) sum -= tr[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function stochastic(candles, period = 14, smoothK = 3, smoothD = 3) {
  const rawK = candles.map((c, i) => {
    if (i < period - 1) return null;
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      hi = Math.max(hi, candles[j].high);
      lo = Math.min(lo, candles[j].low);
    }
    return hi === lo ? 50 : ((c.close - lo) / (hi - lo)) * 100;
  });
  const k = smooth(rawK, smoothK);
  const d = smooth(k, smoothD);
  return { k, d };
}

function smooth(values, period) {
  const out = new Array(values.length).fill(null);
  let buffer = [];
  for (let i = 0; i < values.length; i++) {
    if (values[i] == null) continue;
    buffer.push(values[i]);
    if (buffer.length > period) buffer.shift();
    if (buffer.length === period) out[i] = buffer.reduce((a, b) => a + b, 0) / period;
  }
  return out;
}

export function vwap(candles) {
  let cumulativePV = 0;
  let cumulativeV = 0;
  return candles.map((c) => {
    const pv = ((c.high + c.low + c.close) / 3) * c.volume;
    cumulativePV += pv;
    cumulativeV += c.volume;
    return cumulativeV === 0 ? c.close : cumulativePV / cumulativeV;
  });
}

export function supertrend(candles, period = 10, multiplier = 3) {
  const atrValues = atr(candles, period);
  const line = new Array(candles.length).fill(null);
  const direction = new Array(candles.length).fill(1);
  const upperBand = new Array(candles.length).fill(null);
  const lowerBand = new Array(candles.length).fill(null);
  let prevUpper = Infinity;
  let prevLower = -Infinity;
  let trend = 1;
  for (let i = 0; i < candles.length; i++) {
    const a = atrValues[i];
    if (a == null) continue;
    const mid = (candles[i].high + candles[i].low) / 2;
    let upper = mid + multiplier * a;
    let lower = mid - multiplier * a;
    upper = upper < prevUpper && candles[i - 1]?.close < prevUpper ? upper : prevUpper;
    lower = lower > prevLower && candles[i - 1]?.close > prevLower ? lower : prevLower;
    if (candles[i].close > prevUpper) trend = 1;
    else if (candles[i].close < prevLower) trend = -1;
    line[i] = trend === 1 ? lower : upper;
    upperBand[i] = upper;
    lowerBand[i] = lower;
    direction[i] = trend;
    prevUpper = upper;
    prevLower = lower;
  }
  return { line, direction, upperBand, lowerBand };
}

export function fibonacci(high, low) {
  const diff = high - low;
  return [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].map((r) => ({ ratio: r, price: high - diff * r }));
}

export function pivotPoints(candle) {
  const p = (candle.high + candle.low + candle.close) / 3;
  const range = candle.high - candle.low;
  return {
    pivot: p,
    r1: 2 * p - candle.low,
    r2: p + range,
    r3: candle.high + 2 * (p - candle.low),
    s1: 2 * p - candle.high,
    s2: p - range,
    s3: candle.low - 2 * (candle.high - p),
  };
}

export function slope(values, period = 10) {
  const slice = values.filter((v) => v != null).slice(-period);
  if (slice.length < 2) return 0;
  const n = slice.length;
  const meanX = (n - 1) / 2;
  const meanY = slice.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (slice[i] - meanY);
    den += (i - meanX) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

/** Aggregate lower-timeframe candles into a higher timeframe. factor = number of source candles per target candle. */
export function aggregate(candles, factor) {
  if (factor <= 1) return candles;
  const out = [];
  for (let i = 0; i < candles.length; i += factor) {
    const group = candles.slice(i, i + factor);
    if (!group.length) break;
    out.push({
      time: group[0].time,
      open: group[0].open,
      high: Math.max(...group.map((c) => c.high)),
      low: Math.min(...group.map((c) => c.low)),
      close: group[group.length - 1].close,
      volume: group.reduce((a, c) => a + c.volume, 0),
    });
  }
  return out;
}

/** Simple linear-regression based trend classification. */
export function trendState(closes) {
  const e20 = ema(closes, 20);
  const e50 = ema(closes, 50);
  const last = closes.length - 1;
  if (last < 50) return { trend: 'SIDEWAYS', strength: 0, e20: null, e50: null };
  const s20 = slope(e20, 10);
  const s50 = slope(e50, 10);
  const norm = closes[last] || 1;
  const strength = Math.min(100, Math.abs((s20 / norm) * 1000) * 10);
  let trend = 'SIDEWAYS';
  if (e20[last] > e50[last] && s20 > 0) trend = 'UPTREND';
  else if (e20[last] < e50[last] && s20 < 0) trend = 'DOWNTREND';
  return { trend, strength: Math.round(strength), e20: e20[last], e50: e50[last], slope20: s20, slope50: s50 };
}

/** Score 0..100 used by the STRONG-UP screener. */
export function strengthScore(candles) {
  if (candles.length < 60) return { score: 0, parts: {} };
  const closes = candles.map((c) => c.close);
  const last = closes.length - 1;
  const r = rsi(closes, 14);
  const m = macd(closes);
  const atrVals = atr(candles, 14);
  const ts = trendState(closes);
  const vol20 = sma(candles.map((c) => c.volume), 20);
  const volSpike = vol20[last] ? candles[last].volume / vol20[last] : 1;
  const ret5 = closes[last] / closes[last - 5] - 1;
  const ret20 = closes[last] / closes[last - 20] - 1;
  const aboveE20 = ts.e20 ? closes[last] / ts.e20 - 1 : 0;
  const parts = {
    trend: ts.trend === 'UPTREND' ? 30 : ts.trend === 'DOWNTREND' ? 0 : 12,
    momentum: Math.max(0, Math.min(20, ((r[last] ?? 50) - 40) * 0.8)),
    macd: m.histogram[last] != null && m.histogram[last] > 0 ? 12 : 0,
    volume: Math.max(0, Math.min(15, (volSpike - 0.8) * 12)),
    returns: Math.max(0, Math.min(13, ret5 * 220)) + Math.max(0, Math.min(10, ret20 * 90)),
    volatility: Math.min(5, ((atrVals[last] ?? 0) / closes[last]) * 100 * 2),
  };
  const score = Math.round(Math.min(100, Object.values(parts).reduce((a, b) => a + b, 0)));
  return { score, parts, rsi: r[last], ret5, ret20, volSpike, trend: ts.trend, atr: atrVals[last] };
}
