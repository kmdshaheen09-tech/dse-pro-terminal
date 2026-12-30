import { Globe2 } from 'lucide-react';
import { num, pct, tone } from '../lib/format';
import type { MarketIndex } from '../types';

export default function GlobalTicker({ indices }: { indices: MarketIndex[] }) {
  const local = indices.filter((i) => i.region === 'Bangladesh');
  const global = indices.filter((i) => i.region !== 'Bangladesh');

  const items = [...local, ...global];

  return (
    <div className="border-b border-white/5 bg-base-900/70">
      <div className="flex items-center gap-2 overflow-x-auto px-3 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="flex shrink-0 items-center gap-1.5 border-r border-white/10 pr-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          <Globe2 className="h-3.5 w-3.5 text-accent" /> Global
        </span>
        {items.map((idx) => (
          <div key={idx.symbol} className="flex shrink-0 items-center gap-2 border-r border-white/5 px-3 last:border-0">
            <span className="text-[10px] font-semibold text-slate-400">{idx.name}</span>
            <span className="font-mono text-[10px] text-slate-200">{num(idx.value, idx.decimals)}</span>
            <span className={`font-mono text-[10px] font-semibold ${tone(idx.changePct)}`}>{pct(idx.changePct)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
