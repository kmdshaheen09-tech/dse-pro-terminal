import type { CanvasRenderingTarget2D } from 'fancy-canvas';
import { customSeriesDefaultOptions, type CustomData, type CustomSeriesOptions, type Coordinate,
  type IChartApi, type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type ISeriesApi,
  type PaneRendererCustomData, type Time } from 'lightweight-charts';

/** Filled polygon between two indicator lines — TradingView's `fill` / `gradient` band. */
export interface BandPoint extends CustomData<Time> {
  time: Time;
  top: number;
  bottom: number;
}

class BandRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, BandPoint> | null = null;
  constructor(private readonly _color: string) {}

  update(data: PaneRendererCustomData<Time, BandPoint>): void {
    this._data = data;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: (price: number) => Coordinate | null): void {
    const data = this._data;
    const range = data?.visibleRange;
    if (!data || !range) return;
    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio, verticalPixelRatio }) => {
      const from = Math.max(0, range.from - 1);
      const to = Math.min(data.bars.length - 1, range.to + 1);
      const pts: { x: number; top: number; bottom: number }[] = [];
      for (let i = from; i <= to; i++) {
        const bar = data.bars[i];
        const raw = bar.originalData;
        if (raw == null || !Number.isFinite(raw.top) || !Number.isFinite(raw.bottom)) continue;
        const yTop = priceConverter(raw.top);
        const yBot = priceConverter(raw.bottom);
        if (yTop == null || yBot == null) continue;
        pts.push({ x: bar.x * horizontalPixelRatio, top: yTop * verticalPixelRatio, bottom: yBot * verticalPixelRatio });
      }
      if (pts.length < 2) return;
      ctx.fillStyle = this._color;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].top);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].top);
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].bottom);
      ctx.closePath();
      ctx.fill();
    });
  }
}

class BandPaneView implements ICustomSeriesPaneView<Time, BandPoint, CustomSeriesOptions> {
  private readonly _renderer: BandRenderer;
  constructor(color: string) {
    this._renderer = new BandRenderer(color);
  }
  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }
  update(data: PaneRendererCustomData<Time, BandPoint>): void {
    this._renderer.update(data);
  }
  priceValueBuilder(plotRow: BandPoint): number[] {
    return [plotRow.top, plotRow.bottom, plotRow.top];
  }
  isWhitespace(data: BandPoint | { time: Time }): data is { time: Time } {
    return !('top' in data) || !Number.isFinite(data.top) || !Number.isFinite(data.bottom);
  }
  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: '#26a69a', priceLineVisible: false, lastValueVisible: false };
  }
}

/** Creates a true between-lines filled band on the given chart pane. */
export function addBandSeries(
  chart: IChartApi,
  top: (number | null)[],
  bottom: (number | null)[],
  times: Time[],
  color: string,
): ISeriesApi<'Custom'> | null {
  const points: (BandPoint | { time: Time })[] = [];
  for (let i = 0; i < times.length; i++) {
    const t = top[i];
    const b = bottom[i];
    if (t == null || b == null || !Number.isFinite(t) || !Number.isFinite(b)) {
      points.push({ time: times[i] });
    } else {
      points.push({ time: times[i], top: Math.max(t, b), bottom: Math.min(t, b) });
    }
  }
  if (!points.some((x) => 'top' in x)) return null;
  const series = chart.addCustomSeries(new BandPaneView(color));
  series.setData(points);
  return series;
}

/** Translucent candle halo — approximates Pine/TV neon "Glow candles". */
export interface GlowPoint extends CustomData<Time> {
  time: Time;
  low: number;
  high: number;
  color: string;
}

class CandleGlowRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, GlowPoint> | null = null;

  update(data: PaneRendererCustomData<Time, GlowPoint>): void {
    this._data = data;
  }

  draw(target: CanvasRenderingTarget2D, priceConverter: (price: number) => Coordinate | null): void {
    const data = this._data;
    const range = data?.visibleRange;
    if (!data || !range) return;
    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio, verticalPixelRatio }) => {
      const from = Math.max(0, range.from - 1);
      const to = Math.min(data.bars.length - 1, range.to + 1);
      ctx.lineCap = 'round';
      for (let i = from; i <= to; i++) {
        const raw = data.bars[i]?.originalData;
        if (raw == null || !Number.isFinite(raw.low) || !Number.isFinite(raw.high)) continue;
        const yHigh = priceConverter(raw.high);
        const yLow = priceConverter(raw.low);
        if (yHigh == null || yLow == null) continue;
        const x = data.bars[i].x * horizontalPixelRatio;
        const y1 = Math.min(yHigh, yLow) * verticalPixelRatio;
        const y2 = Math.max(yHigh, yLow) * verticalPixelRatio;
        ctx.strokeStyle = raw.color;
        ctx.globalAlpha = 0.30;
        ctx.lineWidth = 18 * horizontalPixelRatio;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 7 * horizontalPixelRatio;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }
}

class CandleGlowPaneView implements ICustomSeriesPaneView<Time, GlowPoint, CustomSeriesOptions> {
  private readonly _renderer = new CandleGlowRenderer();
  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }
  update(data: PaneRendererCustomData<Time, GlowPoint>): void {
    this._renderer.update(data);
  }
  priceValueBuilder(plotRow: GlowPoint): number[] {
    return [plotRow.high, plotRow.low, plotRow.high];
  }
  isWhitespace(data: GlowPoint | { time: Time }): data is { time: Time } {
    return !('high' in data) || !Number.isFinite(data.high) || !Number.isFinite(data.low);
  }
  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: '#00E5A0', priceLineVisible: false, lastValueVisible: false };
  }
}

/** Empty glow series created BEFORE candles so its halo renders beneath candle bodies. */
export function createCandleGlowSeries(chart: IChartApi): ISeriesApi<'Custom'> {
  const series = chart.addCustomSeries(new CandleGlowPaneView());
  series.setData([]);
  return series;
}

/** Updates the halo from a candle array and per-bar neon colours (`null` = no glow). */
export function setCandleGlow(
  series: ISeriesApi<'Custom'>,
  bars: Array<{ time: string | number; high: number; low: number }>,
  colors?: (string | null)[] | null,
): void {
  if (!colors?.length) {
    series.setData([]);
    return;
  }
  const pts: (GlowPoint | { time: Time })[] = [];
  for (let i = 0; i < bars.length; i++) {
    const c = colors[i];
    if (!c) {
      pts.push({ time: bars[i].time as Time });
    } else {
      const rgba = c.startsWith('#') && c.length === 7
        ? `rgba(${parseInt(c.slice(1, 3), 16)},${parseInt(c.slice(3, 5), 16)},${parseInt(c.slice(5, 7), 16)},1)`
        : c;
      pts.push({ time: bars[i].time as Time, high: bars[i].high, low: bars[i].low, color: rgba });
    }
  }
  series.setData(pts);
}

/** Pine `plot.style_histogram` with linewidth > 1 — wider columns than lightweight-charts' default. */
export interface ThickBarPoint extends CustomData<Time> {
  time: Time;
  value: number;
  color: string;
}

class ThickHistogramRenderer implements ICustomSeriesPaneRenderer {
  private _data: PaneRendererCustomData<Time, ThickBarPoint> | null = null;
  private _base = 0;
  private _fraction = 0.75;
  constructor(base: number, fraction: number) {
    this._base = base;
    this._fraction = fraction;
  }
  update(data: PaneRendererCustomData<Time, ThickBarPoint>): void {
    this._data = data;
  }
  draw(target: CanvasRenderingTarget2D, priceConverter: (price: number) => Coordinate | null): void {
    const data = this._data;
    const range = data?.visibleRange;
    if (!data || !range) return;
    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio, verticalPixelRatio }) => {
      const spacing = data.bars.length > 1 ? Math.abs(data.bars[1].x - data.bars[0].x) : 10;
      const w = Math.max(2, Math.round(spacing * this._fraction)) * horizontalPixelRatio;
      const from = Math.max(0, range.from - 1);
      const to = Math.min(data.bars.length - 1, range.to + 1);
      const yBase = priceConverter(this._base);
      const y0 = yBase == null ? 0 : yBase * verticalPixelRatio;
      for (let i = from; i <= to; i++) {
        const raw = data.bars[i]?.originalData;
        if (raw == null || !Number.isFinite(raw.value)) continue;
        const y = priceConverter(raw.value);
        if (y == null) continue;
        const y1 = y * verticalPixelRatio;
        ctx.fillStyle = raw.color;
        ctx.fillRect(data.bars[i].x * horizontalPixelRatio - w / 2, Math.min(y0, y1), w, Math.max(1, Math.abs(y1 - y0)));
      }
    });
  }
}

class ThickHistogramPaneView implements ICustomSeriesPaneView<Time, ThickBarPoint, CustomSeriesOptions> {
  private readonly _renderer: ThickHistogramRenderer;
  constructor(base: number, fraction: number) {
    this._renderer = new ThickHistogramRenderer(base, fraction);
  }
  renderer(): ICustomSeriesPaneRenderer {
    return this._renderer;
  }
  update(data: PaneRendererCustomData<Time, ThickBarPoint>): void {
    this._renderer.update(data);
  }
  priceValueBuilder(plotRow: ThickBarPoint): number[] {
    return [plotRow.value, 0, plotRow.value];
  }
  isWhitespace(data: ThickBarPoint | { time: Time }): data is { time: Time } {
    return !('value' in data) || !Number.isFinite(data.value);
  }
  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, color: '#16c784', priceLineVisible: false, lastValueVisible: false };
  }
}

/** Creates a thick Pine-style histogram; `linewidth` scales column width. */
export function addThickHistogram(
  chart: IChartApi,
  values: (number | null)[],
  times: Time[],
  color: string,
  colors?: (string | null)[],
  linewidth = 3,
): ISeriesApi<'Custom'> | null {
  const pts: (ThickBarPoint | { time: Time })[] = [];
  for (let i = 0; i < times.length; i++) {
    const v = values[i];
    if (v == null || !Number.isFinite(v)) {
      pts.push({ time: times[i] });
    } else {
      pts.push({ time: times[i], value: v, color: colors?.[i] ?? color });
    }
  }
  if (!pts.some((x) => 'value' in x)) return null;
  const fraction = Math.min(0.92, Math.max(0.25, 0.25 * linewidth));
  const series = chart.addCustomSeries(new ThickHistogramPaneView(0, fraction));
  series.setData(pts);
  return series;
}
