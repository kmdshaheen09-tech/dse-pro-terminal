import { useMemo, useState } from 'react';
import { Activity, Filter, Newspaper, TrendingDown, TrendingUp } from 'lucide-react';
import { num, sentimentLabel, timeAgo } from '../lib/format';
import { Empty, Panel, Pill } from './ui';
import type { NewsItem } from '../types';

export default function NewsSentiment({ news, onSymbolClick }: { news: NewsItem[]; onSymbolClick: (s: string) => void }) {
  const [filter, setFilter] = useState<'all' | 'pos' | 'neg'>('all');

  const stats = useMemo(() => {
    const real = news.filter((n) => !n.demo);
    const scored = real.filter((n) => !n.sentimentUnverified);
    const pos = scored.filter((n) => n.sentiment > 0.35).length;
    const neg = scored.filter((n) => n.sentiment < -0.35).length;
    const avg = scored.length ? scored.reduce((a, n) => a + n.sentiment, 0) / scored.length : 0;
    return { pos, neg, neu: scored.length - pos - neg, avg, realCount: real.length, scoredCount: scored.length, total: news.length };
  }, [news]);

  const items = news.filter((n) => (filter === 'all' ? true : filter === 'pos' ? n.sentiment > 0.35 : n.sentiment < -0.35));
  const pctPos = stats.scoredCount ? (stats.pos / stats.scoredCount) * 100 : 0;
  const pctNeg = stats.scoredCount ? (stats.neg / stats.scoredCount) * 100 : 0;

  return (
    <Panel
      title="নিউজ সেন্টিমেন্ট অ্যানালাইসিস ফিড"
      subtitle="স্বয়ংক্রিয় সেন্টিমেন্ট স্কোর (−১ … +১)"
      icon={<Newspaper className="h-3.5 w-3.5" />}
      action={stats.scoredCount ? <Pill color={stats.avg > 0.15 ? 'green' : stats.avg < -0.15 ? 'red' : 'slate'}>OVERALL {num(stats.avg, 2)} · SCORED {stats.scoredCount}</Pill> : <Pill color="amber">UNSCORED/DEMO — OVERALL N/A</Pill>}
    >
      <div className="border-b border-white/5 p-3">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-full ${stats.avg >= 0 ? 'bg-up/10 text-up' : 'bg-down/10 text-down'}`}>
            {stats.avg >= 0 ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
          </div>
          <div className="flex-1">
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>বাজার মনোভাব</span>
              <span className="font-mono font-semibold text-slate-200">{stats.scoredCount ? (stats.avg >= 0.15 ? 'BULLISH' : stats.avg <= -0.15 ? 'BEARISH' : 'NEUTRAL') : 'UNSCORED — স্কোর যাচাই হয়নি'}</span>
            </div>
            <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-white/5">
              <div className="bg-up transition-all" style={{ width: `${pctPos}%` }} />
              <div className="bg-slate-600 transition-all" style={{ width: `${100 - pctPos - pctNeg}%` }} />
              <div className="bg-down transition-all" style={{ width: `${pctNeg}%` }} />
            </div>
            <div className="mt-1 flex gap-3 text-[9px]">
              <span className="text-up">▲ {stats.pos} ইতিবাচক</span>
              <span className="text-slate-500">● {stats.neu} নিরপেক্ষ</span>
              <span className="text-down">▼ {stats.neg} নেতিবাচক</span>
            </div>
          </div>
          <Activity className="h-4 w-4 text-slate-600" />
        </div>
      </div>

      <div className="flex items-center gap-1 px-3 py-2">
        <Filter className="h-3 w-3 text-slate-600" />
        {([['all', 'সব'], ['pos', 'ইতিবাচক'], ['neg', 'নেতিবাচক']] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`rounded px-2 py-1 text-[10px] transition ${filter === k ? 'bg-accent/15 text-accent' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="max-h-[420px] space-y-1.5 overflow-y-auto px-3 pb-3">
        {items.map((n) => (
          <div key={n.id} className="group rounded-md border border-white/5 bg-base-900/50 p-2.5 transition hover:border-white/10">
            <div className="flex items-start gap-2">
              <div className="mt-0.5 w-12 shrink-0">
                <div className={`text-[9px] font-semibold ${n.sentiment > 0 ? 'text-up' : n.sentiment < 0 ? 'text-down' : 'text-slate-500'}`}>
                  {n.sentimentUnverified ? '—' : num(n.sentiment, 2)}
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full"
                    style={{ width: n.sentimentUnverified ? '0%' : `${Math.abs(n.sentiment) * 100}%`, background: n.sentiment >= 0 ? '#16c784' : '#ea3943' }}
                  />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-snug text-slate-200">{n.headline}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[9px] text-slate-600">
                  <span>{n.source}</span><span>·</span><span>{n.tag}</span><span>·</span><span>{timeAgo(n.publishedAt)}</span>
                  <button onClick={() => onSymbolClick(n.symbol)} className="ml-auto font-mono text-accent opacity-70 group-hover:opacity-100">{n.symbol} ↗</button>
                </div>
              </div>
              {n.demo && <Pill color="amber">DEMO</Pill>}
              {n.sentimentUnverified ? <Pill color="amber">UNSCORED</Pill> : <Pill color={n.sentiment > 0.35 ? 'green' : n.sentiment < -0.35 ? 'red' : 'slate'}>{sentimentLabel(n.sentiment)}</Pill>}
            </div>
          </div>
        ))}
        {!items.length && <Empty text="এই ফিল্টারে কোনো খবর নেই।" />}
      </div>
    </Panel>
  );
}
