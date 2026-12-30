import { Database, Info } from 'lucide-react';
import { compact, tk } from '../lib/format';
import { Panel, Pill } from './ui';
import type { AnalysisPayload, CompanyInfo, Quote, SourceInfo } from '../types';

interface Props {
  symbol: string;
  quote?: Quote;
  analysis?: AnalysisPayload | null;
  source?: SourceInfo | null;
  company?: CompanyInfo | null;
}

function fmtTs(ts?: number | null) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', hour12: false });
}

export default function DataQualityPanel({ symbol, quote, analysis, source, company }: Props) {
  const acc = analysis?.accuracy;
  const realBars = acc?.realBars ?? 0;
  const real = acc?.source === 'real';
  const stale = source?.stale;
  const ageMin = source?.quoteAgeMs != null ? Math.round(source.quoteAgeMs / 60000) : null;
  const vol = quote?.volume ?? 0;
  const avgVol = company?.stats.avgVolume ?? 0;
  const volRatio = avgVol > 0 && vol > 0 ? vol / avgVol : null;
  return (
    <Panel
      title="ডাটা কোয়ালিটি ও লিকুইডিটি স্ন্যাপশট"
      subtitle={`${symbol} · real vs modelled স্বচ্ছতা`}
      icon={<Database className="h-3.5 w-3.5" />}
      action={<Pill color={real ? 'green' : 'amber'}>{real ? 'REAL WALK-FORWARD' : 'MODELLED CHECK'}</Pill>}
    >
      <div className="space-y-3 p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">Real daily bars</div><div className="font-mono text-sm font-semibold text-slate-100">{realBars}</div><div className="text-[9px] text-slate-500">{source?.realHistory?.daily?.from ?? '—'} → {source?.realHistory?.daily?.to ?? '—'}</div></div>
          <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">ডাটা সোর্স</div><div className="text-[10px] font-semibold text-slate-100">{source?.priceSource ?? '—'}</div><div className="text-[9px] text-slate-500">{source?.historySource ?? '—'}</div></div>
          <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">Quote আপডেট</div><div className="font-mono text-[10px] font-semibold text-slate-100">{fmtTs(source?.lastQuoteUpdate ?? quote?.updatedAt)}</div><div className={`text-[9px] ${stale ? 'text-amber-400' : 'text-slate-500'}`}>{stale ? `STALE ${ageMin ?? '?'} min` : ageMin != null ? `${ageMin} min আগে` : '—'}</div></div>
          <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">সেশন</div><div className="text-[10px] font-semibold text-slate-100">{source?.session?.phase ?? '—'}</div><div className="text-[9px] text-slate-500">{source?.session?.date ?? '—'}</div></div>
          <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">আজকের ভলিউম / ২০D গড়</div><div className="font-mono text-sm font-semibold text-slate-100">{vol ? compact(vol) : '—'}{avgVol ? <span className="text-slate-500"> / {compact(avgVol)}</span> : null}</div><div className={`text-[9px] ${volRatio != null && volRatio >= 1.5 ? 'text-up' : 'text-slate-500'}`}>{volRatio != null ? `${volRatio.toFixed(2)}× গড়` : 'গড় ভলিউম —'} · LTP {quote ? tk(quote.price) : '—'}</div></div>
          <div className="rounded-md bg-base-900/70 px-2.5 py-2"><div className="text-[9px] text-slate-500">Walk-forward</div><div className="font-mono text-sm font-semibold text-slate-100">{acc?.ready ? `${acc.overall}%` : 'N/A'}</div><div className="text-[9px] text-slate-500">{acc?.samples ?? 0} নমুনা · {acc?.source ?? '—'}</div></div>
        </div>
        <p className="flex items-start gap-1.5 text-[9px] leading-relaxed text-slate-500"><Info className="mt-0.5 h-2.5 w-2.5 shrink-0 text-accent" />Real daily OHLC ২০২৬-১০-০১ থেকে; তার আগের warm-up সিমুলেটেড। সিমুলেটেড/অপর্যাপ্ত ডাটায় হিট-রেট ও সম্ভাবনা আনুমানিক—ট্রেড সিদ্ধান্তের একমাত্র ভিত্তি নয়।</p>
      </div>
    </Panel>
  );
}
