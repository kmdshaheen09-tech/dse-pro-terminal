import { useMemo, useState } from 'react';
import { Flame, Layers3, Search, Star, TrendingUp } from 'lucide-react';
import { compact, num, pct, tone } from '../lib/format';
import { Panel, Pill } from './ui';
import type { Quote, Sector } from '../types';

interface Props {
  quotes: Quote[];
  sectors: Sector[];
  symbol: string;
  onSelect: (symbol: string) => void;
  /** Hide the market watchlist + sector heatmap on sheets 3–6. */
  showMarketPanels?: boolean;
}

export default function Sidebar({ quotes, sectors, symbol, onSelect, showMarketPanels = true }: Props) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'watch' | 'gainers' | 'losers'>('watch');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = quotes;
    if (q) rows = rows.filter((x) => x.symbol.toLowerCase().includes(q) || x.name.toLowerCase().includes(q) || x.sector.toLowerCase().includes(q));
    if (!q && tab === 'gainers') rows = [...rows].sort((a, b) => b.changePct - a.changePct);
    if (!q && tab === 'losers') rows = [...rows].sort((a, b) => a.changePct - b.changePct);
    if (!q && tab === 'watch') rows = [...rows].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
    return rows.slice(0, 16);
  }, [quotes, query, tab]);

  const maxSector = Math.max(1, ...sectors.map((s) => Math.abs(s.changePct)));

  return (
    <aside className="flex flex-col gap-3">
      {showMarketPanels && <Panel title="মার্কেট ওয়াচলিস্ট" subtitle={`${quotes.length} টি তালিকাভুক্ত স্টক`} icon={<Star className="h-3.5 w-3.5" />}>
        <div className="p-2">
          <div className="flex items-center gap-2 rounded-md border border-white/10 bg-base-900 px-2 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="সিম্বল বা কোম্পানি খুঁজুন…"
              className="w-full bg-transparent text-[11px] text-slate-200 outline-none placeholder:text-slate-600"
            />
          </div>
          <div className="mt-2 flex gap-1">
            {([['watch', 'সক্রিয়'], ['gainers', 'গেইনার'], ['losers', 'লুজার']] as const).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`flex-1 rounded px-1.5 py-1 text-[10px] font-medium transition ${
                  tab === k ? 'bg-accent/15 text-accent' : 'bg-white/[.03] text-slate-500 hover:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-2 max-h-[360px] space-y-0.5 overflow-y-auto pr-0.5">
            {filtered.map((q) => (
              <button
                key={q.symbol}
                onClick={() => onSelect(q.symbol)}
                className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left transition ${
                  symbol === q.symbol ? 'bg-accent/15 ring-1 ring-accent/30' : 'hover:bg-white/5'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[11px] font-semibold text-slate-200">{q.symbol}</span>
                    {Math.abs(q.changePct) > 3 && <Flame className="h-2.5 w-2.5 text-orange-400" />}
                  </div>
                  <div className="truncate text-[9px] text-slate-600">{q.name}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-[11px] text-slate-200">{num(q.price)}</div>
                  <div className={`font-mono text-[9px] ${tone(q.changePct)}`}>{pct(q.changePct)}</div>
                </div>
              </button>
            ))}
            {!filtered.length && <div className="py-6 text-center text-[10px] text-slate-600">কোনো স্টক পাওয়া যায়নি</div>}
          </div>
        </div>
      </Panel>}

      {showMarketPanels && <Panel title="সেক্টর হিটম্যাপ" subtitle="আপডেট প্রতি ২ সেকেন্ডে" icon={<Layers3 className="h-3.5 w-3.5" />}>
        <div className="space-y-1.5 p-2.5">
          {sectors.map((s) => (
            <div key={s.sector} className="group">
              <div className="mb-0.5 flex items-center justify-between text-[10px]">
                <span className="truncate text-slate-400">{s.sector}</span>
                <span className={`font-mono font-semibold ${tone(s.changePct)}`}>{pct(s.changePct)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(4, (Math.abs(s.changePct) / maxSector) * 100)}%`,
                    background: s.changePct >= 0 ? '#16c784' : '#ea3943',
                    opacity: 0.85,
                  }}
                />
              </div>
              <div className="mt-0.5 flex gap-1 text-[9px] text-slate-600">
                {s.leaders.map((l) => (
                  <span key={l.symbol} className={tone(l.changePct)}>{l.symbol} {pct(l.changePct, 1)}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>}

      <Panel title="ট্রেডিংয়ের জন্য দ্রুত" subtitle="সবচেয়ে বেশি কার্যকলাপ" icon={<TrendingUp className="h-3.5 w-3.5" />}>
        <div className="divide-y divide-white/5">
          {quotes.slice().sort((a, b) => b.volume - a.volume).slice(0, 5).map((q, i) => (
            <button key={q.symbol} onClick={() => onSelect(q.symbol)} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-white/5">
              <span className="w-3 font-mono text-[10px] text-slate-600">{i + 1}</span>
              <span className="font-mono text-[11px] font-semibold text-slate-200">{q.symbol}</span>
              <Pill color="blue">{compact(q.volume)}</Pill>
              <span className={`ml-auto font-mono text-[10px] ${tone(q.changePct)}`}>{pct(q.changePct)}</span>
            </button>
          ))}
        </div>
      </Panel>
    </aside>
  );
}
