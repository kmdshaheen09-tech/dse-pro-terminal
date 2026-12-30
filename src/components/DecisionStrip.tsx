import { AlertTriangle, CheckCircle2, Target, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { num, pct, tk } from '../lib/format';
import { Pill, Panel } from './ui';
import type { AnalysisPayload, Quote, SourceInfo } from '../types';

interface Props {
  symbol: string;
  quote?: Quote;
  analysis?: AnalysisPayload | null;
  source?: SourceInfo | null;
  loading: boolean;
}

function confidenceFrom(analysis?: AnalysisPayload | null): { label: 'High' | 'Medium' | 'Low'; why: string } {
  const acc = analysis?.accuracy;
  const bars = acc?.realBars ?? 0;
  const samples = acc?.samples ?? 0;
  if (acc?.source === 'real' && acc?.ready && bars >= 80 && samples >= 60) return { label: 'High', why: `আসল ${bars} বার, ${samples} স্যাম্পল` };
  if (bars >= 40 || samples >= 20) return { label: 'Medium', why: `আসল ${bars} বার, ${samples || 0} স্যাম্পল` };
  return { label: 'Low', why: `ডাটা সীমিত (আসল ${bars} বার)` };
}

export default function DecisionStrip({ symbol, quote, analysis, source, loading }: Props) {
  const setup = analysis?.setup;
  const fc = analysis?.forecast;
  const acc = analysis?.accuracy;
  const trend = fc?.trend ?? setup?.trend ?? 'SIDEWAYS';
  const decision = setup?.suggestion?.startsWith('WAIT')
    ? 'Wait'
    : setup?.suggestion?.startsWith('BUY')
      ? 'Buy'
      : 'Hold';
  const conf = confidenceFrom(analysis);
  const Icon = trend === 'UPTREND' ? TrendingUp : trend === 'DOWNTREND' ? TrendingDown : Minus;
  const invalidation = setup
    ? decision === 'Buy'
      ? `${tk(setup.stopLoss)} নিচে দৈনিক ক্লোজ হলে Buy সেটআপ বাতিল।`
      : decision === 'Wait'
        ? `${tk(setup.resistance)} ওপরে ভলিউমসহ ক্লোজ ছাড়া নতুন এন্ট্রি নয়; ${tk(setup.support)} নিচে আরও দুর্বল।`
        : `${tk(setup.support)} নিচে দুর্বল, ${tk(setup.resistance)} ওপরে শক্তি — রেঞ্জ ব্রেকের আগে অপেক্ষা।`
    : 'ডাটা অপর্যাপ্ত।';
  const reason = setup?.reasons?.slice(0, 2).join(' · ') || fc?.note || 'ডাটা লোড হচ্ছে…';

  return (
    <Panel
      title="ডিসিশন স্ট্রিপ — এক নজরে"
      subtitle={`${symbol} · ${quote?.name ?? ''} · ${quote?.sector ?? '—'} ${quote?.cap ? `(${quote.cap})` : ''}`}
      icon={<Target className="h-3.5 w-3.5" />}
      action={<Pill color={acc?.source === 'real' ? 'green' : 'amber'}>{acc?.source === 'real' ? 'REAL DATA' : 'MODELLED CHECK'}</Pill>}
    >
      {loading && !setup ? (
        <div className="px-3 py-6 text-center text-[11px] text-slate-500">বিশ্লেষণ লোড হচ্ছে…</div>
      ) : (
        <div className="space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-md border px-3 py-1.5 text-sm font-bold ${decision === 'Buy' ? 'border-up/30 bg-up/10 text-up' : decision === 'Wait' ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-white/10 bg-white/5 text-slate-200'}`}>
              সিদ্ধান্ত: {decision}
            </span>
            <Pill color={conf.label === 'High' ? 'green' : conf.label === 'Medium' ? 'amber' : 'red'}>Confidence: {conf.label}</Pill>
            <span className="text-[10px] text-slate-500">{conf.why}</span>
            <span className={`ml-auto flex items-center gap-1 text-[11px] font-semibold ${trend === 'UPTREND' ? 'text-up' : trend === 'DOWNTREND' ? 'text-down' : 'text-slate-300'}`}>
              <Icon className="h-3.5 w-3.5" /> {trend} {fc?.trendStrength != null ? `· ${num(fc.trendStrength, 0)}%` : ''}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">LTP</div><div className="font-mono text-sm font-semibold text-slate-100">{quote ? tk(quote.price) : '—'}</div><div className={`font-mono text-[9px] ${quote && quote.changePct >= 0 ? 'text-up' : 'text-down'}`}>{quote ? `${quote.changePct >= 0 ? '+' : ''}${pct(quote.changePct)}` : '—'}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">RSI (14)</div><div className="font-mono text-sm font-semibold text-slate-100">{setup?.rsi ?? '—'}</div><div className="text-[9px] text-slate-500">ATR {setup?.atr ?? '—'}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">Support / SL</div><div className="font-mono text-sm font-semibold text-amber-300">{setup ? tk(setup.support) : '—'}</div><div className="font-mono text-[9px] text-down">SL {setup ? tk(setup.stopLoss) : '—'}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">Resistance</div><div className="font-mono text-sm font-semibold text-sky-300">{setup ? tk(setup.resistance) : '—'}</div><div className="text-[9px] text-slate-500">Buy zone {setup ? `${tk(setup.buyZone[0])}–${tk(setup.buyZone[1])}` : '—'}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">টার্গেট</div><div className="font-mono text-sm font-semibold text-up">{setup?.targets?.[0] ? tk(setup.targets[0]) : '—'}</div><div className="text-[9px] text-slate-500">{setup?.targets?.[1] ? `T2 ${tk(setup.targets[1])}` : ''}</div></div>
            <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">ডাটা ভিত্তি</div><div className="font-mono text-sm font-semibold text-slate-100">{acc?.realBars ?? 0} দিন</div><div className="text-[9px] text-slate-500">{source?.session?.date ?? '—'} · {acc?.source === 'real' ? 'REAL' : 'MODELLED'}</div></div>
          </div>

          <div className="grid gap-2 lg:grid-cols-2">
            <div className="rounded-md border border-white/5 bg-white/[.02] px-3 py-2 text-[10px] leading-relaxed text-slate-300">
              <span className="font-semibold text-slate-200">কারণ: </span>{reason}
            </div>
            <div className="rounded-md border border-down/20 bg-down/[.04] px-3 py-2 text-[10px] leading-relaxed text-slate-300">
              <span className="flex items-center gap-1 font-semibold text-down"><AlertTriangle className="h-3 w-3" /> Invalidation / ঝুঁকি</span>
              <span className="mt-0.5 block">{invalidation} {setup?.warnings?.length ? `সতর্কতা: ${setup.warnings.join('; ')}।` : ''}</span>
            </div>
          </div>
          <p className="flex items-start gap-1.5 text-[9px] text-slate-500"><CheckCircle2 className="mt-0.5 h-2.5 w-2.5 shrink-0 text-accent" />এটি লাইভ DSE ডাটা-ভিত্তিক টেকনিক্যাল পড়া, বিনিয়োগ পরামর্শ নয়; লাভ/দামের গ্যারান্টি নেই। সার্কিট/নিউজ/লিকুইডিটিতে দ্রুত বদলাতে পারে।</p>
        </div>
      )}
    </Panel>
  );
}
