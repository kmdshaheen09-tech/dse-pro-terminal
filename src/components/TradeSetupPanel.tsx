import { useEffect, useMemo, useState } from 'react';
import { BellRing, Calculator, CheckCircle2, Crosshair, Gauge, ShieldAlert, Target, Zap } from 'lucide-react';
import { num, tk } from '../lib/format';
import { Panel, Pill, ScoreBar } from './ui';
import type { Quote, TradeSetup } from '../types';

interface Props {
  symbol: string;
  setup: TradeSetup | null | undefined;
  quote?: Quote;
  onSetStopLoss: (symbol: string, price: number) => void;
}

export default function TradeSetupPanel({ symbol, setup, quote, onSetStopLoss }: Props) {
  const [capital, setCapital] = useState(100000);
  const [riskPct, setRiskPct] = useState(1);
  const [entry, setEntry] = useState(0);
  const [stop, setStop] = useState(0);
  const [target, setTarget] = useState(0);

  useEffect(() => {
    if (!setup) return;
    setEntry(setup.entry);
    setStop(setup.stopLoss);
    setTarget(setup.targets[0]);
  }, [setup, symbol]);

  const calc = useMemo(() => {
    const riskAmount = (capital * riskPct) / 100;
    const perShare = Math.max(0.01, entry - stop);
    const shares = Math.max(0, Math.floor(riskAmount / perShare));
    const positionValue = shares * entry;
    const rewardPerShare = target - entry;
    const totalReward = shares * rewardPerShare;
    const rr = rewardPerShare / perShare;
    const winRate = rr > 0 ? 100 / (1 + rr) : 100;
    return {
      riskAmount,
      perShare,
      shares,
      positionValue,
      totalReward,
      rr,
      winRate,
      maxLoss: shares * perShare,
      exposurePct: capital ? (positionValue / capital) * 100 : 0,
    };
  }, [capital, riskPct, entry, stop, target]);

  const valid = entry > stop && target > entry;

  return (
    <Panel
      title="অটো ট্রেড সেটআপ ও রিস্ক ম্যানেজমেন্ট"
      subtitle="এন্ট্রি, টার্গেট ও পজিশন সাইজ — স্বয়ংক্রিয় সাজেশন"
      icon={<Crosshair className="h-3.5 w-3.5" />}
      action={setup && <><Pill color={setup.score >= 65 ? 'green' : setup.score >= 45 ? 'amber' : 'red'}>SCORE {setup.score}</Pill><Pill color="amber">MODELLED LEVELS</Pill><Pill color="slate">{setup.signalTf ?? '1D'} SIGNALS</Pill></>}
    >
      {!setup ? (
        <div className="px-3 py-8 text-center text-[11px] text-slate-600">ট্রেড সেটআপ তৈরি হচ্ছে…</div>
      ) : (
        <div className="grid gap-3 p-3 lg:grid-cols-2">
          {/* Auto suggestion */}
          <div className="space-y-2.5">
            <div className={`rounded-lg border p-3 ${setup.score >= 65 ? 'border-up/25 bg-up/[.04]' : setup.score >= 45 ? 'border-amber-500/25 bg-amber-500/[.04]' : 'border-down/25 bg-down/[.04]'}`}>
              <div className="flex items-center gap-2">
                <Zap className={`h-4 w-4 ${setup.score >= 65 ? 'text-up' : setup.score >= 45 ? 'text-amber-400' : 'text-down'}`} />
                <span className="text-sm font-bold text-slate-100">{setup.suggestion}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <ScoreBar value={setup.score} />
                <span className="text-[10px] text-slate-500">Setup score (modelled) · নির্ভরযোগ্যতা নয়</span>
              </div>
              <div className="mt-2 rounded border border-down/20 bg-down/[.04] px-2 py-1.5 text-[10px] text-slate-300">
                <span className="font-semibold text-down">Invalidation: </span>
                {setup.suggestion.startsWith('BUY')
                  ? `${tk(setup.stopLoss)} নিচে দৈনিক ক্লোজ হলে Buy সেটআপ বাতিল।`
                  : `${tk(setup.resistance)} ওপরে ভলিউমসহ ক্লোজ ছাড়া Bullish নয়; ${tk(setup.support)} নিচে আরও দুর্বল।`}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-md bg-base-900 p-2.5">
                <div className="text-[9px] uppercase tracking-wide text-slate-500">Suggested entry</div>
                <div className="mt-1 font-mono text-lg font-semibold text-slate-100">{tk(setup.entry)}</div>
                <div className="text-[9px] text-slate-600">Buy zone {tk(setup.buyZone[0])} – {tk(setup.buyZone[1])}</div>
              </div>
              <div className="rounded-md bg-base-900 p-2.5">
                <div className="text-[9px] uppercase tracking-wide text-slate-500">Stop loss</div>
                <div className="mt-1 font-mono text-lg font-semibold text-down">{tk(setup.stopLoss)}</div>
                <div className="text-[9px] text-slate-600">{num(((setup.entry - setup.stopLoss) / setup.entry) * 100, 2)}% below entry</div>
              </div>
            </div>

            <div className="rounded-md border border-white/5 bg-base-900 p-2.5">
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500"><Target className="h-3 w-3" />স্বয়ংক্রিয় টার্গেট (ATR + R:R)</div>
              <div className="grid grid-cols-3 gap-2">
                {setup.targets.map((t, i) => (
                  <div key={i} className="rounded border border-white/5 bg-base-850 px-2 py-1.5 text-center">
                    <div className="text-[9px] text-slate-600">T{i + 1}</div>
                    <div className="font-mono text-xs font-semibold text-up">{tk(t)}</div>
                    <div className="font-mono text-[9px] text-slate-500">+{num(((t / setup.entry - 1) * 100), 1)}%</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded bg-white/[.03] px-2 py-1.5"><span className="text-slate-500">Support </span><span className="font-mono text-slate-200">{tk(setup.support)}</span></div>
              <div className="rounded bg-white/[.03] px-2 py-1.5"><span className="text-slate-500">Resistance </span><span className="font-mono text-slate-200">{tk(setup.resistance)}</span></div>
              <div className="rounded bg-white/[.03] px-2 py-1.5"><span className="text-slate-500">Fib 61.8% </span><span className="font-mono text-slate-200">{tk(setup.fib618)}</span></div>
              <div className="rounded bg-white/[.03] px-2 py-1.5"><span className="text-slate-500">RSI / ATR </span><span className="font-mono text-slate-200">{setup.rsi} / {setup.atr}</span></div>
            </div>

            <div className="flex flex-wrap gap-1">
              {setup.reasons.map((r) => <Pill key={r}>{r}</Pill>)}
            </div>
            {!!setup.warnings?.length && (
              <div className="flex flex-wrap gap-1">
                {setup.warnings.map((w) => <Pill key={w} color="amber">{w}</Pill>)}
              </div>
            )}

            <button
              onClick={() => onSetStopLoss(symbol, setup.stopLoss)}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-down/30 bg-down/10 py-2 text-[11px] font-semibold text-down transition hover:bg-down/20"
            >
              <BellRing className="h-3.5 w-3.5" /> স্টপ লস অ্যালার্ট সেট করো ({tk(setup.stopLoss)})
            </button>
          </div>

          {/* Risk calculator */}
          <div className="rounded-lg border border-white/5 bg-base-950/40 p-3">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300">
              <Calculator className="h-3.5 w-3.5 text-accent" /> রিস্ক ক্যালকুলেটর
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'ক্যাপিটাল (৳)', value: capital, set: setCapital, step: 10000 },
                { label: 'রিস্ক %', value: riskPct, set: setRiskPct, step: 0.25 },
                { label: 'এন্ট্রি দর (৳)', value: entry, set: setEntry, step: 0.5 },
                { label: 'স্টপ লস (৳)', value: stop, set: setStop, step: 0.5 },
                { label: 'টার্গেট (৳)', value: target, set: setTarget, step: 0.5 },
              ].map((f) => (
                <label key={f.label} className={f.label === 'টার্গেট (৳)' ? 'col-span-2' : ''}>
                  <span className="text-[9px] uppercase tracking-wide text-slate-500">{f.label}</span>
                  <input
                    type="number"
                    step={f.step}
                    value={Number(f.value.toFixed(2))}
                    onChange={(e) => f.set(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-accent/50"
                  />
                </label>
              ))}
            </div>

            {!valid && (
              <div className="mt-3 flex items-center gap-1.5 rounded border border-down/30 bg-down/10 p-2 text-[10px] text-down">
                <ShieldAlert className="h-3.5 w-3.5" /> এন্ট্রি স্টপ লসের চেয়ে বেশি এবং টার্গেট এন্ট্রির চেয়ে বেশি হতে হবে।
              </div>
            )}

            <div className="mt-3 space-y-1.5">
              {[
                ['প্রতি শেয়ার ঝুঁকি', tk(calc.perShare)],
                ['মোট ঝুঁকি (Capital × Risk%)', tk(calc.riskAmount)],
                ['কেনার পরিমাণ', `${calc.shares.toLocaleString()} শেয়ার`],
                ['পজিশন ভ্যালু', tk(calc.positionValue)],
                ['সম্ভাব্য লাভ', tk(calc.totalReward)],
                ['সর্বোচ্চ ক্ষতি', tk(calc.maxLoss)],
                ['Exposure', `${num(calc.exposurePct, 1)}%`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-white/5 pb-1 text-[10px] last:border-0">
                  <span className="text-slate-500">{k}</span><span className="font-mono font-semibold text-slate-200">{v}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-md border border-accent/20 bg-accent/5 p-2 text-center">
                <div className="flex items-center justify-center gap-1 text-[9px] uppercase text-slate-500"><Gauge className="h-3 w-3" /> Risk : Reward</div>
                <div className={`mt-0.5 font-mono text-lg font-bold ${calc.rr >= 2 ? 'text-up' : calc.rr >= 1 ? 'text-amber-400' : 'text-down'}`}>1 : {num(calc.rr, 2)}</div>
              </div>
              <div className="rounded-md border border-white/10 bg-white/[.03] p-2 text-center">
                <div className="text-[9px] uppercase text-slate-500">Break-even win rate</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-slate-100">{num(calc.winRate, 1)}%</div>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-600">
              <CheckCircle2 className="h-3 w-3 text-up" /> {calc.rr >= 2 ? 'R:R acceptable (≥ 1:2)' : 'R:R দুর্বল — টার্গেট বাড়ানোর বিবেচনা করুন'}
              {quote && <span className="ml-auto font-mono">LTP {tk(quote.price)}</span>}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
