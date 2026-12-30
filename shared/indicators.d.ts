export interface Candle {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function sma(values: number[], period: number): (number | null)[];
export function ema(values: number[], period: number): (number | null)[];
export function rsi(closes: number[], period?: number): (number | null)[];
export function macd(
  closes: number[],
  fast?: number,
  slow?: number,
  signalPeriod?: number,
): { macd: (number | null)[]; signal: (number | null)[]; histogram: (number | null)[] };
export function bollinger(
  closes: number[],
  period?: number,
  multiplier?: number,
): { upper: (number | null)[]; middle: (number | null)[]; lower: (number | null)[] };
export function atr(candles: Candle[], period?: number): (number | null)[];
export function stochastic(
  candles: Candle[],
  period?: number,
  smoothK?: number,
  smoothD?: number,
): { k: (number | null)[]; d: (number | null)[] };
export function vwap(candles: Candle[]): number[];
export function supertrend(
  candles: Candle[],
  period?: number,
  multiplier?: number,
): {
  line: (number | null)[];
  direction: number[];
  upperBand: (number | null)[];
  lowerBand: (number | null)[];
};
export function fibonacci(high: number, low: number): { ratio: number; price: number }[];
export function pivotPoints(candle: Candle): Record<'pivot' | 'r1' | 'r2' | 'r3' | 's1' | 's2' | 's3', number>;
export function slope(values: (number | null)[], period?: number): number;
export function aggregate(candles: Candle[], factor: number): Candle[];
export function trendState(closes: number[]): {
  trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  strength: number;
  e20: number | null;
  e50: number | null;
  slope20: number;
  slope50: number;
};
export function strengthScore(candles: Candle[]): {
  score: number;
  parts: Record<string, number>;
  rsi: number | null;
  ret5: number;
  ret20: number;
  volSpike: number;
  trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  atr: number | null;
};
