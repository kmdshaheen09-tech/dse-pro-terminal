import type { HtfPanelData, HtfPanelInfo } from '../lib/indicatorEngine';
import { tvHistColor } from '../lib/indicatorHtfMacd';

interface Props {
  panels?: HtfPanelData[];
  info?: HtfPanelInfo;
}

const POS_CLASS: Record<string, string> = {
  'Top Left': 'top-2 left-2',
  'Top Right': 'top-2 right-2',
  'Bottom Left': 'bottom-2 left-2',
  'Bottom Right': 'bottom-2 right-2',
  'Middle Left': 'top-1/2 -translate-y-1/2 left-2',
  'Middle Right': 'top-1/2 -translate-y-1/2 right-2',
};

const fmtVal = (v: number | null | undefined) =>
  v == null || !Number.isFinite(v) ? '—' : (Math.round(v * 100) === 0 ? '0' : v.toFixed(2).replace(/\.?0+$/, ''));

/** One TradingView-style HTF mini-chart panel: optional candles + MACD/Signal lines + histogram. */
function MiniPanel({ p, showCandles }: { p: HtfPanelData; showCandles: boolean }) {
  const W = 240, H = 92, TOP = 6, BOT = 86, PAD = 6;
  const plotH = BOT - TOP;
  const plotW = W - PAD * 2;
  const n = p.c.length;
  if (!n) return <div className="flex h-full items-center justify-center text-[9px] text-slate-600">{p.tf} —</div>;

  const highs = p.h.filter(Number.isFinite);
  const lows = p.l.filter(Number.isFinite);
  const pHigh = highs.length ? Math.max(...highs) : 1;
  const pLow = lows.length ? Math.min(...lows) : 0;
  const pSpan = Math.max(1e-9, pHigh - pLow);
  const mapPrice = (v: number) => TOP + (1 - (v - pLow) / pSpan) * plotH;

  const macdVals = [...p.s1, ...p.s2, ...p.s3].filter((v): v is number => v != null && Number.isFinite(v));
  const mMin = macdVals.length ? Math.min(...macdVals, 0) : 0;
  const mMax = macdVals.length ? Math.max(...macdVals, 0) : 1;
  const mSpan = Math.max(1e-9, mMax - mMin);
  const mapMacd = (v: number) => TOP + (1 - (v - mMin) / mSpan) * plotH;

  const step = plotW / Math.max(1, n);
  const cx = (i: number) => PAD + (i + 0.5) * step;
  const candleW = Math.min(6, Math.max(1.5, step * 0.62));
  const y0 = mapMacd(0);

  const linePath = (arr: (number | null)[]) => {
    // Pine arrays are newest-first; walk oldest → newest to connect consecutive bars.
    let d = '';
    for (let i = n - 1; i >= 0; i--) {
      const v = arr[i];
      if (v == null || !Number.isFinite(v)) continue;
      d += `${d ? 'L' : 'M'}${cx(i).toFixed(1)},${mapMacd(v).toFixed(1)}`;
    }
    return d;
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="none">
      <line x1={PAD} y1={y0} x2={W - PAD} y2={y0} stroke="rgba(128,128,128,0.45)" strokeWidth="0.8" strokeDasharray="3 3" />
      {showCandles && Array.from({ length: n }, (_, i) => {
        const bull = p.o[i] <= p.c[i];
        const col = bull ? 'rgba(0,255,0,0.4)' : 'rgba(255,0,255,0.4)';
        const yo = mapPrice(p.o[i]), yc = mapPrice(p.c[i]);
        const bodyTop = Math.min(yo, yc), bodyH = Math.max(1.4, Math.abs(yc - yo));
        return (
          <g key={`k${i}`}>
            <line x1={cx(i)} y1={mapPrice(p.h[i])} x2={cx(i)} y2={mapPrice(p.l[i])} stroke={col} strokeWidth="1" />
            <rect x={cx(i) - candleW / 2} y={bodyTop} width={candleW} height={bodyH} fill={col} />
          </g>
        );
      })}
      {Array.from({ length: n }, (_, i) => {
        const v = p.s3[i];
        if (v == null || !Number.isFinite(v)) return null;
        return (
          <line key={`h${i}`} x1={cx(i)} y1={y0} x2={cx(i)} y2={mapMacd(v)}
            stroke={p.histColors[i] ?? tvHistColor(v, p.s3[i + 1])} strokeWidth={Math.max(1.6, Math.min(3.2, step * 0.55))} />
        );
      })}
      <path d={linePath(p.s1)} fill="none" stroke="#FFEB3B" strokeWidth="1.4" strokeLinejoin="round" />
      <path d={linePath(p.s2)} fill="none" stroke="#00FFFF" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

export default function HtfPanelsOverlay({ panels, info }: Props) {
  if (!panels?.length || !info) return null;
  const count = Math.min(4, panels.length);
  const gridClass = count === 4
    ? 'grid grid-cols-2 grid-rows-2 gap-1.5 flex-1 min-h-0'
    : count === 1
      ? 'grid grid-cols-1 place-content-center gap-1.5 flex-1 min-h-0'
      : 'grid grid-cols-1 auto-rows-fr gap-1.5 flex-1 min-h-0';
  const tablePos = POS_CLASS[info.tablePosition] ?? POS_CLASS['Bottom Right'];

  return (
    <div
      className={`relative flex h-[420px] w-full shrink-0 flex-col border-t border-[#2a2e39] bg-[#131722] p-2
        ${count === 4 ? 'lg:w-[520px]' : 'lg:w-[280px]'} lg:border-l lg:border-t-0`}
    >
      <div className="mb-1 flex items-center justify-between gap-2 text-[9px] font-mono text-slate-500">
        <span className="tracking-wide text-slate-300">HTF PANELS</span>
        <span>{info.activeTfs.slice(0, count).join(' · ')}</span>
      </div>
      <div className={gridClass}>
        {panels.slice(0, count).map((p) => (
          <div key={p.tfKey} className="flex min-h-0 items-stretch gap-1 rounded border border-[#2a2e39]/70 bg-[#0e131d]/60 px-1 py-0.5">
            {info.showPanelLabels && (
              <span className="flex w-7 shrink-0 items-center justify-end font-mono text-[9px] font-semibold text-[#b2b5be]">
                {p.tf}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <MiniPanel p={p} showCandles={info.showPanelCandles} />
            </div>
          </div>
        ))}
      </div>
      {info.showSignalTable && (
        <div className={`absolute ${tablePos} z-10 rounded border border-white/10 bg-[#0b1220]/92 p-1.5 font-mono text-[8px] shadow-lg backdrop-blur-sm`}>
          <div className="grid grid-cols-[28px_repeat(3,minmax(42px,1fr))] gap-x-2 border-b border-white/10 pb-1 text-slate-400">
            <span>TF</span>
            <span className="text-[#FFEB3B]">MACD</span>
            <span className="text-[#00FFFF]">Signal</span>
            <span className="text-[#FF00FF]">Histogram</span>
          </div>
          {info.showPanelValuesTable && panels.slice(0, count).map((p) => {
            const col = tvHistColor(p.s3[0], p.s3[1], true);
            return (
              <div key={`t${p.tfKey}`} className="grid grid-cols-[28px_repeat(3,minmax(42px,1fr))] gap-x-2 pt-0.5 text-slate-200">
                <span className="text-slate-400">{p.tf}</span>
                <span>{fmtVal(p.s1[0])}</span>
                <span>{fmtVal(p.s2[0])}</span>
                <span style={{ color: col }}>{fmtVal(p.s3[0])}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
