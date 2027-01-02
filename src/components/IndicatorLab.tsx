import { useEffect, useMemo, useRef, useState } from 'react';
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
import { Activity, ChevronDown, ExternalLink, Layers3, Search, SlidersHorizontal } from 'lucide-react';
import { trendState } from '../../shared/indicators';
import { api } from '../lib/api';
import { addBandSeries, addThickHistogram, createCandleGlowSeries, setCandleGlow } from '../lib/bandSeries';
import { num, pct, tone } from '../lib/format';
import {
  DEFAULT_FUSION_OPTIONS, DEFAULT_HTF_MACD_OPTIONS, DEFAULT_SEQUENCE_OPTIONS, FUSION_MA_TYPES, FUSION_TF_MODES, INDICATORS, computeIndicator,
  type BreakoutDirection, type FusionMaType, type FusionTfMode, type FusionVwapMode,
  type HtfMacdOptions, type IndicatorId, type IndicatorOptions, type MtfBars, type SequenceRewardTarget, type SequenceRunLength,
} from '../lib/indicatorEngine';
import { SCRIPT_DOCS, scriptUrl } from '../lib/indicatorDocs';
import { GROUP_BY_ID, GROUP_INFO, GROUP_ORDER } from '../lib/indicatorGuides';
import type { Candle, Quote, SourceInfo } from '../types';
import HtfPanelsOverlay from './HtfPanelsOverlay';
import IndicatorSummary from './IndicatorSummary';
import RealDataPanel from './RealDataPanel';
import ScriptInfoPanel from './ScriptInfoPanel';
import { Panel, Pill } from './ui';

interface Props {
  quotes: Quote[];
  symbol: string;
  source?: SourceInfo | null;
  onSelect: (symbol: string) => void;
  initialIndicator?: IndicatorId;
}

/** `label` is what the user sees; `api` is the backend timeframe key. */
const TIMEFRAMES = [
  { label: '5m', api: '5m' },
  { label: '15m', api: '15m' },
  { label: '30m', api: '30m' },
  { label: '1h', api: '1h' },
  { label: '2h', api: '2h' },
  { label: '3h', api: '3h' },
  { label: '4h', api: '4h' },
  { label: '1d', api: '1D' },
  { label: '1w', api: '1W' },
  { label: '2w', api: '2w' },
  { label: '1M', api: '1M' },
  { label: '1m', api: '1m' },
] as const;

/** Seconds per bar — used for future projection spacing so overnight gaps
 *  in real recorded intraday data do not stretch the projection line. */
const TF_STEP_SEC: Record<string, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1h': 3600,
  '2h': 7200,
  '3h': 10800,
  '4h': 14400,
  '1D': 86400,
  '1W': 7 * 86400,
  '2w': 14 * 86400,
  '1M': 30 * 86400,
};

const TF_MINUTES: Record<string, number> = {
  '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60,
  '2h': 120, '3h': 180, '4h': 240, '1d': 1440, '1w': 10080,
  '2w': 20160, '1M': 43200,
};

const HTF_LADDER_TFS = ['5', '15', '30', '60', '240', 'D', 'W', 'M', '3M', '6M', '12M'];
const TABLE_POSITIONS = ['Top Left', 'Top Right', 'Bottom Left', 'Bottom Right', 'Middle Left', 'Middle Right'];
const MANUAL_TFS = ['1', '3', '5', '15', '30', '60', '120', '240', '1D', '1W'];
const SET_SELECT = 'rounded border border-white/10 bg-base-900 px-1.5 py-1 text-[10px] text-slate-200 outline-none focus:border-accent/50';
const SET_NUM = `${SET_SELECT} w-16 font-mono`;
const SET_LABEL = 'flex items-center gap-1 text-[9px] text-slate-400';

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

const asTime = (t: string | number): Time => t as Time;
const lineOpts = (color: string, width: 1 | 2 = 1, style = LineStyle.Solid) => ({ color, lineWidth: width, style });

export default function IndicatorLab({ quotes, symbol, source, onSelect, initialIndicator }: Props) {
  const [tfLabel, setTfLabel] = useState<string>('1d');
  const [indicator, setIndicator] = useState<IndicatorId>(initialIndicator ?? 'macd5');
  const [query, setQuery] = useState('');
  const [showGroups, setShowGroups] = useState(true);
  const [swingMode, setSwingMode] = useState(true);
  const [bars, setBars] = useState<Candle[]>([]);
  const [realMeta, setRealMeta] = useState<{ daily: boolean; intraday: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [htfBias, setHtfBias] = useState('লোড হচ্ছে…');
  const [hoverBar, setHoverBar] = useState<{ open: number; high: number; low: number; close: number } | null>(null);
  const [mtfBars, setMtfBars] = useState<MtfBars | null>(null);
  const [dataTick, setDataTick] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [fusionOptions, setFusionOptions] = useState(DEFAULT_FUSION_OPTIONS);
  const [breakoutDirection, setBreakoutDirection] = useState<BreakoutDirection>('Long');
  const [sequenceOptions, setSequenceOptions] = useState(DEFAULT_SEQUENCE_OPTIONS);
  const [htfOpts, setHtfOpts] = useState<HtfMacdOptions>({ ...DEFAULT_HTF_MACD_OPTIONS });

  const mainEl = useRef<HTMLDivElement>(null);
  const oscEl = useRef<HTMLDivElement>(null);
  const mainChart = useRef<IChartApi | null>(null);
  const oscChart = useRef<IChartApi | null>(null);
  const glowSeries = useRef<ISeriesApi<'Custom'> | null>(null);
  const candleSeries = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeries = useRef<ISeriesApi<'Histogram'> | null>(null);
  const overlays = useRef<ISeriesApi<'Line'>[]>([]);
  const hists = useRef<ISeriesApi<'Histogram'>[]>([]);
  const priceAreas = useRef<ISeriesApi<'Area'>[]>([]);
  const priceBands = useRef<ISeriesApi<'Custom'>[]>([]);
  const oscLines = useRef<ISeriesApi<'Line'>[]>([]);
  const oscHists = useRef<ISeriesApi<'Histogram'>[]>([]);
  const oscAreas = useRef<ISeriesApi<'Area'>[]>([]);
  const oscBands = useRef<ISeriesApi<'Custom'>[]>([]);
  const oscBars = useRef<ISeriesApi<'Custom'>[]>([]);
  const oscGuides = useRef<IPriceLine[]>([]);
  const oscMarkerHost = useRef<ISeriesApi<'Line'> | ISeriesApi<'Histogram'> | ISeriesApi<'Area'> | ISeriesApi<'Custom'> | null>(null);
  const syncing = useRef(false);

  useEffect(() => {
    if (initialIndicator) setIndicator(initialIndicator);
  }, [initialIndicator]);

  useEffect(() => {
    setShowSettings(indicator === 'adaptivemtffusion' || indicator === 'pricevolbreakout' || indicator === 'sequencesnap' || indicator === 'macdHtfPanels');
  }, [indicator]);

  const apiTf = TIMEFRAMES.find((x) => x.label === tfLabel)?.api ?? '1D';
  const meta = INDICATORS.find((x) => x.id === indicator) ?? INDICATORS[0];
  const group = GROUP_BY_ID[meta.id];
  const grouped = useMemo(
    () => GROUP_ORDER.map((g) => ({ group: g, items: INDICATORS.filter((x) => GROUP_BY_ID[x.id] === g) })),
    [],
  );
  const doc = SCRIPT_DOCS.find((d) => d.id === indicator);
  const originalUrl = scriptUrl(indicator, meta.source, doc?.url);
  const quote = quotes.find((q) => q.symbol === symbol);
  const usesMtf =
    indicator === 'primewave' ||
    indicator === 'adaptivemtffusion' ||
    indicator === 'rsipro' ||
    indicator === 'mtfConfluenceGauge' ||
    indicator === 'fourier' ||
    indicator === 'macdHtfPanels';
  const options: IndicatorOptions = useMemo(() => ({
    ...fusionOptions,
    orderDirection: breakoutDirection,
    ...sequenceOptions,
    ...htfOpts,
    chartTfMinutes: TF_MINUTES[tfLabel] ?? 1440,
  }), [fusionOptions, breakoutDirection, sequenceOptions, htfOpts, tfLabel]);
  const result = useMemo(() => {
    if (!bars.length) return null;
    return computeIndicator(indicator, bars, usesMtf ? mtfBars : undefined, options);
  }, [bars, indicator, mtfBars, usesMtf, options]);
  const hasOsc = result?.series.some((s) => s.pane === 'osc') ?? false;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return quotes
      .filter((x) => x.symbol.toLowerCase().includes(q) || x.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [quotes, query]);

  /* ------------------------------------------------------ data fetching */
  useEffect(() => {
    const t = window.setInterval(() => setDataTick((v) => v + 1), 60_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    api
      .history(symbol, apiTf)
      .then((p) => {
        if (!alive) return;
        setBars(p.bars);
        setRealMeta(p.real ? { daily: p.real.daily, intraday: p.real.intraday } : null);
      })
      .catch((e: Error) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [symbol, apiTf, dataTick]);

  useEffect(() => {
    let alive = true;
    setHtfBias('লোড হচ্ছে…');
    api
      .history(symbol, '1W')
      .then((p) => {
        if (!alive || !p.bars.length) return;
        const t = trendState(p.bars.map((c) => c.close));
        setHtfBias(`${t.trend} · strength ${Math.round(t.strength)}%`);
      })
      .catch(() => { if (alive) setHtfBias('ডাটা পাওয়া যায়নি'); });
    return () => { alive = false; };
  }, [symbol, dataTick]);

  /* --------------------------------------- MTF 15m/1h/4h/1w (PrimeWave + Adaptive MTF Fusion) */
  useEffect(() => {
    if (!usesMtf) {
      setMtfBars(null);
      return;
    }
    let alive = true;
    setMtfBars(null);
    const tfs: Array<[keyof MtfBars, string]> = [
      ['5m', '5m'],
      ['15m', '15m'],
      ['1h', '1h'],
      ['4h', '4h'],
      ['1D', '1D'],
      ['1w', '1W'],
    ];
    Promise.all(
      tfs.map(([key, apiTf]) =>
        api
          .history(symbol, apiTf)
          .then((p) => [key, p.bars] as const)
          .catch(() => [key, [] as Candle[]] as const),
      ),
    ).then((entries) => {
      if (!alive) return;
      const next: MtfBars = {};
      for (const [key, b] of entries) next[key] = b;
      setMtfBars(next);
    });
    return () => { alive = false; };
  }, [usesMtf, symbol, dataTick]);

  /* ------------------------------------------------------ chart creation */
  useEffect(() => {
    if (!mainEl.current || !oscEl.current) return;
    const chart = createChart(mainEl.current, { ...CHART_OPTS, autoSize: true });
    const osc = createChart(oscEl.current, {
      ...CHART_OPTS,
      autoSize: true,
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.12, bottom: 0.12 } },
      timeScale: { ...CHART_OPTS.timeScale, visible: false },
      handleScroll: false,
      handleScale: false,
    });

    const glow = createCandleGlowSeries(chart);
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
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    mainChart.current = chart;
    oscChart.current = osc;
    glowSeries.current = glow;
    candleSeries.current = candles;
    volumeSeries.current = volume;

    const onCrosshair = (param: MouseEventParams) => {
      if (!param.time) {
        setHoverBar(null);
        return;
      }
      const d = param.seriesData.get(candles) as
        | { open?: number; high?: number; low?: number; close?: number }
        | undefined;
      if (d && d.open != null && d.high != null && d.low != null && d.close != null) {
        setHoverBar({ open: d.open, high: d.high, low: d.low, close: d.close });
      } else {
        setHoverBar(null);
      }
    };
    chart.subscribeCrosshairMove(onCrosshair);

    const syncFrom = (source: IChartApi, range: LogicalRange | null) => {
      if (!range || syncing.current) return;
      syncing.current = true;
      for (const c of [chart, osc]) {
        if (c !== source) c.timeScale().setVisibleLogicalRange(range);
      }
      window.setTimeout(() => { syncing.current = false; }, 0);
    };
    const unsubscribe: Array<() => void> = [];
    for (const c of [chart, osc]) {
      const handler = (range: LogicalRange | null) => syncFrom(c, range);
      c.timeScale().subscribeVisibleLogicalRangeChange(handler);
      unsubscribe.push(() => c.timeScale().unsubscribeVisibleLogicalRangeChange(handler));
    }

    return () => {
      for (const off of unsubscribe) off();
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.remove();
      osc.remove();
      mainChart.current = null;
      oscChart.current = null;
      glowSeries.current = null;
      candleSeries.current = null;
      volumeSeries.current = null;
      overlays.current = [];
      hists.current = [];
      priceAreas.current = [];
      priceBands.current = [];
      oscLines.current = [];
      oscHists.current = [];
      oscAreas.current = [];
      oscBands.current = [];
      oscBars.current = [];
      oscGuides.current = [];
      oscMarkerHost.current = null;
    };
  }, []);

  /* ------------------------------------------------------- series update */
  useEffect(() => {
    const chart = mainChart.current;
    const osc = oscChart.current;
    const candles = candleSeries.current;
    const volume = volumeSeries.current;
    if (!chart || !osc || !candles || !volume || !bars.length) return;

    const cc = result?.candleColors;
    if (glowSeries.current) setCandleGlow(glowSeries.current, bars, cc);
    candles.setData(bars.map((b, i) => {
      const tint = cc?.[i] ?? null;
      return {
        time: asTime(b.time), open: b.open, high: b.high, low: b.low, close: b.close,
        ...(tint ? { color: tint, wickColor: tint, borderColor: tint } : {}),
      };
    }));
    volume.setData(bars.map((b) => ({
      time: asTime(b.time),
      value: b.volume,
      color: b.close >= b.open ? 'rgba(38,166,154,.5)' : 'rgba(239,83,80,.5)',
    })));

    for (const s of overlays.current) chart.removeSeries(s);
    for (const s of hists.current) chart.removeSeries(s);
    for (const s of priceAreas.current) chart.removeSeries(s);
    for (const s of priceBands.current) chart.removeSeries(s);
    for (const s of oscLines.current) osc.removeSeries(s);
    for (const s of oscHists.current) osc.removeSeries(s);
    for (const s of oscAreas.current) osc.removeSeries(s);
    for (const s of oscBands.current) osc.removeSeries(s);
    for (const s of oscBars.current) osc.removeSeries(s);
    overlays.current = [];
    hists.current = [];
    priceAreas.current = [];
    priceBands.current = [];
    oscLines.current = [];
    oscHists.current = [];
    oscAreas.current = [];
    oscBands.current = [];
    oscBars.current = [];
    oscGuides.current = [];
    oscMarkerHost.current = null;

    const times = bars.map((b) => asTime(b.time));
    // Some scripts append forward projections; give those points real future times
    // instead of `undefined`, which lightweight-charts rejects.
    const extra = Math.max(0, ...(result?.series ?? []).map((ser) => ser.values.length - times.length));
    if (extra && bars.length) {
      const lastRaw = bars[bars.length - 1].time;
      if (typeof lastRaw === 'number') {
        const diffs: number[] = [];
        for (let i = Math.max(1, bars.length - 10); i < bars.length; i++) {
          const d = Number(bars[i].time) - Number(bars[i - 1].time);
          if (d > 0) diffs.push(d);
        }
        diffs.sort((a, b) => a - b);
        const fixed = TF_STEP_SEC[apiTf];
        // Intraday spacing is known from the timeframe; overnight gaps must not
        // stretch it. Daily/weekly still infer from the bar dates (weekends).
        const step = fixed && fixed < 86400 ? fixed : diffs.length ? diffs[Math.floor(diffs.length / 2)] : 86400;
        for (let k = 1; k <= extra; k++) times.push(asTime(lastRaw + step * k));
      } else {
        const diffs: number[] = [];
        for (let i = Math.max(1, bars.length - 10); i < bars.length; i++) {
          const prev = Date.parse(`${bars[i - 1].time}T00:00:00Z`);
          const cur = Date.parse(`${bars[i].time}T00:00:00Z`);
          const d = (cur - prev) / 86_400_000;
          if (d > 0) diffs.push(d);
        }
        diffs.sort((a, b) => a - b);
        const today = new Date(`${lastRaw}T00:00:00Z`);
        const step = diffs.length ? Math.max(1, Math.round(diffs[Math.floor(diffs.length / 2)])) : 1;
        if (step === 1) {
          const d = new Date(today);
          for (let k = 0; k < extra; k++) {
            do { d.setUTCDate(d.getUTCDate() + 1); } while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
            times.push(asTime(d.toISOString().slice(0, 10)));
          }
        } else {
          for (let k = 1; k <= extra; k++) {
            const d = new Date(today);
            d.setUTCDate(d.getUTCDate() + step * k);
            times.push(asTime(d.toISOString().slice(0, 10)));
          }
        }
      }
    }
    const guideStyle = (s?: 'solid' | 'dotted' | 'dashed') =>
      s === 'dotted' ? LineStyle.Dotted : s === 'dashed' ? LineStyle.Dashed : LineStyle.Solid;

    for (const ser of result?.series ?? []) {
      const points = ser.values
        .map((v, i) => {
          if (v == null || !Number.isFinite(v) || times[i] == null) return null;
          return { time: times[i], value: v, color: ser.colors?.[i] ?? undefined } as {
            time: Time; value: number; color?: string;
          };
        })
        .filter((x): x is { time: Time; value: number; color?: string } => x != null);
      if (!points.length) continue;
      const style = guideStyle(ser.style);
      if (ser.pane === 'osc') {
        // Zero-centred histograms get their own scale so they are not squashed
        // by the 0–100 oscillator lines (TradingView uses a separate pane scale).
        const isHist = ser.kind === 'hist' || ser.scale === 'hist';
        if (isHist) {
          if (ser.histWidth) {
            const s = addThickHistogram(osc, ser.values, times, ser.color, ser.colors, ser.histWidth);
            if (s) {
              oscBars.current.push(s);
              if (!oscMarkerHost.current) oscMarkerHost.current = s;
            }
          } else {
            const s = osc.addHistogramSeries({ priceScaleId: 'hist', color: ser.color, priceLineVisible: false, lastValueVisible: false });
            s.setData(points);
            oscHists.current.push(s);
            if (!oscMarkerHost.current) oscMarkerHost.current = s;
          }
          osc.priceScale('hist').applyOptions({ scaleMargins: { top: 0.82, bottom: 0.04 }, visible: false });
        } else {
          const s = osc.addLineSeries(lineOpts(ser.color, ser.width ?? 1, style));
          s.setData(points);
          oscLines.current.push(s);
          if (ser.name !== 'Momentum glow' && !oscMarkerHost.current) oscMarkerHost.current = s;
          if (ser.label) {
            let idx = ser.values.length - 1;
            while (idx >= 0 && (ser.values[idx] == null || !Number.isFinite(ser.values[idx] as number))) idx--;
            if (idx >= 0 && times[idx] != null) {
              s.setMarkers([{
                time: times[idx],
                position: ser.label.position ?? 'aboveBar',
                color: ser.label.color ?? ser.color,
                shape: 'circle',
                text: ser.label.text,
              }]);
            }
          }
        }
        // True polygon band between a line and its named partner (e.g. VWMA±σ).
        if (ser.fillTo) {
          const partner = (result?.series ?? []).find((x) => x.name === ser.fillTo);
          if (partner) {
            const band = addBandSeries(osc, ser.values, partner.values, times, ser.fillColor ?? 'rgba(60,65,90,.28)');
            if (band) oscBands.current.push(band);
          }
        }
      } else if (ser.kind === 'hist') {
        const s = chart.addHistogramSeries({ color: ser.color, priceLineVisible: false, lastValueVisible: false });
        s.setData(points);
        hists.current.push(s);
      } else {
        const s = chart.addLineSeries(lineOpts(ser.color, ser.width ?? 1, style));
        s.setData(points);
        overlays.current.push(s);
        if (ser.fillTo) {
          const partner = (result?.series ?? []).find((x) => x.name === ser.fillTo);
          if (partner) {
            const band = addBandSeries(chart, ser.values, partner.values, times, ser.fillColor ?? 'rgba(60,65,90,.28)');
            if (band) priceBands.current.push(band);
          }
        }
        if (ser.label) {
          let idx = ser.values.length - 1;
          while (idx >= 0 && (ser.values[idx] == null || !Number.isFinite(ser.values[idx] as number))) idx--;
          if (idx >= 0 && times[idx] != null) {
            s.setMarkers([{ 
              time: times[idx],
              position: ser.label.position ?? 'aboveBar',
              color: ser.label.color ?? ser.color,
              shape: 'circle',
              text: ser.label.text,
            }]);
          }
        }
      }
    }

    // Reference levels on the oscillator pane (25/50/75 etc.).
    for (const ser of result?.series ?? []) {
      for (const g of ser.guides ?? []) {
        const line = oscMarkerHost.current;
        if (!line || !Number.isFinite(g.value)) continue;
        const guide = line.createPriceLine({
          price: g.value,
          color: g.color,
          lineWidth: 1,
          lineStyle: guideStyle(g.style),
          axisLabelVisible: false,
          title: '',
        });
        oscGuides.current.push(guide);
      }
    }

    const seen = new Set<string>();
    const toMarker = (m: { time: string | number; position: 'aboveBar' | 'belowBar' | 'inBar'; color: string; shape: 'arrowUp' | 'arrowDown' | 'circle' | 'square'; text: string; size?: number; key?: string }) => {
      const key = m.key ?? `${String(m.time)}|${m.text}`;
      if (seen.has(key)) return null;
      seen.add(key);
      return { time: asTime(m.time), position: m.position, color: m.color, shape: m.shape, text: m.text, size: m.size ?? 1 };
    };
    candles.setMarkers(
      (result?.markers ?? []).filter((m) => m.pane !== 'osc').map(toMarker).filter((m): m is NonNullable<typeof m> => m != null),
    );
    oscMarkerHost.current?.setMarkers(
      (result?.markers ?? []).filter((m) => m.pane === 'osc').map(toMarker).filter((m): m is NonNullable<typeof m> => m != null),
    );
    chart.timeScale().fitContent();
    osc.timeScale().fitContent();
  }, [bars, result, apiTf]);

  const select = (s: string) => {
    setQuery('');
    onSelect(s.toUpperCase());
  };

  const setFusion = <K extends keyof typeof fusionOptions>(key: K, value: (typeof fusionOptions)[K]) =>
    setFusionOptions((p) => ({ ...p, [key]: value }));
  const setSequence = <K extends keyof typeof sequenceOptions>(key: K, value: (typeof sequenceOptions)[K]) =>
    setSequenceOptions((p) => ({ ...p, [key]: value }));
  const setHtf = <K extends keyof HtfMacdOptions>(key: K, value: HtfMacdOptions[K]) =>
    setHtfOpts((p) => ({ ...p, [key]: value }));
  const hasSettings = indicator === 'adaptivemtffusion' || indicator === 'pricevolbreakout' || indicator === 'sequencesnap' || indicator === 'macdHtfPanels';

  const lastBar = bars[bars.length - 1];
  const legendBar =
    hoverBar ??
    (lastBar ? { open: lastBar.open, high: lastBar.high, low: lastBar.low, close: lastBar.close } : null);
  const priceLegend = result?.series.filter((s) => s.pane === 'price') ?? [];

  // Per-symbol truth from /api/history beats the global (all-symbol) flags.
  const realDailyHere = realMeta?.daily ?? Boolean(source?.dailyReal);
  const realIntradayHere = realMeta?.intraday ?? Boolean(source?.intradayReal);
  const isDailyTf = ['1D', '1d', '1W', '1w', '2w', '1M'].includes(apiTf);
  const realHere = isDailyTf ? realDailyHere : realIntradayHere;

  return (
    <div className="space-y-3">
      <Panel
        title="ইনডিকেটর ল্যাব"
        subtitle={`${INDICATORS.length}টি ইনডিকেটর · ${TIMEFRAMES.length}টি টাইমফ্রেম · সুইং-ফার্স্ট ডিফল্ট`}
        icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
        action={
          <div className="flex items-center gap-1.5">
            <Pill color={source?.live ? 'green' : 'red'}>{source?.live ? 'LIVE-ANCHORED' : 'DEMO DATA'}</Pill>
            {realIntradayHere ? (
              <Pill color="green">LIVE-RECORDED INTRADAY</Pill>
            ) : realDailyHere ? (
              <Pill color="blue">REAL DAILY · MODELLED INTRADAY</Pill>
            ) : (
              <Pill color="amber">MODELLED HISTORY</Pill>
            )}
          </div>
        }
      >
        <div className="grid gap-2 p-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="relative">
            <div className="flex items-center gap-2 rounded-md border border-white/10 bg-base-900 px-2 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`স্টক খুঁজুন… (বর্তমান: ${symbol})`}
                className="w-full bg-transparent text-[11px] text-slate-200 outline-none placeholder:text-slate-600"
              />
            </div>
            {!!matches.length && (
              <div className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-md border border-white/10 bg-base-900 shadow-xl">
                {matches.map((q) => (
                  <button
                    key={q.symbol}
                    onClick={() => select(q.symbol)}
                    className="flex w-full items-center justify-between px-2.5 py-1.5 text-left text-[10px] hover:bg-accent/10"
                  >
                    <span className="font-mono font-semibold text-slate-200">{q.symbol}</span>
                    <span className="truncate px-2 text-slate-500">{q.name}</span>
                    <span className={`font-mono ${tone(q.changePct)}`}>{pct(q.changePct, 1)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="relative flex items-center gap-2 rounded-md border border-white/10 bg-base-900 px-2 py-1.5">
            <Layers3 className="h-3.5 w-3.5 text-accent" />
            <select
              value={indicator}
              onChange={(e) => setIndicator(e.target.value as IndicatorId)}
              className="max-w-[230px] bg-transparent pr-5 text-[11px] font-medium text-slate-200 outline-none"
              title="ইনডিকেটর ৬টি কাজের গ্রুপে সাজানো"
            >
              {grouped.map(({ group: g, items }) => (
                <optgroup key={g} label={`${GROUP_INFO[g].step}. ${g}`}>
                  {items.map((x) => (
                    <option key={x.id} value={x.id} className="bg-base-900">{x.short}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-slate-500" />
          </label>

          <div className="flex flex-wrap gap-1">
            {TIMEFRAMES.map((t) => (
              <button
                key={t.label}
                onClick={() => setTfLabel(t.label)}
                className={`rounded px-1.5 py-1 font-mono text-[10px] font-semibold transition ${
                  tfLabel === t.label ? 'bg-accent/20 text-accent ring-1 ring-accent/40' : 'bg-white/[.03] text-slate-500 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-white/5 px-3 py-2">
          <button
            onClick={() => setShowGroups((v) => !v)}
            className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-slate-200"
          >
            <Layers3 className="h-3 w-3 text-accent" />
            ইনডিকেটর গ্রুপ ও কাজ ({grouped.length} গ্রুপ · {INDICATORS.length}টি)
            <ChevronDown className={`h-3 w-3 transition ${showGroups ? '' : '-rotate-90'}`} />
          </button>
          {showGroups && (
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {grouped.map(({ group: g, items }) => (
                <div
                  key={g}
                  className={`rounded-md border px-2 py-1.5 ${
                    g === group ? 'border-accent/35 bg-accent/[.06]' : 'border-white/5 bg-white/[.02]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-200">
                    <span className="rounded bg-accent/15 px-1 font-mono text-[9px] text-accent">
                      {GROUP_INFO[g].step}
                    </span>
                    {g}
                    <span className="ml-auto font-mono text-[9px] text-slate-500">{items.length}টি</span>
                  </div>
                  <div className="mt-0.5 text-[9px] leading-snug text-slate-400">{GROUP_INFO[g].use}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/5 px-3 py-2">
          <span className="font-mono text-xs font-bold text-slate-100">{symbol}</span>
          <span className="hidden text-[10px] text-slate-600 sm:inline">{quote?.name}</span>
          <span className="font-mono text-xs text-slate-200">{quote ? num(quote.price) : '—'}</span>
          {quote && <span className={`font-mono text-[10px] ${tone(quote.changePct)}`}>{pct(quote.changePct)}</span>}
          {group && (
            <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent">
              {GROUP_INFO[group].step}. {group}
            </span>
          )}
          <span className="ml-auto text-[9px] text-slate-600">{meta.short} · {meta.source}</span>
          <button
            onClick={() => setSwingMode((v) => !v)}
            className={`rounded px-2 py-1 text-[10px] font-semibold transition ${
              swingMode ? 'bg-accent/15 text-accent ring-1 ring-accent/30' : 'bg-white/5 text-slate-500'
            }`}
          >
            HTF বায়াস {swingMode ? 'ON' : 'OFF'}
          </button>
        </div>

      </Panel>

      <Panel
        title={`${meta.short} — ${symbol} · ${tfLabel}`}
        subtitle={`${hasOsc ? 'প্রাইস + অসিলেটর প্যান · ' : ''}ক্রসহেয়ারে OHLC দেখুন · বার সংখ্যা ${bars.length} · অটো রিফ্রেশ ৬০s`}
        icon={<Activity className="h-3.5 w-3.5" />}
        action={
          <div className="flex items-center gap-1.5">
            {originalUrl && (
              <a
                href={originalUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[9px] font-semibold text-accent transition hover:bg-accent/10"
                title={`${doc?.title ?? meta.name} — TradingView`}
              >
                Original <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
            <Pill color="blue">{tfLabel.toUpperCase()}</Pill>
          </div>
        }
      >
        {error && <div className="px-3 py-2 text-[10px] text-down">{error}</div>}
        {loading && <div className="px-3 py-2 text-[10px] text-slate-500">চার্ট লোড হচ্ছে…</div>}
        {hasSettings && (
          <div className="border-t border-white/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSettings((v) => !v)}
                className="flex items-center gap-1 text-[10px] font-semibold text-accent hover:underline"
              >
                <ChevronDown className={`h-3 w-3 transition ${showSettings ? '' : '-rotate-90'}`} />
                TradingView ইনপুট সেটিংস
              </button>
              <button
                onClick={() => {
                  setFusionOptions(DEFAULT_FUSION_OPTIONS);
                  setBreakoutDirection('Long');
                  setSequenceOptions(DEFAULT_SEQUENCE_OPTIONS);
                }}
                className="ml-auto rounded bg-white/5 px-2 py-0.5 text-[9px] text-slate-400 hover:text-slate-200"
              >
                ডিফল্ট ফিরান
              </button>
            </div>
            {showSettings && indicator === 'pricevolbreakout' && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className={SET_LABEL}>
                  Order direction
                  <select
                    value={breakoutDirection}
                    onChange={(e) => setBreakoutDirection(e.target.value as BreakoutDirection)}
                    className={SET_SELECT}
                  >
                    <option value="Long">Long (TradingView ডিফল্ট)</option>
                    <option value="Short">Short</option>
                    <option value="Long and Short">Long and Short</option>
                  </select>
                </label>
              </div>
            )}
            {showSettings && indicator === 'sequencesnap' && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <label className={SET_LABEL}>
                  Candles In The Run
                  <select
                    value={sequenceOptions.runLength}
                    onChange={(e) => setSequence('runLength', Number(e.target.value) as SequenceRunLength)}
                    className={SET_SELECT}
                  >
                    {[2, 3, 4, 5].map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </label>
                <label className={SET_LABEL}>
                  Wobble (%)
                  <input type="number" min={0} max={5} step={0.01} value={sequenceOptions.tolerancePct}
                    onChange={(e) => setSequence('tolerancePct', Number(e.target.value))} className="w-14 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" />
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={sequenceOptions.useRsiFilter}
                    onChange={(e) => setSequence('useRsiFilter', e.target.checked)} className="accent-accent" />
                  Require RSI Agreement
                </label>
                <label className={SET_LABEL}>
                  RSI
                  <input type="number" min={2} max={100} value={sequenceOptions.rsiLen}
                    onChange={(e) => setSequence('rsiLen', Number(e.target.value) || 14)} className={SET_NUM} />
                  Long &gt;
                  <input type="number" min={1} max={99} value={sequenceOptions.rsiMinLong}
                    onChange={(e) => setSequence('rsiMinLong', Number(e.target.value))} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" />
                  Short &lt;
                  <input type="number" min={1} max={99} value={sequenceOptions.rsiMaxShort}
                    onChange={(e) => setSequence('rsiMaxShort', Number(e.target.value))} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" />
                </label>
                <label className={SET_LABEL}>
                  Reward Target
                  <select
                    value={sequenceOptions.takeProfitR}
                    onChange={(e) => setSequence('takeProfitR', e.target.value as SequenceRewardTarget)}
                    className={SET_SELECT}
                  >
                    {(['0.5R', '1R', '1.5R', '2R'] as const).map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={sequenceOptions.enableLongTrades}
                    onChange={(e) => setSequence('enableLongTrades', e.target.checked)} className="accent-accent" />
                  Allow Longs
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={sequenceOptions.enableShortTrades}
                    onChange={(e) => setSequence('enableShortTrades', e.target.checked)} className="accent-accent" />
                  Allow Shorts
                </label>
              </div>
            )}
            {showSettings && indicator === 'macdHtfPanels' && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <label className={SET_LABEL}>
                  MACD
                  <input type="number" min={1} max={200} value={htfOpts.fast ?? 12}
                    onChange={(e) => setHtf('fast', Number(e.target.value) || 12)} className={SET_NUM} title="Fast length" />
                  <input type="number" min={2} max={400} value={htfOpts.slow ?? 26}
                    onChange={(e) => setHtf('slow', Number(e.target.value) || 26)} className={SET_NUM} title="Slow length" />
                  <input type="number" min={1} max={100} value={htfOpts.signal ?? 9}
                    onChange={(e) => setHtf('signal', Number(e.target.value) || 9)} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" title="Signal smoothing" />
                </label>
                <label className={SET_LABEL}>
                  Panels
                  <select value={htfOpts.panelCount ?? 4}
                    onChange={(e) => setHtf('panelCount', Number(e.target.value))} className={SET_SELECT}>
                    {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                  Bars
                  <input type="number" min={5} max={40} value={htfOpts.panelBars ?? 30}
                    onChange={(e) => setHtf('panelBars', Math.max(5, Math.min(40, Number(e.target.value) || 30)))} className={SET_NUM} title="Bars per panel" />
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={!!htfOpts.htfAuto}
                    onChange={(e) => setHtf('htfAuto', e.target.checked)} className="accent-accent" />
                  Auto TF
                </label>
                {!htfOpts.htfAuto && (
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-slate-400">TFs</span>
                    {(htfOpts.htfManualTfs ?? DEFAULT_HTF_MACD_OPTIONS.htfManualTfs).map((tf, idx) => (
                      <select key={idx} value={tf}
                        onChange={(e) => {
                          const next = [...(htfOpts.htfManualTfs ?? DEFAULT_HTF_MACD_OPTIONS.htfManualTfs)];
                          next[idx] = e.target.value;
                          setHtf('htfManualTfs', next);
                        }} className={SET_SELECT}>
                        {HTF_LADDER_TFS.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    ))}
                  </div>
                )}
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={!!htfOpts.showPanelCandles}
                    onChange={(e) => setHtf('showPanelCandles', e.target.checked)} className="accent-accent" />
                  Panel Candles
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={!!htfOpts.showPanelLabels}
                    onChange={(e) => setHtf('showPanelLabels', e.target.checked)} className="accent-accent" />
                  Titles
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={!!htfOpts.showSignalTable}
                    onChange={(e) => setHtf('showSignalTable', e.target.checked)} className="accent-accent" />
                  Table
                </label>
                {htfOpts.showSignalTable && (
                  <>
                    <label className={SET_LABEL}>
                      <input type="checkbox" checked={!!htfOpts.showPanelValuesTable}
                        onChange={(e) => setHtf('showPanelValuesTable', e.target.checked)} className="accent-accent" />
                      HTF Values
                    </label>
                    <label className={SET_LABEL}>
                      Pos
                      <select value={htfOpts.tablePosition ?? 'Bottom Right'}
                        onChange={(e) => setHtf('tablePosition', e.target.value)} className={SET_SELECT}>
                        {TABLE_POSITIONS.map((pos) => <option key={pos} value={pos}>{pos}</option>)}
                      </select>
                    </label>
                  </>
                )}
              </div>
            )}
            {showSettings && indicator === 'adaptivemtffusion' && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <label className={SET_LABEL}>
                  TF Mode
                  <select
                    value={fusionOptions.tfMode}
                    onChange={(e) => setFusion('tfMode', e.target.value as FusionTfMode)}
                    className={SET_SELECT}
                  >
                    {FUSION_TF_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
                {fusionOptions.tfMode === 'Manual' && (
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-slate-400">TFs</span>
                    {fusionOptions.manualTfs.map((tf, idx) => (
                      <select
                        key={idx}
                        value={tf}
                        onChange={(e) => {
                          const next = [...fusionOptions.manualTfs];
                          next[idx] = e.target.value;
                          setFusion('manualTfs', next);
                        }}
                        className={SET_SELECT}
                      >
                        {MANUAL_TFS.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    ))}
                  </div>
                )}
                <label className={SET_LABEL}>
                  MA
                  <select
                    value={fusionOptions.maType}
                    onChange={(e) => setFusion('maType', e.target.value as FusionMaType)}
                    className={SET_SELECT}
                  >
                    {FUSION_MA_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input type="number" min={5} max={500} value={fusionOptions.maLength}
                    onChange={(e) => setFusion('maLength', Number(e.target.value) || 100)} className={SET_NUM} title="MA length" />
                  <input type="number" min={0} max={5} step={0.1} value={fusionOptions.maWeight}
                    onChange={(e) => setFusion('maWeight', Number(e.target.value))} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" title="MA weight" />
                </label>
                <label className={SET_LABEL}>
                  VWAP
                  <select
                    value={fusionOptions.vwapMode}
                    onChange={(e) => setFusion('vwapMode', e.target.value as FusionVwapMode)}
                    className={SET_SELECT}
                  >
                    <option value="Rolling">Rolling</option>
                    <option value="Daily">Daily</option>
                  </select>
                  {fusionOptions.vwapMode === 'Rolling' && (
                    <input type="number" min={5} max={500} value={fusionOptions.vwapLength}
                      onChange={(e) => setFusion('vwapLength', Number(e.target.value) || 100)} className={SET_NUM} title="VWAP length" />
                  )}
                  <input type="number" min={0} max={5} step={0.1} value={fusionOptions.vwapWeight}
                    onChange={(e) => setFusion('vwapWeight', Number(e.target.value))} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" title="VWAP weight" />
                </label>
                <label className={SET_LABEL}>
                  ATR
                  <input type="number" min={5} max={200} value={fusionOptions.atrLength}
                    onChange={(e) => setFusion('atrLength', Number(e.target.value) || 100)} className={SET_NUM} title="ATR length" />
                  × EMA
                  <input type="number" min={5} max={500} value={fusionOptions.atrSmoothLen}
                    onChange={(e) => setFusion('atrSmoothLen', Number(e.target.value) || 100)} className={SET_NUM} title="ATR smoothing length" />
                  ×
                  <input type="number" min={0.2} max={10} step={0.1} value={fusionOptions.volMult}
                    onChange={(e) => setFusion('volMult', Number(e.target.value) || 2.5)} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" title="Volatility multiplier" />
                </label>
                <label className={SET_LABEL}>
                  Confirm
                  <input type="number" min={1} max={10} value={fusionOptions.confirmBars}
                    onChange={(e) => setFusion('confirmBars', Number(e.target.value) || 3)} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" title="Confirmation candles" />
                </label>
                <label className={SET_LABEL}>
                  <input type="checkbox" checked={fusionOptions.bandVisible}
                    onChange={(e) => setFusion('bandVisible', e.target.checked)} className="accent-accent" />
                  Fusion Band ×
                  <input type="number" min={0.1} max={5} step={0.1} value={fusionOptions.bandMult}
                    onChange={(e) => setFusion('bandMult', Number(e.target.value) || 1)} className="w-12 rounded border border-white/10 bg-base-900 px-1 py-1 text-[10px] font-mono text-slate-200 outline-none" title="Band width multiplier" />
                </label>
              </div>
            )}
          </div>
        )}
        <div className="relative">
          <div className="pointer-events-none absolute left-2 top-2 z-10 max-w-[calc(100%-16px)] rounded-md bg-base-950/80 px-2 py-1 ring-1 ring-white/10 backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px]">
              <span className="font-mono font-bold text-slate-100">{symbol}</span>
              <span className="font-mono text-slate-500">{tfLabel.toUpperCase()}</span>
              <span className="truncate text-accent">{meta.short}</span>
              {quote && <span className={`font-mono ${tone(quote.changePct)}`}>{pct(quote.changePct)}</span>}
            </div>
            {legendBar && (
              <div className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-[9px] text-slate-500">
                <span>O <b className="text-slate-200">{num(legendBar.open)}</b></span>
                <span>H <b className="text-up">{num(legendBar.high)}</b></span>
                <span>L <b className="text-down">{num(legendBar.low)}</b></span>
                <span>C <b className="text-slate-200">{num(legendBar.close)}</b></span>
              </div>
            )}
            {!!priceLegend.length && (
              <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                {priceLegend.slice(0, 8).map((s) => (
                  <span key={s.name} className="flex items-center gap-1 text-[8px] text-slate-500">
                    <i className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
                    {s.name}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col lg:flex-row">
            <div ref={mainEl} className="h-[420px] w-full lg:min-w-0 lg:flex-1" />
            {indicator === 'macdHtfPanels' && (
              <HtfPanelsOverlay panels={result?.htfPanels} info={result?.htfPanelInfo} />
            )}
            {result?.dashboard && (
              <div className="pointer-events-none absolute right-2 top-2 z-10 w-[215px] rounded border border-white/10 bg-[#0b1220]/85 p-2 font-mono text-[9px] shadow-lg backdrop-blur-sm">
                <div className="mb-1 border-b border-white/10 pb-1 text-[9px] font-semibold tracking-wide text-slate-300">
                  {result.dashboard.title}
                </div>
                <div className="space-y-0.5">
                  {result.dashboard.rows.slice(0, 9).map((r) => (
                    <div key={r.label} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-500">{r.label}</span>
                      <span className={r.tone === 'up' ? 'text-up' : r.tone === 'down' ? 'text-down' : 'text-slate-200'}>
                        {r.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="px-3 pb-1 text-[9px] text-slate-600">
          {realHere
            ? isDailyTf
              ? 'এই টাইমফ্রেম আপনার ইমপোর্ট করা আসল DSE daily CSV থেকে · CSV-র বাইরের বার modelled warm-up/gap'
              : 'এই টাইমফ্রেম লাইভ DSE snapshot থেকে রেকর্ড করা আসল 5m ক্যান্ডেল থেকে · রেকর্ড শুরুর আগের বার modelled warm-up'
            : 'ওপরের বার = লাইভ DSE দামে অ্যাঙ্কর · বাকি ক্যান্ডেল ও ইনডিকেটর মডেল করা (MODELLED) · DSE public API থেকে পুরনো OHLC পাওয়া যায় না'}
        </div>
        <div className="relative border-t border-white/5">
          <div ref={oscEl} className="h-[150px] w-full" />
          {!hasOsc && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] text-slate-600">
              এই ইনডিকেটরে আলাদা অসিলেটর প্যান নেই
            </div>
          )}
        </div>
      </Panel>

      <IndicatorSummary
        meta={meta}
        result={result}
        loading={loading}
        symbol={symbol}
        tf={tfLabel}
        swingMode={swingMode}
        htfBias={htfBias}
        source={source}
        realDaily={realMeta?.daily}
        realIntraday={realMeta?.intraday}
        bars={bars}
        quote={quote}
      />

      <RealDataPanel source={source} onImported={() => setDataTick((v) => v + 1)} />

      <ScriptInfoPanel activeId={indicator} />
    </div>
  );
}
