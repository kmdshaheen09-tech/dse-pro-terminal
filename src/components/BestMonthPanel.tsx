import { useMemo, useState } from 'react';
import { CalendarDays, Info, Search, TrendingUp } from 'lucide-react';
import { num, pct, timeAgo, tk, tone } from '../lib/format';
import type { BestMonthPayload } from '../types';
import { Empty, Panel } from './ui';

interface Props {
  payload: BestMonthPayload | null;
  loading: boolean;
  onSelect: (symbol: string) => void;
}

function shortDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value.slice(8)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : value || '—';
}

export default function BestMonthPanel({ payload, loading, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'bestReturn' | 'bestMonthAvg'>('bestReturn');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (payload?.stocks ?? [])
      .filter((r) => !q || `${r.symbol} ${r.name} ${r.sector}`.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'bestReturn' ? b.bestReturn - a.bestReturn : b.bestMonthAvg - a.bestMonthAvg))
      .slice(0, 400)
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }, [payload, query, sort]);

  return (
    <Panel
      title="BEST MONTH — সব স্টক"
      subtitle="কোন মাসে সবচেয়ে বেশি বাড়া, কোন তারিখ থেকে ট্রেন্ড শুরু"
      icon={<CalendarDays className="h-3.5 w-3.5" />}
      action={
        <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold text-accent">
          {payload ? `${payload.stocks.length} স্টক` : 'লোড হচ্ছে'}
        </span>
      }
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 bg-base-900/40 px-3 py-2">
        <label className="relative min-w-[180px] flex-1">
          <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-600" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="সিম্বল / নাম / সেক্টর খুঁজুন"
            className="w-full rounded-lg border border-white/10 bg-base-950 py-1.5 pl-7 pr-2 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-accent/50"
          />
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'bestReturn' | 'bestMonthAvg')}
          className="rounded-lg border border-white/10 bg-base-950 px-2 py-1.5 text-[10px] text-slate-300 outline-none focus:border-accent/50"
        >
          <option value="bestReturn">সেরা রিটার্ন অনুযায়ী</option>
          <option value="bestMonthAvg">মাসের গড় অনুযায়ী</option>
        </select>
        <span className="text-[9px] text-slate-600">সেক্টরভিত্তিক বেস্ট মাস এখন শীট ১-এর হিটম্যাপে</span>
      </div>

      {loading ? (
        <div className="px-3 py-10 text-center text-[11px] text-slate-500">মাসের হিসাব করা হচ্ছে…</div>
      ) : !items.length ? (
        <Empty text="এই ফিল্টারে কোনো স্টক পাওয়া যায়নি।" />
      ) : (
        <div className="max-h-[430px] overflow-auto">
          <table className="w-full min-w-[900px] text-[10px]">
            <thead className="sticky top-0 z-10 border-b border-white/5 bg-base-900 text-slate-500">
              <tr>
                <th className="px-2 py-2 text-left">#</th>
                <th className="px-2 py-2 text-left">স্টক</th>
                <th className="px-2 py-2 text-left">সেক্টর</th>
                <th className="px-2 py-2 text-right">দর</th>
                <th className="px-2 py-2 text-left">বেস্ট মাস (গড়)</th>
                <th className="px-2 py-2 text-left">সেরা সময়</th>
                <th className="px-2 py-2 text-right">সেরা রিটার্ন</th>
                <th className="px-2 py-2 text-left">মেয়াদ</th>
                <th className="px-2 py-2 text-left">ট্রেন্ড শুরু</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.symbol} className="border-b border-white/[.03] transition hover:bg-white/[.04]">
                  <td className={`px-2 py-1.5 font-mono font-bold ${row.rank <= 3 ? 'text-gold' : 'text-slate-600'}`}>{String(row.rank).padStart(2, '0')}</td>
                  <td className="px-2 py-1.5">
                    <button onClick={() => onSelect(row.symbol)} className="font-mono font-semibold text-slate-100 hover:text-accent">
                      {row.symbol}
                    </button>
                    <div className="max-w-[130px] truncate text-[9px] text-slate-600">{row.name}</div>
                  </td>
                  <td className="max-w-[130px] truncate px-2 py-1.5 text-[9px] text-slate-500">{row.sector}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-300">{tk(row.price)}</td>
                  <td className="px-2 py-1.5">
                    <span className="font-semibold text-slate-100">{row.bestMonthLabel}</span>
                    <span className={`ml-1 font-mono ${tone(row.bestMonthAvg)}`}>{row.bestMonthAvg > 0 ? '+' : ''}{num(row.bestMonthAvg, 1)}%</span>
                    <div className="text-[9px] text-slate-600">{row.bestMonthSamples} বছরের গড়</div>
                  </td>
                  <td className="px-2 py-1.5 font-mono text-slate-400">{row.bestYear}</td>
                  <td className={`px-2 py-1.5 text-right font-mono font-semibold ${tone(row.bestReturn)}`}>{pct(row.bestReturn)}</td>
                  <td className="px-2 py-1.5 font-mono text-[9px] text-slate-500">{shortDate(row.bestFrom)} → {shortDate(row.bestTo)}</td>
                  <td className="px-2 py-1.5 font-mono text-[9px] text-accent">{shortDate(row.trendStart)}</td>
                  <td className="px-2 py-1.5">
                    <button onClick={() => onSelect(row.symbol)} className="rounded p-1 text-slate-600 hover:bg-accent/10 hover:text-accent" title="চার্ট খুলুন">
                      <TrendingUp className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-white/5 bg-base-900/40 px-3 py-2.5">
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <span>
            <b>বেস্ট মাস</b> = মডেল করা দীর্ঘমেয়াদি সিরিজে ওই ক্যালেন্ডার মাসে গড়ে সবচেয়ে বেশি বাড়া। <b>সেরা সময়</b> = সবচেয়ে বেশি
            রিটার্ন দেওয়া নির্দিষ্ট বছর ও মাস। <b>ট্রেন্ড শুরু</b> = সাম্প্রতিক নিচু অবস্থানের পর ৩০ সেশনে ১৫%+ বাড়ার সূচনা তারিখ।
            DSE public API পুরনো OHLC দেয় না, তাই এটা মডেল করা প্যাটার্ন—ভবিষ্যতের গ্যারান্টি নয়।
          </span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[9px] text-slate-600">
          <span>{items.length} টি দেখানো হচ্ছে</span>
          <span>{payload?.generatedAt ? `আপডেট: ${timeAgo(payload.generatedAt)}` : ''}</span>
        </div>
      </div>
    </Panel>
  );
}
