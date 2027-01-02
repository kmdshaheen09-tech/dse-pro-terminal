import { computeExtraIndicator } from './indicatorEngineExtras';
import { computeHtfMacdPanels, type HtfMacdOptions, type HtfPanelData, type HtfPanelInfo } from './indicatorHtfMacd';
import { atr, bollinger, ema, macd, rsi, sma, strengthScore, supertrend } from '../../shared/indicators';
import type { Candle } from '../types';

export { DEFAULT_HTF_MACD_OPTIONS, tvHistColor } from './indicatorHtfMacd';
export type { HtfMacdOptions, HtfPanelData, HtfPanelInfo } from './indicatorHtfMacd';

export type IndicatorId = 'macd5' | 'spectra' | 'confluence' | 'zeroloop4in1' | 'primewave' | 'kalman' | 'earlyswing' | 'zigzag' | 'alphax' | 'trendmom' | 'adaptiveRsi' | 'rsiPattern' | "obsidian" | "volpower" | "volflow" | "vesper" | "smc200" | "reactivetrail" | "psar200macd" | "adaptiveSTai" | "gann" | "volprofile" | "pressurewave" | "trendangle" | "markettmatrix" | "nextcandle" | "fourier" | "scottgo" | "aroonflow" | "mtfverdict" | "mtfConfluenceGauge" | "alphaxsniper" | "liquiditysweep" | "aroonfresh" | "rsipro" | "trendduration" | "viprasol" | "ichimokulunqfx" | "pricevolbreakout" | "adaptivemtffusion" | "matestbarssince" | 'sequencesnap' | 'macdHtfPanels';

export interface IndicatorMeta {
  id: IndicatorId;
  name: string;
  short: string;
  hint: string;
  source: string;
}

export const INDICATORS: IndicatorMeta[] = [
  { id: 'macd5', name: 'MACD 5 in 1 Pro-Tool', short: 'MACD 5-in-1', hint: 'MACD + ৫ স্ট্র্যাটেজি + divergence', source: 'TtLghbTF' },
  { id: 'spectra', name: 'Spectra Inflection [JOAT]', short: 'Spectra Inflection', hint: 'Laguerre RSI + JMA + Schmitt state', source: 'uVdK0U8X' },
  { id: 'confluence', name: 'Confluence Suite', short: 'Confluence Suite', hint: 'Adaptive Supertrend + AI signal classifier', source: 'nnYHlJpL' },
  { id: 'zeroloop4in1', name: 'Zero-Loop 4-in-1 Confluence Suite [Pineify]', short: 'Zero-Loop 4-in-1', hint: 'Dual EMA ribbon + BB/Keltner squeeze + ATR trail + RSI/Vol confluence', source: 'lwKuQYuA' },
  { id: 'primewave', name: 'PrimeWave AI [AuraNex]', short: 'PrimeWave AI', hint: 'Adaptive Donchian Ichimoku + ৮-ফ্যাক্টর confluence + MTF', source: 'JQuwci97' },
  { id: 'kalman', name: 'Kalman SuperTrend Sentinel', short: 'Kalman SuperTrend Sentinel', hint: 'Kalman baseline + spike-proof Supertrend', source: 'HwjhOMQX' },
  { id: 'earlyswing', name: 'Early Swing Confirmation', short: 'Early Swing', hint: 'Fractal swing + stop/target levels', source: 'pfeLPEdE' },
  { id: 'zigzag', name: 'ZigZag Day Count + Month Shading', short: 'ZigZag Day Count', hint: 'ট্রেন্ড লেগ, দিন গণনা, মাস শেডিং', source: 'QwzWrPvN' },
  { id: 'alphax', name: '[ A L P H A X ] Swing Architect', short: 'AlphaX Swing Architect', hint: 'Swing projection + Fib 0.618/1/1.272/1.618', source: 'cxTiOA9V' },
  { id: 'trendmom', name: 'Advanced Trend Momentum [Alpha Extract]', short: 'Advanced Trend Momentum', hint: 'Dual EMA + RSI + pivot S/R', source: 'D2PYwt3y' },
  { id: 'adaptiveRsi', name: 'Adaptive RSI Supertrend [MarkitTick]', short: 'Adaptive RSI Supertrend', hint: 'ARSI + oscillator Supertrend + Entry/SL/TP', source: 'lKGFmFUB' },
  { id: 'rsiPattern', name: 'RSI Pattern Matcher & Forward Projection', short: 'RSI Pattern Matcher', hint: 'Historical RSI analogs + forward projection', source: 'HxZmYT4c' },
  { id: "obsidian", name: "Obsidian Trend Relay [JOAT]", short: "Obsidian Trend Relay", hint: "Zero-lag EMA + SuperTrend + ribbon + 3vote", source: "YH1DnW4I" },
  { id: "volpower", name: "Volatility Power Zones", short: "Volatility Power Zones", hint: "WVF + ATR band + Omega score", source: "G6NfG3eM" },
  { id: "volflow", name: "Volatility Price Flow", short: "Volatility Price Flow", hint: "deviation + body/wick band + VWAP", source: "bIltvgis" },
  { id: "vesper", name: "Vesper Structure Ledger [JOAT]", short: "Vesper Structure Ledger", hint: "fractal ledger + HH/HL structure", source: "AoyVyHM5" },
  { id: "smc200", name: "SMC PRO EMA 200 + Auto Targets [Thomas-Sterling]", short: "SMC PRO EMA200", hint: "EMA200 + swing + 1R/2R/3R", source: "QDF9oLAu" },
  { id: "reactivetrail", name: "Reactive Trail System [WillyAlgoTrader]", short: "Reactive Trail", hint: "ATR reactive trailing flip", source: "73fIFFEV" },
  { id: "psar200macd", name: "Parabolic SAR + EMA 200 + MACD Signals", short: "SAR + EMA200 + MACD", hint: "SAR + EMA200 + MACD confirm", source: "eevVxLxD" },
  { id: "adaptiveSTai", name: "Adaptive SuperTrend AI - Regime-Tuned [Dots3Red]", short: "Adaptive SuperTrend AI", hint: "ATR-regime adaptive Supertrend", source: "ZKzpGyvs" },
  { id: "gann", name: "Gann Octave Pro - Angles & Time Cycles", short: "Gann Octave Pro", hint: "octave 1/8 levels + ATR", source: "aaYkgBW2" },
  { id: "volprofile", name: "Volume Profile Anatomies (D / B / P / Double Zone)", short: "Volume Profile Anatomy", hint: "POC / VAH / VAL proxy", source: "cpHBt1Ra" },
  { id: "pressurewave", name: "Pressure Wave Meter", short: "Pressure Wave Meter", hint: "EMA5-21 wave + EMA8 signal", source: "3MxkcU4Z" },
  { id: "trendangle", name: "Trendline Angle Pro V6 (Degree + Strategy)", short: "Trendline Angle Pro", hint: "regression slope degree", source: "DUCODGjC" },
  { id: "markettmatrix", name: "Market Matrix (Zeiierman)", short: "Market Matrix", hint: "5-factor 0-100 matrix", source: "r72jbjT4" },
  { id: "nextcandle", name: "Next Candle Predictor", short: "Next Candle Predictor", hint: "Pine v5: বডি + উইক + ভলিউম স্ট্রেংথ → Bullish/Bearish/Neutral + ১০-বার প্রজেকশন", source: "dwVbPC7Z" },
  { id: "fourier", name: "Adaptive Fourier Future Prediction [KG]", short: "Adaptive Fourier", hint: "DFT সাইকেল ফিট + সামনের দামের প্রজেকশন", source: "f8d71p5Q" },
  { id: "scottgo", name: "SCOTTGO Advanced MACD", short: "SCOTTGO MACD", hint: "MACD + হিস্টোগ্রাম মোমেন্টাম + জিরো-লাইন ফিল্টার", source: "rZvADvIb" },
  { id: "aroonflow", name: "Aroon Money Flow Confluence [MarkitTick]", short: "Aroon Money Flow", hint: "Aroon trend + MFI ভলিউম কনফ্লুয়েন্স", source: "ZfJ2hD57" },
  { id: "mtfverdict", name: "Multi-Timeframe Trend Dashboard Verdict with Track Record", short: "MTF Trend Verdict", hint: "মাল্টি-টাইমফ্রেম ট্রেন্ড ভার্ডিক্ট + ট্র্যাক রেকর্ড", source: "mdMhYucY" },
  { id: "mtfConfluenceGauge", name: "MTF Confluence Gauge [JOAT]", short: "MTF Confluence", hint: "HEMA ট্রেন্ড + squeeze + volume RSI + delta + Pearson R কনফ্লুয়েন্স স্কোর", source: "QTvCQFyx" },
  { id: "alphaxsniper", name: "[ A L P H A X ] Sniper - Tiered Entry TP SL Levels", short: "AlphaX Sniper", hint: "Tiered entry + TP/SL + ট্রেন্ড স্নাইপার লেভেল", source: "gAw6SBoo" },
  { id: "liquiditysweep", name: "Liquidity Sweeps + BOS + Order Blocks [Thomas]", short: "Liquidity Sweep BOS", hint: "Liquidity sweep + BOS + order block জোন", source: "Bbft6oVM" },
  { id: "aroonfresh", name: "Aroon Trend Freshness [AGPro Series]", short: "Aroon Freshness", hint: "Aroon recency + freshness score + lifecycle state", source: "P110B3Q6" },
  { id: "rsipro", name: "RSI Pro - Advanced Relative Strength & Momentum Analyzer", short: "RSI Pro", hint: "RSI + MA/BB + divergence + failure swing + momentum", source: "zV4bAZuO" },
  { id: "trendduration", name: "Trend Duration Forecast [ChartPrime]", short: "Trend Duration", hint: "HMA trend + ট্রেন্ড দৈর্ঘ্য ও গড় probable length", source: "L3SJFfAQ" },
  { id: "viprasol", name: "Viprasol Quantum Market X-Ray", short: "Quantum X-Ray", hint: "Liquidity/sweep/trap/pressure/displacement/vacuum/exhaustion", source: "u0igi8zn" },
  { id: "ichimokulunqfx", name: "Ichimoku Cloud, Kumo Breakout & TK Cross Stats [LunqFX]", short: "Ichimoku Kumo Stats", hint: "Tenkan/Kijun/Kumo/Chikou + ৫-চেক + ১ ATR ফলো-থ্রু স্ট্যাটস", source: "9k6JcoYs" },
  { id: "pricevolbreakout", name: "Price and Volume Breakout Buy Strategy [TradeDots]", short: "P&V Breakout", hint: "৬০-বার প্রাইস+ভলিউম ব্রেকআউট · SMA(200) ট্রেন্ড · ৫-দিন এক্সিট", source: "jc2hs2qK" },
  { id: "adaptivemtffusion", name: "Adaptive MTF Trend Fusion [AlgoPro]", short: "Adaptive MTF Fusion", hint: "৩-MTF THMA(100)+VWAP(100) ফিউশন · ATR বাফার · রিবন · Flip/Retest", source: "rehtVqWA" },
  { id: "matestbarssince", name: "MA test bars since [TradeStation]", short: "MA Bars Since", hint: "কত বার ধরে দাম MA স্পর্শ/ক্রস করেনি · SMA/EMA/HMA/WMA/VWMA", source: "SgGMKJRi" },
  { id: 'sequencesnap', name: 'Sequence Snap | RSI-Confirmed Reversal Scalper', short: 'Sequence Snap', hint: 'রিভার্সাল ক্যান্ডেল + ৫-ক্যান্ডেল রান + RSI ফিল্টার · fixed SL/1.5R TP', source: '49jNhJXM' },
  { id: 'macdHtfPanels', name: 'MACD with HTF Panels [theUltimator5]', short: 'MACD HTF Panels', hint: 'MACD(12,26,9) + ৪টি HTF সাইড প্যানেল ও সিগন্যাল টেবিল', source: 'pUwmpOyc' },
];

export interface Series {
  name: string;
  values: (number | null)[];
  color: string;
  pane: 'price' | 'osc';
  kind?: 'line' | 'hist';
  width?: 1 | 2;
  style?: 'solid' | 'dotted' | 'dashed';
  /** Optional text label drawn at the last finite point (used by forward projections). */
  label?: { text: string; color?: string; position?: 'aboveBar' | 'belowBar' | 'inBar' };
  /** Osc histograms live on a zero-centred overlay scale, lines on the 0–100 scale. */
  scale?: 'main' | 'hist';
  /** Pine `linewidth` for histogram style — >1 uses a wider custom column renderer. */
  histWidth?: number;
  /** Per-point colours (LineData / HistogramData both accept `color`). */
  colors?: (string | null)[];
  /** Paint a translucent band between this line and the named partner series. */
  fillTo?: string;
  fillColor?: string;
  /** Horizontal reference lines for oscillator panes. */
  guides?: { value: number; color: string; style?: 'solid' | 'dotted' | 'dashed' }[];
}

export interface Marker {
  time: string | number;
  position: 'belowBar' | 'aboveBar' | 'inBar';
  color: string;
  shape: 'arrowUp' | 'arrowDown' | 'circle' | 'square';
  text: string;
  /** Oscillator labels belong on the osc pane, cross arrows on the price pane. */
  pane?: 'price' | 'osc';
  /** Pine marker size (layered circles approximate TradingView glow). */
  size?: number;
  /** Stable dedupe key when several glow layers share a bar and empty text. */
  key?: string;
}

export interface SummaryRow { label: string; value: string; tone?: 'up' | 'down' | 'neutral' }
export interface CheckRow { label: string; ok: boolean }
export interface DashboardData { title: string; rows: SummaryRow[] }

export interface EngineResult {
  series: Series[];
  markers: Marker[];
  verdict: string;
  verdictTone: 'up' | 'down' | 'neutral';
  badge?: string;
  rows: SummaryRow[];
  checklist?: CheckRow[];
  note: string;
  /** Per-bar candle body/wick colour override (glow candles / breakout recolor). */
  candleColors?: (string | null)[];
  /** Pine-style on-chart dashboard table. */
  dashboard?: DashboardData;
  /** HTF side-panel mini-charts (MACD with HTF Panels). */
  htfPanels?: HtfPanelData[];
  htfPanelInfo?: HtfPanelInfo;
}

/** Optional higher-timeframe candles for indicators with an MTF panel. */
export interface MtfBars {
  '5m'?: Candle[];
  '15m'?: Candle[];
  '1h'?: Candle[];
  '4h'?: Candle[];
  '1D'?: Candle[];
  '1w'?: Candle[];
}


const f = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d));
const p = (v: number | null | undefined, d = 1) => (v == null || !Number.isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(d)}%`);
const last = <T,>(a: (T | null)[]): T | null => (a.length ? a[a.length - 1] : null);
const tone = (v: number | null): 'up' | 'down' | 'neutral' => (v == null ? 'neutral' : v > 0 ? 'up' : v < 0 ? 'down' : 'neutral');
const clean = (v: number | null | undefined): number | null => (v != null && Number.isFinite(v) ? v : null);
const clampNum = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const nzNum = (v: number | null | undefined, fallback: number) => clean(v) ?? fallback;

function empty(note: string): EngineResult {
  return { series: [], markers: [], verdict: 'প্রস্তুত নয়', verdictTone: 'neutral', rows: [], note };
}

/* ---------------------------------------------------------- 1. MACD 5-in-1 */
function macd5(bars: Candle[]): EngineResult {
  // Pine v4 (HamidBox) defaults: Fast=12 Slow=26 Signal=9, source=close,
  // Oscillator=EMA, Signal=EMA. This is an indicator-panel equivalent (no strategy/backtest/bot).
  const closes = bars.map((c) => c.close);
  const highs = bars.map((c) => c.high);
  const lows = bars.map((c) => c.low);
  const fastLen = 12;
  const slowLen = 26;
  const signalLen = 9;
  const m = macd(closes, fastLen, slowLen, signalLen); // EMA/EMA, matches default

  const n = closes.length;
  const i = n - 1;
  const macdNow = clean(m.macd[i]);
  const sigNow = clean(m.signal[i]);
  const histNow = clean(m.histogram[i]);
  const macdPrev = i > 0 ? clean(m.macd[i - 1]) : null;
  const sigPrev = i > 0 ? clean(m.signal[i - 1]) : null;
  const histPrev = i > 0 ? clean(m.histogram[i - 1]) : null;

  const crossUp = macdNow != null && sigNow != null && macdPrev != null && sigPrev != null && macdPrev <= sigPrev && macdNow > sigNow;
  const crossDown = macdNow != null && sigNow != null && macdPrev != null && sigPrev != null && macdPrev >= sigPrev && macdNow < sigNow;
  const macdGrtrSignal = macdNow != null && sigNow != null && macdNow > sigNow;

  // S2: MACD + OverBought (default OB level 0.0). Trade allowed only when MACD and Signal are below OB.
  const obLevel = 0.0;
  const belowOb = macdNow != null && sigNow != null && macdNow < obLevel && sigNow < obLevel;
  const s2Buy = crossUp && belowOb;
  const s2Sell = crossDown;

  // S3: MACD + Close > MA (default EMA 21). Pine checks current or any of previous 1..3 closes against MA.
  const maLen = 21;
  const maSignal = ema(closes, maLen);
  const maNow = clean(maSignal[i]);
  const closeAboveMaRecent = [0, 1, 2, 3].some((k) => {
    const j = i - k;
    if (j < 0) return false;
    const mv = clean(maSignal[j]);
    return mv != null && closes[j] > mv;
  });
  const closeBelowMaRecent = [0, 1, 2, 3].some((k) => {
    const j = i - k;
    if (j < 0) return false;
    const mv = clean(maSignal[j]);
    return mv != null && closes[j] < mv;
  });
  // Pine source S3 sell uses (close > MA_signal || close[1]<MA_signal[1]...) as first term — kept faithful to source intent via closeBelowMaRecent for sell.
  const s3Buy = crossUp && closeAboveMaRecent;
  const s3Sell = crossDown && closeBelowMaRecent;

  // S4: MACD + MA-ZONE (default EMA 21 on high/low). Pine compares close to zone high MA for buy; sell compares close below zone high in source.
  const zoneLen = 21;
  const zoneHi = ema(highs, zoneLen);
  const zoneLo = ema(lows, zoneLen);
  const aboveZoneRecent = [0, 1, 2, 3].some((k) => {
    const j = i - k;
    if (j < 0) return false;
    const zv = clean(zoneHi[j]);
    return zv != null && closes[j] > zv;
  });
  const belowZoneRecent = [0, 1, 2, 3].some((k) => {
    const j = i - k;
    if (j < 0) return false;
    const zv = clean(zoneHi[j]);
    return zv != null && closes[j] < zv;
  });
  const s4Buy = crossUp && aboveZoneRecent;
  const s4Sell = crossDown && belowZoneRecent;

  // S5: MACD + RSI-OB. RSI length 14, entry 50, no-entry/OB 70.
  const rsiArr = rsi(closes, 14);
  const rsiNow = clean(rsiArr[i]);
  const rsiEntry = 50;
  const rsiOb = 70;
  const rsiEnBuy = rsiNow != null && rsiNow > rsiEntry && rsiNow < rsiOb;
  const s5Buy = crossUp && rsiEnBuy;
  const s5Sell = crossDown;

  const bull = macdGrtrSignal || (histNow ?? 0) > 0;
  const activeSignals = [crossUp || crossDown, belowOb, closeAboveMaRecent, aboveZoneRecent, rsiEnBuy].filter(Boolean).length;

  const markers: Marker[] = [];
  // Mark recent crossovers (last 120 bars) for context.
  for (let j = Math.max(1, n - 120); j < n; j++) {
    const a = clean(m.macd[j - 1]);
    const b = clean(m.signal[j - 1]);
    const a2 = clean(m.macd[j]);
    const b2 = clean(m.signal[j]);
    if (a == null || b == null || a2 == null || b2 == null) continue;
    if (a <= b && a2 > b2) markers.push({ time: bars[j].time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: 'MACD↑' });
    else if (a >= b && a2 < b2) markers.push({ time: bars[j].time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: 'MACD↓' });
  }
  // Ensure latest crossover is labeled clearly.
  if (crossUp && !markers.some((mk) => mk.time === bars[i].time && mk.text === 'MACD↑')) {
    markers.push({ time: bars[i].time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: 'MACD↑' });
  } else if (crossDown && !markers.some((mk) => mk.time === bars[i].time && mk.text === 'MACD↓')) {
    markers.push({ time: bars[i].time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: 'MACD↓' });
  }

  const checklist = [
    { label: 'S1 · MACD crossover', ok: crossUp || crossDown ? true : macdGrtrSignal },
    { label: 'S2 · MACD < OB (0.0) filter', ok: belowOb },
    { label: `S3 · Close > EMA(${maLen})`, ok: closeAboveMaRecent },
    { label: `S4 · Close > MA zone high EMA(${zoneLen})`, ok: aboveZoneRecent },
    { label: `S5 · RSI(${rsiEntry}-${rsiOb})`, ok: rsiEnBuy },
  ];

  // Histogram 4-color (TV MACD style): strong/weak bull/bear
  const histColors = (m.histogram as (number | null)[]).map((v, j) => {
    if (v == null) return '#26A69A';
    const prevH = j > 0 ? clean(m.histogram[j - 1]) : null;
    if (v >= 0) return prevH != null && v >= prevH ? '#26A69A' : '#B2DFDB';
    return prevH != null && v < prevH ? '#FF5252' : '#FFCDD2';
  });

  return {
    series: [
      { name: 'MACD', values: m.macd, color: '#2962FF', pane: 'osc', width: 2 },
      { name: 'Signal', values: m.signal, color: '#FF6D00', pane: 'osc', width: 2 },
      { name: 'Histogram', values: m.histogram, color: '#26A69A', colors: histColors, pane: 'osc', kind: 'hist' },
      { name: 'OB (0.0)', values: Array(n).fill(obLevel), color: '#e91e63', pane: 'osc', width: 1 },
    ],
    markers,
    verdict: crossUp ? 'MACD BUY (Cross Up)' : crossDown ? 'MACD SELL (Cross Down)' : bull ? 'BULLISH' : 'BEARISH',
    verdictTone: crossDown ? 'down' : crossUp ? 'up' : bull ? 'up' : 'down',
    badge: `${activeSignals}/5`,
    rows: [
      { label: 'MACD', value: f(macdNow, 4), tone: tone(macdNow) },
      { label: 'Signal', value: f(sigNow, 4), tone: tone(sigNow) },
      { label: 'Histogram', value: f(histNow, 4), tone: tone(histNow) },
      { label: 'Histogram momentum', value: histNow == null || histPrev == null ? '—' : histNow >= histPrev ? 'বাড়ছে' : 'কমছে', tone: histNow != null && histPrev != null ? (histNow >= histPrev ? 'up' : 'down') : 'neutral' },
      { label: 'Cross', value: crossUp ? 'Bullish crossover' : crossDown ? 'Bearish crossunder' : macdGrtrSignal ? 'MACD > Signal' : 'MACD < Signal', tone: crossUp || macdGrtrSignal ? 'up' : 'down' },
      { label: `EMA(${maLen})`, value: f(maNow, 2), tone: maNow != null && closes[i] > maNow ? 'up' : 'down' },
      { label: `Zone High/Low EMA(${zoneLen})`, value: `${f(clean(zoneHi[i]), 2)} / ${f(clean(zoneLo[i]), 2)}` },
      { label: 'RSI(14)', value: f(rsiNow, 2), tone: rsiNow != null ? (rsiNow > rsiOb ? 'down' : rsiNow >= rsiEntry ? 'up' : 'neutral') : 'neutral' },
      { label: 'S1', value: crossUp ? 'BUY' : crossDown ? 'SELL' : macdGrtrSignal ? 'Bullish' : 'Bearish', tone: crossDown ? 'down' : 'up' },
      { label: 'S2 (OB<0)', value: s2Buy ? 'BUY' : s2Sell ? 'SELL' : belowOb ? 'Ready' : 'Blocked', tone: s2Sell ? 'down' : s2Buy ? 'up' : belowOb ? 'neutral' : 'down' },
      { label: 'S3 (Close>EMA)', value: s3Buy ? 'BUY' : s3Sell ? 'SELL' : closeAboveMaRecent ? 'Filter OK' : 'Filter off', tone: s3Sell ? 'down' : s3Buy ? 'up' : closeAboveMaRecent ? 'neutral' : 'down' },
      { label: 'S4 (MA Zone)', value: s4Buy ? 'BUY' : s4Sell ? 'SELL' : aboveZoneRecent ? 'Filter OK' : 'Filter off', tone: s4Sell ? 'down' : s4Buy ? 'up' : aboveZoneRecent ? 'neutral' : 'down' },
      { label: 'S5 (RSI 50-70)', value: s5Buy ? 'BUY' : s5Sell ? 'SELL' : rsiEnBuy ? 'Filter OK' : 'Filter off', tone: s5Sell ? 'down' : s5Buy ? 'up' : rsiEnBuy ? 'neutral' : 'down' },
    ],
    checklist,
    note: 'HamidBox "MACD [5-in-1] V2" (Pine v4) এর সমতুল্য ইন্ডিকেটর-ভিউ: EMA MACD(12,26,9), Signal EMA(9), Histogram। S1=MACD cross, S2=OB filter (MACD ও Signal < 0.0), S3=Close EMA(21) filter (শেষ ৪ বার), S4=MA Zone High/Low EMA(21), S5=RSI(14) 50-70। এটা Pine strategy/backtest নয়; signal/filter অবস্থা দেখায়। MTF/ডাটা সোর্সের সীমাবদ্ধতা summary warning-এ দেখানো হয়।',
  };
}

/* ------------------------------------ 2c. Viprasol Quantum Market X-Ray (u0igi8zn) */
function clampSafe(x:number, lo:number, hi:number){ return Math.max(lo, Math.min(hi,x)); }
function clamp01Safe(x:number){ return Math.max(0, Math.min(1,x)); }
function avgTailRatio(bars:Candle[], len:number, upper:boolean){
  const n=bars.length; const from=Math.max(0,n-len); let s=0,c=0;
  for(let i=from;i<n;i++){ const r=bars[i].high-bars[i].low; if(r<=0) continue; const uw=(bars[i].high-Math.max(bars[i].open,bars[i].close))/r; const lw=(Math.min(bars[i].open,bars[i].close)-bars[i].low)/r; s += upper?uw:lw; c++; }
  return c? s/c : 0;
}
function smaArr(values:number[], period:number):(number|null)[]{
  const out:(number|null)[] = Array(values.length).fill(null);
  let sum=0;
  for(let i=0;i<values.length;i++){
    sum += values[i];
    if (i>=period) sum -= values[i-period];
    if (i>=period-1) out[i]=sum/period;
  }
  return out;
}
function rma(values:number[], period:number):(number|null)[]{
  const out:(number|null)[] = Array(values.length).fill(null);
  const p=Math.max(1,Math.floor(period));
  if(values.length===0) return out;
  let prev:number|null=null; let sum=0;
  for(let i=0;i<values.length;i++){
    const v=values[i];
    if (i < p){ sum += v; if(i===p-1){ prev=sum/p; out[i]=prev; } }
    else { prev = prev==null ? v : ((prev*(p-1))+v)/p; out[i]=prev; }
  }
  return out;
}

function viprasol(bars: Candle[]): EngineResult {
  const n = bars.length;
  if (n < 30) return { series: [], markers: [], verdict: 'INSUFFICIENT DATA', verdictTone: 'neutral', rows: [], note: 'কমপক্ষে ~30 ক্যান্ডেল দরকার।' };

  // Inputs (defaults from Pine)
  const atrLen = 14;
  const swingLen = 5;
  const relVolLen = 20;
  const eqTolAtr = 0.15;
  const zoneAtr = 0.20;
  const maxLevels = 6;
  const minSweepStr = 40;
  const minPenAtr = 0.03;
  const trapLen = 20;
  const trapWin = 6;
  const pressLen = 8;
  const waveLen = 21;
  const waveAmp = 1.2;
  const dispMult = 1.3;
  const dispVolMin = 1.2;
  const dispMinScore = 45;
  const exhEarlyThr = 45;
  const exhConfThr = 32;
  const vacMinAtr = 0.40;
  const vacLook = 40;
  const vacIntMax = 2.5;
  const gravTargets = 3;

  const closes = bars.map(b=>b.close);
  const highs = bars.map(b=>b.high);
  const lows = bars.map(b=>b.low);
  const opens = bars.map(b=>b.open);
  const vols = bars.map(b=>b.volume ?? 0);
  const hasVol = vols.some(v=>v>0);

  const tr: number[] = Array(n).fill(0);
  for (let i=0;i<n;i++){
    const prevClose = i>0 ? closes[i-1] : closes[i];
    tr[i] = Math.max(highs[i]-lows[i], Math.abs(highs[i]-prevClose), Math.abs(lows[i]-prevClose));
  }
  const atrArr = rma(tr, atrLen).map(v=>v ?? 0);
  const atrSArr = atrArr.map(a=>Math.max(a, 1e-9));

  const volSma = smaArr(vols.map(v=>v), relVolLen);
  const relVolArr: number[] = Array(n).fill(1);
  for (let i=0;i<n;i++){
    const vs = volSma[i];
    relVolArr[i] = (hasVol && vs != null && vs > 0) ? (vols[i]/vs) : 1.0;
  }

  // core pressure per bar
  const bullEArr: (number|null)[] = Array(n).fill(null);
  const bearEArr: (number|null)[] = Array(n).fill(null);
  const netArr: (number|null)[] = Array(n).fill(null);
  const bullRawArr: (number|null)[] = Array(n).fill(null);
  const bearRawArr: (number|null)[] = Array(n).fill(null);
  for (let i=0;i<n;i++){
    const aS = atrSArr[i];
    const r = highs[i]-lows[i];
    const body = Math.abs(closes[i]-opens[i]);
    const upW = highs[i]-Math.max(opens[i],closes[i]);
    const loW = Math.min(opens[i],closes[i]) - lows[i];
    const cp = r>0 ? (closes[i]-lows[i])/r : 0.5;
    const momUp = clamp01Safe(((closes[i] - closes[Math.max(0,i-3)]) / (aS*3.0)));
    const momDn = clamp01Safe(((closes[Math.max(0,i-3)] - closes[i]) / (aS*3.0)));
    const rW = clampSafe(r/aS, 0.3, 2.0);
    const vW = clampSafe(relVolArr[i], 0.5, 2.0);
    const bullRaw = 0.35 * (closes[i]>opens[i] && r>0 ? body/r : 0.0) + 0.30 * cp + 0.15 * (r>0 ? loW/r : 0.0) + 0.20 * momUp;
    const bearRaw = 0.35 * (closes[i]<opens[i] && r>0 ? body/r : 0.0) + 0.30 * (1.0-cp) + 0.15 * (r>0 ? upW/r : 0.0) + 0.20 * momDn;
    bullRawArr[i]=bullRaw*rW*vW;
    bearRawArr[i]=bearRaw*rW*vW;
  }
  const bullE = ema(bullRawArr.map(v=>v ?? 0), pressLen);
  const bearE = ema(bearRawArr.map(v=>v ?? 0), pressLen);
  for (let i=0;i<n;i++){
    const bE=bullE[i]; const rE=bearE[i];
    bullEArr[i]=bE; bearEArr[i]=rE;
    if (bE!=null && rE!=null){ const t=bE+rE; netArr[i]=t>0 ? (bE-rE)/t : 0; }
  }

  // pressure state
  const pStateArr: number[] = Array(n).fill(0);
  let pState = 0;
  for (let i=0;i<n;i++){
    const net = netArr[i];
    if (net != null){ if (net>0.10) pState=1; else if (net < -0.10) pState=-1; }
    pStateArr[i]=pState;
  }

  // wave core + amplitudes (EMA-smoothed like Pine)
  const hl2 = bars.map(b=>(b.high+b.low)/2);
  const waveMidArr = ema(hl2, waveLen);
  const bullAmpRaw: (number|null)[] = Array(n).fill(null);
  const bearAmpRaw: (number|null)[] = Array(n).fill(null);
  for (let i=0;i<n;i++){
    const bE=bullEArr[i]; const rE=bearEArr[i];
    if (bE==null || rE==null) continue;
    const tot=bE+rE; const bullShare = tot>0 ? bE/tot : 0.5;
    const amp0 = atrSArr[i]*waveAmp;
    bullAmpRaw[i] = amp0*(0.25 + bullShare);
    bearAmpRaw[i] = amp0*(0.25 + (1.0-bullShare));
  }
  const bullAmpArr = ema(bullAmpRaw.map(v=>v ?? (atrSArr[0]*waveAmp*0.75)), 3);
  const bearAmpArr = ema(bearAmpRaw.map(v=>v ?? (atrSArr[0]*waveAmp*0.75)), 3);
  const waveUpper: (number|null)[] = Array(n).fill(null);
  const waveLower: (number|null)[] = Array(n).fill(null);
  for (let i=0;i<n;i++){
    const mid = waveMidArr[i];
    const bA = bullAmpArr[i]; const rA = bearAmpArr[i];
    if (mid==null || bA==null || rA==null) continue;
    waveUpper[i] = mid + bA;
    waveLower[i] = mid - rA;
  }

  // displacement
  const dispMarkers: Marker[] = [];
  const dispUpIdx: number[] = [];
  const dispDnIdx: number[] = [];
  let energy = 0;
  const energyArr: (number|null)[] = Array(n).fill(null);
  const dispZoneLines: Series[] = [];
  for (let i=0;i<n;i++){
    const aS=atrSArr[i]; const r=highs[i]-lows[i]; const body=Math.abs(closes[i]-opens[i]);
    const closePos = r>0 ? (closes[i]-lows[i])/r : 0.5;
    const bodyAtr = body/aS;
    const rawUp = closes[i]>opens[i] && r>0 && bodyAtr>=dispMult && (body/r)>=0.6 && closePos>=0.70 && (!hasVol || relVolArr[i]>=dispVolMin);
    const rawDn = closes[i]<opens[i] && r>0 && bodyAtr>=dispMult && (body/r)>=0.6 && closePos<=0.30 && (!hasVol || relVolArr[i]>=dispVolMin);
    const dirPos = rawUp ? closePos : (1.0-closePos);
    const dispScore = 35.0*clamp01Safe(bodyAtr/(dispMult*1.8)) + 25.0*(hasVol?clamp01Safe(relVolArr[i]/2.5):0.5) + 25.0*dirPos + 15.0*clamp01Safe((r/aS)/(dispMult*2.0));
    const isUp = rawUp && dispScore>=dispMinScore;
    const isDn = rawDn && dispScore>=dispMinScore;
    if (isUp){ dispUpIdx.push(i); dispMarkers.push({time:bars[i].time, position:'belowBar', color:'#00FF9C', shape:'arrowUp', text:`DISP ↑ ${dispScore.toFixed(0)}`}); }
    if (isDn){ dispDnIdx.push(i); dispMarkers.push({time:bars[i].time, position:'aboveBar', color:'#FF2D55', shape:'arrowDown', text:`DISP ↓ ${dispScore.toFixed(0)}`}); }
    energy = Math.max((isUp||isDn)?dispScore:0, energy*0.88);
    energyArr[i]=energy;
  }
  // map recent displacement zones as thin lines (TV box approximation).
  // TV spec: a later candle closing through the displacement body's midpoint
  // removes that zone (mitigated/invalidated).
  const rawRecentDisp = [...dispUpIdx.map(i=>({i,up:true})), ...dispDnIdx.map(i=>({i,up:false}))].filter(x=>x.i>=n-80);
  const recentDisp = rawRecentDisp.filter(d=>{
    const bodyMid = (opens[d.i]+closes[d.i])/2;
    for (let k=d.i+1;k<n;k++){
      const crossed = d.up ? closes[k] < bodyMid : closes[k] > bodyMid;
      if (crossed) return false;
    }
    return true;
  }).slice(-8);
  recentDisp.forEach((d, idx) => {
    const b = bars[d.i];
    const top = Math.max(b.open,b.close);
    const bot = Math.min(b.open,b.close);
    const col = d.up ? 'rgba(0,229,255,0.35)' : 'rgba(168,85,247,0.35)';
    const from = d.i;
    const valsTop:(number|null)[] = Array(n).fill(null);
    const valsBot:(number|null)[] = Array(n).fill(null);
    for (let k=from;k<n;k++){ valsTop[k]=top; valsBot[k]=bot; }
    dispZoneLines.push({ name:`DispZone${idx}T`, values:valsTop, color:col, pane:'price', width:1, style:'dotted' });
    dispZoneLines.push({ name:`DispZone${idx}B`, values:valsBot, color:col, pane:'price', width:1, style:'dotted', fillTo:`DispZone${idx}T`, fillColor:d.up?'rgba(0,229,255,0.08)':'rgba(168,85,247,0.08)' });
  });

  // confirmed pivots + liquidity levels
  type Lvl = {price:number; bar:number; isHigh:boolean; touches:number; strength:number; half:number; swept:boolean; sweptBar?:number};
  const highsLvls: Lvl[] = [];
  const lowsLvls: Lvl[] = [];
  const sweepMarkers: Marker[] = [];
  const eqMarkers: Marker[] = [];
  let sweepBull=0, sweepBear=0;

  function addLevel(price:number, barIdx:number, isHigh:boolean){
    const arr = isHigh ? highsLvls : lowsLvls;
    const aS = atrSArr[barIdx] ?? atrSArr[Math.max(0,barIdx-1)] ?? 1;
    for (const lv of arr){
      if (!lv.swept && Math.abs(lv.price-price) <= eqTolAtr*aS){
        lv.touches += 1;
        lv.strength = Math.min(100, lv.strength + 15);
        lv.price = (lv.price + price)/2;
        eqMarkers.push({time:bars[barIdx].time, position: isHigh?'aboveBar':'belowBar', color:'#FF2BD6', shape:'circle', text: isHigh?'EQH':'EQL'});
        return;
      }
    }
    const half = zoneAtr*aS;
    const strength = 55; // base; actual sweep strength is computed at sweep time
    arr.push({price, bar:barIdx, isHigh, touches:1, strength, half, swept:false});
    const active = arr.filter(x=>!x.swept);
    while (active.length > maxLevels) { const rm = active.shift()!; const ix=arr.indexOf(rm); if(ix>=0) arr.splice(ix,1); }
  }

  for (let i=0;i<n;i++){
    const aS = atrSArr[i];
    const p = i - swingLen;
    if (p >= swingLen){
      let isPH=true, isPL=true;
      for (let k=p-swingLen;k<=p+swingLen;k++){
        if (k===p) continue;
        if (!(highs[p] > highs[k])) isPH=false;
        if (!(lows[p] < lows[k])) isPL=false;
      }
      if (i === p + swingLen){ // confirm once
        if (isPH) addLevel(highs[p], p, true);
        if (isPL) addLevel(lows[p], p, false);
      }
    }

    // close beyond level removes it (per spec)
    for (const lv of highsLvls){ if (!lv.swept && closes[i] > lv.price + lv.half) { lv.swept = true; lv.sweptBar = i; } }
    for (const lv of lowsLvls){ if (!lv.swept && closes[i] < lv.price - lv.half) { lv.swept = true; lv.sweptBar = i; } }

    const r = Math.max(1e-9, highs[i]-lows[i]);
    const upW = highs[i]-Math.max(opens[i],closes[i]);
    const loW = Math.min(opens[i],closes[i]) - lows[i];

    for (const lv of highsLvls){
      if (lv.swept) continue;
      const pen = highs[i] - lv.price;
      const closeBack = closes[i] < lv.price;
      if (pen >= minPenAtr*aS && closeBack){
        const penScore = 25 * clamp01Safe(pen / (aS*0.6));
        const rejScore = 30 * clamp01Safe((upW / r) / 0.8); // rejection wick
        const closeDistScore = 15 * clamp01Safe((lv.price - closes[i]) / Math.max(aS*0.5,1e-9));
        const volScore = 15 * (hasVol ? clamp01Safe(relVolArr[i] / 2.0) : 0.5);
        const levelScore = 15 * clamp01Safe(lv.strength / 100);
        const sweepStrength = Math.round(penScore + rejScore + closeDistScore + volScore + levelScore);
        if (sweepStrength >= minSweepStr){
          lv.swept = true; lv.sweptBar = i; sweepBear++;
          sweepMarkers.push({time:bars[i].time, position:'aboveBar', color:'#FF2D55', shape:'circle', text:`SWEEP ↓ ${sweepStrength}`});
        }
      }
    }
    for (const lv of lowsLvls){
      if (lv.swept) continue;
      const pen = lv.price - lows[i];
      const closeBack = closes[i] > lv.price;
      if (pen >= minPenAtr*aS && closeBack){
        const penScore = 25 * clamp01Safe(pen / (aS*0.6));
        const rejScore = 30 * clamp01Safe((loW / r) / 0.8);
        const closeDistScore = 15 * clamp01Safe((closes[i] - lv.price) / Math.max(aS*0.5,1e-9));
        const volScore = 15 * (hasVol ? clamp01Safe(relVolArr[i] / 2.0) : 0.5);
        const levelScore = 15 * clamp01Safe(lv.strength / 100);
        const sweepStrength = Math.round(penScore + rejScore + closeDistScore + volScore + levelScore);
        if (sweepStrength >= minSweepStr){
          lv.swept = true; lv.sweptBar = i; sweepBull++;
          sweepMarkers.push({time:bars[i].time, position:'belowBar', color:'#00E5FF', shape:'circle', text:`SWEEP ↑ ${sweepStrength}`});
        }
      }
    }
  }

  // traps (failed breakouts) - spec: close beyond prior 20-bar high/low + 0.05*ATR, fails back inside within 6 bars
  const trapMarkers: Marker[] = [];
  let bullTrap=0, bearTrap=0; // bullTrap = trapped sellers (failed downside), bearTrap = trapped buyers (failed upside)
  let pendingBullTrap: {level:number; bar:number} | null = null; // breakout up -> may fail down (trapped buyers)
  let pendingBearTrap: {level:number; bar:number} | null = null; // breakout down -> may fail up (trapped sellers)
  for (let i=trapLen;i<n;i++){
    const aS = atrSArr[i];
    const hiNPrev = Math.max(...highs.slice(i-trapLen, i));
    const loNPrev = Math.min(...lows.slice(i-trapLen, i));
    const brokeUp = closes[i] > (hiNPrev + 0.05*aS);
    const brokeDn = closes[i] < (loNPrev - 0.05*aS);
    if (brokeUp) pendingBullTrap = {level:hiNPrev, bar:i};
    if (brokeDn) pendingBearTrap = {level:loNPrev, bar:i};

    if (pendingBullTrap && i > pendingBullTrap.bar && (i - pendingBullTrap.bar) <= trapWin){
      if (closes[i] < pendingBullTrap.level){ // failed upside breakout -> trapped buyers
        bearTrap++; trapMarkers.push({time:bars[i].time, position:'aboveBar', color:'#A855F7', shape:'arrowDown', text:'TRAP BUYERS'});
        pendingBullTrap=null;
      }
    } else if (pendingBullTrap && (i - pendingBullTrap.bar) > trapWin) pendingBullTrap=null;

    if (pendingBearTrap && i > pendingBearTrap.bar && (i - pendingBearTrap.bar) <= trapWin){
      if (closes[i] > pendingBearTrap.level){ // failed downside breakout -> trapped sellers
        bullTrap++; trapMarkers.push({time:bars[i].time, position:'belowBar', color:'#00FF9C', shape:'arrowUp', text:'TRAP SELLERS'});
        pendingBearTrap=null;
      }
    } else if (pendingBearTrap && (i - pendingBearTrap.bar) > trapWin) pendingBearTrap=null;
  }

  // forensics counts
  let fRejBear=0,fRejBull=0,fWickBull=0,fWickBear=0,fAbsBull=0,fAbsBear=0,fFailUp=0,fFailDn=0,fMomExhUp=0,fMomExhDn=0,fStrongUp=0,fStrongDn=0;
  for (let i=10;i<n;i++){
    const r=highs[i]-lows[i]; if(r<=0) continue;
    const body=Math.abs(closes[i]-opens[i]);
    const upW=highs[i]-Math.max(opens[i],closes[i]);
    const loW=Math.min(opens[i],closes[i])-lows[i];
    const cp=(closes[i]-lows[i])/r; const uwr=upW/r; const lwr=loW/r;
    const aS=atrSArr[i]; const bodyAtr=body/aS;
    const rejBear = r>=0.6*aS && uwr>=0.60 && cp<=0.35;
    const rejBull = r>=0.6*aS && lwr>=0.60 && cp>=0.65;
    const wickBull = !rejBull && r>=0.5*aS && loW>=3.0*Math.max(upW,1e-9) && lwr>=0.40;
    const wickBear = !rejBear && r>=0.5*aS && upW>=3.0*Math.max(loW,1e-9) && uwr>=0.40;
    const absorb = hasVol && relVolArr[i]>=1.6 && r<=0.8*aS && (body/r)<=0.40;
    const hh10 = Math.max(...highs.slice(Math.max(0,i-10), i));
    const ll10 = Math.min(...lows.slice(Math.max(0,i-10), i));
    const failUp = highs[i]>hh10 && closes[i]<hh10 && cp<0.40 && (!hasVol || relVolArr[i]<=1.1 || bodyAtr<0.5);
    const failDn = lows[i]<ll10 && closes[i]>ll10 && cp>0.60 && (!hasVol || relVolArr[i]<=1.1 || bodyAtr<0.5);
    const momExhUp = (closes[i]-closes[Math.max(0,i-3)])>=1.5*aS && body < Math.abs(closes[i-1]-opens[i-1]) && upW>body;
    const momExhDn = (closes[Math.max(0,i-3)]-closes[i])>=1.5*aS && body < Math.abs(closes[i-1]-opens[i-1]) && loW>body;
    const strongUp = closes[i]>opens[i] && bodyAtr>=0.8 && (body/r)>=0.65;
    const strongDn = closes[i]<opens[i] && bodyAtr>=0.8 && (body/r)>=0.65;
    if (rejBear) fRejBear++; if(rejBull) fRejBull++; if(wickBull) fWickBull++; if(wickBear) fWickBear++;
    if (absorb && cp>=0.5) fAbsBull++; if(absorb && cp<0.5) fAbsBear++;
    if (failUp) fFailUp++; if(failDn) fFailDn++; if(momExhUp) fMomExhUp++; if(momExhDn) fMomExhDn++;
    if (strongUp) fStrongUp++; if(strongDn) fStrongDn++;
  }

  // exhaustion (spec: position near 20-bar extreme + pressure divergence at swings + fading pressure + rejection wicks + effort without progress)
  const hi20 = Math.max(...highs.slice(Math.max(0,n-20), n));
  const lo20 = Math.min(...lows.slice(Math.max(0,n-20), n));
  const last = n-1;
  const posN = hi20>lo20 ? (closes[last]-lo20)/(hi20-lo20) : 0.5;
  const net = netArr[last] ?? 0;
  const netPrev3 = netArr[Math.max(0,last-3)] ?? net;
  const avgUw = avgTailRatio(bars, 3, true);
  const avgLw = avgTailRatio(bars, 3, false);

  // pressure divergence at swings (simple): price makes higher high/lower low vs prior pivot but net pressure weaker
  let divBear = false, divBull = false;
  const swingHighs: {idx:number; price:number; net:number}[] = [];
  const swingLows: {idx:number; price:number; net:number}[] = [];
  for (let i=swingLen;i<n-swingLen;i++){
    let isPH=true,isPL=true;
    for (let k=i-swingLen;k<=i+swingLen;k++){ if(k===i) continue; if(!(highs[i]>highs[k])) isPH=false; if(!(lows[i]<lows[k])) isPL=false; }
    if (isPH) swingHighs.push({idx:i, price:highs[i], net: netArr[i] ?? 0});
    if (isPL) swingLows.push({idx:i, price:lows[i], net: netArr[i] ?? 0});
  }
  if (swingHighs.length>=2){
    const a=swingHighs[swingHighs.length-2], b=swingHighs[swingHighs.length-1];
    if (b.price > a.price && b.net < a.net - 0.05 && (last-b.idx) <= 25) divBear = true;
  }
  if (swingLows.length>=2){
    const a=swingLows[swingLows.length-2], b=swingLows[swingLows.length-1];
    if (b.price < a.price && b.net > a.net + 0.05 && (last-b.idx) <= 25) divBull = true;
  }

  const bodyLast = Math.abs(closes[last]-opens[last]);
  const rangeLast = Math.max(1e-9, highs[last]-lows[last]);
  const effortNoProgressUp = hasVol ? (relVolArr[last]>=1.3 && bodyLast/atrSArr[last] < 0.7) : (rangeLast < (smaArr(bars.map(b=>b.high-b.low),5)[last] ?? rangeLast) * 0.8);
  const effortNoProgressDn = effortNoProgressUp;

  const exUpPos = posN>=0.85 ? 25 : posN>=0.70 ? 12 : 0;
  const exDnPos = posN<=0.15 ? 25 : posN<=0.30 ? 12 : 0;
  const exUpDiv = divBear ? 25 : 0;
  const exDnDiv = divBull ? 25 : 0;
  const exUpFade = (net>0.05 && net < netPrev3-0.04) ? 20 : 0;
  const exDnFade = (net<-0.05 && net > netPrev3+0.04) ? 20 : 0;
  const exUpWick = 20 * clamp01Safe(avgUw/0.5);
  const exDnWick = 20 * clamp01Safe(avgLw/0.5);
  const exUpEff = effortNoProgressUp ? 10 : 0;
  const exDnEff = effortNoProgressDn ? 10 : 0;

  const exhUpScore = posN>=0.70 ? (exUpPos + exUpDiv + exUpFade + exUpWick + exUpEff) : 0;
  const exhDnScore = posN<=0.30 ? (exDnPos + exDnDiv + exDnFade + exDnWick + exDnEff) : 0;
  const exhNow = Math.max(exhUpScore, exhDnScore);
  const exhSide = exhUpScore>=exhDnScore ? 'up' : 'down';

  // confirmation within 8 bars by close past prior bar or pressure flip
  let exhConfirmed = false;
  if (exhNow >= exhEarlyThr){
    for (let i=Math.max(1,last-8); i<=last; i++){
      const closedPastPrior = exhSide==='up' ? closes[i] < closes[i-1] : closes[i] > closes[i-1];
      const pressFlip = exhSide==='up' ? (pStateArr[i]===-1 && pStateArr[i-1]!==-1) : (pStateArr[i]===1 && pStateArr[i-1]!==1);
      if ((closedPastPrior || pressFlip) && exhNow >= exhConfThr) { exhConfirmed = true; break; }
    }
  }

  // vacuum detection - spec: three-candle gap >= 0.4*ATR, little earlier trading inside it over 40 bars (<=2.5)
  const vacMarkers: Marker[] = [];
  let vacCount=0;
  type Vac = {top:number; bot:number; start:number; end:number; dir:'up'|'down'};
  const vacs: Vac[] = [];
  for (let i=Math.max(10,n-160); i<n-1; i++){
    const aS=atrSArr[i];
    // up gap: current low above high of 2 bars ago (three-candle gap)
    if (i>=2){
      const upGapTop = lows[i];
      const upGapBot = highs[i-2];
      const upGap = upGapTop - upGapBot;
      if (upGap >= vacMinAtr*aS){
        let overlap = 0; const from=Math.max(0,i-vacLook);
        for (let k=from;k<i-2;k++){ const o=Math.max(0, Math.min(upGapTop, highs[k]) - Math.max(upGapBot, lows[k])); overlap += o/Math.max(upGap,1e-9); }
        if (overlap <= vacIntMax){ vacCount++; const v={top:upGapTop,bot:upGapBot,start:i,end:Math.min(n-1,i+30),dir:'up' as const}; vacs.push(v); if (i>=n-100) vacMarkers.push({time:bars[i].time, position:'belowBar', color:'#00E5FF', shape:'circle', text:'VACUUM ↑'}); }
      }
      const dnGapTop = lows[i-2];
      const dnGapBot = highs[i];
      const dnGap = dnGapTop - dnGapBot;
      if (dnGap >= vacMinAtr*aS){
        let overlap = 0; const from=Math.max(0,i-vacLook);
        for (let k=from;k<i-2;k++){ const o=Math.max(0, Math.min(dnGapTop, highs[k]) - Math.max(dnGapBot, lows[k])); overlap += o/Math.max(dnGap,1e-9); }
        if (overlap <= vacIntMax){ vacCount++; const v={top:dnGapTop,bot:dnGapBot,start:i,end:Math.min(n-1,i+30),dir:'down' as const}; vacs.push(v); if (i>=n-100) vacMarkers.push({time:bars[i].time, position:'aboveBar', color:'#A855F7', shape:'circle', text:'VACUUM ↓'}); }
      }
    }
  }

  // gravity targets (spec scoring: strength 0.35 + closeness 0.30 + freshness 0.15 + pressure agreement 0.20)
  type Target = {price:number; side:'up'|'down'; strength:number; score:number; label:string};
  const targets: Target[] = [];
  const lastClose = closes[last];
  const atrLast = atrSArr[last];
  const netNow = netArr[last] ?? 0;
  const addTarget = (price:number, side:'up'|'down', baseStrength:number, label:string, barIdx:number) => {
    const dist = Math.abs(price-lastClose);
    const closeness = 1 - clamp01Safe(dist / Math.max(atrLast*10, 1e-9));
    const freshness = 1 - clamp01Safe((last - barIdx) / Math.max(n,1));
    const pressureAgree = side==='up' ? clamp01Safe((netNow + 1)/2) : clamp01Safe((1-netNow)/2);
    const score = 0.35*clamp01Safe(baseStrength/100) + 0.30*closeness + 0.15*freshness + 0.20*pressureAgree;
    targets.push({price, side, strength:baseStrength, score, label});
  };
  for (const lv of highsLvls.filter(x=>!x.swept)){ if (lv.price > lastClose) addTarget(lv.price,'up',lv.strength,'BSL',lv.bar); }
  for (const lv of lowsLvls.filter(x=>!x.swept)){ if (lv.price < lastClose) addTarget(lv.price,'down',lv.strength,'SSL',lv.bar); }
  for (const idx of dispUpIdx.slice(-5)) addTarget(highs[idx],'up',50,'DISP',idx);
  for (const idx of dispDnIdx.slice(-5)) addTarget(lows[idx],'down',50,'DISP',idx);
  for (const v of vacs.slice(-6)){
    if (v.dir==='up' && v.bot > lastClose) addTarget(v.bot,'up',45,'VAC',v.start);
    if (v.dir==='down' && v.top < lastClose) addTarget(v.top,'down',45,'VAC',v.start);
  }
  // TV spec: previous-day high/low (PDH/PDL) are gravity candidates.
  const dayKey = (i:number) => String(bars[i].time).slice(0, 10);
  let pdhIdx = -1, pdlIdx = -1;
  for (let i=n-2;i>=0;i--){
    if (dayKey(i) !== dayKey(last)){
      let hi=i, lo=i;
      while (i>=0 && dayKey(i)===dayKey(hi)){
        if (highs[i]>highs[hi]) hi=i;
        if (lows[i]<lows[lo]) lo=i;
        i--;
      }
      pdhIdx=hi; pdlIdx=lo; break;
    }
  }
  if (pdhIdx>=0 && highs[pdhIdx] > lastClose) addTarget(highs[pdhIdx],'up',60,'PDH',pdhIdx);
  if (pdlIdx>=0 && lows[pdlIdx] < lastClose) addTarget(lows[pdlIdx],'down',60,'PDL',pdlIdx);
  const upTargets = targets.filter(t=>t.side==='up').sort((a,b)=> b.score-a.score || (a.price-lastClose)-(b.price-lastClose)).slice(0, gravTargets);
  const dnTargets = targets.filter(t=>t.side==='down').sort((a,b)=> b.score-a.score || (lastClose-a.price)-(lastClose-b.price)).slice(0, gravTargets);

  // markers
  const markers: Marker[] = [];
  for (const m of dispMarkers.slice(-18)) markers.push(m);
  for (const m of sweepMarkers.slice(-18)) markers.push(m);
  for (const m of trapMarkers.slice(-10)) markers.push(m);
  for (const m of eqMarkers.slice(-10)) markers.push(m);
  for (const m of vacMarkers.slice(-8)) markers.push(m);
  for (let i=Math.max(2,n-60); i<n; i++){
    const prev=pStateArr[i-1]; const cur=pStateArr[i];
    if (cur===1 && prev===-1) markers.push({time:bars[i].time, position:'belowBar', color:'#00E5FF', shape:'arrowUp', text:'PRESS ↑'});
    if (cur===-1 && prev===1) markers.push({time:bars[i].time, position:'aboveBar', color:'#A855F7', shape:'arrowDown', text:'PRESS ↓'});
  }
  if (exhNow >= exhEarlyThr){
    const conf = typeof exhConfirmed !== 'undefined' ? exhConfirmed : (exhNow>=exhConfThr);
    markers.push({time:bars[last].time, position: exhSide==='up'?'aboveBar':'belowBar', color: exhSide==='up'?'#FF9F1C':'#FFC400', shape: exhSide==='up'?'arrowDown':'arrowUp', text: conf?`EXH ${exhNow.toFixed(0)}`:`EARLY EXH ${exhNow.toFixed(0)}`});
  }

  // build series (TV-like layers mapped to available primitives)
  const series: Series[] = [];
  // pressure wave (core + bull/bear bands with fill)
  series.push({ name: 'Wave Mid', values: waveMidArr, color: '#C0C6D4', pane: 'price', width: 1 });
  series.push({ name: 'Bull Wave', values: waveUpper, color: '#00E5FF', pane: 'price', width: 1, fillTo: 'Wave Mid', fillColor: 'rgba(0,229,255,0.10)' });
  series.push({ name: 'Bear Wave', values: waveLower, color: '#A855F7', pane: 'price', width: 1, fillTo: 'Wave Mid', fillColor: 'rgba(168,85,247,0.10)' });

  // active liquidity levels as horizontal lines (BSL/SSL zones approximation)
  const activeHighs = highsLvls.filter(x=>!x.swept).slice(-maxLevels);
  const activeLows = lowsLvls.filter(x=>!x.swept).slice(-maxLevels);
  activeHighs.forEach((lv, idx) => {
    const from = Math.max(0, lv.bar);
    const top:(number|null)[] = Array(n).fill(null); const bot:(number|null)[] = Array(n).fill(null);
    for (let k=from;k<n;k++){ top[k]=lv.price+lv.half; bot[k]=lv.price-lv.half; }
    series.push({ name:`BSL ${idx+1} top`, values:top, color:'rgba(255,45,85,0.55)', pane:'price', width:1, style:'dotted' });
    series.push({ name:`BSL ${idx+1} bot`, values:bot, color:'rgba(255,45,85,0.25)', pane:'price', width:1, style:'dotted', fillTo:`BSL ${idx+1} top`, fillColor:'rgba(255,45,85,0.10)' });
  });
  activeLows.forEach((lv, idx) => {
    const from = Math.max(0, lv.bar);
    const top:(number|null)[] = Array(n).fill(null); const bot:(number|null)[] = Array(n).fill(null);
    for (let k=from;k<n;k++){ top[k]=lv.price+lv.half; bot[k]=lv.price-lv.half; }
    series.push({ name:`SSL ${idx+1} top`, values:top, color:'rgba(0,229,255,0.25)', pane:'price', width:1, style:'dotted' });
    series.push({ name:`SSL ${idx+1} bot`, values:bot, color:'rgba(0,229,255,0.55)', pane:'price', width:1, style:'dotted', fillTo:`SSL ${idx+1} top`, fillColor:'rgba(0,229,255,0.10)' });
  });

  // displacement zones
  for (const s of dispZoneLines) series.push(s);

  // gravity target lines
  upTargets.forEach((t, idx) => {
    const vals:(number|null)[] = Array(n).fill(null);
    for (let k=Math.max(0,n-120);k<n;k++) vals[k]=t.price;
    series.push({ name:`Target ↑ ${t.label}${idx+1}`, values:vals, color:'rgba(0,255,156,0.45)', pane:'price', width:1, style:'dashed' });
  });
  dnTargets.forEach((t, idx) => {
    const vals:(number|null)[] = Array(n).fill(null);
    for (let k=Math.max(0,n-120);k<n;k++) vals[k]=t.price;
    series.push({ name:`Target ↓ ${t.label}${idx+1}`, values:vals, color:'rgba(255,45,85,0.45)', pane:'price', width:1, style:'dashed' });
  });

  // vacuum corridors as filled bands (TV box approximation)
  const vacBands: Series[] = [];
  const shownVacs = vacs.filter(v=>v.start >= n-160).slice(-4);
  const vacFillPct = (v:Vac) => {
    let filled = 0;
    for (let k=v.start+1;k<Math.min(n,v.end+1);k++){
      filled += Math.max(0, Math.min(v.top, highs[k]) - Math.max(v.bot, lows[k])) / Math.max(1e-9, v.top-v.bot);
    }
    return Math.round(clamp01Safe(filled)*100);
  };
  shownVacs.forEach((v, idx) => {
    const vt:(number|null)[] = Array(n).fill(null); const vb:(number|null)[] = Array(n).fill(null);
    for (let k=v.start;k<=v.end;k++){ vt[k]=v.top; vb[k]=v.bot; }
    const col = v.dir==='up' ? 'rgba(0,229,255,0.08)' : 'rgba(168,85,247,0.08)';
    const edge = v.dir==='up' ? 'rgba(0,229,255,0.35)' : 'rgba(168,85,247,0.35)';
    vacBands.push({ name:`Vacuum${idx}T`, values:vt, color:edge, pane:'price', width:1, style:'dotted' });
    vacBands.push({ name:`Vacuum${idx}B`, values:vb, color:edge, pane:'price', width:1, style:'dotted', fillTo:`Vacuum${idx}T`, fillColor:col });
  });
  for (const s of vacBands) series.push(s);

  // exhaustion cloud (approx) when score high
  if (exhNow >= exhEarlyThr){
    const cloudTop:(number|null)[] = Array(n).fill(null);
    const cloudBot:(number|null)[] = Array(n).fill(null);
    const from = Math.max(0,n-30);
    if (exhSide==='up'){
      const top = hi20;
      const bot = hi20 - atrSArr[last]*1.2;
      for(let k=from;k<n;k++){ cloudTop[k]=top; cloudBot[k]=bot; }
      series.push({ name:'ExhaustCloudT', values:cloudTop, color:'rgba(255,159,28,0.35)', pane:'price', width:1, style:'dotted' });
      series.push({ name:'ExhaustCloudB', values:cloudBot, color:'rgba(255,159,28,0.20)', pane:'price', width:1, style:'dotted', fillTo:'ExhaustCloudT', fillColor:'rgba(255,159,28,0.10)' });
    } else {
      const bot = lo20;
      const top = lo20 + atrSArr[last]*1.2;
      for(let k=from;k<n;k++){ cloudTop[k]=top; cloudBot[k]=bot; }
      series.push({ name:'ExhaustCloudT', values:cloudTop, color:'rgba(255,196,0,0.35)', pane:'price', width:1, style:'dotted' });
      series.push({ name:'ExhaustCloudB', values:cloudBot, color:'rgba(255,196,0,0.20)', pane:'price', width:1, style:'dotted', fillTo:'ExhaustCloudT', fillColor:'rgba(255,196,0,0.10)' });
    }
  }

  // oscillators
  series.push({ name: 'Net Pressure', values: netArr, color: net>=0?'#00FF9C':'#FF2D55', pane: 'osc', width: 2 });
  series.push({ name: 'Bull Pressure', values: bullEArr, color: 'rgba(0,229,255,0.55)', pane: 'osc', width: 1 });
  series.push({ name: 'Bear Pressure', values: bearEArr, color: 'rgba(168,85,247,0.55)', pane: 'osc', width: 1 });
  series.push({ name: 'Displacement Energy', values: energyArr, color: '#FFC400', pane: 'osc', width: 1 });

  // verdict / summary
  const activeBSL = activeHighs.length;
  const activeSSL = activeLows.length;
  const bullEvidence = (net>0?1:0) + (sweepBull>0?1:0) + (bullTrap>0?1:0) + (dispUpIdx.length>dispDnIdx.length?1:0);
  const bearEvidence = (net<0?1:0) + (sweepBear>0?1:0) + (bearTrap>0?1:0) + (dispDnIdx.length>dispUpIdx.length?1:0);
  const verdictTone: 'up'|'down'|'neutral' = bullEvidence>bearEvidence+1 ? 'up' : bearEvidence>bullEvidence+1 ? 'down' : 'neutral';
  const verdict = verdictTone==='up' ? 'BULLISH BIAS (X-Ray)' : verdictTone==='down' ? 'BEARISH BIAS (X-Ray)' : 'MIXED / RANGE (X-Ray)';

  const fmt = (v:number)=> (Number.isFinite(v)? v.toFixed(2): '—');
  const rows: SummaryRow[] = [
    { label:'Net pressure (last)', value: (net>=0?'+':'') + net.toFixed(3), tone: net>0.1?'up':net<-0.1?'down':'neutral' },
    { label:'Bull/Bear energy', value: `${fmt((bullEArr[last]??0))} / ${fmt((bearEArr[last]??0))}` },
    { label:'Active BSL / SSL levels', value: `${activeBSL} / ${activeSSL}` },
    { label:'Sweeps (bull/bear)', value: `${sweepBull} / ${sweepBear}`, tone: sweepBull>sweepBear?'up':sweepBear>sweepBull?'down':'neutral' },
    { label:'Traps (bull/bear)', value: `${bullTrap} / ${bearTrap}` },
    { label:'Displacement bars (up/down)', value: `${dispUpIdx.length} / ${dispDnIdx.length}`, tone: dispUpIdx.length>dispDnIdx.length?'up':dispDnIdx.length>dispUpIdx.length?'down':'neutral' },
    { label:'Energy (last)', value: (energyArr[last]??0).toFixed(1) },
    { label:'Exhaustion score (up/down)', value: `${exhUpScore.toFixed(0)} / ${exhDnScore.toFixed(0)}`, tone: exhNow>=exhEarlyThr?'down':'neutral' },
    { label:'Vacuum zones (recent)', value: `${vacCount} · fill ${shownVacs.length ? shownVacs.map(v=>vacFillPct(v)+'%').join('/') : '—'}` },
    { label:'Nearest up targets', value: upTargets.length? upTargets.map(t=>`${t.label}:${fmt(t.price)}`).join(' | ') : '—' },
    { label:'Nearest down targets', value: dnTargets.length? dnTargets.map(t=>`${t.label}:${fmt(t.price)}`).join(' | ') : '—' },
    { label:'Forensics (rej U/D, fail U/D)', value: `${fRejBull}/${fRejBear}, ${fFailUp}/${fFailDn}` },
    { label:'Forensics (absorb U/D, trap fail U/D)', value: `${fAbsBull}/${fAbsBear}, ${fFailUp}/${fFailDn}` },
  ];

  const note = 'TradingView "Viprasol Quantum Market X-Ray" (u0igi8zn) স্পেক অনুযায়ী core logic: pressure = EMA(8) weighted (body/close-pos/lower-wick/3-bar mom)×range/ATR×RV, net flip ±0.10; wave = EMA(hl2,21) ± 1.2*ATR*(0.25+share)। Liquidity = confirmed 5-bar swing BSL/SSL, equal merge 0.15*ATR, sweep = wick>0.03*ATR + close-back + strength(25 pen +30 rejection +15 close-dist +15 RV +15 level) >=40, close-beyond removes। Trap = close beyond prior 20-bar high/low +0.05*ATR then fail back inside 6 bars (Trapped Buyers/Sellers)। Displacement body>=1.3*ATR, body>=60% range, close top/bottom 30%, RV>=1.2, score>=45। Vacuum = 3-candle gap>=0.4*ATR with low prior overlap (<=2.5/40 bars)। Exhaustion score (position/divergence proxy/pressure fade/wick/effort-vs-progress) early>=45 confirmed>=32। Gravity targets scored 0.35 strength +0.30 closeness +0.15 freshness +0.20 pressure agreement। TV box/table/dashboard/polylines এখানে zone-fill/line/marker/summary rows-এ ম্যাপ করা হয়েছে (১:১ TV drawing নয়); volume না থাকলে RV neutral। বিশ্লেষণ, গ্যারান্টি নয়।';

  return { series, markers: markers.slice(-90), verdict, verdictTone, badge: `P:${net.toFixed(2)}`, rows, note };
}

/* ------------------------------------ 2b. Trend Duration Forecast (ChartPrime) */
function wma(values: (number | null)[], period: number): (number | null)[] {
  const n = values.length;
  const out: (number | null)[] = Array(n).fill(null);
  const p = Math.max(1, Math.floor(period));
  if (p === 1) return values.map((v) => (v != null && Number.isFinite(v) ? v : null));
  const denom = (p * (p + 1)) / 2;
  for (let i = p - 1; i < n; i++) {
    let sum = 0;
    let ok = true;
    for (let k = 0; k < p; k++) {
      const v = values[i - (p - 1) + k];
      if (v == null || !Number.isFinite(v)) { ok = false; break; }
      sum += v * (k + 1);
    }
    out[i] = ok ? sum / denom : null;
  }
  return out;
}

function hma(values: (number | null)[], period: number): (number | null)[] {
  const n = values.length;
  const p = Math.max(2, Math.floor(period));
  const half = Math.max(1, Math.floor(p / 2));
  const sqrtP = Math.max(1, Math.round(Math.sqrt(p)));
  const wHalf = wma(values, half);
  const wFull = wma(values, p);
  const diff: (number | null)[] = Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const a = wHalf[i];
    const b = wFull[i];
    diff[i] = a != null && b != null ? 2 * a - b : null;
  }
  return wma(diff, sqrtP);
}

function risingN(series: (number | null)[], len: number, i: number): boolean {
  if (i - len < 0) return false;
  for (let k = 0; k < len; k++) {
    const a = series[i - k];
    const b = series[i - k - 1];
    if (a == null || b == null || !(a > b)) return false;
  }
  return true;
}
function fallingN(series: (number | null)[], len: number, i: number): boolean {
  if (i - len < 0) return false;
  for (let k = 0; k < len; k++) {
    const a = series[i - k];
    const b = series[i - k - 1];
    if (a == null || b == null || !(a < b)) return false;
  }
  return true;
}

function trendduration(bars: Candle[]): EngineResult {
  const closes = bars.map((b) => b.close);
  const n = closes.length;
  const length = 50;
  const trendLength = 3;
  const samplesMax = 10;

  const h = hma(closes, length);

  let trend: boolean | null = null; // true=bull, false=bear
  let trendCount = 0;
  const bullishDurations: number[] = [];
  const bearishDurations: number[] = [];
  const markers: Marker[] = [];

  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, v) => a + v, 0) / arr.length : 0);
  const pushCapped = (arr: number[], v: number) => {
    arr.push(v);
    while (arr.length > samplesMax) arr.shift();
  };

  const trendPerBar: (boolean | null)[] = Array(n).fill(null);
  const realLenPerBar: number[] = Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    if (h[i] == null) { trendPerBar[i] = trend; continue; }
    if (risingN(h, trendLength, i)) trend = true;
    if (fallingN(h, trendLength, i)) trend = false;

    if (trend != null) trendCount += 1;

    if (i > 0 && trendPerBar[i - 1] != null && trend != null && trend !== trendPerBar[i - 1]) {
      // change detected at i (trend is new trend)
      if (trend === true) {
        // ended bearish trend
        pushCapped(bearishDurations, trendCount);
      } else {
        // ended bullish trend
        pushCapped(bullishDurations, trendCount);
      }
      const prev = trendPerBar[i - 1];
      markers.push({
        time: bars[i].time,
        position: trend ? 'belowBar' : 'aboveBar',
        color: trend ? '#12e49e' : '#ec5610',
        shape: trend ? 'arrowUp' : 'arrowDown',
        text: trend ? 'Trend ↑' : 'Trend ↓',
      });
      // avoid unused warning in some compilers? no, prev used semantically
      void prev;
      trendCount = 0;
    }

    trendPerBar[i] = trend;
    realLenPerBar[i] = trendCount;
  }

  const lastI = n - 1;
  const curTrend = trendPerBar[lastI];
  const curReal = realLenPerBar[lastI];
  const probBull = bullishDurations.length ? avg(bullishDurations) : null;
  const probBear = bearishDurations.length ? avg(bearishDurations) : null;
  const curProb = curTrend === true ? probBull : curTrend === false ? probBear : null;
  const remaining = curProb != null ? Math.max(0, Math.round(curProb - curReal)) : null;
  const clampPct = (v: number) => Math.max(0, Math.min(100, v));
  const progress = curProb != null && curProb > 0 ? clampPct((curReal / curProb) * 100) : null;

  const hmaColors = h.map((_, i) => {
    const t = trendPerBar[i];
    if (t === true) return '#12e49e';
    if (t === false) return '#ec5610';
    return '#64748b';
  });

  const verdict = curTrend == null
    ? 'NO TREND DATA'
    : curTrend
      ? `TREND ↑ (Real ${curReal} bars)`
      : `TREND ↓ (Real ${curReal} bars)`;
  const verdictTone: 'up' | 'down' | 'neutral' = curTrend == null ? 'neutral' : curTrend ? 'up' : 'down';

  const rows: SummaryRow[] = [
    { label: 'Current trend', value: curTrend == null ? '—' : curTrend ? 'Bullish ↑' : 'Bearish ↓', tone: verdictTone },
    { label: 'Real length (current)', value: `${curReal} bars` },
    { label: 'Probable length (current side)', value: curProb != null ? `${curProb.toFixed(1)} bars` : '— (নমুনা নেই)' },
    { label: 'Remaining (estimate)', value: remaining != null ? `${remaining} bars` : '—', tone: remaining != null && remaining <= 2 ? 'down' : 'neutral' },
    { label: 'Progress vs probable', value: progress != null ? `${progress.toFixed(0)}%` : '—' },
    { label: 'Avg bullish duration', value: probBull != null ? `${probBull.toFixed(1)} bars (${bullishDurations.length} samples)` : '—' },
    { label: 'Avg bearish duration', value: probBear != null ? `${probBear.toFixed(1)} bars (${bearishDurations.length} samples)` : '—' },
    { label: 'HMA length / sensitivity / samples', value: `${length} / ${trendLength} / ${samplesMax}` },
  ];

  const recentBull = bullishDurations.slice(-5).map((v) => String(v)).join(', ') || '—';
  const recentBear = bearishDurations.slice(-5).map((v) => String(v)).join(', ') || '—';
  rows.push({ label: 'Recent bullish samples', value: recentBull });
  rows.push({ label: 'Recent bearish samples', value: recentBear });

  return {
    series: [
      { name: `HMA(${length})`, values: h, color: curTrend ? '#12e49e' : '#ec5610', colors: hmaColors, pane: 'price', width: 2 },
    ],
    markers: markers.slice(-30),
    verdict,
    verdictTone,
    badge: curProb != null ? `${curReal}/${curProb.toFixed(0)}` : `${curReal}`,
    rows,
    note: 'TradingView "Trend Duration Forecast [ChartPrime]" (L3SJFfAQ) স্পেক অনুযায়ী: HMA(50) slope rising/falling (3 বার) দিয়ে ট্রেন্ড শনাক্ত; প্রতিটি সম্পন্ন ট্রেন্ডের দৈর্ঘ্য সংরক্ষণ করে শেষ 10 নমুনার গড় থেকে বর্তমান ট্রেন্ডের probable length দেখানো হয়েছে। এটি ঐতিহাসিক গড়-ভিত্তিক অনুমান, গ্যারান্টি নয়। Pine-এর টেবিল/প্রজেকশন লাইন UI এখানে চার্ট মার্কার ও সারাংশ সারিতে দেখানো হয়েছে।',
  };
}

/* ------------------------------------------------------- 3. Spectra Inflection */
function spectra(bars: Candle[]): EngineResult {
  const n = bars.length;
  const closes = bars.map((c) => c.close);
  const src = closes; // source = close (default)

  // --- Laguerre RSI (4 registers) ---
  const lagAlpha = 0.07;
  const gamma = 1 - lagAlpha;
  let L0 = 0, L1 = 0, L2 = 0, L3 = 0;
  const lagRSI: number[] = Array(n).fill(50);
  for (let i = 0; i < n; i++) {
    const s = src[i] ?? 0;
    const pL0 = L0, pL1 = L1, pL2 = L2, pL3 = L3;
    L0 = lagAlpha * s + gamma * (i === 0 ? s : pL0);
    L1 = -gamma * L0 + pL0 + gamma * (i === 0 ? 0 : pL1);
    L2 = -gamma * L1 + pL1 + gamma * (i === 0 ? 0 : pL2);
    L3 = -gamma * L2 + pL2 + gamma * (i === 0 ? 0 : pL3);
    const cu = (L0 > L1 ? L0 - L1 : 0) + (L1 > L2 ? L1 - L2 : 0) + (L2 > L3 ? L2 - L3 : 0);
    const cd = (L0 < L1 ? L1 - L0 : 0) + (L1 < L2 ? L2 - L1 : 0) + (L2 < L3 ? L3 - L2 : 0);
    const denom = cu + cd;
    lagRSI[i] = denom === 0 ? 50 : (cu / denom) * 100;
  }

  // --- JMA smoothing (Jurik-style approximation) ---
  function jmaSmooth(series: number[], period: number, phase: number, power: number): number[] {
    const phaseV = Math.min(Math.max((phase * 0.01) + 1.5, 0.5), 2.5);
    const beta = power * (period - 1) / ((power * (period - 1)) + 2);
    const len1 = Math.max((Math.log(Math.sqrt(0.5 * (period - 1))) / Math.log(2)) + 2, 0);
    const pow1 = Math.max(len1 - 2, 0.5);
    const a = Math.pow(beta, 1 / pow1);
    const aSq = a * a;
    const omA = 1 - a;
    const omASq = omA * omA;
    const out: number[] = Array(series.length).fill(50);
    let m1 = NaN, d0 = NaN, d1 = NaN, j = NaN;
    for (let i = 0; i < series.length; i++) {
      const v = series[i];
      if (!Number.isFinite(m1)) { m1 = v; d0 = 0; d1 = 0; j = v; out[i] = j; continue; }
      m1 = v + a * (m1 - v);
      d0 = (v - m1) * (1 - beta) + beta * d0;
      const m2v = m1 + phaseV * d0;
      d1 = (m2v - (Number.isFinite(j) ? j : v)) * omASq + aSq * d1;
      j = (Number.isFinite(j) ? j : v) + d1;
      out[i] = j;
    }
    return out;
  }
  const specLine = jmaSmooth(lagRSI, 8, -50, 0.6);

  // --- ZEMA signal line ---
  const zemaLen = 12;
  const ema1 = ema(specLine, zemaLen);
  const ema2raw = ema(ema1.map((v) => v ?? specLine[0] ?? 50), zemaLen);
  const sigLine: number[] = specLine.map((_, i) => {
    const e1 = ema1[i] ?? specLine[i];
    const e2 = ema2raw[i] ?? e1;
    return e1 + (e1 - e2);
  });

  // --- Histogram / velocity / accel ---
  const hist = specLine.map((v, i) => v - (sigLine[i] ?? v));
  const vel: number[] = specLine.map((v, i) => v - (specLine[i - 1] ?? v));
  const accel: number[] = vel.map((v, i) => v - (vel[i - 1] ?? 0));
  const velSmoothArr = ema(vel, 5).map((v, i) => v ?? vel[i] ?? 0);

  // --- Dynamic bands (VWMA +/- stdev * mult, min half-width) ---
  const bandLen = 40;
  const bandMult = 1.8;
  const bandFloor = 5.0;
  const bandMid: (number | null)[] = Array(n).fill(null);
  const upperB: (number | null)[] = Array(n).fill(null);
  const lowerB: (number | null)[] = Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - bandLen + 1);
    let wsum = 0, vsum = 0;
    for (let j = start; j <= i; j++) { wsum += specLine[j] * (bars[j].volume || 1); vsum += (bars[j].volume || 1); }
    const mid = vsum > 0 ? wsum / vsum : specLine[i];
    let sq = 0, cnt = 0;
    for (let j = start; j <= i; j++) { const d = specLine[j] - mid; sq += d * d; cnt++; }
    const stdev = cnt > 1 ? Math.sqrt(sq / cnt) : 0;
    const hw = Math.max(bandFloor, stdev * bandMult);
    bandMid[i] = mid;
    upperB[i] = mid + hw;
    lowerB[i] = mid - hw;
  }

  // --- Squeeze detection ---
  const bandWidth: number[] = upperB.map((u, i) => (u ?? 0) - (lowerB[i] ?? 0));
  const bwAvg: number[] = Array(n).fill(0);
  const bwStd: number[] = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - 29);
    const slice = bandWidth.slice(start, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const variance = slice.reduce((a, b) => a + (b - mean) * (b - mean), 0) / slice.length;
    bwAvg[i] = mean; bwStd[i] = Math.sqrt(variance);
  }
  const isSqueeze = bandWidth.map((bw, i) => bw < (bwAvg[i] - bwStd[i] * 0.5));

  // --- OB/OS exhaustion ---
  let obCount = 0, osCount = 0;
  const obExhaust: boolean[] = Array(n).fill(false);
  const osExhaust: boolean[] = Array(n).fill(false);
  const exhaustBars = 12;
  for (let i = 0; i < n; i++) {
    if (specLine[i] > 75) obCount++; else obCount = 0;
    if (specLine[i] < 25) osCount++; else osCount = 0;
    obExhaust[i] = obCount >= exhaustBars && vel[i] < 0;
    osExhaust[i] = osCount >= exhaustBars && vel[i] > 0;
  }

  // --- Momentum divergence (fractal pivots) ---
  const pivotLeft = 5, pivotRight = 5;
  const pivHigh: (number | null)[] = Array(n).fill(null);
  const pivLow: (number | null)[] = Array(n).fill(null);
  for (let i = pivotLeft; i < n - pivotRight; i++) {
    let isH = true, isL = true;
    for (let j = i - pivotLeft; j <= i + pivotRight; j++) {
      if (j === i) continue;
      if (specLine[j] >= specLine[i]) isH = false;
      if (specLine[j] <= specLine[i]) isL = false;
    }
    if (isH) pivHigh[i] = specLine[i];
    if (isL) pivLow[i] = specLine[i];
  }
  let lastPivH: number | null = null, lastPivHprc: number | null = null;
  let lastPivL: number | null = null, lastPivLprc: number | null = null;
  let lastBullDivBar = -999, lastBearDivBar = -999;
  for (let i = pivotLeft; i < n - pivotRight; i++) {
    if (pivHigh[i] != null) {
      const ph = pivHigh[i] as number;
      const pr = bars[i].high;
      if (lastPivH != null && lastPivHprc != null) {
        if (pr > lastPivHprc && ph < lastPivH) { lastBearDivBar = i; }
      }
      lastPivH = ph; lastPivHprc = pr;
    }
    if (pivLow[i] != null) {
      const pl = pivLow[i] as number;
      const pr = bars[i].low;
      if (lastPivL != null && lastPivLprc != null) {
        if (pr < lastPivLprc && pl > lastPivL) { lastBullDivBar = i; }
      }
      lastPivL = pl; lastPivLprc = pr;
    }
  }
  // recent divergence flags (last 20 bars)
  const recentBullDiv = lastBullDivBar >= n - 25;
  const recentBearDiv = lastBearDivBar >= n - 25;

  // --- Schmitt trigger state machine ---
  const schmittEnter = 65.0;
  const schmittExit = 52.0;
  const bullEnter = schmittEnter;
  const bullExit = schmittExit;
  const bearEnter = 100 - schmittEnter;
  const bearExit = 100 - schmittExit;
  let specState = 0; // 0 neutral, 1 bull accel, -1 bear accel, 2 decel
  let stateDur = 0;
  const states: number[] = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const m = specLine[i];
    const s = sigLine[i];
    const prev = specState;
    if (specState !== 1 && m > bullEnter && m > s) specState = 1;
    else if (specState === 1 && m < bullExit) specState = 2;
    if (specState !== -1 && m < bearEnter && m < s) specState = -1;
    else if (specState === -1 && m > bearExit) specState = 2;
    if (specState === 2 && m > bearExit && m < bullEnter) {
      if (Math.abs(m - 50) < 8) specState = 0;
    }
    stateDur = specState === prev ? stateDur + 1 : 1;
    states[i] = specState;
  }

  const m = last(specLine) ?? 50;
  const s = last(sigLine) ?? 50;
  const prevM = specLine.length > 1 ? specLine[specLine.length - 2] ?? 50 : 50;
  const prevS = sigLine.length > 1 ? sigLine[sigLine.length - 2] ?? 50 : 50;
  const bullCross = prevM <= prevS && m > s;
  const bearCross = prevM >= prevS && m < s;
  const cross = bullCross || bearCross;
  const velSmooth = last(velSmoothArr) ?? 0;
  const crossVelScore = Math.min(Math.abs(velSmooth) * 15, 40);
  const crossPosScore = Math.min(Math.abs(m - 50) / 25 * 30, 30);
  const crossBandScore = (m > (last(upperB) ?? 100) || m < (last(lowerB) ?? 0)) ? 30 : (m > ((last(bandMid) ?? 50) + ((last(upperB) ?? 55) - (last(bandMid) ?? 50)) * 0.5) || m < ((last(bandMid) ?? 50) - ((last(bandMid) ?? 50) - (last(lowerB) ?? 45)) * 0.5)) ? 15 : 0;
  const crossQuality = Math.round(crossVelScore + crossPosScore + crossBandScore);
  const crossGrade = crossQuality > 70 ? 'A' : crossQuality > 45 ? 'B' : crossQuality > 20 ? 'C' : 'D';

  const midCrossUp = m > 50 && (specLine[n - 2] ?? 50) <= 50 && velSmooth > 0.5;
  const midCrossDn = m < 50 && (specLine[n - 2] ?? 50) >= 50 && velSmooth < -0.5;

  const state = specState === 1 ? 'BULL ACCEL' : specState === -1 ? 'BEAR ACCEL' : specState === 2 ? 'DECELERATE' : 'NEUTRAL';
  const momRegime = (obCount > 8 || osCount > 8) ? 'EXHAUSTED' : (Math.abs(m - 50) > 20 && Math.min(Math.abs(velSmooth) / 3, 1) > 0.3) ? 'TRENDING' : (Math.abs(m - 50) < 12 ? 'RANGING' : 'ACTIVE');

  // TradingView-style palette helpers (25 = rose → 75 = mint).
  const gradientColor = (v: number): string => {
    const t = clampNum((v - 25) / 50, 0, 1);
    const r = Math.round(255 + (0 - 255) * t);
    const g = Math.round(45 + (230 - 45) * t);
    const b = Math.round(106 + (164 - 106) * t);
    return `rgb(${r},${g},${b})`;
  };
  const momColors = specLine.map(gradientColor);
  const histColors = hist.map((v) => (v >= 0 ? 'rgba(0,230,164,.55)' : 'rgba(255,45,106,.55)'));
  const sqzStartArr = isSqueeze.map((v, i) => v && i > 0 && !isSqueeze[i - 1]);
  const sqzEndArr = isSqueeze.map((v, i) => !v && i > 0 && isSqueeze[i - 1]);

  const markers: { time: any; position: 'aboveBar' | 'belowBar' | 'inBar'; color: string; shape: 'circle' | 'square' | 'arrowUp' | 'arrowDown'; text: string; pane?: 'price' | 'osc' }[] = [];
  if (cross) markers.push({ time: bars.at(-1)!.time, position: bullCross ? 'belowBar' : 'aboveBar', color: bullCross ? '#00e6a4' : '#ff2d6a', shape: bullCross ? 'arrowUp' : 'arrowDown', text: `Spectra ${crossGrade}` });
  if (recentBullDiv) markers.push({ time: bars[Math.max(0, lastBullDivBar + pivotRight)]?.time ?? bars.at(-1)!.time, position: 'belowBar', color: '#00ffc8', shape: 'circle', text: 'BULL DIV', pane: 'osc' });
  if (recentBearDiv) markers.push({ time: bars[Math.max(0, lastBearDivBar + pivotRight)]?.time ?? bars.at(-1)!.time, position: 'aboveBar', color: '#ff5082', shape: 'circle', text: 'BEAR DIV', pane: 'osc' });
  if (midCrossUp) markers.push({ time: bars.at(-1)!.time, position: 'belowBar', color: '#78b4ff', shape: 'arrowUp', text: 'MID▲', pane: 'osc' });
  if (midCrossDn) markers.push({ time: bars.at(-1)!.time, position: 'aboveBar', color: '#78b4ff', shape: 'arrowDown', text: 'MID▼', pane: 'osc' });
  if (sqzStartArr[n - 1]) markers.push({ time: bars.at(-1)!.time, position: 'belowBar', color: '#ffaa00', shape: 'circle', text: 'SQZ ON', pane: 'osc' });
  if (sqzEndArr[n - 1]) markers.push({ time: bars.at(-1)!.time, position: 'aboveBar', color: '#ffaa00', shape: 'circle', text: 'SQZ OFF', pane: 'osc' });
  if (obExhaust[n - 1]) markers.push({ time: bars.at(-1)!.time, position: 'aboveBar', color: '#ffc83c', shape: 'circle', text: 'EXHAUST', pane: 'osc' });
  if (osExhaust[n - 1]) markers.push({ time: bars.at(-1)!.time, position: 'belowBar', color: '#ffc83c', shape: 'circle', text: 'EXHAUST', pane: 'osc' });

  // band width % for display
  const bwLast = bandWidth[n - 1] ?? 0;
  const squeezeNow = isSqueeze[n - 1] ?? false;

  return {
    series: [
      { name: 'Laguerre/JMA momentum', values: specLine, color: '#00e6a4', colors: momColors, pane: 'osc', width: 2 },
      { name: 'Momentum glow', values: specLine, color: 'rgba(0,230,164,.18)', pane: 'osc', width: 2 },
      { name: 'ZEMA signal', values: sigLine, color: '#5a6478', pane: 'osc', width: 1, style: 'dashed' },
      { name: 'Upper band', values: upperB, color: 'rgba(60,65,90,.9)', pane: 'osc', width: 1, fillTo: 'Lower band', fillColor: 'rgba(60,65,90,.28)' },
      { name: 'Lower band', values: lowerB, color: 'rgba(60,65,90,.9)', pane: 'osc', width: 1 },
      { name: '50 line', values: closes.map(() => 50), color: '#32374b', pane: 'osc', width: 1, style: 'dotted', guides: [
        { value: 25, color: 'rgba(255,45,106,.45)', style: 'dotted' },
        { value: 75, color: 'rgba(0,230,164,.45)', style: 'dotted' },
      ] },
      { name: 'Histogram', values: hist, color: '#8c78ff', colors: histColors, pane: 'osc', kind: 'hist', scale: 'hist' },
    ],
    markers,
    verdict: state,
    verdictTone: specState === 1 ? 'up' : specState === -1 ? 'down' : 'neutral',
    badge: `Q ${crossQuality} (${crossGrade})`,
    rows: [
      { label: 'Laguerre RSI', value: f(last(lagRSI), 1) },
      { label: 'JMA momentum', value: f(m, 1), tone: tone(m - 50) },
      { label: 'ZEMA signal', value: f(s, 1) },
      { label: 'Spread (hist)', value: f(m - s, 2), tone: tone(m - s) },
      { label: 'State', value: state, tone: specState === 1 ? 'up' : specState === -1 ? 'down' : 'neutral' },
      { label: 'Regime', value: momRegime, tone: momRegime === 'TRENDING' ? 'up' : momRegime === 'EXHAUSTED' ? 'down' : 'neutral' },
      { label: 'Velocity', value: f(velSmooth, 2), tone: tone(velSmooth) },
      { label: 'Accel', value: f(last(accel), 2), tone: tone(last(accel) ?? 0) },
      { label: 'Cross quality', value: `${crossQuality} / 100 (${crossGrade})`, tone: crossQuality > 60 ? 'up' : crossQuality < 30 ? 'down' : 'neutral' },
      { label: 'Band width', value: f(bwLast, 2) },
      { label: 'Squeeze', value: squeezeNow ? 'ACTIVE' : '—', tone: squeezeNow ? 'down' : 'neutral' },
      { label: 'OB/OS count', value: `OB ${obCount} / OS ${osCount}`, tone: obCount > 8 ? 'down' : osCount > 8 ? 'up' : 'neutral' },
      { label: 'Divergence', value: recentBullDiv && recentBearDiv ? 'Bull + Bear' : recentBullDiv ? 'Bullish' : recentBearDiv ? 'Bearish' : 'None', tone: recentBullDiv ? 'up' : recentBearDiv ? 'down' : 'neutral' },
    ],
    note: 'TradingView Spectra Inflection [JOAT] (uVdK0U8X) এর JS পোর্ট: Laguerre RSI (α=0.07) → JMA(8,-50,0.6) → ZEMA(12) সিগন্যাল, VWMA±stdev ডাইনামিক ব্যান্ড (floor 5), Schmitt state (65/52), momentum divergence, OB/OS exhaustion, midline conviction, squeeze।',
  };
}

/* -------------------------------------------------------- 4. Confluence Suite */
function confluence(bars: Candle[]): EngineResult {
  const closes = bars.map((c) => c.close);
  const st = supertrend(bars, 10, 3);
  const e20 = ema(closes, 20), e50 = ema(closes, 50), e200 = ema(closes, 200);
  const r = last(rsi(closes, 14)) ?? 50;
  const sc = strengthScore(bars);
  const c = closes.at(-1) ?? 0;
  const dir = last(st.direction) ?? 1;
  const nearSupport = c >= Math.max(...st.lowerBand.map((v) => v ?? 0));
  const align = (last(e20) ?? 0) > (last(e50) ?? 0) && (last(e50) ?? 0) > (last(e200) ?? 0);
  const factors = [
    { label: 'DEMA momentum', v: dir > 0 ? 1 : -1 },
    { label: 'MA alignment', v: align ? 1 : -1 },
    { label: 'S/R context', v: nearSupport ? 1 : -1 },
    { label: 'Swing structure', v: sc.ret20 > 0 ? 1 : -1 },
    { label: 'Trend strength', v: Math.abs(sc.score - 50) > 15 ? (sc.score > 50 ? 1 : -1) : 0 },
    { label: 'Volume sentiment', v: sc.volSpike > 1 ? 1 : 0 },
  ];
  const raw = factors.reduce((a, x) => a + x.v, 0) / factors.length;
  const confidence = Math.round(Math.max(5, Math.min(99, 50 + raw * 38)));
  const grade = confidence >= 76 ? 'STRONG' : confidence >= 65 ? 'GOOD' : confidence >= 37 ? 'MODERATE' : 'WEAK';
  const bull = raw >= 0;
  return {
    series: [
      { name: 'Adaptive Supertrend', values: st.line, color: dir > 0 ? '#16c784' : '#ea3943', pane: 'price', width: 2 },
      { name: 'Trend Catcher (EMA20)', values: e20, color: '#38bdf8', pane: 'price' },
      { name: 'AI MA (EMA50)', values: e50, color: '#c084fc', pane: 'price' },
    ],
    markers: [],
    verdict: grade,
    verdictTone: bull ? 'up' : 'down',
    badge: `${confidence}%`,
    rows: [
      { label: 'Trend strength', value: `${f(sc.score, 0)}%`, tone: sc.score > 50 ? 'up' : 'down' },
      { label: 'EMA alignment', value: align ? 'Bullish' : 'Bearish', tone: align ? 'up' : 'down' },
      { label: 'RSI(14)', value: f(r, 1) },
      { label: 'ATR', value: f(sc.atr) },
      { label: '20-day return', value: p(sc.ret20 * 100) },
    ],
    checklist: factors.map((x) => ({ label: x.label, ok: x.v > 0 })),
    note: 'Adaptive Supertrend + ৬-ফ্যাক্টর AI signal classifier-এর ওজন-ভিত্তিক সমতুল্য মডেল। k-means/3-layer neural net-এর বদলে স্বচ্ছ স্কোরিং ব্যবহার করা হয়েছে।',
  };
}

/* --------------------------- 4b. Zero-Loop 4-in-1 Confluence Suite (Pineify) */
function zeroloop4in1(bars: Candle[]): EngineResult {
  const n = bars.length;
  const closes = bars.map((b) => b.close);
  const vols = bars.map((b) => b.volume);

  // Module 1: Dual EMA ribbon (defaults 21/55)
  const fastLen = 21;
  const slowLen = 55;
  const emaFast = ema(closes, fastLen);
  const emaSlow = ema(closes, slowLen);

  // Module 2: Bollinger Bands (20, 2.0) + Keltner (20, 1.5 ATR) squeeze
  const bbLen = 20;
  const bbMult = 2.0;
  const kcMult = 1.5;
  const basis = sma(closes, bbLen);
  const bbU: (number | null)[] = Array(n).fill(null);
  const bbL: (number | null)[] = Array(n).fill(null);
  for (let i = bbLen - 1; i < n; i++) {
    const mean = basis[i];
    if (mean == null) continue;
    let sumSq = 0;
    for (let j = i - bbLen + 1; j <= i; j++) {
      const d = closes[j] - mean;
      sumSq += d * d;
    }
    const dev = Math.sqrt(sumSq / bbLen) * bbMult;
    bbU[i] = mean + dev;
    bbL[i] = mean - dev;
  }
  const eKC = ema(closes, bbLen);
  const atrKC = atr(bars, bbLen);
  const kcU: (number | null)[] = Array(n).fill(null);
  const kcL: (number | null)[] = Array(n).fill(null);
  const squeeze: boolean[] = Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    const m = eKC[i];
    const a = atrKC[i];
    if (m == null || a == null) continue;
    kcU[i] = m + a * kcMult;
    kcL[i] = m - a * kcMult;
    if (bbU[i] != null && bbL[i] != null) {
      squeeze[i] = (bbL[i] as number) > (kcL[i] as number) && (bbU[i] as number) < (kcU[i] as number);
    }
  }

  // Module 3: ATR trailing structure (period 10, multiplier 3.0), O(1) ratcheting, close-confirmed flip
  const atrLen = 10;
  const atrMult = 3.0;
  const atrTrail = atr(bars, atrLen);
  const trail: (number | null)[] = Array(n).fill(null);
  const trailDir: number[] = Array(n).fill(1); // 1 bull, -1 bear
  for (let i = 0; i < n; i++) {
    const a = atrTrail[i];
    const c = closes[i];
    if (a == null) continue;
    if (i === 0 || trail[i - 1] == null) {
      trail[i] = c - a * atrMult;
      trailDir[i] = 1;
      continue;
    }
    const prevTrail = trail[i - 1] as number;
    const prevDir = trailDir[i - 1];
    if (prevDir > 0) {
      // bull: trail can only rise
      const candidate = c - a * atrMult;
      const nextTrail = Math.max(prevTrail, candidate);
      if (c < nextTrail) {
        trailDir[i] = -1;
        trail[i] = c + a * atrMult; // flip to bear rail
      } else {
        trailDir[i] = 1;
        trail[i] = nextTrail;
      }
    } else {
      // bear: trail can only fall
      const candidate = c + a * atrMult;
      const nextTrail = Math.min(prevTrail, candidate);
      if (c > nextTrail) {
        trailDir[i] = 1;
        trail[i] = c - a * atrMult; // flip to bull rail
      } else {
        trailDir[i] = -1;
        trail[i] = nextTrail;
      }
    }
  }

  // Module 4: RSI + relative volume confluence (0-4)
  const rsiArr = rsi(closes, 14);
  const volSma20 = sma(vols, 20);
  const minScore = 3;
  const rsiBullTh = 52;
  const rsiBearTh = 48;
  const relVolTh = 1.0;

  const bullScore: number[] = Array(n).fill(0);
  const bearScore: number[] = Array(n).fill(0);
  const bullSignal: boolean[] = Array(n).fill(false);
  const bearSignal: boolean[] = Array(n).fill(false);
  const squeezeRelease: boolean[] = Array(n).fill(false);
  const atrFlip: boolean[] = Array(n).fill(false);
  const emaCross: boolean[] = Array(n).fill(false);

  for (let i = 0; i < n; i++) {
    const ef = emaFast[i];
    const es = emaSlow[i];
    const rvDen = volSma20[i];
    const rv = rvDen != null && rvDen > 0 ? vols[i] / rvDen : null; // no volume -> pass
    const rr = rsiArr[i];
    const trendBull = ef != null && es != null ? ef > es : false;
    const trendBear = ef != null && es != null ? ef < es : false;
    const atrBull = trailDir[i] > 0;
    const atrBear = trailDir[i] < 0;
    const rsiBull = rr != null ? rr >= rsiBullTh : false;
    const rsiBear = rr != null ? rr <= rsiBearTh : false;
    const volBull = rv == null ? true : rv >= relVolTh;
    const volBear = rv == null ? true : rv >= relVolTh;

    let bs = 0;
    let ss = 0;
    if (trendBull) bs++; if (trendBear) ss++;
    if (atrBull) bs++; if (atrBear) ss++;
    if (rsiBull) bs++; if (rsiBear) ss++;
    if (volBull) bs++; if (volBear) ss++;
    bullScore[i] = bs;
    bearScore[i] = ss;

    const prevBullOk = i > 0 ? bullScore[i - 1] >= minScore : false;
    const prevBearOk = i > 0 ? bearScore[i - 1] >= minScore : false;
    const bullOk = bs >= minScore;
    const bearOk = ss >= minScore;
    // fresh transition into confluence state (bar-close confirmed by nature of historical bars)
    bullSignal[i] = bullOk && !prevBullOk;
    bearSignal[i] = bearOk && !prevBearOk;

    squeezeRelease[i] = i > 0 && squeeze[i - 1] && !squeeze[i];
    atrFlip[i] = i > 0 && trailDir[i] !== trailDir[i - 1] && trail[i] != null && trail[i - 1] != null;
    emaCross[i] = i > 0 && ef != null && es != null && emaFast[i - 1] != null && emaSlow[i - 1] != null
      ? ((emaFast[i - 1] as number) <= (emaSlow[i - 1] as number) && ef > es) || ((emaFast[i - 1] as number) >= (emaSlow[i - 1] as number) && ef < es)
      : false;
  }

  const markers: Marker[] = [];
  // keep chart readable: last ~160 bars signals
  const from = Math.max(1, n - 160);
  for (let i = from; i < n; i++) {
    if (bullSignal[i]) markers.push({ time: bars[i].time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: `Bull ${bullScore[i]}/4` });
    if (bearSignal[i]) markers.push({ time: bars[i].time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: `Bear ${bearScore[i]}/4` });
    if (squeezeRelease[i]) markers.push({ time: bars[i].time, position: 'inBar', color: '#f59e0b', shape: 'circle', text: 'SQZ release' });
    if (atrFlip[i]) markers.push({ time: bars[i].time, position: trailDir[i] > 0 ? 'belowBar' : 'aboveBar', color: trailDir[i] > 0 ? '#22c55e' : '#ef4444', shape: 'circle', text: 'ATR flip' });
    if (emaCross[i]) markers.push({ time: bars[i].time, position: 'inBar', color: '#38bdf8', shape: 'square', text: 'EMA cross' });
  }

  // Squeeze dots on oscillator-like strip not available; show as thin line markers via series not ideal.
  // Represent squeeze as a 0/1 guide series on osc? Better keep price clean and report in rows.
  const lastI = n - 1;
  const lastClose = closes[lastI] ?? 0;
  const lastFast = emaFast[lastI];
  const lastSlow = emaSlow[lastI];
  const trend = lastFast != null && lastSlow != null ? (lastFast > lastSlow ? 'Bullish' : lastFast < lastSlow ? 'Bearish' : 'Neutral') : 'Neutral';
  const lastRsi = rsiArr[lastI];
  const lastRvDen = volSma20[lastI];
  const lastRv = lastRvDen != null && lastRvDen > 0 ? vols[lastI] / lastRvDen : null;
  const sqNow = squeeze[lastI];
  const sqPrev = lastI > 0 ? squeeze[lastI - 1] : false;
  const sqState = sqNow ? 'SQUEEZE ON' : sqPrev ? 'SQUEEZE RELEASE' : 'No squeeze';
  const atrDirNow = trailDir[lastI] > 0 ? 'Bullish (support)' : 'Bearish (resistance)';
  const bScore = bullScore[lastI] ?? 0;
  const sScore = bearScore[lastI] ?? 0;
  const activeSide = bScore >= sScore ? 'Bull' : 'Bear';
  const activeScore = Math.max(bScore, sScore);
  const verdict = activeScore >= 4 ? `${activeSide} STRONG (4/4)` : activeScore >= 3 ? `${activeSide} CONFLUENCE (${activeScore}/4)` : 'NO CLEAR CONFLUENCE';
  const verdictTone: 'up' | 'down' | 'neutral' = activeScore >= minScore ? (activeSide === 'Bull' ? 'up' : 'down') : 'neutral';

  const trailBull: (number | null)[] = trail.map((v, i) => (v != null && trailDir[i] > 0 ? v : null));
  const trailBear: (number | null)[] = trail.map((v, i) => (v != null && trailDir[i] < 0 ? v : null));

  return {
    series: [
      { name: `EMA Fast (${fastLen})`, values: emaFast, color: '#38bdf8', pane: 'price', width: 1 },
      { name: `EMA Slow (${slowLen})`, values: emaSlow, color: '#f59e0b', pane: 'price', width: 1 },
      { name: 'BB Upper (20,2)', values: bbU, color: 'rgba(148,163,184,.55)', pane: 'price', width: 1 },
      { name: 'BB Basis', values: basis, color: 'rgba(148,163,184,.35)', pane: 'price', width: 1, style: 'dashed' },
      { name: 'BB Lower (20,2)', values: bbL, color: 'rgba(148,163,184,.55)', pane: 'price', width: 1 },
      { name: 'ATR Trail (Bull)', values: trailBull, color: '#16c784', pane: 'price', width: 2 },
      { name: 'ATR Trail (Bear)', values: trailBear, color: '#ea3943', pane: 'price', width: 2 },
      { name: 'RSI(14)', values: rsiArr, color: '#a78bfa', pane: 'osc', width: 1 },
      { name: 'RSI bull threshold 52', values: closes.map(() => 52), color: 'rgba(22,199,132,.35)', pane: 'osc', width: 1, style: 'dashed' },
      { name: 'RSI bear threshold 48', values: closes.map(() => 48), color: 'rgba(234,57,67,.35)', pane: 'osc', width: 1, style: 'dashed' },
    ],
    markers: markers.slice(-80),
    verdict,
    verdictTone,
    badge: `${activeScore}/4`,
    rows: [
      { label: 'Trend (EMA 21/55)', value: trend, tone: trend === 'Bullish' ? 'up' : trend === 'Bearish' ? 'down' : 'neutral' },
      { label: 'ATR trail', value: `${atrDirNow} @ ${f(last(trail), 2)}`, tone: trailDir[lastI] > 0 ? 'up' : 'down' },
      { label: 'Squeeze (BB inside Keltner)', value: sqState, tone: sqNow ? 'neutral' : sqPrev ? 'up' : 'neutral' },
      { label: 'RSI(14)', value: f(lastRsi, 1), tone: (lastRsi ?? 50) >= 52 ? 'up' : (lastRsi ?? 50) <= 48 ? 'down' : 'neutral' },
      { label: 'Relative volume (vs SMA20)', value: lastRv == null ? 'N/A (no volume feed)' : `${f(lastRv, 2)}x`, tone: lastRv == null ? 'neutral' : lastRv >= relVolTh ? 'up' : 'neutral' },
      { label: 'Bull confluence', value: `${bScore}/4 (min ${minScore})`, tone: bScore >= minScore ? 'up' : 'neutral' },
      { label: 'Bear confluence', value: `${sScore}/4 (min ${minScore})`, tone: sScore >= minScore ? 'down' : 'neutral' },
      { label: 'Close', value: f(lastClose, 2) },
    ],
    checklist: [
      { label: 'EMA trend aligned (fast > slow for bull)', ok: trend === 'Bullish' ? true : trend === 'Bearish' ? false : false },
      { label: 'ATR structure aligned', ok: trailDir[lastI] > 0 },
      { label: `RSI >= ${rsiBullTh} (bull) / <= ${rsiBearTh} (bear)`, ok: (lastRsi ?? 50) >= rsiBullTh || (lastRsi ?? 50) <= rsiBearTh },
      { label: `Relative volume >= ${relVolTh.toFixed(1)}x (or N/A pass)`, ok: lastRv == null ? true : lastRv >= relVolTh },
    ],
    note: 'TradingView "Zero-Loop 4-in-1 Confluence Suite [Pineify]" (lwKuQYuA) স্পেক অনুযায়ী: Dual EMA ribbon (21/55), Bollinger (20,2) + Keltner (EMA20, 1.5×ATR) squeeze, ATR trailing structure (10,3) ratcheting close-flip, RSI(14) 52/48 + relative volume (Vol/SMA20) দিয়ে 0–4 confluence score। সিগন্যাল = নির্বাচিত min score (ডিফল্ট 3/4)-এ fresh transition; হিস্ট্রি বার-ক্লোজ ভিত্তিক। HUD/alertcondition UI TradingView-এর মতো নয়; ভলিউম না থাকলে RV ফিল্টার পাস (N/A) দেখানো হয়েছে।',
  };
}

/* ----------------------------------------------------------- 5. PrimeWave AI */

/** Rolling Donchian midpoint: (highest high + lowest low) / 2 over `len` bars. */
function donchianMid(bars: Candle[], len: number): (number | null)[] {
  const n = bars.length;
  const out: (number | null)[] = Array(n).fill(null);
  const L = Math.max(1, Math.min(len, n));
  for (let i = L - 1; i < n; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - L + 1; j <= i; j++) {
      if (bars[j].high > hi) hi = bars[j].high;
      if (bars[j].low < lo) lo = bars[j].low;
    }
    out[i] = (hi + lo) / 2;
  }
  return out;
}

/** Adaptive Donchian midpoint: period stretches with the ATR volatility ratio. */
function adaptiveDonchianMid(
  bars: Candle[],
  base: number,
  volRatio: number[],
  strength: number,
): (number | null)[] {
  const n = bars.length;
  const out: (number | null)[] = Array(n).fill(null);
  const minP = Math.max(Math.round(base * (1 - strength)), 3);
  const maxP = Math.round(base * (1 + strength));
  for (let i = 0; i < n; i++) {
    const ratio = clampNum(volRatio[i] ?? 0.5, 0, 1);
    const adapted = Math.round(base * (1 + strength * (1 - 2 * ratio)));
    const L = Math.max(minP, Math.min(adapted, maxP));
    if (i < L - 1) continue;
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - L + 1; j <= i; j++) {
      if (bars[j].high > hi) hi = bars[j].high;
      if (bars[j].low < lo) lo = bars[j].low;
    }
    out[i] = (hi + lo) / 2;
  }
  return out;
}

/** ATR percentile rank in a rolling window: 0 = quiet, 1 = volatile. */
function atrVolRatio(atrVals: (number | null)[], lookback: number): number[] {
  const n = atrVals.length;
  const out: number[] = Array(n).fill(0.5);
  for (let i = Math.max(0, lookback - 1); i < n; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - lookback + 1; j <= i; j++) {
      const a = atrVals[j];
      if (a == null || !Number.isFinite(a)) continue;
      if (a > hi) hi = a;
      if (a < lo) lo = a;
    }
    const a = atrVals[i];
    if (a == null || !Number.isFinite(a) || !Number.isFinite(hi) || !Number.isFinite(lo) || hi === lo) continue;
    out[i] = clampNum((a - lo) / (hi - lo), 0, 1);
  }
  return out;
}

/** Shift a series right by n bars: used for forward-projected Senkou spans. */
function shiftRight(values: (number | null)[], n: number): (number | null)[] {
  return [...Array.from({ length: n }, () => null), ...values];
}

/** Shift a series left by n bars: used for the Chikou span behind price. */
function shiftLeft(values: (number | null)[], n: number): (number | null)[] {
  return [...values.slice(n), ...Array.from({ length: n }, () => null)];
}

/**
 * Pine v6 ১:১ পোর্ট — "Ichimoku Cloud, Kumo Breakout & TK Cross Stats [LunqFX]" (9k6JcoYs).
 * Tenkan 9 / Kijun 26 / Senkou B 52 / Displacement 26, ৫-চেক, এবং ক্লোজড বারে
 * TK ক্রস ও Kumo ব্রেকআউটের ১×ATR ফলো-থ্রু স্ট্যাটস (সর্বোচ্চ ১০০ বারে সেটেল)।
 */
function ichimokuLunqfx(bars: Candle[]): EngineResult {
  const n = bars.length;
  if (n < 80) {
    return {
      series: [], markers: [], verdict: 'INSUFFICIENT DATA', verdictTone: 'neutral',
      rows: [], note: 'কমপক্ষে ~৮০ ক্যান্ডেল দরকার (Senkou B 52 + Displacement 26 + সেটেলমেন্ট উইন্ডো)।',
    };
  }

  const lenT = 9, lenK = 26, lenB = 52, disp = 26, off = disp - 1;
  const testAtr = 1.0, maxWait = 100;

  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const closes = bars.map((b) => b.close);

  const mid = (period: number): (number | null)[] => {
    const out: (number | null)[] = Array(n).fill(null);
    for (let i = period - 1; i < n; i++) {
      let hi = -Infinity, lo = Infinity;
      for (let j = i - period + 1; j <= i; j++) {
        if (highs[j] > hi) hi = highs[j];
        if (lows[j] < lo) lo = lows[j];
      }
      out[i] = (hi + lo) / 2;
    }
    return out;
  };

  const tenkan = mid(lenT);
  const kijun = mid(lenK);
  const spanA = tenkan.map((t, i) => (t == null || kijun[i] == null ? null : (t + kijun[i]!) / 2));
  const spanB = mid(lenB);

  // Pine ta.atr(14) = RMA of true range.
  const tr = bars.map((b, i) =>
    i === 0
      ? b.high - b.low
      : Math.max(b.high - b.low, Math.abs(b.high - closes[i - 1]), Math.abs(b.low - closes[i - 1])),
  );
  const atrVals = rma(tr, 14);

  // plot(..., offset = off) → spanA[i]/spanB[i] drawn at bar i + off (forward cloud).
  const aProj = shiftRight(spanA, off);
  const bProj = shiftRight(spanB, off);
  const projLen = aProj.length;
  const bullTop: (number | null)[] = Array(projLen).fill(null);
  const bullBot: (number | null)[] = Array(projLen).fill(null);
  const bearTop: (number | null)[] = Array(projLen).fill(null);
  const bearBot: (number | null)[] = Array(projLen).fill(null);
  for (let i = 0; i < projLen; i++) {
    const a = aProj[i], b = bProj[i];
    if (a == null || b == null) continue;
    if (a >= b) { bullTop[i] = a; bullBot[i] = b; }
    else { bearTop[i] = b; bearBot[i] = a; }
  }

  // Cloud under bar i = max/min(spanA[i - off], spanB[i - off]).
  const cTop: (number | null)[] = Array(n).fill(null);
  const cBot: (number | null)[] = Array(n).fill(null);
  for (let i = off; i < n; i++) {
    const a = spanA[i - off], b = spanB[i - off];
    if (a == null || b == null) continue;
    cTop[i] = Math.max(a, b);
    cBot[i] = Math.min(a, b);
  }

  // Non-repainting: events & checklist on closed bars only; skip an unconfirmed live Dhaka bar.
  const dhakaDate = (d: Date) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  };
  const dhakaToday = dhakaDate(new Date());
  const barDate = (t: string | number) =>
    typeof t === 'number' ? dhakaDate(new Date(t * 1000)) : String(t).slice(0, 10);
  const liveUnconfirmed = barDate(bars[n - 1].time) === dhakaToday;
  const confirmedEnd = liveUnconfirmed ? n - 2 : n - 1;
  const m = Math.max(0, confirmedEnd);

  // The five classic checks (+1 bullish, -1 bearish, 0 neutral) at the last closed bar.
  const closeM = closes[m];
  const chkCloud = cTop[m] == null || cBot[m] == null ? 0 : closeM > cTop[m]! ? 1 : closeM < cBot[m]! ? -1 : 0;
  const chkTK = tenkan[m] == null || kijun[m] == null ? 0 : tenkan[m]! > kijun[m]! ? 1 : tenkan[m]! < kijun[m]! ? -1 : 0;
  const chkChi = m - off < 0 ? 0 : closeM > highs[m - off] ? 1 : closeM < lows[m - off] ? -1 : 0;
  const chkAhead = spanA[m] == null || spanB[m] == null ? 0 : spanA[m]! > spanB[m]! ? 1 : spanA[m]! < spanB[m]! ? -1 : 0;
  const atrM = atrVals[m];
  const kjMove = kijun[m] != null && kijun[m - 5] != null ? kijun[m]! - kijun[m - 5]! : null;
  const chkKij = atrM == null || kjMove == null ? 0 : kjMove > 0.1 * atrM ? 1 : kjMove < -0.1 * atrM ? -1 : 0;
  const checkVals = [chkCloud, chkTK, chkChi, chkAhead, chkKij];
  const checkNames = ['Price vs cloud', 'Tenkan vs Kijun', 'Chikou vs price', 'Cloud ahead', 'Kijun slope'];
  const checkWords = [
    chkCloud === 1 ? 'above' : chkCloud === -1 ? 'below' : 'inside',
    chkTK === 1 ? 'above' : chkTK === -1 ? 'below' : 'equal',
    chkChi === 1 ? 'above' : chkChi === -1 ? 'below' : 'inside',
    chkAhead === 1 ? 'green' : chkAhead === -1 ? 'red' : 'flat',
    chkKij === 1 ? 'rising' : chkKij === -1 ? 'falling' : 'flat',
  ];
  const nBull = checkVals.filter((v) => v === 1).length;
  const nBear = checkVals.filter((v) => v === -1).length;

  // Event follow-through queues: 0 = TK with cloud, 1 = TK against, 2 = Kumo breakout, 3 = any-bar baseline.
  const qPx: number[] = [], qDir: number[] = [], qBar: number[] = [], qKnd: number[] = [];
  const nAll = [0, 0, 0, 0], nWin = [0, 0, 0, 0];
  let baseDir = 1, basePending = false;
  const markers: Marker[] = [];
  let lastEvent = '—';

  for (let i = 0; i <= confirmedEnd; i++) {
    const a = atrVals[i];
    if (a == null) continue;
    const r = testAtr * a;

    for (let k = qPx.length - 1; k >= 0; k--) {
      const px = qPx[k], dr = qDir[k], kind = qKnd[k];
      const win = dr === 1 ? bars[i].high >= px + r : bars[i].low <= px - r;
      const loss = dr === 1 ? bars[i].low <= px - r : bars[i].high >= px + r;
      const old = i - qBar[k] > maxWait;
      if ((win && !loss) || loss || old) {
        if (!old) {
          nAll[kind] += 1;
          if (win && !loss) nWin[kind] += 1;
        }
        if (kind === 3) basePending = false;
        qPx.splice(k, 1); qDir.splice(k, 1); qBar.splice(k, 1); qKnd.splice(k, 1);
      }
    }

    if (i > 0) {
      const tPrev = tenkan[i - 1], kPrev = kijun[i - 1];
      const tkUp = tPrev != null && kPrev != null && tenkan[i] != null && kijun[i] != null && tPrev <= kPrev && tenkan[i]! > kijun[i]!;
      const tkDn = tPrev != null && kPrev != null && tenkan[i] != null && kijun[i] != null && tPrev >= kPrev && tenkan[i]! < kijun[i]!;
      const kbUp = cTop[i] != null && cTop[i - 1] != null && closes[i] > cTop[i]! && closes[i - 1] <= cTop[i - 1]!;
      const kbDn = cBot[i] != null && cBot[i - 1] != null && closes[i] < cBot[i]! && closes[i - 1] >= cBot[i - 1]!;
      const curCloud = cTop[i] == null || cBot[i] == null ? 0 : closes[i] > cTop[i]! ? 1 : closes[i] < cBot[i]! ? -1 : 0;

      if (tkUp || tkDn) {
        const d = tkUp ? 1 : -1;
        const withCloud = curCloud === d;
        qPx.push(closes[i]); qDir.push(d); qBar.push(i); qKnd.push(withCloud ? 0 : 1);
        markers.push({
          time: bars[i].time,
          position: d === 1 ? 'belowBar' : 'aboveBar',
          shape: d === 1 ? 'arrowUp' : 'arrowDown',
          color: d === 1 ? '#34D399' : '#F25F4C',
          text: 'TK',
        });
        lastEvent = `TK ${d === 1 ? 'up' : 'down'} (${withCloud ? 'with cloud' : 'against'}) · ${barDate(bars[i].time)}`;
      }
      if (kbUp || kbDn) {
        const d = kbUp ? 1 : -1;
        qPx.push(closes[i]); qDir.push(d); qBar.push(i); qKnd.push(2);
        markers.push({
          time: bars[i].time,
          position: d === 1 ? 'belowBar' : 'aboveBar',
          shape: d === 1 ? 'arrowUp' : 'arrowDown',
          color: d === 1 ? '#34D399' : '#F25F4C',
          text: d === 1 ? 'KUMO ▲' : 'KUMO ▼',
        });
        lastEvent = `Kumo breakout ${d === 1 ? 'up' : 'down'} · ${barDate(bars[i].time)}`;
      }
    }

    if (!basePending) {
      qPx.push(closes[i]); qDir.push(baseDir); qBar.push(i); qKnd.push(3);
      baseDir = -baseDir;
      basePending = true;
    }
  }

  const winPct = (k: number) => (nAll[k] > 0 ? (nWin[k] / nAll[k]) * 100 : null);
  const fmtWin = (k: number) => {
    const w = winPct(k);
    return w == null ? '— (0 settled)' : `${Math.round(w)}% (${nAll[k]} settled)`;
  };
  const baseW = winPct(3);
  const w0 = winPct(0);
  const w2 = winPct(2);

  const verdict = nBull >= 3
    ? `${nBull} / 5 BULLISH`
    : nBear >= 3
      ? `${nBear} / 5 BEARISH`
      : `MIXED · ${nBull} up / ${nBear} down`;
  const verdictTone: 'up' | 'down' | 'neutral' = nBull >= 3 ? 'up' : nBear >= 3 ? 'down' : 'neutral';

  const rows: SummaryRow[] = [
    { label: 'TK cross · with cloud (1 ATR first)', value: fmtWin(0), tone: w0 != null && baseW != null && w0 > baseW + 3 ? 'up' : 'neutral' },
    { label: 'TK cross · against cloud', value: fmtWin(1), tone: 'down' },
    { label: 'TK cross · any bar (baseline)', value: fmtWin(3), tone: 'neutral' },
    { label: 'Kumo breakout · 1 ATR first', value: `${w2 == null ? '—' : `${Math.round(w2)}%`} · ${nAll[2]} breakouts`, tone: w2 != null && w2 >= 55 ? 'up' : w2 != null && w2 <= 40 ? 'down' : 'neutral' },
    { label: 'Last Ichimoku event', value: lastEvent, tone: 'neutral' },
    { label: 'Tenkan(9) / Kijun(26)', value: tenkan[m] == null || kijun[m] == null ? '—' : `${tenkan[m]!.toFixed(2)} / ${kijun[m]!.toFixed(2)}`, tone: chkTK === 1 ? 'up' : chkTK === -1 ? 'down' : 'neutral' },
    { label: 'Kumo now (top / bottom)', value: cTop[m] == null || cBot[m] == null ? '—' : `${cTop[m]!.toFixed(2)} / ${cBot[m]!.toFixed(2)}`, tone: chkCloud === 1 ? 'up' : chkCloud === -1 ? 'down' : 'neutral' },
    { label: 'Chikou vs price 26 bars ago', value: chkChi === 1 ? 'above' : chkChi === -1 ? 'below' : 'inside', tone: chkChi === 1 ? 'up' : chkChi === -1 ? 'down' : 'neutral' },
    { label: 'Kijun 5-bar slope / ATR(14)', value: kjMove == null || atrM == null ? '—' : `${(kjMove / atrM).toFixed(2)}× · ATR ${atrM.toFixed(2)}`, tone: chkKij === 1 ? 'up' : chkKij === -1 ? 'down' : 'neutral' },
  ];

  const series: Series[] = [
    { name: 'Span A (projected)', values: aProj, color: 'rgba(52,211,153,0.50)', pane: 'price', width: 1 },
    { name: 'Span B (projected)', values: bProj, color: 'rgba(242,95,76,0.50)', pane: 'price', width: 1 },
    { name: 'Tenkan-sen (9)', values: tenkan, color: '#E7E5E4', pane: 'price', width: 1 },
    { name: 'Kijun-sen (26)', values: kijun, color: '#60A5FA', pane: 'price', width: 2 },
    { name: 'Chikou span', values: shiftLeft(closes, off), color: 'rgba(124,132,152,0.55)', pane: 'price', width: 1, style: 'dotted' },
    { name: 'Kumo Bull', values: bullTop, color: 'rgba(52,211,153,0.35)', pane: 'price', width: 1, fillTo: 'Kumo Bull Base', fillColor: 'rgba(52,211,153,0.18)' },
    { name: 'Kumo Bull Base', values: bullBot, color: 'rgba(52,211,153,0.35)', pane: 'price', width: 1 },
    { name: 'Kumo Bear', values: bearTop, color: 'rgba(242,95,76,0.35)', pane: 'price', width: 1, fillTo: 'Kumo Bear Base', fillColor: 'rgba(242,95,76,0.18)' },
    { name: 'Kumo Bear Base', values: bearBot, color: 'rgba(242,95,76,0.35)', pane: 'price', width: 1 },
  ];

  // Pine visuals: "Neon candles (jade rising, vermilion falling) · Glow candles".
  const candleColors = bars.map((b) => (b.close >= b.open ? '#00E5A0' : '#FF4D3D'));

  return {
    series,
    markers: markers.slice(-300),
    verdict,
    verdictTone,
    badge: `${nBull}↑/${nBear}↓`,
    checklist: checkNames.map((label, idx) => ({ label: `${label}: ${checkWords[idx]}`, ok: checkVals[idx] === 1 })),
    rows,
    candleColors,
    note: `Pine v6 [LunqFX] ১:১ লজিক ও ভিজ্যুয়াল (Tenkan 9 · Kijun 26 · Senkou B 52 · Displacement 26 · ১ ATR ফলো-থ্রু · ১০০ বারে সেটেল; Neon/Glow ক্যান্ডেল — জেড উঠা / ভার্মিলিয়ন নামা)। ${liveUnconfirmed ? 'আজকের অক্লোজড লাইভ বার বাদে' : 'সব বার ক্লোজড হিসেবে'} ইভেন্ট/চেক গণনা; ক্লাউড ২৫ বার ফরোয়ার্ড প্রজেকশন। Lightweight Charts-এ প্রকৃত blur/glow নেই, তাই নিয়ন রঙ + স্বচ্ছ halo দিয়ে আনুমানিক করা হয়েছে। ঐতিহাসিক win% ভবিষ্যৎ নিশ্চয়তা নয়; কম স্যাম্পলে («0 settled») অর্থহীন।`,
  };
}

/**
 * Pine v5 ১:১ পোর্ট — "Price and Volume Breakout Buy Strategy [TradeDots]" (jc2hs2qK).
 * ৬০-বার প্রাইস ও ভলিউম ব্রেকআউট + SMA(200) ট্রেন্ড ফিল্টার;
 * SMA(200)-এর নিচে/উপরে ৫ দিন টানা ক্লোজে পজিশন ক্লোজ।
 */
export type BreakoutDirection = 'Long' | 'Short' | 'Long and Short';

function priceVolBreakout(bars: Candle[], direction: BreakoutDirection = 'Long'): EngineResult {
  const allowLong = direction === 'Long' || direction === 'Long and Short';
  const allowShort = direction === 'Short' || direction === 'Long and Short';
  const n = bars.length;
  if (n < 210) {
    return {
      series: [], markers: [], verdict: 'INSUFFICIENT DATA', verdictTone: 'neutral',
      rows: [], note: 'কমপক্ষে ~২১০ ক্যান্ডেল দরকার (SMA 200 + ৬০-বার ব্রেকআউট)।',
    };
  }

  const pLen = 60, tLen = 200; // price & volume lookback = 60
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const closes = bars.map((b) => b.close);
  const volumes = bars.map((b) => b.volume);
  const sma = smaArr(closes, tLen);

  // ta.highest(60)[1] / ta.lowest(60)[1] / ta.highest(volume, 60)[1]
  // = max/min over the 60 bars strictly BEFORE bar i.
  const prevHigh: (number | null)[] = Array(n).fill(null);
  const prevLow: (number | null)[] = Array(n).fill(null);
  const prevVolHigh: (number | null)[] = Array(n).fill(null);
  for (let i = pLen; i < n; i++) {
    let hi = -Infinity, lo = Infinity, vHi = -Infinity;
    for (let j = i - pLen; j < i; j++) {
      if (highs[j] > hi) hi = highs[j];
      if (lows[j] < lo) lo = lows[j];
      if (volumes[j] > vHi) vHi = volumes[j];
    }
    prevHigh[i] = hi;
    prevLow[i] = lo;
    prevVolHigh[i] = vHi;
  }

  const dhakaDate = (d: Date) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  };
  const barDate = (t: string | number) =>
    typeof t === 'number' ? dhakaDate(new Date(t * 1000)) : String(t).slice(0, 10);
  const liveUnconfirmed = barDate(bars[n - 1].time) === dhakaDate(new Date());
  const confirmedEnd = Math.max(0, liveUnconfirmed ? n - 2 : n - 1);

  let pos: 0 | 1 | -1 = 0;
  let entryPx = 0, entryIdx = -1;
  let nWin = 0, nLoss = 0;
  let lastSignal = '—';
  let lastBreakoutLevel: number | null = null;
  let lastBreakoutIdx = -1;
  const markers: Marker[] = [];
  const posByBar: number[] = Array(n).fill(0);

  for (let i = Math.max(tLen, pLen, 5); i <= confirmedEnd; i++) {
    const m = sma[i];
    const ph = prevHigh[i], pl = prevLow[i], vh = prevVolHigh[i];
    if (m == null || ph == null || pl == null || vh == null) { posByBar[i] = pos; continue; }

    if (pos === 0) {
      const longOk = allowLong && closes[i] > ph && volumes[i] > vh && closes[i] > m;
      const shortOk = allowShort && closes[i] < pl && volumes[i] > vh && closes[i] < m;
      if (longOk) {
        pos = 1; entryPx = closes[i]; entryIdx = i;
        lastBreakoutLevel = ph; lastBreakoutIdx = i;
        markers.push({
          time: bars[i].time, position: 'belowBar', shape: 'arrowUp',
          color: '#9cff87', text: '🟢 Breakout Buy',
        });
        lastSignal = `🟢 Breakout Buy · ${barDate(bars[i].time)}`;
      } else if (shortOk) {
        pos = -1; entryPx = closes[i]; entryIdx = i;
        lastBreakoutLevel = pl; lastBreakoutIdx = i;
        markers.push({
          time: bars[i].time, position: 'aboveBar', shape: 'arrowDown',
          color: '#f9396a', text: '🔴 Breakout Sell',
        });
        lastSignal = `🔴 Breakout Sell · ${barDate(bars[i].time)}`;
      }
    } else {
      let below5 = true, above5 = true;
      for (let k = 0; k < 5; k++) {
        const mk = sma[i - k];
        if (mk == null || closes[i - k] >= mk) below5 = false;
        if (mk == null || closes[i - k] <= mk) above5 = false;
      }
      if (pos === 1 && below5) {
        if (closes[i] > entryPx) nWin += 1; else nLoss += 1;
        markers.push({
          time: bars[i].time, position: 'aboveBar', shape: 'arrowDown',
          color: '#f9396a', text: '🔴 Close Position',
        });
        lastSignal = `🔴 Close Position (Long) · ${barDate(bars[i].time)}`;
        pos = 0; entryPx = 0; entryIdx = -1;
      } else if (pos === -1 && above5) {
        if (closes[i] < entryPx) nWin += 1; else nLoss += 1;
        markers.push({
          time: bars[i].time, position: 'belowBar', shape: 'arrowUp',
          color: '#9cff87', text: '🟢 Close Position',
        });
        lastSignal = `🟢 Close Position (Short) · ${barDate(bars[i].time)}`;
        pos = 0; entryPx = 0; entryIdx = -1;
      }
    }
    posByBar[i] = pos;
  }

  // Latest breakout's horizontal level, drawn from bar[i - 60] to bar[i] as in Pine line.new().
  const levelLine: (number | null)[] = Array(n).fill(null);
  if (lastBreakoutLevel != null && lastBreakoutIdx >= 0) {
    for (let j = Math.max(0, lastBreakoutIdx - pLen); j <= lastBreakoutIdx; j++) {
      levelLine[j] = lastBreakoutLevel;
    }
  }

  const m = confirmedEnd;
  const smaM = sma[m], hiM = prevHigh[m], loM = prevLow[m], vhM = prevVolHigh[m];
  const closeM = closes[m], volM = volumes[m];
  const smaSlope = smaM != null && sma[m - 5] != null ? smaM - sma[m - 5]! : null;
  const longBreakout = hiM != null && vhM != null && smaM != null
    ? closeM > hiM && volM > vhM && closeM > smaM : false;
  const shortBreakout = loM != null && vhM != null && smaM != null
    ? closeM < loM && volM > vhM && closeM < smaM : false;

  let belowStreak = 0, aboveStreak = 0;
  for (let k = 0; k < 5; k++) {
    const mk = sma[m - k];
    if (mk == null) break;
    if (closes[m - k] < mk) belowStreak += 1;
    if (closes[m - k] > mk) aboveStreak += 1;
  }
  const checklist = [
    { label: `Close > SMA(${tLen})`, ok: smaM != null && closeM > smaM },
    { label: `SMA(${tLen}) 5-bar slope up`, ok: smaSlope != null && smaSlope > 0 },
    { label: `Close > 60D High[1] (Long breakout)`, ok: allowLong && longBreakout },
    { label: `Volume > 60D Vol High[1]`, ok: vhM != null && volM > vhM },
    { label: pos === -1 ? '5D above-SMA exit not active' : '5D below-SMA exit not active', ok: pos === -1 ? aboveStreak < 5 : belowStreak < 5 },
  ];
  const okCount = checklist.filter((c) => c.ok).length;

  const verdict = pos === 1
    ? `LONG · Breakout Buy @ ${entryPx.toFixed(2)}`
    : pos === -1
      ? `SHORT · Breakout Sell @ ${entryPx.toFixed(2)}`
      : smaM != null && closeM > smaM
        ? 'FLAT · Above SMA200 (Long bias)'
        : 'FLAT · Below SMA200 (Short bias)';
  const verdictTone: 'up' | 'down' | 'neutral' =
    pos === 1 ? 'up' : pos === -1 ? 'down' : smaM != null && closeM > smaM ? 'up' : 'down';

  const closed = nWin + nLoss;
  const winPct = closed > 0 ? (nWin / closed) * 100 : null;
  const rows: SummaryRow[] = [
    { label: 'Position (strategy state)', value: pos === 1 ? `LONG @ ${entryPx.toFixed(2)} (${Math.max(0, m - entryIdx)} bars)` : pos === -1 ? `SHORT @ ${entryPx.toFixed(2)} (${Math.max(0, m - entryIdx)} bars)` : 'FLAT', tone: verdictTone },
    { label: `SMA(${tLen}) / 5-bar slope`, value: smaM == null || smaSlope == null ? '—' : `${smaM.toFixed(2)} · ${smaSlope >= 0 ? '+' : ''}${smaSlope.toFixed(2)}`, tone: smaSlope != null && smaSlope > 0 ? 'up' : 'down' },
    { label: '60D High[1] / Low[1]', value: hiM == null || loM == null ? '—' : `${hiM.toFixed(2)} / ${loM.toFixed(2)}`, tone: 'neutral' },
    { label: 'Volume / 60D Vol High[1]', value: vhM == null ? '—' : `${volM.toFixed(0)} / ${vhM.toFixed(0)} (${(volM / Math.max(1, vhM) * 100).toFixed(0)}%)`, tone: vhM != null && volM > vhM ? 'up' : 'neutral' },
    { label: 'Breakout now', value: longBreakout ? 'LONG setup ✓' : shortBreakout ? 'SHORT setup ✓' : 'None', tone: longBreakout ? 'up' : shortBreakout ? 'down' : 'neutral' },
    { label: 'Exit streak (below / above SMA)', value: `${belowStreak} / ${aboveStreak} of 5 bars`, tone: 'neutral' },
    { label: 'Last signal', value: lastSignal, tone: 'neutral' },
    { label: 'Closed trades (win%)', value: closed > 0 ? `${closed} · ${Math.round(winPct!)}% win (${nWin}W/${nLoss}L)` : '0 · —', tone: winPct != null && winPct >= 55 ? 'up' : winPct != null && winPct <= 40 ? 'down' : 'neutral' },
    { label: 'Order direction', value: direction, tone: 'neutral' },
    { label: 'Exit rule', value: '5 consecutive closes below/above SMA(200)', tone: 'neutral' },
  ];

  const series: Series[] = [
    { name: `SMA(${tLen})`, values: sma, color: '#FFFFFF', pane: 'price', width: 2 },
    { name: 'Breakout Level', values: levelLine, color: '#9cff87', pane: 'price', width: 2 },
    { name: '60D High[1]', values: prevHigh, color: 'rgba(156,255,135,0.45)', pane: 'price', width: 1, style: 'dashed' },
    { name: '60D Low[1]', values: prevLow, color: 'rgba(249,57,106,0.45)', pane: 'price', width: 1, style: 'dashed' },
  ];

  // Pine strategy candle colouring while a position is open (green Long / red Short).
  const candleColors = posByBar.map((p) => (p === 1 ? '#9cff87' : p === -1 ? '#f9396a' : null));

  return {
    series,
    markers: markers.slice(-300),
    verdict,
    verdictTone,
    badge: `${okCount}/5`,
    checklist,
    rows,
    candleColors,
    note: `Pine v5 [TradeDots] ১:১ ট্রিগার/এক্সিট (Price high 60 · Volume high 60 · SMA200 · ৫-দিন এক্সিট) · Order direction = ${direction} (TradingView ডিফল্ট Long; Long / Short / Long and Short সিলেক্টেবল) · পজিশন খোলা থাকলে ক্যান্ডেল সবুজ/লাল। ${liveUnconfirmed ? 'আজকের অক্লোজড লাইভ বার বাদে' : 'সব বার ক্লোজড হিসেবে'} গণনা; SMA/ব্রেকআউট লেভেল/মার্কার/স্ট্যাটস মূল স্ক্রিপ্ট অনুযায়ী। মডেল করা পুরনো বারের ভলিউম বাস্তব নয় — ভলিউম ব্রেকআউট বিশ্বাসযোগ্য হতে বাস্তব দৈনিক ভলিউম দরকার। কমিশন/স্লিপেজ ছাড়া ঐতিহাসিক win%; ভবিষ্যৎ নিশ্চয়তা নয়।`,
  };
}

interface MtfAlignment {
  label: 'Bullish' | 'Bearish' | 'Neutral';
  tone: 'up' | 'down' | 'neutral';
  detail: string;
  limited: boolean;
}

/** Lightweight Ichimoku alignment for a separate timeframe (15m / 1h / 4h). */
function mtfAlignment(candles?: Candle[]): MtfAlignment | null {
  if (!candles || candles.length < 30) return null;
  const i = candles.length - 1;
  const tenkan = donchianMid(candles, 9)[i];
  const kijun = donchianMid(candles, 26)[i];
  const spanB = donchianMid(candles, Math.min(52, candles.length))[i];
  if (tenkan == null || kijun == null || spanB == null) return null;
  const spanA = (tenkan + kijun) / 2;
  const top = Math.max(spanA, spanB);
  const bot = Math.min(spanA, spanB);
  const c = candles[i].close;
  const above = c > top;
  const below = c < bot;
  const chikou = i >= 26 ? c > candles[i - 26].close : null;
  const trendBull = tenkan > kijun;
  let bull = 0;
  let bear = 0;
  if (trendBull) bull++;
  else bear++;
  if (above) bull++;
  else if (below) bear++;
  if (chikou === true) bull++;
  else if (chikou === false) bear++;
  const label = bull > bear ? 'Bullish' : bear > bull ? 'Bearish' : 'Neutral';
  return {
    label,
    tone: label === 'Bullish' ? 'up' : label === 'Bearish' ? 'down' : 'neutral',
    detail: `${trendBull ? 'TK↑' : 'TK↓'} · ${above ? 'Cloud↑' : below ? 'Cloud↓' : 'In cloud'} · Ch${chikou == null ? '?' : chikou ? '↑' : '↓'}`,
    limited: candles.length < 80,
  };
}

function primewave(bars: Candle[], mtf?: MtfBars | null): EngineResult {
  const n = bars.length;
  const closes = bars.map((c) => c.close);
  const atrVals = atr(bars, 14);
  const displacement = 26;
  const strength = 0.4;
  const warmup = Math.max(52 + displacement, 80);
  const minScore = 50;

  /* ── Adaptive volatility engine ─────────────────────────────────────── */
  const volRatio = atrVolRatio(atrVals, 50);
  const tenkanRaw = adaptiveDonchianMid(bars, 9, volRatio, strength);
  const kijunRaw = adaptiveDonchianMid(bars, 26, volRatio, strength);
  const senkouBRaw = adaptiveDonchianMid(bars, 52, volRatio, strength);
  const senkouARaw = tenkanRaw.map((t, i) =>
    t != null && kijunRaw[i] != null ? (t + kijunRaw[i]!) / 2 : null,
  );

  const tenkan = tenkanRaw.map((v, i) => nzNum(v, closes[i]));
  const kijun = kijunRaw.map((v, i) => nzNum(v, closes[i]));
  const senkouA = senkouARaw.map((v, i) => nzNum(v, closes[i]));
  const senkouB = senkouBRaw.map((v, i) => nzNum(v, closes[i]));

  /* ── Kumo at the current bar (displaced, source uses displacement - 1) ── */
  const dOff = displacement - 1;
  const kumoA = senkouA.map((v, i) => (i >= dOff ? nzNum(senkouA[i - dOff], v) : v));
  const kumoB = senkouB.map((v, i) => (i >= dOff ? nzNum(senkouB[i - dOff], v) : v));
  const kumoTop = kumoA.map((a, i) => Math.max(a, kumoB[i]));
  const kumoBot = kumoA.map((a, i) => Math.min(a, kumoB[i]));
  const kumoThickness = kumoTop.map((t, i) => t - kumoBot[i]);
  const kumoThickAvg = sma(kumoThickness, 50).map((v, i) => nzNum(v, kumoThickness[i]));
  const isThin = kumoThickness.map((t, i) => t < kumoThickAvg[i] * 0.3);

  /* ── Price / TK / Chikou / Kijun S-R / Volume ───────────────────────── */
  const priceAbove = closes.map((c, i) => c > kumoTop[i]);
  const priceBelow = closes.map((c, i) => c < kumoBot[i]);
  const priceIn = closes.map((_, i) => !priceAbove[i] && !priceBelow[i]);
  const tkBull = tenkan.map((t, i) => t > kijun[i]);
  const tkBear = tenkan.map((t, i) => t < kijun[i]);
  const tkCrossUp = tenkan.map((t, i) => i > 0 && t > kijun[i] && tenkan[i - 1] <= kijun[i - 1]);
  const tkCrossDown = tenkan.map((t, i) => i > 0 && t < kijun[i] && tenkan[i - 1] >= kijun[i - 1]);
  const chikouBull = closes.map((c, i) => i >= displacement && c > closes[i - displacement]);
  const chikouBear = closes.map((c, i) => i >= displacement && c < closes[i - displacement]);
  const kijunFlat = kijun.map(
    (v, i) =>
      i >= 3 &&
      Math.abs(v - kijun[i - 1]) <= 1e-9 &&
      Math.abs(v - kijun[i - 2]) <= 1e-9 &&
      Math.abs(v - kijun[i - 3]) <= 1e-9,
  );
  const volSma = sma(bars.map((b) => b.volume), 20);
  const volConfirm = bars.map((b, i) => (b.volume > 0 ? b.volume > nzNum(volSma[i], 0) * 1.2 : true));
  const volStrong = bars.map((b, i) => (b.volume > 0 ? b.volume > nzNum(volSma[i], 0) * 1.3 : true));

  /* ── Momentum pulse engine ───────────────────────────────────────────── */
  const tkSpreadNorm = tenkan.map((t, i) => (atrVals[i] ? (t - kijun[i]) / atrVals[i]! : 0));
  const tkAccel = tkSpreadNorm.map((v, i) => (i >= 3 ? v - tkSpreadNorm[i - 3] : 0));
  const cloudSlope = senkouA.map((a, i) =>
    i >= 5 ? a - senkouA[i - 5] - (senkouB[i] - senkouB[i - 5]) : 0,
  );
  const cloudSlopeNorm = cloudSlope.map((v, i) => (atrVals[i] ? v / atrVals[i]! : 0));
  const rawMomentum = tkSpreadNorm.map((v, i) => v * 40 + tkAccel[i] * 100 + cloudSlopeNorm[i] * 30);
  const momentumPulse = rawMomentum.map((v) => clampNum(v, -100, 100));
  const momentumSmooth = ema(momentumPulse, 5).map((v) => nzNum(v, 0));
  const momentumRising = momentumSmooth.map((v, i) => i > 0 && v > momentumSmooth[i - 1] && v > 0);
  const momentumBearAccel = momentumSmooth.map((v, i) => i > 0 && v < momentumSmooth[i - 1] && v < 0);

  /* ── 8-factor confluence score (0–100) ──────────────────────────────── */
  const spanASlope = senkouA.map((v, i) => (i >= 3 ? v - senkouA[i - 3] : 0));
  const spanBSlope = senkouB.map((v, i) => (i >= 3 ? v - senkouB[i - 3] : 0));
  const futureCloudBull = spanASlope.map((v, i) => v > spanBSlope[i]);
  const bullScores: number[] = [];
  const bearScores: number[] = [];
  for (let i = 0; i < n; i++) {
    const cloudBullPts = priceAbove[i] ? 20 : priceIn[i] ? 8 : 0;
    const cloudBearPts = priceBelow[i] ? 20 : priceIn[i] ? 8 : 0;
    const thickPts = isThin[i] ? 2 : 8;
    const volPts = volConfirm[i] ? 10 : 0;
    const momBull = momentumSmooth[i] > 20 ? 12 : momentumSmooth[i] > 0 ? 6 : 0;
    const momBear = momentumSmooth[i] < -20 ? 12 : momentumSmooth[i] < 0 ? 6 : 0;
    const accelBull = momentumRising[i] ? 10 : 0;
    const accelBear = momentumBearAccel[i] ? 10 : 0;
    bullScores.push(
      Math.min(
        100,
        cloudBullPts +
          (tkBull[i] ? 15 : 0) +
          (chikouBull[i] ? 15 : 0) +
          (futureCloudBull[i] ? 10 : 0) +
          thickPts +
          volPts +
          momBull +
          accelBull,
      ),
    );
    bearScores.push(
      Math.min(
        100,
        cloudBearPts +
          (tkBear[i] ? 15 : 0) +
          (chikouBear[i] ? 15 : 0) +
          (!futureCloudBull[i] ? 10 : 0) +
          thickPts +
          volPts +
          momBear +
          accelBear,
      ),
    );
  }

  /* ── TK cross signals with source filters ───────────────────────────── */
  const inWarmup = (i: number) => i >= warmup;
  const buy = tkCrossUp.map(
    (cross, i) =>
      cross &&
      !isThin[i] &&
      volConfirm[i] &&
      chikouBull[i] &&
      bullScores[i] >= minScore &&
      inWarmup(i),
  );
  const sell = tkCrossDown.map(
    (cross, i) =>
      cross &&
      !isThin[i] &&
      volConfirm[i] &&
      chikouBear[i] &&
      bearScores[i] >= minScore &&
      inWarmup(i),
  );

  /* ── Kumo breakout + retest ─────────────────────────────────────────── */
  const kumoBreakUp = closes.map(
    (c, i) =>
      i > 0 &&
      c > kumoTop[i] &&
      closes[i - 1] <= kumoTop[i - 1] &&
      volStrong[i] &&
      inWarmup(i),
  );
  const kumoBreakDown = closes.map(
    (c, i) =>
      i > 0 &&
      c < kumoBot[i] &&
      closes[i - 1] >= kumoBot[i - 1] &&
      volStrong[i] &&
      inWarmup(i),
  );
  const retestBull: boolean[] = Array(n).fill(false);
  const retestBear: boolean[] = Array(n).fill(false);
  let lastBreakUp = -Infinity;
  let lastBreakDown = -Infinity;
  for (let i = 0; i < n; i++) {
    if (kumoBreakUp[i]) lastBreakUp = i;
    if (kumoBreakDown[i]) lastBreakDown = i;
    if (!inWarmup(i)) continue;
    if (
      i - lastBreakUp > 1 &&
      i - lastBreakUp <= 10 &&
      bars[i].low <= kumoTop[i] &&
      closes[i] > kumoTop[i]
    ) {
      retestBull[i] = true;
    }
    if (
      i - lastBreakDown > 1 &&
      i - lastBreakDown <= 10 &&
      bars[i].high >= kumoBot[i] &&
      closes[i] < kumoBot[i]
    ) {
      retestBear[i] = true;
    }
  }

  /* ── Smart TP/SL lifecycle (defaults: Kumo Edge, 0.5 ATR, 1.5/2.5/4R) ─ */
  interface Trade {
    dir: 1 | -1;
    entry: number;
    sl: number;
    tp1: number;
    tp2: number;
    tp3: number;
    entryIndex: number;
    tp1Hit: boolean;
    tp2Hit: boolean;
    tp3Hit: boolean;
    slHit: boolean;
    closed: boolean;
    closeIndex: number | null;
    closeReason: string | null;
  }
  const trades: Trade[] = [];
  let active: Trade | null = null;
  const openTrade = (dir: 1 | -1, i: number): Trade => {
    const entry = closes[i];
    const a = nzNum(atrVals[i], entry * 0.015);
    const buf = a * 0.5;
    let sl = dir === 1 ? kumoBot[i] - buf : kumoTop[i] + buf;
    // Keep the stop on the correct side even during an unusual cloud setup.
    if (dir === 1) sl = Math.min(sl, entry - a * 0.5);
    else sl = Math.max(sl, entry + a * 0.5);
    const risk = Math.max(Math.abs(entry - sl), a * 0.5);
    return {
      dir,
      entry,
      sl,
      tp1: entry + dir * risk * 1.5,
      tp2: entry + dir * risk * 2.5,
      tp3: entry + dir * risk * 4.0,
      entryIndex: i,
      tp1Hit: false,
      tp2Hit: false,
      tp3Hit: false,
      slHit: false,
      closed: false,
      closeIndex: null,
      closeReason: null,
    };
  };
  for (let i = 0; i < n; i++) {
    if (active && !active.closed) {
      const t = active;
      const b = bars[i];
      if (t.dir === 1) {
        if (b.low <= t.sl) {
          t.slHit = true;
          t.closed = true;
          t.closeIndex = i;
          t.closeReason = 'SL';
        } else {
          if (b.high >= t.tp1) t.tp1Hit = true;
          if (b.high >= t.tp2) t.tp2Hit = true;
          if (b.high >= t.tp3) {
            t.tp3Hit = true;
            t.closed = true;
            t.closeIndex = i;
            t.closeReason = 'TP3';
          }
        }
      } else if (b.high >= t.sl) {
        t.slHit = true;
        t.closed = true;
        t.closeIndex = i;
        t.closeReason = 'SL';
      } else {
        if (b.low <= t.tp1) t.tp1Hit = true;
        if (b.low <= t.tp2) t.tp2Hit = true;
        if (b.low <= t.tp3) {
          t.tp3Hit = true;
          t.closed = true;
          t.closeIndex = i;
          t.closeReason = 'TP3';
        }
      }
    }
    const buySignal = buy[i] || kumoBreakUp[i] || retestBull[i];
    const sellSignal = sell[i] || kumoBreakDown[i] || retestBear[i];
    if (buySignal) {
      active = openTrade(1, i);
      trades.push(active);
    } else if (sellSignal) {
      active = openTrade(-1, i);
      trades.push(active);
    }
  }

  /* ── MTF alignment (real 15m / 1h / 4h / 1w data when available) ────── */
  const mtfLoading = mtf === null;
  const mtfResults = {
    '15m': mtf && typeof mtf === 'object' ? mtfAlignment(mtf['15m']) : null,
    '1h': mtf && typeof mtf === 'object' ? mtfAlignment(mtf['1h']) : null,
    '4h': mtf && typeof mtf === 'object' ? mtfAlignment(mtf['4h']) : null,
    '1w': mtf && typeof mtf === 'object' ? mtfAlignment(mtf['1w']) : null,
  };
  const availableMtf = Object.values(mtfResults).filter((x): x is MtfAlignment => x != null);
  const mtfBull = availableMtf.filter((x) => x.label === 'Bullish').length;
  const mtfBear = availableMtf.filter((x) => x.label === 'Bearish').length;
  const mtfOverall = !availableMtf.length
    ? mtfLoading
      ? 'লোড হচ্ছে…'
      : 'ডাটা নেই'
    : `${mtfBull}/${availableMtf.length} Bullish`;
  const mtfTone: 'up' | 'down' | 'neutral' =
    !availableMtf.length
      ? 'neutral'
      : mtfBull === availableMtf.length
        ? 'up'
        : mtfBear === availableMtf.length
          ? 'down'
          : 'neutral';
  const mtfRow = (key: '15m' | '1h' | '4h' | '1w'): { value: string; tone: 'up' | 'down' | 'neutral' } => {
    if (mtfLoading) return { value: 'লোড হচ্ছে…', tone: 'neutral' };
    const r = mtfResults[key];
    return r
      ? { value: `${r.label}${r.limited ? ' · সীমিত' : ''}`, tone: r.tone }
      : { value: 'ডাটা নেই', tone: 'neutral' };
  };

  /* ── Summary rows / checklist ───────────────────────────────────────── */
  const lastIndex = n - 1;
  const lastBull = Math.round(bullScores[lastIndex] ?? 0);
  const lastBear = Math.round(bearScores[lastIndex] ?? 0);
  const dominant = lastBull >= lastBear ? 'bull' : 'bear';
  const dominantScore = Math.max(lastBull, lastBear);
  const grade = dominantScore >= 80 ? 'Strong' : dominantScore >= 50 ? 'Standard' : 'Weak';
  const warmed = n >= warmup;
  const recentBuy = lastIndex >= 0 && buy[lastIndex];
  const recentSell = lastIndex >= 0 && sell[lastIndex];
  const verdict = !warmed
    ? 'WAIT · ওয়ার্মআপ'
    : dominantScore < minScore
      ? 'WAIT'
      : recentBuy
        ? `LONG · ${grade}`
        : recentSell
          ? `SHORT · ${grade}`
          : dominant === 'bull'
            ? `BULLISH · ${grade}`
            : `BEARISH · ${grade}`;
  const verdictTone: 'up' | 'down' | 'neutral' =
    !warmed || dominantScore < minScore ? 'neutral' : dominant === 'bull' ? 'up' : 'down';
  const lastTrade = trades.at(-1) ?? null;
  const momState =
    momentumSmooth[lastIndex] > 20
      ? momentumRising[lastIndex]
        ? 'Rising'
        : 'Positive'
      : momentumSmooth[lastIndex] < -20
        ? momentumBearAccel[lastIndex]
          ? 'Falling'
          : 'Negative'
        : momentumSmooth[lastIndex] > 0
          ? 'Mild bull'
          : 'Mild bear';
  const side = dominant === 'bull';
  const factorPts = side
    ? {
        cloud: priceAbove[lastIndex] ? 20 : priceIn[lastIndex] ? 8 : 0,
        tk: tkBull[lastIndex] ? 15 : 0,
        chikou: chikouBull[lastIndex] ? 15 : 0,
        cloudDir: futureCloudBull[lastIndex] ? 10 : 0,
        thick: isThin[lastIndex] ? 2 : 8,
        vol: volConfirm[lastIndex] ? 10 : 0,
        mom: momentumSmooth[lastIndex] > 20 ? 12 : momentumSmooth[lastIndex] > 0 ? 6 : 0,
        accel: momentumRising[lastIndex] ? 10 : 0,
      }
    : {
        cloud: priceBelow[lastIndex] ? 20 : priceIn[lastIndex] ? 8 : 0,
        tk: tkBear[lastIndex] ? 15 : 0,
        chikou: chikouBear[lastIndex] ? 15 : 0,
        cloudDir: !futureCloudBull[lastIndex] ? 10 : 0,
        thick: isThin[lastIndex] ? 2 : 8,
        vol: volConfirm[lastIndex] ? 10 : 0,
        mom: momentumSmooth[lastIndex] < -20 ? 12 : momentumSmooth[lastIndex] < 0 ? 6 : 0,
        accel: momentumBearAccel[lastIndex] ? 10 : 0,
      };
  const checklist = [
    { label: `Price vs Cloud · ${factorPts.cloud}/20`, ok: factorPts.cloud >= 20 },
    { label: `TK Alignment · ${factorPts.tk}/15`, ok: factorPts.tk >= 15 },
    { label: `Chikou · ${factorPts.chikou}/15`, ok: factorPts.chikou >= 15 },
    { label: `Cloud Direction · ${factorPts.cloudDir}/10`, ok: factorPts.cloudDir >= 10 },
    { label: `Kumo Thickness · ${factorPts.thick}/8`, ok: factorPts.thick >= 8 },
    { label: `Volume · ${factorPts.vol}/10`, ok: factorPts.vol >= 10 },
    { label: `Momentum · ${factorPts.mom}/12`, ok: factorPts.mom > 0 },
    { label: `Momentum Accel · ${factorPts.accel}/10`, ok: factorPts.accel >= 10 },
  ];
  const rows: SummaryRow[] = [
    { label: 'Confluence (Bull)', value: `${lastBull}/100`, tone: lastBull >= 60 ? 'up' : lastBull < 40 ? 'down' : 'neutral' },
    { label: 'Confluence (Bear)', value: `${lastBear}/100`, tone: lastBear >= 60 ? 'down' : lastBear < 40 ? 'up' : 'neutral' },
    { label: 'Grade', value: grade, tone: dominantScore >= 80 ? 'up' : dominantScore >= 50 ? 'neutral' : 'down' },
    { label: 'Price vs Kumo', value: priceAbove[lastIndex] ? 'Above' : priceBelow[lastIndex] ? 'Below' : 'Inside', tone: priceAbove[lastIndex] ? 'up' : priceBelow[lastIndex] ? 'down' : 'neutral' },
    { label: 'Tenkan / Kijun', value: `${f(tenkan[lastIndex])} / ${f(kijun[lastIndex])}`, tone: tkBull[lastIndex] ? 'up' : tkBear[lastIndex] ? 'down' : 'neutral' },
    { label: 'Chikou', value: chikouBull[lastIndex] ? 'Bullish' : chikouBear[lastIndex] ? 'Bearish' : '—', tone: chikouBull[lastIndex] ? 'up' : chikouBear[lastIndex] ? 'down' : 'neutral' },
    { label: 'Kumo', value: `${f(kumoThickness[lastIndex])} · ${isThin[lastIndex] ? 'Thin' : 'OK'}`, tone: isThin[lastIndex] ? 'neutral' : 'up' },
    { label: 'Kijun S/R', value: kijunFlat[lastIndex] ? 'Flat' : '—', tone: 'neutral' },
    { label: 'Volume', value: bars[lastIndex].volume > 0 ? (volStrong[lastIndex] ? 'Strong' : volConfirm[lastIndex] ? 'Confirm' : 'Weak') : 'n/a', tone: volStrong[lastIndex] ? 'up' : volConfirm[lastIndex] ? 'neutral' : 'down' },
    { label: 'Momentum', value: `${f(momentumSmooth[lastIndex], 0)} · ${momState}`, tone: momentumSmooth[lastIndex] > 0 ? 'up' : momentumSmooth[lastIndex] < 0 ? 'down' : 'neutral' },
    { label: 'MTF 15m', ...mtfRow('15m') },
    { label: 'MTF 1h', ...mtfRow('1h') },
    { label: 'MTF 4h', ...mtfRow('4h') },
    { label: 'MTF 1w', ...mtfRow('1w') },
    { label: 'MTF alignment', value: mtfOverall, tone: mtfTone },
    { label: 'Warmup', value: warmed ? `${n}/${warmup} ✓` : `${n}/${warmup}`, tone: warmed ? 'up' : 'neutral' },
  ];
  if (lastTrade) {
    const status = lastTrade.closed ? `Closed · ${lastTrade.closeReason}` : 'Open';
    rows.push(
      { label: 'Trade', value: `${lastTrade.dir === 1 ? 'LONG' : 'SHORT'} @ ${f(lastTrade.entry)} · ${status}`, tone: lastTrade.dir === 1 ? 'up' : 'down' },
      { label: 'SL / TP', value: `SL ${f(lastTrade.sl)} · TP1 ${f(lastTrade.tp1)} · TP2 ${f(lastTrade.tp2)} · TP3 ${f(lastTrade.tp3)}` },
      { label: 'R:R', value: '1.5 / 2.5 / 4.0' },
    );
  } else {
    rows.push({ label: 'Trade', value: 'Flat · কোনো সিগন্যাল নেই' });
  }

  /* ── Chart series + markers ─────────────────────────────────────────── */
  const priceSeries: Series[] = [
    { name: 'Tenkan', values: tenkan, color: '#2962FF', pane: 'price' },
    { name: 'Kijun', values: kijun, color: '#E91E63', pane: 'price' },
    { name: 'Senkou A', values: shiftRight(senkouA, displacement), color: 'rgba(0,230,118,.45)', pane: 'price', width: 1 },
    { name: 'Senkou B', values: shiftRight(senkouB, displacement), color: 'rgba(255,82,82,.45)', pane: 'price', width: 1 },
    { name: 'Chikou', values: shiftLeft(closes, displacement), color: '#FF9800', pane: 'price', width: 1 },
  ];
  if (lastTrade) {
    const level = (pick: (t: Trade) => number): (number | null)[] => {
      const arr: (number | null)[] = Array(n).fill(null);
      const end = lastTrade.closed ? Math.min(n - 1, lastTrade.closeIndex ?? n - 1) : n - 1;
      for (let i = lastTrade.entryIndex; i <= end; i++) arr[i] = pick(lastTrade);
      return arr;
    };
    priceSeries.push(
      { name: 'SL', values: level((t) => t.sl), color: '#ea3943', pane: 'price', width: 1 },
      { name: 'TP1', values: level((t) => t.tp1), color: '#16c784', pane: 'price', width: 1 },
      { name: 'TP2', values: level((t) => t.tp2), color: '#22d3ee', pane: 'price', width: 1 },
      { name: 'TP3', values: level((t) => t.tp3), color: '#c084fc', pane: 'price', width: 1 },
    );
  }
  const oscSeries: Series[] = [
    { name: 'Momentum Pulse', values: momentumSmooth, color: '#22d3ee', pane: 'osc' },
    { name: '+20', values: closes.map(() => 20), color: 'rgba(148,163,184,.35)', pane: 'osc', width: 1 },
    { name: '-20', values: closes.map(() => -20), color: 'rgba(148,163,184,.35)', pane: 'osc', width: 1 },
  ];
  const markers: Marker[] = [];
  for (let i = 0; i < n; i++) {
    if (buy[i]) {
      markers.push({ time: bars[i].time, position: 'belowBar', color: '#16c784', shape: 'arrowUp', text: `Long ${Math.round(bullScores[i])}` });
    }
    if (sell[i]) {
      markers.push({ time: bars[i].time, position: 'aboveBar', color: '#ea3943', shape: 'arrowDown', text: `Short ${Math.round(bearScores[i])}` });
    }
    if (kumoBreakUp[i]) {
      markers.push({ time: bars[i].time, position: 'belowBar', color: '#00BCD4', shape: 'circle', text: 'Break ↑' });
    }
    if (kumoBreakDown[i]) {
      markers.push({ time: bars[i].time, position: 'aboveBar', color: '#00BCD4', shape: 'circle', text: 'Break ↓' });
    }
    if (retestBull[i]) {
      markers.push({ time: bars[i].time, position: 'belowBar', color: '#00BCD4', shape: 'square', text: 'Retest ↑' });
    }
    if (retestBear[i]) {
      markers.push({ time: bars[i].time, position: 'aboveBar', color: '#00BCD4', shape: 'square', text: 'Retest ↓' });
    }
  }

  return {
    series: [...priceSeries, ...oscSeries],
    markers: markers.slice(-60),
    verdict,
    verdictTone,
    badge: `${dominantScore}/100`,
    rows,
    checklist,
    note: 'PrimeWave AI [AuraNex] v3.0.1-এর সমতুল্য মডেল: Adaptive Donchian Ichimoku, ৮-ফ্যাক্টর confluence (Price/TK/Chikou/Cloud direction/Kumo/Volume/Momentum/Accel), TK cross + Kumo breakout/retest, Kumo Edge/Kijun/ATR SL ও 1.5R/2.5R/4R TP। Pine সোর্স কপি নয়; MTF 15m/1h/4h/1w আলাদা ডাটা থেকে (4h সীমিত), এবং লাইভ বার-ক্লোজ কনফার্মেশন proxy হিসেবে ধরা হয়েছে।',
  };
}

/* ------------------------------------------------------ 6. Kalman Sentinel */
function kalman(bars: Candle[]): EngineResult {
  const src = bars.map((c) => c.close);
  const n = src.length;
  const c = src.at(-1) ?? 0;

  /* 1 — robust one-bar sigma: spikes are clipped before they enter the estimate. */
  const sigma: number[] = [];
  let sigPrev = Math.abs(c) * 0.01;
  for (let i = 0; i < n; i++) {
    const d = i === 0 ? sigPrev : Math.abs(src[i] - src[i - 1]);
    sigPrev = Math.min(d, 4 * sigPrev);
    sigma.push(sigPrev);
  }
  const sigFastArr = ema(sigma, 20);
  const sigBaseArr = ema(sigma, 100);
  const sig = last(sigFastArr) ?? Math.abs(c) * 0.01;
  const sigBase = last(sigBaseArr) ?? sig;
  const volReg = sigBase > 0 ? sig / sigBase : 1;

  /* 2 — two-state Kalman filter: [level, slope] with covariance for the forecast. */
  let level = src[0] ?? 0, slope = 0, p00 = 1, p01 = 0, p11 = 1;
  const baseline: number[] = [];
  for (let i = 0; i < n; i++) {
    level += slope;
    p00 += 2 * p01 + p11 + 0.02;
    p01 += p11;
    const r = Math.max(1e-6, (sigma[i] ?? Math.abs(c) * 0.01) ** 2);
    const k0 = p00 / (p00 + r), k1 = p01 / (p00 + r);
    const resid = src[i] - level;
    level += k0 * resid;
    slope += k1 * resid;
    p00 = (1 - k0) * p00;
    p01 = (1 - k0) * p01;
    p11 = Math.max(1e-9, p11 - k1 * p01);
    baseline.push(level);
  }

  /* 3 — SuperTrend rebuilt around the Kalman baseline. */
  const st = supertrend(bars, 20, 3);
  const dir = last(st.direction) ?? 1;
  const atrV = last(atr(bars, 13)) ?? Math.abs(c) * 0.015;
  const band = dir > 0 ? last(st.lowerBand) ?? c - 3 * sig : last(st.upperBand) ?? c + 3 * sig;
  const margin = Math.abs(c - band) / Math.max(1e-6, sig);

  /* 4 — regime, efficiency and the 0-100 composite score. */
  const k = 10;
  let vrNum = 0, vrDen = 0;
  for (let i = k; i < n; i++) {
    vrNum += ((src[i] - src[i - k]) ** 2) / k;
    vrDen += (src[i] - src[i - 1]) ** 2;
  }
  const vr = vrDen > 0 ? (vrNum / Math.max(1, n - k)) / (vrDen / Math.max(1, n - 1)) : 1;
  const regime = vr > 1.2 ? 'TREND' : vr < 0.8 ? 'CHOP' : 'MIXED';
  const win = 20;
  let path = 0;
  for (let i = n - win; i < n; i++) path += Math.abs(src[i] - src[i - 1]);
  const er = path > 0 ? Math.abs(c - src[n - win]) / path : 0;
  const eff = Math.min(40, 40 * Math.min(1, er / 0.6));
  const volScore = volReg < 0.8 ? 30 : volReg > 1.3 ? 5 : 20;
  const thrust = Math.min(30, 30 * Math.min(1, Math.max(0, margin) / 1.5));
  const score = Math.round(eff + volScore + thrust);
  const z = Math.abs(slope) * Math.sqrt(20) / Math.max(1e-6, sig);

  /* 5 — forecast with ±sigma whisker, Break tick and Exhaustion edge. */
  const H = 20, edgeH = 5;
  const sd = (h: number) => 1.3 * Math.sqrt(Math.max(0, p00 + 2 * h * p01 + h * h * p11 + h * sig * sig));
  const forecast = Array.from({ length: H }, (_, i) => level + slope * (i + 1));
  const fUpper = forecast.map((v, i) => v + sd(i + 1));
  const fLower = forecast.map((v, i) => v - sd(i + 1));
  const breakLevel = dir > 0 ? forecast[edgeH - 1] - 0.75 * sig : forecast[edgeH - 1] + 0.75 * sig;
  const exhaust = dir > 0 ? forecast[H - 1] + 1.5 * sig : forecast[H - 1] - 1.5 * sig;
  const ext = (vals: number[]): (number | null)[] => [...bars.map(() => null), ...vals];

  /* 6 — integrated trade engine: SL = 1.5 × ATR, TP = 1R / 2R / 3R, BE after TP1. */
  const risk = 1.5 * atrV;
  const sl = dir > 0 ? c - risk : c + risk;
  const tps = [1, 2, 3].map((r) => (dir > 0 ? c + r * risk : c - r * risk));

  return {
    series: [
      { name: 'Kalman baseline', values: baseline, color: '#f5b942', pane: 'price', width: 2 },
      { name: 'Upper σ band', values: baseline.map((v) => v + 3 * sig), color: 'rgba(234,57,67,.4)', pane: 'price', width: 1 },
      { name: 'Lower σ band', values: baseline.map((v) => v - 3 * sig), color: 'rgba(22,199,132,.4)', pane: 'price', width: 1 },
      { name: 'Supertrend', values: st.line, color: '#22d3ee', pane: 'price' },
      { name: 'Forecast', values: ext(forecast), color: '#c084fc', pane: 'price' },
      { name: 'Forecast +σ', values: ext(fUpper), color: 'rgba(192,132,252,.45)', pane: 'price', width: 1 },
      { name: 'Forecast −σ', values: ext(fLower), color: 'rgba(192,132,252,.45)', pane: 'price', width: 1 },
      { name: 'Break edge', values: ext([breakLevel]), color: '#fb923c', pane: 'price', width: 1 },
      { name: 'Exhaustion', values: ext([exhaust]), color: '#facc15', pane: 'price', width: 1 },
      { name: 'Entry', values: bars.map(() => c), color: '#94a3b8', pane: 'price', width: 1 },
      { name: 'SL', values: bars.map(() => sl), color: '#ea3943', pane: 'price', width: 1 },
      ...tps.map((v, i) => ({ name: `TP${i + 1}`, values: bars.map(() => v), color: '#16c784', pane: 'price' as const, width: 1 as const })),
    ],
    markers: [],
    verdict: `${dir > 0 ? 'BULL' : 'BEAR'} · ${regime}`,
    verdictTone: dir > 0 ? 'up' : 'down',
    badge: `${score}/100`,
    rows: [
      { label: 'Kalman level', value: f(level) },
      { label: 'Slope / bar', value: f(slope, 3), tone: tone(slope) },
      { label: 'Trend z-score', value: f(z, 2), tone: Math.abs(z) > 1.4 ? 'up' : 'neutral' },
      { label: 'Score', value: `${score}/100`, tone: score > 60 ? 'up' : score < 40 ? 'down' : 'neutral' },
      { label: 'Score breakdown', value: `E ${f(eff, 0)} · V ${f(volScore, 0)} · T ${f(thrust, 0)}` },
      { label: 'Regime (VR)', value: `${regime} · ${f(vr, 2)}`, tone: regime === 'TREND' ? 'up' : regime === 'CHOP' ? 'down' : 'neutral' },
      { label: 'Forecast +20', value: `${f(forecast[H - 1])} ± ${f(sd(H))}` },
      { label: 'Break edge', value: f(breakLevel) },
      { label: 'Exhaustion edge', value: f(exhaust) },
      { label: 'Entry', value: f(c) },
      { label: 'SL (1.5×ATR)', value: f(sl) },
      { label: 'TP1 / 2 / 3 (1R/2R/3R)', value: tps.map((v) => f(v)).join(' · ') },
      { label: 'Break-even', value: 'TP1 হিটের পর SL → Entry' },
    ],
    note: 'স্ক্রিপ্ট v5.3.2-এর সমতুল্য মডেল: robust σ → Kalman level+slope → spike-proof Supertrend → variance-ratio regime → 0–100 score → forecast whisker → 1R/2R/3R ট্রেড লেভেল। Session filter, live stats ও Webhook alerts এখানে নেই।',
  };
}

/* ------------------------------------------------------- 7. Early Swing */
function earlyswing(bars: Candle[]): EngineResult {
  const left = 10, right = 1;
  const atrV = last(atr(bars, 14)) ?? bars.at(-1)!.close * 0.015;
  const points: { i: number; type: 'H' | 'L'; price: number }[] = [];
  for (let i = left; i < bars.length - right; i++) {
    const high = bars[i].high, low = bars[i].low;
    let isH = true, isL = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (bars[j].high >= high) isH = false;
      if (bars[j].low <= low) isL = false;
    }
    if (isH) points.push({ i, type: 'H', price: high });
    if (isL) points.push({ i, type: 'L', price: low });
  }
  const confirmed = points.filter((pt) => {
    const seg = bars.slice(pt.i + 1, pt.i + 6);
    if (!seg.length) return false;
    const move = pt.type === 'H' ? pt.price - Math.min(...seg.map((c) => c.low)) : Math.max(...seg.map((c) => c.high)) - pt.price;
    return move >= atrV * 0.5;
  });
  const lastP = confirmed.at(-1);
  const c = bars.at(-1)!.close;
  const bull = lastP?.type === 'L';
  const stop = lastP?.price ?? c;
  const targets = [1, 2, 3].map((r) => c + (bull ? 1 : -1) * r * Math.max(0.1, Math.abs(c - stop)));
  const markers: Marker[] = confirmed.slice(-16).map((pt) => ({
    time: bars[pt.i].time,
    position: pt.type === 'H' ? 'aboveBar' : 'belowBar',
    color: pt.type === 'H' ? '#ea3943' : '#16c784',
    shape: pt.type === 'H' ? 'arrowDown' : 'arrowUp',
    text: pt.type === 'H' ? 'SH' : 'SL',
  }));
  return {
    series: [
      { name: 'EMA 20', values: ema(bars.map((x) => x.close), 20), color: '#38bdf8', pane: 'price' },
      { name: 'Stop', values: bars.map(() => stop), color: '#ea3943', pane: 'price', width: 1 },
      ...targets.map((v, i) => ({ name: `TP${i + 1}`, values: bars.map(() => v), color: '#16c784', pane: 'price' as const, width: 1 as const })),
    ],
    markers,
    verdict: lastP ? (bull ? 'SWING LOW CONFIRMED' : 'SWING HIGH CONFIRMED') : 'NO CONFIRMED SWING',
    verdictTone: bull ? 'up' : lastP ? 'down' : 'neutral',
    badge: `${confirmed.length} swings`,
    rows: [
      { label: 'Last confirmed', value: lastP ? `${lastP.type === 'L' ? 'SL' : 'SH'} @ ${f(lastP.price)}` : '—', tone: bull ? 'up' : 'down' },
      { label: 'Swing bar', value: lastP ? bars[lastP.i].time.toString().slice(0, 10) : '—' },
      { label: 'Entry (last close)', value: f(c) },
      { label: 'Stop', value: f(stop) },
      { label: 'TP1 / TP2 / TP3', value: targets.map((v) => f(v)).join(' · ') },
    ],
    note: 'Fractal pivot (Left 10 / Right 1), 0.5×ATR pullback confirmation, HH/HL structure ও 1R/2R/3R target-এর সমতুল্য মডেল। ADX/volume filter সীমিত ডাটায় বাদ দেওয়া হয়েছে।',
  };
}

/* --------------------------------------------------------- 8. ZigZag Days */
function zigzag(bars: Candle[]): EngineResult {
  const dev = Math.max(0.01, (bars.at(-1)!.close) * 0.03);
  const pivots: { i: number; type: 'H' | 'L'; price: number }[] = [];
  let lastType: 'H' | 'L' | null = null;
  for (let i = 2; i < bars.length - 1; i++) {
    const h = bars[i].high, l = bars[i].low;
    if (h >= Math.max(bars[i - 1].high, bars[i + 1].high) && (!lastType || lastType === 'L')) {
      if (!pivots.length || h - pivots.at(-1)!.price >= dev) { pivots.push({ i, type: 'H', price: h }); lastType = 'H'; }
    }
    if (l <= Math.min(bars[i - 1].low, bars[i + 1].low) && (!lastType || lastType === 'H')) {
      if (!pivots.length || pivots.at(-1)!.price - l >= dev) { pivots.push({ i, type: 'L', price: l }); lastType = 'L'; }
    }
  }
  const pts = pivots.slice(-24);
  const leg = pts.at(-1) && pts.length > 1 ? { from: pts[pts.length - 2], to: pts.at(-1)! } : null;
  const days = leg ? Math.abs(leg.to.i - leg.from.i) : 0;
  const up = leg?.to.type === 'H';
  const avg = pts.length > 2 ? pts.slice(1).reduce((a, x, i) => a + Math.abs(x.i - pts[i].i), 0) / (pts.length - 1) : days;
  const values: (number | null)[] = bars.map(() => null);
  pts.forEach((pt) => { values[pt.i] = pt.price; });
  const markers: Marker[] = pts.map((pt) => ({
    time: bars[pt.i].time,
    position: pt.type === 'H' ? 'aboveBar' : 'belowBar',
    color: pt.type === 'H' ? '#ea3943' : '#16c784',
    shape: 'circle',
    text: `${String(bars[pt.i].time).slice(0, 10)} (${pt.type})`,
  }));
  return {
    series: [
      { name: 'ZigZag', values, color: '#f5b942', pane: 'price', width: 2 },
      { name: 'EMA 50', values: ema(bars.map((x) => x.close), 50), color: '#38bdf8', pane: 'price' },
    ],
    markers,
    verdict: leg ? (up ? 'UP LEG · IN PROGRESS' : 'DOWN LEG · IN PROGRESS') : 'WAITING FOR PIVOT',
    verdictTone: up ? 'up' : leg ? 'down' : 'neutral',
    badge: `${days} দিন`,
    rows: [
      { label: 'Active leg', value: leg ? `${up ? 'Up' : 'Down'} · ${f(leg.from.price)} → ${f(leg.to.price)}` : '—', tone: up ? 'up' : 'down' },
      { label: 'Day count', value: `${days} দিন` },
      { label: 'Projection', value: `${f(avg, 0)} দিন (গাইড)` },
      { label: 'Pivots', value: String(pts.length) },
      { label: 'Deviation', value: f(dev) },
    ],
    note: 'ZigZag + day count + month shading-এর সমতুল্য মডেল: প্রতি পিভটে তারিখ ও দিন গণনা মার্কারে দেখা যায়। Projection historical leg length থেকে—ভবিষ্যদ্বাণী নয়।',
  };
}

/* ------------------------------------------------------- 9. AlphaX Swing Architect */
function alphax(bars: Candle[]): EngineResult {
  const c = bars.at(-1)!.close;
  const left = 5, right = 3;
  const pivots: { i: number; type: 'H' | 'L'; price: number; vol: number }[] = [];
  for (let i = left; i < bars.length - right; i++) {
    let isH = true, isL = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (bars[j].high >= bars[i].high) isH = false;
      if (bars[j].low <= bars[i].low) isL = false;
    }
    const vol = bars.slice(Math.max(0, i - 2), i + 1).reduce((a, x) => a + x.volume, 0);
    if (isH) pivots.push({ i, type: 'H', price: bars[i].high, vol });
    if (isL) pivots.push({ i, type: 'L', price: bars[i].low, vol });
  }
  const swings: { size: number; dur: number; up: boolean }[] = [];
  for (let i = 1; i < pivots.length; i++) {
    const a = pivots[i - 1], b = pivots[i];
    swings.push({
      size: (Math.abs(b.price - a.price) / Math.max(1e-9, a.price)) * 100,
      dur: b.i - a.i,
      up: b.type === 'H',
    });
  }
  const recent = swings.slice(-6);
  const totalW = recent.reduce((a, _, i) => a + i + 1, 0) || 1;
  const projSize = Math.max(0.05, recent.reduce((a, s, i) => a + s.size * (i + 1), 0) / totalW);
  const projDur = Math.max(1, recent.reduce((a, s, i) => a + s.dur * (i + 1), 0) / totalW);
  const sizes = recent.map((s) => s.size);
  const spread = sizes.length ? Math.max(...sizes) - Math.min(...sizes) : 0;
  const consistency = sizes.length ? Math.max(0, 100 - (spread / Math.max(0.05, Math.max(...sizes))) * 100) : 50;
  const lastP = pivots.at(-1);
  const bull = lastP?.type === 'L';
  const progress = lastP ? (Math.abs(c - lastP.price) / Math.max(1e-9, lastP.price) * 100 / projSize) * 100 : 0;
  const exhausted = progress >= 85;
  const targets = [0.618, 1, 1.272, 1.618].map((r) =>
    lastP ? lastP.price * (1 + (bull ? 1 : -1) * (r * projSize) / 100) : c,
  );
  const swingMove = lastP ? Math.abs(c - lastP.price) : Math.abs(c - (bars.at(-10)?.close ?? c));
  const stop = lastP ? (bull ? lastP.price - swingMove * 0.2 : lastP.price + swingMove * 0.2) : c;
  const confidence = Math.round(Math.max(10, Math.min(99,
    20 + (recent.length >= 3 ? 15 : 5) + consistency * 0.2 + (exhausted ? 20 : 0) + Math.min(20, progress / 5),
  )));
  const tier = confidence >= 75 ? 'S' : confidence >= 55 ? 'A' : confidence >= 35 ? 'B' : '—';
  const markers: Marker[] = pivots.slice(-14).map((pt) => ({
    time: bars[pt.i].time,
    position: pt.type === 'H' ? 'aboveBar' : 'belowBar',
    color: pt.type === 'H' ? '#ea3943' : '#16c784',
    shape: pt.type === 'H' ? 'arrowDown' : 'arrowUp',
    text: pt.type === 'H' ? 'SH' : 'SL',
  }));
  return {
    series: [
      { name: 'EMA 20', values: ema(bars.map((x) => x.close), 20), color: '#38bdf8', pane: 'price' },
      { name: 'Last swing', values: bars.map(() => lastP?.price ?? c), color: '#94a3b8', pane: 'price', width: 1 },
      ...targets.map((v, i) => ({ name: `Fib ${i}`, values: bars.map(() => v), color: ['#2dd4bf', '#16c784', '#fb923c', '#ea3943'][i], pane: 'price' as const, width: 1 as const })),
      { name: 'Stop', values: bars.map(() => stop), color: '#ea3943', pane: 'price', width: 1 },
    ],
    markers,
    verdict: exhausted ? `EXHAUSTION · ${bull ? 'UP' : 'DOWN'}` : bull ? 'SWING UP' : 'SWING DOWN',
    verdictTone: bull ? 'up' : 'down',
    badge: `${tier === '—' ? '—' : `${tier}-Tier`} · ${confidence}%`,
    rows: [
      { label: 'Active swing', value: lastP ? `${bull ? 'UP' : 'DOWN'} from ${f(lastP.price)}` : '—', tone: bull ? 'up' : 'down' },
      { label: ' swing size', value: `${f(projSize)}% (Weighted)` },
      { label: ' swing duration', value: `${f(projDur, 0)} bars` },
      { label: 'Current progress', value: `${f(progress, 0)}%`, tone: exhausted ? 'down' : 'up' },
      { label: 'Exhaustion (85%)', value: exhausted ? '⚠ ACTIVE' : 'Not yet', tone: exhausted ? 'down' : 'neutral' },
      { label: 'Consistency', value: `${f(consistency, 0)}%`, tone: consistency > 50 ? 'up' : 'down' },
      { label: 'Fib 0.618', value: f(targets[0]) },
      { label: 'Fib 1.000', value: f(targets[1]) },
      { label: 'Fib 1.272', value: f(targets[2]) },
      { label: 'Fib 1.618', value: f(targets[3]) },
      { label: 'Entry / Stop', value: `${f(c)} / ${f(stop)}` },
    ],
    note: 'Swing Architect-এর swing size/duration/velocity, Weighted projection, Fib 0.618/1.000/1.272/1.618 target, 85% exhaustion warning ও 6-ফ্যাক্টর confidence scoring-এর সমতুল্য মডেল। Volume delta আসল order flow নয়—candle direction থেকে আনুমানিক।',
  };
}

/* -------------------------------------------------- 10. Advanced Trend Momentum */
function trendmom(bars: Candle[]): EngineResult {
  const closes = bars.map((x) => x.close);
  const n = closes.length;
  const c = closes.at(-1) ?? 0;
  const fast = ema(closes, 12), slow = ema(closes, 26);
  const fastVal = last(fast) ?? c, s = last(slow) ?? c;
  const dir = fastVal > s ? 1 : -1;
  const prevF = fast[n - 2] ?? fastVal, prevS = slow[n - 2] ?? s;
  const changed = (prevF > prevS ? 1 : -1) !== dir;
  const atr14 = last(atr(bars, 14)) ?? Math.abs(c) * 0.015;
  const atr10 = last(atr(bars, 10)) ?? atr14;
  const strength = (Math.abs(fastVal - s) / Math.max(1e-9, atr14)) * 100;
  const r = last(rsi(closes, 14)) ?? 50;
  const mom = ((c - (closes.at(-6) ?? c)) / Math.max(1e-9, atr10)) * 100;
  const piv = 10;
  const support = Math.min(...closes.slice(-piv));
  const resistance = Math.max(...closes.slice(-piv));
  const bull = dir > 0 && strength > 1 && r > 50 && mom > 0;
  const bear = dir < 0 && strength > 1 && r < 50 && mom < 0;
  const risk = 1.5 * atr14;
  const sl = bull ? c - risk : c + risk;
  const tps = [1, 2, 3].map((x) => (bull ? c + x * risk : c - x * risk));
  return {
    series: [
      { name: 'Fast EMA 12', values: fast, color: '#38bdf8', pane: 'price' },
      { name: 'Slow EMA 26', values: slow, color: '#c084fc', pane: 'price' },
      { name: 'Support', values: bars.map(() => support), color: '#16c784', pane: 'price', width: 1 },
      { name: 'Resistance', values: bars.map(() => resistance), color: '#ea3943', pane: 'price', width: 1 },
      { name: 'RSI', values: closes.map((_, i) => rsi(closes, 14)[i]), color: '#22d3ee', pane: 'osc' },
      { name: 'OB 70', values: closes.map(() => 70), color: '#ea3943', pane: 'osc', width: 1 },
      { name: 'OS 30', values: closes.map(() => 30), color: '#16c784', pane: 'osc', width: 1 },
    ],
    markers: changed && (bull || bear) ? [{ time: bars.at(-1)!.time, position: bull ? 'belowBar' : 'aboveBar', color: bull ? '#16c784' : '#ea3943', shape: bull ? 'arrowUp' : 'arrowDown', text: bull ? 'BUY' : 'SELL' }] : [],
    verdict: bull ? 'BUY' : bear ? 'SELL' : dir > 0 ? 'BULLISH' : 'BEARISH',
    verdictTone: bull || dir > 0 ? 'up' : 'down',
    badge: changed ? 'TREND CHANGE' : undefined,
    rows: [
      { label: 'Trend direction', value: dir > 0 ? 'BULLISH' : 'BEARISH', tone: dir > 0 ? 'up' : 'down' },
      { label: 'Trend change', value: changed ? 'YES' : 'NO', tone: changed ? 'up' : 'neutral' },
      { label: 'Trend strength', value: `${f(strength)}%`, tone: strength > 1 ? 'up' : 'down' },
      { label: 'RSI(14)', value: f(r, 1), tone: r > 70 ? 'down' : r < 30 ? 'up' : 'neutral' },
      { label: 'Momentum (5)/ATR10', value: `${f(mom)}%`, tone: tone(mom) },
      { label: 'Support / Resistance', value: `${f(support)} / ${f(resistance)}` },
      { label: 'Entry', value: f(c) },
      { label: 'SL (1.5×ATR)', value: f(sl) },
      { label: 'TP1 / 2 / 3', value: tps.map((v) => f(v)).join(' · ') },
    ],
    note: 'Dual EMA (12/26), ATR-normalised strength, RSI momentum, pivot S/R ও trend-change + momentum confirmation সিগন্যালের সমতুল্য মডেল। স্ক্রিপ্টে স্পষ্ট TP না থাকলেও ঝুঁকি ব্যবস্থাপনার জন্য 1R/2R/3R লেভেল দেওয়া হয়েছে।',
  };
}

/* ------------------------------------------------ 11. Adaptive RSI Supertrend [MarkitTick] (lKGFmFUB) */
/** Pine `ta.rma`: Wilder smoothing, seeded by the SMA of the first `len` non-na values. */
function pineRma(values: (number | null)[], len: number): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  let sum = 0, count = 0, prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    const v = clean(values[i]);
    if (v == null) continue;
    if (prev == null) {
      sum += v;
      count++;
      if (count === L) { prev = sum / L; out[i] = prev; }
    } else {
      prev = (prev * (L - 1) + v) / L;
      out[i] = prev;
    }
  }
  return out;
}

/** Pine `ta.highest` / `ta.lowest` with optional `shift` bars (e.g. src[1]). */
function pineExtreme(values: (number | null)[], len: number, mode: 'max' | 'min', shift = 0): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  for (let i = shift; i < values.length; i++) {
    const from = i - L + 1;
    if (from < 0) continue;
    let ext = mode === 'max' ? -Infinity : Infinity;
    let ok = true;
    for (let j = from; j <= i; j++) {
      const v = clean(values[j]);
      if (v == null) { ok = false; break; }
      ext = mode === 'max' ? Math.max(ext, v) : Math.min(ext, v);
    }
    if (ok) out[i] = ext;
  }
  return out;
}

/** Pine `ta.sma` that skips leading na. */
function pineSmaSkip(values: (number | null)[], len: number): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  const buf: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const v = clean(values[i]);
    if (v == null) continue;
    buf.push(v);
    if (buf.length > L) buf.shift();
    if (buf.length === L) out[i] = buf.reduce((a, b) => a + b, 0) / L;
  }
  return out;
}

/** Faithful port of the script's default configuration:
 *  ARSI(14) + RMA signal(14) + ARSI-bound Supertrend(ATR 14 × 2.0) + Merged Line,
 *  angle(14), squeeze(5°), regime EMA(50) and dynamic S/R(50).
 */
function adaptiveRsi(bars: Candle[]): EngineResult {
  const n = bars.length;
  if (n < 20) return empty('ARSI ক্যালকুলেশনের জন্য কমপক্ষে ২০টি বার প্রয়োজন।');
  const closes = bars.map((x) => x.close);
  const highs = bars.map((x) => x.high);
  const lows = bars.map((x) => x.low);
  const volumes = bars.map((x) => x.volume);
  const c = closes[n - 1];

  // f_arsi(len): range-adjusted directional index, rma(diff)/rma(|diff|) * 50 + 50.
  const len = 14, signalLen = 14, atrPeriod = 14, factor = 2.0;
  const u = pineExtreme(closes, len, 'max');
  const l = pineExtreme(closes, len, 'min');
  const uPrev = [null, ...u.slice(0, -1)];
  const lPrev = [null, ...l.slice(0, -1)];
  const diff: (number | null)[] = closes.map((cl, i) => {
    if (i < 1 || u[i] == null || l[i] == null || uPrev[i] == null || lPrev[i] == null) return null;
    const r = u[i]! - l[i]!;
    return u[i]! > uPrev[i]! ? r : l[i]! < lPrev[i]! ? -r : cl - closes[i - 1];
  });
  const num = pineRma(diff, len);
  const den = pineRma(diff.map((v) => (v == null ? null : Math.abs(v))), len);
  const arsi: (number | null)[] = num.map((nv, i) => {
    const dv = den[i];
    if (dv == null || nv == null) return null;
    return dv === 0 ? 50 : nv / dv * 50 + 50;
  });

  // f_signalFilter: default "RMA" mode.
  const signal = pineRma(arsi, signalLen);
  const rsiAngle: (number | null)[] = arsi.map((v, i) => {
    const back = arsi[i - len];
    return v == null || back == null ? null : Math.atan((v - back) / len) * 180 / Math.PI;
  });
  const signalAngle = pineSmaSkip(rsiAngle, len);

  // Supertrend drawn on the ARSI oscillator (ARSIs own ATR, not price ATR).
  const arsiAtr = pineRma(
    arsi.map((v, i) => (v == null || arsi[i - 1] == null ? null : Math.abs(v - arsi[i - 1]!))),
    atrPeriod,
  );
  const stUpper = arsi.map((v, i) => (v == null || arsiAtr[i] == null ? null : v + factor * arsiAtr[i]!));
  const stLower = arsi.map((v, i) => (v == null || arsiAtr[i] == null ? null : v - factor * arsiAtr[i]!));
  const stLine: (number | null)[] = [];
  const trendUp: (boolean | null)[] = [];
  let prevST: number | null = null;
  let prevUp = true;
  for (let i = 0; i < n; i++) {
    const a = arsi[i], up = stUpper[i], dn = stLower[i];
    if (a == null || up == null || dn == null) { stLine.push(null); trendUp.push(null); continue; }
    let upTrend: boolean;
    let level: number;
    if (prevST == null) { upTrend = true; level = up; }
    else {
      upTrend = a > prevST ? true : a < prevST ? false : prevUp;
      level = upTrend ? Math.max(dn, prevST) : Math.min(up, prevST);
    }
    prevST = level;
    prevUp = upTrend;
    stLine.push(level);
    trendUp.push(upTrend);
  }
  const merged: (number | null)[] = arsi.map((_, i) =>
    signal[i] == null ? null : stLine[i] == null ? signal[i] : (signal[i]! + stLine[i]!) / 2,
  );

  // Script colours mapped to the price candles (candleColors).
  const colUpStrong = '#00E5FF', colUpWeak = '#006064', colDnStrong = '#FF1744', colDnWeak = '#880E4F', colNeutral = '#505A6E';
  const arsiColor: (string | null)[] = arsi.map((a, i) => {
    const ang = rsiAngle[i], sang = signalAngle[i], mg = merged[i];
    if (a == null || ang == null || sang == null || mg == null) return null;
    let base = colNeutral;
    if (ang > sang) base = ang < 0 ? colUpWeak : colUpStrong;
    else if (ang < sang) base = ang > 0 ? colDnWeak : colDnStrong;
    const green = base === colUpStrong || base === colUpWeak;
    const red = base === colDnStrong || base === colDnWeak;
    if (green && a < mg) return colNeutral;
    if (red && a > mg) return colNeutral;
    return base;
  });
  const arsiGradient: (string | null)[] = arsi.map((v) =>
    v == null ? null : v <= 20 ? colDnStrong : v >= 80 ? colUpStrong : (v > 50 ? '#00B8D4' : '#FF5252'),
  );
  const histColors: (string | null)[] = arsi.map((a, i) =>
    a == null || merged[i] == null ? null : a >= merged[i]! ? 'rgba(0,229,255,0.45)' : 'rgba(255,23,68,0.45)',
  );

  // Crossover signals — Pine evaluates ta.crossover(arsi[1], final_merged[1]).
  const volMa = pineSmaSkip(volumes, 20);
  const volConfirmed = volumes[n - 1] >= (volMa[n - 1] ?? 0);
  const bullCross: boolean[] = Array(n).fill(false);
  const bearCross: boolean[] = Array(n).fill(false);
  for (let i = 2; i < n; i++) {
    const a1 = arsi[i - 1], m1 = merged[i - 1], a2 = arsi[i - 2], m2 = merged[i - 2];
    if (a1 == null || m1 == null || a2 == null || m2 == null) continue;
    if (a1 > m1 && a2 <= m2) bullCross[i] = true;
    if (a1 < m1 && a2 >= m2) bearCross[i] = true;
  }
  const lastBull = bullCross[n - 1], lastBear = bearCross[n - 1];
  const lastCrossBar = (() => {
    for (let i = n - 1; i >= 0; i--) if (bullCross[i] || bearCross[i]) return { i, bull: bullCross[i] };
    return null;
  })();
  const barsSinceCross = lastCrossBar ? n - 1 - lastCrossBar.i : null;
  const obCross = (arsi[n - 2] ?? 0) > 80 && (arsi[n - 3] ?? 0) <= 80;
  const osCross = (arsi[n - 2] ?? 0) < 20 && (arsi[n - 3] ?? 0) >= 20;

  // Squeeze mode: |angle| <= 5° while ARSI is in the 40–60 neutral band.
  const sqzThresh = 5.0;
  const isSqueeze: boolean[] = arsi.map((a, i) => {
    const ang = rsiAngle[i];
    return a != null && ang != null && Math.abs(ang) <= sqzThresh && a >= 40 && a <= 60;
  });
  const squeeze = isSqueeze[n - 1];
  const squeezeBreak = isSqueeze[n - 2] && !squeeze;
  const stFlipBull = trendUp[n - 1] === true && trendUp[n - 2] === false;
  const stFlipBear = trendUp[n - 1] === false && trendUp[n - 2] === true;

  // Momentum acceleration & Regime Score (4 × 25 = 0–100).
  const angle = rsiAngle[n - 1] ?? 0;
  const momAccel = angle - (rsiAngle[n - 4] ?? angle);
  const regimeEma = pineRma(closes, 50);
  const regimeArsiS = clampNum(((arsi[n - 1] ?? 50) - 20) / 60 * 25, 0, 25);
  const regimeAngleS = clampNum(angle / 90 * 25 + 12.5, 0, 25);
  const regimeStS = trendUp[n - 1] ? 25 : 0;
  const regimeEmaS = c > (regimeEma[n - 1] ?? c) ? 25 : 0;
  const regime = Math.round(regimeArsiS + regimeAngleS + regimeStS + regimeEmaS);

  // Dynamic S/R zones (50-bar high/low ± 0.25 × ATR) + ATR-based trade projection.
  const srHigh = pineExtreme(highs, 50, 'max')[n - 1] ?? Math.max(...highs.slice(-50));
  const srLow = pineExtreme(lows, 50, 'min')[n - 1] ?? Math.min(...lows.slice(-50));
  const marketAtr = last(atr(bars, 14)) ?? Math.abs(c) * 0.015;
  const srPad = marketAtr * 0.25;
  const bull = (arsi[n - 1] ?? 50) >= (merged[n - 1] ?? 50) && trendUp[n - 1] !== false;
  const entry = c;
  // S/R-zone stop with a 3×ATR risk cap so a distant 50-bar extreme cannot
  // produce an unusable stop on trending stocks.
  const sl = bull
    ? Math.max(Math.min(srLow - srPad, c - 0.5 * marketAtr), c - 3 * marketAtr)
    : Math.min(Math.max(srHigh + srPad, c + 0.5 * marketAtr), c + 3 * marketAtr);
  const risk = Math.max(Math.abs(entry - sl), marketAtr * 0.5, c * 0.002);
  const tps = [1, 2, 3].map((r) => (bull ? entry + r * risk : entry - r * risk));

  const angleClass = angle > -5 && angle < 5 ? 'Sideways'
    : angle >= 70 ? 'Extreme Uptrend' : angle >= 45 ? 'Strong Uptrend' : angle >= 20 ? 'Healthy Uptrend' : angle >= 5 ? 'Weak Uptrend'
    : angle <= -70 ? 'Extreme Downtrend' : angle <= -45 ? 'Strong Downtrend' : angle <= -20 ? 'Healthy Downtrend' : angle <= -5 ? 'Weak Downtrend'
    : 'Undefined';
  const verdict = lastBull ? 'BULL CROSS' : lastBear ? 'BEAR CROSS'
    : squeeze ? 'SQUEEZE — WAIT'
    : squeezeBreak ? (bull ? 'SQUEEZE BREAK ↑' : 'SQUEEZE BREAK ↓')
    : angleClass.toUpperCase();
  const verdictTone: 'up' | 'down' | 'neutral' = lastBull || squeezeBreak && bull || (bull && !squeeze)
    ? 'up' : lastBear || squeezeBreak && !bull || (!bull && !squeeze) ? 'down' : 'neutral';

  const volRatio = (volumes[n - 1]) / Math.max(1e-9, volMa[n - 1] ?? volumes[n - 1]);
  const barsConst = (v: number): (number | null)[] => Array(n).fill(v);
  return {
    series: [
      {
        name: 'Adaptive RSI', values: arsi, color: '#00E5FF', pane: 'osc', width: 2, colors: arsiGradient,
        guides: [
          { value: 80, color: 'rgba(255,64,129,.55)', style: 'dashed' },
          { value: 50, color: 'rgba(92,107,192,.55)', style: 'dashed' },
          { value: 20, color: 'rgba(0,188,212,.55)', style: 'dashed' },
        ],
      },
      { name: 'Merged Line', values: merged, color: '#E040FB', pane: 'osc', width: 2 },
      { name: 'Signal (RMA)', values: signal, color: '#9CA3AF', pane: 'osc', width: 1, style: 'dotted' },
      { name: 'ARSI Supertrend', values: stLine, color: '#FFD600', pane: 'osc', width: 1, style: 'dashed' },
      { name: 'ARSI/Merged Histogram', values: arsi.map((a, i) => (a == null || merged[i] == null ? null : a - merged[i]!)), color: '#00E5FF', pane: 'osc', kind: 'hist', scale: 'hist', colors: histColors },
      { name: 'Dynamic Resistance', values: barsConst(srHigh + srPad), color: 'rgba(255,23,68,.55)', pane: 'price', width: 1, style: 'dashed' },
      { name: 'Dynamic Support', values: barsConst(srLow - srPad), color: 'rgba(0,229,255,.55)', pane: 'price', width: 1, style: 'dashed' },
      { name: 'Entry', values: barsConst(entry), color: '#94A3B8', pane: 'price', width: 1 },
      { name: 'SL', values: barsConst(sl), color: '#ea3943', pane: 'price', width: 1 },
      ...tps.map((v, i) => ({ name: `TP${i + 1}`, values: barsConst(v), color: '#16c784', pane: 'price' as const, width: 1 as const })),
    ],
    candleColors: arsiColor,
    markers: lastBull || lastBear ? [{ time: bars[n - 1].time, position: lastBull ? 'belowBar' : 'aboveBar', color: lastBull ? '#00E5FF' : '#FF1744', shape: lastBull ? 'arrowUp' : 'arrowDown', text: lastBull ? 'BULL' : 'BEAR' }] : [],
    verdict,
    verdictTone,
    badge: `${regime}/100`,
    rows: [
      { label: 'ARSI (14)', value: f(arsi[n - 1], 1), tone: (arsi[n - 1] ?? 50) > 70 ? 'down' : (arsi[n - 1] ?? 50) < 30 ? 'up' : 'neutral' },
      { label: 'Signal RMA / Merged', value: `${f(signal[n - 1], 1)} / ${f(merged[n - 1], 1)}` },
      { label: 'ARSI Supertrend', value: trendUp[n - 1] ? 'BULLISH' : 'BEARISH', tone: trendUp[n - 1] ? 'up' : 'down' },
      { label: 'Angle / Class', value: `${f(angle, 1)}° · ${angleClass}`, tone: angle > 0 ? 'up' : angle < 0 ? 'down' : 'neutral' },
      { label: 'Momentum accel', value: `${f(momAccel, 1)}°`, tone: tone(momAccel) },
      { label: 'Regime score', value: `${regime}/100`, tone: regime > 70 ? 'up' : regime < 40 ? 'down' : 'neutral' },
      { label: 'Squeeze', value: squeeze ? 'ACTIVE — নতুন এন্ট্রি এড়িয়ে চলুন' : squeezeBreak ? 'BREAKOUT' : 'No', tone: squeeze ? 'down' : squeezeBreak ? 'up' : 'neutral' },
      { label: 'Last cross', value: lastCrossBar ? `${lastCrossBar.bull ? 'BULL' : 'BEAR'} (${barsSinceCross} বার আগে)` : 'None' },
      { label: 'OB / OS / ST flip', value: `${obCross ? 'OB' : '—'} / ${osCross ? 'OS' : '—'} / ${stFlipBull ? 'BULL' : stFlipBear ? 'BEAR' : '—'}` },
      { label: 'Volume (20×MA)', value: `${f(volRatio, 2)}×${volConfirmed ? ' ✓' : ''}`, tone: volConfirmed ? 'up' : 'neutral' },
      { label: 'Dynamic S/R (50)', value: `${f(srLow - srPad)} / ${f(srHigh + srPad)}` },
      { label: 'Entry', value: f(entry) },
      { label: 'SL', value: f(sl) },
      { label: 'TP1 / 2 / 3', value: tps.map((v) => f(v)).join(' · ') },
    ],
    note: 'MarkitTick-এর Adaptive RSI Supertrend [lKGFmFUB]-এর ডিফল্ট Pine v6 সেটিংয়ের সরাসরি পোর্ট: f_arsi(14), RMA signal(14), ARSI-ভিত্তিক Supertrend(ATR 14×2.0), Merged Line, angle(14), squeeze(5°), 4-ফ্যাক্টর Regime Score, Dynamic S/R(50) ও ক্যান্ডেল কালার। Entry/SL/TP S/R জোন + ATR-ভিত্তিক প্রজেকশন (সর্বোচ্চ ৩×ATR ঝুঁকি ক্যাপ); Kalman/LLAMA, HTF ও অডিও অ্যালার্ট বাদ।',
  };
}

/* ------------------------------------------- 12. RSI Pattern Matcher (HxZmYT4c) */
function rsiPattern(bars: Candle[]): EngineResult {
  const closes = bars.map((x) => x.close);
  const n = closes.length;
  const rsiVals = rsi(closes, 14).map((v) => v ?? 50);
  const dirs = closes.map((v, i) => (i === 0 ? 0 : v > closes[i - 1] ? 1 : v < closes[i - 1] ? -1 : 0));
  const PL = 3, PROJ = 3, TOL = 4;
  const matches: { path: number[]; ret: number }[] = [];
  for (let i = PL + 1; i < n - PROJ - 1 && matches.length < 20; i++) {
    let ok = true;
    for (let j = 0; j < PL; j++) {
      if (Math.abs(rsiVals[i - 1 - j] - rsiVals[n - 1 - j]) > TOL) { ok = false; break; }
    }
    if (!ok) continue;
    let align = 0;
    for (let j = 0; j < PL; j++) if (dirs[i - 1 - j] === dirs[n - 1 - j]) align++;
    if (align / PL < 0.6) continue;
    matches.push({
      path: Array.from({ length: PROJ }, (_, h) => rsiVals[i + h]),
      ret: ((closes[i + PROJ - 1] - closes[i - 1]) / Math.max(1e-9, closes[i - 1])) * 100,
    });
  }
  const use = matches.slice(0, 10);
  const forecast = Array.from({ length: PROJ }, (_, h) =>
    use.length ? use.reduce((a, m) => a + (m.path[h] ?? 50), 0) / use.length : rsiVals.at(-1) ?? 50,
  );
  const current = rsiVals.at(-1) ?? 50;
  const target = forecast.at(-1) ?? current;
  const bb = bollinger(rsiVals, 14, 2);
  const e12 = ema(rsiVals, 12);
  const conf = use.length >= 10 ? 90 : use.length >= 7 ? 75 : use.length >= 5 ? 60 : use.length >= 3 ? 40 : 20;
  const rets = use.map((m) => m.ret);
  const avg = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0;
  const best = rets.length ? Math.max(...rets) : 0;
  const worst = rets.length ? Math.min(...rets) : 0;
  const bias = target > current + 2 ? 'UP' : target < current - 2 ? 'DOWN' : 'FLAT';
  const ext = (vals: number[]): (number | null)[] => [...bars.map(() => null), ...vals];
  return {
    series: [
      { name: 'RSI', values: rsiVals, color: '#22d3ee', pane: 'osc' },
      { name: 'BB upper', values: bb.upper, color: '#ea3943', pane: 'osc', width: 1 },
      { name: 'BB basis', values: bb.middle, color: '#facc15', pane: 'osc', width: 1 },
      { name: 'BB lower', values: bb.lower, color: '#16c784', pane: 'osc', width: 1 },
      { name: 'RSI EMA12', values: e12, color: '#fb923c', pane: 'osc' },
      { name: 'RSI forecast', values: ext(forecast), color: '#c084fc', pane: 'osc' },
    ],
    markers: [],
    verdict: `RSI ${bias} · ${conf}%`,
    verdictTone: bias === 'UP' ? 'up' : bias === 'DOWN' ? 'down' : 'neutral',
    badge: `${use.length}/10 matches`,
    rows: [
      { label: 'Matches', value: `${use.length} / 10` },
      { label: 'Confidence', value: `${conf}%`, tone: conf >= 60 ? 'up' : conf < 40 ? 'down' : 'neutral' },
      { label: 'Current RSI', value: f(current, 1) },
      { label: 'Forecast RSI (+3)', value: f(target, 1), tone: bias === 'UP' ? 'up' : bias === 'DOWN' ? 'down' : 'neutral' },
      { label: 'Bias', value: bias, tone: bias === 'UP' ? 'up' : bias === 'DOWN' ? 'down' : 'neutral' },
      { label: 'BB upper / basis / lower', value: `${f(last(bb.upper), 1)} / ${f(last(bb.middle), 1)} / ${f(last(bb.lower), 1)}` },
      { label: 'RSI EMA12', value: f(last(e12), 1) },
      { label: 'Avg / best / worst', value: `${p(avg)} / ${p(best)} / ${p(worst)}` },
      { label: 'Projection', value: forecast.map((v) => f(v, 1)).join(' → ') },
    ],
    note: 'RSI fingerprint (±4 tolerance, 60% direction alignment, 3-bar pattern) + historical analog forward projection + RSI-তে Bollinger/EMA12 + confidence score-এর সমতুল্য মডেল। এটি RSI টার্গেট দেখায়, দামের গ্যারান্টিযুক্ত টার্গেট নয়।',
  };
}


/* ------------------- Adaptive MTF Trend Fusion [AlgoPro] (rehtVqWA) ------------------- */
/** Pine ta.wma equivalent (skips na). */
function wmaSkipNull(values: (number | null)[], len: number): (number | null)[] {
  const n = values.length;
  const out: (number | null)[] = Array(n).fill(null);
  const L = Math.max(1, Math.floor(len));
  const wsum = (L * (L + 1)) / 2;
  for (let i = L - 1; i < n; i++) {
    let sum = 0;
    let ok = true;
    for (let j = 0; j < L; j++) {
      const v = clean(values[i - L + 1 + j]);
      if (v == null) { ok = false; break; }
      sum += v * (j + 1);
    }
    if (ok) out[i] = sum / wsum;
  }
  return out;
}

/** Pine f_thma: WMA(WMA(src, len/3)*3 - WMA(src, len/2) - WMA(src, len), len). */
function thma(values: (number | null)[], len: number): (number | null)[] {
  const half = Math.max(1, Math.round(len / 2));
  const third = Math.max(1, Math.round(len / 3));
  const w3 = wmaSkipNull(values, third);
  const w2 = wmaSkipNull(values, half);
  const w1 = wmaSkipNull(values, len);
  const combo = values.map((_, i) =>
    w3[i] != null && w2[i] != null && w1[i] != null ? w3[i]! * 3 - w2[i]! - w1[i]! : null,
  );
  return wmaSkipNull(combo, len);
}

/** Pine ta.ema that skips na and seeds on the first non-null value. */
function emaSkipNull(values: (number | null)[], len: number): (number | null)[] {
  const out: (number | null)[] = Array(values.length).fill(null);
  const k = 2 / (Math.max(1, len) + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    const v = clean(values[i]);
    if (v == null) { out[i] = prev; continue; }
    prev = prev == null ? v : v * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Heikin Ashi OHLC from normal candles (volume kept unchanged). */
function heikinAshi(bars: Candle[]): Candle[] {
  const out: Candle[] = [];
  let prevOpen = bars[0].open;
  let prevClose = bars[0].close;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const hc = (b.open + b.high + b.low + b.close) / 4;
    const ho = i === 0 ? (b.open + b.close) / 2 : (prevOpen + prevClose) / 2;
    const hh = Math.max(b.high, ho, hc);
    const hl = Math.min(b.low, ho, hc);
    out.push({ time: b.time, open: ho, high: hh, low: hl, close: hc, volume: b.volume });
    prevOpen = ho;
    prevClose = hc;
  }
  return out;
}

function barMs(t: string | number): number {
  return typeof t === 'number' ? t * 1000 : Date.parse(String(t));
}

/** Aggregate lower-timeframe candles into a higher timeframe (calendar week/month or fixed minutes). */
function resampleBars(bars: Candle[], tf: string): Candle[] {
  const buckets = new Map<number, Candle>();
  const minuteBuckets: Record<string, number> = {
    '1': 1, '3': 3, '5': 5, '15': 15, '30': 30,
    '60': 60, '1h': 60, '120': 120, '2h': 120, '180': 180, '3h': 180,
    '240': 240, '4h': 240, '360': 360, '6h': 360, '720': 720, '12h': 720,
  };
  const norm = tf.replace(/m$/i, '');
  const bucketMs = (minuteBuckets[norm] ?? 0) * 60000;
  for (const b of bars) {
    const ms = barMs(b.time);
    if (!Number.isFinite(ms)) continue;
    let key: number;
    if (tf === '1W') {
      const d = new Date(ms);
      const dow = (d.getUTCDay() + 6) % 7;
      key = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow);
    } else if (tf === '1M') {
      const d = new Date(ms);
      key = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    } else if (tf === '1D') {
      const d = new Date(ms);
      key = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    } else {
      key = Math.floor(ms / (bucketMs || 86400000)) * (bucketMs || 86400000);
    }
    const cur = buckets.get(key);
    if (!cur) buckets.set(key, { time: key, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume });
    else {
      cur.high = Math.max(cur.high, b.high);
      cur.low = Math.min(cur.low, b.low);
      cur.close = b.close;
      cur.volume += b.volume;
    }
  }
  return [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
}

function nextCommonTf(tf: string): string {
  const sec = tf === '1D' ? 86400 : tf === '1W' ? 604800 : tf === '1M' ? 2592000 : parseInt(tf, 10) * 60 || 900;
  if (sec <= 60) return '3';
  if (sec <= 180) return '5';
  if (sec <= 300) return '15';
  if (sec <= 900) return '30';
  if (sec <= 1800) return '60';
  if (sec <= 3600) return '120';
  if (sec <= 7200) return '180';
  if (sec <= 10800) return '240';
  if (sec <= 14400) return '360';
  if (sec <= 21600) return '720';
  if (sec <= 43200) return '1D';
  if (sec <= 86400) return '1W';
  return '1M';
}

/** Infer chart timeframe from median bar spacing. */
function inferChartTf(bars: Candle[]): string {
  const diffs: number[] = [];
  for (let i = Math.max(1, bars.length - 21); i < bars.length; i++) {
    const d = barMs(bars[i].time) - barMs(bars[i - 1].time);
    if (d > 0) diffs.push(d);
  }
  diffs.sort((a, b) => a - b);
  const med = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 86400000;
  const min = med / 60000;
  if (min >= 10000) return '1W';
  if (min >= 1200) return '1D';
  if (min >= 240) return '240';
  if (min >= 60) return '60';
  if (min >= 30) return '30';
  if (min >= 15) return '15';
  if (min >= 5) return '5';
  return '1';
}

/** Align a higher-timeframe computed series onto chart bars using confirmed (previous completed HTF) values. */
function alignConfirmedHtf(htfBars: Candle[], htfVals: (number | null)[], chartTimes: number[]): (number | null)[] {
  const times = htfBars.map((b) => barMs(b.time));
  const out: (number | null)[] = Array(chartTimes.length).fill(null);
  let k = -1;
  for (let i = 0; i < chartTimes.length; i++) {
    const t = chartTimes[i];
    while (k + 1 < times.length && times[k + 1] <= t) k++;
    // Confirmed HTF = value[1] of the last completed HTF bar strictly before this chart bar.
    const confirmedIdx = k - 1;
    out[i] = confirmedIdx >= 0 ? clean(htfVals[confirmedIdx]) : null;
  }
  return out;
}

export type FusionMaType = 'SMA' | 'EMA' | 'WMA' | 'HMA' | 'RMA' | 'VWMA' | 'DEMA' | 'TEMA' | 'THMA' | 'JMA';
export type FusionTfMode = 'Auto Higher' | 'Auto Middle' | 'Auto Lower' | 'Manual';
export type FusionVwapMode = 'Rolling' | 'Daily';

export interface AdaptiveFusionOptions {
  tfMode: FusionTfMode;
  manualTfs: string[];
  maType: FusionMaType;
  maLength: number;
  maWeight: number;
  vwapMode: FusionVwapMode;
  vwapLength: number;
  vwapWeight: number;
  atrLength: number;
  atrSmoothLen: number;
  volMult: number;
  confirmBars: number;
  bandVisible: boolean;
  bandMult: number;
}

export const FUSION_MA_TYPES: FusionMaType[] = ['SMA', 'EMA', 'WMA', 'HMA', 'RMA', 'VWMA', 'DEMA', 'TEMA', 'THMA', 'JMA'];
export const FUSION_TF_MODES: FusionTfMode[] = ['Auto Higher', 'Auto Middle', 'Auto Lower', 'Manual'];
export const DEFAULT_FUSION_OPTIONS: AdaptiveFusionOptions = {
  tfMode: 'Auto Higher', manualTfs: ['1', '5', '15'],
  maType: 'THMA', maLength: 100, maWeight: 1,
  vwapMode: 'Rolling', vwapLength: 100, vwapWeight: 1,
  atrLength: 100, atrSmoothLen: 100, volMult: 2.5, confirmBars: 3,
  bandVisible: true, bandMult: 1.0,
};

function smaSkipNull(values: (number | null)[], len: number): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  for (let i = L - 1; i < values.length; i++) {
    let sum = 0;
    let ok = true;
    for (let j = i - L + 1; j <= i; j++) {
      const v = clean(values[j]);
      if (v == null) { ok = false; break; }
      sum += v;
    }
    if (ok) out[i] = sum / L;
  }
  return out;
}

function rmaSkipNull(values: (number | null)[], len: number): (number | null)[] {
  const p = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  let prev: number | null = null;
  let sum = 0, count = 0;
  for (let i = 0; i < values.length; i++) {
    const v = clean(values[i]);
    if (v == null) { out[i] = prev; continue; }
    if (prev == null) {
      sum += v; count++;
      if (count === p) { prev = sum / p; out[i] = prev; }
    } else {
      prev = (prev * (p - 1) + v) / p;
      out[i] = prev;
    }
  }
  return out;
}

function vwmaSkipNull(values: (number | null)[], volumes: number[], len: number): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(values.length).fill(null);
  for (let i = L - 1; i < values.length; i++) {
    let pv = 0, vv = 0, ok = true;
    for (let j = i - L + 1; j <= i; j++) {
      const v = clean(values[j]);
      if (v == null) { ok = false; break; }
      const vol = volumes[j] > 0 ? volumes[j] : 1;
      pv += v * vol; vv += vol;
    }
    if (ok && vv > 0) out[i] = pv / vv;
  }
  return out;
}

/** Public Jurik JMA approximation (everget / multigrain, phase=0, power=2). */
function jmaApprox(values: (number | null)[], len: number): (number | null)[] {
  const L = Math.max(2, Math.floor(len));
  const beta = 0.45 * (L - 1) / (0.45 * (L - 1) + 2);
  const alpha = Math.pow(beta, 2);
  const ratio = 1.5;
  const out: (number | null)[] = Array(values.length).fill(null);
  let e0: number | null = null, e1 = 0, e2 = 0, jma = 0, valid = 0;
  for (let i = 0; i < values.length; i++) {
    const v = clean(values[i]);
    if (v == null) continue;
    const priorE0: number = e0 ?? v;
    const priorJma = valid > 0 ? jma : v;
    e0 = (1 - alpha) * v + alpha * priorE0;
    e1 = (v - e0) * (1 - beta) + beta * e1;
    e2 = (e0 + ratio * e1 - priorJma) * Math.pow(1 - alpha, 2) + Math.pow(alpha, 2) * e2;
    jma = priorJma + e2;
    out[i] = jma;
    valid++;
  }
  return out;
}

function maOfType(values: (number | null)[], len: number, type: FusionMaType, volumes: number[]): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  switch (type) {
    case 'SMA': return smaSkipNull(values, L);
    case 'EMA': return emaSkipNull(values, L);
    case 'WMA': return wmaSkipNull(values, L);
    case 'HMA': return hma(values, L);
    case 'RMA': return rmaSkipNull(values, L);
    case 'VWMA': return vwmaSkipNull(values, volumes, L);
    case 'DEMA': {
      const e1 = emaSkipNull(values, L);
      const e2 = emaSkipNull(e1, L);
      return e1.map((v, i) => v == null || e2[i] == null ? null : 2 * v - e2[i]!);
    }
    case 'TEMA': {
      const e1 = emaSkipNull(values, L);
      const e2 = emaSkipNull(e1, L);
      const e3 = emaSkipNull(e2, L);
      return e1.map((v, i) => v == null || e2[i] == null || e3[i] == null ? null : 3 * v - 3 * e2[i]! + e3[i]!);
    }
    case 'JMA': return jmaApprox(values, L);
    case 'THMA':
    default: return thma(values, L);
  }
}

function rollingVwap(hlc3: number[], volumes: number[], len: number): (number | null)[] {
  const L = Math.max(1, Math.floor(len));
  const out: (number | null)[] = Array(hlc3.length).fill(null);
  let pv = 0, vv = 0;
  for (let i = 0; i < hlc3.length; i++) {
    const vol = volumes[i] > 0 ? volumes[i] : 1;
    pv += hlc3[i] * vol; vv += vol;
    if (i >= L) {
      const oldVol = volumes[i - L] > 0 ? volumes[i - L] : 1;
      pv -= hlc3[i - L] * oldVol; vv -= oldVol;
    }
    if (i >= L - 1 && vv > 0) out[i] = pv / vv;
  }
  return out;
}

function dailyVwap(hlc3: number[], volumes: number[], bars: Candle[]): (number | null)[] {
  const out: (number | null)[] = Array(hlc3.length).fill(null);
  let pv = 0, vv = 0, day = '';
  for (let i = 0; i < bars.length; i++) {
    const ms = barMs(bars[i].time);
    const d = Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : String(bars[i].time).slice(0, 10);
    if (d !== day) { pv = 0; vv = 0; day = d; }
    const vol = volumes[i] > 0 ? volumes[i] : 1;
    pv += hlc3[i] * vol; vv += vol;
    if (vv > 0) out[i] = pv / vv;
  }
  return out;
}

function prevCommonTf(tf: string): string {
  const map: Record<string, string> = {
    '1M': '1W', '1W': '1D', '1D': '720', '720': '360', '360': '240', '240': '180',
    '180': '120', '120': '60', '60': '30', '30': '15', '15': '5', '5': '3', '3': '1', '1': '1',
  };
  return map[tf] ?? '1';
}

function mtfKeyFor(tf: string): keyof MtfBars | undefined {
  return tf === '15' || tf === '15m' ? '15m'
    : tf === '60' || tf === '1h' ? '1h'
    : tf === '240' || tf === '4h' ? '4h'
    : tf === '1W' || tf === '1w' ? '1w' : undefined;
}

/**
 * Pine v6 পোর্ট — "Adaptive MTF Trend Fusion [AlgoPro]" (rehtVqWA)।
 * ডিফল্ট: Auto Higher (chart + পরের ২টি common HTF), Heikin Ashi, THMA(100) + Rolling VWAP(100)
 * সমান ওজনে fusion midline → EMA(100); ATR(100) EMA(100)×2.5 outer buffer; ATR(50)×0.25
 * EMA(500) fusion ribbon; ৩ ক্যান্ডেল কনফার্মেশনে বুল/বিয়ার state machine + midline retest,
 * volume-pressure গ্রেডিয়েন্ট ফিল, glow সিগন্যাল ও অন-চার্ট ড্যাশবোর্ড।
 * TradingView-এর সব TF / MA / VWAP / ATR / Band অপশন এখানে কনফিগারেবল।
 */
function adaptiveMtfFusion(bars: Candle[], mtf?: MtfBars | null, opts?: Partial<AdaptiveFusionOptions>): EngineResult {
  const o: AdaptiveFusionOptions = { ...DEFAULT_FUSION_OPTIONS, ...opts };
  const n = bars.length;
  if (n < 200) {
    return {
      series: [], markers: [], verdict: 'INSUFFICIENT DATA', verdictTone: 'neutral', rows: [],
      note: `ফিউশন ক্যালকুলেশনের জন্য কমপক্ষে ~২০০ ক্যান্ডেল দরকার (বর্তমান ${n})।`,
    };
  }

  const chartTf = inferChartTf(bars);
  const prev1 = prevCommonTf(chartTf);
  const prev2 = prevCommonTf(prev1);
  const next1 = nextCommonTf(chartTf);
  const next2 = nextCommonTf(next1);
  const tfs = o.tfMode === 'Auto Middle' ? [prev1, chartTf, next1]
    : o.tfMode === 'Auto Lower' ? [prev2, prev1, chartTf]
    : o.tfMode === 'Manual' ? (o.manualTfs.length === 3 ? o.manualTfs : DEFAULT_FUSION_OPTIONS.manualTfs)
    : [chartTf, next1, next2];
  const chartTimes = bars.map((b) => barMs(b.time));

  const getTfBars = (tf: string): { bars: Candle[]; real: boolean } => {
    if (tf === chartTf) return { bars, real: true };
    const key = mtfKeyFor(tf);
    const provided = key ? mtf?.[key] : undefined;
    if (provided && provided.length >= 100) return { bars: provided, real: true };
    return { bars: resampleBars(bars, tf), real: false };
  };

  const maParts: (number | null)[][] = [];
  const vwapParts: (number | null)[][] = [];
  const sourceLabels: string[] = [];
  for (const tf of tfs) {
    const { bars: tfBars, real } = getTfBars(tf);
    const haTf = heikinAshi(tfBars);
    const closes = haTf.map((b) => b.close);
    const vols = haTf.map((b) => b.volume || 0);
    const hlc3 = haTf.map((b) => (b.high + b.low + b.close) / 3);
    const ma = o.maWeight > 0 ? maOfType(closes, o.maLength, o.maType, vols) : Array(haTf.length).fill(null);
    const vwap = o.vwapWeight > 0
      ? (o.vwapMode === 'Daily' ? dailyVwap(hlc3, vols, haTf) : rollingVwap(hlc3, vols, o.vwapLength))
      : Array(haTf.length).fill(null);
    const alignedMa = tf === chartTf ? ma : alignConfirmedHtf(tfBars, ma, chartTimes);
    const alignedVwap = tf === chartTf ? vwap : alignConfirmedHtf(tfBars, vwap, chartTimes);
    maParts.push(alignedMa);
    vwapParts.push(alignedVwap);
    const tag = real ? '' : '*';
    const enough = tfBars.length >= 200 ? '' : '~';
    sourceLabels.push(`${tf}${tag}${enough}`);
  }

  const maW = Math.max(0, o.maWeight), vwW = Math.max(0, o.vwapWeight);
  const fusionRaw: (number | null)[] = Array(n).fill(null);
  let fullCompBars = 0;
  const expected = (maW > 0 ? 3 : 0) + (vwW > 0 ? 3 : 0);
  for (let i = 0; i < n; i++) {
    let sum = 0, wsum = 0, cnt = 0;
    for (let k = 0; k < 3; k++) {
      const a = maParts[k]?.[i];
      if (maW > 0 && a != null && Number.isFinite(a)) { sum += a * maW; wsum += maW; cnt++; }
      const b = vwapParts[k]?.[i];
      if (vwW > 0 && b != null && Number.isFinite(b)) { sum += b * vwW; wsum += vwW; cnt++; }
    }
    if (cnt === expected) fullCompBars++;
    if (wsum > 0) fusionRaw[i] = sum / wsum;
  }
  const fusionLine = emaSkipNull(fusionRaw, 100);

  // Heikin Ashi calc bars at chart timeframe (request.security(calcTicker, timeframe.period, ...))
  const ha = heikinAshi(bars);
  const haTr = ha.map((b, i) => i === 0 ? b.high - b.low : Math.max(b.high - b.low, Math.abs(b.high - ha[i - 1].close), Math.abs(b.low - ha[i - 1].close)));
  const calcAtr = rma(haTr, o.atrLength);
  const calcRibbonAtr = rma(haTr, 50);
  const atrVolatility = emaSkipNull(calcAtr, o.atrSmoothLen);
  const volatilityBuffer = atrVolatility.map((v) => v == null ? null : v * o.volMult);
  const upperBuffer = fusionLine.map((v, i) => v == null || volatilityBuffer[i] == null ? null : v + volatilityBuffer[i]!);
  const lowerBuffer = fusionLine.map((v, i) => v == null || volatilityBuffer[i] == null ? null : v - volatilityBuffer[i]!);
  const ribbonSmoothed = emaSkipNull(calcRibbonAtr.map((v) => v == null ? null : v * 0.25), 500);
  const ribbonHalf = ribbonSmoothed.map((v) => v == null ? null : v * o.bandMult);
  const ribbonUpper = fusionLine.map((v, i) => v == null || ribbonHalf[i] == null ? null : v + ribbonHalf[i]!);
  const ribbonLower = fusionLine.map((v, i) => v == null || ribbonHalf[i] == null ? null : v - ribbonHalf[i]!);

  // Trend state machine & signals (Pine defaults: 3 confirmation candles)
  const confirmBars = Math.max(1, Math.round(o.confirmBars));
  let bullCount = 0, bearCount = 0, trendState = 0;
  let bullPulledBack = false, bearPulledBack = false;
  const stateArr: number[] = Array(n).fill(0);
  const bullFlip: boolean[] = Array(n).fill(false);
  const bearFlip: boolean[] = Array(n).fill(false);
  const bullRetest: boolean[] = Array(n).fill(false);
  const bearRetest: boolean[] = Array(n).fill(false);
  const strength: (number | null)[] = Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const c = ha[i].close, o = ha[i].open;
    const ub = upperBuffer[i], lb = lowerBuffer[i], fl = fusionLine[i], av = atrVolatility[i];
    strength[i] = fl != null && av != null && av > 0 ? clampNum(((c - fl) / (av * 2.0)) * 100, -100, 100) : null;
    const bullConfirm = ub != null && c > ub && c > o;
    const bearConfirm = lb != null && c < lb && c < o;
    bullCount = bullConfirm ? bullCount + 1 : 0;
    bearCount = bearConfirm ? bearCount + 1 : 0;
    const prevState = trendState;
    if (bullCount >= confirmBars) trendState = 1;
    else if (bearCount >= confirmBars) trendState = -1;
    stateArr[i] = trendState;
    bullFlip[i] = trendState === 1 && prevState !== 1;
    bearFlip[i] = trendState === -1 && prevState !== -1;
    if (bullFlip[i] || bearFlip[i]) { bullPulledBack = false; bearPulledBack = false; }
    const crossUnder = i > 0 && fl != null && fusionLine[i - 1] != null && c < fl && ha[i - 1].close >= fusionLine[i - 1]!;
    const crossOver = i > 0 && fl != null && fusionLine[i - 1] != null && c > fl && ha[i - 1].close <= fusionLine[i - 1]!;
    if (trendState === 1 && crossUnder) bullPulledBack = true;
    if (trendState === -1 && crossOver) bearPulledBack = true;
    bullRetest[i] = trendState === 1 && bullPulledBack && crossOver;
    bearRetest[i] = trendState === -1 && bearPulledBack && crossUnder;
    if (bullRetest[i]) bullPulledBack = false;
    if (bearRetest[i]) bearPulledBack = false;
  }

  const lastI = n - 1;
  const state = stateArr[lastI];
  const trend = state === 1 ? 'Bullish' : state === -1 ? 'Bearish' : 'Neutral';
  const trendTone: 'up' | 'down' | 'neutral' = state === 1 ? 'up' : state === -1 ? 'down' : 'neutral';
  const lineColors = stateArr.map((s) => s === 1 ? '#16c784' : s === -1 ? '#ea3943' : '#facc15');

  // Volume pressure (normal candles, 50-bar z-score, Pine volumePressureLen=50)
  const volSma = sma(bars.map((b) => b.volume || 0), 50);
  const volumePressure = bars.map((b, i) => {
    const base = volSma[i];
    if (base == null || base <= 0) return null;
    return clampNum(((b.volume || 0) - base) / base * 100, -100, 100);
  });

  const markers: Marker[] = [];
  const mainSig = 4;  // Pine metadata: mainSignalSize=4
  const retestSig = 2; // Pine metadata: retestSignalSize=2
  const addGlow = (i: number, up: boolean, big: boolean, label: string) => {
    const t = bars[i].time;
    const pos = up ? 'belowBar' as const : 'aboveBar' as const;
    const rgb = up ? '22,199,132' : '234,57,67';
    const size = big ? mainSig : retestSig;
    // Layered glow circles approximate TradingView's glowing signal markers.
    markers.push({ time: t, position: pos, color: `rgba(${rgb},.22)`, shape: 'circle', text: '', size: size * 2.4, key: `${label}-glow1-${i}`, pane: 'price' });
    markers.push({ time: t, position: pos, color: `rgba(${rgb},.55)`, shape: 'circle', text: '', size: size * 1.55, key: `${label}-glow2-${i}`, pane: 'price' });
    markers.push({
      time: t, position: pos, color: up ? '#16c784' : '#ea3943',
      shape: big ? (up ? 'arrowUp' : 'arrowDown') : 'circle',
      text: label, size, key: `${label}-core-${i}`, pane: 'price',
    });
  };
  for (let i = 0; i < n; i++) {
    if (bullFlip[i]) addGlow(i, true, true, 'Bull Flip');
    if (bearFlip[i]) addGlow(i, false, true, 'Bear Flip');
    if (bullRetest[i]) addGlow(i, true, false, 'Bull Retest');
    if (bearRetest[i]) addGlow(i, false, false, 'Bear Retest');
  }

  const lastFlip = [...markers].reverse().find((m) => m.text.includes('Flip'));
  const lastRetest = [...markers].reverse().find((m) => m.text.includes('Retest'));
  const cLast = clean(ha[lastI].close) ?? bars[lastI].close;
  const fLast = clean(fusionLine[lastI]);
  const uLast = clean(upperBuffer[lastI]);
  const lLast = clean(lowerBuffer[lastI]);
  const sLast = clean(strength[lastI]);
  const vpLast = clean(volumePressure[lastI]);

  // Adaptive Fusion Band: neutral while price interacts with the band, active
  // trend colour as price expands away from it (Pine dynamic colour behaviour).
  const bandColors: (string | null)[] = Array(n).fill(null);
  const expansionUp: (number | null)[] = Array(n).fill(null);
  const expansionLow: (number | null)[] = Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const c = ha[i].close, ru = ribbonUpper[i], rl = ribbonLower[i], st = stateArr[i];
    if (ru == null || rl == null) continue;
    const inside = c >= rl && c <= ru;
    if (inside) bandColors[i] = 'rgba(148,163,184,.75)';
    else if (c > ru) bandColors[i] = st === 1 ? '#16c784' : 'rgba(250,204,21,.85)';
    else bandColors[i] = st === -1 ? '#ea3943' : 'rgba(250,204,21,.85)';
    if (!inside && (st === 1 || st === -1)) {
      expansionUp[i] = ru;
      expansionLow[i] = rl;
    }
  }
  const ribbonPaint = state === 1 ? 'rgba(22,199,132,.10)' : state === -1 ? 'rgba(234,57,67,.10)' : 'rgba(250,204,21,.08)';

  // Volatility Gradient Fill: between price and the active volatility buffer,
  // with opacity buckets driven by volume pressure (volume-based brightness).
  const gradPriceBull: (number | null)[] = Array(n).fill(null);
  const gradPriceBear: (number | null)[] = Array(n).fill(null);
  const gradBull = [0, 1, 2].map(() => Array<(number | null)>(n).fill(null));
  const gradBear = [0, 1, 2].map(() => Array<(number | null)>(n).fill(null));
  for (let i = 0; i < n; i++) {
    const c = bars[i].close, ub = upperBuffer[i], lb = lowerBuffer[i], fl = fusionLine[i];
    const st = stateArr[i], vp = volumePressure[i];
    if (vp == null || fl == null) continue;
    const bucket = Math.abs(vp) >= 60 ? 2 : Math.abs(vp) >= 25 ? 1 : 0;
    if (st === 1 && ub != null && c > fl) {
      gradPriceBull[i] = c;
      gradBull[bucket][i] = ub;
    } else if (st === -1 && lb != null && c < fl) {
      gradPriceBear[i] = c;
      gradBear[bucket][i] = lb;
    }
  }
  const gradAlpha = ['rgba(22,199,132,.05)', 'rgba(22,199,132,.11)', 'rgba(22,199,132,.20)'];
  const gradAlphaBear = ['rgba(234,57,67,.05)', 'rgba(234,57,67,.11)', 'rgba(234,57,67,.20)'];
  const dashboardRows: SummaryRow[] = [
    { label: 'TREND', value: trend, tone: trendTone },
    { label: 'CONFIRM', value: state === 1 ? `BULL ${bullCount}/${confirmBars}` : state === -1 ? `BEAR ${bearCount}/${confirmBars}` : `WAIT ${Math.max(bullCount, bearCount)}/${confirmBars}`, tone: trendTone },
    { label: 'STRENGTH', value: sLast == null ? '—' : `${sLast > 0 ? '+' : ''}${f(sLast, 1)}`, tone: (sLast ?? 0) > 0 ? 'up' : (sLast ?? 0) < 0 ? 'down' : 'neutral' },
    { label: 'VOL PRESSURE', value: vpLast == null ? '—' : `${vpLast > 0 ? '+' : ''}${f(vpLast, 0)}%`, tone: (vpLast ?? 0) > 0 ? 'up' : 'down' },
    { label: 'FUSION', value: f(fLast) },
    { label: 'UPPER / LOWER', value: `${f(uLast)} / ${f(lLast)}` },
    { label: 'ENGINE', value: `${o.maType}(${o.maLength}) ${o.maWeight} · ${o.vwapMode === 'Daily' ? 'Daily' : `RVWAP(${o.vwapLength})`} ${o.vwapWeight}` },
    { label: 'TF MODE', value: `${o.tfMode} (${sourceLabels.join(' · ')})` },
    { label: 'SIGNAL', value: lastFlip?.text ?? '—', tone: lastFlip?.text.startsWith('Bull') ? 'up' : lastFlip?.text.startsWith('Bear') ? 'down' : 'neutral' },
  ];

  return {
    series: [
      { name: 'Fusion Midline', values: fusionLine, color: lineColors[lastI], colors: lineColors, pane: 'price', width: 2 },
      { name: 'Upper Volatility Buffer', values: upperBuffer, color: 'rgba(148,163,184,.55)', pane: 'price', width: 1, style: 'dashed' },
      { name: 'Lower Volatility Buffer', values: lowerBuffer, color: 'rgba(148,163,184,.55)', pane: 'price', width: 1, style: 'dashed' },
      ...(o.bandVisible ? [
        { name: 'Fusion Band Upper', values: ribbonUpper, color: bandColors[lastI] ?? '#eab308', colors: bandColors, pane: 'price' as const, width: 1 as const, fillTo: 'Fusion Band Lower', fillColor: ribbonPaint },
        { name: 'Fusion Band Lower', values: ribbonLower, color: bandColors[lastI] ?? '#eab308', colors: bandColors, pane: 'price' as const, width: 1 as const },
        { name: 'Fusion Band Active Upper', values: expansionUp, color: 'transparent', pane: 'price' as const, width: 1 as const, fillTo: 'Fusion Band Active Lower', fillColor: state === 1 ? 'rgba(22,199,132,.13)' : state === -1 ? 'rgba(234,57,67,.13)' : 'rgba(250,204,21,.10)' },
        { name: 'Fusion Band Active Lower', values: expansionLow, color: 'transparent', pane: 'price' as const, width: 1 as const },
      ] : []),
      { name: 'Grad Price Bull', values: gradPriceBull, color: 'transparent', pane: 'price', width: 1 },
      ...gradBull.map((vals, k) => ({ name: `Volatility Gradient Bull ${k}`, values: vals, color: 'transparent', pane: 'price' as const, width: 1 as const, fillTo: 'Grad Price Bull', fillColor: gradAlpha[k] })),
      { name: 'Grad Price Bear', values: gradPriceBear, color: 'transparent', pane: 'price', width: 1 },
      ...gradBear.map((vals, k) => ({ name: `Volatility Gradient Bear ${k}`, values: vals, color: 'transparent', pane: 'price' as const, width: 1 as const, fillTo: 'Grad Price Bear', fillColor: gradAlphaBear[k] })),
    ],
    markers: markers.slice(-120),
    verdict: `${trend} · Adaptive MTF Fusion`,
    verdictTone: trendTone,
    badge: `${state === 1 ? bullCount : state === -1 ? bearCount : Math.max(bullCount, bearCount)}/${confirmBars} conf`,
    dashboard: { title: 'ADAPTIVE MTF TREND FUSION [ALGOPRO]', rows: dashboardRows },
    rows: [
      { label: 'Trend state', value: trend, tone: trendTone },
      { label: 'Confirm candles', value: `Bull ${bullCount}/${confirmBars} · Bear ${bearCount}/${confirmBars}` },
      { label: `Fusion midline (${o.maType}(${o.maLength}) + ${o.vwapMode === 'Daily' ? 'Daily VWAP' : `Rolling VWAP(${o.vwapLength})`}, ${o.tfMode})`, value: f(fLast), tone: cLast >= (fLast ?? cLast) ? 'up' : 'down' },
      { label: 'Price vs upper/lower buffer', value: `${f(cLast)} vs ${f(uLast)} / ${f(lLast)}` },
      { label: 'Trend strength (±100)', value: sLast == null ? '—' : `${sLast > 0 ? '+' : ''}${f(sLast, 1)}`, tone: (sLast ?? 0) > 0 ? 'up' : (sLast ?? 0) < 0 ? 'down' : 'neutral' },
      { label: 'Volume pressure (50-bar)', value: vpLast == null ? '—' : `${vpLast > 0 ? '+' : ''}${f(vpLast, 0)}%`, tone: (vpLast ?? 0) > 0 ? 'up' : 'down' },
      { label: 'MTF sources', value: sourceLabels.join(' / ') + ' (* resample · ~অপর্যাপ্ত HTF ইতিহাস)' },
      { label: 'Full-component fusion bars', value: `${fullCompBars} / ${n}` },
      { label: 'Last flip / retest', value: `${lastFlip?.text ?? '—'} / ${lastRetest?.text ?? '—'}`, tone: lastFlip?.text.startsWith('Bull') ? 'up' : lastFlip?.text.startsWith('Bear') ? 'down' : 'neutral' },
    ],
    checklist: [
      { label: `Bull confirm: ${confirmBars} HA green closes > upper buffer`, ok: bullCount >= confirmBars },
      { label: `Bear confirm: ${confirmBars} HA red closes < lower buffer`, ok: bearCount >= confirmBars },
      { label: 'HA close above fusion midline', ok: cLast > (fLast ?? cLast) },
      { label: 'Volume pressure positive (vs 50-bar avg)', ok: (vpLast ?? 0) > 0 },
    ],
    note: `TradingView "Adaptive MTF Trend Fusion [AlgoPro]" (rehtVqWA) পোর্ট: ${o.tfMode} (${sourceLabels.join(' · ')}), Heikin Ashi, ${o.maType}(${o.maLength})×${o.maWeight} + ${o.vwapMode === 'Daily' ? 'Daily VWAP' : `Rolling VWAP(${o.vwapLength})`}×${o.vwapWeight} → EMA(100) fusion midline, ATR(${o.atrLength}) EMA(${o.atrSmoothLen})×${o.volMult} বাফার, ${o.confirmBars}-ক্যান্ডেল কনফার্মেশন, Flip/Retest glow মার্কার (mainSignalSize=4, retestSignalSize=2), volume-pressure গ্রেডিয়েন্ট ফিল ও অন-চার্ট ড্যাশবোর্ড। HTF confirmed ল্যাগে আসে; * = resample, ~ = HTF ইতিহাস কম হলে উপলব্ধ কম্পোনেন্টের renormalised গড়। JMA পাবলিক Jurik সূত্রের আনুমানিক; Lightweight Charts-এ প্রকৃত blur/glow নেই তাই স্তরিত স্বচ্ছ মার্কার ও অ্যালফা-বাকেট ফিল। সিগন্যাল নিশ্চিত লাভ নয়।`,
  };
}

/* ------------------- MA test bars since [TradeStation] (SgGMKJRi) ------------------- */
/**
 * Pine v4 ১:১ পোর্ট — "MA test bars since" (© TradeStation, SgGMKJRi)।
 * ডিফল্ট length=50, src=close, matype=1 (SMA)। ১/২/৩/৪/৫ = SMA/EMA/Hull/WMA/VWMA।
 * counter = শেষবার MA স্পর্শ বা ক্রস করার পর থেকে গণনা করা বার সংখ্যা;
 * (low>avg || high<avg) হলে +1; touch (high>avg && low<avg) বা gap-cross-এ 0;
 * Pcolor = close>avg ? সবুজ : close<avg ? লাল : ধূসর (warm-up)।
 */
function maTestBarsSince(bars: Candle[]): EngineResult {
  const n = bars.length;
  if (n < 55) {
    return {
      series: [], markers: [], verdict: 'INSUFFICIENT DATA', verdictTone: 'neutral', rows: [],
      note: 'MA(50) হিসাবের জন্য কমপক্ষে ~৫৫ ক্যান্ডেল দরকার।',
    };
  }

  const length = 50;
  const closes = bars.map((b) => b.close);
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const vols = bars.map((b) => b.volume || 0);

  // Pine v4 matype=1 default (SMA); all five options implemented identically to Pine.
  const matype = 1;
  const smaVals = sma(closes, length);
  const emaVals = ema(closes, length);
  const wmaHalf = wmaSkipNull(closes, Math.max(1, Math.round(length / 2)));
  const wmaFull = wmaSkipNull(closes, length);
  const hullInput = closes.map((_, i) =>
    wmaHalf[i] != null && wmaFull[i] != null ? 2 * wmaHalf[i]! - wmaFull[i]! : null,
  );
  const hullVals = wmaSkipNull(hullInput, Math.max(1, Math.round(Math.sqrt(length))));
  const pv = closes.map((c, i) => c * vols[i]);
  const vwmaVals: (number | null)[] = Array(n).fill(null);
  let spv = 0, sv = 0;
  for (let i = 0; i < n; i++) {
    spv += pv[i]; sv += vols[i];
    if (i >= length) { spv -= pv[i - length]; sv -= vols[i - length]; }
    if (i >= length - 1) vwmaVals[i] = sv > 0 ? spv / sv : null;
  }
  const maByType: Record<number, { name: string; vals: (number | null)[] }> = {
    1: { name: 'SMA', vals: smaVals },
    2: { name: 'EMA', vals: emaVals },
    3: { name: 'HMA', vals: hullVals },
    4: { name: 'WMA', vals: wmaFull },
    5: { name: 'VWMA', vals: vwmaVals },
  };
  const chosen = maByType[matype] ?? maByType[1];
  const avg = chosen.vals;

  const counters: (number | null)[] = Array(n).fill(null);
  const counterColors: (string | null)[] = Array(n).fill(null);
  let counter = 0;
  let pColor = '#9ca3af';
  let lastReset = -1;
  for (let i = 0; i < n; i++) {
    const c = closes[i];
    const a = clean(avg[i]);
    if (a != null) {
      if (lows[i] > a || highs[i] < a) counter += 1;
      if (highs[i] > a && lows[i] < a) { counter = 0; lastReset = i; }
      if (i > 0) {
        const aPrev = clean(avg[i - 1]);
        if (aPrev != null) {
          if (c < a && closes[i - 1] > aPrev) { counter = 0; lastReset = i; }
          if (c > a && closes[i - 1] < aPrev) { counter = 0; lastReset = i; }
        }
      }
      if (c < a) pColor = '#ea3943';
      else if (c > a) pColor = '#16c784';
    }
    counters[i] = counter;
    counterColors[i] = pColor;
  }

  const lastI = n - 1;
  const count = counters[lastI] ?? 0;
  const lastColor = counterColors[lastI] ?? '#9ca3af';
  const side = lastColor === '#16c784' ? 'Above MA' : lastColor === '#ea3943' ? 'Below MA' : 'Warm-up';
  const tone: 'up' | 'down' | 'neutral' = side === 'Above MA' ? 'up' : side === 'Below MA' ? 'down' : 'neutral';
  const last = bars[lastI].close;
  const avgLast = clean(avg[lastI]);
  const resetAge = lastReset >= 0 ? lastI - lastReset : count;

  return {
    series: [
      {
        name: `${chosen.name}(${length}) · Bars since MA`,
        values: counters,
        color: '#16c784',
        colors: counterColors,
        kind: 'hist',
        scale: 'hist',
        histWidth: 3,
        pane: 'osc',
        guides: [{ value: 0, color: 'rgba(148,163,184,.35)', style: 'solid' }],
      },
    ],
    markers: [],
    verdict: `${count} bars since ${chosen.name}(${length}) · ${side}`,
    verdictTone: tone,
    badge: `${count} bars`,
    rows: [
      { label: 'MA type / length (Pine default)', value: `${chosen.name}(${length}) · close` },
      { label: 'Bars since last MA touch/cross', value: `${count} বার`, tone },
      { label: 'Last close vs MA', value: `${f(last)} vs ${f(avgLast)}`, tone },
      { label: 'Price side (histogram colour)', value: `${side} (${tone === 'up' ? 'সবুজ' : tone === 'down' ? 'লাল' : 'ধূসর'})`, tone },
      { label: 'Reset rule', value: 'high>MA ও low<MA (স্পর্শ) অথবা gap-cross' },
      { label: 'Bars since last reset', value: `${resetAge} বার` },
    ],
    checklist: [
      { label: 'সাম্প্রতিক ক্যান্ডেল সম্পূর্ণ MA-এর উপরে (low>MA)', ok: avgLast != null && lows[lastI] > avgLast },
      { label: 'সাম্প্রতিক ক্যান্ডেল সম্পূর্ণ MA-এর নিচে (high<MA)', ok: avgLast != null && highs[lastI] < avgLast },
      { label: 'এই বারে MA স্পর্শ/ক্রস → counter = 0', ok: count === 0 },
      { label: 'MA-এর উপরে ক্লোজ (বুল সাইড)', ok: side === 'Above MA' },
    ],
    note: 'TradingView "MA test bars since" (© TradeStation, SgGMKJRi) Pine v4 ১:১ কোর পোর্ট: length=50, src=close, matype=1 (SMA; কোডে SMA/EMA/HMA/WMA/VWMA সব অপশন প্রস্তুত)। হিস্টোগ্রামের মান = দাম শেষবার MA স্পর্শ বা ক্রস করার পর থেকে কত বার পার হয়েছে (টাচ/ক্রস হলে 0); সবুজ = শেষ ক্লোজ MA-এর উপরে, লাল = নিচে, ধূসর = warm-up। দৈনিক চার্টে ১ বার = ১ ট্রেডিং দিন। দাম MA থেকে দূরে থাকলে counter বাড়ে—এটি ট্রেন্ডের বয়স মাপে, কিন্তু বেশি বার হওয়া মানেই পুলব্যাক নিশ্চিত নয়; SL/রিস্ক ম্যানেজমেন্ট ছাড়া ব্যবহার করবেন না। মূল Pine-এর মতোই শুধু ওপরের অসিলেটর প্যানে linewidth=3 মোটা হিস্টোগ্রাম প্লট হয় (দামের চার্টে কোনো MA লাইন নেই)।',
  };
}

export type SequenceRunLength = 2 | 3 | 4 | 5;
export type SequenceRewardTarget = '0.5R' | '1R' | '1.5R' | '2R';

export interface SequenceSnapOptions {
  runLength: SequenceRunLength;
  tolerancePct: number;
  useRsiFilter: boolean;
  rsiLen: number;
  rsiMinLong: number;
  rsiMaxShort: number;
  takeProfitR: SequenceRewardTarget;
  enableLongTrades: boolean;
  enableShortTrades: boolean;
}

export const DEFAULT_SEQUENCE_OPTIONS: SequenceSnapOptions = {
  runLength: 5,
  tolerancePct: 0.05,
  useRsiFilter: true,
  rsiLen: 14,
  rsiMinLong: 40,
  rsiMaxShort: 60,
  takeProfitR: '1.5R',
  enableLongTrades: true,
  enableShortTrades: false,
};

const RR_BY_TARGET: Record<SequenceRewardTarget, number> = { '0.5R': 0.5, '1R': 1, '1.5R': 1.5, '2R': 2 };

/**
 * Pine v6 ১:১ পোর্ট — "Sequence Snap | RSI-Confirmed Reversal Scalper" (49jNhJXM)।
 * রিভার্সাল ক্যান্ডেলের পর runLengthটি একদিকের ক্যান্ডেল (wobble allowance সহ),
 * RSI agree করলে এন্ট্রি; SL = রিভার্সাল ক্যান্ডেলের low/high, TP = fixed R multiple।
 */
function sequenceSnap(bars: Candle[], opts?: Partial<SequenceSnapOptions>): EngineResult {
  const o: SequenceSnapOptions = { ...DEFAULT_SEQUENCE_OPTIONS, ...opts };
  const n = bars.length;
  const run = Math.min(Math.max(2, Math.round(o.runLength)), 5);
  const tol = o.tolerancePct / 100;
  const rr = RR_BY_TARGET[o.takeProfitR] ?? 1.5;
  const colBull = '#00c176';
  const colBear = '#ff3b30';

  const rsiArr = rsi(bars.map((b) => b.close), o.rsiLen);
  const rsiVal = rsiArr[n - 1] ?? 50;
  const rsiPrev = rsiArr[n - 2] ?? rsiVal;
  const rsiOkLong = !o.useRsiFilter || (rsiVal > o.rsiMinLong && rsiVal > rsiPrev);
  const rsiOkShort = !o.useRsiFilter || (rsiVal < o.rsiMaxShort && rsiVal < rsiPrev);

  const longSetup = (i: number): boolean => {
    if (i < run + 1) return false;
    const rev = bars[i - run];
    if (!(rev.close < rev.open)) return false;
    for (let k = 0; k < run; k++) {
      const c = bars[i - k];
      if (c.close <= c.open || c.low <= rev.low) return false;
      if (k < run - 1 && c.close <= bars[i - k - 1].close * (1 - tol)) return false;
    }
    return rsiOkLong;
  };
  const shortSetup = (i: number): boolean => {
    if (i < run + 1) return false;
    const rev = bars[i - run];
    if (!(rev.close > rev.open)) return false;
    for (let k = 0; k < run; k++) {
      const c = bars[i - k];
      if (c.close >= c.open || c.high >= rev.high) return false;
      if (k < run - 1 && c.close >= bars[i - k - 1].close * (1 + tol)) return false;
    }
    return rsiOkShort;
  };

  // Strategy simulation (pyramiding=0): one fixed SL and one fixed TP per position.
  const stopDisplay: (number | null)[] = Array(n).fill(null);
  const tpDisplay: (number | null)[] = Array(n).fill(null);
  const markers: Marker[] = [];
  const trades: { dir: 'Long' | 'Short'; entry: number; exit: number; stop: number; tp: number; resultR: number }[] = [];
  let pos: 'Long' | 'Short' | null = null;
  let entry = 0, stop = 0, tp = 0;

  for (let i = 0; i < n; i++) {
    const b = bars[i];
    if (pos === null) {
      if (o.enableLongTrades && longSetup(i)) {
        pos = 'Long';
        entry = b.close;
        stop = bars[i - run].low;
        tp = entry + (entry - stop) * rr;
        markers.push({ time: b.time, position: 'belowBar', color: colBull, shape: 'arrowUp', text: 'Long' });
      } else if (o.enableShortTrades && shortSetup(i)) {
        pos = 'Short';
        entry = b.close;
        stop = bars[i - run].high;
        tp = entry - (stop - entry) * rr;
        markers.push({ time: b.time, position: 'aboveBar', color: colBear, shape: 'arrowDown', text: 'Short' });
      }
    } else {
      // Conservative intrabar ordering: if both SL and TP are touched on the same bar, SL wins.
      let exited = false;
      let resultR = 0;
      if (pos === 'Long') {
        if (b.low <= stop) { resultR = (stop - entry) / Math.max(entry - stop, 1e-9); exited = true; }
        else if (b.high >= tp) { resultR = (tp - entry) / Math.max(entry - stop, 1e-9); exited = true; }
      } else {
        if (b.high >= stop) { resultR = (entry - stop) / Math.max(stop - entry, 1e-9); exited = true; }
        else if (b.low <= tp) { resultR = (entry - tp) / Math.max(stop - entry, 1e-9); exited = true; }
      }
      if (exited) {
        trades.push({ dir: pos, entry, exit: i, stop, tp, resultR });
        pos = null;
      }
    }
    if (pos !== null) {
      stopDisplay[i] = stop;
      tpDisplay[i] = tp;
    }
  }

  const lastSetupLong = longSetup(n - 1);
  const lastSetupShort = shortSetup(n - 1);
  const posText = pos ?? 'FLAT';
  const wins = trades.filter((t) => t.resultR > 0).length;
  const hitRate = trades.length ? (wins / trades.length) * 100 : null;
  const totalR = trades.reduce((s, t) => s + t.resultR, 0);
  const verdictTone: 'up' | 'down' | 'neutral' = pos === 'Long' || (o.enableLongTrades && lastSetupLong) ? 'up'
    : pos === 'Short' || (o.enableShortTrades && lastSetupShort) ? 'down' : 'neutral';
  const verdict = pos ? `${pos} OPEN · ${o.takeProfitR} target` : lastSetupLong && o.enableLongTrades ? 'LONG SETUP'
    : lastSetupShort && o.enableShortTrades ? 'SHORT SETUP' : 'FLAT · No sequence';

  const dashboardRows: SummaryRow[] = [
    { label: 'Position', value: posText, tone: pos === 'Long' ? 'up' : pos === 'Short' ? 'down' : 'neutral' },
    { label: 'RSI', value: f(rsiVal, 1), tone: rsiVal > o.rsiMinLong ? 'up' : rsiVal < o.rsiMaxShort ? 'down' : 'neutral' },
    { label: 'Run Length', value: `${run} candles` },
    { label: 'Wobble Allowance', value: `${f(o.tolerancePct, 2)}%` },
    { label: 'RSI Filter', value: o.useRsiFilter ? 'ON' : 'OFF', tone: o.useRsiFilter ? 'up' : 'neutral' },
    { label: 'Longs / Shorts', value: `${o.enableLongTrades ? 'ON' : 'OFF'} / ${o.enableShortTrades ? 'ON' : 'OFF'}` },
    { label: 'Target', value: o.takeProfitR },
    { label: 'Backtest', value: `${trades.length} trades · ${hitRate == null ? '—' : f(hitRate, 0) + '%'} · ${f(totalR, 1)}R`, tone: totalR > 0 ? 'up' : totalR < 0 ? 'down' : 'neutral' },
  ];

  return {
    series: [
      { name: 'Stop Loss', values: stopDisplay, color: colBear, pane: 'price', width: 2 },
      { name: 'Take Profit', values: tpDisplay, color: colBull, pane: 'price', width: 2 },
    ],
    markers: markers.slice(-120),
    verdict,
    verdictTone,
    badge: posText,
    dashboard: { title: 'SEQUENCE SNAP | RSI-CONFIRMED REVERSAL SCALPER', rows: dashboardRows },
    rows: [
      { label: `RSI (${o.rsiLen})`, value: `${f(rsiVal, 1)} ${rsiVal > rsiPrev ? '↑' : rsiVal < rsiPrev ? '↓' : '→'}`, tone: rsiVal > o.rsiMinLong ? 'up' : rsiVal < o.rsiMaxShort ? 'down' : 'neutral' },
      { label: 'RSI agreement', value: o.useRsiFilter ? `Long >${o.rsiMinLong} ↑ · Short <${o.rsiMaxShort} ↓` : 'OFF' },
      { label: 'Pattern (last bar)', value: `Long ${lastSetupLong ? 'YES' : 'NO'} · Short ${lastSetupShort ? 'YES' : 'NO'}` },
      { label: 'Run / wobble', value: `${run} candles · ${f(o.tolerancePct, 2)}%` },
      { label: 'Position / SL / TP', value: pos ? `${pos} · ${f(pos === 'Long' ? stop : stop)} / ${f(tp)}` : 'FLAT' },
      { label: 'Closed trades (simulated)', value: `${trades.length} · win ${hitRate == null ? '—' : f(hitRate, 0) + '%'} · ${f(totalR, 1)}R`, tone: totalR > 0 ? 'up' : totalR < 0 ? 'down' : 'neutral' },
    ],
    checklist: [
      { label: `Reversal candle ${run} bars back vs run direction`, ok: longSetup(n - 1) || shortSetup(n - 1) },
      { label: o.useRsiFilter ? `RSI ${f(rsiVal, 1)} agrees with direction` : 'RSI filter OFF', ok: o.useRsiFilter ? (rsiOkLong || rsiOkShort) : true },
      { label: 'Flat (pyramiding = 0)', ok: pos === null },
    ],
    note: `TradingView "Sequence Snap | RSI-Confirmed Reversal Scalper" (49jNhJXM) Pine v6 পোর্ট: reversal candle + ${run}টি একদিকের ক্যান্ডেল (wobble ${f(o.tolerancePct, 2)}%) + Wilder RSI(${o.rsiLen}) ফিল্টার (Long >${o.rsiMinLong} ও বাড়ছে / Short <${o.rsiMaxShort} ও কমছে), SL = reversal low/high, TP = ${o.takeProfitR} fixed। চার্টে SL/TP লাইন শুধু পজিশন চলাকালে দেখানো হয় (Pine style_linebr)। সিমুলেটেড ব্যাকটেস্টে একই বারে SL ও TP ছুঁয়ে গেলে SL-কে আগে ধরা হয়েছে (conservative); আসল strategy broker-fill ও কমিশন/স্লিপেজ হিসাব করে না। DSE-তে প্রাইস লিমিট/হল্টে SL/TP ফিল হওয়া নিশ্চিত নয়; কোনো সিগন্যাল লাভের গ্যারান্টি নয়।`,
  };
}

/** TradingView-equivalent script inputs exposed in Indicator Lab. */
export interface IndicatorOptions extends Partial<AdaptiveFusionOptions>, Partial<SequenceSnapOptions>, HtfMacdOptions {
  /** Pine strategy order direction for Price & Volume Breakout (default Long). */
  orderDirection?: BreakoutDirection;
}

export function computeIndicator(id: IndicatorId, bars: Candle[], mtf?: MtfBars | null, options?: IndicatorOptions): EngineResult {
  if (!bars || bars.length < 15) return empty('কমপক্ষে ১৫ ক্যান্ডেল লাগবে।');
  switch (id) {
    case 'macd5': return macd5(bars);
    case 'spectra': return spectra(bars);
    case 'confluence': return confluence(bars);
    case 'zeroloop4in1': return zeroloop4in1(bars);
    case 'primewave': return primewave(bars, mtf);
    case 'kalman': return kalman(bars);
    case 'earlyswing': return earlyswing(bars);
    case 'zigzag': return zigzag(bars);
    case 'alphax': return alphax(bars);
    case 'trendmom': return trendmom(bars);
    case 'adaptiveRsi': return adaptiveRsi(bars);
    case 'rsiPattern': return rsiPattern(bars);
    case 'trendduration': return trendduration(bars);
    case 'viprasol': return viprasol(bars);
    case 'ichimokulunqfx': return ichimokuLunqfx(bars);
    case 'pricevolbreakout': return priceVolBreakout(bars, options?.orderDirection ?? 'Long');
    case 'adaptivemtffusion': return adaptiveMtfFusion(bars, mtf, options);
    case 'matestbarssince': return maTestBarsSince(bars);
    case 'sequencesnap': return sequenceSnap(bars, options);
    case 'macdHtfPanels': return computeHtfMacdPanels(bars, mtf, options);
    case "obsidian": return computeExtraIndicator("obsidian", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "volpower": return computeExtraIndicator("volpower", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "volflow": return computeExtraIndicator("volflow", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "vesper": return computeExtraIndicator("vesper", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "smc200": return computeExtraIndicator("smc200", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "reactivetrail": return computeExtraIndicator("reactivetrail", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "psar200macd": return computeExtraIndicator("psar200macd", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "adaptiveSTai": return computeExtraIndicator("adaptiveSTai", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "gann": return computeExtraIndicator("gann", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "volprofile": return computeExtraIndicator("volprofile", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "pressurewave": return computeExtraIndicator("pressurewave", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "trendangle": return computeExtraIndicator("trendangle", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "markettmatrix": return computeExtraIndicator("markettmatrix", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "nextcandle": return computeExtraIndicator("nextcandle", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "fourier": return computeExtraIndicator("fourier", bars, mtf) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "scottgo": return computeExtraIndicator("scottgo", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "aroonflow": return computeExtraIndicator("aroonflow", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "mtfverdict": return computeExtraIndicator("mtfverdict", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "mtfConfluenceGauge": return computeExtraIndicator("mtfConfluenceGauge", bars, mtf) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "alphaxsniper": return computeExtraIndicator("alphaxsniper", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "liquiditysweep": return computeExtraIndicator("liquiditysweep", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "aroonfresh": return computeExtraIndicator("aroonfresh", bars) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    case "rsipro": return computeExtraIndicator("rsipro", bars, mtf) ?? empty('ইনডিকেটর প্রস্তুত নয়।');
    default: return empty('অজানা ইনডিকেটর।');
  }
}
