/**
 * Candlestick pattern recognition, analogue-based candle-count forecasting and
 * automatic trade-setup suggestions. Shared by the server and the browser.
 */
import { atr, ema, fibonacci, pivotPoints, rsi, supertrend, trendState, macd, bollinger } from './indicators.js';

const body = (c) => Math.abs(c.close - c.open);
const range = (c) => Math.max(1e-9, c.high - c.low);
const upperShadow = (c) => c.high - Math.max(c.open, c.close);
const lowerShadow = (c) => Math.min(c.open, c.close) - c.low;
const isBull = (c) => c.close > c.open;
const isBear = (c) => c.close < c.open;

/** Detect common candlestick patterns; returns signals sorted newest-first. */
export function detectPatterns(candles) {
  const signals = [];
  const n = candles.length;
  for (let i = 2; i < n; i++) {
    const c = candles[i];
    const p = candles[i - 1];
    const p2 = candles[i - 2];
    const r = range(c);
    const b = body(c);
    const us = upperShadow(c);
    const ls = lowerShadow(c);
    const bodyRatio = r > 0 ? b / r : 0;
    const found = [];

    // Body-shape patterns are mutually exclusive with Doji (tiny body) to avoid
    // contradictory labels like "Doji + Hammer + Spinning Top" on one candle.
    if (bodyRatio < 0.1) {
      found.push({ name: 'Doji', type: 'neutral', confidence: 62, hint: 'Indecision — next candle direction matters' });
    } else {
      if (bodyRatio > 0.85 && isBull(c) && us < b * 0.1) found.push({ name: 'Bullish Marubozu', type: 'bullish', confidence: 78, hint: 'Strong buying pressure' });
      if (bodyRatio > 0.85 && isBear(c) && ls < b * 0.1) found.push({ name: 'Bearish Marubozu', type: 'bearish', confidence: 78, hint: 'Strong selling pressure' });
      if (ls >= b * 2 && us <= b * 0.6 && isBull(c)) found.push({ name: 'Hammer', type: 'bullish', confidence: 72, hint: 'Potential reversal from lows' });
      if (ls >= b * 2 && us <= b * 0.6 && isBear(c)) found.push({ name: 'Inverted Hammer', type: 'bullish', confidence: 64, hint: 'Buyers attempting a reversal' });
      if (us >= b * 2 && ls <= b * 0.6 && isBear(c)) found.push({ name: 'Shooting Star', type: 'bearish', confidence: 72, hint: 'Rejection near highs' });
      if (us >= b * 2 && ls <= b * 0.6 && isBull(c)) found.push({ name: 'Hanging Man', type: 'bearish', confidence: 62, hint: 'Weakness after an advance' });
      if (bodyRatio < 0.3 && us > b && ls > b) found.push({ name: 'Spinning Top', type: 'neutral', confidence: 52, hint: 'Market indecision' });
    }
    // Three-candle soldiers/crows require real bodies, not three tiny dojis.
    const solid = (x) => range(x) > 0 && body(x) / range(x) >= 0.35 && (isBull(x) ? upperShadow(x) <= body(x) * 0.5 : lowerShadow(x) <= body(x) * 0.5);
    if (isBull(c) && isBull(p) && isBull(p2) && solid(c) && solid(p) && solid(p2) && c.close > p.close && p.close > p2.close) found.push({ name: 'Three White Soldiers', type: 'bullish', confidence: 76, hint: 'Sustained buying momentum' });
    if (isBear(c) && isBear(p) && isBear(p2) && solid(c) && solid(p) && solid(p2) && c.close < p.close && p.close < p2.close) found.push({ name: 'Three Black Crows', type: 'bearish', confidence: 76, hint: 'Sustained selling momentum' });
    if (isBull(c) && isBear(p) && c.close > p.open && c.open < p.close && b > body(p)) found.push({ name: 'Bullish Engulfing', type: 'bullish', confidence: 80, hint: 'Buyers overpower sellers' });
    if (isBear(c) && isBull(p) && c.close < p.open && c.open > p.close && b > body(p)) found.push({ name: 'Bearish Engulfing', type: 'bearish', confidence: 80, hint: 'Sellers take control' });
    if (isBull(p2) && body(p2) > range(p) * 1.4 && Math.abs(p.close - p.open) < body(p2) * 0.4 && isBull(c) && c.close > p2.close)
      found.push({ name: 'Morning Star', type: 'bullish', confidence: 84, hint: 'Three-candle bullish reversal' });
    if (isBear(p2) && body(p2) > range(p) * 1.4 && Math.abs(p.close - p.open) < body(p2) * 0.4 && isBear(c) && c.close < p2.close)
      found.push({ name: 'Evening Star', type: 'bearish', confidence: 84, hint: 'Three-candle bearish reversal' });
    if (isBull(c) && isBear(p) && c.open < p.close && c.close > p.open && c.close < p.open && p.close < c.open + b) found.push({ name: 'Bullish Harami', type: 'bullish', confidence: 58, hint: 'Possible pause in downtrend' });
    if (isBear(c) && isBull(p) && c.open > p.close && c.close < p.open && c.close > p.open - b && body(c) < body(p)) found.push({ name: 'Bearish Harami', type: 'bearish', confidence: 58, hint: 'Possible pause in uptrend' });

    for (const f of found) signals.push({ ...f, index: i, time: c.time, price: c.close });
  }
  return signals.sort((a, b) => b.index - a.index);
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/**
 * Analogue forecast: find historical candles that shared the current regime and
 * measure how many candles it took for price to travel a target distance.
 *
 * direction 'up'   => measure candles until close gains `thresholdPct` (reversal from a downtrend)
 * direction 'down' => measure candles until close loses `thresholdPct` (reversal from an uptrend)
 */
function analogue(candles, direction, thresholdPct, maxLookahead = 24) {
  const closes = candles.map((c) => c.close);
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const atrVals = atr(candles, 14);
  const hits = [];
  const misses = [];
  const n = candles.length;

  for (let i = 60; i < n - 1; i++) {
    const dynamicThreshold = thresholdPct;
    const inDown = ema20[i] < ema50[i] && closes[i] < ema20[i];
    const inUp = ema20[i] > ema50[i] && closes[i] > ema20[i];
    if (direction === 'up' ? !inDown : !inUp) continue;
    let found = -1;
    for (let j = i + 1; j <= Math.min(n - 1, i + maxLookahead); j++) {
      const move = (closes[j] / closes[i] - 1) * 100;
      if (direction === 'up' ? move >= dynamicThreshold : move <= -dynamicThreshold) {
        found = j - i;
        break;
      }
    }
    if (found > 0) hits.push(found);
    else misses.push(maxLookahead);
  }

  const total = hits.length + misses.length;
  const hitRate = total ? hits.length / total : 0;
  const sortedHits = [...hits].sort((a, b) => a - b);
  const median = hits.length ? percentile(sortedHits, 0.5) : NaN;
  const mean = hits.length ? hits.reduce((a, b) => a + b, 0) / hits.length : NaN;
  const fast = hits.filter((h) => h <= 3).length;
  return {
    candles: Number.isFinite(median) ? Math.round(median) : null,
    average: Number.isFinite(mean) ? +mean.toFixed(1) : null,
    probability: +(hitRate * 100).toFixed(0),
    samples: total,
    fast,
    // Typical upper bound: 75% of historical moves landed within this many
    // candles. min/max are the observed extremes inside the lookahead window.
    range: hits.length
      ? [Math.round(percentile(sortedHits, 0.25)), Math.round(percentile(sortedHits, 0.75))]
      : null,
    min: sortedHits.length ? sortedHits[0] : null,
    max: sortedHits.length ? sortedHits[sortedHits.length - 1] : null,
    misses: misses.length,
    lookahead: maxLookahead,
    fastPct: hits.length ? Math.round((fast / hits.length) * 100) : 0,
    // "Fast move" when at least half of observed hits reached the target in ≤3 candles.
    fastMove: hits.length >= 2 && fast / hits.length >= 0.5,
  };
}

/** Regime-aware reversal/candle-count forecast shown below the chart. */
export function forecast(candles, opts = {}) {
  if (!candles || candles.length < 80) {
    return {
      ready: false,
      note: 'পর্যাপ্ত ঐতিহাসিক ডাটা নেই (কমপক্ষে ৮০ ক্যান্ডেল প্রয়োজন)।',
    };
  }
  const closes = candles.map((c) => c.close);
  const last = candles[candles.length - 1];
  const ts = trendState(closes);
  const atrVals = atr(candles, 14);
  const atrPct = ((atrVals[atrVals.length - 1] ?? closes.at(-1) * 0.015) / closes.at(-1)) * 100;
  const st = supertrend(candles, 10, 3);
  const threshold = +(Math.max(0.8, Math.min(2.4, atrPct * 1.2))).toFixed(2);
  const patterns = detectPatterns(candles).slice(0, 4);
  const bullPattern = patterns.some((p) => p.type === 'bullish');
  const bearPattern = patterns.some((p) => p.type === 'bearish');

  const up = analogue(candles, 'up', threshold);
  const down = analogue(candles, 'down', threshold);

  // Bayesian-ish adjustment from the current pattern and supertrend direction.
  const stUp = st.direction[st.direction.length - 1] === 1;
  const upProb = Math.max(18, Math.min(92, Math.round(up.probability * (bullPattern ? 1.18 : 1) * (stUp ? 0.86 : 1.14))));
  const downProb = Math.max(18, Math.min(92, Math.round(down.probability * (bearPattern ? 1.18 : 1) * (stUp ? 1.14 : 0.86))));

  const confidence = Math.round(Math.max(20, Math.min(85,
    40 + Math.min(15, (up.samples + down.samples) * 0.05) + Math.abs(up.probability - down.probability) * 0.3
  )));

  const note =
    ts.trend === 'DOWNTREND'
      ? `বর্তমানে ${ts.trend}। ঐতিহাসিক অ্যানালগ অনুযায়ী নিচের দিক থেকে ঘুরে ${up.candles ?? '—'} ক্যান্ডেলের মধ্যে ${threshold}% উঠার সম্ভাবনা ${upProb}%।`
      : ts.trend === 'UPTREND'
        ? `বর্তমানে ${ts.trend}। ঐতিহাসিক অ্যানালগ অনুযায়ী ${down.candles ?? '—'} ক্যান্ডেল পর ${threshold}% নামার সম্ভাবনা ${downProb}%।`
        : `বাজার SIDEWAYS। দুই দিকেই ${threshold}% নড়াচড়ার জন্য ${up.candles ?? '—'} / ${down.candles ?? '—'} ক্যান্ডেল লাগতে পারে।`;

  const look = candles.slice(-20);
  const support = Math.min(...look.map((c) => c.low));
  const resistance = Math.max(...look.map((c) => c.high));
  const range1Pct = +atrPct.toFixed(2);
  const range5Pct = +(atrPct * Math.sqrt(5)).toFixed(2);
  const moveRange = {
    bars: [1, 5],
    up1: +(last.close * (1 + range1Pct / 100)).toFixed(2),
    down1: +(last.close * (1 - range1Pct / 100)).toFixed(2),
    up5: +(last.close * (1 + range5Pct / 100)).toFixed(2),
    down5: +(last.close * (1 - range5Pct / 100)).toFixed(2),
    pct1: range1Pct,
    pct5: range5Pct,
  };

  return {
    ready: true,
    signalTf: '1D',
    trend: ts.trend,
    trendStrength: ts.strength,
    atrPct: +atrPct.toFixed(2),
    thresholdPct: threshold,
    price: last.close,
    support: +support.toFixed(2),
    resistance: +resistance.toFixed(2),
    moveRange,
    up: { ...up, probability: upProb },
    down: { ...down, probability: downProb },
    patterns,
    supertrend: stUp ? 'BULLISH' : 'BEARISH',
    confidence,
    note,
  };
}

/** Swing-based support/resistance and automatic buy/target suggestions. */
export function tradeSetup(candles, realPrevClose = null) {
  if (!candles || candles.length < 60) return null;
  const closes = candles.map((c) => c.close);
  const last = candles[candles.length - 1];
  const lookback = candles.slice(-90);
  const atrVals = atr(candles, 14);
  const atrVal = atrVals[atrVals.length - 1] ?? last.close * 0.015;
  const rsiVal = rsi(closes, 14).at(-1) ?? 50;
  const m = macd(closes);
  const bb = bollinger(closes, 20, 2);
  const ts = trendState(closes);
  const piv = pivotPoints(last);

  const highs = lookback.map((c) => c.high).sort((a, b) => a - b);
  const lows = lookback.map((c) => c.low).sort((a, b) => a - b);
  const swingHigh = highs[Math.floor(highs.length * 0.88)];
  const swingLow = lows[Math.floor(lows.length * 0.12)];
  const e20 = ema(closes, 20).at(-1) ?? last.close;
  const fib = fibonacci(swingHigh, swingLow);
  const fib382 = fib.find((f) => f.ratio === 0.382)?.price ?? last.close;
  const fib618 = fib.find((f) => f.ratio === 0.618)?.price ?? last.close;

  const supportCandidates = [swingLow, e20, fib382, piv.s1, bb.lower.at(-1) ?? swingLow].filter((v) => v < last.close);
  const resistanceCandidates = [swingHigh, piv.r1, piv.r2, bb.upper.at(-1) ?? swingHigh].filter((v) => v > last.close);
  const support = supportCandidates.length ? Math.max(...supportCandidates) : Math.max(0.5, last.close - atrVal * 2);
  const resistance = resistanceCandidates.length ? Math.min(...resistanceCandidates) : last.close + atrVal * 3;

  const overbought = rsiVal >= 70;
  const oversold = rsiVal <= 30;
  const circuitCap = realPrevClose && realPrevClose > 0 ? +(realPrevClose * 1.1).toFixed(2) : null;
  const bullish = ts.trend === 'UPTREND' || (ts.trend === 'SIDEWAYS' && (m.histogram.at(-1) ?? 0) > 0);
  const entry = bullish ? +last.close.toFixed(2) : +Math.max(support, Math.min(last.close, fib382)).toFixed(2);
  const stopLoss = +Math.max(0.5, Math.min(entry - atrVal * 2, support - atrVal * 0.35)).toFixed(2);
  const riskPerShare = Math.max(0.05, entry - stopLoss);
  const rawTargets = [
    +Math.max(entry + riskPerShare, resistance).toFixed(2),
    +(entry + riskPerShare * 2).toFixed(2),
    +(entry + riskPerShare * 3).toFixed(2),
  ];
  const targets = [...new Set(rawTargets)].sort((a, b) => a - b);
  while (targets.length < 3) targets.push(+(targets[targets.length - 1] + riskPerShare).toFixed(2));
  const score = Math.round(
    Math.max(10, Math.min(98, 44 + (bullish ? 16 : -8) + (overbought ? -14 : rsiVal > 45 && rsiVal < 70 ? 12 : oversold ? -4 : 0) + ts.strength * 0.18 + ((m.histogram.at(-1) ?? 0) > 0 ? 10 : 0))),
  );

  return {
    signalTf: '1D',
    symbol: candles.symbol ?? undefined,
    trend: ts.trend,
    entry,
    buyZone: [+(entry - atrVal * 0.35).toFixed(2), +(entry + atrVal * 0.2).toFixed(2)],
    stopLoss,
    riskPerShare: +riskPerShare.toFixed(2),
    targets,
    circuitCap,
    targetsBeyondCircuit: circuitCap ? targets.filter((t) => t > circuitCap).length : 0,
    support: +support.toFixed(2),
    resistance: +resistance.toFixed(2),
    fib618: +fib618.toFixed(2),
    atr: +atrVal.toFixed(2),
    rsi: +rsiVal.toFixed(1),
    score,
    suggestion: !bullish
      ? 'WAIT / Sell — ট্রেন্ড নেতিবাচক, নতুন কেনা এড়িয়ে চলুন'
      : overbought
        ? 'WATCH — RSI অতিক্রয় (>৭০); pullback/confirmation অপেক্ষা করুন'
        : score >= 65
          ? 'BUY / Accumulate — ট্রেন্ড ও মোমেন্টাম ইতিবাচক'
          : 'WATCH — মোমেন্টাম দুর্বল, কনফার্মেশনের অপেক্ষা করুন',
    warnings: [
      ...(overbought ? [`RSI ${rsiVal.toFixed(1)} — অতিক্রয়; এখানে নতুন কেনা ঝুঁকিপূর্ণ`] : []),
      ...(oversold ? [`RSI ${rsiVal.toFixed(1)} — ওভারসোল্ড; ধরে পড়া ক্যান্ডেল যাচাই করুন`] : []),
      ...(ts.trend === 'DOWNTREND' ? ['EMA ট্রেন্ড DOWNTREND — MACD ইতিবাচক হলেও কেনা এড়িয়া চলুন'] : []),
      ...(resistance <= entry * 1.005 ? ['Resistance খুব কাছে — প্রথম টার্গেট সীমিত'] : []),
      ...(circuitCap && targets.some((t) => t > circuitCap) ? [`${targets.filter((t) => t > circuitCap).length}টি টার্গেট আনুমানিক ১০% সার্কিট (${circuitCap}) ছাড়িয়েছে — একদিনে পৌঁছানো কঠিন`] : []),
    ],
    reasons: [
      `EMA 20/50: ${ts.trend}`,
      `RSI(14): ${rsiVal.toFixed(1)}`,
      `MACD histogram: ${(m.histogram.at(-1) ?? 0).toFixed(2)}`,
      `ATR: ${atrVal.toFixed(2)} (${((atrVal / last.close) * 100).toFixed(1)}%)`,
    ],
  };
}

/** Directional bias shared by the next-day model and its walk-forward check. */
function directionalBias(candles) {
  const closes = candles.map((c) => c.close);
  const ts = trendState(closes);
  const stDir = supertrend(candles, 10, 3).direction.at(-1) ?? 1;
  const hist = macd(closes).histogram.at(-1) ?? 0;
  const rsiVal = rsi(closes, 14).at(-1) ?? 50;
  const base = closes.at(-4) ?? closes.at(-1);
  const mom = base ? ((closes.at(-1) / base) - 1) * 100 : 0;
  let bias = 0;
  if (ts.trend === 'UPTREND') bias += 1.2;
  else if (ts.trend === 'DOWNTREND') bias -= 0.6;
  bias += stDir === 1 ? 1 : -0.6;
  bias += hist > 0 ? 1 : hist < 0 ? -0.6 : 0;
  bias += mom > 0.35 ? 1 : mom < -0.35 ? -0.6 : 0;
  bias += rsiVal > 68 ? -0.4 : rsiVal < 32 ? 0.5 : 0;
  // Keep the forward signal consistent with the trend shown on the chart.
  if (ts.trend === 'UPTREND') bias = Math.max(1.05, bias);
  else if (ts.trend === 'DOWNTREND') bias = Math.min(-1.05, bias);
  return bias;
}

/** Walk-forward accuracy of the exact direction rule used by nextDayOutlook(). */
export function signalAccuracy(candles, limit = 60) {
  const real = (candles || []).filter((c) => c && !c.modelled && !c.provisional && c.close > 0);
  const usingReal = real.length >= 80;
  // Self-check must never report an accuracy score from simulated warm-up bars.
  if (!usingReal) {
    return {
      ready: false, samples: 0, source: 'modelled', realBars: real.length,
      note: `আসল DSE দৈনিক OHLC এখন ${real.length} দিন (৮০+ দিনে সেল্ফ-চেক চালু); মডেল করা ওয়ার্ম-আপে সিগন্যাল যাচাই করা হয় না।`,
    };
  }
  const series = real;
  const minNeed = 80;
  const start = usingReal ? 55 : 70;
  const results = [];
  for (let i = start; i < series.length - 1; i++) {
    const bias = directionalBias(series.slice(0, i + 1));
    if (Math.abs(bias) < 1) continue;
    const signal = bias > 0 ? 'UP' : 'DOWN';
    const cur = series[i].close;
    const next = series[i + 1].close;
    if (next === cur) continue;
    results.push({ signal, hit: (next > cur ? 'UP' : 'DOWN') === signal, next, cur });
  }
  const recent = results.slice(-limit);
  const up = recent.filter((r) => r.signal === 'UP');
  const down = recent.filter((r) => r.signal === 'DOWN');
  const rate = (arr) => (arr.length ? Math.round((arr.filter((r) => r.hit).length / arr.length) * 100) : 0);
  return {
    ready: true,
    window: limit,
    samples: recent.length,
    overall: rate(recent),
    baseRate: rate(recent.map((r) => ({ ...r, hit: r.next > r.cur }))),
    up: { samples: up.length, accuracy: rate(up) },
    down: { samples: down.length, accuracy: rate(down) },
    source: usingReal ? 'real' : 'modelled',
    note: usingReal
      ? 'আসল DSE দৈনিক OHLC (প্রভিশনাল বাদে) সিরিজে একই নিয়মের ওয়াক-ফরোয়ার্ড চেক; ভবিষ্যৎ গ্যারান্টি নয়।'
      : 'মডেল করা দৈনিক সিরিজে একই নিয়মের ওয়াক-ফরোয়ার্ড চেক; DSE পুরনো OHLC দেয় না।',
  };
}

/** Indicative next-session OHLC and direction, anchored to the live last close. */
export function nextDayOutlook(candles, fc = forecast(candles), acc = signalAccuracy(candles), realPrevClose = null) {
  if (!candles || candles.length < 60) {
    return { ready: false, note: 'পরবর্তী দিনের হিসাবের জন্য কমপক্ষে ৬০ ক্যান্ডেল প্রয়োজন।' };
  }
  const last = candles.at(-1);
  const prevClose = last.close;
  const refClose = realPrevClose && realPrevClose > 0 ? realPrevClose : prevClose;
  const atrVal = atr(candles, 14).at(-1) || prevClose * 0.012;
  const atrPct = (atrVal / prevClose) * 100;
  const upProb = fc?.up?.probability ?? 50;
  const downProb = fc?.down?.probability ?? 50;
  const bias = directionalBias(candles);
  const neutral = Math.abs(bias) < 1;
  const direction = neutral ? (upProb >= downProb ? 'UP' : 'DOWN') : (bias > 0 ? 'UP' : 'DOWN');
  const strength = Math.min(1, neutral ? Math.abs(upProb - downProb) / 60 : Math.abs(bias) / 5);
  const sufficient = !!acc?.ready && acc.samples >= 40 && (acc.up?.samples ?? 0) >= 8 && (acc.down?.samples ?? 0) >= 8;
  const lift = sufficient ? acc.overall - (acc.baseRate ?? 50) : 0;
  const sePct = Math.sqrt(0.25 / Math.max(1, acc?.samples ?? 1)) * 100;
  const significant = sufficient && lift >= Math.max(6, sePct);
  const probabilitySignal = upProb - downProb;
  const conflicted = Math.abs(probabilitySignal) >= 3 && Math.sign(bias) !== Math.sign(probabilitySignal);
  const reliable = significant && !neutral && !conflicted;
  const reliability = reliable ? 1 : 0.72;
  const movePct = Math.max(0.2, Math.min(atrPct * 1.1, atrPct * (0.42 + strength * 0.58))) * reliability;
  const gapPct = Math.max(0.04, Math.min(atrPct * 0.3, atrPct * (0.1 + strength * 0.16))) * (direction === 'UP' ? 1 : -1);
  const r2 = (v) => +Math.max(0.01, v).toFixed(2);
  const open = r2(prevClose * (1 + gapPct / 100));
  const close = r2(open * (1 + (direction === 'UP' ? movePct : -movePct) / 100));
  const wick = atrVal * (0.22 + strength * 0.18);
  const high = r2(Math.max(open, close) + wick);
  const low = r2(Math.max(0.01, Math.min(open, close) - wick));
  const confidence = Math.round(Math.max(30, Math.min(92, (fc?.confidence ?? 55) * 0.42 + strength * 24 + Math.max(0, lift) * 0.12 + Math.abs(upProb - downProb) * 0.12 + (conflicted ? -8 : 0))));
  return {
    ready: true,
    signalTf: '1D',
    symbol: candles.symbol,
    anchorPrice: r2(prevClose),
    realPrevClose: realPrevClose ? r2(realPrevClose) : null,
    open,
    high,
    low,
    close,
    direction,
    directionLabel: direction === 'UP' ? 'উপরে' : 'নিচে',
    changePct: +(((close - prevClose) / prevClose) * 100).toFixed(2),
    rangePct: +(((high - low) / prevClose) * 100).toFixed(2),
    atr: +atrVal.toFixed(2),
    atrPct: +atrPct.toFixed(2),
    bias: +bias.toFixed(2),
    neutral,
    confidence,
    reliable,
    conflicted,
    insufficientClasses: !sufficient,
    liftPct: sufficient ? lift : 0,
    upProbability: upProb,
    downProbability: downProb,
    accuracy: acc ?? { ready: false, samples: 0 },
    note: 'ঐতিহাসিক প্যাটার্ন, ATR ও ট্রেন্ড থেকে হিসাব করা অনুমান—ভবিষ্যতের দামের গ্যারান্টি নয়।',
  };
}

/** Treemap-style sector ranking helper. */
export function rankByScore(items) {
  return [...items].sort((a, b) => b.score - a.score);
}
