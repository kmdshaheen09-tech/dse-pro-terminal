import { ArrowUpRight, Clock3, Flame, Info, ShieldCheck, Sparkles, TrendingUp, Volume2, Zap } from 'lucide-react';
import { useMemo } from 'react';
import { num, pct, tone } from '../lib/format';
import type { MomentumPayload } from '../types';
import { Empty, Panel, Pill, ScoreBar } from './ui';

const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));

interface Props {
  payload: MomentumPayload | null;
  loading: boolean;
  window: number;
  onWindow: (w: number) => void;
  onSelect: (symbol: string) => void;
  live?: boolean;
}

const th = 'sticky top-0 bg-base-900/95 px-2 py-1.5 text-left text-[9px] font-semibold uppercase tracking-wide text-slate-500';
const td = 'px-2 py-1.5 font-mono text-[10px] text-slate-300';

type SpecialPick = {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  score: number;
  confidence: 'High' | 'Medium' | 'Low';
  decision: 'Buy-candidate (aggressive)' | 'Watch' | 'Wait';
  tags: string[];
  why: string;
  invalidation: string;
  caution: string;
};

function decisionTone(d: SpecialPick['decision']) {
  return d.startsWith('Buy') ? 'green' as const : d === 'Watch' ? 'amber' as const : 'slate' as const;
}

export default function MomentumScreeners({ payload, loading, window, onWindow, onSelect }: Props) {
  const move = payload?.move ?? [];
  const spikes = payload?.volumeSpike ?? [];
  const rising = payload?.rising ?? [];
  const circuits = payload?.upperCircuit ?? [];
  const halt = payload?.halt ?? [];
  const upRank = payload?.upRank ?? [];
  const stats = payload?.stats;

  const fastRun = [...spikes]
    .sort((a, b) => (b.volRatio - a.volRatio) || (b.changePct - a.changePct))
    .slice(0, 15)
    .map((r, i) => ({ ...r, rank: i + 1 }));
  const bigMove = [...move]
    .sort((a, b) => (b.moveScore - a.moveScore) || (Math.abs(b.returnPct) - Math.abs(a.returnPct)))
    .slice(0, 15)
    .map((r, i) => ({ ...r, rank: i + 1 }));
  const strongMove = [...rising]
    .filter((r) => r.streak >= 2 || r.ret5 >= 5 || r.volRatio >= 1.2)
    .sort((a, b) => (b.riseScore - a.riseScore) || (b.ret5 - a.ret5))
    .slice(0, 15)
    .map((r, i) => ({ ...r, rank: i + 1 }));
  const haltRisk = (() => {
    const seen = new Set<string>();
    const out: Array<{ symbol: string; name: string; price: number; changePct: number; run: number; total: number; atLimit: boolean; volRatio: number; rsi: number; pattern: string; score: number; source: string }> = [];
    for (const r of circuits) {
      if (r.run < 1 || seen.has(r.symbol)) continue;
      seen.add(r.symbol);
      out.push({ symbol: r.symbol, name: r.name, price: r.price, changePct: r.changePct, run: r.run, total: r.total, atLimit: r.atLimit, volRatio: r.avgVolRatio ?? 0, rsi: r.rsi, pattern: r.pattern, score: r.circuitScore, source: 'Upper Circuit' });
    }
    for (const r of halt) {
      if (seen.has(r.symbol)) continue;
      seen.add(r.symbol);
      out.push({ symbol: r.symbol, name: r.name, price: r.price, changePct: r.changePct, run: r.streak, total: r.streak, atLimit: r.remainingPct <= 0.2, volRatio: r.volumeRatio, rsi: 0, pattern: r.remainingPct <= 0.2 ? 'হাই/সার্কিট লেভেলের কাছে' : 'দ্রুত মুভমেন্ট', score: r.haltScore, source: 'Halt Watch' });
    }
    return out.sort((a, b) => (b.score - a.score) || (b.changePct - a.changePct)).slice(0, 15).map((r, i) => ({ ...r, rank: i + 1 }));
  })();

  const profitLoss = [...upRank].slice(0, 15).map((r, i) => ({ ...r, rank: i + 1 }));
  const realNote = `REAL হিস্ট্রি: ${stats?.symbols ?? 0} স্টক · ${stats?.realDays ?? 0} দিন`;
  const hitLabel = (s?: { hit3Pct: number | null }) => s?.hit3Pct == null ? 'HIT n/a' : `HIT 3D ${s.hit3Pct}%`;
  const hitColor = (s?: { hit3Pct: number | null }) => s?.hit3Pct == null ? 'slate' as const : s.hit3Pct >= 55 ? 'green' as const : s.hit3Pct >= 45 ? 'amber' as const : 'red' as const;

  const special = useMemo<SpecialPick[]>(() => {
    type Acc = {
      symbol: string; name: string; sector: string; price: number; changePct: number;
      score: number; tags: Set<string>; why: string[]; risks: string[]; confidence: 'High' | 'Medium' | 'Low';
      rsi: number; volRatio: number; turnover: number; streak: number; run: number; atLimit: boolean;
      remainingPct: number; daysToHalt: number; continuationPct: number; breakout: boolean; trend: string;
      support: number; invalidation: string; illiquid: boolean; extended: boolean; circuitLocked: boolean;
    };
    const map = new Map<string, Acc>();
    const get = (seed: { symbol: string; name: string; sector?: string; price: number; changePct: number }) => {
      let a = map.get(seed.symbol);
      if (!a) {
        a = { symbol: seed.symbol, name: seed.name, sector: seed.sector || '—', price: seed.price, changePct: seed.changePct, score: 0, tags: new Set(), why: [], risks: [], confidence: 'Medium', rsi: 0, volRatio: 0, turnover: 0, streak: 0, run: 0, atLimit: false, remainingPct: 100, daysToHalt: 99, continuationPct: 50, breakout: false, trend: '', support: 0, invalidation: '', illiquid: false, extended: false, circuitLocked: false };
        map.set(seed.symbol, a);
      }
      return a;
    };

    for (const r of halt) {
      const a = get(r);
      const atLimit = r.remainingPct <= 0.2;
      a.score += r.haltScore * 0.45 + Math.max(0, 12 - r.remainingPct * 2) + (r.streak >= 2 ? 10 : 4) + Math.min(10, r.volumeRatio * 3);
      a.tags.add('HALT-RUN');
      a.volRatio = Math.max(a.volRatio, r.volumeRatio);
      a.turnover = Math.max(a.turnover, r.price * r.volume);
      a.streak = Math.max(a.streak, r.streak);
      a.run = Math.max(a.run, r.streak);
      a.atLimit = a.atLimit || atLimit;
      a.remainingPct = Math.min(a.remainingPct, r.remainingPct);
      a.daysToHalt = Math.min(a.daysToHalt, r.daysToHalt);
      a.continuationPct = Math.min(a.continuationPct, r.continuationPct);
      a.trend = a.trend || r.trend || '';
      a.why.push(`Halt-watch: ${r.streak} দিন, UC বাকি ${num(r.remainingPct, 1)}% (${r.daysToHalt} দিন)`);
      if (r.continuationPct <= 15) a.risks.push(`continuation ${r.continuationPct}% (থামার ঝুঁকি)`);
      if (atLimit) { a.risks.push('সার্কিট-লক/কেনা কঠিন'); a.circuitLocked = true; }
    }
    for (const r of circuits) {
      const a = get(r);
      a.score += r.circuitScore * 0.5 + (r.run >= 2 ? 16 : 8) + (r.atLimit ? 6 : 0) + Math.min(10, (r.avgVolRatio ?? 0) * 2.5);
      a.tags.add('CIRCUIT');
      a.rsi = Math.max(a.rsi, r.rsi);
      a.volRatio = Math.max(a.volRatio, r.avgVolRatio ?? 0);
      a.run = Math.max(a.run, r.run);
      a.streak = Math.max(a.streak, r.streak);
      a.atLimit = a.atLimit || r.atLimit;
      a.trend = a.trend || r.trend;
      a.why.push(`Upper circuit run ${r.run} দিন (মোট ${r.total}), vol ${r.avgVolRatio == null ? '—' : num(r.avgVolRatio, 1) + 'x'}`);
      if (r.atLimit) { a.risks.push('আজ সার্কিটে/কাছে—চেজ রিস্ক'); a.circuitLocked = true; }
      if (r.run >= 2 && (r.avgVolRatio ?? 0) < 1) a.risks.push('ভলিউম দুর্বল');
      if (r.rsi > 85) { a.risks.push(`RSI ${num(r.rsi, 0)} ওভারবট`); a.extended = true; }
    }
    for (const r of spikes) {
      const a = get(r);
      a.score += r.spikeScore * 0.35 + Math.min(12, r.volRatio * 2.5) + (r.changePct > 0 ? 5 : 0);
      a.tags.add('VOL-SPIKE');
      a.rsi = Math.max(a.rsi, r.rsi);
      a.volRatio = Math.max(a.volRatio, r.volRatio);
      a.turnover = Math.max(a.turnover, r.turnover);
      a.trend = a.trend || r.trend;
      a.why.push(`ভলিউম স্পাইক ${num(r.volRatio, 1)}x, টার্নওভার ${num(r.turnover / 10000000, 2)}cr`);
      if (r.volRatio >= 2 && r.changePct < 0) a.risks.push('স্পাইক কিন্তু দাম নামছে');
    }
    for (const r of rising) {
      const a = get(r);
      a.score += r.riseScore * 0.4 + (r.breakout ? 12 : 0) + Math.min(8, r.streak * 1.5);
      a.tags.add(r.breakout ? 'BREAKOUT' : 'RISING');
      a.rsi = Math.max(a.rsi, r.rsi);
      a.volRatio = Math.max(a.volRatio, r.volRatio);
      a.streak = Math.max(a.streak, r.streak);
      a.breakout = a.breakout || r.breakout;
      a.trend = a.trend || r.trend;
      a.support = Math.max(a.support, r.price * (1 - (r.atrPct || 3) / 100 * 1.5));
      a.why.push(`${r.streak} দিন উঠছে${r.breakout ? ', ব্রেকআউট' : ''}, ret5 ${pct(r.ret5)}`);
      if (r.rsi > 85) { a.risks.push(`RSI ${num(r.rsi, 0)} ওভারবট`); a.extended = true; }
      if (r.volRatio < 0.8) a.risks.push('ভলিউম সাপোর্ট দুর্বল');
    }
    for (const r of move) {
      const a = get(r);
      a.score += r.moveScore * 0.2 + (r.breakout ? 8 : 0) + (r.timeDays <= 3 ? 8 : r.timeDays <= 5 ? 4 : 0);
      a.tags.add('FAST-MOVE');
      a.volRatio = Math.max(a.volRatio, r.volumeRatio);
      a.breakout = a.breakout || r.breakout;
      a.support = Math.max(a.support, r.stop);
      a.why.push(`Move score ${r.moveScore}, ~${r.timeDays} দিনে টার্গেট সম্ভাবনা`);
    }
    for (const r of upRank) {
      const a = get(r);
      a.score += r.score * 0.25;
      a.tags.add('UPRANK');
      a.rsi = Math.max(a.rsi, r.rsi);
      a.volRatio = Math.max(a.volRatio, r.volRatio);
      a.turnover = Math.max(a.turnover, r.price * r.volume);
      a.trend = a.trend || r.trend;
      a.why.push(`UpRank ${r.score} (${r.confidence}, n=${r.samples})`);
      if (r.confidence === 'Low') a.risks.push('UpRank confidence Low');
    }

    const out: SpecialPick[] = [];
    for (const a of map.values()) {
      const turnoverCr = a.turnover / 10000000;
      a.illiquid = turnoverCr > 0 && turnoverCr < 0.5;
      if (a.illiquid) { a.score -= 12; a.risks.push(`টার্নওভার কম (${num(turnoverCr, 2)}cr)`); }
      if (a.extended) a.score -= 8;
      if (a.trend === 'DOWNTREND') { a.score -= 18; a.risks.push('ডাউনট্রেন্ড'); }
      if (a.rsi > 90) { a.score -= 8; a.extended = true; }
      const hasMomentum = a.tags.has('CIRCUIT') || a.tags.has('HALT-RUN') || a.tags.has('BREAKOUT') || a.tags.has('VOL-SPIKE') || a.tags.has('FAST-MOVE');
      const upRankOnly = a.tags.has('UPRANK') && a.tags.size === 1;
      if (upRankOnly && a.score < 45) continue;
      if (!hasMomentum && !a.tags.has('UPRANK')) continue;

      const confScore = (a.tags.size >= 3 ? 2 : a.tags.size >= 2 ? 1 : 0) + (turnoverCr >= 2 ? 1 : 0) + (!a.extended ? 1 : 0) + (a.trend !== 'DOWNTREND' ? 1 : 0);
      const confidence: SpecialPick['confidence'] = confScore >= 4 ? 'High' : confScore >= 2 ? 'Medium' : 'Low';
      const risky = a.circuitLocked || a.extended || a.illiquid || a.trend === 'DOWNTREND' || a.continuationPct <= 10;
      let decision: SpecialPick['decision'] = 'Watch';
      if (a.circuitLocked) decision = 'Wait';
      else if (risky && a.score < 85) decision = 'Wait';
      else if (a.score >= 70 && !risky) decision = 'Buy-candidate (aggressive)';
      else if (a.score >= 55) decision = 'Watch';

      const tagList = [...a.tags].slice(0, 4);
      const why = a.why.slice(0, 2).join(' · ');
      const invalidation = a.support > 0
        ? `${num(a.support, 1)} নিচে দৈনিক ক্লোজ / ভলিউম শুকালে বাতিল`
        : 'আগের 2–3 দিনের লো বা ব্রেকআউট লেভেল নিচে ক্লোজ হলে বাতিল';
      const caution = a.risks.length ? a.risks.slice(0, 2).join(' · ') : 'নিউজ/গ্যাপ ঝুঁকি আছে; স্টপ ছাড়া নয়';
      out.push({ symbol: a.symbol, name: a.name, sector: a.sector, price: a.price, changePct: a.changePct, score: clamp(Math.round(a.score)), confidence, decision, tags: tagList, why, invalidation, caution });
    }
    return out.sort((x, y) => y.score - x.score || y.changePct - x.changePct).slice(0, 12);
  }, [halt, circuits, spikes, rising, move, upRank]);

  return (
    <div className="space-y-3">
      <Panel
        title="বিশেষ স্টক — দ্রুত মোমেন্টাম / হাই-প্রফিট সম্ভাবনা"
        subtitle="সার্কিট-রান + ভলিউম স্পাইক + ব্রেকআউট/রাইজিং + UpRank মিলিয়ে (ডাটা-ভিত্তিক, গ্যারান্টি নয়)"
        icon={<Sparkles className="h-3.5 w-3.5" />}
        action={<Pill color={special.some((r) => r.decision.startsWith('Buy')) ? 'green' : 'amber'}>{special.length} টি</Pill>}
      >
        <div className="border-b border-white/5 px-3 py-2 text-[10px] leading-relaxed text-slate-400">
          <span className="font-semibold text-accent">সহজ মানে:</span> <span className="text-slate-300">HALT-RUN</span>=টানা সার্কিট/হাল্টের দৌড়, <span className="text-slate-300">CIRCUIT</span>=আজ/সাম্প্রতিক সার্কিট, <span className="text-slate-300">VOL-SPIKE</span>=হঠাৎ ভলিউম বেশি, <span className="text-slate-300">BREAKOUT</span>=রেজিস্ট্যান্স/চূড়া ভাঙা, <span className="text-slate-300">RISING</span>=টানা দাম বাড়ছে, <span className="text-slate-300">FAST-MOVE</span>=দ্রুত বড় মুভ সম্ভাবনা, <span className="text-slate-300">UPRANK</span>=আগের ডাটায় কমার সম্ভাবনা কম। <span className="text-amber-300">Wait</span>=এখন কেনা নয়/সার্কিট-লক-ওভারবট।
        </div>
        {loading ? <Loading /> : !special.length ? <Empty text="এখন শক্ত বিশেষ-ক্যান্ডিডেট নেই (ডাটা/সিগন্যাল কম)।" /> : (
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[1220px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>আজ %</th><th className={th}>স্কোর</th><th className={th}>ট্যাগ</th><th className={th}>কেন স্পেশাল</th><th className={th}>সিদ্ধান্ত</th><th className={th}>Confidence</th><th className={th}>ঝুঁকি / Invalidation</th>
              </tr></thead>
              <tbody>
                {special.map((r, i) => (
                  <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                    <td className={`${td} text-slate-500`}>{i + 1}</td>
                    <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[170px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                    <td className={td}>{num(r.price)}</td>
                    <td className={`${td} ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                    <td className="px-2 py-1.5"><ScoreBar value={r.score} /></td>
                    <td className="px-2 py-1.5"><div className="flex flex-wrap gap-1">{r.tags.map((t) => <Pill key={t} color={t.includes('CIRCUIT') || t.includes('HALT') ? 'red' : t.includes('VOL') || t.includes('BREAK') ? 'green' : 'slate'}>{t}</Pill>)}</div></td>
                    <td className="px-2 py-1.5 text-[10px] leading-snug text-slate-300"><div className="min-w-[260px] max-w-[360px] whitespace-normal break-words">{r.why}</div></td>
                    <td className={td}><Pill color={decisionTone(r.decision)}>{r.decision}</Pill></td>
                    <td className={`${td} ${r.confidence === 'High' ? 'text-up' : r.confidence === 'Medium' ? 'text-amber-400' : 'text-slate-500'}`}>{r.confidence}</td>
                    <td className="px-2 py-1.5 text-[10px] leading-snug text-slate-400"><div className="min-w-[260px] max-w-[360px] whitespace-normal break-words">{r.caution} · <span className="text-slate-500">Invalidation: {r.invalidation}</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Foot note="দ্রুত লাভ/হাল্ট সম্ভাবনা = উচ্চ ঝুঁকি। সার্কিট-লক হলে কেনা যায় না; overbought/কম লিকুইডিটি/নিউজে উল্টোও হতে পারে। নিশ্চিত লাভের গ্যারান্টি নেই।" icon={<ShieldCheck className="h-3 w-3 text-amber-400" />} />
      </Panel>

      <Panel
        title="UPPER CIRCUIT — ধারাবাহিক সার্কিট / হ্যাল্ট (উপরে)"
        subtitle="আসল দৈনিক ক্লোজ ≥+৯.৪% ও দিনের সর্বোচ্চে ক্লোজ · প্রভিশনাল বার বাদ · ওয়েভ/প্যাটার্নসহ"
        icon={<Flame className="h-3.5 w-3.5" />}
        action={<Pill color={circuits.filter((r) => r.run >= 1).length ? 'green' : 'slate'}>{circuits.filter((r) => r.run >= 1).length} টি চলতি রান</Pill>}
      >
        {loading ? <Loading /> : !circuits.length ? <Empty text="এখন কোনো Upper Circuit রান পাওয়া যায়নি।" /> : (
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[1240px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>আজ %</th>
                <th className={th}>টানা সার্কিট</th><th className={th}>মোট (নিশ্চিত)</th><th className={th}>ভলিউম×</th>
                <th className={th}>গড় লাভ%</th><th className={th}>RSI</th><th className={th}>ওয়েভ / প্যাটার্ন (তারিখ → দিক → দিন)</th>
                <th className={th}>অবস্থা</th><th className={th}>স্কোর</th>
              </tr></thead>
              <tbody>
                {circuits.map((r) => {
                  const st = circuitState(r);
                  return (
                    <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                      <td className={`${td} text-slate-500`}>{r.rank}</td>
                      <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[170px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                      <td className={td}>{num(r.price)}</td>
                      <td className={`${td} ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                      <td className={`${td} font-semibold ${r.run >= 2 ? 'text-up' : 'text-amber-400'}`}>{r.run} দিন{r.atLimit ? ' · এখন' : ''}</td>
                      <td className={td}>{r.total} <span className="text-slate-600">({r.haltTotal ?? r.total})</span></td>
                      <td className={td}>{r.avgVolRatio == null ? '—' : `${num(r.avgVolRatio, 1)}×`}</td>
                      <td className={td}>{num(r.avgGainPct, 1)}%</td>
                      <td className={`${td} ${r.rsi > 80 ? 'text-warn' : ''}`}>{num(r.rsi, 1)}</td>
                      <td className="px-2 py-1.5 text-[10px] leading-snug text-slate-300"><div className="min-w-[330px] max-w-[430px] whitespace-normal break-words">{r.pattern || '—'}</div></td>
                      <td className={td}><Pill color={st.tone}>{st.label}</Pill></td>
                      <td className="px-2 py-1.5"><ScoreBar value={r.circuitScore} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Foot note={`${realNote} · টানা ২+ দিন সার্কিট + ভলিউম ≥১.২× হলে মোমেন্টাম থাকতে পারে; RSI >৮০ বা ভলিউম কম হলে খোলার পর প্রফিট-বুকিং/সার্কিট-ব্রেক ঝুঁকি বেশি। ওয়েভ/প্যাটার্ন = শুরু তারিখ থেকে উঠা/নামা ও দিন সংখ্যা। কোনো গ্যারান্টি নেই।`} icon={<Info className="h-3 w-3 text-amber-400" />} />
      </Panel>

      <Panel
        title="FAST RUN — ভলিউম স্পাইক (Volume Spike)"
        subtitle="আজকের ভলিউম ≥২× ২০-দিনের গড় + দাম বাড়া · দাম-রাইজিং তালিকা থেকে আলাদা (REAL volume/price history)"
        icon={<Volume2 className="h-3.5 w-3.5" />}
        action={<Pill color={hitColor(stats?.volumeSpike)}>{hitLabel(stats?.volumeSpike)}</Pill>}
      >
        {loading ? <Loading /> : !fastRun.length ? <Empty text="এখন FAST RUN ক্যান্ডিডেট নেই।" /> : (
          <div className="max-h-[320px] overflow-auto">
            <table className="w-full min-w-[980px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>আজ %</th><th className={th}>5D %</th><th className={th}>ভলিউম×</th><th className={th}>টার্নওভার</th><th className={th}>RSI</th><th className={th}>স্কোর</th>
              </tr></thead>
              <tbody>
                {fastRun.map((r) => (
                  <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                    <td className={`${td} text-slate-500`}>{r.rank}</td>
                    <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[170px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                    <td className={td}>{num(r.price)}</td>
                    <td className={`${td} ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                    <td className={`${td} ${tone(r.ret5)}`}>{pct(r.ret5)}</td>
                    <td className={`${td} font-semibold ${r.volRatio >= 2 ? 'text-up' : 'text-slate-200'}`}>{num(r.volRatio, 1)}×</td>
                    <td className={td}>{num(r.turnover / 1000000, 2)}M</td>
                    <td className={td}>{num(r.rsi, 1)}</td>
                    <td className="px-2 py-1.5"><ScoreBar value={r.spikeScore} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Foot note={`${realNote} · FAST RUN মানে দ্রুত গতি/ভলিউম, নিশ্চিত লাভ নয়। Z/illiquid শেয়ারে ঝুঁকি বেশি।`} />
      </Panel>

      <Panel
        title="BIG MOVE Detector"
        subtitle={'বড় মুভমেন্ট সম্ভাবনা · ATR/ব্রেকআউট/ভলিউম · উইন্ডো ' + window + ' দিন (MODELLED target/time)'}
        icon={<Zap className="h-3.5 w-3.5" />}
        action={
          <label className="flex items-center gap-1 rounded border border-white/10 bg-base-900 px-1.5 py-0.5 text-[9px] text-slate-500">
            <Clock3 className="h-3 w-3" />
            <select value={window} onChange={(e) => onWindow(Number(e.target.value))} className="bg-transparent py-0.5 text-slate-200 outline-none">
              {[1, 3, 5, 10].map((w) => <option key={w} value={w} className="bg-base-900">{w} দিন</option>)}
            </select>
          </label>
        }
      >
        <div className="border-b border-white/5 px-3 py-2 text-[10px] leading-relaxed text-slate-400">
          <span className="font-semibold text-accent">সহজ মানে:</span> <span className="text-slate-200">{window}D %</span> = গত {window} দিনে দাম কত % বেড়েছে/কমেছে (অতীত রিটার্ন, ভবিষ্যৎ নয়)। <span className="text-slate-200">টার্গেট/সময়</span> = ATR থেকে হিসাব করা আনুমানিক লক্ষ্য (MODELLED, নিশ্চিত নয়)। <span className="text-slate-200">স্টপ</span> = ভুল হলে বের হওয়ার দাম।
        </div>
        {loading ? <Loading /> : !bigMove.length ? <Empty text="এই উইন্ডোতে BIG MOVE ক্যান্ডিডেট নেই।" /> : (
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[1380px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>আজ %</th><th className={th}>গত {window} দিনে (অতীত)</th><th className={th}>ATR %</th><th className={th}>ভলিউম×</th><th className={th}>ব্রেকআউট</th><th className={th}>স্কোর</th><th className={th}>টার্গেট ১/২</th><th className={th}>স্টপ</th><th className={th}>সময়</th><th className={th}>সহজ মানে</th>
              </tr></thead>
              <tbody>
                {bigMove.map((r) => {
                  const prev = r.returnPct === -100 ? 0 : r.price / (1 + r.returnPct / 100);
                  const moved = r.returnPct > 0 ? 'বেড়েছে' : r.returnPct < 0 ? 'কমেছে' : 'একই আছে';
                  return (
                  <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                    <td className={`${td} text-slate-500`}>{r.rank}</td>
                    <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[170px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                    <td className={td}>{num(r.price)}</td>
                    <td className={`${td} ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                    <td className={`${td} ${tone(r.returnPct)}`}>{pct(r.returnPct)}</td>
                    <td className={td}>{num(r.atrPct)}%</td>
                    <td className={td}>{num(r.volumeRatio, 1)}×</td>
                    <td className={td}>{r.breakout ? <span className="text-up">হ্যাঁ</span> : <span className="text-slate-600">না</span>}</td>
                    <td className="px-2 py-1.5"><ScoreBar value={r.moveScore} /></td>
                    <td className={td}><span className="text-up">{num(r.target1)}</span><span className="mx-1 text-slate-600">/</span><span className="text-up">{num(r.target2)}</span></td>
                    <td className={`${td} text-down`}>{num(r.stop)}</td>
                    <td className={td}>~{r.timeDays} দিন</td>
                    <td className="px-2 py-1.5 text-[10px] leading-snug text-slate-300">
                      <div className="min-w-[320px] max-w-[460px] whitespace-normal break-words">
                        গত {window} দিনে {num(prev)} → {num(r.price)} (<span className={r.returnPct >= 0 ? 'text-up' : 'text-down'}>{pct(r.returnPct)}</span>) {moved} — এটা অতীত তথ্য। ব্রেকআউট: {r.breakout ? 'হ্যাঁ' : 'না'}, ভলিউম {num(r.volumeRatio, 1)}×। মডেলড লক্ষ্য {num(r.target1)}/{num(r.target2)}, স্টপ <span className="text-down">{num(r.stop)}</span> (~{r.timeDays} দিন, নিশ্চিত নয়)। <span className="text-slate-500">স্টপের নিচে দৈনিক ক্লোজ হলে বাতিল।</span>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Foot note={`"${window}D %" মানে গত ${window} দিনের আসল রিটার্ন (অতীত)। টার্গেট/সময় MODELLED (ATR-ভিত্তিক), লাভ নিশ্চিত নয়। ব্রেকআউট ব্যর্থ হলে স্টপ মানুন।`} icon={<ArrowUpRight className="h-3 w-3 text-accent" />} />
      </Panel>

      <Panel
        title="STRONG MOVE — দাম ক্রমাগত বাড়া (Price Rising)"
        subtitle="টানা ক্লোজ বাড়া + SMA21 উপরে · ভলিউম স্পাইক তালিকা থেকে আলাদা (REAL close history)"
        icon={<TrendingUp className="h-3.5 w-3.5" />}
        action={<Pill color={hitColor(stats?.rising)}>{hitLabel(stats?.rising)}</Pill>}
      >
        {loading ? <Loading /> : !strongMove.length ? <Empty text="STRONG MOVE ক্যান্ডিডেট নেই।" /> : (
          <div className="max-h-[320px] overflow-auto">
            <table className="w-full min-w-[1020px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>আজ %</th><th className={th}>টানা দিন</th><th className={th}>3D %</th><th className={th}>5D %</th><th className={th}>RSI</th><th className={th}>ভলিউম×</th><th className={th}>ব্রেকআউট</th><th className={th}>স্কোর</th>
              </tr></thead>
              <tbody>
                {strongMove.map((r) => (
                  <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                    <td className={`${td} text-slate-500`}>{r.rank}</td>
                    <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[170px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                    <td className={td}>{num(r.price)}</td>
                    <td className={`${td} ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                    <td className={`${td} text-up`}>{r.streak} দিন</td>
                    <td className={`${td} ${tone(r.ret3)}`}>{pct(r.ret3)}</td>
                    <td className={`${td} ${tone(r.ret5)}`}>{pct(r.ret5)}</td>
                    <td className={td}>{num(r.rsi, 1)}</td>
                    <td className={td}>{num(r.volRatio, 1)}×</td>
                    <td className={td}>{r.breakout ? <span className="text-up">হ্যাঁ</span> : <span className="text-slate-600">না</span>}</td>
                    <td className="px-2 py-1.5"><ScoreBar value={r.riseScore} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Foot note={`পরের সেশনে দাম বাড়ে ${stats?.rising.hitPct ?? '—'}% (n=${stats?.rising.samples ?? 0}), ৩ সেশনে ${stats?.rising.hit3Pct ?? '—'}% (n=${stats?.rising.samples3 ?? 0})। RSI বেশি + ভলিউম× কম হলে দুর্বল কনফার্মেশন।`} icon={<ShieldCheck className="h-3 w-3 text-up" />} />
      </Panel>

      <Panel
        title="HALT Risk Early Warning"
        subtitle="Upper circuit/হ্যাল্ট-ঝুঁকি (REAL daily close, ≥9.4% gain; provisional বাদ) — DSE অফিসিয়াল notice নয়"
        icon={<Flame className="h-3.5 w-3.5" />}
        action={<Pill color={hitColor(stats?.upperCircuit)}>{hitLabel(stats?.upperCircuit)}</Pill>}
      >
        {loading ? <Loading /> : !haltRisk.length ? <Empty text="HALT Risk Early Warning: এখন কোনো ক্যান্ডিডেট নেই।" /> : (
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[1180px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>আজ %</th><th className={th}>স্ট্রিক</th><th className={th}>মোট</th><th className={th}>ভলিউম×</th><th className={th}>RSI</th><th className={th}>প্যাটার্ন</th><th className={th}>সোর্স</th><th className={th}>স্কোর</th>
              </tr></thead>
              <tbody>
                {haltRisk.map((r) => (
                  <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                    <td className={`${td} text-slate-500`}>{r.rank}</td>
                    <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[170px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                    <td className={td}>{num(r.price)}</td>
                    <td className={`${td} ${tone(r.changePct)}`}>{pct(r.changePct)}</td>
                    <td className={`${td} font-semibold ${r.run >= 2 ? 'text-up' : 'text-amber-400'}`}>{r.run} দিন{r.atLimit ? ' · এখন' : ''}</td>
                    <td className={td}>{r.total} দিন</td>
                    <td className={td}>{num(r.volRatio, 1)}×</td>
                    <td className={`${td} ${r.rsi > 80 ? 'text-warn' : ''}`}>{r.rsi ? num(r.rsi, 1) : '—'}</td>
                    <td className="px-2 py-1.5 text-[10px] leading-snug text-slate-300"><div className="min-w-[280px] max-w-[340px] whitespace-normal break-words">{r.pattern}</div></td>
                    <td className={`${td} text-slate-500`}>{r.source}</td>
                    <td className="px-2 py-1.5"><ScoreBar value={r.score} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Foot note="হ্যাল্ট/circuit ঝুঁকি মানে সম্ভাবনা; আগের দিনের ট্রেন্ড পরদিনও চলবে না-ও পারে। নবাগত/চরম overheat স্টকে ঝুঁকি বেশি।" icon={<Info className="h-3 w-3 text-amber-400" />} />
      </Panel>

      <Panel
        title="3D / 5D / 8D / 10D Up-Rank — কমার সম্ভাবনা কম"
        subtitle="পরের 3/5/8/10 দিনে দাম কমার সম্ভাবনা কম, Up হতে পারে (আসল দৈনিক ক্লোজের ঐতিহাসিক হার · গ্যারান্টি নয়)"
        icon={<ShieldCheck className="h-3.5 w-3.5" />}
        action={<Pill color={profitLoss.length ? 'amber' : 'slate'}>{profitLoss.length ? `${profitLoss.length} টি` : 'ডাটা কম'}</Pill>}
      >
        {loading ? <Loading /> : !profitLoss.length ? <Empty text="পর্যাপ্ত REAL হিস্ট্রি নেই, তাই 3D/5D/8D/10D Up-Rank দেখানো যাচ্ছে না।" /> : (
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[1220px] border-collapse">
              <thead><tr>
                <th className={th}>#</th><th className={th}>স্টক</th><th className={th}>দাম</th><th className={th}>3D Up/Down</th><th className={th}>5D Up/Down</th><th className={th}>8D Up/Down</th><th className={th}>10D Up/Down</th><th className={th}>গড় Up</th><th className={th}>গড় Down</th><th className={th}>নমুনা</th><th className={th}>Confidence</th>
              </tr></thead>
              <tbody>
                {profitLoss.map((r) => (
                  <tr key={r.symbol} className="border-t border-white/5 hover:bg-white/[.02]">
                    <td className={`${td} text-slate-500`}>{r.rank}</td>
                    <td className="px-2 py-1.5"><button onClick={() => onSelect(r.symbol)} className="font-mono text-[11px] font-semibold text-accent hover:underline">{r.symbol}</button><div className="max-w-[160px] truncate text-[9px] text-slate-600" title={r.name}>{r.name}</div></td>
                    <td className={td}>{num(r.price)}</td>
                    <td className={td}><PL up={r.h3.upPct} down={r.h3.downPct} /></td>
                    <td className={td}><PL up={r.h5.upPct} down={r.h5.downPct} /></td>
                    <td className={td}><PL up={r.h8.upPct} down={r.h8.downPct} /></td>
                    <td className={td}><PL up={r.h10.upPct} down={r.h10.downPct} /></td>
                    <td className={`${td} text-up`}>{num(r.avgUpPct)}%</td>
                    <td className={`${td} text-down`}>-{num(r.avgDownPct)}%</td>
                    <td className={td}>{r.samples}</td>
                    <td className={`${td} ${r.confidence === 'High' ? 'text-up' : r.confidence === 'Medium' ? 'text-amber-400' : 'text-slate-500'}`}>{r.confidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Foot note="Up% / Down% = h দিন পরের ক্লোজ এন্ট্রির ওপরে/নিচে থাকার ঐতিহাসিক হার (দুইয়ের ভিত্তি একই, তাই সরাসরি তুলনা করা যায়)। এটা কমার সম্ভাবনা কম/Up হওয়ার র‍্যাঙ্ক—নিশ্চিত লাভ নয়; নিউজ, গ্যাপ, সার্কিট, লিকুইডিটি ফল বদলাতে পারে।" icon={<Info className="h-3 w-3 text-accent" />} />
      </Panel>
    </div>
  );
}

function circuitState(r: { run: number; avgVolRatio: number | null; rsi: number; atLimit: boolean }) {
  const vr = r.avgVolRatio ?? 0;
  if (r.run >= 3 && vr >= 1.2 && r.rsi <= 80) return { label: 'শক্তিশালী রান · সতর্ক', tone: 'green' as const };
  if (r.run >= 2) return { label: 'ধারাবাহিক · পুলব্যাক ঝুঁকি', tone: 'amber' as const };
  if (r.run === 1) return { label: '১ দিন · ভলিউম যাচাই', tone: 'amber' as const };
  return { label: 'ঐতিহাসিক (চলতি রান নেই)', tone: 'slate' as const };
}

function Loading() {
  return <div className="px-3 py-8 text-center text-[11px] text-slate-500">স্ক্যান করা হচ্ছে…</div>;
}

function Foot({ note, icon }: { note: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-white/5 px-3 py-2 text-[9px] text-slate-600">
      {icon ?? <Info className="h-3 w-3 text-slate-500" />}
      <span>{note}</span>
    </div>
  );
}

function PL({ up, down }: { up: number | null; down: number | null }) {
  return (
    <span>
      <span className="text-up">{up == null ? '—' : `${up}%`}↑</span>
      <span className="mx-1 text-slate-600">/</span>
      <span className="text-down">{down == null ? '—' : `${down}%`}↓</span>
    </span>
  );
}
