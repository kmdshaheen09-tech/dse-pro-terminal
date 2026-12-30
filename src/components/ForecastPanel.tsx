import { ArrowDownRight, ArrowUpRight, BrainCircuit, Clock3, Info, Sparkles, Target } from 'lucide-react';
import { num } from '../lib/format';
import { Empty, Panel, Pill } from './ui';
import type { Forecast } from '../types';

function plainMeaning(forecast: Forecast) {
  const th = forecast.thresholdPct ?? '—';
  const up = forecast.up;
  const down = forecast.down;
  const upHit = up ? Math.max(0, up.samples - (up.misses ?? 0)) : 0;
  const downHit = down ? Math.max(0, down.samples - (down.misses ?? 0)) : 0;
  const relevant = forecast.trend === 'UPTREND'
    ? `এখন ট্রেন্ড UPTREND, তাই ডান পাশের “আপট্রেন্ড → ডাউন” (নামার সতর্কতা) বেশি প্রাসঙ্গিক। বাম পাশের “ডাউনট্রেন্ড → আপ” বিপরীত পরিস্থিতির রেফারেন্স।`
    : forecast.trend === 'DOWNTREND'
      ? `এখন ট্রেন্ড DOWNTREND, তাই বাম পাশের “ডাউনট্রেন্ড → আপ” (রিভার্সাল) বেশি প্রাসঙ্গিক। ডান পাশ বিপরীত পরিস্থিতির রেফারেন্স।`
      : `ট্রেন্ড SIDEWAYS, তাই দুই দিকই সতর্কভাবে দেখুন।`;
  return { th, up, down, upHit, downHit, relevant };
}

export default function ForecastPanel({ forecast, loading }: { forecast: Forecast | null | undefined; loading: boolean }) {
  const ready = forecast?.ready;
  const m = ready && forecast ? plainMeaning(forecast) : null;

  return (
    <Panel
      title="ক্যান্ডেল রিভার্সাল ফোরকাস্ট"
      subtitle="ঐতিহাসিক অ্যানালগ + প্যাটার্ন + সুপারট্রেন্ড ভিত্তিক"
      icon={<BrainCircuit className="h-3.5 w-3.5" />}
      action={ready && <><Pill color={forecast.trend === 'UPTREND' ? 'green' : forecast.trend === 'DOWNTREND' ? 'red' : 'amber'}>{forecast.trend}</Pill><Pill color="slate">{forecast.signalTf ?? '1D'} SIGNALS</Pill><Pill color="amber">আনুমানিক</Pill></>}
    >
      {loading ? (
        <div className="px-3 py-6 text-center text-[11px] text-slate-500">ফোরকাস্ট তৈরি হচ্ছে…</div>
      ) : !ready ? (
        <Empty text={forecast?.note ?? 'ফোরকাস্টের জন্য ডাটা প্রস্তুত নেই।'} />
      ) : (
        <div className="p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-up/20 bg-up/[.04] p-3">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-up">
                <ArrowUpRight className="h-3.5 w-3.5" /> ডাউনট্রেন্ড → আপ
              </div>
              <div className="mt-2 flex items-end gap-2">
                <span className="font-mono text-3xl font-bold leading-none text-up">{forecast.up?.candles ?? '—'}</span>
                <span className="pb-0.5 text-[10px] text-slate-400">ক্যান্ডেল পর</span>
              </div>
              <div className="mt-2.5 space-y-1.5 text-[10px]">
                <div className="flex justify-between"><span className="text-slate-500">সম্ভাবনা</span><span className="font-mono font-semibold text-up">{forecast.up?.probability ?? 0}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-up" style={{ width: `${forecast.up?.probability ?? 0}%` }} /></div>
                <div className="flex justify-between"><span className="text-slate-500">গড় / নমুনা</span><span className="font-mono text-slate-300">{forecast.up?.average ?? '—'} / {forecast.up?.samples ?? 0}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">নির্ধারিত টার্গেট</span><span className="font-mono text-slate-300">+{forecast.thresholdPct ?? '—'}%</span></div>
              </div>
            </div>

            <div className="rounded-lg border border-down/20 bg-down/[.04] p-3">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-down">
                <ArrowDownRight className="h-3.5 w-3.5" /> আপট্রেন্ড → ডাউন
              </div>
              <div className="mt-2 flex items-end gap-2">
                <span className="font-mono text-3xl font-bold leading-none text-down">{forecast.down?.candles ?? '—'}</span>
                <span className="pb-0.5 text-[10px] text-slate-400">ক্যান্ডেল পর</span>
              </div>
              <div className="mt-2.5 space-y-1.5 text-[10px]">
                <div className="flex justify-between"><span className="text-slate-500">সম্ভাবনা</span><span className="font-mono font-semibold text-down">{forecast.down?.probability ?? 0}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-down" style={{ width: `${forecast.down?.probability ?? 0}%` }} /></div>
                <div className="flex justify-between"><span className="text-slate-500">গড় / নমুনা</span><span className="font-mono text-slate-300">{forecast.down?.average ?? '—'} / {forecast.down?.samples ?? 0}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">নির্ধারিত টার্গেট</span><span className="font-mono text-slate-300">−{forecast.thresholdPct ?? '—'}%</span></div>
              </div>
            </div>
          </div>

          {m && (
            <div className="mt-3 rounded-md border border-accent/20 bg-accent/[.05] p-2.5 text-[11px] leading-relaxed text-slate-200">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-accent">সহজ মানে (অটো)</div>
              <p>
                <span className="text-up">আপ-কার্ড:</span> অতীতে একই পরিস্থিতিতে <b>{m.up?.samples ?? 0}</b> বারের মধ্যে <b>{m.upHit}</b> বার ~{m.up?.candles ?? '—'} ক্যান্ডেলের ভেতরে দাম <b>+{m.th}%</b> উঠেছে, <b>{m.up?.misses ?? 0}</b> বার লক্ষ্য পায়নি (সম্ভাবনা {m.up?.probability ?? 0}%)।
                {' '}<span className="text-down">ডাউন-কার্ড:</span> <b>{m.down?.samples ?? 0}</b> বারের মধ্যে <b>{m.downHit}</b> বার ~{m.down?.candles ?? '—'} ক্যান্ডেলে <b>-{m.th}%</b> নেমেছে, <b>{m.down?.misses ?? 0}</b> বার পায়নি ({m.down?.probability ?? 0}%)।
              </p>
              <p className="mt-1 text-slate-300">{m.relevant}</p>
              <p className="mt-1 text-[10px] text-slate-400">এটা লাভের নিশ্চয়তা নয়, ঐতিহাসিক অ্যানালগ (Confidence {forecast.confidence ?? 0}%)। আসল দৈনিক বার সীমিত হলে সেলফ-চেক চালু হয় না।</p>
            </div>
          )}

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-md bg-base-900 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[9px] uppercase text-slate-500"><Clock3 className="h-3 w-3" /> Confidence</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-100">{forecast.confidence}%</div>
            </div>
            <div className="rounded-md bg-base-900 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[9px] uppercase text-slate-500"><Target className="h-3 w-3" /> ATR volatility</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-100">{forecast.atrPct}% <span className="text-[9px] text-slate-500">per bar</span></div>
            </div>
            <div className="rounded-md bg-base-900 px-2.5 py-2">
              <div className="flex items-center gap-1 text-[9px] uppercase text-slate-500"><Sparkles className="h-3 w-3" /> Supertrend</div>
              <div className={`mt-0.5 font-mono text-sm font-semibold ${forecast.supertrend === 'BULLISH' ? 'text-up' : 'text-down'}`}>{forecast.supertrend}</div>
            </div>
          </div>

          {forecast.moveRange && (
            <div className="mt-3 rounded-lg border border-accent/20 bg-accent/[.04] p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">আনুমানিক দাম সীমা (1D ডিফল্ট)</div>
                <Pill color="amber">আনুমানিক</Pill>
                <span className="text-[9px] text-slate-500">ATR ভিত্তিক, গ্যারান্টি নয়</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-md bg-base-900/70 px-2.5 py-2">
                  <div className="text-[9px] uppercase tracking-wide text-slate-500">পরের 1 ক্যান্ডেল (1D)</div>
                  <div className="mt-1 flex items-baseline justify-between gap-2"><span className="font-mono text-sm font-semibold text-up">↑ {num(forecast.moveRange.up1)}</span><span className="text-[10px] text-up">+{num(forecast.moveRange.pct1, 2)}%</span></div>
                  <div className="mt-1 flex items-baseline justify-between gap-2"><span className="font-mono text-sm font-semibold text-down">↓ {num(forecast.moveRange.down1)}</span><span className="text-[10px] text-down">-{num(forecast.moveRange.pct1, 2)}%</span></div>
                </div>
                <div className="rounded-md bg-base-900/70 px-2.5 py-2">
                  <div className="text-[9px] uppercase tracking-wide text-slate-500">পরের ~5 ক্যান্ডেল (আনু.)</div>
                  <div className="mt-1 flex items-baseline justify-between gap-2"><span className="font-mono text-sm font-semibold text-up">↑ {num(forecast.moveRange.up5)}</span><span className="text-[10px] text-up">+{num(forecast.moveRange.pct5, 2)}%</span></div>
                  <div className="mt-1 flex items-baseline justify-between gap-2"><span className="font-mono text-sm font-semibold text-down">↓ {num(forecast.moveRange.down5)}</span><span className="text-[10px] text-down">-{num(forecast.moveRange.pct5, 2)}%</span></div>
                </div>
                <div className="rounded-md bg-base-900/70 px-2.5 py-2">
                  <div className="text-[9px] uppercase tracking-wide text-slate-500">রেফারেন্স লেভেল</div>
                  <div className="mt-1 flex justify-between text-[10px]"><span className="text-slate-500">Resistance</span><span className="font-mono text-slate-200">{num(forecast.resistance)}</span></div>
                  <div className="mt-1 flex justify-between text-[10px]"><span className="text-slate-500">Support</span><span className="font-mono text-slate-200">{num(forecast.support)}</span></div>
                  <div className="mt-1 flex justify-between text-[10px]"><span className="text-slate-500">বর্তমান দাম</span><span className="font-mono text-slate-200">{num(forecast.price)}</span></div>
                </div>
              </div>
            </div>
          )}

          {!!forecast.patterns?.length && (
            <div className="mt-3">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                সাম্প্রতিক ক্যান্ডেল প্যাটার্ন {forecast.patterns[0]?.time ? `· শেষ সম্পন্ন বার ${forecast.patterns[0].time}` : ''}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {forecast.patterns.map((p, i) => (
                  <span
                    key={`${p.name}-${i}`}
                    title={p.hint}
                    className={`rounded border px-2 py-1 text-[10px] ${
                      p.type === 'bullish'
                        ? 'border-up/25 bg-up/5 text-up'
                        : p.type === 'bearish'
                          ? 'border-down/25 bg-down/5 text-down'
                          : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {p.name} <span className="opacity-60">· {p.confidence}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-3 flex gap-2 rounded-md border border-accent/15 bg-accent/[.04] p-2.5 text-[11px] leading-relaxed text-slate-300">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <p>{forecast.note} {forecast.trend === 'DOWNTREND' ? 'বর্তমান প্রসঙ্গে “ডাউন→আপ রিভার্সাল” কার্ড বেশি প্রাসঙ্গিক; “আপ→ডাউন” বিপরীত পরিস্থিতির রেফারেন্স।' : forecast.trend === 'UPTREND' ? 'বর্তমান প্রসঙ্গে “আপ→ডাউন রিভার্সাল” কার্ড বেশি প্রাসঙ্গিক; “ডাউন→আপ” বিপরীত পরিস্থিতির রেফারেন্স।' : 'ট্রেন্ড sideways হওয়ায় দুই দিকই সতর্কভাবে দেখুন।'}</p>
          </div>
          <p className="mt-2 text-[9px] leading-relaxed text-slate-600">
            * গণনা: বর্তমান রেজিম (EMA20/50 + সুপারট্রেন্ড) অনুরূপ ঐতিহাসিক ক্যান্ডেল খুঁজে {num(forecast.thresholdPct, 2)}% নড়াচড়ায় কত ক্যান্ডেল লেগেছে তার মধ্যক মান; প্যাটার্ন ও ট্রেন্ড দ্বারা সম্ভাবনা সংশোধিত। "সম্ভাবনা" হলো অ্যানালগ হিট রেট—লাভের শতাংশ নয়; কার্ডদুটি দুই দিকের রিভার্সাল অনুমান (বর্তমান ট্রেন্ড যেদিকেই থাকুক)। এটি বিনিয়োগ পরামর্শ নয়।
          </p>
        </div>
      )}
    </Panel>
  );
}
