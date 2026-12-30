import { useMemo } from 'react';
import { AlertTriangle, Check, Info, Target, X } from 'lucide-react';
import type { EngineResult, IndicatorMeta } from '../lib/indicatorEngine';
import { GUIDE_BY_ID } from '../lib/indicatorGuides';
import { buildSummaryStats } from '../lib/summaryStats';
import type { Candle, Quote, SourceInfo } from '../types';
import { Panel } from './ui';

interface Props {
  meta: IndicatorMeta;
  result: EngineResult | null;
  loading: boolean;
  symbol: string;
  tf: string;
  swingMode: boolean;
  htfBias: string;
  source?: SourceInfo | null;
  /** Per-symbol real-data flags from /api/history (override the global flags). */
  realDaily?: boolean;
  realIntraday?: boolean;
  bars: Candle[];
  quote?: Quote | null;
}

const toneClass = { up: 'text-up', down: 'text-down', neutral: 'text-slate-300' } as const;
const toneBox = {
  up: 'border-up/25 bg-up/[.06]',
  down: 'border-down/25 bg-down/[.06]',
  neutral: 'border-white/10 bg-white/[.03]',
} as const;

function fmtTime(t: string | number | null | undefined): string {
  if (t == null) return '—';
  if (typeof t === 'string') return t;
  return new Date(t * 1000).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Level({
  label,
  value,
  pct,
  tone,
}: {
  label: string;
  value: number;
  pct: number;
  tone: 'up' | 'down';
}) {
  return (
    <div className="rounded-md border border-white/5 bg-white/[.02] px-2 py-1.5">
      <div className="text-[9px] text-slate-500">{label}</div>
      <div className="flex items-baseline justify-between gap-2">
        <span className={`font-mono text-[12px] font-semibold ${tone === 'up' ? 'text-up' : 'text-down'}`}>
          {value.toFixed(2)}
        </span>
        <span className="font-mono text-[9px] text-slate-500">{pct >= 0 ? '+' : ''}{pct.toFixed(1)}%</span>
      </div>
    </div>
  );
}

export default function IndicatorSummary({
  meta,
  result,
  loading,
  symbol,
  tf,
  swingMode,
  htfBias,
  source,
  realDaily,
  realIntraday,
  bars,
  quote,
}: Props) {
  const guide = GUIDE_BY_ID[meta.id];
  const checks = result?.checklist ?? [];
  const okCount = checks.filter((c) => c.ok).length;
  const total = checks.length;
  const confidence = total ? Math.round((okCount / total) * 100) : null;
  const confidenceLabel =
    confidence == null ? null : confidence >= 65 ? 'High' : confidence >= 40 ? 'Medium' : 'Low';
  const verdictTone = result?.verdictTone ?? 'neutral';
  const decision = verdictTone === 'up' ? 'BUY' : verdictTone === 'down' ? 'SELL' : 'WAIT';
  const stats = useMemo(() => buildSummaryStats(bars), [bars]);
  const dist = (level: number) =>
    stats && stats.last > 0 ? ((level - stats.last) / stats.last) * 100 : 0;
  const invalidation = !stats
    ? ''
    : verdictTone === 'up'
      ? `ক্লোজ ${stats.immediateSupport.toFixed(2)} (S1)-এর নিচে গেলে বুল সেটআপ বাতিল — SL S1-এর সামান্য নিচে রাখুন।`
      : verdictTone === 'down'
        ? `ক্লোজ ${stats.immediateResistance.toFixed(2)} (R1)-এর উপরে গেলে বিয়ার সেটআপ বাতিল — SL R1-এর সামান্য উপরে রাখুন।`
        : `S1 ${stats.immediateSupport.toFixed(2)} – R1 ${stats.immediateResistance.toFixed(2)} রেঞ্জের বাইরে ক্লোজ হলে দিক পরিষ্কার হবে; রেঞ্জের মাঝখানে এন্ট্রি নয়।`;
  const intradayTf = !['1d', '1w', '2w', '1M'].includes(tf);
  const realRange = intradayTf ? source?.realHistory?.intraday : source?.realHistory?.daily;
  const realHere = intradayTf
    ? (realIntraday ?? Boolean(source?.intradayReal))
    : (realDaily ?? Boolean(source?.dailyReal));
  const modelledHistory = !realHere;
  const action =
    verdictTone === 'up'
      ? 'ঊর্ধ্বমুখী সেটআপ। এন্ট্রির আগে HTF ট্রেন্ড, ভলিউম ও কাছের রেজিস্ট্যান্স মিলিয়ে নিন; SL-এর নিচে রিস্ক সীমিত রাখুন।'
      : verdictTone === 'down'
        ? 'নিম্নমুখী সেটআপ। লং এন্ট্রি এড়িয়ে চলুন বা শর্ট/হেজ বিবেচনা করুন; কনফার্মেশন ছাড়া কাউন্টার-ট্রেন্ড ট্রেড নয়।'
        : 'স্পষ্ট দিক নেই। ব্রেকআউট বা ট্রেন্ড কনফার্মেশন পর্যন্ত অপেক্ষা করুন; রেঞ্জের মাঝখানে এন্ট্রি নেবেন না।';

  return (
    <Panel
      title="Summary — সিগন্যাল বিশ্লেষণ"
      subtitle={`${symbol} · ${tf} · ${meta.short}`}
      icon={<Info className="h-3.5 w-3.5" />}
      action={
        result && (
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${toneClass[result.verdictTone]}`}>
            {result.verdict}
          </span>
        )
      }
    >
      {loading ? (
        <div className="px-3 py-8 text-center text-[11px] text-slate-500">সারসংক্ষেপ তৈরি হচ্ছে…</div>
      ) : !result ? (
        <div className="px-3 py-8 text-center text-[11px] text-slate-500">এই ইনডিকেটরের জন্য ডাটা প্রস্তুত নয়।</div>
      ) : (
        <div className="space-y-3 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-lg font-bold ${toneClass[result.verdictTone]}`}>{result.verdict}</span>
            {result.badge && (
              <span className="rounded bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                স্কোর {result.badge}
              </span>
            )}
            {guide && (
              <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">
                {guide.family}
              </span>
            )}
            {confidence != null && (
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                  confidence >= 60 ? 'bg-up/10 text-up' : confidence >= 40 ? 'bg-amber-400/10 text-amber-300' : 'bg-down/10 text-down'
                }`}
              >
                কনফিডেন্স {confidence}% ({okCount}/{total}){confidenceLabel ? ` · ${confidenceLabel}` : ''}
              </span>
            )}
            <span className="ml-auto text-[9px] text-slate-600">{meta.name} · {meta.source}</span>
          </div>

          {guide && <p className="text-[10px] leading-relaxed text-slate-400">{guide.subject}</p>}

          {realHere ? (
            <div className="flex items-start gap-2 rounded-lg border border-up/25 bg-up/[.06] px-2.5 py-2 text-[10px] leading-relaxed text-emerald-100/90">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-up" />
              <span>
                <span className="font-semibold text-up">
                  আসল {intradayTf ? 'intraday' : 'daily'} ডাটা চালু
                </span>
                {realRange && realRange.bars > 0 && (
                  <span className="text-emerald-200/80">
                    {' '}
                    · {realRange.bars.toLocaleString()} বার · {realRange.symbols} সিম্বল
                    {realRange.from && realRange.to ? ` (${realRange.from} → ${realRange.to})` : ''}
                  </span>
                )}
                <span className="block text-emerald-200/70">
                  {intradayTf
                    ? 'এই টাইমফ্রেম লাইভ DSE snapshot থেকে রেকর্ড করা 5m ক্যান্ডেল থেকে আসছে; রেকর্ড শুরুর আগের বার modelled warm-up।'
                    : 'এই টাইমফ্রেমের বার লাইভ DSE স্ন্যাপশট/আপনার CSV থেকে আসল; ক্যাপচার বা CSV-র বাইরের বার modelled warm-up/gap।'}
                </span>
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[.07] px-2.5 py-2 text-[10px] leading-relaxed text-amber-100/90">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
              <span>
                <span className="font-semibold text-amber-200">Modelled OHLC সতর্কতা: </span>
                {intradayTf && source?.dailyReal
                  ? 'Daily আসল ডাটা আছে, কিন্তু এই intraday টাইমফ্রেমের লাইভ ক্যান্ডেল এখনো রেকর্ড হয়নি (বা খুব কম)। তাই এই MTF সিগন্যাল এখনো modelled—রেকর্ডিং চলতে থাকলে ধীরে ধীরে আসল হবে।'
                  : 'এই ইতিহাস DSE live price-এ anchored, কিন্তু পুরোনো OHLC পাবলিক API-তে নেই — তাই পুরোনো অংশ modelled। লাইভ ক্যাপচার/CSV এলে ওই বারগুলো আসল হবে; ততক্ষণ সিগন্যাল, MTF ও স্কোর আনুমানিক।'}
              </span>
            </div>
          )}

          <div className="rounded-lg border border-accent/20 bg-accent/[.06] px-2.5 py-2 text-[10px]">
            <span className="font-semibold text-accent">HTF (1W):</span>{' '}
            <span className="text-slate-300">{htfBias}</span>
            {swingMode && (
              <span className="ml-2 text-slate-600">1D সিগন্যাল · 1W ট্রেন্ড কনফার্মেশন</span>
            )}
          </div>

          {stats && (
            <div className="rounded-lg border border-white/5 bg-base-900/60 p-2.5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold text-slate-300">কী লেভেল ও রিস্ক</span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${toneBox[verdictTone]} ${toneClass[verdictTone]}`}
                >
                  সিদ্ধান্ত {decision}
                </span>
                {quote && (
                  <span className={`font-mono text-[9px] ${quote.changePct >= 0 ? 'text-up' : 'text-down'}`}>
                    {quote.price.toFixed(2)} ({quote.changePct >= 0 ? '+' : ''}
                    {quote.changePct.toFixed(2)}%)
                  </span>
                )}
                <span className="ml-auto font-mono text-[9px] text-slate-500">
                  শেষ বার {fmtTime(stats.lastTime)} · {stats.bars} বার
                </span>
              </div>

              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
                <Level label="ইমিডিয়েট সাপোর্ট (S1)" value={stats.immediateSupport} pct={dist(stats.immediateSupport)} tone="up" />
                <Level
                  label={stats.supportProjected ? 'স্ট্রং সাপোর্ট (S2·প্রজেক্টেড)' : 'স্ট্রং সাপোর্ট (S2)'}
                  value={stats.strongSupport}
                  pct={dist(stats.strongSupport)}
                  tone="up"
                />
                <Level label="ইমিডিয়েট রেজিস্ট্যান্স (R1)" value={stats.immediateResistance} pct={dist(stats.immediateResistance)} tone="down" />
                <Level
                  label={stats.resistanceProjected ? 'স্ট্রং রেজিস্ট্যান্স (R2·প্রজেক্টেড)' : 'স্ট্রং রেজিস্ট্যান্স (R2)'}
                  value={stats.strongResistance}
                  pct={dist(stats.strongResistance)}
                  tone="down"
                />
              </div>

              {(stats.supportProjected || stats.resistanceProjected) && (
                <p className="mt-1.5 text-[9px] text-slate-500">
                  {stats.resistanceProjected
                    ? 'R2 = R1 + 2×ATR — ইতিহাসে উপরে কোনো স্তর নেই (নতুন সর্বোচ্চ), তাই ATR-ভিত্তিক প্রজেকশন।'
                    : 'S2 = S1 − 2×ATR — ইতিহাসে নিচে কোনো স্তর নেই (নতুন সর্বনিম্ন), তাই ATR-ভিত্তিক প্রজেকশন।'}
                </p>
              )}

              <div className="mt-2 grid gap-x-4 gap-y-1 text-[10px] sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/5 py-0.5">
                  <span className="text-slate-500">HMA(21) slope</span>
                  <span
                    className={`font-mono font-semibold ${
                      stats.hmaSlopePct == null
                        ? 'text-slate-400'
                        : stats.hmaSlopePct > 0
                          ? 'text-up'
                          : stats.hmaSlopePct < 0
                            ? 'text-down'
                            : 'text-slate-300'
                    }`}
                  >
                    {stats.hmaSlopePct == null
                      ? '—'
                      : `${stats.hmaSlopePct > 0 ? '+' : ''}${stats.hmaSlopePct.toFixed(2)}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-white/5 py-0.5">
                  <span className="text-slate-500">ATR(14) / দাম</span>
                  <span className="font-mono font-semibold text-slate-300">
                    {stats.atrPct == null ? '—' : `${stats.atrPct.toFixed(2)}%`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-white/5 py-0.5">
                  <span className="text-slate-500">ভলিউম (২০-বার avg)</span>
                  <span
                    className={`font-mono font-semibold ${
                      stats.volRatio == null
                        ? 'text-slate-400'
                        : stats.volRatio >= 1.5
                          ? 'text-accent'
                          : stats.volRatio < 0.7
                            ? 'text-slate-500'
                            : 'text-slate-300'
                    }`}
                  >
                    {stats.volRatio == null ? '—' : `${stats.volRatio.toFixed(2)}x`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-white/5 py-0.5">
                  <span className="text-slate-500">RSI(14)</span>
                  <span
                    className={`font-mono font-semibold ${
                      stats.rsi == null
                        ? 'text-slate-400'
                        : stats.rsi >= 55
                          ? 'text-up'
                          : stats.rsi <= 45
                            ? 'text-down'
                            : 'text-slate-300'
                    }`}
                  >
                    {stats.rsi == null ? '—' : stats.rsi.toFixed(1)}
                  </span>
                </div>
              </div>

              <p className="mt-2 border-t border-white/5 pt-1.5 text-[9px] leading-relaxed text-slate-500">
                <span className="font-semibold text-slate-400">ইনভ্যালিডেশন:</span> {invalidation}
              </p>
            </div>
          )}

          <div>
            <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">মূল মেট্রিকস</div>
            <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {result.rows.map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-2 border-b border-white/5 py-1 text-[10px]">
                  <span className="text-slate-500">{r.label}</span>
                  <span className={`font-mono font-semibold ${toneClass[r.tone ?? 'neutral']}`}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>

          {checks.length > 0 && (
            <div className="rounded-lg border border-white/5 bg-base-900/60 p-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-slate-300">স্ট্র্যাটেজি / ফ্যাক্টর চেক</span>
                <span className="font-mono text-[9px] text-slate-500">{okCount}/{total} পাস</span>
              </div>
              <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${total ? Math.round((okCount / total) * 100) : 0}%` }}
                />
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {checks.map((c) => (
                  <div key={c.label} className="flex items-center gap-1.5 text-[10px]">
                    {c.ok ? <Check className="h-3 w-3 shrink-0 text-up" /> : <X className="h-3 w-3 shrink-0 text-down" />}
                    <span className={c.ok ? 'text-slate-300' : 'text-slate-500'}>{c.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[10px] leading-relaxed ${toneBox[verdictTone]}`}>
            {verdictTone === 'neutral' ? (
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-300/80" />
            ) : (
              <Target className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
            )}
            <span className="text-slate-300">
              <span className="font-semibold text-slate-200">সিদ্ধান্ত {decision} — কী করবেন: </span>
              {action}
            </span>
          </div>

          <div className="rounded-lg border border-white/5 bg-base-900/40 p-2.5">
            <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-slate-500">ইনডিকেটর নোট</div>
            <p className="text-[9px] leading-relaxed text-slate-500">{result.note}</p>
            <p className="mt-1 border-t border-white/5 pt-1 text-[9px] leading-relaxed text-slate-600">
              লাইভ DSE স্ন্যাপশট থেকে daily ও 5m ডাটা নিজে থেকেই জমা হয়; পুরোনো বা অনুপস্থিত অংশ MODELLED লেবেলযুক্ত।{modelledHistory ? ` (Source: ${source?.historySource})` : ''} বিনিয়োগ পরামর্শ নয় — সিদ্ধান্ত নিজের।
            </p>
          </div>
        </div>
      )}
    </Panel>
  );
}
