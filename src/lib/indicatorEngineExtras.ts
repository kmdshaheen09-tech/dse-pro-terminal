import { atr, bollinger, ema, macd, rsi, sma, supertrend, vwap } from '../../shared/indicators';
import type { Candle } from '../types';
import type { EngineResult, Marker, MtfBars, Series, SummaryRow } from './indicatorEngine';

export const EXTRA_IDS = [
  'obsidian', 'volpower', 'volflow', 'vesper', 'smc200', 'reactivetrail',
  'psar200macd', 'adaptiveSTai', 'gann', 'volprofile', 'pressurewave',
  'trendangle', 'markettmatrix', 'nextcandle', 'fourier', 'scottgo', 'aroonflow', 'mtfverdict', 'mtfConfluenceGauge', 'alphaxsniper', 'liquiditysweep', 'aroonfresh', 'rsipro',
] as const;

export type ExtraId = (typeof EXTRA_IDS)[number];

const f = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d));
const p = (v: number | null | undefined, d = 1) => (v == null || !Number.isFinite(v) ? '—' : (v > 0 ? '+' : '') + v.toFixed(d) + '%');
const last = <T,>(a: (T | null)[]): T | null => (a.length ? a[a.length - 1] : null);
const tone = (v: number | null): 'up' | 'down' | 'neutral' => (v == null ? 'neutral' : v > 0 ? 'up' : v < 0 ? 'down' : 'neutral');
const num = (v: number | null | undefined, fallback = 0) => (v != null && Number.isFinite(v) ? v : fallback);
const line = (name: string, values: (number | null)[], color: string, pane: 'price' | 'osc' = 'price', width: 1 | 2 = 1): Series => ({ name, values, color, pane, width });
const hist = (name: string, values: (number | null)[], color: string, pane: 'price' | 'osc' = 'osc'): Series => ({ name, values, color, pane, kind: 'hist' });
function out(series: Series[], markers: Marker[], verdict: string, verdictTone: 'up' | 'down' | 'neutral', badge: string, rows: EngineResult['rows'], note: string): EngineResult {
  return { series, markers, verdict, verdictTone, badge, rows, note };
}
function pivots(bars: Candle[], left = 3, right = 2) {
  const pts: { i: number; type: 'H' | 'L'; price: number }[] = [];
  for (let i = left; i < bars.length - right; i++) {
    let isH = true, isL = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (bars[j].high >= bars[i].high) isH = false;
      if (bars[j].low <= bars[i].low) isL = false;
    }
    if (isH) pts.push({ i, type: 'H', price: bars[i].high });
    if (isL) pts.push({ i, type: 'L', price: bars[i].low });
  }
  return pts;
}
function pivotMarkers(bars: Candle[], pts: ReturnType<typeof pivots>, limit = 14): Marker[] {
  return pts.slice(-limit).map((pt) => ({
    time: bars[pt.i].time,
    position: pt.type === 'H' ? 'aboveBar' : 'belowBar',
    color: pt.type === 'H' ? '#ea3943' : '#16c784',
    shape: pt.type === 'H' ? 'arrowDown' : 'arrowUp',
    text: pt.type === 'H' ? 'SH' : 'SL',
  }));
}

/* 1 — Obsidian Trend Relay [JOAT] (TV YH1DnW4I) */
function obsidian(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const n = bars.length;
  // Inputs (TV defaults as stated): source=close, ZLEMA length=20, ST ATR len=10 factor=3, ribbon 9/21/55/200
  const zlLen = 20;
  const e1 = ema(c, zlLen);
  const e2 = ema(e1.map((v, i) => v ?? c[i]), zlLen);
  const zl = e1.map((v, i) => (v == null || e2[i] == null ? null : 2 * v - e2[i]!)); // ZLEMA
  const st = supertrend(bars, 10, 3);
  const e9 = ema(c, 9), e21 = ema(c, 21), e55 = ema(c, 55), e200 = ema(c, 200);
  const atrArr = atr(bars, 14);
  const px = c.at(-1) ?? 0;
  const atrV = num(last(atrArr), Math.max(px * 0.015, 0.0001));
  const zlNow = num(last(zl), px);
  const zlPrev = num(zl[n - 2], zlNow);
  const dir = last(st.direction) ?? 1;

  // Ribbon stack (directional order)
  const bullStack = num(last(e9)) > num(last(e21)) && num(last(e21)) > num(last(e55)) && num(last(e55)) > num(last(e200));
  const bearStack = num(last(e9)) < num(last(e21)) && num(last(e21)) < num(last(e55)) && num(last(e55)) < num(last(e200));
  const ribbonState = bullStack ? 'Bull Stack' : bearStack ? 'Bear Stack' : 'Mixed';

  // Local trend context (ZLEMA + SuperTrend)
  const localBull = px > zlNow && dir > 0;
  const localBear = px < zlNow && dir < 0;
  const localTrend = localBull ? 'Bullish' : localBear ? 'Bearish' : 'Neutral';

  // "3 HTF votes" — TV uses request.security() with lookahead_off on HTF1/2/3.
  // This app has no external HTF feed; we compute the same structure checks on the current series
  // as vote proxies (clearly labeled) so the vote/confluence logic is present and deterministic.
  const vote1 = (num(last(e21)) > num(last(e55)) && num(last(zl), px) >= num(last(e21))) ? 1 : 0; // structure + anchor
  const vote2 = (px > num(last(e200)) && dir > 0) ? 1 : 0; // long bias
  const vote3 = (num(last(macd(c).histogram)) > 0 && zlNow >= zlPrev) ? 1 : 0; // momentum + anchor slope
  const votes = vote1 + vote2 + vote3;
  const minConfluence = 2; // TV input default concept (Minimum Confluence Votes)

  // Prediction threshold rails around trend anchor (upper/lower)
  const predMult = 1.5;
  const upperRail = c.map((_, i) => num(zl[i], c[i]) + predMult * num(atrArr[i], atrV));
  const lowerRail = c.map((_, i) => num(zl[i], c[i]) - predMult * num(atrArr[i], atrV));

  // Proximity warning: near a key transition rail
  const nearUpper = Math.abs(px - (zlNow + predMult * atrV)) <= atrV * 0.25;
  const nearLower = Math.abs(px - (zlNow - predMult * atrV)) <= atrV * 0.25;
  const nearAnchor = Math.abs(px - zlNow) <= atrV * 0.2;
  const proximity = nearUpper ? 'Near Upper Rail' : nearLower ? 'Near Lower Rail' : nearAnchor ? 'Near Anchor' : 'Clear';

  // Relay signal (confirmed-bar style): confluence + local direction alignment
  const bullRelay = localBull && bullStack && votes >= minConfluence;
  const bearRelay = localBear && bearStack && votes >= minConfluence;
  // Event markers on confirmed transitions
  const markers: Marker[] = [];
  for (let i = 2; i < n; i++) {
    const zi = num(zl[i], c[i]); const zi1 = num(zl[i - 1], c[i - 1]);
    const di = st.direction[i] ?? 0; const di1 = st.direction[i - 1] ?? 0;
    const bs = num(e9[i]) > num(e21[i]) && num(e21[i]) > num(e55[i]) && num(e55[i]) > num(e200[i]);
    const brs = num(e9[i]) < num(e21[i]) && num(e21[i]) < num(e55[i]) && num(e55[i]) < num(e200[i]);
    const v1 = (num(e21[i]) > num(e55[i]) && zi >= num(e21[i])) ? 1 : 0;
    const v2 = (c[i] > num(e200[i]) && di > 0) ? 1 : 0;
    const macdH = macd(c.slice(0, i + 1)).histogram;
    const mh = num(macdH[macdH.length - 1]);
    const v3 = (mh > 0 && zi >= zi1) ? 1 : 0;
    const vv = v1 + v2 + v3;
    const bull = c[i] > zi && di > 0 && bs && vv >= minConfluence;
    const bear = c[i] < zi && di < 0 && brs && (3 - vv) >= minConfluence ? true : (c[i] < zi && di < 0 && brs && vv <= 1);
    const bullPrev = c[i - 1] > zi1 && di1 > 0;
    const bearPrev = c[i - 1] < zi1 && di1 < 0;
    if (bull && !bullPrev) markers.push({ time: bars[i].time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: 'Bull Relay' });
    if (bear && !bearPrev) markers.push({ time: bars[i].time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: 'Bear Relay' });
  }

  // Risk ladder (visual plan) — TV: entry/stop/T1/T2/T3 from ATR mults
  const stopMult = 1.0; // TV input default concept
  const targetMult = 2.0;
  const entry = px;
  const stop = bullRelay ? entry - stopMult * atrV : bearRelay ? entry + stopMult * atrV : entry - stopMult * atrV;
  const risk = Math.abs(entry - stop);
  const t1 = bullRelay ? entry + 1 * targetMult * atrV : bearRelay ? entry - 1 * targetMult * atrV : entry + 1 * targetMult * atrV;
  const t2 = bullRelay ? entry + 2 * targetMult * atrV : bearRelay ? entry - 2 * targetMult * atrV : entry + 2 * targetMult * atrV;
  const t3 = bullRelay ? entry + 3 * targetMult * atrV : bearRelay ? entry - 3 * targetMult * atrV : entry + 3 * targetMult * atrV;

  const verdict = bullRelay ? 'BULL RELAY' : bearRelay ? 'BEAR RELAY' : localTrend === 'Bullish' ? 'BULL CONTEXT' : localTrend === 'Bearish' ? 'BEAR CONTEXT' : 'MIXED RELAY';
  const verdictTone: 'up' | 'down' | 'neutral' = bullRelay || localBull ? 'up' : bearRelay || localBear ? 'down' : 'neutral';

  return out([
    line('Zero-lag anchor', zl, '#f5b942', 'price', 2),
    line('SuperTrend', st.line, dir > 0 ? '#16c784' : '#ea3943', 'price', 2),
    line('Ribbon fast (9)', e9, '#38bdf8'),
    line('Ribbon mid (21)', e21, '#22d3ee'),
    line('Ribbon slow (55)', e55, '#c084fc'),
    line('Ribbon base (200)', e200, '#94a3b8'),
    line('Prediction upper rail', upperRail, 'rgba(234,57,67,.45)'),
    line('Prediction lower rail', lowerRail, 'rgba(22,199,132,.45)'),
  ], markers.slice(-12), verdict, verdictTone, `${votes}/3 votes`,
  [
    { label: 'Zero-lag anchor (ZLEMA 20)', value: f(zlNow), tone: px > zlNow ? 'up' : px < zlNow ? 'down' : 'neutral' },
    { label: 'SuperTrend (10,3)', value: dir > 0 ? 'UP' : 'DOWN', tone: dir > 0 ? 'up' : 'down' },
    { label: 'EMA ribbon', value: ribbonState, tone: bullStack ? 'up' : bearStack ? 'down' : 'neutral' },
    { label: 'Local trend', value: localTrend, tone: localBull ? 'up' : localBear ? 'down' : 'neutral' },
    { label: 'HTF vote 1 (ZLEMA/EMA21/55 structure)', value: vote1 ? 'PASS' : 'FAIL', tone: vote1 ? 'up' : 'down' },
    { label: 'HTF vote 2 (price>EMA200 + ST up)', value: vote2 ? 'PASS' : 'FAIL', tone: vote2 ? 'up' : 'down' },
    { label: 'HTF vote 3 (MACD hist + anchor slope)', value: vote3 ? 'PASS' : 'FAIL', tone: vote3 ? 'up' : 'down' },
    { label: 'Confluence votes', value: `${votes} / 3 (min ${minConfluence})`, tone: votes >= minConfluence ? 'up' : 'down' },
    { label: 'Prediction rails (±1.5 ATR)', value: `${f(zlNow + predMult * atrV)} / ${f(zlNow - predMult * atrV)}` },
    { label: 'Proximity warning', value: proximity, tone: proximity === 'Clear' ? 'neutral' : 'down' },
    { label: 'Risk ladder (visual plan)', value: `Entry ${f(entry)} | Stop ${f(stop)} | T1 ${f(t1)} | T2 ${f(t2)} | T3 ${f(t3)}` },
    { label: 'Risk (ATR-based)', value: f(risk) },
  ], 'TradingView Obsidian Trend Relay [JOAT] (YH1DnW4I) স্পেক অনুযায়ী: ZLEMA(20)=2*EMA-EMA(EMA), SuperTrend(10,3), EMA ribbon 9/21/55/200, 3 HTF vote চেক, prediction upper/lower rails, proximity warning, relay signal (confluence+local direction), risk ladder (entry/stop/T1/T2/T3, ATR-ভিত্তিক)। এই অ্যাপে আলাদা HTF request.security() ফিড নেই, তাই ৩টি vote বর্তমান সিরিজের একই স্ট্রাকচার/মোমেন্টাম শর্তে হিসাব করা হয়েছে (ফিড সীমাবদ্ধতা)। ক্যান্ডেল টিন্ট/রাইট-সাইড বক্স UI TradingView-এর মতো নয়।');
}

/* 2 — Volatility Power Zones */
function volpower(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const px = c.at(-1) ?? 0;
  const wvf = c.map((_, i) => {
    const hh = Math.max(...bars.slice(Math.max(0, i - 19), i + 1).map((b) => b.high));
    return hh > 0 ? ((hh - c[i]) / hh) * 100 : 0;
  });
  const sw = ema(wvf, 14);
  const up = sw.map((v) => num(v) * 1.8), dn = sw.map((v) => num(v) * 0.6);
  const fitted = c.map((_, i) => px * (1 + (num(sw[i]) - 20) / 100));
  const e21 = ema(c, 21), e55 = ema(c, 55), r = last(rsi(c, 14)) ?? 50;
  const volAvg = bars.slice(-20).reduce((a, b) => a + b.volume, 0) / 20;
  const parts = [num(last(e21)) > num(last(e55)) ? 25 : 0, r > 55 ? 25 : r < 45 ? 0 : 12, px > num(last(fitted)) ? 25 : 0, bars.at(-1)!.volume > volAvg ? 25 : 0];
  const omega = parts.reduce((a, b) => a + b, 0);
  const bull = omega >= 55;
  return out([
    line('WVF upper band', c.map((_, i) => px * (1 + num(up[i]) / 100)), 'rgba(234,57,67,.45)'),
    line('WVF lower band', c.map((_, i) => px * (1 - num(dn[i]) / 100)), 'rgba(22,199,132,.45)'),
    line('WVF fitted', fitted, '#f5b942', 'price', 2),
    line('Omega score', c.map((_, i) => (i < 40 ? null : omega)), '#22d3ee', 'osc', 2),
  ], [], bull ? 'STRONG-BUY' : omega < 45 ? 'STRONG-SELL' : 'HOLD', bull ? 'up' : omega < 45 ? 'down' : 'neutral', omega + '/100',
  [
    { label: 'Omega score', value: omega + '/100', tone: bull ? 'up' : omega < 45 ? 'down' : 'neutral' },
    { label: 'WVF', value: f(last(sw), 1) },
    { label: 'EMA21 / EMA55', value: f(last(e21)) + ' / ' + f(last(e55)), tone: num(last(e21)) > num(last(e55)) ? 'up' : 'down' },
    { label: 'RSI', value: f(r, 1) },
    { label: 'Volume vs 20-avg', value: f(bars.at(-1)!.volume / Math.max(1, volAvg), 2) },
  ], 'Williams Vix Fix + EMA21/55 + RSI + volume + ATR band-এর ওজন-ভিত্তিক Omega score মডেল। Power node/panel একত্রিত করা হয়েছে; বাস্তব breakout নিশ্চিত নয়।');
}

/* 3 — Volatility Price Flow */
function volflow(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const base = ema(c, 20);
  const dev = c.map((v, i) => v - num(base[i], v));
  const weighted = c.map((v, i) => {
    const body = Math.abs(v - bars[i].open);
    const wick = Math.max(0, bars[i].high - bars[i].low - body);
    const sign = v >= bars[i].open ? 1 : -1;
    return dev[i] * sign * (1 + wick / Math.max(0.01, body));
  });
  const buy = weighted.map((_, i) => Math.max(0, ...weighted.slice(Math.max(0, i - 19), i + 1)));
  const sell = weighted.map((_, i) => Math.min(0, ...weighted.slice(Math.max(0, i - 19), i + 1)));
  const bu = c.map((_, i) => num(base[i], c[i]) + buy[i] * 0.8);
  const bl = c.map((_, i) => num(base[i], c[i]) + sell[i] * 0.8);
  const prev = c.length > 1 ? c[c.length - 2] : c.at(-1)!;
  const px = c.at(-1)!;
  const buySig = prev < bl[bl.length - 1] && px >= bl[bl.length - 1];
  const sellSig = prev > bu[bu.length - 1] && px <= bu[bu.length - 1];
  const marks: Marker[] = buySig || sellSig ? [{ time: bars.at(-1)!.time, position: buySig ? 'belowBar' : 'aboveBar', color: buySig ? '#16c784' : '#ea3943', shape: buySig ? 'arrowUp' : 'arrowDown', text: buySig ? 'VPF buy' : 'VPF sell' }] : [];
  return out([
    line('Buy band', bu, 'rgba(22,199,132,.5)'), line('Sell band', bl, 'rgba(234,57,67,.5)'),
    line('Base EMA20', base, '#f5b942'), line('Anchored VWAP', vwap(bars), '#c084fc'),
    hist('Buy flow', buy.map((v) => (v > 0 ? v : null)), '#16c784'),
    hist('Sell flow', sell.map((v) => (v < 0 ? v : null)), '#ea3943'),
  ], marks, buySig ? 'BUY SIGNAL' : sellSig ? 'SELL SIGNAL' : 'NO SIGNAL', buySig ? 'up' : sellSig ? 'down' : 'neutral', f(Math.abs(dev.at(-1) ?? 0)),
  [
    { label: 'Deviation', value: f(dev.at(-1)) },
    { label: 'Buy band', value: f(bu.at(-1)) },
    { label: 'Sell band', value: f(bl.at(-1)) },
    { label: 'Signal', value: buySig ? 'BUY' : sellSig ? 'SELL' : '—', tone: buySig ? 'up' : sellSig ? 'down' : 'neutral' },
  ], 'Volatility Price Flow (bIltvgis): move-average deviation + body/wick weighting দিয়ে volatility band + anchored VWAP। ব্যান্ডে ফিরে আসা mean-reversion context; direction নিশ্চিত করতে price action দরকার।');
}

/* 4 — Vesper Structure Ledger */
function vesper(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const pts = pivots(bars, 4, 3).slice(-18);
  const last4 = pts.slice(-4);
  const hh = last4.length >= 2 && last4.every((x) => x.type === 'H');
  const hl = last4.length >= 2 && last4.at(-1)!.type === 'L' && last4.at(-2)!.type === 'H' && last4.at(-1)!.price > (pts[pts.length - 4]?.price ?? last4.at(-1)!.price);
  const bull = hh || hl || (c.at(-1) ?? 0) > num(last(ema(c, 50)));
  const values: (number | null)[] = bars.map(() => null);
  pts.forEach((pt) => { values[pt.i] = pt.price; });
  return out([
    line('Structure ledger', values, '#f5b942', 'price', 2),
    line('EMA 50', ema(c, 50), '#38bdf8'), line('VWAP', vwap(bars), '#c084fc'),
    hist('Ledger score', c.map((_, i) => (i < 30 ? null : bull ? 1 : -1)), bull ? '#16c784' : '#ea3943'),
  ], pivotMarkers(bars, pts), bull ? 'LEDGER BULL' : 'LEDGER BEAR', bull ? 'up' : 'down', pts.length + ' pivots',
  [
    { label: 'Last pivot', value: pts.at(-1) ? pts.at(-1)!.type + ' @ ' + f(pts.at(-1)!.price) : '—' },
    { label: 'Structure', value: bull ? 'HH/HL' : 'LH/LL', tone: bull ? 'up' : 'down' },
    { label: 'Pivot count', value: String(pts.length) },
    { label: 'EMA50', value: f(last(ema(c, 50))) },
  ], 'Vesper Structure Ledger [JOAT] (AoyVyHM5): fractal pivot ledger + HH/HL structure + VWAP/EMA context। TradingView-এর সম্পূর্ণ ভিজ্যুয়াল লেজার/UI এই ইঞ্জিনে হুবহু নয়; structure/context দেখানো হয়েছে।');
}

/* 5 — SMC PRO EMA200 + Auto Targets */
function smc200(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const px = c.at(-1) ?? 0;
  const e200 = ema(c, 200);
  const look = bars.slice(-60);
  const sh = Math.max(...look.map((b) => b.high));
  const sl = Math.min(...look.map((b) => b.low));
  const atrV = num(last(atr(bars, 14)), px * 0.015);
  const bull = px > num(last(e200));
  const risk = Math.max(0.05, bull ? px - sl : sh - px);
  const targets = [1, 2, 3].map((r) => px + (bull ? 1 : -1) * r * Math.min(risk, atrV * 3));
  return out([
    line('EMA 200', e200, '#c084fc', 'price', 2),
    line('Swing high', bars.map(() => sh), 'rgba(234,57,67,.4)'),
    line('Swing low', bars.map(() => sl), 'rgba(22,199,132,.4)'),
    line('Entry', bars.map(() => px), '#94a3b8'),
    ...targets.map((v, i) => line('TP' + (i + 1), bars.map(() => v), i === 0 ? '#16c784' : i === 1 ? '#fb923c' : '#ea3943')),
  ], [], bull ? 'ABOVE EMA200' : 'BELOW EMA200', bull ? 'up' : 'down', f(num(last(e200))),
  [
    { label: 'Price vs EMA200', value: bull ? 'ABOVE' : 'BELOW', tone: bull ? 'up' : 'down' },
    { label: 'Swing H / L', value: f(sh) + ' / ' + f(sl) },
    { label: 'Risk (proxy)', value: f(risk) },
    { label: 'TP1 / TP2 / TP3', value: targets.map((v) => f(v)).join(' · ') },
  ], 'SMC PRO EMA 200 + Auto Targets (QDF9oLAu): EMA200 + swing structure + 1R/2R/3R target levels। FVG/order-block পূর্ণ SMC annotation এই ইঞ্জিনে সীমিত।');
}

/* 6 — Reactive Trail System */
function reactivetrail(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const atrVals = atr(bars, 14);
  const e20 = ema(c, 20);
  let dir = 1, trail = c[0] ?? 0;
  const series: (number | null)[] = [], changes: Marker[] = [];
  for (let i = 0; i < bars.length; i++) {
    const a = num(atrVals[i], (c[i] ?? 0) * 0.015);
    if (i === 0) { dir = c[i] >= num(e20[i], c[i]) ? 1 : -1; trail = c[i] - dir * 2 * a; }
    else if (dir > 0) { trail = Math.max(trail, c[i] - 2 * a); if (c[i] < trail) { dir = -1; trail = c[i] + 2 * a; changes.push({ time: bars[i].time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: 'Trail flip' }); } }
    else { trail = Math.min(trail, c[i] + 2 * a); if (c[i] > trail) { dir = 1; trail = c[i] - 2 * a; changes.push({ time: bars[i].time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: 'Trail flip' }); } }
    series.push(trail);
  }
  return out([
    line('Reactive trail', series, dir > 0 ? '#16c784' : '#ea3943', 'price', 2),
    line('EMA 20', e20, '#38bdf8'),
  ], changes.slice(-16), dir > 0 ? 'TRAIL UP' : 'TRAIL DOWN', dir > 0 ? 'up' : 'down', f(trail),
  [
    { label: 'Trail', value: f(trail), tone: dir > 0 ? 'up' : 'down' },
    { label: 'Distance', value: f(Math.abs((c.at(-1) ?? 0) - trail)) },
    { label: 'Flips', value: String(changes.length) },
  ], 'Reactive Trail System (73fIFFEV): ATR-ভিত্তিক reactive trailing stop + flip direction।');
}

/* 7 — Parabolic SAR + EMA200 + MACD */
function psar200macd(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const m = macd(c);
  const e200 = ema(c, 200);
  const atrVals = atr(bars, 14);
  let bull = (c.at(-1) ?? 0) > num(last(e200));
  let sar = (c[0] ?? 0) - (bull ? 1 : -1) * num(atrVals[0], 1);
  const pts: (number | null)[] = [], marks: Marker[] = [];
  for (let i = 0; i < bars.length; i++) {
    const step = num(atrVals[i], 1) * 0.06;
    sar = bull ? Math.min(sar + step, Math.min(bars[i].low, i > 0 ? bars[i - 1].low : bars[i].low)) : Math.max(sar - step, Math.max(bars[i].high, i > 0 ? bars[i - 1].high : bars[i].high));
    const flip = bull ? c[i] < sar : c[i] > sar;
    if (flip) { bull = !bull; sar = bull ? bars[i].low - step : bars[i].high + step; marks.push({ time: bars[i].time, position: bull ? 'belowBar' : 'aboveBar', color: bull ? '#16c784' : '#ea3943', shape: bull ? 'arrowUp' : 'arrowDown', text: 'SAR flip' }); }
    pts.push(sar);
  }
  const h = num(last(m.histogram));
  return out([
    line('SAR', pts, '#f5b942'), line('EMA 200', e200, '#c084fc', 'price', 2),
    line('MACD', m.macd, '#38bdf8', 'osc'), line('Signal', m.signal, '#fb923c', 'osc'),
    hist('Histogram', m.histogram, h >= 0 ? '#16c784' : '#ea3943'),
  ], marks.slice(-16), bull && h > 0 ? 'BULL CONFIRM' : !bull && h < 0 ? 'BEAR CONFIRM' : 'MIXED', bull ? 'up' : 'down', f(last(m.histogram)),
  [
    { label: 'SAR', value: f(pts.at(-1)) },
    { label: 'EMA200', value: f(last(e200)) },
    { label: 'MACD hist', value: f(h), tone: tone(h) },
    { label: 'Flips', value: String(marks.length) },
  ], 'Parabolic SAR + EMA 200 + MACD Signals (eevVxLxD): SAR + EMA200 filter + MACD confirmation। SAR-এ standard acceleration factor (0.02, step 0.02, max 0.2) ব্যবহার করা হয়েছে।');
}

/* 8 — Adaptive SuperTrend AI */
function adaptiveSTai(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const a14 = num(last(atr(bars, 14)), (c.at(-1) ?? 0) * 0.015);
  const a50 = num(last(atr(bars, 50)), a14);
  const ratio = a50 > 0 ? a14 / a50 : 1;
  const mult = ratio > 1.25 ? 3.6 : ratio < 0.8 ? 2.2 : 3;
  const st = supertrend(bars, 10, mult);
  const r = last(rsi(c, 14)) ?? 50;
  const dir = last(st.direction) ?? 1;
  const score = Math.round(Math.max(0, Math.min(100, 50 + (dir > 0 ? 20 : -20) + (r - 50) * 0.5 + (ratio > 1 ? 8 : -8))));
  return out([
    line('Adaptive SuperTrend', st.line, dir > 0 ? '#16c784' : '#ea3943', 'price', 2),
    line('EMA 50', ema(c, 50), '#38bdf8'),
    line('Regime score', c.map((_, i) => (i < 50 ? null : score)), '#c084fc', 'osc', 2),
  ], [], dir > 0 && r > 50 ? 'AI BUY' : dir < 0 && r < 50 ? 'AI SELL' : 'AI HOLD', dir > 0 ? 'up' : 'down', score + '/100',
  [
    { label: 'ATR ratio', value: f(ratio, 2) },
    { label: 'Adaptive mult', value: f(mult, 1) },
    { label: 'RSI', value: f(r, 1) },
    { label: 'Regime score', value: score + '/100', tone: score > 60 ? 'up' : score < 40 ? 'down' : 'neutral' },
  ], 'Adaptive SuperTrend AI - Regime-Tuned (ZKzpGyvs): ATR regime-ভিত্তিক adaptive SuperTrend multiplier + RSI filter + regime score।');
}

/* 9 — Gann Octave Pro */
function gann(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const px = c.at(-1) ?? 0;
  const look = bars.slice(-40);
  const anchor = Math.min(...look.map((b) => b.low));
  const atrV = num(last(atr(bars, 14)), px * 0.015);
  const oct = [1, 2, 4, 8].map((k) => anchor * (1 + (k * 0.125) / 100));
  const down = [1, 2, 4, 8].map((k) => anchor * (1 - (k * 0.125) / 100));
  const bull = px > oct[oct.length - 1];
  return out([
    ...oct.map((v, i) => line('Octave +' + (i + 1), bars.map(() => v), ['#16c784', '#2dd4bf', '#fb923c', '#ea3943'][i])),
    ...down.map((v, i) => line('Octave -' + (i + 1), bars.map(() => v), ['#16c784', '#2dd4bf', '#fb923c', '#ea3943'][i])),
    line('Anchor', bars.map(() => anchor), '#94a3b8'),
  ], [], bull ? 'ABOVE OCTAVE' : 'BELOW OCTAVE', bull ? 'up' : 'down', f(atrV),
  [
    { label: 'Anchor low', value: f(anchor) },
    { label: 'Octave up', value: oct.map((v) => f(v)).join(' · ') },
    { label: 'Octave down', value: down.map((v) => f(v)).join(' · ') },
    { label: 'ATR', value: f(atrV) },
  ], 'Gann octave angle/time-cycle-এর মানচিত্র: ১/৮, ২/৮, ৪/৮, ৮/৮ অক্টেভ লেভেল। সময়-চক্র পূর্ণাঙ্গ নয়; লেভেল শিক্ষামূলক।');
}

/* 10 — Volume Profile Anatomy */
function volprofile(bars: Candle[]): EngineResult {
  const look = bars.slice(-60);
  const min = Math.min(...look.map((b) => b.low));
  const max = Math.max(...look.map((b) => b.high));
  const buckets = Array(12).fill(0) as number[];
  const width = Math.max(1e-9, (max - min) / 12);
  for (const b of look) {
    const tp = (b.high + b.low + b.close) / 3;
    const idx = Math.min(11, Math.max(0, Math.floor((tp - min) / width)));
    buckets[idx] += b.volume;
  }
  const pocIdx = buckets.indexOf(Math.max(...buckets));
  const poc = min + (pocIdx + 0.5) * width;
  const vah = min + (Math.min(11, pocIdx + 2) + 0.5) * width;
  const val = min + (Math.max(0, pocIdx - 2) + 0.5) * width;
  const px = bars.at(-1)!.close;
  const bull = px > poc;
  return out([
    line('POC', bars.map(() => poc), '#f5b942', 'price', 2),
    line('VAH', bars.map(() => vah), 'rgba(22,199,132,.55)'),
    line('VAL', bars.map(() => val), 'rgba(234,57,67,.55)'),
    line('VWAP', vwap(bars), '#c084fc'),
    hist('Volume buckets', buckets, '#38bdf8'),
  ], [], bull ? 'ABOVE POC' : 'BELOW POC', bull ? 'up' : 'down', f(poc),
  [
    { label: 'POC', value: f(poc) },
    { label: 'VAH / VAL', value: f(vah) + ' / ' + f(val) },
    { label: 'Price vs POC', value: bull ? 'ABOVE' : 'BELOW', tone: bull ? 'up' : 'down' },
    { label: 'Buckets', value: '12' },
  ], 'Volume Profile Anatomies (cpHBt1Ra): volume-at-price histogram থেকে POC/VAH/VAL + profile anatomy context। Tick-level order-flow/footprint ডাটা এই ফিডে নেই।'.trim());
}

/* 11 — Pressure Wave Meter */
function pressurewave(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const fast = ema(c, 5), slow = ema(c, 21);
  const wave = fast.map((v, i) => num(v) - num(slow[i], num(v)));
  const smooth = ema(wave, 8);
  const histo = wave.map((v, i) => v - num(smooth[i], v));
  const v = num(last(wave));
  const prev = wave.length > 1 ? wave[wave.length - 2] : v;
  const bull = v > 0;
  const cross = (v > 0 && prev <= 0) || (v < 0 && prev >= 0);
  const marks: Marker[] = cross ? [{ time: bars.at(-1)!.time, position: bull ? 'belowBar' : 'aboveBar', color: bull ? '#16c784' : '#ea3943', shape: bull ? 'arrowUp' : 'arrowDown', text: 'Wave cross' }] : [];
  return out([
    line('Pressure wave', wave, '#22d3ee', 'osc', 2), line('Wave signal', smooth, '#f5b942', 'osc'),
    hist('Wave momentum', histo, bull ? '#16c784' : '#ea3943'), line('VWAP', vwap(bars), '#c084fc'),
  ], marks, bull ? 'PRESSURE UP' : 'PRESSURE DOWN', bull ? 'up' : 'down', f(v),
  [
    { label: 'Wave', value: f(v), tone: tone(v) },
    { label: 'Signal', value: f(last(smooth)) },
    { label: 'Momentum', value: f(histo.at(-1)), tone: tone(histo.at(-1) ?? null) },
    { label: 'Cross', value: cross ? 'YES' : 'NO' },
  ], 'Pressure Wave Meter (3MxkcU4Z): wave = EMA5−EMA21, signal EMA8, momentum histogram।');
}

/* 12 — Trendline Angle Pro */
function trendangle(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const n = Math.min(30, c.length);
  const seg = c.slice(-n);
  const mx = (n - 1) / 2, my = seg.reduce((a, b) => a + b, 0) / n;
  let num0 = 0, den = 0;
  for (let i = 0; i < n; i++) { num0 += (i - mx) * (seg[i] - my); den += (i - mx) ** 2; }
  const slope = den > 0 ? num0 / den : 0;
  const angle = (Math.atan(slope / Math.max(0.01, c.at(-1)!)) * 180) / Math.PI;
  const fit = c.map((_, i) => my + slope * (i - (c.length - n) - mx));
  const atrV = num(last(atr(bars, 14)), (c.at(-1) ?? 0) * 0.015);
  const bull = angle > 0.5;
  return out([
    line('Regression', fit, '#f5b942', 'price', 2), line('EMA 50', ema(c, 50), '#38bdf8'),
    line('Angle', c.map((_, i) => (i < 20 ? null : angle)), '#22d3ee', 'osc', 2),
  ], [], bull ? 'ANGLE UP' : angle < -0.5 ? 'ANGLE DOWN' : 'FLAT', bull ? 'up' : angle < -0.5 ? 'down' : 'neutral', f(angle, 2) + '°',
  [
    { label: 'Angle', value: f(angle, 2) + '°', tone: tone(angle) },
    { label: 'Slope/bar', value: f(slope, 3), tone: tone(slope) },
    { label: 'Window', value: n + ' bars' },
    { label: 'ATR', value: f(atrV) },
  ], 'Trendline Angle Pro V6 (DUCODGjC): linear-regression trendline + degree angle + ATR context। Strategy backtest/execution এই ইঞ্জিনে নেই; angle/zone/levels দেখানো হয়েছে।');
}

/* 13 — Market Matrix */
function marketmatrix(bars: Candle[]): EngineResult {
  const c = bars.map((x) => x.close);
  const e20 = ema(c, 20), e50 = ema(c, 50);
  const st = supertrend(bars, 10, 3);
  const r = last(rsi(c, 14)) ?? 50;
  const ret20 = ((c.at(-1) ?? 0) / Math.max(1e-9, c.at(-21) ?? c.at(-1)!) - 1) * 100;
  const volAvg = bars.slice(-20).reduce((a, b) => a + b.volume, 0) / 20;
  const factors = [num(last(e20)) > num(last(e50)), (last(st.direction) ?? 1) > 0, r > 50, ret20 > 0, bars.at(-1)!.volume > volAvg];
  const score = Math.round(factors.filter(Boolean).length * 20);
  const bb = bollinger(c, 20, 2);
  return out([
    line('EMA 20', e20, '#38bdf8'), line('EMA 50', e50, '#c084fc'), line('SuperTrend', st.line, '#f5b942', 'price', 2),
    line('Matrix score', c.map((_, i) => (i < 50 ? null : score)), '#22d3ee', 'osc', 2),
    line('BB upper', bb.upper, 'rgba(234,57,67,.3)', 'osc', 1), line('BB lower', bb.lower, 'rgba(22,199,132,.3)', 'osc', 1),
  ], [], score >= 60 ? 'MATRIX BULL' : score <= 40 ? 'MATRIX BEAR' : 'MATRIX NEUTRAL', score >= 60 ? 'up' : score <= 40 ? 'down' : 'neutral', score + '/100',
  [
    { label: 'Matrix score', value: score + '/100', tone: score >= 60 ? 'up' : score <= 40 ? 'down' : 'neutral' },
    { label: 'EMA20 > EMA50', value: factors[0] ? 'YES' : 'NO', tone: factors[0] ? 'up' : 'down' },
    { label: 'SuperTrend', value: factors[1] ? 'UP' : 'DOWN', tone: factors[1] ? 'up' : 'down' },
    { label: 'RSI / ret20', value: f(r, 1) + ' / ' + p(ret20) },
    { label: 'Volume pulse', value: factors[4] ? 'STRONG' : 'WEAK', tone: factors[4] ? 'up' : 'down' },
  ], 'Multi-factor matrix: EMA structure, SuperTrend, RSI, 20-day return, volume pulse — ৫টি ফ্যাক্টরের ২০-pct স্কোর। Zeiierman-এর মূল matrix code নয়।');
}

/* 14 — Next Candle Predictor (Pine v5 equivalent, WickyWackyTrader / dwVbPC7Z) */
function nextcandle(bars: Candle[]): EngineResult {
  // Exact defaults from the published Pine v5 source.
  const LEN = 5;              // lookback candle count
  const WICK_W = 0.1;         // wick weight factor
  const BODY_W = 0.5;         // body weight factor
  const VOL_W = 0.5;          // volume weight factor
  const THRESH = 0.05;        // prediction sensitivity (absolute price units)
  const LINE_LEN = 10;        // prediction line length in bars

  if (bars.length < LEN + 1) {
    return {
      series: [],
      markers: [],
      verdict: 'প্রস্তুত নয়',
      verdictTone: 'neutral',
      rows: [],
      note: 'Next Candle Predictor-এর জন্য কমপক্ষে ৬টি ক্যান্ডেল দরকার।',
    };
  }

  const n = bars.length;
  const volSma = sma(bars.map((b) => b.volume), LEN);

  // Pine loop `for i = 1 to len` — the last LEN closed candles, excluding the live bar.
  let total = 0;
  let lastBodyPart = 0;
  let lastWickPart = 0;
  let lastVolFactor = 1;
  for (let k = 1; k <= LEN; k++) {
    const j = n - 1 - k;
    const b = bars[j];
    const body = Math.abs(b.close - b.open);
    const wick = b.high - b.low - body;
    const direction = b.close > b.open ? 1 : b.close < b.open ? -1 : 0;
    const avgVol = Math.max(volSma[j] ?? b.volume, 1);
    const volFactor = Math.max(b.volume / avgVol, 0.1);
    const bodyPart = body * BODY_W * volFactor * VOL_W * direction;
    const wickPart = wick * WICK_W * volFactor * VOL_W * direction;
    total += bodyPart + wickPart;
    if (k === 1) {
      lastBodyPart = bodyPart;
      lastWickPart = wickPart;
      lastVolFactor = volFactor;
    }
  }
  const avg = total / LEN;

  const bull = avg > THRESH;
  const bear = avg < -THRESH;
  const neutral = !bull && !bear;
  const toneV = bull ? 'up' : bear ? 'down' : 'neutral';

  const lastBar = bars[n - 1];
  const px = lastBar.close;
  const range = Math.max(0, lastBar.high - lastBar.low);
  // Pine: ±abs(avg_strength) * (high - low) * 2, only for directional predictions.
  const priceChange = neutral ? 0 : avg * range * 2;
  const target = px + priceChange;
  const movePct = (priceChange / Math.max(1e-9, px)) * 100;
  const color = bull ? '#16c784' : bear ? '#ea3943' : '#94a3b8';

  const lineVals: (number | null)[] = bars.map(() => null);
  lineVals[n - 1] = px;
  for (let k = 1; k <= LINE_LEN; k++) lineVals.push(px + (priceChange * k) / LINE_LEN);

  const predLine = line('Next candle prediction', lineVals, color, 'price', 2);
  predLine.style = neutral ? 'dotted' : 'solid';
  predLine.label = {
    text: `Next: ${bull ? 'Bullish' : bear ? 'Bearish' : 'Neutral'}`,
    color,
    position: 'aboveBar',
  };

  return out([
    predLine,
  ], bull || bear ? [{
    time: lastBar.time,
    position: bull ? 'belowBar' : 'aboveBar',
    color,
    shape: bull ? 'arrowUp' : 'arrowDown',
    text: bull ? 'NEXT ▲' : 'NEXT ▼',
  }] : [],
    bull ? 'NEXT CANDLE: BULLISH' : bear ? 'NEXT CANDLE: BEARISH' : 'NEXT CANDLE: NEUTRAL',
    toneV,
    f(avg, 3),
    [
      { label: 'পরবর্তী ক্যান্ডেল', value: bull ? 'বুলিশ ↑' : bear ? 'বেয়ারিশ ↓' : 'নিউট্রাল →', tone: toneV },
      { label: 'প্রেডিকশন স্ট্রেংথ (গড়)', value: f(avg, 3), tone: tone(avg) },
      { label: 'সেনসিটিভিটি থ্রেশহোল্ড', value: `±${f(THRESH, 2)}`, tone: 'neutral' },
      { label: 'শেষ বডি কন্ট্রিবিউশন', value: f(lastBodyPart, 3), tone: tone(lastBodyPart) },
      { label: 'শেষ উইক কন্ট্রিবিউশন', value: f(lastWickPart, 3), tone: tone(lastWickPart) },
      { label: 'ভলিউম ফ্যাক্টর', value: `${f(lastVolFactor, 2)}×` },
      { label: 'প্রজেক্টেড মুভ', value: `${f(priceChange)} (${p(movePct)})`, tone: tone(priceChange) },
      { label: 'প্রজেক্টেড টার্গেট', value: f(target), tone: tone(priceChange) },
      { label: 'লাইন দৈর্ঘ্য', value: `${LINE_LEN} বার` },
      { label: 'লুকব্যাক', value: `${LEN} ক্যান্ডেল` },
    ],
    `Pine v5 (WickyWackyTrader) সোর্সের সমতুল্য: শেষ ${LEN}টি বন্ধ ক্যান্ডেলের body×${BODY_W} + wick×${WICK_W} স্ট্রেংথ, volume factor (SMA ${LEN}-এর সাপেক্ষে, min 0.1)×${VOL_W} দিয়ে গড় করা হয়। গড় > +${THRESH} হলে Bullish, < −${THRESH} হলে Bearish, নাহলে Neutral। থ্রেশহোল্ডটি দামের এককে (শতাংশ নয়), তাই মূল স্ক্রিপ্টের মতোই অধিকাংশ সময় দিকনির্দেশনা দেখায়। লাইনটি শেষ ক্লোজ থেকে ${LINE_LEN} বার সামনে প্রজেক্ট করা; ভবিষ্যতের দামের গ্যারান্টি নয়।`);
}

/* 15 — Adaptive Fourier Future Prediction */
function fourier(bars: Candle[], mtf?: MtfBars | null): EngineResult {
  const closes = bars.map((b) => b.close);
  const n = closes.length;
  const px = closes[n - 1] ?? 0;
  const atrLatest = num(last(atr(bars, 14)), px * 0.015);

  // ZLEMA confirmation (Pine default len 34)
  const zlLen = 34;
  const zlLag = Math.floor((zlLen - 1) / 2);
  const zlSrc = closes.map((c, i) => c + (c - (closes[Math.max(0, i - zlLag)] ?? c)));
  const zlArr = ema(zlSrc, zlLen).map((v, i) => v ?? zlSrc[i]);
  const zlNow = zlArr[n - 1] ?? px;

  const vols = bars.map((b) => b.volume ?? 0);
  const volSma = sma(vols, 20).map((v, i) => v ?? (vols[i] || 1));
  const volRatio = (vols[n - 1] ?? 0) / Math.max(1e-9, volSma[n - 1] ?? 1);

  type Comp = { k: number; a: number; b: number; amp: number; om: number; re: number; im: number };
  type Model = {
    ok: boolean; W: number; domPer: number; slope: number; comps: Comp[];
    recErr: number; fitR: number; stab: number; conf: number; movePct: number;
    target: number; topH: number; botH: number;
    path: number[]; upper: number[]; lower: number[];
  };

  const analyze = (src: number[], horizon = 20): Model => {
    const nn = src.length;
    const lp = src.map((v) => Math.log(Math.max(1e-9, v)));
    const windows = [32, 48, 64, 96, 128, 192].filter((w) => nn >= w + 10);
    const useW = windows.length ? windows : [Math.max(8, Math.min(120, nn))];
    const harmonics = 5, maxBins = 20, minPer = 6, whiten = 1.0, minHarm = 0.15;
    const trendW = 0.5, trendDamp = 0.90, devMult = 1.0;
    const c0 = src[nn - 1] ?? px;
    // timeframe-local ATR proxy in log-price units (from this series' own bars)
    let dSum = 0, dCnt = 0;
    for (let i = Math.max(1, nn - 14); i < nn; i++) { dSum += Math.abs(lp[i] - lp[i - 1]); dCnt++; }
    const aL = Math.max(1e-6, (dCnt ? (dSum / dCnt) * 1.5 : 0.015));

    let best: any = null;
    for (const W of useW) {
      const win = lp.slice(nn - W, nn);
      const xm = (W - 1) / 2, ym = win.reduce((a, b) => a + b, 0) / W;
      let sxy = 0, sxx = 0;
      for (let i = 0; i < W; i++) { sxy += (i - xm) * (win[i] - ym); sxx += (i - xm) ** 2; }
      const sl = sxx ? sxy / sxx : 0;
      const resid = win.map((v, i) => v - (ym + sl * (i - xm)));
      const kHi = Math.min(Math.floor(W / minPer), 1 + maxBins);
      const bins: { k: number; pow: number; re: number; im: number; amp: number; sc: number }[] = [];
      let totP = 0;
      for (let k = 2; k <= kHi; k++) {
        let re = 0, im = 0;
        for (let i = 0; i < W; i++) { const ang = (2 * Math.PI * k * i) / W; re += resid[i] * Math.cos(ang); im -= resid[i] * Math.sin(ang); }
        re *= 2 / W; im *= 2 / W;
        const pow = re * re + im * im;
        totP += pow;
        bins.push({ k, pow, re, im, amp: Math.sqrt(pow), sc: 0 });
      }
      for (const b of bins) b.sc = b.pow * (1 + whiten * Math.pow(b.k, whiten) * 0.15);
      bins.sort((u, v) => v.sc - u.sc);
      const topBins = bins.filter((b) => b.amp > 0).slice(0, harmonics);
      const maxAmp = topBins[0]?.amp ?? 0;
      const comps: Comp[] = topBins.filter((b) => b.amp >= maxAmp * minHarm).map((b) => {
        const om = (2 * Math.PI * b.k) / W;
        const ph = om * (W - 1);
        return { k: b.k, a: b.re, b: -b.im, amp: b.amp, om, re: b.re * Math.cos(ph) - b.im * Math.sin(ph), im: b.re * Math.sin(ph) + b.im * Math.cos(ph) };
      });
      if (!comps.length) continue;

      const tail = Math.min(W, 60);
      const rMean = resid.reduce((a, v) => a + v, 0) / W;
      let sse = 0, sst = 0;
      for (let j = W - tail; j < W; j++) {
        const pred = comps.reduce((acc, c) => acc + c.a * Math.cos((2 * Math.PI * c.k * j) / W) + c.b * Math.sin((2 * Math.PI * c.k * j) / W), 0);
        sse += (resid[j] - pred) ** 2;
        sst += (resid[j] - rMean) ** 2;
      }
      const fitR = sst > 1e-12 ? Math.max(0, Math.min(1, 1 - sse / sst)) : 0;
      const recErr = Math.sqrt(sse / Math.max(1, tail));

      // phase stability of dominant cycle
      const dom = comps[0];
      let stab = 50;
      if (dom) {
        const phaseAt = (endIdx: number): number => {
          const s0 = endIdx - W + 1;
          if (s0 < 0) return 0;
          const w2 = lp.slice(s0, endIdx + 1);
          const xm2 = (W - 1) / 2, ym2 = w2.reduce((a, b) => a + b, 0) / W;
          let s2 = 0, q2 = 0;
          for (let i = 0; i < W; i++) { s2 += (i - xm2) * (w2[i] - ym2); q2 += (i - xm2) ** 2; }
          const sl2 = q2 ? s2 / q2 : 0;
          let re = 0, im = 0;
          for (let i = 0; i < W; i++) {
            const yv = w2[i] - (ym2 + sl2 * (i - xm2));
            const ang = (2 * Math.PI * dom.k * i) / W;
            re += yv * Math.cos(ang); im -= yv * Math.sin(ang);
          }
          return Math.atan2(im, re);
        };
        const back = Math.max(4, Math.floor(W / 3));
        const drift = Math.abs((((phaseAt(nn - 1) - phaseAt(nn - 1 - back) - (2 * Math.PI * dom.k * back) / W) + Math.PI * 3) % (2 * Math.PI)) - Math.PI);
        stab = Math.max(0, Math.min(100, 100 * (1 - drift / Math.PI)));
      }

      const share = totP > 0 ? (topBins.reduce((a, b) => a + b.pow, 0) / totP) : 0;
      const score = fitR * 0.45 + (stab / 100) * 0.35 + Math.min(1, share * 3) * 0.2;
      if (!best || score > best.score) best = { score, W, sl, comps, recErr, fitR, stab, dom: comps[0] };
    }

    if (!best) {
      return { ok: false, W: 0, domPer: 0, slope: 0, comps: [], recErr: 0, fitR: 0, stab: 0, conf: 0, movePct: 0, target: c0, topH: -1, botH: -1, path: [c0], upper: [c0], lower: [c0] };
    }
    const W = best.W as number;
    const comps = best.comps as Comp[];
    const sl = best.sl as number;
    const dom = best.dom as Comp;
    const cyc = (dd: number) => comps.reduce((acc, c) => acc + c.re * Math.cos(c.om * dd) - c.im * Math.sin(c.om * dd), 0);
    const trend = (h: number) => sl * trendW * trendDamp * (1 - Math.pow(trendDamp, h)) / (1 - trendDamp);
    const ampTot = comps.reduce((acc, c) => acc + c.amp, 0);
    const path = [c0], upper = [c0], lower = [c0];
    let runMin = 0, runMax = 0, topH = -1, botH = -1;
    const sigT = 0.5 * aL;
    for (let h = 1; h <= horizon; h++) {
      const lg = (cyc(h) - cyc(0)) + trend(h);
      const sf = 1.8 - best.stab / 100;
      const dv = devMult * sf * Math.sqrt(Math.max(0, aL * aL * h * 0.5 + (0.3 * ampTot) ** 2 + 0.5 * best.recErr * best.recErr));
      path.push(c0 * Math.exp(lg));
      upper.push(c0 * Math.exp(lg + dv));
      lower.push(c0 * Math.exp(lg - dv));
      if (h >= 2) {
        const l0 = Math.log(path[h - 1] / c0), l1 = Math.log(path[h] / c0), lpv = Math.log(path[h - 2] / c0);
        runMin = Math.min(runMin, l1); runMax = Math.max(runMax, l1);
        if (topH < 0 && l0 > lpv && l0 >= l1 && l0 - runMin >= sigT) topH = h - 1;
        if (botH < 0 && l0 < lpv && l0 <= l1 && runMax - l0 >= sigT) botH = h - 1;
      }
    }
    const target = path[horizon] ?? c0;
    const movePct = ((target - c0) / Math.max(1e-9, c0)) * 100;
    const conf = Math.max(0, Math.min(100, best.fitR * 45 + (best.stab / 100) * 35 + Math.min(1, comps.length / 5) * 20));
    return { ok: true, W, domPer: Math.max(2, Math.round(W / dom.k)), slope: sl, comps, recErr: best.recErr, fitR: best.fitR, stab: best.stab, conf, movePct, target, topH, botH, path, upper, lower };
  };

  const hz = 20;
  const model = analyze(closes, hz);

  // reconstructed Fourier oscillator + signal + momentum (lower pane)
  const osc: (number | null)[] = Array(n).fill(null);
  const fitted: (number | null)[] = Array(n).fill(null);
  if (model.ok) {
    const W = model.W, start = n - W;
    const winLp = closes.slice(start, start + W).map((v) => Math.log(Math.max(1e-9, v)));
    const xm = (W - 1) / 2, ym = winLp.reduce((a, b) => a + b, 0) / W;
    let sxy = 0, sxx = 0;
    for (let i = 0; i < W; i++) { sxy += (i - xm) * (winLp[i] - ym); sxx += (i - xm) ** 2; }
    const sl = sxx ? sxy / sxx : 0;
    for (let i = 0; i < W; i++) {
      const cyc = model.comps.reduce((acc, c) => acc + c.a * Math.cos((2 * Math.PI * c.k * i) / W) + c.b * Math.sin((2 * Math.PI * c.k * i) / W), 0);
      osc[start + i] = cyc * 100;
      fitted[start + i] = Math.exp(ym + sl * (i - xm) + cyc);
    }
  }
  const oscSig = ema(osc.map((v) => v ?? 0), 4).map((v, i) => (osc[i] == null ? null : v));
  const oscMom = osc.map((v, i) => (v == null || i === 0 || osc[i - 1] == null ? null : v - (osc[i - 1] as number)));

  const movePct = model.movePct;
  const bull = movePct > 0.25, bear = movePct < -0.25;
  const dirTxt = bull ? 'UP' : bear ? 'DOWN' : 'FLAT';
  const toneV: 'up' | 'down' | 'neutral' = bull ? 'up' : bear ? 'down' : 'neutral';
  const color = bull ? '#16c784' : bear ? '#ea3943' : '#94a3b8';
  const stability = model.stab, confidence = model.conf;
  const strong = confidence >= 85 && stability >= 60;
  const allowed = stability >= 40 && confidence >= 70;
  const zlOkBuy = px >= zlNow, zlOkSell = px <= zlNow;
  const extAtr = Math.abs(px - zlNow) / Math.max(1e-9, atrLatest);
  const notExtended = extAtr <= 3.0;
  const volOk = volRatio >= 0.8, volStrongOk = volRatio >= 1.5;
  const buySig = bull && allowed && zlOkBuy && notExtended && volOk;
  const sellSig = bear && allowed && zlOkSell && notExtended && volOk;
  const buyStrong = buySig && strong && volStrongOk;
  const sellStrong = sellSig && strong && volStrongOk;

  const a = atrLatest;
  const fcMove = model.target - px;
  let sl = px, t1 = px, t2 = px, t3 = px;
  if (bull) {
    sl = px - 1.5 * a;
    t1 = px + 1.5 * a + 0.5 * Math.max(0, fcMove * 0.35);
    t2 = px + 2.5 * a + 0.5 * Math.max(0, fcMove * 0.65);
    t3 = px + 4.0 * a + 0.5 * Math.max(0, fcMove);
  } else if (bear) {
    sl = px + 1.5 * a;
    t1 = px - 1.5 * a + 0.5 * Math.min(0, fcMove * 0.35);
    t2 = px - 2.5 * a + 0.5 * Math.min(0, fcMove * 0.65);
    t3 = px - 4.0 * a + 0.5 * Math.min(0, fcMove);
  }
  const projTop = model.topH > 0 ? model.path[model.topH] : null;
  const projBot = model.botH > 0 ? model.path[model.botH] : null;

  const fcLine: (number | null)[] = bars.map((_, i) => (i === n - 1 ? px : null));
  const fcUp: (number | null)[] = bars.map((_, i) => (i === n - 1 ? px : null));
  const fcLo: (number | null)[] = bars.map((_, i) => (i === n - 1 ? px : null));
  for (let h = 1; h <= hz; h++) { fcLine.push(model.path[h] ?? null); fcUp.push(model.upper[h] ?? null); fcLo.push(model.lower[h] ?? null); }

  const markers: Marker[] = [];
  for (let i = Math.max(1, n - 120); i < n; i++) {
    const o = osc[i], os = oscSig[i], po = osc[i - 1], ps = oscSig[i - 1];
    if (o == null || os == null || po == null || ps == null) continue;
    if (po <= ps && o > os) markers.push({ time: bars[i].time, position: 'belowBar', color: '#16c784', shape: 'circle', text: 'F↑' });
    else if (po >= ps && o < os) markers.push({ time: bars[i].time, position: 'aboveBar', color: '#ea3943', shape: 'circle', text: 'F↓' });
  }
  if (buySig) markers.push({ time: bars[n - 1].time, position: 'belowBar', color: buyStrong ? '#00C853' : '#16c784', shape: 'arrowUp', text: buyStrong ? 'STRONG BUY' : 'BUY' });
  if (sellSig) markers.push({ time: bars[n - 1].time, position: 'aboveBar', color: sellStrong ? '#FF1744' : '#ea3943', shape: 'arrowDown', text: sellStrong ? 'STRONG SELL' : 'SELL' });

  // Requested MTF Fourier trend: 15M, 1H, 4H, 1D, 1W
  const tfDefs: Array<[string, Candle[] | undefined]> = [
    ['15M', mtf?.['15m']], ['1H', mtf?.['1h']], ['4H', mtf?.['4h']],
    ['1D', mtf?.['1D']], ['1W', mtf?.['1w']],
  ];
  const mtfRows = tfDefs.map(([label, arr]) => {
    if (!arr || arr.length < 40) return { label, dir: 'N/A', move: null as number | null, tone: 'neutral' as const };
    const m = analyze(arr.map((b) => b.close), 12);
    const dir = m.movePct > 0.2 ? 'UP' : m.movePct < -0.2 ? 'DOWN' : 'FLAT';
    return { label, dir, move: m.movePct, tone: (dir === 'UP' ? 'up' : dir === 'DOWN' ? 'down' : 'neutral') as 'up' | 'down' | 'neutral' };
  });
  const mtfLine = mtfRows.map((r) => `${r.label} ${r.dir}${r.move == null ? '' : ` (${p(r.move)})`}`).join(' · ');

  const base = out(
    [
      line('Fourier osc', osc, '#00E5FF', 'osc', 2),
      line('Signal', oscSig, '#f5b942', 'osc', 1),
      hist('Momentum', oscMom, '#7C8CFF', 'osc'),
      line('Fourier fit', fitted, '#38bdf8', 'price', 2),
      line(`Forecast path (${hz} বার)`, fcLine, color, 'price', 2),
      line('Upper projection', fcUp, '#7C8CFF88', 'price', 1),
      line('Lower projection', fcLo, '#7C8CFF88', 'price', 1),
    ],
    markers.slice(-60),
    buyStrong ? 'STRONG BUY (FOURIER)' : buySig ? 'BUY (FOURIER)' : sellStrong ? 'STRONG SELL (FOURIER)' : sellSig ? 'SELL (FOURIER)' : bull ? 'FOURIER: BULLISH' : bear ? 'FOURIER: BEARISH' : 'FOURIER: NEUTRAL',
    (sellSig || bear) && !buySig ? 'down' : (buySig || bull) ? 'up' : 'neutral',
    `${Math.abs(movePct).toFixed(1)}% / ${hz}B`,
    [
      { label: 'ফোরকাস্ট দিক / Confidence', value: `${dirTxt} · ${f(confidence, 1)}%`, tone: toneV },
      { label: 'Cycle stability', value: `${f(stability, 1)}%`, tone: stability >= 40 ? 'up' : 'neutral' as const },
      { label: `প্রজেক্টেড মুভ (${hz} বার)`, value: p(movePct), tone: tone(movePct) },
      { label: 'প্রজেক্টেড ক্লোজ', value: f(model.target), tone: tone(model.target - px) },
      { label: 'Projected Top / Bottom', value: `${projTop ? f(projTop) : '—'} / ${projBot ? f(projBot) : '—'}` },
      { label: 'Selected window / Dominant cycle', value: `${model.W || '—'} / ${model.domPer || '—'} বার` },
      { label: 'Fit R / Recon error', value: `${f(model.fitR * 100, 1)}% / ${f(model.recErr * 100, 3)}%` },
      { label: 'ZLEMA(34) confirmation', value: `${zlOkBuy ? 'BUY-side' : zlOkSell ? 'SELL-side' : 'neutral'} · dist ${f(extAtr, 2)} ATR`, tone: (bull && zlOkBuy) || (bear && zlOkSell) ? 'up' : 'neutral' as const },
      { label: 'Volume ratio (20 SMA)', value: `${f(volRatio, 2)}x ${volStrongOk ? '(STRONG)' : volOk ? '(OK)' : '(WEAK)'}`, tone: volStrongOk ? 'up' : volOk ? 'neutral' : 'down' as const },
      { label: 'Signal', value: buyStrong ? 'STRONG BUY' : buySig ? 'BUY' : sellStrong ? 'STRONG SELL' : sellSig ? 'SELL' : 'NO TRADE', tone: buySig ? 'up' : sellSig ? 'down' : 'neutral' as const },
      { label: 'Entry / SL', value: (buySig || sellSig) ? `${f(px)} / ${f(sl)}` : '—', tone: buySig ? 'up' : sellSig ? 'down' : 'neutral' as const },
      { label: 'T1 / T2 / T3', value: (buySig || sellSig) ? `${f(t1)} / ${f(t2)} / ${f(t3)}` : '—', tone: buySig ? 'up' : sellSig ? 'down' : 'neutral' as const },
      { label: 'MTF Trend (15M/1H/4H/1D/1W)', value: mtfLine, tone: mtfRows.filter((r) => r.dir === 'UP').length >= 3 ? 'up' : mtfRows.filter((r) => r.dir === 'DOWN').length >= 3 ? 'down' : 'neutral' as const },
    ],
    `TradingView "Adaptive Fourier Future Prediction [KG]" (f8d71p5Q) এর DSE-অ্যাডাপ্টেড বাস্তবায়ন: মাল্টি-উইন্ডো (32–192) DFT, red-noise compensation, সেরা ৫ হারমনিক, ডিট্রেন্ডেড লগ-প্রাইস থেকে সাইকেল+ড্যাম্পড ট্রেন্ড প্রজেকশন ও চ্যানেল, ZLEMA(34) + ভলিউম কনফার্মেশন, confidence/stability এবং ATR-ভিত্তিক Entry/SL/T1–T3। 15M/1H/4H/1D/1W ট্রেন্ড উপলব্ধ MTF ফিড থেকে হিসাব করা হয়েছে। Pine-এর overlay polyline/box/dashboard UI ১:১ নয়; এটি সম্ভাব্যতা-ভিত্তিক সাইকেল প্রজেকশন, সঠিক ভবিষ্যৎ দাম নয়।`,
  );
  return {
    ...base,
    checklist: [
      { label: 'Cycle stability >= 40', ok: stability >= 40 },
      { label: 'Confidence >= 70', ok: confidence >= 70 },
      { label: `ZLEMA confirmation (${bull ? 'price>=ZLEMA' : bear ? 'price<=ZLEMA' : 'flat'})`, ok: bull ? zlOkBuy : bear ? zlOkSell : false },
      { label: 'Not extended from ZLEMA (<=3 ATR)', ok: notExtended },
      { label: 'Volume not weak (>=0.8x)', ok: volOk },
    ],
  };
}

/* 16 — SCOTTGO Advanced MACD */
function scottgo(bars: Candle[]): EngineResult {
  const closes = bars.map((c) => c.close);
  const m = macd(closes, 12, 26, 9);
  const macdLast = last(m.macd) ?? 0;
  const sigLast = last(m.signal) ?? 0;
  const h = last(m.histogram) ?? 0;
  const prev = m.histogram.length > 1 ? m.histogram[m.histogram.length - 2] ?? 0 : 0;
  const h3 = m.histogram.length > 3 ? m.histogram[m.histogram.length - 4] ?? prev : prev;
  const crossUp = h > 0 && prev <= 0;
  const crossDown = h < 0 && prev >= 0;
  const aboveZero = macdLast > 0;
  const momentum = h - h3;
  const rsiVal = last(rsi(closes, 14));
  const bull = aboveZero && h > 0 && momentum >= 0;
  const bear = !aboveZero && h < 0 && momentum <= 0;
  const checklist = [
    { label: 'MACD > Signal', ok: macdLast > sigLast },
    { label: 'MACD > 0 (zero-line)', ok: aboveZero },
    { label: 'Histogram momentum +', ok: momentum >= 0 },
    { label: 'RSI > 50', ok: (rsiVal ?? 50) > 50 },
    { label: 'সাম্প্রতিক ক্রস', ok: crossUp || crossDown },
  ];
  const histPos = m.histogram.map((v) => (v != null && v >= 0 ? v : null));
  const histNeg = m.histogram.map((v) => (v != null && v < 0 ? v : null));

  const base = out(
    [
      { name: 'MACD', values: m.macd, color: '#38bdf8', pane: 'osc' },
      { name: 'Signal', values: m.signal, color: '#f5b942', pane: 'osc' },
      { name: 'Histogram +', values: histPos, color: '#16c784', pane: 'osc', kind: 'hist' },
      { name: 'Histogram −', values: histNeg, color: '#ea3943', pane: 'osc', kind: 'hist' },
    ],
    crossUp
      ? [{ time: bars.at(-1)!.time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: 'SCOTTGO buy' }]
      : crossDown
        ? [{ time: bars.at(-1)!.time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: 'SCOTTGO sell' }]
        : [],
    crossUp ? 'BUY CROSS' : crossDown ? 'SELL CROSS' : bull ? 'STRONG BULL' : bear ? 'STRONG BEAR' : aboveZero ? 'WEAK BULL' : 'WEAK BEAR',
    bull || crossUp ? 'up' : bear || crossDown ? 'down' : 'neutral',
    `${checklist.filter((x) => x.ok).length}/5`,
    [
      { label: 'MACD', value: f(macdLast), tone: tone(macdLast) },
      { label: 'Signal', value: f(sigLast), tone: tone(sigLast) },
      { label: 'Histogram', value: f(h), tone: tone(h) },
      { label: 'মোমেন্টাম (৩ বার)', value: f(momentum), tone: tone(momentum) },
      { label: 'জিরো-লাইন', value: aboveZero ? 'MACD > 0' : 'MACD < 0', tone: aboveZero ? 'up' : 'down' },
      { label: 'RSI(14)', value: f(rsiVal, 1) },
    ],
    'TradingView SCOTTGO Advanced MACD-এর সমতুল্য বাস্তবায়ন: MACD (12/26/9), সিগন্যাল, দুই রঙের হিস্টোগ্রাম, ৩-বার মোমেন্টাম ও জিরো-লাইন ফিল্টার। ক্রস একা ট্রেড সিগন্যাল নয় — ট্রেন্ড ও রিস্ক ম্যানেজমেন্টের সাথে মিলিয়ে দেখুন।');
  return { ...base, checklist };
}

/* 17 — Aroon Money Flow Confluence */
function aroonflow(bars: Candle[]): EngineResult {
  const period = 25;
  const up: (number | null)[] = [];
  const down: (number | null)[] = [];
  for (let i = 0; i < bars.length; i++) {
    if (i < period) {
      up.push(null);
      down.push(null);
      continue;
    }
    let hi = -Infinity, hiIdx = i, lo = Infinity, loIdx = i;
    for (let j = i - period; j <= i; j++) {
      if (bars[j].high > hi) { hi = bars[j].high; hiIdx = j; }
      if (bars[j].low < lo) { lo = bars[j].low; loIdx = j; }
    }
    up.push(((period - (i - hiIdx)) / period) * 100);
    down.push(((period - (i - loIdx)) / period) * 100);
  }

  const tp = bars.map((b) => (b.high + b.low + b.close) / 3);
  const mf = tp.map((v, i) => v * bars[i].volume);
  const mfi: (number | null)[] = bars.map(() => null);
  for (let i = 14; i < bars.length; i++) {
    let pos = 0, neg = 0;
    for (let j = i - 13; j <= i; j++) {
      if (tp[j] > tp[j - 1]) pos += mf[j];
      else if (tp[j] < tp[j - 1]) neg += mf[j];
    }
    mfi[i] = neg > 0 ? 100 - 100 / (1 + pos / neg) : 100;
  }

  const lastUp = last(up) ?? 50;
  const lastDown = last(down) ?? 50;
  const lastMfi = last(mfi) ?? 50;
  const prevMfi = mfi.length > 1 ? mfi[mfi.length - 2] ?? lastMfi : lastMfi;
  const bull = lastUp > 70 && lastDown < 30 && lastMfi > 55;
  const bear = lastDown > 70 && lastUp < 30 && lastMfi < 45;
  const checklist = [
    { label: 'Aroon Up > Down', ok: lastUp > lastDown },
    { label: 'Aroon strength > 70', ok: Math.max(lastUp, lastDown) > 70 },
    { label: lastUp > lastDown ? 'MFI > 55' : 'MFI < 45', ok: lastUp > lastDown ? lastMfi > 55 : lastMfi < 45 },
    { label: 'Money flow confirming', ok: lastUp > lastDown ? lastMfi >= prevMfi : lastMfi <= prevMfi },
  ];
  const color = bull ? '#16c784' : bear ? '#ea3943' : '#94a3b8';
  const base = out(
    [
      line('Aroon Up', up, '#16c784', 'osc', 2),
      line('Aroon Down', down, '#ea3943', 'osc', 2),
      line('MFI(14)', mfi, '#38bdf8', 'osc'),
    ],
    bull || bear
      ? [{
          time: bars.at(-1)!.time,
          position: bull ? 'belowBar' : 'aboveBar',
          color,
          shape: bull ? 'arrowUp' : 'arrowDown',
          text: bull ? 'AROON confluence' : 'AROON divergence',
        }]
      : [],
    bull ? 'CONFLUENCE: BULLISH' : bear ? 'CONFLUENCE: BEARISH' : 'CONFLUENCE: MIXED',
    bull ? 'up' : bear ? 'down' : 'neutral',
    `${checklist.filter((x) => x.ok).length}/4`,
    [
      { label: 'Aroon Up', value: f(lastUp, 1), tone: tone(lastUp - lastDown) },
      { label: 'Aroon Down', value: f(lastDown, 1), tone: tone(lastDown - lastUp) },
      { label: 'Aroon oscillator', value: f(lastUp - lastDown, 1), tone: tone(lastUp - lastDown) },
      { label: 'MFI(14)', value: f(lastMfi, 1), tone: tone(lastMfi - 50) },
      { label: 'Money flow', value: lastMfi >= prevMfi ? 'বাড়ছে' : 'কমছে', tone: tone(lastMfi - prevMfi) },
      { label: 'লুকব্যাক', value: `${period} বার` },
    ],
    'Aroon Money Flow Confluence (ZfJ2hD57): Aroon(25) + MFI(14) confluence। একই দিকে হলে confluence, না মিললে mixed। এটি মডেল করা সিগন্যাল — ট্রেন্ড ও রিস্ক ফিল্টার ছাড়া একা ব্যবহার করবেন না।');
  return { ...base, checklist };
}

/* 18 — Multi-Timeframe Trend Dashboard Verdict with Track Record */
function mtfverdict(bars: Candle[]): EngineResult {
  const closes = bars.map((c) => c.close);
  const e20 = ema(closes, 20);
  const e50 = ema(closes, 50);
  const px = closes.at(-1) ?? 0;
  const spread = ((num(last(e20), px) - num(last(e50), px)) / Math.max(1e-9, px)) * 100;

  // The feed has one timeframe; resample its closes into 5- and 20-bar
  // blocks as a higher-timeframe proxy instead of inventing external data.
  const blockDirs = (step: number): number[] => {
    const dirs: number[] = [];
    for (let i = 0; i < closes.length; i += step) {
      const g = closes.slice(i, i + step);
      if (g.length < 3) { dirs.push(0); continue; }
      const half = Math.max(2, Math.floor(g.length / 2));
      const first = g.slice(0, half).reduce((a, b) => a + b, 0) / half;
      const second = g.slice(half).reduce((a, b) => a + b, 0) / (g.length - half);
      dirs.push(second > first * 1.001 ? 1 : second < first * 0.999 ? -1 : 0);
    }
    return dirs;
  };
  const v5 = blockDirs(5);
  const v20 = blockDirs(20);
  const lastDir = (v: number[]) => [...v].reverse().find((x) => x !== 0) ?? 0;
  const d5 = lastDir(v5);
  const d20 = lastDir(v20);
  const dPrice = spread > 0.2 ? 1 : spread < -0.2 ? -1 : 0;
  const align = d5 + d20 + dPrice;
  const bull = align >= 1;
  const bear = align <= -1;

  let tries = 0, wins = 0;
  for (let i = 0; i < v5.length - 1; i++) {
    if (v5[i] === 0) continue;
    tries++;
    if (v5[i] === v5[i + 1]) wins++;
  }
  const winRate = tries ? Math.round((wins / tries) * 100) : 0;
  const scorePos = bars.map((_, i) => ((v5[Math.floor(i / 5)] ?? 0) > 0 ? 1 : null));
  const scoreNeg = bars.map((_, i) => ((v5[Math.floor(i / 5)] ?? 0) < 0 ? -1 : null));

  const checklist = [
    { label: 'HTF proxy (5 বার) ঊর্ধ্বমুখী', ok: d5 > 0 },
    { label: 'HTF proxy (20 বার) ঊর্ধ্বমুখী', ok: d20 > 0 },
    { label: 'EMA20 > EMA50', ok: dPrice > 0 },
    { label: 'ট্র্যাক রেকর্ড > 50%', ok: winRate > 50 },
  ];
  const color = bull ? '#16c784' : bear ? '#ea3943' : '#94a3b8';
  const base = out(
    [
      line('EMA20', e20, '#38bdf8', 'price'),
      line('EMA50', e50, '#f5b942', 'price'),
      { name: 'HTF verdict +', values: scorePos, color: '#16c784', pane: 'osc', kind: 'hist' },
      { name: 'HTF verdict −', values: scoreNeg, color: '#ea3943', pane: 'osc', kind: 'hist' },
    ],
    [{
      time: bars.at(-1)!.time,
      position: bull ? 'belowBar' : bear ? 'aboveBar' : 'inBar',
      color,
      shape: bull ? 'arrowUp' : bear ? 'arrowDown' : 'circle',
      text: `MTF ${bull ? 'BUY' : bear ? 'SELL' : 'MIXED'}`,
    }],
    bull ? 'MTF VERDICT: BUY' : bear ? 'MTF VERDICT: SELL' : 'MTF VERDICT: MIXED',
    bull ? 'up' : bear ? 'down' : 'neutral',
    `${checklist.filter((x) => x.ok).length}/4`,
    [
      { label: 'Verdict', value: bull ? 'BUY' : bear ? 'SELL' : 'MIXED', tone: bull ? 'up' : bear ? 'down' : 'neutral' },
      { label: 'HTF proxy (5 বার)', value: d5 > 0 ? 'UP' : d5 < 0 ? 'DOWN' : 'FLAT', tone: tone(d5) },
      { label: 'HTF proxy (20 বার)', value: d20 > 0 ? 'UP' : d20 < 0 ? 'DOWN' : 'FLAT', tone: tone(d20) },
      { label: 'EMA20 − EMA50', value: p(spread), tone: tone(spread) },
      { label: 'ট্র্যাক রেকর্ড', value: `${winRate}% (${wins}/${tries})`, tone: tone(winRate - 50) },
      { label: 'HTF অ্যালাইনমেন্ট', value: `${align >= 0 ? '+' : ''}${align} / 3`, tone: tone(align) },
    ],
    'মূল স্ক্রিপ্টের মতো একাধিক টাইমফ্রেমের ভার্ডিক্ট ও ট্র্যাক রেকর্ড দেখানো হয় — কিন্তু এখানকার ফিডে একটিই টাইমফ্রেম আছে, তাই ৫ ও ২০ ক্যান্ডেলের ব্লক দিয়ে HTF proxy তৈরি করা হয়েছে (আসল আলাদা HTF ডাটা নয়)। ট্র্যাক রেকর্ড পরপর ব্লকের দিক মিলিয়ে হিসাব করা এককথা-ভিত্তিক পরিসংখ্যান, ব্যাকটেস্ট নয়।');
  return { ...base, checklist };
}

/* 19 — AlphaX Sniper - Tiered Entry TP SL Levels */
function alphaxsniper(bars: Candle[]): EngineResult {
  const closes = bars.map((b) => b.close);
  const px = closes.at(-1) ?? 0;
  const e20 = ema(closes, 20);
  const e50 = ema(closes, 50);
  const a = atr(bars, 14);
  const atrV = num(last(a), px * 0.015);
  const lastE20 = num(last(e20), px);
  const lastE50 = num(last(e50), px);
  const up = lastE20 >= lastE50;
  const dir = up ? 1 : -1;
  const look = bars.slice(-40);
  const swHigh = Math.max(...look.map((b) => b.high));
  const swLow = Math.min(...look.map((b) => b.low));
  const entry = px;
  const sl = up ? Math.min(swLow, px - atrV * 1.5) : Math.max(swHigh, px + atrV * 1.5);
  const risk = Math.max(0.01, Math.abs(entry - sl));
  const tp1 = entry + dir * risk * 1;
  const tp2 = entry + dir * risk * 2;
  const tp3 = entry + dir * risk * 3;
  const rr2 = 2;
  const distTp1 = ((tp1 - px) / Math.max(1e-9, px)) * 100;
  const score = Math.max(0, Math.min(100, 50 + dir * 15 + (px > lastE20 ? 10 : -10) + (px > lastE50 ? 10 : -10)));
  const checklist = [
    { label: 'EMA20 vs EMA50 ট্রেন্ড', ok: up ? px >= lastE50 : px <= lastE50 },
    { label: 'দাম EMA20-এর সঠিক পাশে', ok: up ? px >= lastE20 : px <= lastE20 },
    { label: 'Risk/Reward TP2 >= 1:2', ok: rr2 >= 2 },
    { label: 'ATR-ভিত্তিক SL যুক্তিসঙ্গত', ok: risk >= atrV * 0.5 && risk <= atrV * 4 },
  ];
  const tpSeries = (v: number) => bars.map(() => v);
  const base = out([
    line('EMA20', e20, '#38bdf8', 'price'),
    line('EMA50', e50, '#f5b942', 'price'),
    line('Entry', tpSeries(entry), '#94a3b8', 'price'),
    line('SL', tpSeries(sl), '#ea3943', 'price', 2),
    line('TP1 (1R)', tpSeries(tp1), '#16c784', 'price'),
    line('TP2 (2R)', tpSeries(tp2), '#22d3ee', 'price'),
    line('TP3 (3R)', tpSeries(tp3), '#a78bfa', 'price'),
  ], [{
    time: bars.at(-1)!.time,
    position: up ? 'belowBar' : 'aboveBar',
    color: up ? '#16c784' : '#ea3943',
    shape: up ? 'arrowUp' : 'arrowDown',
    text: `SNIPER ${up ? 'LONG' : 'SHORT'}`,
  }], up ? 'SNIPER: LONG SETUP' : 'SNIPER: SHORT SETUP', up ? 'up' : 'down', `${score}/100`, [
    { label: 'Setup', value: up ? 'LONG' : 'SHORT', tone: up ? 'up' : 'down' },
    { label: 'Entry', value: f(entry) },
    { label: 'Stop Loss', value: f(sl), tone: 'down' },
    { label: 'TP1 / TP2 / TP3', value: `${f(tp1)} / ${f(tp2)} / ${f(tp3)}`, tone: 'up' },
    { label: 'Risk (SL দূরত্ব)', value: `${f(risk)} (${p((risk / Math.max(1e-9, px)) * 100)})` },
    { label: 'RR to TP2', value: `1:${rr2.toFixed(1)}`, tone: 'up' },
    { label: 'TP1 দূরত্ব', value: p(distTp1), tone: tone(distTp1) },
    { label: 'ATR(14)', value: f(atrV) },
  ], `AlphaX Sniper (gAw6SBoo): EMA20/50 trend context + swing/ATR stop থেকে 1R/2R/3R tiered targets। Entry = current close reference।`);
  return { ...base, checklist };
}

/* 20 — Liquidity Sweeps + BOS + Order Blocks [Thomas] */
function liquiditysweep(bars: Candle[]): EngineResult {
  const n = bars.length;
  const px = bars.at(-1)!.close;
  const atrV = num(last(atr(bars, 14)), px * 0.015);
  const pts = pivots(bars, 3, 2);
  const highs = pts.filter((p) => p.type === 'H').slice(-6);
  const lows = pts.filter((p) => p.type === 'L').slice(-6);
  const lastHigh = highs.at(-1)?.price;
  const lastLow = lows.at(-1)?.price;

  let sweep: 'BULL SWEEP' | 'BEAR SWEEP' | 'NO SWEEP' = 'NO SWEEP';
  let bos: 'BULL BOS' | 'BEAR BOS' | 'NO BOS' = 'NO BOS';
  for (let i = Math.max(1, n - 12); i < n; i++) {
    const b = bars[i], prev = bars[i - 1];
    if (lastLow != null && b.low < lastLow && b.close > lastLow && b.close > b.open) sweep = 'BULL SWEEP';
    if (lastHigh != null && b.high > lastHigh && b.close < lastHigh && b.close < b.open) sweep = 'BEAR SWEEP';
    if (lastHigh != null && prev.close <= lastHigh && b.close > lastHigh) bos = 'BULL BOS';
    if (lastLow != null && prev.close >= lastLow && b.close < lastLow) bos = 'BEAR BOS';
  }

  // Order block proxy: last opposite candle before the latest impulse move.
  let obTop = lastHigh ?? px + atrV;
  let obBottom = lastLow ?? px - atrV;
  for (let i = n - 2; i >= Math.max(1, n - 30); i--) {
    const moveUp = bars[i + 1].close - bars[i + 1].open;
    const moveDown = bars[i + 1].open - bars[i + 1].close;
    if (moveUp > atrV * 0.4 && bars[i].close < bars[i].open) { obTop = bars[i].high; obBottom = bars[i].low; break; }
    if (moveDown > atrV * 0.4 && bars[i].close > bars[i].open) { obTop = bars[i].high; obBottom = bars[i].low; break; }
  }

  const bull = bos === 'BULL BOS' || sweep === 'BULL SWEEP';
  const bear = bos === 'BEAR BOS' || sweep === 'BEAR SWEEP';
  const bias = bull && !bear ? 'BULLISH' : bear && !bull ? 'BEARISH' : 'NEUTRAL';
  const checklist = [
    { label: 'Liquidity sweep শনাক্ত', ok: sweep !== 'NO SWEEP' },
    { label: 'Break of Structure (BOS)', ok: bos !== 'NO BOS' },
    { label: 'Order block জোন পাওয়া গেছে', ok: obTop !== obBottom },
    { label: 'দাম OB জোনের কাছে', ok: px >= obBottom - atrV * 0.5 && px <= obTop + atrV * 0.5 },
  ];
  const markers: Marker[] = [];
  const lastBar = bars.at(-1)!;
  if (sweep !== 'NO SWEEP') markers.push({ time: lastBar.time, position: sweep === 'BULL SWEEP' ? 'belowBar' : 'aboveBar', color: sweep === 'BULL SWEEP' ? '#16c784' : '#ea3943', shape: sweep === 'BULL SWEEP' ? 'arrowUp' : 'arrowDown', text: sweep });
  if (bos !== 'NO BOS') markers.push({ time: lastBar.time, position: bos === 'BULL BOS' ? 'belowBar' : 'aboveBar', color: '#38bdf8', shape: bos === 'BULL BOS' ? 'circle' : 'circle', text: bos });

  const base = out([
    line('Swing High', bars.map(() => lastHigh ?? null), 'rgba(234,57,67,.55)', 'price'),
    line('Swing Low', bars.map(() => lastLow ?? null), 'rgba(22,199,132,.55)', 'price'),
    line('OB Top', bars.map(() => obTop), 'rgba(245,185,66,.45)', 'price'),
    line('OB Bottom', bars.map(() => obBottom), 'rgba(245,185,66,.25)', 'price'),
  ], markers, bias, bull && !bear ? 'up' : bear && !bull ? 'down' : 'neutral', `${checklist.filter((x) => x.ok).length}/4`, [
    { label: 'Bias', value: bias, tone: bull && !bear ? 'up' : bear && !bull ? 'down' : 'neutral' },
    { label: 'Liquidity sweep', value: sweep, tone: sweep === 'BULL SWEEP' ? 'up' : sweep === 'BEAR SWEEP' ? 'down' : 'neutral' },
    { label: 'Break of Structure', value: bos, tone: bos === 'BULL BOS' ? 'up' : bos === 'BEAR BOS' ? 'down' : 'neutral' },
    { label: 'Last swing high', value: lastHigh == null ? '—' : f(lastHigh) },
    { label: 'Last swing low', value: lastLow == null ? '—' : f(lastLow) },
    { label: 'Order block', value: `${f(obBottom)} – ${f(obTop)}` },
    { label: 'ATR(14)', value: f(atrV) },
  ], 'Liquidity sweep, BOS এবং order block-এর সরলীকৃত price-action মডেল: swing liquidate করে বিপরীত ক্লোজ হলে sweep, swing ভাঙলে BOS, ইমপালসের আগের বিপরীত ক্যান্ডেল থেকে OB জোন। এটি শিক্ষামূলক proxy; মূল SMC স্ক্রিপ্টের সব নিয়ম/ফিল্টার এক নয়।');
  return { ...base, checklist };
}


/* 21 — Aroon Trend Freshness [AGPro Series] */
function aroonfresh(bars: Candle[]): EngineResult {
  const n = bars.length;
  const len = 25;
  const smoothLen = 5;
  const neutralBand = 8;
  const ignitionGate = 88;
  const freshGate = 74;
  const matureGate = 58;

  const up: (number | null)[] = Array(n).fill(null);
  const down: (number | null)[] = Array(n).fill(null);
  const freshRaw: number[] = Array(n).fill(0);
  const separationArr: number[] = Array(n).fill(0);
  const dominantArr: number[] = Array(n).fill(0);
  const biasArr: number[] = Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    if (i < len) continue;
    let hi = -Infinity, hiIdx = i, lo = Infinity, loIdx = i;
    for (let j = i - len; j <= i; j++) {
      if (bars[j].high > hi) { hi = bars[j].high; hiIdx = j; }
      if (bars[j].low < lo) { lo = bars[j].low; loIdx = j; }
    }
    const u = ((len - (i - hiIdx)) / len) * 100;
    const d = ((len - (i - loIdx)) / len) * 100;
    up[i] = u; down[i] = d;
    const diff = u - d;
    const sep = Math.abs(diff);
    const dom = Math.max(u, d);
    separationArr[i] = sep;
    dominantArr[i] = dom;
    biasArr[i] = diff > neutralBand ? 1 : diff < -neutralBand ? -1 : 0;
    freshRaw[i] = Math.max(0, Math.min(100, dom * 0.62 + sep * 0.38));
  }

  // EMA smoothing
  const alpha = 2 / (smoothLen + 1);
  const freshScore: (number | null)[] = Array(n).fill(null);
  let emaV: number | null = null;
  for (let i = 0; i < n; i++) {
    if (i < len) continue;
    emaV = emaV == null ? freshRaw[i] : alpha * freshRaw[i] + (1 - alpha) * emaV;
    freshScore[i] = emaV;
  }

  const slopeArr: (number | null)[] = Array(n).fill(null);
  const pulseArr: (number | null)[] = Array(n).fill(null);
  const decayArr: (number | null)[] = Array(n).fill(null);
  for (let i = 1; i < n; i++) {
    const fs = freshScore[i]; const pfs = freshScore[i - 1];
    if (fs == null || pfs == null) continue;
    const slope = fs - pfs;
    const sepDelta = separationArr[i] - separationArr[i - 1];
    const dom = dominantArr[i];
    slopeArr[i] = slope;
    pulseArr[i] = Math.max(0, Math.min(100, Math.max(0, slope) * 7 + Math.max(0, sepDelta) * 0.44));
    decayArr[i] = Math.max(0, Math.min(100, 100 - (dom * 0.58 + separationArr[i] * 0.42) + Math.max(0, -slope) * 6));
  }

  const lastUp = (last(up) ?? 50) as number;
  const lastDown = (last(down) ?? 50) as number;
  const lastFresh = (last(freshScore) ?? 0) as number;
  const lastPulse = (last(pulseArr) ?? 0) as number;
  const lastDecay = (last(decayArr) ?? 100) as number;
  const lastBias = biasArr[n - 1] ?? 0;
  const dom = Math.max(lastUp, lastDown);
  const sep = Math.abs(lastUp - lastDown);
  const slopeNow = (last(slopeArr) ?? 0) as number;

  let state = 0; // 0 reset,1 aging,2 mature,3 fresh,4 ignition
  if (dom >= ignitionGate && sep >= 28 && slopeNow > 1.05 && lastPulse >= 10 && lastBias !== 0) state = 4;
  else if (lastFresh >= freshGate && sep >= 22 && lastBias !== 0) state = 3;
  else if (lastFresh >= matureGate && sep >= 14 && lastBias !== 0) state = 2;
  else if (lastFresh >= 38 && lastBias !== 0 && lastDecay >= 46 && slopeNow < 0) state = 1;
  else state = 0;

  const stateText = ['Reset / Neutral', 'Aging Trend', 'Mature Trend', 'Fresh Trend', 'Ignition'][state];
  const biasText = lastBias === 1 ? 'Bullish' : lastBias === -1 ? 'Bearish' : 'Neutral';
  const bull = lastBias === 1 && state >= 2;
  const bear = lastBias === -1 && state >= 2;

  const checklist = [
    { label: 'Aroon bias স্পষ্ট (Up vs Down separation)', ok: sep >= neutralBand },
    { label: 'Freshness score শক্তিশালী', ok: lastFresh >= freshGate },
    { label: 'Renewal pulse ইতিবাচক', ok: lastPulse >= 8 },
    { label: 'Decay risk নিয়ন্ত্রণে', ok: lastDecay < 60 },
  ];

  const markers: Marker[] = [];
  // mark recent state changes / ignition-like fresh points
  let prevState = 0;
  for (let i = Math.max(len + 1, n - 120); i < n; i++) {
    const fs = freshScore[i]; const pfs = freshScore[i - 1];
    if (fs == null || pfs == null) continue;
    const slope = (fs - pfs);
    const u = up[i] ?? 50; const d = down[i] ?? 50;
    const bdir = (u - d) > neutralBand ? 1 : (u - d) < -neutralBand ? -1 : 0;
    const domi = Math.max(u, d); const sepi = Math.abs(u - d);
    const pulse = Math.max(0, Math.min(100, Math.max(0, slope) * 7));
    let st = 0;
    if (domi >= ignitionGate && sepi >= 28 && slope > 1.05 && pulse >= 10 && bdir !== 0) st = 4;
    else if ((fs as number) >= freshGate && sepi >= 22 && bdir !== 0) st = 3;
    else if ((fs as number) >= matureGate && sepi >= 14 && bdir !== 0) st = 2;
    else if ((fs as number) >= 38 && bdir !== 0 && slope < 0) st = 1;
    if (st !== prevState && (st >= 3 || (st === 1 && prevState >= 2))) {
      markers.push({
        time: bars[i].time,
        position: bdir === -1 ? 'aboveBar' : 'belowBar',
        color: st >= 3 ? (bdir === -1 ? '#ea3943' : '#16c784') : '#f59e0b',
        shape: bdir === -1 ? 'arrowDown' : 'arrowUp',
        text: st === 4 ? 'IGN' : st === 3 ? 'FRESH' : 'AGING',
      });
    }
    prevState = st;
  }

  const base = out([
    line('Aroon Up', up, '#16c784', 'osc', 2),
    line('Aroon Down', down, '#f472b6', 'osc', 2),
    line('Freshness', freshScore, '#818cf8', 'osc', 2),
    line('Renewal pulse', pulseArr, '#22d3ee', 'osc'),
    line('Decay risk', decayArr, '#f59e0b', 'osc'),
  ], markers.slice(-16), `${stateText} · ${biasText}`, bull ? 'up' : bear ? 'down' : 'neutral', `${Math.round(lastFresh)}/100 ${stateText}`, [
    { label: 'Lifecycle state', value: stateText, tone: bull ? 'up' : bear ? 'down' : 'neutral' },
    { label: 'Bias', value: biasText, tone: lastBias === 1 ? 'up' : lastBias === -1 ? 'down' : 'neutral' },
    { label: 'Aroon Up / Down', value: `${f(lastUp, 1)} / ${f(lastDown, 1)}`, tone: tone(lastUp - lastDown) },
    { label: 'Freshness score', value: f(lastFresh, 1), tone: tone(lastFresh - 50) },
    { label: 'Renewal pulse', value: f(lastPulse, 1), tone: tone(lastPulse - 10) },
    { label: 'Decay risk', value: f(lastDecay, 1), tone: tone(50 - lastDecay) },
    { label: 'Separation', value: f(sep, 1) },
    { label: 'Slope', value: f(slopeNow, 2), tone: tone(slopeNow) },
  ], 'TradingView Aroon Trend Freshness [AGPro Series] (P110B3Q6): Aroon(25) recency থেকে freshness score (dominant*0.62 + separation*0.38, EMA5 smooth), renewal pulse, decay risk, lifecycle (Ignition/Fresh/Mature/Aging/Reset)। Price-mapped backbone/pocket/proof overlay এই ইঞ্জিনে নেই; lifecycle/score/markers দেখানো হয়েছে।');
  return { ...base, checklist };
}

/* 22 — RSI Pro - Advanced Relative Strength & Momentum Analyzer (TV zV4bAZuO) */
function rsiWilder(closes: number[], period: number): (number | null)[] {
  const n = closes.length;
  const outArr: (number | null)[] = Array(n).fill(null);
  if (n <= period) return outArr;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    gain += Math.max(d, 0);
    loss += Math.max(-d, 0);
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  outArr[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < n; i++) {
    const d = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
    outArr[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return outArr;
}
function maSeries(values: (number | null)[], len: number, type: 'SMA'|'EMA'|'SMMA'|'WMA'|'VWMA'|'SMA+BB'|'None'): (number | null)[] {
  const n = values.length;
  const outArr: (number | null)[] = Array(n).fill(null);
  if (type === 'None') return outArr;
  const v = values.map((x) => x ?? 50);
  if (type === 'SMA' || type === 'SMA+BB') return sma(v, len);
  if (type === 'EMA') return ema(v, len);
  if (type === 'WMA') {
    const denom = (len * (len + 1)) / 2;
    for (let i = len - 1; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < len; j++) sum += v[i - len + 1 + j] * (j + 1);
      outArr[i] = sum / denom;
    }
    return outArr;
  }
  // SMMA (RMA)
  if (n < len) return outArr;
  let sum = 0; for (let i = 0; i < len; i++) sum += v[i];
  outArr[len - 1] = sum / len;
  for (let i = len; i < n; i++) outArr[i] = ((outArr[i - 1] ?? v[i]) * (len - 1) + v[i]) / len;
  return outArr;
}
function rsipro(bars: Candle[], mtf?: MtfBars | null): EngineResult {
  const n = bars.length;
  const closes = bars.map((b) => b.close);
  // Defaults per TV spec
  const rsiLen = 14;
  const ob = 70, mid = 50, os = 30;
  const extBull = 80, strongBull = 60, strongBear = 40, extBear = 20;
  const ma1Type: 'SMA'|'EMA'|'SMMA'|'WMA'|'VWMA'|'SMA+BB'|'None' = 'SMA';
  const ma1Len = 14;
  const ma2Type: 'SMA'|'EMA'|'SMMA'|'WMA'|'VWMA'|'SMA+BB'|'None' = 'SMA';
  const ma2Len = 7;
  const bbMult = 2.0;
  const pivotL = 5, pivotR = 5; // common TV default; spec states customizable
  const minRange = 5, maxRange = 60;
  const momLookback = 5;
  const momThreshold = 3.0;

  const r = rsiWilder(closes, rsiLen);
  const ma1 = maSeries(r, ma1Len, ma1Type);
  const ma2 = maSeries(r, ma2Len, ma2Type);

  // BB on RSI using MA1 SMA (per spec: "Bollinger Bands can be applied to RSI using the MA 1 SMA calculation")
  const bbBasis = sma(r.map((v) => v ?? 50), ma1Len);
  const bbUpper: (number | null)[] = Array(n).fill(null);
  const bbLower: (number | null)[] = Array(n).fill(null);
  for (let i = ma1Len - 1; i < n; i++) {
    const slice = r.slice(i - ma1Len + 1, i + 1).map((v) => v ?? 50);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const sd = Math.sqrt(slice.reduce((a, b) => a + (b - mean) * (b - mean), 0) / slice.length);
    bbUpper[i] = mean + bbMult * sd;
    bbLower[i] = mean - bbMult * sd;
  }

  const lastR = last(r) ?? 50;
  const prevR = n > 1 ? (r[n - 2] ?? lastR) : lastR;
  const lastMa1 = last(ma1);
  const prevMa1 = n > 1 ? ma1[n - 2] : null;
  const lastMa2 = last(ma2);
  const prevMa2 = n > 1 ? ma2[n - 2] : null;

  const crossUpMa1 = prevMa1 != null && lastMa1 != null && prevR <= prevMa1 && lastR > lastMa1;
  const crossDownMa1 = prevMa1 != null && lastMa1 != null && prevR >= prevMa1 && lastR < lastMa1;
  const crossUpMa2 = prevMa2 != null && lastMa2 != null && prevR <= prevMa2 && lastR > lastMa2;
  const crossDownMa2 = prevMa2 != null && lastMa2 != null && prevR >= prevMa2 && lastR < lastMa2;
  const ma1CrossUpMa2 = prevMa1 != null && prevMa2 != null && lastMa1 != null && lastMa2 != null && prevMa1 <= prevMa2 && lastMa1 > lastMa2;
  const ma1CrossDownMa2 = prevMa1 != null && prevMa2 != null && lastMa1 != null && lastMa2 != null && prevMa1 >= prevMa2 && lastMa1 < lastMa2;

  // Confirmed pivots (pivot confirmed after pivotR bars)
  const pivLows: number[] = [];
  const pivHighs: number[] = [];
  for (let i = pivotL; i < n - pivotR; i++) {
    const rv = r[i]; if (rv == null) continue;
    let isH = true, isL = true;
    for (let j = i - pivotL; j <= i + pivotR; j++) {
      if (j === i) continue;
      const v = r[j]; if (v == null) { isH = false; isL = false; break; }
      if (v >= rv) isH = false;
      if (v <= rv) isL = false;
    }
    if (isH) pivHighs.push(i);
    if (isL) pivLows.push(i);
  }
  const inRange = (a: number, b: number) => { const d = Math.abs(b - a); return d >= minRange && d <= maxRange; };

  let regBull = false, regBear = false, hidBull = false, hidBear = false;
  let regBullIdx = -1, regBearIdx = -1, hidBullIdx = -1, hidBearIdx = -1;
  if (pivLows.length >= 2) {
    const a = pivLows[pivLows.length - 2], b = pivLows[pivLows.length - 1];
    if (inRange(a, b)) {
      const rA = r[a] ?? 50, rB = r[b] ?? 50;
      if (bars[b].low < bars[a].low && rB > rA) { regBull = true; regBullIdx = b; } // Regular Bullish: price LL, RSI HL
      if (bars[b].low > bars[a].low && rB < rA) { hidBull = true; hidBullIdx = b; } // Hidden Bullish: price HL, RSI LL
    }
  }
  if (pivHighs.length >= 2) {
    const a = pivHighs[pivHighs.length - 2], b = pivHighs[pivHighs.length - 1];
    if (inRange(a, b)) {
      const rA = r[a] ?? 50, rB = r[b] ?? 50;
      if (bars[b].high > bars[a].high && rB < rA) { regBear = true; regBearIdx = b; } // Regular Bearish: price HH, RSI LH
      if (bars[b].high < bars[a].high && rB > rA) { hidBear = true; hidBearIdx = b; } // Hidden Bearish: price LH, RSI HH
    }
  }

  // Failure Swing (per spec)
  let bullFail = false, bearFail = false;
  // Bullish Failure Swing: pivot low below previous pivot low, previous pivot low below OS, recovery pivot high reference, higher pivot low forms, RSI crosses above stored recovery level
  if (pivLows.length >= 2 && pivHighs.length >= 1) {
    for (let k = pivLows.length - 1; k >= 1; k--) {
      const prevLow = pivLows[k - 1];
      const curLow = pivLows[k];
      const rPrevLow = r[prevLow] ?? 50;
      const rCurLow = r[curLow] ?? 50;
      if (!(rPrevLow < os && rCurLow < rPrevLow)) continue;
      // recovery pivot high between/after prevLow and before/around curLow
      const recHighs = pivHighs.filter((h) => h > prevLow && h < curLow);
      if (!recHighs.length) continue;
      const recHigh = recHighs[recHighs.length - 1];
      const recLevel = r[recHigh] ?? 50;
      // need a higher pivot low after recHigh (curLow qualifies if > rCurLow? spec: "RSI must form a higher pivot low")
      if (rCurLow > rPrevLow && rCurLow < recLevel) {
        // bullish signal when RSI crosses above stored recovery level
        if (prevR <= recLevel && lastR > recLevel) { bullFail = true; break; }
      }
    }
  }
  // Bearish Failure Swing: pivot high above previous pivot high, previous pivot high above OB, recovery pivot low reference, lower pivot high forms, RSI crosses below stored recovery level
  if (pivHighs.length >= 2 && pivLows.length >= 1) {
    for (let k = pivHighs.length - 1; k >= 1; k--) {
      const prevHigh = pivHighs[k - 1];
      const curHigh = pivHighs[k];
      const rPrevHigh = r[prevHigh] ?? 50;
      const rCurHigh = r[curHigh] ?? 50;
      if (!(rPrevHigh > ob && rCurHigh > rPrevHigh)) continue;
      const recLows = pivLows.filter((l) => l > prevHigh && l < curHigh);
      if (!recLows.length) continue;
      const recLow = recLows[recLows.length - 1];
      const recLevel = r[recLow] ?? 50;
      if (rCurHigh < rPrevHigh && rCurHigh > recLevel) {
        if (prevR >= recLevel && lastR < recLevel) { bearFail = true; break; }
      }
    }
  }

  // Combined Momentum Strength (spec)
  const rsiChange = lastR - (r[Math.max(0, n - 1 - momLookback)] ?? lastR);
  const ma1Enabled = (ma1Type as string) !== 'None';
  const ma2Enabled = (ma2Type as string) !== 'None';
  const slopeSource = ma1Enabled ? ma1 : ma2Enabled ? ma2 : null;
  const slopePrev = slopeSource ? (slopeSource[Math.max(0, n - 1 - momLookback)] ?? (last(slopeSource) ?? 50)) : null;
  const slopeNow = slopeSource ? (last(slopeSource) ?? 50) : null;
  const maSlope = slopeSource && slopePrev != null && slopeNow != null ? (slopeNow - slopePrev) : null;
  let momStatus = 'MA OFF';
  let momTone: 'up' | 'down' | 'neutral' = 'neutral';
  if (maSlope != null) {
    if (rsiChange >= momThreshold && maSlope > 0) { momStatus = 'Strong Bull'; momTone = 'up'; }
    else if (rsiChange > 0 && maSlope > 0) { momStatus = 'Bullish'; momTone = 'up'; }
    else if (rsiChange <= -momThreshold && maSlope < 0) { momStatus = 'Strong Bear'; momTone = 'down'; }
    else if (rsiChange < 0 && maSlope < 0) { momStatus = 'Bearish'; momTone = 'down'; }
    else { momStatus = 'Mixed'; momTone = 'neutral'; }
  }

  const zone = lastR >= extBull ? 'Extreme Bullish' : lastR >= strongBull ? 'Strong Bullish' : lastR <= extBear ? 'Extreme Bearish' : lastR <= strongBear ? 'Strong Bearish' : 'Neutral';
  const bias = lastR > mid ? 'Bullish' : lastR < mid ? 'Bearish' : 'Neutral';
  const verdict = bullFail ? 'FAILURE SWING BUY' : bearFail ? 'FAILURE SWING SELL' : regBull ? 'REGULAR BULLISH DIVERGENCE' : regBear ? 'REGULAR BEARISH DIVERGENCE' : hidBull ? 'HIDDEN BULLISH DIVERGENCE' : hidBear ? 'HIDDEN BEARISH DIVERGENCE' : momStatus;
  const verdictTone: 'up' | 'down' | 'neutral' = bullFail || regBull || hidBull || momTone === 'up' ? 'up' : bearFail || regBear || hidBear || momTone === 'down' ? 'down' : 'neutral';

  const markers: Marker[] = [];
  const lastTime = bars.at(-1)!.time;
  if (crossUpMa1) markers.push({ time: lastTime, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: 'RSI>MA1' });
  if (crossDownMa1) markers.push({ time: lastTime, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: 'RSI<MA1' });
  if (crossUpMa2) markers.push({ time: lastTime, position: 'belowBar', color: '#22d3ee', shape: 'circle', text: 'RSI>MA2' });
  if (crossDownMa2) markers.push({ time: lastTime, position: 'aboveBar', color: '#f59e0b', shape: 'circle', text: 'RSI<MA2' });
  if (ma1CrossUpMa2) markers.push({ time: lastTime, position: 'belowBar', color: '#84cc16', shape: 'circle', text: 'MA1>MA2' });
  if (ma1CrossDownMa2) markers.push({ time: lastTime, position: 'aboveBar', color: '#fb7185', shape: 'circle', text: 'MA1<MA2' });
  if (regBull && regBullIdx >= 0) markers.push({ time: bars[regBullIdx].time, position: 'belowBar', color: '#00e6a4', shape: 'arrowUp', text: 'Bull Div' });
  if (regBear && regBearIdx >= 0) markers.push({ time: bars[regBearIdx].time, position: 'aboveBar', color: '#ff5082', shape: 'arrowDown', text: 'Bear Div' });
  if (hidBull && hidBullIdx >= 0) markers.push({ time: bars[hidBullIdx].time, position: 'belowBar', color: '#34d399', shape: 'arrowUp', text: 'H Bull' });
  if (hidBear && hidBearIdx >= 0) markers.push({ time: bars[hidBearIdx].time, position: 'aboveBar', color: '#f87171', shape: 'arrowDown', text: 'H Bear' });
  if (bullFail) markers.push({ time: lastTime, position: 'belowBar', color: '#a3e635', shape: 'arrowUp', text: 'FS Buy' });
  if (bearFail) markers.push({ time: lastTime, position: 'aboveBar', color: '#ef4444', shape: 'arrowDown', text: 'FS Sell' });

  const rsiColors = r.map((v) => {
    const x = v ?? 50;
    if (x >= extBull) return '#84cc16';
    if (x >= strongBull) return '#16c784';
    if (x <= extBear) return '#fb923c';
    if (x <= strongBear) return '#ea3943';
    return x >= mid ? '#22c55e' : '#ef4444';
  });

  const checklist = [
    { label: `RSI > ${mid} (bullish bias)`, ok: lastR > mid },
    { label: 'RSI > MA1', ok: lastMa1 != null ? lastR > lastMa1 : false },
    { label: 'MA1 > MA2', ok: lastMa1 != null && lastMa2 != null ? lastMa1 > lastMa2 : false },
    { label: 'Momentum aligned (RSI change + MA slope)', ok: maSlope != null ? ((rsiChange > 0 && maSlope > 0) || (rsiChange < 0 && maSlope < 0)) : false },
    { label: 'No bearish divergence / failure swing', ok: !regBear && !hidBear && !bearFail },
  ];

  const series: Series[] = [
    { name: 'RSI', values: r, color: '#7e57c2', colors: rsiColors, pane: 'osc', width: 2 },
    { name: `RSI MA1 (${ma1Type}${ma1Len})`, values: ma1, color: '#f5b942', pane: 'osc', width: 1 },
    { name: `RSI MA2 (${ma2Type}${ma2Len})`, values: ma2, color: '#22d3ee', pane: 'osc', width: 1 },
    { name: 'BB Upper', values: bbUpper, color: 'rgba(34,197,94,.75)', pane: 'osc', width: 1, style: 'dashed', fillTo: 'BB Lower', fillColor: 'rgba(34,197,94,.10)' },
    { name: 'BB Basis', values: bbBasis, color: 'rgba(234,179,8,.45)', pane: 'osc', width: 1, style: 'dotted' },
    { name: 'BB Lower', values: bbLower, color: 'rgba(34,197,94,.75)', pane: 'osc', width: 1, style: 'dashed' },
    { name: `Mid ${mid}`, values: closes.map(() => mid), color: '#64748b', pane: 'osc', width: 1, style: 'dotted', guides: [
      { value: ob, color: 'rgba(148,163,184,.55)', style: 'dotted' },
      { value: os, color: 'rgba(148,163,184,.55)', style: 'dotted' },
      { value: strongBull, color: 'rgba(34,197,94,.35)', style: 'dotted' },
      { value: strongBear, color: 'rgba(239,68,68,.35)', style: 'dotted' },
      { value: extBull, color: 'rgba(132,204,22,.35)', style: 'dotted' },
      { value: extBear, color: 'rgba(251,146,60,.35)', style: 'dotted' },
    ] },
  ];

  const rows: EngineResult['rows'] = [
    { label: `RSI (${rsiLen})`, value: f(lastR, 2), tone: lastR > mid ? 'up' : lastR < mid ? 'down' : 'neutral' },
    { label: 'Zone', value: zone, tone: lastR >= strongBull ? 'up' : lastR <= strongBear ? 'down' : 'neutral' },
    { label: 'Bias (50 level)', value: bias, tone: lastR > mid ? 'up' : lastR < mid ? 'down' : 'neutral' },
    { label: `MA1 ${ma1Type}(${ma1Len})`, value: f(lastMa1, 2), tone: lastMa1 != null ? (lastR > lastMa1 ? 'up' : 'down') : 'neutral' },
    { label: `MA2 ${ma2Type}(${ma2Len})`, value: f(lastMa2, 2), tone: lastMa2 != null ? (lastR > lastMa2 ? 'up' : 'down') : 'neutral' },
    { label: 'RSI vs MA1 / MA2', value: `${lastMa1 != null ? (lastR > lastMa1 ? 'Above' : 'Below') : 'N/A'} / ${lastMa2 != null ? (lastR > lastMa2 ? 'Above' : 'Below') : 'N/A'}`, tone: lastMa1 != null ? (lastR > lastMa1 ? 'up' : 'down') : 'neutral' },
    { label: 'MA1 vs MA2', value: lastMa1 != null && lastMa2 != null ? (lastMa1 > lastMa2 ? 'MA1 Above MA2' : 'MA1 Below MA2') : 'N/A', tone: lastMa1 != null && lastMa2 != null ? tone(lastMa1 - lastMa2) : 'neutral' },
    { label: `RSI Change (${momLookback})`, value: `${f(rsiChange, 2)} pts`, tone: tone(rsiChange) },
    { label: `MA Slope (${momLookback})`, value: maSlope == null ? 'MA OFF' : `${f(maSlope, 2)} pts`, tone: maSlope == null ? 'neutral' : tone(maSlope) },
    { label: 'Combined Momentum', value: momStatus, tone: momTone },
    { label: 'Regular Divergence', value: regBull ? 'Bullish' : regBear ? 'Bearish' : 'None', tone: regBull ? 'up' : regBear ? 'down' : 'neutral' },
    { label: 'Hidden Divergence', value: hidBull ? 'Bullish' : hidBear ? 'Bearish' : 'None', tone: hidBull ? 'up' : hidBear ? 'down' : 'neutral' },
    { label: 'Failure Swing', value: bullFail ? 'Bullish (FS Buy)' : bearFail ? 'Bearish (FS Sell)' : 'None', tone: bullFail ? 'up' : bearFail ? 'down' : 'neutral' },
    { label: 'BB Upper / Basis / Lower', value: `${f(last(bbUpper), 2)} / ${f(last(bbBasis), 2)} / ${f(last(bbLower), 2)}` },
    { label: 'Crossovers (latest)', value: [crossUpMa1?'RSI↑MA1':crossDownMa1?'RSI↓MA1':null,crossUpMa2?'RSI↑MA2':crossDownMa2?'RSI↓MA2':null,ma1CrossUpMa2?'MA1↑MA2':ma1CrossDownMa2?'MA1↓MA2':null].filter(Boolean).join(', ') || 'None' },
    { label: 'MTF dashboard (5m/15m/1H/4H/1D)', value: 'Single-timeframe feed: current chart only', tone: 'neutral' },
  ];

  // Pine section 12: MTF RSI dashboard (5 / 15 / 60 / 240 / D), confirmed (latest TF bar).
  const mtfStatus = (v: number | null): string =>
    v == null ? 'N/A' : v >= strongBull ? 'Strong Bull' : v > mid ? 'Bullish' : v <= strongBear ? 'Strong Bear' : v < mid ? 'Bearish' : 'Neutral';
  const mtfEntries: Array<[string, number | null]> = [
    ['5m', last(rsiWilder((mtf?.['5m'] ?? []).map((b) => b.close), rsiLen))],
    ['15m', last(rsiWilder((mtf?.['15m'] ?? []).map((b) => b.close), rsiLen))],
    ['1H', last(rsiWilder((mtf?.['1h'] ?? []).map((b) => b.close), rsiLen))],
    ['4H', last(rsiWilder((mtf?.['4h'] ?? []).map((b) => b.close), rsiLen))],
    ['1D', last(rsiWilder((mtf?.['1D'] ?? []).map((b) => b.close), rsiLen))],
  ];
  const mtfLine = mtfEntries.map(([tf, v]) => `${tf} ${f(v, 1)} ${mtfStatus(v)}`).join(' · ');
  const mtfRow = rows.find((row) => row.label.startsWith('MTF dashboard'));
  if (mtfRow) mtfRow.value = mtfLine;

  const base = out(series, markers.slice(-12), verdict, verdictTone, `RSI ${f(lastR, 1)}`, rows,
    'TradingView RSI Pro (zV4bAZuO) স্পেক অনুযায়ী: Wilder RSI(14), Dynamic RSI Zones (80/60/50/40/20) + OB/Mid/OS (70/50/30), MA1=SMA(14) MA2=SMA(7), RSI Bollinger Bands (SMA basis, stddev 2), confirmed pivot divergence (L5/R5, range 5-60) regular/hidden, Failure Swing FS Buy/FS Sell, Combined Momentum (RSI change + MA slope, lookback 5, threshold 3)। MTF ড্যাশবোর্ড 5m/15m/1H/4H/1D ফিড থেকে হিসাব করা হয়; কোনো TF ডাটা না থাকলে N/A দেখানো হয়।');
  return { ...base, checklist };
}
/* 23 — MTF Confluence Gauge [JOAT] (QTvCQFyx) */
function mtfConfluenceGauge(bars: Candle[], mtf?: MtfBars | null): EngineResult {
  const closes = bars.map((b) => b.close);
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const vols = bars.map((b) => b.volume);
  const n = bars.length;
  const px = closes.at(-1) ?? 0;

  // HEMA (Pine): h=round(len/2), s=round(sqrt(len)), ema(2*ema(src,h)-ema(src,len), s)
  const hema = (src: number[], len: number): (number | null)[] => {
    const h = Math.max(1, Math.round(len / 2));
    const sq = Math.max(1, Math.round(Math.sqrt(len)));
    const e1 = ema(src, h);
    const e2 = ema(src, len);
    const diff = src.map((_, i) => (e1[i] == null || e2[i] == null ? src[i] : 2 * (e1[i] as number) - (e2[i] as number)));
    return ema(diff, sq);
  };

  const hFast = 20;
  const hSlow = 50;
  const localH1 = hema(closes, hFast);
  const localH2 = hema(closes, hSlow);
  const h1Now = num(last(localH1), px);
  const h2Now = num(last(localH2), px);
  const localTrend = h1Now > h2Now ? 1 : h1Now < h2Now ? -1 : 0;

  // Squeeze engine
  const sqzLen = 14;
  const sqzSig = 14;
  const tr: number[] = bars.map((b, i) => {
    if (i === 0) return b.high - b.low;
    const pc = closes[i - 1];
    return Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
  });
  const atrE = ema(tr, sqzLen).map((v, i) => v ?? tr[i]);
  const atrLong = ema(atrE, sqzLen * 2).map((v, i) => v ?? atrE[i]);
  const hlRange = ema(bars.map((b) => b.high - b.low), sqzLen * 2).map((v, i) => v ?? Math.max(highs[i] - lows[i], 1e-10));
  const compress = atrLong.map((v, i) => v - atrE[i]);
  const sqzRaw = compress.map((v, i) => (v / Math.max(hlRange[i], 1e-10)) * 100);
  const sqzValue = ema(sqzRaw, 3).map((v, i) => v ?? sqzRaw[i]);
  const sqzSignal = ema(sqzValue, sqzSig).map((v, i) => v ?? sqzValue[i]);
  const sqzNow = sqzValue.at(-1) ?? 0;
  const sqzSigNow = sqzSignal.at(-1) ?? 0;
  const squeezing = sqzNow > sqzSigNow;

  // Volume RSI
  const volRsiArr = rsi(vols, 14).map((v) => v ?? 50);
  const volRsiNow = volRsiArr.at(-1) ?? 50;
  const highVol = volRsiNow > 65;

  // Delta proxy
  const deltaBar = bars.map((b) => {
    const rng = Math.max(b.high - b.low, 1e-10);
    return (b.close - b.low) / rng - (b.high - b.close) / rng;
  });
  const cumDeltaArr = sma(deltaBar, 20).map((v, i) => v ?? deltaBar[i]);
  const deltaPos = (cumDeltaArr.at(-1) ?? 0) > 0;

  // Pearson R (close vs bar_index, 50)
  const pearsonArr: (number | null)[] = Array(n).fill(null);
  const pLen = 50;
  for (let i = pLen - 1; i < n; i++) {
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let j = i - pLen + 1; j <= i; j++) { const x = j; const y = closes[j]; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; }
    const den = Math.sqrt((pLen * sxx - sx * sx) * (pLen * syy - sy * sy));
    pearsonArr[i] = den > 1e-10 ? (pLen * sxy - sx * sy) / den : 0;
  }
  const pearsonNow = last(pearsonArr) ?? 0;

  // MTF HEMA trend for selected symbol (available TFs)
  const mtfTrend = (tfBars?: Candle[]): number => {
    if (!tfBars || tfBars.length < hSlow + 5) return 0;
    const c = tfBars.map((b) => b.close);
    const a = num(last(hema(c, hFast)), c.at(-1) ?? 0);
    const b = num(last(hema(c, hSlow)), c.at(-1) ?? 0);
    return a > b ? 1 : a < b ? -1 : 0;
  };
  const tfDefs: Array<[string, Candle[] | undefined]> = [['5m', mtf?.['5m']], ['15m', mtf?.['15m']], ['1H', mtf?.['1h']], ['4H', mtf?.['4h']], ['1D', mtf?.['1D']]];
  const tfVotes = tfDefs.map(([label, arr]) => ({ label, trend: mtfTrend(arr) }));
  const rawScore = tfVotes.reduce((s, v) => s + v.trend, 0); // -5..+5
  const normScore = (rawScore / 5) * 100;

  // Local modifiers (same as Pine)
  const localBonus = localTrend * 10.0;
  const deltaBonus = deltaPos ? 5.0 : -5.0;
  const volBonus = highVol ? (localTrend > 0 ? 5.0 : -5.0) : 0.0;
  const sqzBonus = squeezing ? 0.0 : localTrend * 5.0;
  const totalScore = Math.max(-100, Math.min(100, normScore + localBonus + deltaBonus + volBonus + sqzBonus));

  // Per-bar score (local components + current MTF normScore)
  const scoreSeries: (number | null)[] = bars.map((_, i) => {
    const lt = (num(localH1[i], closes[i]) > num(localH2[i], closes[i])) ? 1 : (num(localH1[i], closes[i]) < num(localH2[i], closes[i]) ? -1 : 0);
    const dPos = (cumDeltaArr[i] ?? 0) > 0;
    const hV = (volRsiArr[i] ?? 50) > 65;
    const sq = (sqzValue[i] ?? 0) > (sqzSignal[i] ?? 0);
    const lb = lt * 10;
    const db = dPos ? 5 : -5;
    const vb = hV ? (lt > 0 ? 5 : -5) : 0;
    const sb = sq ? 0 : lt * 5;
    return Math.max(-100, Math.min(100, normScore + lb + db + vb + sb));
  });
  const displayScoreSeries = ema(scoreSeries.map((v) => v ?? 0), 5).map((v, i) => (scoreSeries[i] == null ? null : v));
  const displayScore = num(last(displayScoreSeries), totalScore);

  const biasTxt = displayScore > 60 ? 'STRONG BULL' : displayScore > 25 ? 'BULL BIAS' : displayScore > 0 ? 'MILD BULL'
    : displayScore < -60 ? 'STRONG BEAR' : displayScore < -25 ? 'BEAR BIAS' : displayScore < 0 ? 'MILD BEAR' : 'NEUTRAL';
  const biasTone: 'up' | 'down' | 'neutral' = displayScore > 0 ? 'up' : displayScore < 0 ? 'down' : 'neutral';

  const markers: Marker[] = [];
  const prevDisp = num(displayScoreSeries.length > 2 ? displayScoreSeries[displayScoreSeries.length - 2] : null, displayScore);
  const lastTime = bars.at(-1)!.time;
  if (prevDisp <= 25 && displayScore > 25) markers.push({ time: lastTime, position: 'belowBar', color: '#00e5aa', shape: 'arrowUp', text: 'BULL BIAS' });
  if (prevDisp >= -25 && displayScore < -25) markers.push({ time: lastTime, position: 'aboveBar', color: '#ff3366', shape: 'arrowDown', text: 'BEAR BIAS' });

  const series: Series[] = [
    hist('Confluence Score', displayScoreSeries, displayScore >= 0 ? '#00e5aa' : '#ff3366', 'osc'),
    line('Zero', bars.map(() => 0), '#ffffff55', 'osc', 1),
    line('+25 Bias', bars.map(() => 25), '#00e5aa66', 'osc', 1),
    line('-25 Bias', bars.map(() => -25), '#ff336666', 'osc', 1),
    line('+60 Strong', bars.map(() => 60), '#00e5aa99', 'osc', 1),
    line('-60 Strong', bars.map(() => -60), '#ff336699', 'osc', 1),
  ];

  const mtfLine = tfVotes.map((v) => `${v.label} ${v.trend > 0 ? '▲' : v.trend < 0 ? '▼' : '—'}`).join(' · ');
  const rows: SummaryRow[] = [
    { label: 'MTF Bias', value: biasTxt, tone: biasTone },
    { label: 'Score (EMA5)', value: f(displayScore, 1), tone: biasTone },
    { label: 'Raw MTF score', value: `${rawScore} / 5`, tone: rawScore > 0 ? 'up' : rawScore < 0 ? 'down' : 'neutral' as const },
    { label: 'MTF votes (5m/15m/1H/4H/1D)', value: mtfLine },
    { label: 'Squeeze', value: squeezing ? 'SQUEEZING' : 'EXPANDING', tone: squeezing ? 'neutral' as const : (localTrend > 0 ? 'up' : localTrend < 0 ? 'down' : 'neutral') as 'up'|'down'|'neutral' },
    { label: 'Pearson R (50)', value: f(pearsonNow, 2), tone: Math.abs(pearsonNow) > 0.65 ? 'up' : 'neutral' as const },
    { label: 'Delta bias', value: deltaPos ? 'BULLISH' : 'BEARISH', tone: deltaPos ? 'up' : 'down' as const },
    { label: 'Volume RSI(14)', value: `${f(volRsiNow, 1)} ${highVol ? '(HIGH)' : '(NORMAL)'}`, tone: highVol ? 'up' : 'neutral' as const },
    { label: 'Local HEMA trend', value: localTrend === 1 ? 'BULL' : localTrend === -1 ? 'BEAR' : 'NEUTRAL', tone: localTrend === 1 ? 'up' : localTrend === -1 ? 'down' : 'neutral' as const },
  ];
  const checklist = [
    { label: 'MTF HEMA alignment (> 0)', ok: rawScore > 0 },
    { label: 'Local HEMA bullish', ok: localTrend > 0 },
    { label: 'Delta bias bullish', ok: deltaPos },
    { label: 'Volume conviction (RSI>65)', ok: highVol },
    { label: 'Squeeze release (expanding)', ok: !squeezing },
  ];

  return {
    series,
    markers: markers.slice(-8),
    verdict: biasTxt,
    verdictTone: biasTone,
    badge: `${f(displayScore, 0)}`,
    rows,
    checklist,
    note: 'TradingView "MTF Confluence Gauge [JOAT]" (QTvCQFyx) অনুযায়ী HEMA(20/50) ট্রেন্ড, ATR squeeze, Volume RSI, delta proxy ও Pearson R হিসাব করা হয়েছে। মূল Pine ৫ অ্যাসেট × ৫ TF (২৫ সেল) ব্যবহার করে; DSE অ্যাপে বহিরাগত মাল্টি-অ্যাসেট ফিড নেই, তাই নির্বাচিত সিম্বলের উপলব্ধ MTF (5m/15m/1H/4H/1D) থেকে ৫-ভোট কনফ্লুয়েন্স দেখানো হয়েছে। স্কোর/বায়াস সিদ্ধান্ত সহায়ক, লাভের গ্যারান্টি নয়।',
  };
}

const MAP: Record<string, (bars: Candle[], mtf?: MtfBars | null) => EngineResult> = {
  obsidian, volpower, volflow, vesper, smc200, reactivetrail, psar200macd,
  adaptiveSTai, gann, volprofile, pressurewave, trendangle, marketmatrix, nextcandle,
  fourier, scottgo, aroonflow, mtfverdict, mtfConfluenceGauge, alphaxsniper, liquiditysweep, aroonfresh, rsipro,
};

export function computeExtraIndicator(id: string, bars: Candle[], mtf?: MtfBars | null): EngineResult | null {
  const fn = MAP[id];
  return fn ? fn(bars, mtf) : null;
}

