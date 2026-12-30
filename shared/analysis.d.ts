import type { Candle } from './indicators.js';

export interface PatternSignal {
  name: string;
  type: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  hint: string;
  index: number;
  time: string;
  price: number;
}

export interface DirectionForecast {
  candles: number | null;
  average: number | null;
  probability: number;
  samples: number;
  fast: number;
}

export interface MoveRange {
  bars: number[];
  up1: number;
  down1: number;
  up5: number;
  down5: number;
  pct1: number;
  pct5: number;
}

export interface Forecast {
  ready: boolean;
  signalTf?: string;
  note?: string;
  trend?: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  trendStrength?: number;
  atrPct?: number;
  thresholdPct?: number;
  price?: number;
  support?: number;
  resistance?: number;
  moveRange?: MoveRange;
  up?: DirectionForecast;
  down?: DirectionForecast;
  patterns?: PatternSignal[];
  supertrend?: 'BULLISH' | 'BEARISH';
  confidence?: number;
}

export interface SignalAccuracy {
  ready: boolean;
  window?: number;
  samples: number;
  overall?: number;
  up?: { samples: number; accuracy: number };
  down?: { samples: number; accuracy: number };
  note?: string;
}

export interface NextDayOutlook {
  ready: boolean;
  note?: string;
  symbol?: string;
  prevClose?: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  direction?: 'UP' | 'DOWN';
  directionLabel?: string;
  changePct?: number;
  rangePct?: number;
  atr?: number;
  atrPct?: number;
  bias?: number;
  confidence?: number;
  reliable?: boolean;
  upProbability?: number;
  downProbability?: number;
  accuracy?: SignalAccuracy;
}

export interface TradeSetup {
  symbol?: string;
  trend: string;
  entry: number;
  buyZone: [number, number];
  stopLoss: number;
  riskPerShare: number;
  targets: number[];
  support: number;
  resistance: number;
  fib618: number;
  atr: number;
  rsi: number;
  score: number;
  suggestion: string;
  reasons: string[];
}

export function detectPatterns(candles: Candle[]): PatternSignal[];
export function forecast(candles: Candle[], opts?: Record<string, unknown>): Forecast;
export function tradeSetup(candles: Candle[]): TradeSetup | null;
export function signalAccuracy(candles: Candle[], limit?: number): SignalAccuracy;
export function nextDayOutlook(candles: Candle[], fc?: Forecast, acc?: SignalAccuracy): NextDayOutlook;
export function rankByScore<T extends { score: number }>(items: T[]): T[];
