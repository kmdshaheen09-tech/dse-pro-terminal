import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, Layers3, ShieldCheck, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import { num, pct, timeAgo, tone } from '../lib/format';
import type { ScreenerRow, Sector } from '../types';
import { Empty, Panel, Pill, ScoreBar } from './ui';

interface Props {
  sectors: Sector[];
  onSelect: (symbol: string) => void;
}

export default function SectorRanking({ sectors, onSelect }: Props) {
  const [selected, setSelected] = useState('');
  const [rows, setRows] = useState<ScreenerRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState(0);

  const sectorNames = useMemo(() => sectors.map((s) => s.sector).sort((a, b) => a.localeCompare(b)), [sectors]);
  const active = sectors.find((s) => s.sector === selected);

  useEffect(() => {
    if (!selected && sectorNames.length) setSelected(sectorNames[0]);
  }, [sectorNames, selected]);

  useEffect(() => {
    if (!selected) return;
    let alive = true;
    setLoading(true);
    api
      .screener('strong', 60, selected)
      .then((list) => alive && setRows(list))
      .catch(() => alive && setRows([]))
      .finally(() => {
        alive && setLoading(false);
        alive && setUpdated(Date.now());
      });
    return () => {
      alive = false;
    };
  }, [selected]);

  // STRONG (UPTREND + highest strength score)goes to the top.
  const ranked = useMemo(
    () =>
      [...rows]
        .sort((a, b) => {
          const strongA = a.trend === 'UPTREND' ? 1 : 0;
          const strongB = b.trend === 'UPTREND' ? 1 : 0;
          return strongB - strongA || b.strengthScore - a.strengthScore || b.changePct - a.changePct;
        })
        .map((r, i) => ({ ...r, rank: i + 1 })),
    [rows],
  );

  return (
    <Panel
      title="সেক্টর অনুযায়ী স্টক র্যাঙ্ক"
      subtitle="সেক্টর বাছুন → শক্তিশালী (STRONG) স্টক উপরে"
      icon={<Layers3 className="h-3.5 w-3.5" />}
      action={
        <div className="relative">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="appearance-none rounded border border-white/10 bg-base-900 py-1 pl-2 pr-6 text-[10px] text-slate-200 outline-none focus:border-accent/50"
          >
            {sectorNames.length === 0 && <option value="">সেক্টর লোড হচ্ছে…</option>}
            {sectorNames.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
        </div>
      }
    >
      {active && (
        <div className="grid grid-cols-2 gap-2 border-b border-white/5 bg-base-900/40 px-3 py-2 sm:grid-cols-4 xl:grid-cols-5">
          <MiniStat label="সেক্টর চেঞ্জ" value={pct(active.changePct)} valueClass={tone(active.changePct)} />
          <MiniStat label="মোট স্টক" value={String(active.count)} />
          <MiniStat label="উঠেছে" value={String(active.advancers)} valueClass="text-up" />
          <MiniStat label="নেমেছে" value={String(active.decliners)} valueClass="text-down" />
          <MiniStat label="লিডার" value={active.leaders?.slice(0, 2).map((l) => l.symbol).join(', ') || '—'} />
        </div>
      )}

      {loading ? (
        <div className="px-3 py-10 text-center text-[11px] text-slate-500">সেক্টরের স্টক র্যাঙ্ক করা হচ্ছে…</div>
      ) : !ranked.length ? (
        <Empty text="এই সেক্টরে কোনো স্টক পাওয়া যায়নি।" />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[10px]">
              <thead className="border-b border-white/5 bg-base-900/60 text-slate-500">
                <tr>
                  <th className="px-2 py-2 text-left">#</th>
                  <th className="px-2 py-2 text-left">স্টক</th>
                  <th className="px-2 py-2 text-right">দর</th>
                  <th className="px-2 py-2 text-right">চেঞ্জ%</th>
                  <th className="px-2 py-2 text-left">STRONG স্কোর</th>
                  <th className="px-2 py-2 text-right">FAST স্কোর</th>
                  <th className="px-2 py-2 text-right">RSI</th>
                  <th className="px-2 py-2 text-right">৫দিন</th>
                  <th className="px-2 py-2 text-right">২০দিন</th>
                  <th className="px-2 py-2 text-left">ট্রেন্ড</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {ranked.map((r) => (
                  <tr key={r.symbol} className="border-b border-white/[.03] transition hover:bg-white/[.04]">
                    <td className="px-2 py-2 font-mono font-bold text-slate-500">{String(r.rank).padStart(2, '0')}</td>
                    <td className="px-2 py-2">
                      <button onClick={() => onSelect(r.symbol)} className="font-mono font-semibold text-slate-100 hover:text-accent">
                        {r.symbol}
                      </button>
                      <div className="max-w-[150px] truncate text-[9px] text-slate-600">{r.name}</div>
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-slate-200">৳{num(r.price)}</td>
                    <td className={`px-2 py-2 text-right font-mono font-semibold ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-1.5">
                        <ScoreBar value={r.strengthScore} />
                        <span className="w-5 font-mono text-[9px] text-slate-400">{r.strengthScore}</span>
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-slate-400">{r.fastScore}</td>
                    <td className="px-2 py-2 text-right font-mono text-slate-300">{num(r.rsi, 1)}</td>
                    <td className={`px-2 py-2 text-right font-mono ${tone(r.ret5)}`}>{pct(r.ret5, 1)}</td>
                    <td className={`px-2 py-2 text-right font-mono ${tone(r.ret20)}`}>{pct(r.ret20, 1)}</td>
                    <td className="px-2 py-2">
                      <Pill color={r.trend === 'UPTREND' ? 'green' : r.trend === 'DOWNTREND' ? 'red' : 'amber'}>{r.trend.replace('TREND', '')}</Pill>
                    </td>
                    <td className="px-2 py-2">
                      <button onClick={() => onSelect(r.symbol)} className="rounded p-1 text-slate-600 hover:bg-accent/10 hover:text-accent" title="চার্টে খুলুন">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/5 px-3 py-2 text-[9px] text-slate-600">
            <span className="flex items-center gap-1"><ShieldCheck className="h-2.5 w-2.5 text-up" /> UPTREND ও বেশি STRONG স্কোর আগে</span>
            <span className="flex items-center gap-1"><TrendingUp className="h-2.5 w-2.5 text-accent" /> {ranked.length} টি স্টক</span>
            {updated > 0 && <span className="ml-auto">আপডেট: {timeAgo(updated)}</span>}
          </div>
        </>
      )}
    </Panel>
  );
}

function MiniStat({ label, value, sub, valueClass = '' }: { label: string; value: string; sub?: string; valueClass?: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-wide text-slate-600">{label}</div>
      <div className={`mt-0.5 truncate font-mono text-[11px] font-semibold ${valueClass || 'text-slate-200'}`}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-[9px] text-slate-600">{sub}</div>}
    </div>
  );
}
