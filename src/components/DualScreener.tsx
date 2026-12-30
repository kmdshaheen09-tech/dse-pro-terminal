import type { ReactNode } from 'react';
import { ArrowUpRight, Flame, ListOrdered, Rocket, ShieldCheck, Zap } from 'lucide-react';
import { num, pct, timeAgo, tone } from '../lib/format';
import type { ScreenerRow } from '../types';
import { Empty, Panel, Pill, ScoreBar } from './ui';

interface Props {
  fastRows: ScreenerRow[];
  strongRows: ScreenerRow[];
  fastLoading: boolean;
  strongLoading: boolean;
  fastUpdated: number;
  strongUpdated: number;
  onSelect: (symbol: string) => void;
}

export default function DualScreener({ fastRows, strongRows, fastLoading, strongLoading, fastUpdated, strongUpdated, onSelect }: Props) {
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <RankTable
        title="FAST RUN — দ্রুত গতির স্টক"
        subtitle="ভলিউম স্পাইক + মোমেন্টাম + ক্রমাগত বাড়া"
        icon={<Rocket className="h-3.5 w-3.5" />}
        rows={fastRows}
        loading={fastLoading}
        updated={fastUpdated}
        accent="orange"
        note="লাইভ মোডে আজির change% আসল; ৫/২০ দিনের রিটার্ন, ভলিউম স্পাইক ও ট্রেন্ড আসল (অক্টো–ডিসে) + ওয়ার্ম-আপ সিরিজ থেকে। দ্রুত উঠার মানে পরে নামাও হতে পারে।"
        onSelect={onSelect}
      />
      <RankTable
        title="STRONG MOVE — শক্তিশালী স্টক"
        subtitle="ট্রেন্ড + RSI + MACD + রিটার্ন + ভলিউম"
        icon={<ShieldCheck className="h-3.5 w-3.5" />}
        rows={strongRows}
        loading={strongLoading}
        updated={strongUpdated}
        accent="green"
        note="স্কোর আসল (অক্টো–ডিসে) + ওয়ার্ম-আপ ঐতিহাসিক সিরিজ থেকে; লাইভ মোডে আজি দর/চেঞ্জ আসল। কয়েক দিনের গতি এখানে বেশি গুরুত্ব পায়।"
        onSelect={onSelect}
      />
    </div>
  );
}

function RankTable({
  title,
  subtitle,
  icon,
  rows,
  loading,
  updated,
  accent,
  note,
  onSelect,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  rows: ScreenerRow[];
  loading: boolean;
  updated: number;
  accent: 'orange' | 'green';
  note: string;
  onSelect: (symbol: string) => void;
}) {
  const rankColor = accent === 'orange' ? 'text-orange-400' : 'text-up';
  const Icon = accent === 'orange' ? Zap : ListOrdered;

  return (
    <Panel title={title} subtitle={subtitle} icon={icon} action={<span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${accent === 'orange' ? 'bg-orange-500/10 text-orange-400' : 'bg-up/10 text-up'}`}>TOP 20</span>}>
      {loading ? (
        <div className="px-3 py-10 text-center text-[11px] text-slate-500">র্যাঙ্ক তৈরি হচ্ছে…</div>
      ) : !rows.length ? (
        <Empty text="কোনো স্টক পাওয়া যায়নি।" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-[10px]">
            <thead className="border-b border-white/5 bg-base-900/60 text-slate-500">
              <tr>
                <th className="px-2 py-2 text-left">#</th>
                <th className="px-2 py-2 text-left">স্টক</th>
                <th className="px-2 py-2 text-right">দর</th>
                <th className="px-2 py-2 text-right">চেঞ্জ%</th>
                <th className="px-2 py-2 text-left">স্কোর</th>
                <th className="px-2 py-2 text-right">RSI</th>
                <th className="px-2 py-2 text-right">স্ট্রিক</th>
                <th className="px-2 py-2 text-left">ট্রেন্ড</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.symbol} className="border-b border-white/[.03] transition hover:bg-white/[.04]">
                  <td className={`px-2 py-1.5 font-mono font-bold ${r.rank <= 3 ? rankColor : 'text-slate-600'}`}>{String(r.rank).padStart(2, '0')}</td>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => onSelect(r.symbol)} className="font-mono font-semibold text-slate-100 hover:text-accent">
                        {r.symbol}
                      </button>
                      {r.streak >= 3 && <Flame className="h-2.5 w-2.5 text-orange-400" />}
                    </div>
                    <div className="max-w-[120px] truncate text-[9px] text-slate-600">{r.name}</div>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-200">৳{num(r.price)}</td>
                  <td className={`px-2 py-1.5 text-right font-mono font-semibold ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                  <td className="px-2 py-1.5"><ScoreBar value={r.score} /></td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-300">{num(r.rsi, 1)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-400">{r.streak}</td>
                  <td className="px-2 py-1.5">
                    <Pill color={r.trend === 'UPTREND' ? 'green' : r.trend === 'DOWNTREND' ? 'red' : 'amber'}>{r.trend.replace('TREND', '')}</Pill>
                  </td>
                  <td className="px-2 py-1.5">
                    <button onClick={() => onSelect(r.symbol)} className="rounded p-1 text-slate-600 hover:bg-accent/10 hover:text-accent" title="চার্টে খুলুন">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="border-t border-white/5 bg-base-900/40 px-3 py-2">
        <p className="text-[10px] leading-relaxed text-slate-500">{note}</p>
        <div className="mt-1 flex items-center gap-1 text-[9px] text-slate-600">
          <Icon className="h-2.5 w-2.5" /> {rows.length} টি স্টক · র‍্যাঙ্ক ১ থেকে {rows.length}
          {updated > 0 && <span className="ml-auto">আপডেট: {timeAgo(updated)}</span>}
        </div>
      </div>
    </Panel>
  );
}
