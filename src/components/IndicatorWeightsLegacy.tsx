import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BellPlus,
  Bookmark,
  Download,
  ExternalLink,
  Layers3,
  RefreshCw,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import { api } from '../lib/api';
import { compact, num, pct, timeAgo, tk, tone } from '../lib/format';
import { INDICATORS, computeIndicator, type EngineResult, type IndicatorId } from '../lib/indicatorEngine';
import { GROUP_BY_ID, GROUP_INFO, GROUP_ORDER } from '../lib/indicatorGuides';
import { SCRIPT_DOCS, scriptUrl } from '../lib/indicatorDocs';
import type { Candle, Quote, RankBatchPayload, SourceInfo } from '../types';
import { Panel, Pill } from './ui';

const TIMEFRAMES = [
  { label: '5m', api: '5m' },
  { label: '15m', api: '15m' },
  { label: '30m', api: '30m' },
  { label: '1h', api: '1h' },
  { label: '2h', api: '2h' },
  { label: '3h', api: '3h' },
  { label: '4h', api: '4h' },
  { label: '1d', api: '1D' },
  { label: '1w', api: '1W' },
  { label: '2w', api: '2w' },
  { label: '1M', api: '1M' },
  { label: '1m', api: '1m' },
] as const;

type WeightMode = 'rank' | 'score' | 'equal' | 'risk';

interface Row {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePct: number;
  volume: number;
  score: number;
  buy: boolean;
  verdict: string;
  breakdown: string;
  htfTrend: string;
  htfStrength: number;
  confirmed: boolean;
  buyPrice: number;
  buyZone: [number, number] | null;
  sl: number | null;
  t1: number | null;
  t2: number | null;
  rr: number | null;
  candles: number | null;
  upRange: [number, number] | null;
  probability: number;
  thresholdPct: number | null;
  samples: number;
  fast: number;
  fastPct: number;
  fastMove: boolean;
  misses: number;
  lookahead: number;
  atr: number | null;
  accuracy: number | null;
  reasons: string[];
  weight: number;
  cumulative: number;
  lots: number;
  quantity: number;
  cost: number;
}

interface Props {
  quotes: Quote[];
  symbol: string;
  source?: SourceInfo | null;
  onOpenIndicator: (symbol: string, indicator: IndicatorId) => void;
}

const clamp = (v: number, max = 100) => Math.max(0, Math.min(max, v));

/** Normalize the very different indicator outputs into one 0–100 buy score. */
function scoreResult(r: EngineResult) {
  const verdict = (r.verdict ?? '').toUpperCase();
  const buy = r.verdictTone === 'up' || /BUY|BULLISH|LONG|BUY ZONE/.test(verdict);
  const verdictScore = /STRONG BUY|STRONG BULL/.test(verdict)
    ? 92
    : /BUY|BULLISH|LONG/.test(verdict)
      ? 78
      : /CAUTION|WEAK/.test(verdict)
        ? 62
        : /WATCH|NEUTRAL|SIDEWAYS/.test(verdict)
          ? 50
          : /AVOID|SELL|BEARISH|SHORT/.test(verdict)
            ? 20
            : 50;

  // Badges use several scales (x/100, x/5, x/10, x%, "Q n", "n swings").
  // Normalize only the numeric ones we can trust; ignore ambiguous ones.
  let badge: number | null = null;
  const raw = r.badge ?? '';
  let m: RegExpMatchArray | null;
  if ((m = raw.match(/^(\d+(?:\.\d+)?)\s*\/\s*100$/))) badge = +m[1];
  else if ((m = raw.match(/^(\d+(?:\.\d+)?)\s*\/\s*5$/))) badge = +m[1] * 20;
  else if ((m = raw.match(/^(\d+(?:\.\d+)?)\s*\/\s*10$/))) badge = +m[1] * 10;
  else if ((m = raw.match(/^(\d+(?:\.\d+)?)\s*%$/))) badge = +m[1];
  else if ((m = raw.match(/^Q\s*(\d+(?:\.\d+)?)$/i))) badge = +m[1];
  if (badge != null && !Number.isFinite(badge)) badge = null;

  const checks = r.checklist?.length
    ? (r.checklist.filter((c) => c.ok).length / r.checklist.length) * 100
    : null;
  let score =
    badge != null
      ? badge * 0.55 + (checks ?? verdictScore) * 0.3 + verdictScore * 0.15
      : verdictScore * 0.7 + (checks ?? verdictScore) * 0.3;
  score += r.verdictTone === 'up' ? 6 : r.verdictTone === 'down' ? -10 : 0;
  return { score: Math.round(clamp(score)), buy, verdict: r.verdict };
}

/** Allocate 100% across the ranked stocks, with a 10% per-stock cap. */
function withWeights(rows: Row[], mode: WeightMode, capital: number): Row[] {
  const n = rows.length;
  if (!n) return rows;
  const raw = rows.map((r, i) => {
    if (mode === 'equal') return 1;
    if (mode === 'score') return Math.pow(Math.max(1, r.score), 2);
    if (mode === 'risk') return 1 / Math.max(0.5, r.atr ?? 1);
    return Math.pow(n - i, 1.2);
  });
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  let weights = raw.map((v) => (v / sum) * 100);
  const cap = 10;
  for (let pass = 0; pass < 8; pass += 1) {
    const excess = weights.reduce((a, w) => a + Math.max(0, w - cap), 0);
    if (excess <= 0.0001) break;
    weights = weights.map((w) => Math.min(w, cap));
    const free = weights.map((w, i) => (w < cap - 0.0001 ? i : -1)).filter((i) => i >= 0);
    const freeSum = free.reduce((a, i) => a + weights[i], 0) || 1;
    for (const i of free) weights[i] += excess * (weights[i] / freeSum);
  }
  let cumulative = 0;
  let left = capital;
  return rows.map((r, i) => {
    const weight = weights[i];
    cumulative += weight;
    const lots = Math.max(0, Math.floor((capital * weight) / 100 / Math.max(0.01, r.buyPrice * 100)));
    const quantity = lots * 100;
    const cost = +(quantity * r.buyPrice).toFixed(2);
    left -= cost;
    return {
      ...r,
      weight: +weight.toFixed(2),
      cumulative: +cumulative.toFixed(2),
      lots,
      quantity,
      cost,
      cashLeft: +left.toFixed(2),
    } as Row;
  });
}

export default function IndicatorWeightsLegacy({ quotes, symbol, source, onOpenIndicator }: Props) {
  const [primary, setPrimary] = useState<IndicatorId>('macd5');
  const [secondary, setSecondary] = useState<IndicatorId | ''>('');
  const [tertiary, setTertiary] = useState<IndicatorId | ''>('');
  const [tfLabel, setTfLabel] = useState<string>('1d');
  const [limit, setLimit] = useState(20);
  const [minVolume, setMinVolume] = useState(0);
  const [minPrice, setMinPrice] = useState(0);
  const [minProb, setMinProb] = useState(50);
  const [maxCandles, setMaxCandles] = useState(10);
  const [buyOnly, setBuyOnly] = useState(true);
  const [excludeCircuit, setExcludeCircuit] = useState(true);
  const [sectorCap, setSectorCap] = useState(true);
  const [weightMode, setWeightMode] = useState<WeightMode>('rank');
  const [capital, setCapital] = useState(100000);
  const [data, setData] = useState<RankBatchPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [computedAt, setComputedAt] = useState(0);
  const [action, setAction] = useState('');
  const cache = useRef<Record<string, RankBatchPayload>>({});

  const apiTf = TIMEFRAMES.find((x) => x.label === tfLabel)?.api ?? '1D';
  const selected = useMemo(
    () => [primary, secondary, tertiary].filter(Boolean) as IndicatorId[],
    [primary, secondary, tertiary],
  );

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        let payload = cache.current[apiTf];
        if (!payload || force) {
          payload = await api.rankBatch(apiTf, force);
          cache.current[apiTf] = payload;
        }
        setData(payload);
        setComputedAt(payload.generatedAt);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [apiTf],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const rows = useMemo(() => {
    if (!data) return [] as Row[];
    const out: Row[] = [];
    for (const q of quotes) {
      const e = data.symbols[q.symbol];
      if (!e) continue;
      const volume = e.volume || q.volume || 0;
      const price = e.price || q.price;
      if (price < minPrice || volume < minVolume) continue;
      if (excludeCircuit) {
        const board = String(e.board ?? q.board ?? '').toUpperCase();
        if (board.includes('HALT') || board.includes('CIRCUIT')) continue;
        if (e.setup?.circuitCap && price >= e.setup.circuitCap * 0.985) continue;
      }
      const up = e.forecast?.up;
      const probability = up?.probability ?? 0;
      const candles = up?.candles ?? null;
      if (probability < minProb || candles == null || candles > maxCandles) continue;

      const bars: Candle[] = e.bars.map((b, i) => ({
        time: i,
        open: b[0],
        high: b[1],
        low: b[2],
        close: b[3],
        volume: b[4],
      }));
      const scores = selected.map((id) => {
        const res = computeIndicator(id, bars);
        return { id, ...scoreResult(res) };
      });
      if (buyOnly && !scores.some((s) => s.buy)) continue;

      const avg = scores.reduce((a, s) => a + s.score, 0) / scores.length;
      // Blend in the 1D forecast so the ranking differentiates stocks that
      // share the same coarse indicator checklist.
      const speed = candles == null ? 0 : Math.max(0, 100 - candles * 8);
      const conviction = avg * 0.6 + probability * 0.25 + speed * 0.15;
      const buyCount = scores.filter((s) => s.buy).length;
      const confluence = selected.length > 1 ? (buyCount === selected.length ? 10 : buyCount >= 2 ? 5 : 0) : 0;
      const htfTrend = e.htf?.trend ?? '';
      const htfStrength = e.htf?.strength ?? 0;
      let htfAdj = 0;
      let confirmed = false;
      if (scores.some((s) => s.buy)) {
        if (htfTrend === 'UPTREND') {
          htfAdj = 8;
          confirmed = true;
        } else if (htfTrend === 'DOWNTREND') {
          htfAdj = -5;
        }
      }
      const setup = e.setup;
      const buyPrice = setup?.entry ?? price;
      const sl = setup?.stopLoss ?? null;
      const t1 = setup?.targets?.[0] ?? null;
      const t2 = setup?.targets?.[1] ?? null;
      const rr = sl != null && t1 != null && buyPrice > sl ? +((t1 - buyPrice) / (buyPrice - sl)).toFixed(2) : null;
      out.push({
        symbol: q.symbol,
        name: q.name,
        sector: q.sector,
        price,
        changePct: e.changePct || q.changePct,
        volume,
        score: Math.round(clamp(conviction + confluence + htfAdj)),
        buy: scores.some((s) => s.buy),
        verdict: scores[0]?.verdict ?? '',
        breakdown: scores.map((s) => `${INDICATORS.find((x) => x.id === s.id)?.short ?? s.id} ${s.score}`).join(' · '),
        htfTrend,
        htfStrength,
        confirmed,
        buyPrice,
        buyZone: setup?.buyZone ?? null,
        sl,
        t1,
        t2,
        rr,
        candles,
        upRange: up?.range ?? null,
        probability,
        thresholdPct: e.forecast?.thresholdPct ?? null,
        samples: up?.samples ?? 0,
        fast: up?.fast ?? 0,
        fastPct: up?.fastPct ?? 0,
        fastMove: up?.fastMove ?? false,
        misses: up?.misses ?? 0,
        lookahead: up?.lookahead ?? 24,
        atr: setup?.atr ?? null,
        accuracy: e.accuracy?.overall ?? null,
        reasons: setup?.reasons?.slice(0, 3) ?? [],
        weight: 0,
        cumulative: 0,
        lots: 0,
        quantity: 0,
        cost: 0,
      });
    }
    out.sort((a, b) => b.score - a.score || b.probability - a.probability || (a.candles ?? 99) - (b.candles ?? 99));
    const capped: Row[] = [];
    const bySector: Record<string, number> = {};
    for (const r of out) {
      if (sectorCap && (bySector[r.sector] ?? 0) >= 4) continue;
      capped.push(r);
      bySector[r.sector] = (bySector[r.sector] ?? 0) + 1;
      if (capped.length >= limit) break;
    }
    return withWeights(capped, weightMode, capital);
  }, [data, quotes, selected, minPrice, minVolume, excludeCircuit, minProb, maxCandles, buyOnly, sectorCap, limit, weightMode, capital]);

  const exportCsv = () => {
    const header = ['Rank', 'Symbol', 'Name', 'Sector', 'Price', 'BuyPrice', 'BuyZone', 'CandlesMedian1D', 'CandlesRange1D', 'FastMove', 'FastPct', 'Probability%', 'Threshold1D%', 'Score', 'HTF', 'SL', 'T1', 'T2', 'RR', 'Weight%', 'Cum%', 'Qty', 'Cost', 'Verdict'];
    const lines = rows.map((r, i) => [
      i + 1, r.symbol, `"${r.name.replace(/"/g, '""')}"`, r.sector, r.price, r.buyPrice,
      r.buyZone ? `${r.buyZone[0]}-${r.buyZone[1]}` : '', r.candles ?? '',
      r.upRange ? `${r.upRange[0]}-${r.upRange[1]}` : '', r.fastMove ? 'YES' : 'NO', r.fastPct,
      r.probability, r.thresholdPct ?? '', r.score, r.htfTrend, r.sl ?? '', r.t1 ?? '', r.t2 ?? '', r.rr ?? '',
      r.weight, r.cumulative, r.quantity, r.cost, `"${r.verdict.replace(/"/g, '""')}"`,
    ].join(','));
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `indicator-weights-${apiTf}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addToPortfolio = async () => {
    const holdings = rows.filter((r) => r.quantity > 0);
    if (!holdings.length) return setAction('পোর্টফোলিওতে যোগ করার মতো কোনো শেয়ার নেই।');
    setAction(`${holdings.length} টি শেয়ার যোগ করা হচ্ছে…`);
    let ok = 0;
    for (const r of holdings) {
      try {
        await api.addHolding({
          symbol: r.symbol,
          quantity: r.quantity,
          avgCost: r.buyPrice,
          stopLoss: r.sl ?? 0,
        });
        ok += 1;
      } catch {
        /* keep going */
      }
    }
    setAction(`${ok}/${holdings.length} টি পোর্টফোলিওতে যোগ হলো।`);
  };

  const addAlerts = async () => {
    const targets = rows.filter((r) => r.sl != null && r.sl > 0);
    if (!targets.length) return setAction('SL অ্যালার্টের জন্য কোনো শেয়ার নেই।');
    setAction(`${targets.length} টি SL অ্যালার্ট বানানো হচ্ছে…`);
    let ok = 0;
    for (const r of targets) {
      try {
        await api.createAlert({
          symbol: r.symbol,
          type: 'stopLoss',
          value: r.sl as number,
          note: `6th sheet · ${selected.map((id) => INDICATORS.find((x) => x.id === id)?.short ?? id).join('+')}`,
          enabled: true,
        });
        ok += 1;
      } catch {
        /* keep going */
      }
    }
    setAction(`${ok}/${targets.length} টি অ্যালার্ট তৈরি হলো।`);
  };

  const addWatchlist = () => {
    if (!rows.length) return setAction('ওয়াচলিস্টে যোগ করার মতো কোনো শেয়ার নেই।');
    try {
      const raw = localStorage.getItem('dsepro_watchlist_v1');
      const current = raw ? (JSON.parse(raw) as string[]) : [];
      const merged = Array.from(new Set([...(Array.isArray(current) ? current : []), ...rows.map((r) => r.symbol)]));
      localStorage.setItem('dsepro_watchlist_v1', JSON.stringify(merged));
      setAction(`${rows.length} টি শেয়ার ওয়াচলিস্টে যোগ হলো।`);
    } catch {
      setAction('ওয়াচলিস্ট সংরক্ষণ করা যায়নি।');
    }
  };

  const openRow = (r: Row) => onOpenIndicator(r.symbol, selected[0]);
  const cashLeft = rows.length ? (rows[rows.length - 1] as Row & { cashLeft?: number }).cashLeft ?? capital : capital;

  return (
    <div className="space-y-3">
      <Panel
        title="ইনডিকেটর ওয়েস্ট — BUY TOP 20"
        subtitle={`${INDICATORS.length}টি ইনডিকেটর · ${TIMEFRAMES.length}টি টাইমফ্রেম · ১D forecast · বর্তমান ${symbol} · ${source?.live ? 'লাইভ-অ্যাঙ্করড' : 'ডেমো'}`}
        icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
        action={
          <div className="flex items-center gap-1.5">
            <Pill color={source?.live ? 'green' : 'red'}>{source?.live ? 'LIVE' : 'DEMO'}</Pill>
            <Pill color="amber">MODELLED</Pill>
          </div>
        }
      >
        <div className="grid gap-2 p-3 lg:grid-cols-3">
          {([
            { label: 'প্রধান', value: primary as IndicatorId | '', change: (v: IndicatorId | '') => setPrimary(v as IndicatorId) },
            { label: 'দ্বিতীয়', value: secondary, change: (v: IndicatorId | '') => setSecondary(v) },
            { label: 'তৃতীয়', value: tertiary, change: (v: IndicatorId | '') => setTertiary(v) },
          ] as const).map(({ label, value, change }) => (
            <label key={label} className="block">
              <span className="mb-1 block text-[9px] uppercase tracking-wide text-slate-500">{label} ইনডিকেটর</span>
              <select
                value={value}
                onChange={(e) => change(e.target.value as IndicatorId | '')}
                className="w-full rounded-md border border-white/10 bg-base-900 px-2 py-1.5 text-[11px] text-slate-200 outline-none"
              >
                {label !== 'প্রধান' && <option value="">— নেই —</option>}
                {GROUP_ORDER.map((g) => (
                  <optgroup key={g} label={`${GROUP_INFO[g].step}. ${g}`}>
                    {INDICATORS.filter((x) => GROUP_BY_ID[x.id] === g).map((x) => (
                      <option key={x.id} value={x.id}>{x.short}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/5 px-3 py-2">
          <span className="text-[9px] uppercase tracking-wide text-slate-500">মূল ট্রেডিংভিউ স্ক্রিপ্ট:</span>
          {Array.from(new Set(selected)).map((id) => {
            const item = INDICATORS.find((x) => x.id === id);
            const doc = SCRIPT_DOCS.find((x) => x.id === id);
            const href = scriptUrl(id, item?.source, doc?.url) ?? '#';
            return (
              <a
                key={id}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[10px] text-accent transition hover:bg-accent/10"
                title={`${item?.name ?? id} — TradingView`}
              >
                {item?.short ?? id} <ExternalLink className="h-2.5 w-2.5" />
              </a>
            );
          })}
          {!selected.length && <span className="text-[9px] text-slate-600">ইনডিকেটর বেছে নিন</span>}
          <details className="relative ml-auto">
            <summary className="cursor-pointer list-none rounded bg-white/5 px-2 py-1 text-[9px] text-slate-400 hover:text-accent">
              সব ইনডিকেটর লিংক ▾
            </summary>
            <div className="absolute right-0 z-30 mt-1 max-h-64 w-[min(82vw,540px)] overflow-y-auto rounded-md border border-white/10 bg-base-900 p-2 shadow-2xl">
              <div className="grid gap-1 sm:grid-cols-2">
                {INDICATORS.map((x) => {
                  const doc = SCRIPT_DOCS.find((d) => d.id === x.id);
                  const href = scriptUrl(x.id, x.source, doc?.url) ?? '#';
                  return (
                    <a
                      key={x.id}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded px-1.5 py-1 text-[9px] text-slate-400 hover:bg-accent/10 hover:text-accent"
                    >
                      <span className="truncate">{x.short}</span>
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          </details>
        </div>

        <div className="flex flex-wrap gap-1 border-t border-white/5 px-3 py-2">
          {TIMEFRAMES.map((t) => (
            <button
              key={t.label}
              onClick={() => setTfLabel(t.label)}
              className={`rounded px-1.5 py-1 font-mono text-[10px] font-semibold transition ${tfLabel === t.label ? 'bg-accent/20 text-accent ring-1 ring-accent/40' : 'bg-white/[.03] text-slate-500 hover:text-slate-200'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid gap-2 border-t border-white/5 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[9px] text-slate-500">টপ
            <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200">
              {[10, 20, 30].map((n) => <option key={n} value={n}>{n} টি শেয়ার</option>)}
            </select>
          </label>
          <label className="text-[9px] text-slate-500">ন্যूनতম ভলিউম
            <input type="number" min={0} value={minVolume} onChange={(e) => setMinVolume(Number(e.target.value))} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200" />
          </label>
          <label className="text-[9px] text-slate-500">ন্যूनতম দাম (৳)
            <input type="number" min={0} value={minPrice} onChange={(e) => setMinPrice(Number(e.target.value))} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200" />
          </label>
          <label className="text-[9px] text-slate-500">ন্যूनতম সম্ভাবনা (%)
            <input type="number" min={0} max={95} value={minProb} onChange={(e) => setMinProb(Number(e.target.value))} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200" />
          </label>
          <label className="text-[9px] text-slate-500">সর্বোচ্চ ক্যান্ডেল
            <input type="number" min={1} max={24} value={maxCandles} onChange={(e) => setMaxCandles(Number(e.target.value))} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200" />
          </label>
          <label className="text-[9px] text-slate-500">ক্যাপিটাল (৳)
            <input type="number" min={0} step={1000} value={capital} onChange={(e) => setCapital(Number(e.target.value))} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200" />
          </label>
          <label className="text-[9px] text-slate-500">ওয়েস্ট মোড
            <select value={weightMode} onChange={(e) => setWeightMode(e.target.value as WeightMode)} className="mt-1 w-full rounded border border-white/10 bg-base-900 px-2 py-1 text-[11px] text-slate-200">
              <option value="rank">র‍্যাঙ্কভিত্তিক</option>
              <option value="score">স্কোর-অনুপাত</option>
              <option value="equal">সমান</option>
              <option value="risk">রিজিক-প্যারিটি (ATR)</option>
            </select>
          </label>
          <div className="flex flex-wrap items-end gap-1.5 pb-1">
            {([
              ['BUY', buyOnly, setBuyOnly],
              ['HALT বাদ', excludeCircuit, setExcludeCircuit],
              ['সেক্টর ক্যাপ', sectorCap, setSectorCap],
            ] as const).map(([label, on, setter]) => (
              <button
                key={label}
                onClick={() => setter(!on)}
                className={`rounded px-2 py-1 text-[10px] font-semibold ${on ? 'bg-accent/15 text-accent ring-1 ring-accent/30' : 'bg-white/5 text-slate-500'}`}
              >
                {label} {on ? 'ON' : 'OFF'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/5 px-3 py-2">
          <button onClick={() => void load(true)} disabled={loading} className="flex items-center gap-1 rounded bg-accent/15 px-2 py-1 text-[10px] font-semibold text-accent ring-1 ring-accent/30 disabled:opacity-50">
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> {loading ? 'লোড হচ্ছে…' : 'র‍্যাঙ্ক বানান / Refresh'}
          </button>
          <button onClick={exportCsv} disabled={!rows.length} className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[10px] text-slate-300 disabled:opacity-40"><Download className="h-3 w-3" /> CSV</button>
          <button onClick={() => void addToPortfolio()} disabled={!rows.length} className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[10px] text-slate-300 disabled:opacity-40"><Wallet className="h-3 w-3" /> পোর্টফোলিও</button>
          <button onClick={() => void addAlerts()} disabled={!rows.length} className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[10px] text-slate-300 disabled:opacity-40"><BellPlus className="h-3 w-3" /> SL অ্যালার্ট</button>
          <button onClick={addWatchlist} disabled={!rows.length} className="flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-[10px] text-slate-300 disabled:opacity-40"><Bookmark className="h-3 w-3" /> ওয়াচলিস্ট</button>
          <span className="ml-auto text-[9px] text-slate-600">
            {computedAt ? `হিসাব: ${timeAgo(computedAt)}` : '—'} · {rows.length} টি ফলাফল
          </span>
        </div>
        {error && <div className="px-3 py-2 text-[10px] text-down">Error: {error}</div>}
        {action && <div className="px-3 py-2 text-[10px] text-accent">{action}</div>}
        <div className="px-3 pb-2 text-[9px] text-slate-600">
          ক্যান্ডেল-কাউন্ট ও Buy price সবসময় <b>১D signalTf</b> থেকে আসে (টার্গেট = দৈনিক ATR-ভিত্তিক +X%, উইকলি নয়) — টাইমফ্রেম শুধু ইনডিকেটর/চার্ট বদলায়। “পর্যন্ত” = ঐতিহাসিক ২৫–৭৫% রেঞ্জ (সর্বোচ্চ ২৪ ১D ক্যান্ডেল পর্যন্ত মাপা) · ফাস্ট = ≤৩ ক্যান্ডেলে অর্ধেকের বেশি মুভ। ঐতিহাসিক অ্যানালগ, গ্যারান্টি নয়।
        </div>
      </Panel>

      <Panel
        title={`BUY র‍্যাঙ্ক · ${selected.map((id) => INDICATORS.find((x) => x.id === id)?.short ?? id).join(' + ')}`}
        subtitle={`স্কোর ↓ · টপ ${limit} · ঝুঁকি/লিকুইডিটি ফিল্টার · ওয়েস্ট ${weightMode}`}
        icon={<Layers3 className="h-3.5 w-3.5" />}
        action={<Pill color="blue">{apiTf.toUpperCase()}</Pill>}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-[10px]">
            <thead>
              <tr className="border-b border-white/10 text-left text-slate-500">
                <th className="px-2 py-1.5">#</th>
                <th className="px-2 py-1.5">শেয়ার</th>
                <th className="px-2 py-1.5">দাম / Buy zone</th>
                <th className="px-2 py-1.5">কত ক্যান্ডেল পর্যন্ত (১D)</th>
                <th className="px-2 py-1.5">সম্ভাবনা</th>
                <th className="px-2 py-1.5">SL · T1/T2 · RR</th>
                <th className="px-2 py-1.5">স্কোর / HTF</th>
                <th className="px-2 py-1.5 text-right">ওয়েস্ট %</th>
                <th className="px-2 py-1.5 text-right">Qty (লট)</th>
                <th className="px-2 py-1.5">সিগন্যাল</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.symbol} onClick={() => openRow(r)} className="cursor-pointer border-b border-white/5 hover:bg-accent/5">
                  <td className="px-2 py-1.5 font-mono text-slate-500">{i + 1}</td>
                  <td className="px-2 py-1.5">
                    <div className="font-mono font-semibold text-slate-100">{r.symbol}</div>
                    <div className="max-w-[140px] truncate text-slate-600">{r.name} · {r.sector}</div>
                  </td>
                  <td className="px-2 py-1.5 font-mono">
                    <div className="text-slate-200">{tk(r.price)} <span className={tone(r.changePct)}>{pct(r.changePct, 1)}</span></div>
                    <div className="text-[9px] text-accent">buy {tk(r.buyPrice)}{r.buyZone ? ` · ${num(r.buyZone[0])}–${num(r.buyZone[1])}` : ''}</div>
                  </td>
                  <td className="px-2 py-1.5 font-mono">
                    <div className="text-slate-200">{r.upRange ? `${r.upRange[0]}–${r.upRange[1]}` : r.candles ?? '—'} ক্যান্ডেল</div>
                    <div className="text-[9px] text-slate-500">
                      ≈ {r.upRange ? `${Math.ceil(r.upRange[0] * 1.4)}–${Math.ceil(r.upRange[1] * 1.4)}` : r.candles ? Math.ceil(r.candles * 1.4) : '—'} দিন · ১D +{r.thresholdPct ?? '—'}%
                    </div>
                    <div className={`text-[9px] ${r.fastMove ? 'text-up' : 'text-slate-600'}`}>
                      ফাস্ট: {r.fastMove ? `হ্যাঁ (≤3-এ ${r.fastPct}%)` : 'না'} · মিডি {r.candles ?? '—'}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 font-mono">
                    <div className={r.probability >= 60 ? 'text-up' : 'text-slate-300'}>{r.probability}%</div>
                    <div className="text-[9px] text-slate-500">
                      {r.samples} নমুনা · fast {r.fast}{r.misses ? ` · ${r.misses} miss` : ''}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 font-mono text-slate-300">
                    <div>SL {r.sl ? num(r.sl) : '—'} · T {r.t1 ? num(r.t1) : '—'}/{r.t2 ? num(r.t2) : '—'}</div>
                    <div className="text-[9px] text-slate-500">RR {r.rr ?? '—'} · acc {r.accuracy ?? '—'}%</div>
                  </td>
                  <td className="px-2 py-1.5 font-mono">
                    <div className={r.score >= 70 ? 'text-up' : 'text-slate-200'}>{r.score}</div>
                    <div className={`text-[9px] ${r.confirmed ? 'text-up' : r.htfTrend === 'DOWNTREND' ? 'text-down' : 'text-slate-500'}`}>
                      {r.htfTrend || '—'} {r.htfStrength ? `${r.htfStrength}%` : ''}{r.confirmed ? ' ✓' : r.htfTrend === 'DOWNTREND' ? ' ⚠' : ''}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-accent">{r.weight.toFixed(2)}%<div className="text-[9px] text-slate-600">Σ {r.cumulative.toFixed(1)}%</div></td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-300">{r.quantity}<div className="text-[9px] text-slate-600">{r.lots} লট · {compact(r.volume)} vol</div></td>
                  <td className="px-2 py-1.5">
                    <div className="max-w-[190px] truncate text-slate-300">{r.verdict}</div>
                    <div className="max-w-[190px] truncate text-[9px] text-slate-600" title={r.breakdown}>{r.breakdown}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && !loading && (
            <div className="px-3 py-6 text-center text-[11px] text-slate-500">
              এই ফিল্টারে কোনো BUY শেয়ার পাওয়া যায়নি। সম্ভাবনা/ক্যান্ডেল/ফিল্টার শিথিল করে আবার চেষ্টা করুন।
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-white/5 px-3 py-2 text-[9px] text-slate-500">
          <span>মোট বরাদ্দ: <b className="text-slate-200">{tk(rows.reduce((a, r) => a + r.cost, 0))}</b></span>
          <span>অবশিষ্ট现金: <b className="text-slate-200">{tk(cashLeft)}</b></span>
          <span>শেয়ার: <b className="text-slate-200">{rows.filter((r) => r.quantity > 0).length}</b></span>
          <span>প্রতি শেয়ার সর্বোচ্চ ওয়েস্ট: <b className="text-slate-200">10%</b></span>
        </div>
      </Panel>
    </div>
  );
}
