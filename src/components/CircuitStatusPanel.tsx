import { Flame, Info, TrendingUp } from 'lucide-react';
import { num, pct, tk } from '../lib/format';
import { Empty, Panel, Pill, ScoreBar } from './ui';
import type { CircuitRunRow } from '../types';

interface Props {
  symbol: string;
  row?: CircuitRunRow | null;
  loading: boolean;
}

export default function CircuitStatusPanel({ symbol, row, loading }: Props) {
  const active = !!row && ((row.run ?? 0) >= 1 || (row.total ?? 0) >= 1 || row.atLimit);
  const hot = !!row && ((row.run ?? 0) >= 2 || row.atLimit);
  return (
    <Panel
      title="সার্কিট / হল্ট স্ট্যাটাস (নির্বাচিত শেয়ার)"
      subtitle={`${symbol} · real daily bar ভিত্তিক (provisional বাদ) · আনুমানিক, গ্যারান্টি নয়`}
      icon={<Flame className="h-3.5 w-3.5" />}
      action={hot ? <Pill color="green">CIRCUIT ALERT</Pill> : active ? <Pill color="amber">WATCH</Pill> : <Pill color="slate">NO CIRCUIT RUN</Pill>}
    >
      {loading ? (
        <div className="px-3 py-6 text-center text-[11px] text-slate-500">সার্কিট ডাটা লোড হচ্ছে…</div>
      ) : !row ? (
        <div className="p-3">
          <Empty text={`${symbol} এর জন্য নিশ্চিত upper-circuit run পাওয়া যায়নি (real daily বারে)।`} />
          <p className="mt-2 text-[9px] text-slate-500">নোট: শুধু real, non-provisional বার গণনা করা হয়; আজকের লাইভ দাম সার্কিটের কাছে হলেও বন্ধ ক্লোজ নিশ্চিত না হলে run ধরা হয় না।</p>
        </div>
      ) : (
        <div className="space-y-3 p-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">টানা সার্কিট (আসল)</div><div className="font-mono text-lg font-bold text-up">{row.run} দিন</div><div className="text-[9px] text-slate-500">শেষ: {row.lastCircuit ?? '—'}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">মোট / Halt মোট</div><div className="font-mono text-sm font-semibold text-slate-100">{row.total} / {row.haltTotal ?? row.total}</div><div className="text-[9px] text-slate-500">গত হিস্ট্রিতে</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">আজকের অবস্থা</div><div className={`font-mono text-sm font-semibold ${row.atLimit ? 'text-up' : 'text-slate-200'}`}>{row.atLimit ? 'AT/NEAR LIMIT' : `${pct(row.changePct)}`}</div><div className="text-[9px] text-slate-500">LTP {tk(row.price)}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">ভলিউম আচরণ</div><div className={`font-mono text-sm font-semibold ${(row.avgVolRatio ?? 0) >= 1.5 ? 'text-up' : 'text-slate-200'}`}>{row.avgVolRatio != null ? `${row.avgVolRatio}×` : '—'}</div><div className="text-[9px] text-slate-500">সার্কিট দিনে গড় (২০দিন গড়ের তুলনায়)</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">গড় gain / RSI</div><div className="font-mono text-sm font-semibold text-slate-100">+{num(row.avgGainPct, 2)}%</div><div className="text-[9px] text-slate-500">RSI {num(row.rsi, 1)}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">Circuit score</div><ScoreBar value={row.circuitScore} color={row.circuitScore >= 60 ? '#16c784' : '#f59e0b'} /><div className="mt-1 text-[9px] text-slate-500">{row.realBars} real bars</div></div>
          </div>
          <div className={`rounded-md border px-3 py-2 text-[10px] leading-relaxed ${hot ? 'border-up/25 bg-up/[.05] text-slate-200' : 'border-white/10 bg-white/[.02] text-slate-300'}`}>
            <div className="flex items-center gap-1 font-semibold text-slate-100"><TrendingUp className="h-3 w-3 text-up" />ওয়েভ/প্যাটার্ন: <span className="font-normal text-slate-300">{row.pattern || '—'}</span></div>
            <div className="mt-1">
              মূল্যায়ন: {row.run >= 2 && (row.avgVolRatio ?? 0) >= 1.5 ? 'টানা সার্কিট + উচ্চ ভলিউম — মোমেন্টাম শক্তিশালী, কিন্তু পরের দিন gap/fill ও প্রফিট-বুকিং ঝুঁকি বেশি (ঝুঁকিপূর্ণ)।' :
              row.run >= 2 ? 'টানা সার্কিট আছে, তবে ভলিউম সাপোর্ট মাঝারি/স্পষ্ট নয় — টেকসই কিনা পরের সেশনের ক্লোজে নিশ্চিত হবে।' :
              row.atLimit ? 'আজ সার্কিটের কাছে/লিমিটে, কিন্তু টানা নিশ্চিত রান নেই — ভলিউম ও পরের দিনের ক্লোজ দেখুন।' :
              'সাম্প্রতিক সার্কিট ইতিহাস আছে; এখন টানা রান নেই।'}
            </div>
          </div>
          <p className="flex items-start gap-1.5 text-[9px] text-slate-500"><Info className="mt-0.5 h-2.5 w-2.5 shrink-0 text-accent" />শুধু নিশ্চিত upper-circuit close (real, non-provisional) গণনা করা হয়। এটি সতর্কতা/মনিটরিং; “নিশ্চিত কিনতে হবে” এমন সংকেত নয়।</p>
        </div>
      )}
    </Panel>
  );
}
