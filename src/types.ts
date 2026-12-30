export interface Quote {
  symbol: string;
  name: string;
  sector: string;
  ref: number;
  div: number;
  cap: string;
  price: number;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  change: number;
  changePct: number;
  board?: string;
  category?: string;
  updatedAt: number;
}

export interface SessionInfo {
  isOpen: boolean;
  phase: string;
  tradingDay: boolean;
  date?: string;
  opening?: string;
  closing?: string;
  tradeTime?: string;
}

export interface RealHistoryRange {
  symbols: number;
  bars: number;
  from: string | null;
  to: string | null;
  version?: number;
}

export interface SourceInfo {
  priceSource: string;
  historySource: string;
  live: boolean;
  session: SessionInfo | null;
  lastQuoteUpdate: number;
  quoteAgeMs?: number;
  stale?: boolean;
  symbolCount: number;
  indices: number;
  /** True when at least one symbol has imported real daily OHLCV. */
  dailyReal?: boolean;
  /** True when at least one symbol has live-recorded intraday candles. */
  intradayReal?: boolean;
  realHistory?: {
    daily: RealHistoryRange;
    intraday: RealHistoryRange;
    updatedAt?: number;
  };
}

export interface IndexPoint {
  label: string;
  value: number;
}

export interface IndexChartPayload {
  code: string;
  range: string;
  points: IndexPoint[];
  updatedAt: number;
  source: string;
}

export interface MarketIndex {
  symbol: string;
  name: string;
  region: string;
  value: number;
  prevClose: number;
  change: number;
  changePct: number;
  decimals: number;
  updatedAt: number;
}

export interface Sector {
  sector: string;
  color: string;
  changePct: number;
  count: number;
  advancers: number;
  decliners: number;
  leaders: { symbol: string; changePct: number }[];
}

export interface Breadth {
  advancers: number;
  decliners: number;
  unchanged: number;
  totalVolume: number;
  updatedAt: number;
}

export interface NewsItem {
  id: string;
  demo?: boolean;
  sentimentUnverified?: boolean;
  headline: string;
  source: string;
  sentiment: number;
  tag: string;
  symbol: string;
  publishedAt: number;
}

export interface Candle {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface HistoryPayload {
  symbol: string;
  tf: string;
  bars: Candle[];
  /** Per-symbol: whether the bars actually come from real data. */
  real?: { daily: boolean; intraday: boolean; intradayTf: boolean };
}

export interface Alert {
  id: string;
  symbol: string;
  type: 'priceAbove' | 'priceBelow' | 'changeAbove' | 'changeBelow' | 'stopLoss';
  value: number;
  note: string;
  enabled: boolean;
  triggered: boolean;
  createdAt: number;
  triggeredAt?: number;
  message?: string;
}

export interface Holding {
  id: string;
  symbol: string;
  quantity: number;
  avgCost: number;
  stopLoss: number | null;
  addedAt: number;
  price?: number;
  changePct?: number;
  value?: number;
  invested?: number;
  pnl?: number;
  pnlPct?: number;
  stopLossHit?: boolean;
}

export interface PortfolioPayload {
  holdings: Holding[];
  totals: {
    invested: number;
    value: number;
    pnl: number;
    pnlPct: number;
    dayPnl: number;
    stopLossHits: number;
  };
}

export interface ScreenerRow {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  volume: number;
  score: number;
  strengthScore: number;
  fastScore: number;
  rsi: number;
  ret5: number;
  ret20: number;
  volSpike: number;
  trend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
  streak: number;
  atr: number;
  rank: number;
}


export interface HaltMomentumRow {
  rank: number;
  trend?: string;
  trendStrength?: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  volume: number;
  streak: number;
  bestStreak: number;
  avgGainPct: number;
  upperPrice: number;
  remainingPct: number;
  daysToHalt: number;
  extraDays: number;
  possibleStreak: number;
  continuationPct: number;
  volumeRatio: number;
  haltScore: number;
}

export interface HighMoveRow {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  window: number;
  returnPct: number;
  atrPct: number;
  volumeRatio: number;
  breakout: boolean;
  targetPct: number;
  target1: number;
  target2: number;
  stop: number;
  timeDays: number;
  moveScore: number;
}

export interface VolumeSpikeRow {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  volume: number;
  avgVol20: number;
  volRatio: number;
  turnover: number;
  ret5: number;
  ret20: number;
  rsi: number;
  streak: number;
  atrPct: number;
  trend: string;
  spikeScore: number;
  realBars: number;
}

export interface RisingRow {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  streak: number;
  bestStreak: number;
  ret1: number;
  ret3: number;
  ret5: number;
  ret20: number;
  rsi: number;
  volRatio: number;
  breakout: boolean;
  aboveMeanPct: number;
  atrPct: number;
  trend: string;
  riseScore: number;
  realBars: number;
}

export interface CircuitRunRow {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  run: number;
  total: number;
  haltTotal?: number;
  atLimit: boolean;
  lastCircuit: string | null;
  lastCircuitHalt: boolean;
  daysSinceLastCircuit?: number;
  recent?: boolean;
  provisional: boolean;
  avgGainPct: number;
  avgVolRatio: number | null;
  streak: number;
  ret5: number;
  rsi: number;
  trend: string;
  circuitScore: number;
  realBars: number;
  pattern: string;
}

export interface HorizonStat {
  upPct: number | null;
  downPct: number | null;
  samples: number;
}

export interface UpRankRow {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  volume: number;
  volRatio: number;
  rsi: number;
  trend: string;
  trendStrength: number;
  ret5: number;
  ret20: number;
  h3: HorizonStat;
  h5: HorizonStat;
  h8: HorizonStat;
  h10: HorizonStat;
  avgUpPct: number;
  avgDownPct: number;
  maxDownPct: number;
  score: number;
  confidence: 'High' | 'Medium' | 'Low';
  samples: number;
  realBars: number;
}

export interface SetupStat {
  hitPct: number | null;
  samples: number;
  hit3Pct: number | null;
  samples3: number;
}

export interface MomentumPayload {
  window: number;
  circuitPct: number;
  generatedAt: number;
  halt: HaltMomentumRow[];
  move: HighMoveRow[];
  volumeSpike: VolumeSpikeRow[];
  rising: RisingRow[];
  upperCircuit: CircuitRunRow[];
  upRank?: UpRankRow[];
  stats: {
    realDays: number;
    symbols: number;
    volumeSpike: SetupStat;
    rising: SetupStat;
    upperCircuit: SetupStat;
  };
}

export interface BestMonthBase {
  bestMonth: number;
  bestMonthLabel: string;
  bestMonthAvg: number;
  bestMonthSamples: number;
  bestMonthBest: number;
  bestYear: number;
  bestReturn: number;
  bestFrom: string;
  bestTo: string;
  trendStart: string;
}

export interface BestMonthStock extends BestMonthBase {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
}

export interface BestMonthSector extends BestMonthBase {
  sector: string;
  count: number;
  leaders: string[];
}

export interface BestMonthPayload {
  stocks: BestMonthStock[];
  sectors: BestMonthSector[];
  generatedAt: number;
}

export interface CompanyInfo {
  symbol: string;
  name: string;
  sector: string;
  cap: string;
  div: number;
  quote: Quote;
  dividends: { year: string; type: string; rate: number | null; summary?: string; body?: string; date?: string; exDate: string; recordDate: string; paymentDate: string; status: string; demo?: boolean }[];
  disclosures?: { id: string; type: string; date: string; summary: string; body: string }[];
  stats: { high52: number; low52: number; avgVolume: number; yieldPct: number; realBars?: number; realSource?: boolean };
}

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
  /** 25th–75th percentile of historical hit times (typical range). */
  range: [number, number] | null;
  min: number | null;
  max: number | null;
  /** Samples that never reached the target inside the lookahead window. */
  misses: number;
  lookahead: number;
  fastPct: number;
  fastMove: boolean;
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
  baseRate?: number;
  window?: number;
  samples: number;
  overall?: number;
  up?: { samples: number; accuracy: number };
  down?: { samples: number; accuracy: number };
  source?: 'real' | 'modelled';
  realBars?: number;
  note?: string;
}

export interface NextDayOutlook {
  ready: boolean;
  note?: string;
  symbol?: string;
  signalTf?: string;
  anchorPrice?: number;
  realPrevClose?: number;
  insufficientClasses?: boolean;
  liftPct?: number;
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
  conflicted?: boolean;
  upProbability?: number;
  downProbability?: number;
  accuracy?: SignalAccuracy;
}

export interface TradeSetup {
  signalTf?: string;
  trend: string;
  entry: number;
  buyZone: [number, number];
  stopLoss: number;
  riskPerShare: number;
  targets: number[];
  circuitCap?: number;
  targetsBeyondCircuit?: number;
  support: number;
  resistance: number;
  fib618: number;
  atr: number;
  rsi: number;
  score: number;
  suggestion: string;
  warnings?: string[];
  reasons: string[];
}

export interface AnalysisPayload {
  symbol: string;
  price?: number;
  tf: string;
  signalTf?: string;
  forecast: Forecast;
  nextDay: NextDayOutlook;
  accuracy: SignalAccuracy;
  setup: TradeSetup | null;
  patterns: PatternSignal[];
}

export interface RankBatchSymbol {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  prevClose: number | null;
  volume: number;
  changePct: number;
  board: string | null;
  /** Compact [open, high, low, close, volume] arrays. */
  bars: number[][];
  forecast: Forecast;
  setup: TradeSetup | null;
  accuracy: SignalAccuracy;
  htf: { trend: string; strength: number };
}

export interface RankBatchPayload {
  tf: string;
  signalTf: string;
  generatedAt: number;
  symbols: Record<string, RankBatchSymbol>;
}

export type AlertDraft = Pick<Alert, 'symbol' | 'type' | 'value' | 'note' | 'enabled'>;
export type HoldingDraft = Pick<Holding, 'symbol' | 'quantity' | 'avgCost' | 'stopLoss'>;

export interface TomorrowCandidateRow {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  price: number;
  prevClose: number;
  changePct: number;
  gapPct: number | null;
  closeLoc: number;
  upperCircuitApprox: number;
  headroomPct: number;
  volume: number;
  trades: number;
  board: string;
  category: string;
}

export interface TomorrowCandidatesPayload {
  generatedAt: number;
  session: SessionInfo | null;
  priceSource: string;
  live?: boolean;
  demo?: boolean;
  stale?: boolean;
  historyVerified: boolean;
  modelledFields: string[];
  caveats: string[];
  rows: TomorrowCandidateRow[];
}
