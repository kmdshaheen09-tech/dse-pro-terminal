import { useEffect, useState, type FormEvent } from 'react';
import { Bell, BellOff, Check, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { clock, num, tk } from '../lib/format';
import { Empty, Panel, Pill } from './ui';
import type { Alert, AlertDraft, Quote } from '../types';

const TYPES: { value: AlertDraft['type']; label: string }[] = [
  { value: 'priceAbove', label: 'দর উপরে গেলে' },
  { value: 'priceBelow', label: 'দর নিচে নামলে' },
  { value: 'stopLoss', label: 'স্টপ লস হিট' },
  { value: 'changeAbove', label: 'change % উপরে' },
  { value: 'changeBelow', label: 'change % নিচে' },
];

interface Props {
  alerts: Alert[];
  quotes: Quote[];
  defaultSymbol: string;
  onAdd: (draft: AlertDraft) => void;
  onToggle: (a: Alert) => void;
  onDelete: (id: string) => void;
  onSelect: (symbol: string) => void;
}

export default function AlertsPanel({ alerts, quotes, defaultSymbol, onAdd, onToggle, onDelete, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<AlertDraft>({
    symbol: defaultSymbol,
    type: 'priceAbove',
    value: 0,
    note: '',
    enabled: true,
  });

  useEffect(() => setDraft((d) => ({ ...d, symbol: defaultSymbol })), [defaultSymbol]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.symbol || !Number.isFinite(draft.value)) return;
    onAdd(draft);
    setDraft((d) => ({ ...d, value: 0, note: '' }));
    setOpen(false);
  };

  const quoteFor = (s: string) => quotes.find((q) => q.symbol === s);

  return (
    <Panel
      title="কাস্টম অ্যালার্ট ও স্টপ লস নোটিফিকেশন"
      subtitle="দর, শতাংশ পরিবর্তন ও স্টপ লস ট্রিগার"
      icon={<Bell className="h-3.5 w-3.5" />}
      action={<button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1 rounded border border-accent/30 bg-accent/10 px-2 py-1 text-[10px] font-semibold text-accent hover:bg-accent/20"><Plus className="h-3 w-3" /> নতুন</button>}
    >
      {open && (
        <form onSubmit={submit} className="grid gap-2 border-b border-white/5 bg-base-950/40 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <label>
            <span className="text-[9px] uppercase text-slate-500">স্টক</span>
            <select value={draft.symbol} onChange={(e) => setDraft({ ...draft, symbol: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none">
              {quotes.map((q) => <option key={q.symbol} value={q.symbol}>{q.symbol} — {q.name}</option>)}
            </select>
          </label>
          <label>
            <span className="text-[9px] uppercase text-slate-500">শর্ত</span>
            <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as AlertDraft['type'] })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 text-xs text-slate-100 outline-none">
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label>
            <span className="text-[9px] uppercase text-slate-500">মান ({draft.type.includes('change') ? '%' : '৳'})</span>
            <input type="number" step="0.1" required value={draft.value || ''} placeholder="0.00" onChange={(e) => setDraft({ ...draft, value: Number(e.target.value) })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none" />
          </label>
          <label>
            <span className="text-[9px] uppercase text-slate-500">নোট (ঐচ্ছিক)</span>
            <input value={draft.note} placeholder="যেমন: ব্রেকআউট" onChange={(e) => setDraft({ ...draft, note: e.target.value })} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 text-xs text-slate-100 outline-none" />
          </label>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded bg-accent/20 py-2 text-[11px] font-semibold text-accent ring-1 ring-accent/30 hover:bg-accent/30">অ্যালার্ট তৈরি করো</button>
          </div>
        </form>
      )}

      {!alerts.length ? (
        <Empty text="কোনো অ্যালার্ট নেই। উপরের '+ নতুন' বাটন দিয়ে যোগ করুন।" />
      ) : (
        <div className="max-h-[300px] divide-y divide-white/5 overflow-y-auto">
          {alerts.map((a) => {
            const q = quoteFor(a.symbol);
            const distance = q && !a.type.includes('change') ? ((a.value / q.price - 1) * 100) : null;
            return (
              <div key={a.id} className={`flex items-center gap-2 px-3 py-2 ${a.triggered ? 'bg-down/[.06]' : ''}`}>
                <button onClick={() => onSelect(a.symbol)} className="w-16 shrink-0 text-left font-mono text-[11px] font-semibold text-slate-200 hover:text-accent">{a.symbol}</button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Pill color={a.type === 'stopLoss' ? 'red' : a.type.includes('Above') ? 'green' : 'blue'}>{a.type.replace('price', '').replace('change', 'chg')}</Pill>
                    <span className="font-mono text-[11px] text-slate-200">{a.type.includes('change') ? `${a.value}%` : tk(a.value)}</span>
                    {distance != null && <span className="font-mono text-[9px] text-slate-600">({num(distance, 1)}% দূরে)</span>}
                    {distance == null && a.type.includes('change') && q?.changePct != null && <span className="font-mono text-[9px] text-slate-600">(এখন {num(q.changePct, 1)}%)</span>}
                  </div>
                  <div className="truncate text-[9px] text-slate-600">
                    {a.note || 'কোনো নোট নেই'} · {a.createdAt ? clock(a.createdAt) : ''}
                    {a.triggered && a.triggeredAt ? ` · TRIGGERED ${clock(a.triggeredAt)}` : ''}
                  </div>
                </div>
                <button onClick={() => onToggle(a)} title={a.enabled ? 'বন্ধ করো' : 'চালু করো'} className={`rounded p-1.5 ${a.enabled ? 'text-up hover:bg-up/10' : 'text-slate-600 hover:bg-white/5'}`}>
                  {a.enabled ? <Check className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => onDelete(a.id)} className="rounded p-1.5 text-slate-600 hover:bg-down/10 hover:text-down"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            );
          })}
        </div>
      )}
      <div className="flex items-center gap-1.5 border-t border-white/5 px-3 py-2 text-[9px] text-slate-600">
        <TriangleAlert className="h-3 w-3 text-gold" /> ট্রিগার হলে ইন-অ্যাপ টোস্ট + ব্রাউজার নোটিফিকেশন যাবে (অনুমতি চাইবে)।
      </div>
    </Panel>
  );
}
