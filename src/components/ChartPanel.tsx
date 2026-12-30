import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type LogicalRange,
  type MouseEventParams,
  type Time,
} from 'lightweight-charts';
import {
  Activity,
  BarChart3,
  CandlestickChart,
  Eye,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { bollinger, ema, macd, rsi, stochastic, supertrend, vwap } from '../../shared/indicators';
import { detectPatterns } from '../../shared/analysis';
import { api } from '../lib/api';
import { num as fmtNum } from '../lib/format';
import type { Candle, Forecast, Quote } from '../types';

export interface IndicatorFlags {
  ema20: boolean;
  ema50: boolean;
  ema200: boolean;
  sma20: boolean;
  bollinger: boolean;
  vwap: boolean;
  supertrend: boolean;
  rsi: boolean;
  macd: boolean;
  stochastic: boolean;
  patterns: boolean;
}

const DEFAULT_FLAGS: IndicatorFlags = {
  ema20: true,
  ema50: true,
  ema200: false,
  sma20: false,
  bollinger: false,
  vwap: false,
  supertrend: false,
  rsi: true,
  macd: true,
  stochastic: false,
  patterns: true,
};

const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W', '1M'];

const CHART_OPTS = {
  layout: {
    background: { type: ColorType.Solid, color: '#131722' },
    textColor: '#b2b5be',
    fontSize: 11,
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif",
  },
  grid: {
    vertLines: { color: '#2a2e39' },
    horzLines: { color: '#2a2e39' },
  },
  crosshair: {
    mode: CrosshairMode.Normal,
    vertLine: { color: '#758696', width: 1 as const, style: LineStyle.Dashed, labelBackgroundColor: '#363a45' },
    horzLine: { color: '#758696', width: 1 as const, style: LineStyle.Dashed, labelBackgroundColor: '#363a45' },
  },
  rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.08, bottom: 0.2 } },
  timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 4 },
  handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
  handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
};

function asTime(t: string | number): Time {
  return (typeof t === 'number' ? t : t) as Time;
}

const line = (color: string, width = 1, style = LineStyle.Solid) => ({ color, lineWidth: width as 1 | 2, style });

interface Props {
  symbol: string;
  tf: string;
  onTfChange: (tf: string) => void;
  quote?: Quote;
  forecast?: Forecast | null;
  onBarsChange?: (bars: Candle[]) => void;
}

export default function ChartPanel({ symbol, tf, onTfChange, quote, forecast, onBarsChange }: Props) {
  const mainEl = useRef<HTMLDivElement>(null);
  const rsiEl = useRef<HTMLDivElement>(null);
  const macdEl = useRef<HTMLDivElement>(null);
  const stochEl = useRef<HTMLDivElement>(null);
  const main = useRef<IChartApi | null>(null);
  const rsiChart = useRef<IChartApi | null>(null);
  const macdChart = useRef<IChartApi | null>(null);
  const stochChart = useRef<IChartApi | null>(null);
  const candleSeries = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeries = useRef<ISeriesApi<'Histogram'> | null>(null);
  const overlaySeries = useRef<ISeriesApi<'Line'>[]>([]);
  const rsiSeries = useRef<{ k?: ISeriesApi<'Line'>; d?: ISeriesApi<'Line'> }>({});
  const macdSeries = useRef<{ line?: ISeriesApi<'Line'>; signal?: ISeriesApi<'Line'>; hist?: ISeriesApi<'Histogram'> }>({});
  const stochSeries = useRef<{ k?: ISeriesApi<'Line'>; d?: ISeriesApi<'Line'> }>({});
  const barsRef = useRef<Candle[]>([]);
  const flagsRef = useRef<IndicatorFlags>(DEFAULT_FLAGS);
  const syncing = useRef(false);
  const rsiGuides = useRef<IPriceLine[]>([]);
  const stochGuides = useRef<IPriceLine[]>([]);
  const fittedKey = useRef('');

  const [flags, setFlags] = useState<IndicatorFlags>(DEFAULT_FLAGS);
  const [bars, setBars] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [hover, setHover] = useState<{ index: number; candle: Candle } | null>(null);
  const [showFlags, setShowFlags] = useState(false);

  flagsRef.current = flags;

  const toggle = (key: keyof IndicatorFlags) => setFlags((f) => ({ ...f, [key]: !f[key] }));

  /* ---------------------------------------------------------- data fetch */
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .history(symbol, tf)
      .then((payload) => {
        if (!alive) return;
        barsRef.current = payload.bars;
        setBars(payload.bars);
        onBarsChange?.(payload.bars);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // onBarsChange is intentionally excluded to avoid refetch loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, tf]);

  /* ------------------------------------------------------ chart creation */
  useEffect(() => {
    if (!mainEl.current || !rsiEl.current || !macdEl.current || !stochEl.current) return;

    const chart = createChart(mainEl.current, { ...CHART_OPTS, autoSize: true });
    const rsiC = createChart(rsiEl.current, {
      ...CHART_OPTS,
      autoSize: true,
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.12, bottom: 0.12 } },
      timeScale: { ...CHART_OPTS.timeScale, visible: false },
      handleScroll: false,
      handleScale: false,
    });
    const macdC = createChart(macdEl.current, {
      ...CHART_OPTS,
      autoSize: true,
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.1, bottom: 0.1 } },
      timeScale: { ...CHART_OPTS.timeScale, visible: false },
      handleScroll: false,
      handleScale: false,
    });
    const stochC = createChart(stochEl.current, {
      ...CHART_OPTS,
      autoSize: true,
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.1, bottom: 0.1 } },
      timeScale: { ...CHART_OPTS.timeScale, visible: false },
      handleScroll: false,
      handleScale: false,
    });

    const candles = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderUpColor: '#26a69a',
      borderDownColor: '#ef5350',
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
      priceLineColor: '#2962ff',
      priceLineStyle: LineStyle.Dotted,
    });
    const volume = chart.addHistogramSeries({
      priceScaleId: 'vol',
      priceFormat: { type: 'volume' },
      priceLineVisible: false,
      lastValueVisible: false,
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.83, bottom: 0 } });

    rsiSeries.current = {
      k: rsiC.addLineSeries(line('#c084fc', 2)),
      d: rsiC.addLineSeries(line('#64748b', 1, LineStyle.Dashed)),
    };
    macdSeries.current = {
      hist: macdC.addHistogramSeries({ priceScaleId: 'hist', priceLineVisible: false, lastValueVisible: false }),
      line: macdC.addLineSeries(line('#38bdf8', 2)),
      signal: macdC.addLineSeries(line('#f5b942', 1)),
    };
    macdC.priceScale('hist').applyOptions({ scaleMargins: { top: 0.78, bottom: 0.04 }, visible: false });
    stochSeries.current = {
      k: stochC.addLineSeries(line('#2dd4bf', 2)),
      d: stochC.addLineSeries(line('#fb7185', 1)),
    };

    main.current = chart;
    rsiChart.current = rsiC;
    macdChart.current = macdC;
    stochChart.current = stochC;
    candleSeries.current = candles;
    volumeSeries.current = volume;

    const syncFrom = (source: IChartApi, range: LogicalRange | null) => {
      if (!range || syncing.current) return;
      syncing.current = true;
      for (const c of [chart, rsiC, macdC, stochC]) {
        if (c !== source) c.timeScale().setVisibleLogicalRange(range);
      }
      window.setTimeout(() => { syncing.current = false; }, 0);
    };
    const unsubscribe: Array<() => void> = [];
    for (const c of [chart, rsiC, macdC, stochC]) {
      const handler = (range: LogicalRange | null) => syncFrom(c, range);
      c.timeScale().subscribeVisibleLogicalRangeChange(handler);
      unsubscribe.push(() => c.timeScale().unsubscribeVisibleLogicalRangeChange(handler));
    }

    chart.subscribeCrosshairMove((param: MouseEventParams) => {
      const idx = param.logical as number | undefined;
      const data = idx == null ? undefined : barsRef.current[idx];
      if (idx == null || !data) {
        setHover(null);
        return;
      }
      setHover({ index: idx, candle: data });
    });

    return () => {
      for (const off of unsubscribe) off();
      chart.remove();
      rsiC.remove();
      macdC.remove();
      stochC.remove();
      main.current = null;
      rsiChart.current = null;
      macdChart.current = null;
      stochChart.current = null;
      candleSeries.current = null;
      volumeSeries.current = null;
      overlaySeries.current = [];
      rsiGuides.current = [];
      stochGuides.current = [];
      fittedKey.current = '';
    };
  }, []);

  /* ------------------------------------------------------- series updates */
  useEffect(() => {
    const chart = main.current;
    const candles = candleSeries.current;
    const volume = volumeSeries.current;
    if (!chart || !candles || !volume || !bars.length) return;

    // One bad marker/data point must not take down the whole sheet.
    try {
      for (const s of overlaySeries.current) chart.removeSeries(s);
      overlaySeries.current = [];

      const times = bars.map((b) => asTime(b.time));
      candles.setData(
        bars.map((b) => ({
          time: asTime(b.time),
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        })),
      );
      volume.setData(
        bars.map((b) => ({
          time: asTime(b.time),
          value: b.volume,
          color: b.close >= b.open ? 'rgba(38,166,154,.5)' : 'rgba(239,83,80,.5)',
        })),
      );

      const closes = bars.map((b) => b.close);
      const addLine = (values: (number | null)[], color: string, width = 1, style = LineStyle.Solid) => {
        const series = chart.addLineSeries(line(color, width, style));
        const points: { time: Time; value: number }[] = [];
        values.forEach((v, i) => {
          if (v != null && Number.isFinite(v)) points.push({ time: times[i], value: v });
        });
        series.setData(points);
        overlaySeries.current.push(series);
      };

      if (flags.ema20) addLine(ema(closes, 20), '#38bdf8', 2);
      if (flags.ema50) addLine(ema(closes, 50), '#f5b942', 2);
      if (flags.ema200) addLine(ema(closes, 200), '#c084fc', 2);
      if (flags.sma20) addLine(new Array(bars.length).fill(0).map((_, i) => closes.slice(Math.max(0, i - 19), i + 1).reduce((a, b) => a + b, 0) / Math.min(20, i + 1)), '#94a3b8', 1, LineStyle.Dashed);
      if (flags.bollinger) {
        const bb = bollinger(closes, 20, 2);
        addLine(bb.upper, '#60a5fa', 1, LineStyle.Dashed);
        addLine(bb.middle, '#94a3b8', 1);
        addLine(bb.lower, '#60a5fa', 1, LineStyle.Dashed);
      }
      if (flags.vwap) addLine(vwap(bars), '#fbbf24', 2);
      if (flags.supertrend) addLine(supertrend(bars, 10, 3).line, '#22d3ee', 2);

      // Recreate the RSI guides instead of stacking a new pair on every update.
      for (const guide of rsiGuides.current) rsiSeries.current.k?.removePriceLine(guide);
      rsiGuides.current = [];
      if (flags.rsi && rsiSeries.current.k && rsiSeries.current.d) {
        const r = rsi(closes, 14);
        const pts = r.map((v, i) => ({ time: times[i], value: v ?? 50 }));
        rsiSeries.current.k.setData(pts);
        rsiSeries.current.d.setData(r.map((_, i) => ({ time: times[i], value: 50 })));
        rsiGuides.current = [
          rsiSeries.current.k.createPriceLine({ price: 70, color: 'rgba(239,83,80,.4)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: '' }),
          rsiSeries.current.k.createPriceLine({ price: 30, color: 'rgba(38,166,154,.4)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: '' }),
        ];
      } else {
        rsiSeries.current.k?.setData([]);
        rsiSeries.current.d?.setData([]);
      }

      if (flags.macd && macdSeries.current.line && macdSeries.current.signal && macdSeries.current.hist) {
        const m = macd(closes);
        const mk = (vals: (number | null)[]) => vals.map((v, i) => ({ time: times[i], value: v ?? 0 })) as { time: Time; value: number }[];
        macdSeries.current.line.setData(mk(m.macd));
        macdSeries.current.signal.setData(mk(m.signal));
        macdSeries.current.hist.setData(
          m.histogram.map((v, i) => ({ time: times[i], value: v ?? 0, color: (v ?? 0) >= 0 ? 'rgba(38,166,154,.5)' : 'rgba(239,83,80,.5)' })) as {
            time: Time;
            value: number;
            color: string;
          }[],
        );
      } else {
        macdSeries.current.line?.setData([]);
        macdSeries.current.signal?.setData([]);
        macdSeries.current.hist?.setData([]);
      }

      for (const guide of stochGuides.current) stochSeries.current.k?.removePriceLine(guide);
      stochGuides.current = [];
      if (flags.stochastic && stochSeries.current.k && stochSeries.current.d) {
        const s = stochastic(bars, 14, 3, 3);
        stochSeries.current.k.setData(s.k.map((v, i) => ({ time: times[i], value: v ?? 50 })));
        stochSeries.current.d.setData(s.d.map((v, i) => ({ time: times[i], value: v ?? 50 })));
        stochGuides.current = [
          stochSeries.current.k.createPriceLine({ price: 80, color: 'rgba(239,83,80,.4)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: '' }),
          stochSeries.current.k.createPriceLine({ price: 20, color: 'rgba(38,166,154,.4)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: '' }),
        ];
      } else {
        stochSeries.current.k?.setData([]);
        stochSeries.current.d?.setData([]);
      }

      if (flags.patterns) {
        // detectPatterns() is newest-first; lightweight-charts requires ascending time.
        const seen = new Set<string>();
        const signals = detectPatterns(bars)
          .slice(0, 14)
          .filter((s) => bars[s.index] != null)
          .sort((a, b) => a.index - b.index)
          .filter((s) => {
            const key = `${String(bars[s.index].time)}|${s.name}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        candles.setMarkers(
          signals.map((s) => ({
            time: asTime(bars[s.index].time),
            position: s.type === 'bullish' ? ('belowBar' as const) : s.type === 'bearish' ? ('aboveBar' as const) : ('inBar' as const),
            color: s.type === 'bullish' ? '#26a69a' : s.type === 'bearish' ? '#ef5350' : '#94a3b8',
            shape: s.type === 'bullish' ? ('arrowUp' as const) : s.type === 'bearish' ? ('arrowDown' as const) : ('circle' as const),
            text: s.name,
            size: 1,
          })),
        );
      } else {
        candles.setMarkers([]);
      }

      // Fit only when the data actually changes; toggling indicators keeps the zoom.
      const fitKey = `${symbol}|${tf}|${bars.length}|${bars.at(-1)?.time ?? ''}`;
      if (fittedKey.current !== fitKey) {
        fittedKey.current = fitKey;
        chart.timeScale().fitContent();
      }
      setRenderError(null);
    } catch (e) {
      setRenderError((e as Error).message || 'চার্ট আপডেট ব্যর্থ');
    }
  }, [bars, flags, symbol, tf]);

  /* -------------------------------------------------------- live tick update */
  useEffect(() => {
    if (!quote || quote.symbol !== symbol || !barsRef.current.length || !candleSeries.current) return;
    const series = candleSeries.current;
    const bars = barsRef.current;
    const i = bars.length - 1;
    const last = bars[i];
    const dailyTf = tf === '1D' || tf === '1W' || tf === '1M';
    // Never push a live quote onto a bar from a different date/session: that
    // would create a duplicate or stale candle in TradingView's time scale.
    if (dailyTf) {
      if (typeof last.time !== 'string') return;
      const dhakaDay = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(quote.updatedAt || Date.now());
      if (last.time !== dhakaDay) return;
    } else if (typeof last.time !== 'number' || last.time > Math.floor((quote.updatedAt || Date.now()) / 1000)) {
      return;
    }
    // Keep the live bar aligned with the real quote and remember the update so
    // successive ticks accumulate new extremes instead of resetting them.
    const qHigh = dailyTf ? quote.high || 0 : 0;
    const qLow = dailyTf ? quote.low || 0 : 0;
    const next: Candle = {
      ...last,
      open: last.open,
      high: Math.max(last.high, qHigh, quote.price),
      low: Math.max(0.5, Math.min(last.low, qLow || quote.price, quote.price)),
      close: quote.price,
      volume: dailyTf ? quote.volume || last.volume : last.volume,
    };
    bars[i] = next;
    series.update({ time: asTime(next.time), open: next.open, high: next.high, low: next.low, close: next.close });
    volumeSeries.current?.update({
      time: asTime(next.time),
      value: next.volume,
      color: next.close >= next.open ? 'rgba(38,166,154,.5)' : 'rgba(239,83,80,.5)',
    });
  }, [quote, symbol]);

  const zoom = useCallback((factor: number) => {
    const chart = main.current;
    if (!chart) return;
    const range = chart.timeScale().getVisibleLogicalRange();
    if (!range) return;
    const barsCount = range.to - range.from;
    const center = (range.from + range.to) / 2;
    const next = Math.max(8, Math.min(600, barsCount * factor));
    chart.timeScale().setVisibleLogicalRange({ from: center - next / 2, to: center + next / 2 });
  }, []);

  const reset = useCallback(() => {
    main.current?.timeScale().fitContent();
    main.current?.timeScale().scrollToRealTime();
  }, []);

  const flagList = useMemo(
    () =>
      [
        ['ema20', 'EMA 20'], ['ema50', 'EMA 50'], ['ema200', 'EMA 200'], ['sma20', 'SMA 20'],
        ['bollinger', 'Bollinger'], ['vwap', 'VWAP'], ['supertrend', 'Supertrend'],
        ['rsi', 'RSI 14'], ['macd', 'MACD'], ['stochastic', 'Stochastic'], ['patterns', 'Pattern markers'],
      ] as [keyof IndicatorFlags, string][],
    [],
  );

  const hoveredIndicators = useMemo(() => {
    if (!hover) return null;
    const closes = bars.map((b) => b.close);
    const i = Math.min(hover.index, closes.length - 1);
    return {
      rsi: rsi(closes, 14)[i],
      macd: macd(closes).histogram[i],
      vwap: vwap(bars)[i],
    };
  }, [hover, bars]);

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 px-3 py-2">
        <div className="flex items-center gap-2 pr-2">
          <CandlestickChart className="h-4 w-4 text-accent" />
          <span className="text-sm font-semibold text-slate-100">{symbol}</span>
          <span className="hidden text-[11px] text-slate-500 sm:inline">ক্যান্ডেলস্টিক চার্ট</span>
        </div>
        <div className="flex items-center gap-0.5 rounded-md bg-base-900 p-0.5">
          {TIMEFRAMES.map((t) => (
            <button
              key={t}
              onClick={() => onTfChange(t)}
              className={`rounded px-2 py-1 text-[11px] font-semibold transition ${
                tf === t ? 'bg-accent/20 text-accent' : 'text-slate-500 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <div className="relative">
            <button
              onClick={() => setShowFlags((v) => !v)}
              className="flex items-center gap-1.5 rounded-md border border-white/10 bg-base-800 px-2 py-1 text-[11px] text-slate-300 hover:border-accent/40"
            >
              <Eye className="h-3.5 w-3.5" /> ইন্ডিকেটর
            </button>
            {showFlags && (
              <div className="absolute right-0 top-9 z-30 grid w-60 grid-cols-2 gap-1 rounded-lg border border-white/10 bg-base-850 p-2 shadow-panel">
                {flagList.map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => toggle(key)}
                    className={`rounded px-2 py-1.5 text-left text-[11px] transition ${
                      flags[key] ? 'bg-accent/15 text-accent' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'
                    }`}
                  >
                    {flags[key] ? '◉' : '○'} {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center rounded-md border border-white/10 bg-base-800">
            <button onClick={() => zoom(0.75)} title="Zoom in" className="p-1.5 text-slate-400 hover:text-accent"><Plus className="h-3.5 w-3.5" /></button>
            <button onClick={() => zoom(1.33)} title="Zoom out" className="p-1.5 text-slate-400 hover:text-accent"><Minus className="h-3.5 w-3.5" /></button>
            <button onClick={reset} title="Reset zoom" className="p-1.5 text-slate-400 hover:text-accent"><RotateCcw className="h-3.5 w-3.5" /></button>
            <button onClick={() => main.current?.timeScale().scrollToRealTime()} title="Latest" className="p-1.5 text-slate-400 hover:text-accent"><Maximize2 className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      {flags.ema20 || flags.ema50 || flags.ema200 || flags.sma20 || flags.bollinger || flags.vwap || flags.supertrend ? (
        <div className="flex flex-wrap gap-3 border-b border-white/5 px-3 py-1 text-[10px] text-slate-500">
          {flags.ema20 && <span className="text-sky-400">● EMA 20</span>}
          {flags.ema50 && <span className="text-amber-400">● EMA 50</span>}
          {flags.ema200 && <span className="text-purple-400">● EMA 200</span>}
          {flags.sma20 && <span className="text-slate-400">● SMA 20</span>}
          {flags.bollinger && <span className="text-blue-400">● Bollinger (20,2)</span>}
          {flags.vwap && <span className="text-yellow-400">● VWAP</span>}
          {flags.supertrend && <span className="text-cyan-400">● Supertrend (10,3)</span>}
        </div>
      ) : null}

      {renderError && (
        <div className="border-b border-down/20 bg-down/5 px-3 py-1 text-[10px] text-down">
          চার্ট ডাটা আপডেট ব্যর্থ: {renderError}
        </div>
      )}

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-base-900/60 text-xs text-slate-400">
            <Activity className="mr-2 h-4 w-4 animate-spin text-accent" /> চার্ট লোড হচ্ছে…
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-base-900/80 text-xs text-down">
            API সংযোগ ব্যর্থ: {error}
          </div>
        )}
        <div className="relative h-[400px] w-full lg:h-[460px]">
          <div ref={mainEl} className="absolute inset-0" />
          {hover && (
            <div className="pointer-events-none absolute left-3 top-2 z-10 rounded-md border border-white/10 bg-base-900/90 px-3 py-2 font-mono text-[10px] leading-relaxed text-slate-300 shadow-panel">
              <div className="mb-1 font-semibold text-slate-100">{String(hover.candle.time)}</div>
              <div>O <span className="text-slate-100">{fmtNum(hover.candle.open)}</span> H <span className="text-up">{fmtNum(hover.candle.high)}</span></div>
              <div>L <span className="text-down">{fmtNum(hover.candle.low)}</span> C <span className="text-slate-100">{fmtNum(hover.candle.close)}</span></div>
              <div>Vol <span className="text-slate-100">{hover.candle.volume.toLocaleString()}</span></div>
              {hoveredIndicators && (
                <div className="mt-1 border-t border-white/10 pt-1 text-slate-400">
                  RSI {fmtNum(hoveredIndicators.rsi ?? NaN, 1)} · MACD {fmtNum(hoveredIndicators.macd ?? NaN)} · VWAP {fmtNum(hoveredIndicators.vwap ?? NaN)}
                </div>
              )}
            </div>
          )}
          {forecast?.ready && (
            <div className="pointer-events-none absolute right-3 top-2 z-10 rounded-md border border-white/10 bg-base-900/85 px-2.5 py-1.5 text-[10px] shadow-panel">
              <span className="text-slate-500">Regime </span>
              <span className={`font-semibold ${forecast.trend === 'UPTREND' ? 'text-up' : forecast.trend === 'DOWNTREND' ? 'text-down' : 'text-amber-400'}`}>
                {forecast.trend}
              </span>
              <span className="ml-2 text-slate-500">ST </span>
              <span className={forecast.supertrend === 'BULLISH' ? 'text-up' : 'text-down'}>{forecast.supertrend}</span>
            </div>
          )}
        </div>
        <div className="border-t border-white/5" style={{ display: flags.rsi ? 'block' : 'none' }}>
          <div className="flex items-center gap-1.5 px-3 pt-1 text-[10px] font-semibold text-purple-400"><TrendingUp className="h-3 w-3" /> RSI (14)</div>
          <div ref={rsiEl} className="h-[92px] w-full" />
        </div>
        <div className="border-t border-white/5" style={{ display: flags.macd ? 'block' : 'none' }}>
          <div className="flex items-center gap-1.5 px-3 pt-1 text-[10px] font-semibold text-sky-400"><BarChart3 className="h-3 w-3" /> MACD (12, 26, 9)</div>
          <div ref={macdEl} className="h-[100px] w-full" />
        </div>
        <div className="border-t border-white/5" style={{ display: flags.stochastic ? 'block' : 'none' }}>
          <div className="flex items-center gap-1.5 px-3 pt-1 text-[10px] font-semibold text-teal-400"><Activity className="h-3 w-3" /> Stochastic (14, 3, 3)</div>
          <div ref={stochEl} className="h-[92px] w-full" />
        </div>
      </div>
    </section>
  );
}
