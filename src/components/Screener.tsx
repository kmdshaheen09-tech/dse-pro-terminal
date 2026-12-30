import { ArrowUpRight, Flame, Gauge, ListOrdered, Rocket, Zap } from 'lucide-react';
import { num, pct, tone } from '../lib/format';
import { Empty, Panel, Pill, ScoreBar } from './ui';
import type { ScreenerRow } from '../types';

interface Props {
  rows: ScreenerRow[];
  type: 'fast' | 'strong';
  onTypeChange: (t: 'fast' | 'strong') => void;
  onSelect: (symbol: string) => void;
  loading: boolean;
}

export default function Screener({ rows, type, onTypeChange, onSelect, loading }: Props) {
  return (
    <Panel
      title={type === 'fast' ? 'FAST RUN — দ্রুত গতির স্টক শীট' : 'STRONG UP — ইন্ডিকেটর ভিত্তিক র্যাঙ্ক'}
      subtitle={type === 'fast' ? 'ভলিউম স্পাইক + মোমেন্টাম + স্ট্রিক' : 'ট্রেন্ড + RSI + MACD + রিটার্ন + ভলিউম'}
      icon={type === 'fast' ? <Rocket className="h-3.5 w-3.5" /> : <ListOrdered className="h-3.5 w-3.5" />}
      action={
        <div className="flex rounded-md bg-base-900 p-0.5">
          <button onClick={() => onTypeChange('fast')} className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold ${type === 'fast' ? 'bg-orange-500/20 text-orange-400' : 'text-slate-500'}`}><Zap className="h-3 w-3" /> Fast Run</button>
          <button onClick={() => onTypeChange('strong')} className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold ${type === 'strong' ? 'bg-up/20 text-up' : 'text-slate-500'}`}><Gauge className="h-3 w-3" /> Strong Up</button>
        </div>
      }
    >
      {loading ? (
        <div className="px-3 py-8 text-center text-[11px] text-slate-500">স্ক্রিনার চলছে…</div>
      ) : !rows.length ? (
        <Empty text="কোনো স্টক পাওয়া যায়নি।" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-[10px]">
            <thead className="border-b border-white/5 bg-base-900/60 text-slate-500">
              <tr>
                <th className="px-2 py-2 text-left">#</th>
                <th className="px-2 py-2 text-left">স্টক</th>
                <th className="px-2 py-2 text-left">সেক্টর</th>
                <th className="px-2 py-2 text-right">দর</th>
                <th className="px-2 py-2 text-right">change%</th>
                <th className="px-2 py-2 text-left">স্কোর</th>
                <th className="px-2 py-2 text-right">RSI</th>
                <th className="px-2 py-2 text-right">5d%</th>
                <th className="px-2 py-2 text-right">20d%</th>
                <th className="px-2 py-2 text-right">Vol×</th>
                <th className="px-2 py-2 text-right">স্ট্রিক</th>
                <th className="px-2 py-2 text-left">ট্রেন্ড</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.symbol} className="border-b border-white/[.03] transition hover:bg-white/[.04]">
                  <td className="px-2 py-2">
                    <span className={`font-mono font-bold ${r.rank <= 3 ? 'text-gold' : 'text-slate-600'}`}>{String(r.rank).padStart(2, '0')}</span>
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => onSelect(r.symbol)} className="font-mono font-semibold text-slate-100 hover:text-accent">{r.symbol}</button>
                      {r.streak >= 3 && <Flame className="h-3 w-3 text-orange-400" />}
                    </div>
                    <div className="max-w-[150px] truncate text-[9px] text-slate-600">{r.name}</div>
                  </td>
                  <td className="px-2 py-2 text-slate-500">{r.sector}</td>
                  <td className="px-2 py-2 text-right font-mono text-slate-200">৳{num(r.price)}</td>
                  <td className={`px-2 py-2 text-right font-mono font-semibold ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                  <td className="px-2 py-2"><ScoreBar value={r.score} /></td>
                  <td className="px-2 py-2 text-right font-mono text-slate-300">{num(r.rsi, 1)}</td>
                  <td className={`px-2 py-2 text-right font-mono ${tone(r.ret5)}`}>{pct(r.ret5, 1)}</td>
                  <td className={`px-2 py-2 text-right font-mono ${tone(r.ret20)}`}>{pct(r.ret20, 1)}</td>
                  <td className="px-2 py-2 text-right font-mono text-slate-300">{num(r.volSpike, 2)}×</td>
                  <td className="px-2 py-2 text-right font-mono text-slate-300">{r.streak}</td>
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
      )}
    </Panel>
  );
}
