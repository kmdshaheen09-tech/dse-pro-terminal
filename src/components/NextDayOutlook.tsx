import { ArrowDownRight, ArrowUpRight, CalendarClock, Info, ShieldCheck } from 'lucide-react';
import { num, pct, tk } from '../lib/format';
import type { NextDayOutlook as Outlook } from '../types';
import { Panel, ScoreBar } from './ui';

interface Props {
  outlook: Outlook | null;
  loading: boolean;
  symbol: string;
}

function PriceBox({ label, value, highlight = false }: { label: string; value?: number; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border px-2.5 py-2 ${highlight ? 'border-accent/30 bg-accent/[.07]' : 'border-white/5 bg-base-900/60'}`}>
      <div className="text-[9px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 font-mono text-base font-semibold leading-none ${highlight ? 'text-accent' : 'text-slate-100'}`}>
        {value == null ? '—' : tk(value)}
      </div>
    </div>
  );
}

export default function NextDayOutlook({ outlook, loading, symbol }: Props) {
  const up = outlook?.direction === 'UP';
  const acc = outlook?.accuracy;
  const lift = acc?.ready ? (acc.overall ?? 0) - (acc.baseRate ?? 50) : 0;
  const verifiedSkill = !!acc?.ready && acc.samples >= 20 && (acc.up?.samples ?? 0) >= 5 && (acc.down?.samples ?? 0) >= 5 && lift >= 5;
  const liftText = acc?.ready ? `${lift >= 0 ? '+' : ''}${lift}` : '—';
  const anchorText = outlook?.anchorPrice != null ? tk(outlook.anchorPrice) : '—';
  const realPrevText = outlook?.realPrevClose != null ? ` · আসল আগের ক্লোজ ${tk(outlook.realPrevClose)}` : '';
  const accReal = acc?.source === 'real';
  const accSourceText = accReal
    ? `আসল DSE দৈনিক OHLC (${acc?.samples ?? 0} নমুনা)`
    : acc?.note ?? 'মডেল করা সিরিজ (আসল নমুনা কম)';

  return (
    <Panel
      title="নেক্সট ডে আউটলুক — দাম কত হতে পারে"
      subtitle={`${symbol} · শেষ দাম (LTP) ${anchorText} ধরে হিসাব${realPrevText}`}
      icon={<CalendarClock className="h-3.5 w-3.5" />}
      action={
        outlook?.ready && (
          <span className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${outlook.reliable ? (up ? 'bg-up/10 text-up' : 'bg-down/10 text-down') : 'bg-amber-500/10 text-amber-400'}`}>
            {outlook.reliable ? (up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />) : <Info className="h-3 w-3" />}
            {outlook.reliable ? `${outlook.directionLabel ?? ''} ${outlook.confidence != null ? `· ${outlook.confidence}%` : ''}` : outlook.conflicted ? 'সংঘাতমূলক সিগন্যাল' : 'যাচাই অপর্যাপ্ত'}
          </span>
        )
      }
    >
      {loading ? (
        <div className="px-3 py-8 text-center text-[11px] text-slate-500">পরবর্তী দিনের অনুমান তৈরি হচ্ছে…</div>
      ) : !outlook?.ready ? (
        <div className="px-3 py-8 text-center text-[11px] text-slate-500">{outlook?.note ?? 'পর্যাপ্ত ডাটা নেই।'}</div>
      ) : (
        <div className="space-y-3 p-3">
          <div className="flex items-center gap-2 text-[9px] text-amber-300/90">
            <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-semibold">আনুমানিক</span>
            <span className="text-slate-500">নিশ্চিত দাম নয় — ATR/ট্রেন্ড ভিত্তিক সম্ভাব্য রেঞ্জ।</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <PriceBox label="Open (আনু.)" value={outlook.open} />
            <PriceBox label="High (আনু.)" value={outlook.high} />
            <PriceBox label="Low (আনু.)" value={outlook.low} />
            <PriceBox label="Close (আনু.)" value={outlook.close} highlight />
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-white/5 bg-base-900/60 px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-wide text-slate-500">{outlook.realPrevClose != null ? 'আসল আগের ক্লোজ থেকে' : 'LTP অ্যাঙ্কার থেকে'}</div>
              <div className={`mt-1 font-mono text-sm font-semibold ${outlook.changePct! >= 0 ? 'text-up' : 'text-down'}`}>
                {outlook.changePct! >= 0 ? '+' : ''}{pct(outlook.changePct)}
              </div>
              <div className="text-[9px] text-slate-600">দিনের রেঞ্জ {pct(outlook.rangePct)}</div>
            </div>
            <div className="rounded-lg border border-white/5 bg-base-900/60 px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-wide text-slate-500">ATR (14) / Bias</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-200">{tk(outlook.atr)}</div>
              <div className="text-[9px] text-slate-600">ATR {pct(outlook.atrPct)} · bias {num(outlook.bias, 2)}</div>
            </div>
            <div className="rounded-lg border border-white/5 bg-base-900/60 px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-wide text-slate-500">অ্যানালগ সম্ভাবনা</div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-200">
                <span className="text-up">U {outlook.upProbability ?? '—'}%</span>
                <span className="mx-1 text-slate-700">/</span>
                <span className="text-down">D {outlook.downProbability ?? '—'}%</span>
              </div>
              <div className="text-[9px] text-slate-600">সিগন্যাল {outlook.reliable ? (accReal ? 'আসল-সেল্ফ-চেক' : 'মডেল-সেল্ফ-চেক') : outlook.conflicted ? 'সংঘাত' : outlook.insufficientClasses ? 'আসল নমুনা কম' : 'দুর্বল—সতর্কতা'}</div>
            </div>
          </div>

          <div className="rounded-lg border border-white/5 bg-base-900/60 px-3 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                মডেল সেল্ফ-চেক — ওয়াক-ফরোয়ার্ড ({accReal ? 'আসল DSE বার' : 'MODELLED'})
              </div>
              {acc?.ready ? (
                <span className={`font-mono text-xs font-bold ${verifiedSkill ? 'text-up' : 'text-amber-400'}`}>
                  {acc.overall}% {verifiedSkill ? 'হিট রেট' : 'বেস রেট'} · lift {liftText}% · {acc.samples} নমুনা · {accReal ? 'REAL' : 'MODELLED'}
                </span>
              ) : (
                <span className="text-[9px] text-slate-600">{acc?.note ?? 'ডাটা কম'}</span>
              )}
            </div>
            {acc?.ready && (
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <div><div className="mb-1 text-[9px] text-slate-500">সামগ্রিক</div><ScoreBar value={acc.overall ?? 0} /></div>
                <div><div className="mb-1 text-[9px] text-slate-500">UP সিগন্যাল ({acc.up?.samples ?? 0})</div>{(acc.up?.samples ?? 0) > 0 ? <ScoreBar value={acc.up?.accuracy ?? 0} color="#16c784" /> : <div className="text-[9px] text-amber-400">নমুনা নেই — বিচারযোগ্য নয়</div>}</div>
                <div><div className="mb-1 text-[9px] text-slate-500">DOWN সিগন্যাল ({acc.down?.samples ?? 0})</div>{(acc.down?.samples ?? 0) > 0 ? <ScoreBar value={acc.down?.accuracy ?? 0} color="#ea3943" /> : <div className="text-[9px] text-amber-400">নমুনা নেই — বিচারযোগ্য নয়</div>}</div>
              </div>
            )}
          </div>

          <p className="flex items-start gap-1.5 text-[9px] leading-relaxed text-slate-500">
            <Info className="mt-0.5 h-2.5 w-2.5 shrink-0 text-accent" />
            <span>
              {outlook.note} দরের সীমা ATR, ট্রেন্ড, Supertrend, MACD ও RSI থেকে বানানো হয়; সেল্ফ-চেকের ভিত্তি: {accSourceText}।
              আসল দৈনিক বার ৮০+ হলে ওয়াক-ফরোয়ার্ড যাচাই আসল DSE দামে চলে; তার কম থাকলে মডেল করা ওয়ার্ম-আপে যাচাই করা হয় না। এটা বিনিয়োগ পরামর্শ নয়।
            </span>
          </p>
        </div>
      )}
    </Panel>
  );
}
