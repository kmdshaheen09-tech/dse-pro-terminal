import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Area, AreaChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BriefcaseBusiness, Plus, ShieldAlert, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { compact, num, pct, tk, tone } from '../lib/format';
import { Empty, Panel, Pill, StatCard } from './ui';
import type { HoldingDraft, PortfolioPayload, Quote } from '../types';

const COLORS = ['#38bdf8', '#16c784', '#f5b942', '#a78bfa', '#fb7185', '#2dd4bf', '#fb923c', '#94a3b8'];

interface Props {
  portfolio: PortfolioPayload | null;
  quotes: Quote[];
  onAdd: (d: HoldingDraft) => void;
  onDelete: (id: string) => void;
  onSelect: (s: string) => void;
}

export default function Portfolio({ portfolio, quotes, onAdd, onDelete, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [curve, setCurve] = useState<{ date: string; value: number; invested: number }[]>([]);
  const [draft, setDraft] = useState<HoldingDraft>({ symbol: quotes[0]?.symbol ?? 'GP', quantity: 100, avgCost: 0, stopLoss: 0 });

  const holdings = portfolio?.holdings ?? [];
  const holdingsKey = holdings.map((h) => `${h.symbol}:${h.quantity}:${h.avgCost}`).join('|');

  useEffect(() => {
    if (!holdingsKey) {
      setCurve([]);
      return;
    }
    let alive = true;
    const list = holdingsKey.split('|').map((part) => {
      const [symbol, quantity] = part.split(':');
      return { symbol, quantity: Number(quantity) };
    });
    Promise.all(list.map((h) => api.history(h.symbol, '1D').then((p) => p.bars.slice(-60))))
      .then((seriesList) => {
        if (!alive) return;
        const len = Math.min(...seriesList.map((s) => s.length));
        const invested = list.reduce((a, h, i) => a + (holdings[i]?.avgCost ?? 0) * h.quantity, 0);
        const out = [];
        for (let i = 0; i < len; i++) {
          const offset = len - i;
          const value = seriesList.reduce((sum, bars, idx) => sum + bars[bars.length - offset].close * list[idx].quantity, 0);
          out.push({
            date: String(seriesList[0][seriesList[0].length - offset].time).slice(5),
            value: +value.toFixed(0),
            invested: +invested.toFixed(0),
          });
        }
        setCurve(out);
      })
      .catch(() => alive && setCurve([]));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdingsKey]);

  const allocation = useMemo(
    () => holdings.map((h, i) => ({ name: h.symbol, value: h.value ?? 0, fill: COLORS[i % COLORS.length] })),
    [holdings],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.symbol || draft.quantity <= 0 || draft.avgCost <= 0) return;
    onAdd(draft);
    setOpen(false);
  };

  const totals = portfolio?.totals;

  return (
    <Panel
      title="পোর্টফোলিও পারফরম্যান্স অ্যানালিটিক্স"
      subtitle="হোল্ডিংস, P&L, অ্যালোকেশন ও ইকুইটি কার্ভ"
      icon={<BriefcaseBusiness className="h-3.5 w-3.5" />}
      action={<button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1 rounded border border-accent/30 bg-accent/10 px-2 py-1 text-[10px] font-semibold text-accent hover:bg-accent/20"><Plus className="h-3 w-3" /> হোল্ডিং যোগ করো</button>}
    >
      {open && (
        <form onSubmit={submit} className="grid gap-2 border-b border-white/5 bg-base-950/40 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <label><span className="text-[9px] uppercase text-slate-500">স্টক</span>
            <select value={draft.symbol} onChange={(e) => setDraft({ ...draft, symbol: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none">
              {quotes.map((q) => <option key={q.symbol} value={q.symbol}>{q.symbol}</option>)}
            </select>
          </label>
          <label><span className="text-[9px] uppercase text-slate-500">পরিমাণ (শেয়ার)</span>
            <input type="number" min="1" required value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none" />
          </label>
          <label><span className="text-[9px] uppercase text-slate-500">গড় ক্রয়মূল্য (৳)</span>
            <input type="number" step="0.1" min="0.01" required value={draft.avgCost || ''} placeholder="0.00" onChange={(e) => setDraft({ ...draft, avgCost: Number(e.target.value) })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none" />
          </label>
          <label><span className="text-[9px] uppercase text-slate-500">স্টপ লস (৳, ঐচ্ছিক)</span>
            <input type="number" step="0.1" min="0" value={draft.stopLoss || ''} placeholder="0.00" onChange={(e) => setDraft({ ...draft, stopLoss: Number(e.target.value) })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none" />
          </label>
          <div className="flex items-end"><button type="submit" className="w-full rounded bg-accent/20 py-2 text-[11px] font-semibold text-accent ring-1 ring-accent/30 hover:bg-accent/30">যোগ করো</button></div>
        </form>
      )}

      {!!totals?.stopLossHits && (
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-md border border-down/30 bg-down/10 px-3 py-2 text-[11px] text-down">
          <ShieldAlert className="h-4 w-4" /> {totals.stopLossHits} টি হোল্ডিংয়ের স্টপ লস হিট হয়েছে — অবিলম্বে পর্যালোচনা করুন।
        </div>
      )}

      <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="মোট বিনিয়োগ" value={tk(totals?.invested ?? 0)} sub={`${holdings.length} টি হোল্ডিং`} icon={<Wallet className="h-3 w-3" />} />
        <StatCard label="বর্তমান মূল্য" value={tk(totals?.value ?? 0)} sub={`আজ ${totals?.dayPnl && totals.dayPnl >= 0 ? '+' : ''}${tk(totals?.dayPnl ?? 0)}`} icon={<BriefcaseBusiness className="h-3 w-3" />} />
        <StatCard label="মোট P&L" value={tk(totals?.pnl ?? 0)} sub={pct(totals?.pnlPct ?? 0)} icon={totals && totals.pnl >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />} valueClass={tone(totals?.pnl ?? 0)} />
        <StatCard label="স্টপ লস অ্যালার্ট" value={`${totals?.stopLossHits ?? 0}`} sub="সক্রিয় হোল্ডিংয়ের উপর ভিত্তি করে" icon={<ShieldAlert className="h-3 w-3" />} valueClass={(totals?.stopLossHits ?? 0) > 0 ? 'text-down' : 'text-up'} />
      </div>

      <div className="grid gap-3 px-3 pb-3 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">ইকুইটি কার্ভ (বর্তমান হোল্ডিংস, গত ৬০ সেশন — MODELLED)</div>
          <div className="h-[200px] rounded-md border border-white/5 bg-base-950/40 p-2">
            {curve.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={curve} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" stopOpacity={0.45} /><stop offset="100%" stopColor="#38bdf8" stopOpacity={0} /></linearGradient></defs>
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} tickLine={false} axisLine={false} minTickGap={26} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: '#0b1321', border: '1px solid rgba(255,255,255,.1)', fontSize: 10 }} formatter={(v: number) => [`৳${num(v, 0)}`, '']} />
                  <Area type="monotone" dataKey="value" stroke="#38bdf8" strokeWidth={2} fill="url(#eqGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="flex h-full items-center justify-center text-[10px] text-slate-600">হোল্ডিং যোগ করলে ইকুইটি কার্ভ দেখা যাবে</div>}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">অ্যালোকেশন</div>
          <div className="h-[200px] rounded-md border border-white/5 bg-base-950/40 p-2">
            {allocation.length ? (
              <div className="flex h-full items-center">
                <div className="h-full w-1/2"><ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={allocation} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="80%" stroke="none">{allocation.map((a) => <Cell key={a.name} fill={a.fill} />)}</Pie><Tooltip contentStyle={{ background: '#0b1321', border: '1px solid rgba(255,255,255,.1)', fontSize: 10 }} /></PieChart>
                </ResponsiveContainer></div>
                <div className="w-1/2 space-y-1">
                  {allocation.map((a) => (
                    <div key={a.name} className="flex items-center gap-1.5 text-[9px]">
                      <span className="h-2 w-2 rounded-sm" style={{ background: a.fill }} />
                      <span className="font-mono text-slate-300">{a.name}</span>
                      <span className="ml-auto font-mono text-slate-500">{compact(a.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : <div className="flex h-full items-center justify-center text-[10px] text-slate-600">কোনো হোল্ডিং নেই</div>}
          </div>
        </div>
      </div>

      {holdings.length ? (
        <div className="overflow-x-auto px-3 pb-3">
          <table className="w-full min-w-[640px] text-[10px]">
            <thead className="border-y border-white/5 bg-base-900/60 text-slate-500">
              <tr><th className="px-2 py-2 text-left">স্টক</th><th className="px-2 py-2 text-right">শেয়ার</th><th className="px-2 py-2 text-right">গড় দর</th><th className="px-2 py-2 text-right">বর্তমান দর</th><th className="px-2 py-2 text-right">মূল্য</th><th className="px-2 py-2 text-right">P&L</th><th className="px-2 py-2 text-right">SL</th><th className="px-2 py-2" /></tr>
            </thead>
            <tbody>
              {holdings.map((h) => (
                <tr key={h.id} className={`border-b border-white/[.03] ${h.stopLossHit ? 'bg-down/[.06]' : ''}`}>
                  <td className="px-2 py-2"><button onClick={() => onSelect(h.symbol)} className="font-mono font-semibold text-slate-100 hover:text-accent">{h.symbol}</button></td>
                  <td className="px-2 py-2 text-right font-mono text-slate-300">{h.quantity}</td>
                  <td className="px-2 py-2 text-right font-mono text-slate-300">{tk(h.avgCost)}</td>
                  <td className="px-2 py-2 text-right font-mono text-slate-200">{tk(h.price)} <span className={tone(h.changePct ?? 0)}>{pct(h.changePct, 1)}</span></td>
                  <td className="px-2 py-2 text-right font-mono text-slate-200">{tk(h.value)}</td>
                  <td className={`px-2 py-2 text-right font-mono font-semibold ${tone(h.pnl ?? 0)}`}>{tk(h.pnl)} <span className="text-[9px]">({pct(h.pnlPct, 1)})</span></td>
                  <td className="px-2 py-2 text-right font-mono text-down">{h.stopLoss ? tk(h.stopLoss) : '—'}</td>
                  <td className="px-2 py-2"><button onClick={() => onDelete(h.id)} className="rounded p-1 text-slate-600 hover:bg-down/10 hover:text-down"><Trash2 className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty text="এখনো কোনো হোল্ডিং নেই। উপরের বাটন দিয়ে যোগ করুন।" />}

      <div className="flex items-center gap-1.5 border-t border-white/5 px-3 py-2 text-[9px] text-slate-600">
        <Pill color="blue">SSE</Pill> দর প্রতি ২ সেকেন্ডে আপডেট হয় · স্টপ লস হিট হলে স্বয়ংক্রিয় অ্যালার্ট যায়
      </div>
    </Panel>
  );
}
