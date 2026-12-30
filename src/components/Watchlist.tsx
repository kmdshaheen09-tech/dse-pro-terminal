import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Plus, Star, X } from 'lucide-react';
import { num, pct, tone } from '../lib/format';
import type { Quote } from '../types';
import { Empty, Panel } from './ui';

const KEY = 'dsepro_watchlist_v1';
const DEFAULT = ['GP', 'ROBI', 'BEXIMCO', 'ACI', 'EBL', 'MATINSPINN', 'BIFC', 'GSPFINANCE', 'PLFSL', 'TITASGAS'];

interface Props {
  quotes: Quote[];
  symbol: string;
  onSelect: (symbol: string) => void;
}

export default function Watchlist({ quotes, symbol, onSelect }: Props) {
  const [symbols, setSymbols] = useState<string[]>(() => {
    try {
      if (typeof localStorage === 'undefined') return DEFAULT;
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : DEFAULT;
      return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT;
    } catch {
      return DEFAULT;
    }
  });
  const [draft, setDraft] = useState('');

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(symbols));
    } catch {
      /* storage optional */
    }
  }, [symbols]);

  const map = useMemo(() => new Map(quotes.map((q) => [q.symbol, q])), [quotes]);
  const options = useMemo(
    () => quotes.map((q) => q.symbol).filter((s) => !symbols.includes(s)).sort().slice(0, 400),
    [quotes, symbols],
  );

  const add = () => {
    const s = draft.trim().toUpperCase();
    if (!s) return;
    if (!map.has(s) || symbols.includes(s)) {
      setDraft('');
      return;
    }
    setSymbols((prev) => [...prev, s]);
    setDraft('');
  };

  return (
    <Panel
      title="মার্কেট ওয়াচলিস্ট"
      subtitle="পছন্দের স্টক যোগ/বাদ দিন · লাইভ দর"
      icon={<Bookmark className="h-3.5 w-3.5" />}
      action={
        <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent">{symbols.length} টি</span>
      }
    >
      <div className="flex gap-1 border-b border-white/5 bg-base-900/40 px-2 py-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          list="watchlist-symbols"
          placeholder="সিম্বল যোগ করুন…"
          className="min-w-0 flex-1 rounded border border-white/10 bg-base-950 px-2 py-1 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-accent/50"
        />
        <datalist id="watchlist-symbols">
          {options.map((s) => <option key={s} value={s} />)}
        </datalist>
        <button onClick={add} className="rounded border border-accent/30 bg-accent/10 px-2 py-1 text-[10px] text-accent hover:bg-accent/20">
          <Plus className="h-3 w-3" />
        </button>
      </div>

      {!symbols.length ? (
        <Empty text="ওয়াচলিস্ট খালি। উপরে সিম্বল লিখে যোগ করুন।" />
      ) : (
        <div className="max-h-[320px] divide-y divide-white/[.04] overflow-auto">
          {symbols.map((s) => {
            const q = map.get(s);
            return (
              <div key={s} className={`group flex items-center gap-2 px-2 py-1.5 transition hover:bg-white/[.04] ${symbol === s ? 'bg-accent/[.06]' : ''}`}>
                <button onClick={() => onSelect(s)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <Star className={`h-3 w-3 shrink-0 ${symbol === s ? 'fill-accent text-accent' : 'text-slate-700'}`} />
                  <span className="w-[92px] shrink-0 truncate font-mono text-[10px] font-semibold text-slate-200">{s}</span>
                  <span className="min-w-0 flex-1 truncate text-[9px] text-slate-600">{q?.name ?? '—'}</span>
                  <span className="shrink-0 font-mono text-[10px] text-slate-300">{q ? num(q.price) : '—'}</span>
                  <span className={`w-[54px] shrink-0 text-right font-mono text-[9px] ${tone(q?.changePct ?? 0)}`}>
                    {q ? pct(q.changePct) : '—'}
                  </span>
                </button>
                <button
                  onClick={() => setSymbols((prev) => prev.filter((x) => x !== s))}
                  className="rounded p-0.5 text-slate-700 opacity-0 transition hover:bg-down/10 hover:text-down group-hover:opacity-100"
                  title="বাদ দিন"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
