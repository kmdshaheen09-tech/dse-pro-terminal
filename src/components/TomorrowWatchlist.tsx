import { CalendarDays, Info, ShieldAlert } from 'lucide-react';
import { num, pct, timeAgo, tk } from '../lib/format';
import type { TomorrowCandidatesPayload } from '../types';
import { Empty, Panel, Pill } from './ui';

interface Props {
  payload: TomorrowCandidatesPayload | null;
  loading: boolean;
  onSelect: (symbol: string) => void;
}

export default function TomorrowWatchlist({ payload, loading, onSelect }: Props) {
  const rows = payload?.rows ?? [];
  const real = payload?.live !== false && !payload?.demo;
  const sessionOpen = !!payload?.session?.isOpen;
  return (
    <Panel
      title={real ? (sessionOpen ? 'TOMORROW WATCHLIST — আজকের ইন্ট্রাডে স্ন্যাপশট' : 'TOMORROW WATCHLIST — শেষ সেশনের আসল ডাটা') : 'TOMORROW WATCHLIST — ডেমো ডাটা'}
      subtitle="শুধু DSE স্ন্যাপশট · কোনো ঐতিহাসিক ক্যান্ডেল বা স্ট্রেন্ড যাচাই নেই"
      icon={<CalendarDays className="h-3.5 w-3.5" />}
      action={<Pill color="amber">NO HISTORICAL CONFIRMATION</Pill>}
    >
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/5 px-3 py-2">
        <Pill color={real && !payload?.stale ? 'green' : 'amber'}>{!real ? 'DEMO DATA — NOT REAL PRICES' : payload?.stale ? 'CACHED SNAPSHOT' : 'REAL SNAPSHOT ONLY'}</Pill>
        <Pill color="amber">{real ? 'MODELLED FIELDS: NONE' : 'ALL FIELDS: DEMO'}</Pill>
        {payload?.generatedAt && <span className="ml-auto font-mono text-[9px] text-slate-600">{timeAgo(payload.generatedAt)}</span>}
      </div>
      {loading ? (
        <div className="px-3 py-10 text-center text-[11px] text-slate-500">স্ন্যাপশট পড়া হচ্ছে…</div>
      ) : !rows.length ? (
        <Empty text="এই স্ক্রিনে কোনো স্টক শর্ত পূরণ করেনি।" />
      ) : (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="sticky top-0 bg-base-900/95 text-[9px] uppercase tracking-wide text-slate-500">
                <th className="px-2 py-1.5">#</th><th className="px-2 py-1.5">স্টক</th><th className="px-2 py-1.5">দর</th>
                <th className="px-2 py-1.5">চেঞ্জ%</th><th className="px-2 py-1.5">গ্যাপ%</th>
                <th className="px-2 py-1.5">ক্লোজ অবস্থান</th><th className="px-2 py-1.5">সার্কিট হেডরুম</th><th className="px-2 py-1.5">ভলিউম</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.symbol} onClick={() => onSelect(r.symbol)} className="cursor-pointer border-t border-white/5 hover:bg-white/[.03]">
                  <td className="px-2 py-1.5 font-mono text-[10px] text-slate-600">{r.rank}</td>
                  <td className="px-2 py-1.5"><span className="font-mono text-[11px] font-semibold text-slate-100">{r.symbol}</span><span className="ml-1 text-[9px] text-slate-600">{r.sector}</span></td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-slate-200">{tk(r.price)}</td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-up">{pct(r.changePct)}</td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-slate-400">{r.gapPct == null ? '—' : pct(r.gapPct)}</td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-slate-400">{num(r.closeLoc, 2)}</td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-amber-300">{num(r.headroomPct, 2)}%</td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-slate-400">{num(r.volume, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="space-y-1 border-t border-white/5 px-3 py-2 text-[9px] leading-snug text-slate-500">
        <div className="flex items-center gap-1 font-semibold text-amber-400"><ShieldAlert className="h-3 w-3" /> সতর্কতা (verbatim)</div>
        {(payload?.caveats ?? []).map((c) => <div key={c}>· {c}</div>)}
        <div className="flex items-center gap-1 pt-1"><Info className="h-3 w-3" /> কেনা-বেচার পরামর্শ নয়; নিজের ঝুঁকি বুঝে সিদ্ধান্ত নিন।</div>
      </div>
    </Panel>
  );
}
