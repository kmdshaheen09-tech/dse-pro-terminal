import { Building2, CalendarDays, Coins, Newspaper, Table2 } from 'lucide-react';
import { compact, num, sentimentLabel, timeAgo, tk } from '../lib/format';
import { Empty, Panel, Pill } from './ui';
import type { CompanyInfo, NewsItem, Quote } from '../types';

interface Props {
  company?: CompanyInfo | null;
  news: NewsItem[];
  quote?: Quote;
  loading: boolean;
}

export default function SummaryTable({ company, news, quote, loading }: Props) {
  const latestDividend = company?.dividends[0];
  const realBars = company?.stats.realBars ?? 0;
  const extTag = company?.stats.realSource && realBars > 0 ? `আসল ${realBars} দিন` : 'সিমুলেটেড';
  const rows: [string, string][] = company
    ? [
        ['কোম্পানি', company.name],
        ['সেক্টর', company.sector],
        ['বোর্ড / ক্যাটাগরি', quote ? `${quote.board ?? '—'} / ${quote.category ?? '—'}` : '—'],
        [`সর্বোচ্চ (${extTag})`, tk(company.stats.high52)],
        [`সর্বনিম্ন (${extTag})`, tk(company.stats.low52)],
        ['গড় ভলিউম', compact(company.stats.avgVolume)],
        ['সর্বশেষ লভ্যাংশ', latestDividend?.rate != null ? `${latestDividend.rate}%` : latestDividend?.summary ?? '—'],
        ['লভ্যাংশ ইয়েল্ড', company.stats.yieldPct ? `${company.stats.yieldPct}%` : '—'],
        ['লভ্যাংশ ঘোষণা', latestDividend?.date ?? '—'],
        ['বর্তমান দর', quote ? tk(quote.price) : '—'],
        ['আগের ক্লোজ', quote ? tk(quote.prevClose) : '—'],
        ['দৈনিক পরিবর্তন', quote ? `${quote.change >= 0 ? '+' : ''}${tk(quote.change)} (${quote.changePct.toFixed(2)}%)` : '—'],
      ]
    : [];

  return (
    <Panel
      title="সামারি টেবিল — লভ্যাংশ ও খবর"
      subtitle="চার্টের নিচে কোম্পানি ও সাম্প্রতিক আপডেট"
      icon={<Table2 className="h-3.5 w-3.5" />}
    >
      {loading ? (
        <div className="px-3 py-6 text-center text-[11px] text-slate-500">লোড হচ্ছে…</div>
      ) : !company ? (
        <Empty text="কোম্পানির তথ্য পাওয়া যায়নি।" />
      ) : (
        <div className="grid gap-3 p-3 lg:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <Building2 className="h-3 w-3 text-accent" /> কোম্পানি সামারি
            </div>
            <div className="overflow-hidden rounded-md border border-white/5">
              <table className="w-full text-[10px]">
                <tbody>
                  {rows.map(([k, v], i) => (
                    <tr key={k} className={i % 2 === 0 ? 'bg-white/[.02]' : ''}>
                      <td className="w-2/5 px-2.5 py-1.5 text-slate-500">{k}</td>
                      <td className="px-2.5 py-1.5 font-medium text-slate-200">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1.5 text-[9px] leading-snug text-slate-600">
              সর্বোচ্চ/সর্বনিম্ন ও গড় ভলিউম শুধু আসল DSE দৈনিক বার থেকে ({extTag}); পূর্ণ ৫২ সপ্তাহের জন্য পুরনো CSV ইমপোর্ট প্রয়োজন।
            </p>

            <div className="mb-2 mt-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <Coins className="h-3 w-3 text-gold" /> লভ্যাংশ ইতিহাস
            </div>
            <div className="overflow-x-auto rounded-md border border-white/5">
              <table className="w-full text-[10px]">
                <thead className="bg-base-900 text-slate-500">
                  <tr><th className="px-2 py-1.5 text-left">তারিখ</th><th className="px-2 py-1.5 text-left">বিবরণ</th><th className="px-2 py-1.5 text-right">হার</th><th className="px-2 py-1.5 text-left">স্ট্যাটাস</th></tr>
                </thead>
                <tbody>
                  {company.dividends.map((d, i) => (
                    <tr key={`${d.date}-${d.summary ?? i}`} title={d.body} className="border-t border-white/5">
                      <td className="px-2 py-1.5 font-mono text-slate-300">{d.date ?? d.year}</td>
                      <td className="px-2 py-1.5 text-slate-400">{d.summary ?? d.type}</td>
                      <td className="px-2 py-1.5 text-right font-mono font-semibold text-gold">{d.rate != null ? `${d.rate}%` : '—'}</td>
                      <td className="px-2 py-1.5"><Pill color={d.demo ? 'amber' : 'green'}>{d.demo ? 'DEMO' : 'DSE'}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <Newspaper className="h-3 w-3 text-accent" /> সাম্প্রতিক খবর আপডেট
            </div>
            <div className="space-y-1.5">
              {news.slice(0, 7).map((n) => (
                <div key={n.id} className="rounded-md border border-white/5 bg-base-900/60 p-2.5">
                  <div className="flex items-start gap-2">
                    <Pill color={n.sentiment > 0.35 ? 'green' : n.sentiment < -0.35 ? 'red' : 'slate'}>{sentimentLabel(n.sentiment)}</Pill>
                    <p className="flex-1 text-[11px] leading-snug text-slate-200">{n.headline}</p>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 pl-0.5 text-[9px] text-slate-600">
                    <span>{n.source}</span><span>·</span>
                    <span className="font-mono">{n.symbol}</span><span>·</span>
                    <span className="flex items-center gap-1"><CalendarDays className="h-2.5 w-2.5" />{timeAgo(n.publishedAt)}</span>
                    <span className="ml-auto font-mono" style={{ color: n.sentiment >= 0 ? '#16c784' : '#ea3943' }}>{num(n.sentiment, 2)}</span>
                  </div>
                </div>
              ))}
              {!news.length && <Empty text="এই স্টকের জন্য কোনো খবর নেই।" />}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
