import { useMemo } from 'react';
import { Grid2X2, Info } from 'lucide-react';
import { num, pct } from '../lib/format';
import type { BestMonthSector, Sector } from '../types';
import { Empty, Panel } from './ui';

interface Props {
  sectors: Sector[];
  bestSectors?: BestMonthSector[];
  onSelect: (symbol: string) => void;
}

function bg(v: number) {
  const alpha = Math.min(0.42, 0.08 + Math.abs(v) * 0.085);
  return v >= 0 ? `rgba(22,199,132,${alpha.toFixed(3)})` : `rgba(234,57,67,${alpha.toFixed(3)})`;
}

export default function SectorHeatmap({ sectors, bestSectors = [], onSelect }: Props) {
  const bestMap = useMemo(() => new Map(bestSectors.map((b) => [b.sector, b])), [bestSectors]);
  const list = useMemo(() => [...sectors].sort((a, b) => b.changePct - a.changePct), [sectors]);

  return (
    <Panel
      title="সেক্টর হিটম্যাপ"
      subtitle="সবুজ = বাড়া · লাল = কমা · টাইল চাপলে লিডার স্টক খুলবে"
      icon={<Grid2X2 className="h-3.5 w-3.5" />}
      action={<span className="rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent">{list.length} সেক্টর</span>}
    >
      {!list.length ? (
        <Empty text="সেক্টর ডাটা লোড হচ্ছে…" />
      ) : (
        <div className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {list.map((s) => {
            const b = bestMap.get(s.sector);
            const leader = s.leaders?.[0]?.symbol;
            const tip = [
              s.sector,
              `আজ: ${pct(s.changePct)}`,
              `${s.count} টি স্টক · ${s.advancers} উঠেছে / ${s.decliners} নেমেছে`,
              b ? `বেস্ট মাস: ${b.bestMonthLabel} (গড় ${num(b.bestMonthAvg, 1)}%)` : '',
              b ? `সেরা: ${b.bestYear} · ${pct(b.bestReturn)} (${b.bestFrom} → ${b.bestTo})` : '',
              b ? `ট্রেন্ড শুরু: ${b.trendStart}` : '',
            ].filter(Boolean).join('\n');
            return (
              <button
                key={s.sector}
                onClick={() => leader && onSelect(leader)}
                title={tip}
                className="min-h-[74px] rounded-lg border border-white/5 px-2 py-1.5 text-left transition hover:border-accent/40 hover:brightness-125"
                style={{ background: bg(s.changePct) }}
              >
                <div className="truncate text-[9px] font-semibold leading-tight text-slate-100">{s.sector}</div>
                <div className={`mt-1 font-mono text-sm font-bold leading-none ${s.changePct >= 0 ? 'text-up' : 'text-down'}`}>
                  {pct(s.changePct)}
                </div>
                <div className="mt-1 truncate text-[8px] leading-tight text-slate-300/80">
                  {b ? `বেস্ট ${b.bestMonthLabel} · +${num(b.bestMonthAvg, 1)}%` : `${s.count} টি স্টক`}
                </div>
                {leader && <div className="truncate font-mono text-[8px] text-slate-400/80">L: {leader}</div>}
              </button>
            );
          })}
        </div>
      )}
      <div className="border-t border-white/5 bg-base-900/40 px-3 py-2">
        <p className="flex items-start gap-1.5 text-[9px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-2.5 w-2.5 shrink-0 text-accent" />
          <span>বেস্ট মাস ও ট্রেন্ড শুরুর তারিখ মডেল করা দীর্ঘমেয়াদি সিরিজ থেকে; সেক্টরভিত্তিক স্টক র্যাঙ্ক শীট ২-এ।</span>
        </p>
      </div>
    </Panel>
  );
}
