/**
 * Grounded live AI commentator for DSE Pro.
 *
 * Every answer is built from a fresh server-side packet of real/current DSE data.
 * When an LLM key is configured in the environment, the model is constrained to
 * that packet; otherwise a deterministic local analyst produces the same
 * data-grounded answer from the live packet. No hidden prices, no guarantees.
 */
import { forecast, tradeSetup, detectPatterns, nextDayOutlook, signalAccuracy } from '../shared/analysis.js';
import { rsi, atr as atrSeries, trendState } from '../shared/indicators.js';
import {
  META, allQuotes, liveQuote, dailyCandles, historyMeta,
  sourceInfo, news,
} from './data.js';
import { realDaily } from './realHistory.js';

const DISCLAIMER = 'এটি লাইভ DSE ডাটা-ভিত্তিক বিশ্লেষণ, বিনিয়োগ পরামর্শ নয়; লাভের কোনো গ্যারান্টি নেই।';
const r2 = (v) => (Number.isFinite(Number(v)) ? +Number(v).toFixed(2) : null);

function circuitDays(bars) {
  let streak = 0;
  const dates = [];
  for (let i = bars.length - 1; i >= 1; i--) {
    const b = bars[i];
    const prev = bars[i - 1].close;
    // Close-only provisional bars cannot confirm a halt (no real high/low).
    const up = !b.provisional && prev > 0 && b.close >= b.high - 0.011 && ((b.close - prev) / prev) * 100 >= 9.4;
    if (!up) break;
    streak++;
    dates.push(String(b.time));
  }
  return { consecutive: streak, dates: dates.reverse() };
}

/** Fresh, symbol-specific, grounded data packet assembled at question time. */
export function buildGroundedPacket(symbol) {
  const sym = String(symbol || '').toUpperCase();
  const meta = META[sym];
  if (!meta) return null;
  const q = liveQuote(sym) ?? allQuotes().find((x) => x.symbol === sym) ?? null;
  const candles = dailyCandles(sym);
  if (!candles.length) return null;
  const real = realDaily(sym).filter((b) => !b.provisional && b.close > 0);
  const fc = forecast(candles);
  const acc = signalAccuracy(candles);
  const setup = tradeSetup(candles, q?.prevClose ?? null);
  const outlook = nextDayOutlook(candles, fc, acc, q?.prevClose ?? null);
  const patterns = detectPatterns(candles).slice(0, 5);
  const closes = candles.map((c) => c.close);
  const trend = trendState(closes);
  const rsiVal = rsi(closes, 14).at(-1) ?? null;
  const atrVal = atrSeries(candles, 14).at(-1) ?? null;
  const last = candles.at(-1);
  const prev = candles.at(-2);
  const avgVol20 = candles.slice(-21, -1).reduce((s, c) => s + (c.volume || 0), 0) / Math.max(1, Math.min(20, candles.length - 1));
  const circ = circuitDays(real);
  const recentReal = real.slice(-6).map((b) => ({
    date: b.time, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume,
  }));

  return {
    symbol: sym,
    name: meta.name,
    sector: meta.sector,
    cap: meta.cap ?? null,
    shareType: meta.sector || ' DSE',
    capTag: meta.cap ?? null,
    builtAt: Date.now(),
    source: sourceInfo(),
    quote: q ? {
      price: r2(q.price), prevClose: r2(q.prevClose), open: r2(q.open),
      high: r2(q.high), low: r2(q.low), volume: q.volume,
      changePct: r2(q.changePct), updatedAt: q.updatedAt ?? null,
    } : null,
    lastBar: { time: last.time, open: r2(last.open), high: r2(last.high), low: r2(last.low), close: r2(last.close), volume: last.volume },
    prevBar: prev ? { time: prev.time, close: r2(prev.close) } : null,
    realHistory: {
      bars: real.length, from: real[0]?.time ?? null, to: real.at(-1)?.time ?? null,
      modelledWarmup: candles.length - real.length,
      dailyMeta: historyMeta(sym, '1D') ?? null,
      recentReal,
    },
    technical: {
      trend: trend.trend, trendStrength: r2(trend.strength),
      rsi14: rsiVal == null ? null : +rsiVal.toFixed(1),
      atr: atrVal == null ? null : r2(atrVal),
      atrPct: atrVal && last.close ? +((atrVal / last.close) * 100).toFixed(2) : null,
      volumeVsAvg20: avgVol20 > 0 && last.volume ? +(last.volume / avgVol20).toFixed(2) : null,
      support: setup.support, resistance: setup.resistance, fib618: setup.fib618,
      buyZone: setup.buyZone, stopLoss: setup.stopLoss, targets: setup.targets,
      circuitCap: setup.circuitCap, score: setup.score, suggestion: setup.suggestion,
      warnings: setup.warnings, reasons: setup.reasons,
      patterns,
    },
    forecast: {
      trend: fc.trend, atrPct: fc.atrPct, thresholdPct: fc.thresholdPct, confidence: fc.confidence,
      up: fc.up, down: fc.down,
      note: 'সম্ভাবনা = অ্যানালগ হিট-রেট, লাভের শতাংশ নয়।',
    },
    nextDay: {
      direction: outlook.direction, changePct: outlook.changePct, confidence: outlook.confidence,
      reliable: outlook.reliable, insufficientClasses: outlook.insufficientClasses,
      accuracy: outlook.accuracy, liftPct: outlook.liftPct,
    },
    signalAccuracy: acc,
    circuit: {
      consecutiveUpperCircuitRealDays: circ.consecutive,
      dates: circ.dates,
      recentLimitHits: real.slice(-10).filter((b) => {
        const i = real.indexOf(b);
        const p = real[i - 1]?.close;
        return !b.provisional && p > 0 && b.close >= b.high - 0.011 && ((b.close - p) / p) * 100 >= 9.4;
      }).length,
    },
    news: news().filter((n) => String(n.symbol ?? '').toUpperCase() === sym || String(n.title ?? '').toUpperCase().includes(sym)).slice(0, 4),
  };
}

/** Deterministic, strictly grounded Bengali analyst fallback (used without an LLM key). */
function localAnswer(pkt, question) {
  const q = String(question || '').toLowerCase();
  const price = pkt.quote?.price ?? pkt.lastBar.close;
  const chg = pkt.quote?.changePct;
  const f = pkt.forecast;
  const t = pkt.technical;
  const nd = pkt.nextDay;
  const lines = [];
  const askBuy = /কেনা|কিনবো|কিনব|buy|entry|নেওয়া|নেব|নিতে পারি|নিশ্চিন্তে/i.test(q);
  const askDown = /কমবে|নামবে|পড়বে|fall|down|ডাউন/i.test(q);
  const askDays = /কয়দিন|কতদিন|দিন বাড়বে|আগামী|কাল|৩|৪|৩-৪|3|4|day|days/i.test(q);
  const askForecast = /ফোরকাস্ট|ক্যান্ডেল|আপ|ডাউন|উপরে|নিচে|আগামী|টার্গেট|forecast|next|কী করব|সিদ্ধান্ত|target/i.test(q) || askBuy || askDown || askDays;
  const askCircuit = /সার্কিট|হল্ট|halt|circuit|রান|মোমেন্টাম/i.test(q);
  const askRisk = /ঝুঁকি|রিস্ক|invalid|ভাঙবে|stop|নিরাপদ|risk/i.test(q) || askBuy;

  const decision = t.suggestion.startsWith('WAIT') ? 'Wait' : t.suggestion.startsWith('BUY') ? 'Buy' : 'Hold';
  const conf = pkt.realHistory.bars >= 80 && pkt.signalAccuracy?.ready ? 'Medium' : pkt.realHistory.bars >= 40 ? 'Medium' : 'Low';
  const circuit = pkt.circuit;

  lines.push(`**${pkt.symbol} (${pkt.shareType}${pkt.capTag ? `, ${pkt.capTag}` : ''}) — লাইভ ডাটা (${pkt.source?.session?.date ?? pkt.lastBar.time})**`);
  lines.push(`দাম ${price}${chg == null ? '' : ` (${chg >= 0 ? '+' : ''}${chg}%)`} · ট্রেন্ড ${t.trend} · RSI ${t.rsi14 ?? '—'} · ATR ${t.atrPct ?? '—'}% · ভলিউম ${t.volumeVsAvg20 ?? '—'}× (২০-দিনের গড়)।`);

  // Direct, honest answer to "buy now? will it fall? how many days up?"
  if (askBuy || askDown || askDays || askForecast) {
    const upP = f.up?.probability ?? null;
    const downP = f.down?.probability ?? null;
    const upBars = f.up?.candles ?? null;
    const downBars = f.down?.candles ?? null;
    const canRiseDays = f.trend === 'DOWNTREND' ? upBars : downBars; // analog reversal window
    const riseProb = f.trend === 'DOWNTREND' ? upP : downP;
    const fallProb = f.trend === 'DOWNTREND' ? downP : upP;
    const nextUp = nd.direction === 'UP';
    lines.push(`**সরাসরি উত্তর (ডাটা-ভিত্তিক, নিশ্চিত নয়):** আজ/কাল কত % বাড়বে বা কমবে—এটা নিশ্চিতভাবে বলা সম্ভব নয়।`);
    lines.push(`- **আজ কেনা যাবে কিনা:** ${decision === 'Buy' ? 'শর্তসাপেক্ষে হ্যাঁ (কনফার্মেশন সহ)' : decision === 'Wait' ? 'এখনই নয় (Wait)' : 'Hold/Watch'}।`);
    lines.push(`- **দাম কমবে কিনা:** ${nextUp ? 'পরের সেশনে Up-এর অ্যানালগ ইঙ্গিত আছে' : 'পরের সেশনে Down-এর অ্যানালগ ইঙ্গিত আছে'} (${nd.changePct >= 0 ? '+' : ''}${nd.changePct}%, confidence ${nd.confidence ?? '—'}${nd.reliable ? '' : ', দুর্বল/যাচাই সীমিত'})। Down-রিস্ক ${fallProb ?? '—'}% অ্যানালগ (n=${f.trend === 'DOWNTREND' ? (f.down?.samples ?? 0) : (f.up?.samples ?? 0)})।`);
    lines.push(`- **কয়দিন বাড়তে পারে:** ঐতিহাসিক অ্যানালগে বর্তমান প্রসঙ্গে ~${canRiseDays ?? '—'} ক্যান্ডেল পর্যন্ত ${f.trend === 'DOWNTREND' ? 'রিভার্সাল/up-মুভ' : 'চলমান up-মুভ'} দেখা গেছে (${riseProb ?? '—'}% হিট-রেট, n=${f.trend === 'DOWNTREND' ? (f.up?.samples ?? 0) : (f.down?.samples ?? 0)})। এটি “৩-৪ দিন নিশ্চিত বাড়বে” এমন গ্যারান্টি নয়; নিউজ/সার্কিট/ভলিউমে বদলাতে পারে।`);
  }

  lines.push(`**টার্গেট/লেভেল:** সাপোর্ট ${t.support} · রেজিস্টেন্স ${t.resistance} · বাই-জোন ${Array.isArray(t.buyZone) ? t.buyZone.join('–') : '—'} · স্টপ/ইনভ্যালিডেশন ${t.stopLoss} · টার্গেট ${Array.isArray(t.targets) ? t.targets.join(', ') : '—'}${t.circuitCap ? ` · আনুমানিক সার্কিট ক্যাপ ${t.circuitCap}` : ''}।`);

  if (askCircuit || askBuy || askForecast) {
    lines.push(`**সার্কিট/মোমেন্টাম:** আসল দৈনিক বারে পরপর ${circuit.consecutiveUpperCircuitRealDays} দিন আপার সার্কিট ক্লোজ (গত ১০ সেশনে ${circuit.recentLimitHits} বার)। ভলিউম ${t.volumeVsAvg20 ?? '—'}×। ${circuit.consecutiveUpperCircuitRealDays >= 2 ? 'টানা সার্কিট + ভলিউম থাকলে মোমেন্টাম শক্তিশালী, কিন্তু খোলার পর প্রফিট-বুকিং/সার্কিট-ব্রেক ঝুঁকি বেশি।' : circuit.recentLimitHits > 0 ? 'সাম্প্রতিক সার্কিট-হিট আছে; টেকসই কিনা ভলিউম ও পরের দিনের ক্লোজে নিশ্চিত হবে।' : 'টানা সার্কিট প্যাটার্ন নেই।'}`);
  }

  if (askRisk || askBuy || askForecast) {
    lines.push(`**ঝুঁকি ও ইনভ্যালিডেশন:** ${t.support} নিচে দৈনিক ক্লোজ হলে Buy/Up ধারণা দুর্বল; ${t.resistance} ওপরে ভলিউমসহ ক্লোজ হলে শক্তি বাড়ে। ${t.warnings?.length ? `সতর্কতা: ${t.warnings.join('; ')}।` : ''}`);
  }

  if (pkt.signalAccuracy?.source === 'modelled' || pkt.realHistory.bars < 80) {
    lines.push(`**ডাটা সীমা:** আসল দৈনিক OHLC ${pkt.realHistory.bars} দিন (${pkt.realHistory.from ?? '—'} থেকে); পুরনো ওয়ার্ম-আপ সিমুলেটেড। তাই হিট-রেট/ফোরকাস্ট আনুমানিক, গ্যারান্টি নয়।`);
  }
  if (pkt.news?.length) {
    lines.push(`**সংবাদ:** ${pkt.news.map((n) => n.title).slice(0, 2).join(' | ')}`);
  }
  lines.push(`**চূড়ান্ত সিদ্ধান্ত: ${decision}** | Confidence: ${conf} | ভিত্তি: আসল ${pkt.realHistory.bars} দৈনিক বার, লাইভ কোট ${pkt.quote?.updatedAt ? new Date(pkt.quote.updatedAt).toISOString() : '—'}। ${DISCLAIMER}`);
  return lines.join('\n\n');
}

function llmConfig() {
  const key = process.env.DSE_AI_ANTHROPIC_KEY || process.env.ANTHROPIC_API_KEY || '';
  if (key) return { provider: 'anthropic', key };
  const openai = process.env.DSE_AI_OPENAI_KEY || process.env.OPENAI_API_KEY || '';
  if (openai) return { provider: 'openai', key: openai };
  return null;
}

async function llmAnswer(pkt, question, cfg) {
  const system = [
    'You are a precise, data-grounded DSE (Dhaka Stock Exchange) technical analyst.',
    'Answer in concise Bengali. Use ONLY the JSON data packet provided for the current symbol and current market snapshot.',
    'Never invent prices, volumes, news, dates, probabilities or fundamentals. If data is insufficient, say "ডাটা অপর্যাপ্ত".',
    'If the user asks "buy now / will it fall / how many days will it rise", answer directly and honestly: do NOT guarantee any % move or fixed number of days. Give Buy/Sell/Hold/Wait, analog probability (hit-rate, not profit), ATR-based range, support/resistance/stop/invalidation, and say "অনিশ্চিত/গ্যারান্টি নেই" when evidence is weak.',
    'Always include: share type, key levels, circuit/momentum status when relevant, confidence (High/Medium/Low), risk+invalidation, and end with Buy / Sell / Hold / Wait.',
    'Never promise profit or guaranteed direction. Include a short risk disclaimer.',
  ].join(' ');
  const user = `Question: ${question}\nGrounded data packet (JSON):\n${JSON.stringify(pkt)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    if (cfg.provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': cfg.key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: process.env.DSE_AI_MODEL || 'claude-sonnet-4-6',
          max_tokens: 700,
          system,
          messages: [{ role: 'user', content: user }],
        }),
      });
      if (!r.ok) throw new Error(`LLM ${r.status}`);
      const j = await r.json();
      const text = (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      if (text) return { answer: text, mode: 'LLM (Anthropic)' };
    } else {
      const r = await fetch(process.env.DSE_AI_BASE_URL || 'https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
        body: JSON.stringify({
          model: process.env.DSE_AI_MODEL || 'gpt-4o-mini',
          max_tokens: 700,
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        }),
      });
      if (!r.ok) throw new Error(`LLM ${r.status}`);
      const j = await r.json();
      const text = j.choices?.[0]?.message?.content?.trim();
      if (text) return { answer: text, mode: 'LLM (OpenAI-compatible)' };
    }
  } catch {
    // Fall back to deterministic grounded answer; never surface key or raw error.
  } finally {
    clearTimeout(timer);
  }
  return { answer: localAnswer(pkt, question), mode: 'Local grounded analyst (LLM unavailable)' };
}

export async function aiAnswer(symbol, question) {
  const pkt = buildGroundedPacket(symbol);
  if (!pkt) return { ok: false, error: 'সিম্বল বা লাইভ ডাটা পাওয়া যায়নি।' };
  const cfg = llmConfig();
  const res = cfg ? await llmAnswer(pkt, question, cfg) : { answer: localAnswer(pkt, question), mode: 'Local grounded analyst' };
  const decision = pkt.technical.suggestion.startsWith('WAIT') ? 'Wait' : pkt.technical.suggestion.startsWith('BUY') ? 'Buy' : 'Hold';
  const confidence = pkt.realHistory.bars >= 80 && pkt.signalAccuracy?.ready ? 'Medium' : pkt.realHistory.bars >= 40 ? 'Medium' : 'Low';
  return {
    ok: true,
    symbol: pkt.symbol,
    question: String(question || '').slice(0, 600),
    answer: res.answer,
    mode: res.mode,
    decision,
    confidence,
    builtAt: pkt.builtAt,
    groundedOn: {
      priceSource: pkt.source?.priceSource ?? null,
      sessionDate: pkt.source?.session?.date ?? null,
      quoteUpdatedAt: pkt.quote?.updatedAt ?? null,
      realDailyBars: pkt.realHistory.bars,
      modelledWarmup: pkt.realHistory.modelledWarmup,
      lastBarDate: pkt.lastBar.time,
    },
    disclaimer: DISCLAIMER,
  };
}
