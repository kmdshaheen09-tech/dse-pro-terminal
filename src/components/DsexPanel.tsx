import { useEffect, useState } from 'react';
import { Activity, BarChart3, CalendarClock, LineChart, TrendingDown, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api';
import { compact, num, pct, tone } from '../lib/format';
import type { Breadth, IndexChartPayload, MarketIndex, SourceInfo } from '../types';
import { Panel } from './ui';

const RANGES = ['1D', '1W', '1M', '3M', '1Y'];

interface Props {
  indices: MarketIndex[];
  breadth?: Breadth | null;
  source?: SourceInfo | null;
}

export default function DsexPanel({ indices, breadth, source }: Props) {
  const [range, setRange] = useState('1D');
  const [chart, setChart] = useState<IndexChartPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    api
      .indexChart('DSEX', range)
      .then((d) => alive && setChart(d))
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [range]);

  const dsex = indices.find((i) => i.symbol === 'DSEX');
  const up = (dsex?.changePct ?? 0) >= 0;
  const color = up ? '#16c784' : '#ea3943';
  const points = chart?.points ?? [];
  const lastValue = points.at(-1)?.value ?? dsex?.value ?? 0;

  return (
    <Panel
      title="DSEX — ইনডেক্স ও চার্ট"
      subtitle="বাস্তব দাম · dsebd.org"
      icon={<LineChart className="h-3.5 w-3.5" />}
      action={
        <div className="flex items-center gap-0.5 rounded border border-white/10 bg-base-900 p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded px-1.5 py-0.5 font-mono text-[9px] transition ${range === r ? 'bg-accent/20 text-accent' : 'text-slate-500 hover:text-slate-200'}`}
            >
              {r}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div>
          <div className="mb-2 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold leading-none text-slate-50">{num(lastValue, 2)}</span>
            <span className={`flex items-center gap-1 text-xs font-semibold ${tone(dsex?.changePct ?? 0)}`}>
              {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {dsex ? `${dsex.change >= 0 ? '+' : ''}${num(dsex.change, 2)} (${pct(dsex.changePct)})` : '—'}
            </span>
            <span className="ml-auto text-[9px] text-slate-600">
              {range} · {chart ? 'বাস্তব DSE ডাটা' : loading ? 'লোড হচ্ছে…' : 'ডাটা নেই'}
            </span>
          </div>

          <div className="h-[250px] w-full rounded-md border border-white/5 bg-base-900/60 p-1">
            {loading && !points.length ? (
              <div className="flex h-full items-center justify-center text-[11px] text-slate-500">চার্ট লোড হচ্ছে…</div>
            ) : error || !points.length ? (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-[11px] text-slate-500">
                <span>চার্ট পাওয়া যায়নি</span>
                <span className="text-[9px] text-slate-600">{error || 'আপস্ট্রিম থেকে ডাটা আসেনি'}</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dsexFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,163,184,.08)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={{ stroke: 'rgba(148,163,184,.12)' }}
                    tickLine={false}
                    minTickGap={28}
                  />
                  <YAxis
                    domain={['dataMin - 15', 'dataMax + 15']}
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                    tickFormatter={(v: number) => num(v, 0)}
                  />
                  <Tooltip
                    contentStyle={{ background: '#0b1220', border: '1px solid rgba(255,255,255,.08)', borderRadius: 6, fontSize: 10 }}
                    labelStyle={{ color: '#94a3b8' }}
                    formatter={(v) => [num(Number(v), 2), 'DSEX']}
                  />
                  <Area type="monotone" dataKey="value" stroke={color} strokeWidth={1.6} fill="url(#dsexFill)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="rounded-md border border-white/5 bg-base-900/60 p-2.5">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">আজকের অবস্থা</div>
            <InfoRow label="আগের ক্লোজ" value={dsex ? num(dsex.prevClose, 2) : '—'} />
            <InfoRow label="পরিবর্তন" value={dsex ? `${dsex.change >= 0 ? '+' : ''}${num(dsex.change, 2)}` : '—'} />
            <InfoRow label="চেঞ্জ (%)" value={dsex ? pct(dsex.changePct) : '—'} />
            <InfoRow label="মার্কেট" value={source?.session?.isOpen ? 'খোলা আছে' : 'বন্ধ আছে'} />
            <InfoRow label="ট্রেড সময়" value={source?.session?.tradeTime ?? (source?.session?.date ?? '—')} />
          </div>
          <div className="rounded-md border border-white/5 bg-base-900/60 p-2.5">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">বাজারের গতি</div>
            <InfoRow label="উঠেছে" value={String(breadth?.advancers ?? '—')} />
            <InfoRow label="নেমেছে" value={String(breadth?.decliners ?? '—')} />
            <InfoRow label="অপরিবর্তিত" value={String(breadth?.unchanged ?? '—')} />
            <InfoRow label="মোট ভলিউম" value={compact(breadth?.totalVolume)} />
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 bg-base-900/40 px-3 py-2.5">
        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          <Activity className="h-3 w-3 text-accent" /> চার্ট পড়ার নিয়ম
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          DSEX হলো Dhaka Stock Exchange-এর প্রধান ইনডেক্স—বাজারের সামগ্রিক অবস্থা বোঝার একটি হিসাব। লাইন ওপরের দিকে গেলে বাজার
          বাড়ছে বুঝবেন, নিচের দিকে গেলে কমছে বুঝবেন। উপরের ‘আগের ক্লোজ’ের সাথে বর্তমান দাম তুলনা করে কত শতাংশ বাড়ল বা
          কমলো সেটিও দেখতে পাবেন। ১D চার্টে দিনের ভেতরের দাম, আর ১W/১M/৩M/১Y চার্টে সেই সময়ের দিনের ক্লোজ দেখানো হয়।
          এই চার্টের সব পয়েন্ট সরাসরি DSE থেকে আসে; এটা কেনা-বেচার পরামর্শ নয়।
        </p>
        <div className="mt-1.5 flex items-center gap-1.5 text-[9px] text-slate-600">
          <CalendarClock className="h-2.5 w-2.5" />
          {chart ? `সর্বশেষ আপডেট: ${new Date(chart.updatedAt).toLocaleTimeString('bn-BD')}` : 'আপডেটের অপেক্ষায়'}
          <span className="ml-auto flex items-center gap-1"><BarChart3 className="h-2.5 w-2.5" /> {points.length} টি পয়েন্ট</span>
        </div>
      </div>
    </Panel>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 py-1 text-[10px] last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-mono font-medium text-slate-200">{value}</span>
    </div>
  );
}
