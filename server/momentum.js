import { allQuotes, dailyCandles } from './data.js';
import { realDaily } from './realHistory.js';
import { trendState, rsi, atr as atrSeries, sma } from '../shared/indicators.js';

const CIRCUIT = 10;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;

function wavePattern(bars, maxWaves = 4) {
  if (bars.length < 3) return '';
  const segs = [];
  for (let i = 1; i < bars.length; i++) {
    const p = bars[i - 1];
    const b = bars[i];
    const dir = b.close > p.close ? 'UP' : b.close < p.close ? 'DN' : 'FL';
    const last = segs[segs.length - 1];
    // merge flat into previous segment so a pause day doesn't break the wave
    const useDir = dir === 'FL' && last ? last.dir : dir;
    if (last && last.dir === useDir) {
      last.days += 1;
      last.end = b.time;
    } else {
      segs.push({ dir: useDir, days: 1, start: b.time, end: b.time });
    }
  }
  const tail = segs.slice(-maxWaves);
  const dayNum = (t) => String(Number(t.slice(8, 10)));
  const mon = (t) => {
    const m = t.slice(5, 7);
    const names = { '01': 'জানু', '02': 'ফেব্রু', '03': 'মার্চ', '04': 'এপ্রি', '05': 'মে', '06': 'জুন', '07': 'জুলাই', '08': 'আগ', '09': 'সেপ্টে', '10': 'অক্টো', '11': 'নভে', '12': 'ডিসে' };
    return names[m] || m;
  };
  const fmt = (t, prev) => {
    const d = dayNum(t);
    if (!prev || t.slice(0, 7) !== prev.slice(0, 7)) return `${d} ${mon(t)}`;
    return d;
  };
  return tail.map((s, i) => {
    const label = s.dir === 'UP' ? 'উঠা' : s.dir === 'DN' ? 'নামা' : 'ফ্ল্যাট';
    const prevEnd = i > 0 ? tail[i - 1].end : null;
    const when = fmt(s.start, prevEnd);
    if (i === 0) return `${when} থেকে ${label} ${s.days} দিন`;
    return `${when} থেকে ${label} ${s.days} দিন`;
  }).join(' → ');
}


/** Average traded volume — zero-volume (no-trade) sessions are neutral. */
function avgVol(candles) {
  let sum = 0;
  let n = 0;
  for (const c of candles) {
    const v = c.volume || 0;
    if (v > 0) {
      sum += v;
      n++;
    }
  }
  return n ? sum / n : 0;
}

/**
 * Pooled walk-forward hit-rate for the two volume/price setups, measured on REAL
 * daily bars only (imported CSV + live snapshots). For every real session where
 * the setup fired, count how often the next session closed higher.
 *
 * Pooling across symbols is what makes the number usable: per symbol n≈8, but
 * 600+ symbols give a few thousand observations.
 */
function realSetupStats(symbols) {
  const volSpike = { hits1: 0, total1: 0, hits3: 0, total3: 0 };
  const rising = { hits1: 0, total1: 0, hits3: 0, total3: 0 };
  const circuit = { hits1: 0, total1: 0, hits3: 0, total3: 0 };
  let realDays = 0;
  let counted = 0;

  for (const sym of symbols) {
    const bars = realDaily(sym);
    if (bars.length < 8) continue;
    counted++;
    realDays = Math.max(realDays, bars.length);
    const vols = bars.map((b) => b.volume || 0);
    const closes = bars.map((b) => b.close);

    // Both horizons: closed higher next session, and closed higher within 3 sessions.
    const record = (bucket, i) => {
      if (i + 1 < closes.length) {
        bucket.total1++;
        if (closes[i + 1] > closes[i]) bucket.hits1++;
      }
      if (i + 3 < closes.length) {
        bucket.total3++;
        if (Math.max(closes[i + 1], closes[i + 2], closes[i + 3]) > closes[i]) bucket.hits3++;
      }
    };

    for (let i = 1; i < bars.length - 1; i++) {
      // Close-only provisional bars have no real volume/range: never fire a signal on them.
      if (bars[i].provisional) continue;
      // Volume spike: today's volume ≥ 2× the prior 20-session average (nonzero sessions), price up.
      if (i >= 20) {
        const base = vols.slice(i - 20, i).filter((v) => v > 0);
        const avg = base.length ? base.reduce((a, v) => a + v, 0) / base.length : 0;
        if (avg > 0 && vols[i] >= avg * 2 && closes[i] > closes[i - 1]) record(volSpike, i);
      }
      // Rising: 3 higher closes in a row and close above its own 21-session mean.
      if (i >= 3) {
        const threeUp = closes[i] > closes[i - 1] && closes[i - 1] > closes[i - 2];
        const mean = closes.slice(Math.max(0, i - 20), i + 1).reduce((a, v) => a + v, 0) / (i - Math.max(0, i - 20) + 1);
        if (threeUp && closes[i] > mean) record(rising, i);
      }
      // Upper circuit: confirmed close at the day's high with a limit-sized gain.
      const prev = closes[i - 1];
      const b = bars[i];
      if (prev > 0 && b.close >= b.high - 0.011 && ((b.close - prev) / prev) * 100 >= 9.4) {
        record(circuit, i);
      }
    }
  }

  const pct = (hits, total) => (total ? Math.round((hits / total) * 100) : null);
  const pack = (b) => ({
    hitPct: pct(b.hits1, b.total1),
    samples: b.total1,
    hit3Pct: pct(b.hits3, b.total3),
    samples3: b.total3,
  });
  return {
    realDays,
    symbols: counted,
    volumeSpike: pack(volSpike),
    rising: pack(rising),
    upperCircuit: pack(circuit),
  };
}

export function momentumScreens(limit = 20, window = 5) {
  const w = [1, 3, 5, 10].includes(Number(window)) ? Number(window) : 5;
  const cap = Math.max(1, Math.min(60, Number(limit) || 20));
  const halt = [];
  const move = [];
  const spikes = [];
  const rising = [];
  const circuits = [];

  for (const q of allQuotes()) {
    const cs = dailyCandles(q.symbol);
    if (cs.length < 60) continue;
    const realBars = realDaily(q.symbol);
    const n = cs.length;
    const last = cs[n - 1];
    const price = q.price || last.close;
    if (!price || price <= 0) continue;

    let cur = 0;
    for (let i = n - 1; i > 0; i--) {
      if (cs[i].close > cs[i - 1].close) cur++;
      else break;
    }
    const runs = [];
    let run = 0;
    for (let i = Math.max(1, n - 160); i < n; i++) {
      if (cs[i].close > cs[i - 1].close) run++;
      else { if (run) runs.push(run); run = 0; }
    }
    if (run) runs.push(run);
    const avg = runs.length ? runs.reduce((a, b) => a + b, 0) / runs.length : 0;
    const longest = runs.length ? Math.max(...runs) : 0;
    const cont = runs.length ? runs.filter((x) => x > cur).length / runs.length : 0;

    const gains = [];
    for (let i = n - 20; i < n; i++) {
      const ch = ((cs[i].close - cs[i - 1].close) / cs[i - 1].close) * 100;
      if (ch > 0) gains.push(ch);
    }
    const ag = gains.length ? gains.reduce((a, b) => a + b, 0) / gains.length : 0.6;

    const trs = [];
    for (let i = n - 10; i < n; i++) {
      const c = cs[i];
      const pc = cs[i - 1].close;
      trs.push(Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc)));
    }
    const atr = trs.length ? (trs.reduce((a, b) => a + b, 0) / trs.length / price) * 100 : 0;

    const bv = avgVol(cs.slice(-20));
    const vr = bv > 0 ? avgVol(cs.slice(-w)) / bv : 1;
    const base = q.prevClose || price;
    const upper = r2(base * (1 + CIRCUIT / 100));
    const remain = r2(clamp(((upper - price) / base) * 100, 0, CIRCUIT));
    const ts = trendState(cs.slice(-260).map((c) => c.close));
    const uptrend = ts.trend === 'UPTREND';
    const extra = Math.max(0, Math.min(12, Math.round(avg - cur + cont * 2)));
    const dth = remain <= 0 ? 0 : Math.max(1, Math.ceil(remain / Math.max(0.4, ag)));

    const hs = Math.round(clamp(
      0.34 * clamp((Math.max(0, q.changePct) / 8) * 100) +
      0.26 * clamp(((CIRCUIT - remain) / CIRCUIT) * 100) +
      0.24 * clamp((cur / 8) * 100) +
      0.16 * clamp((vr / 2) * 100)
    ));

    if (q.changePct >= 1.5 && cur >= 1 && uptrend && hs >= 32) {
      halt.push({
        symbol: q.symbol, name: q.name, sector: q.sector, price,
        changePct: q.changePct, volume: q.volume ?? last.volume,
        streak: cur, bestStreak: longest, avgGainPct: r2(ag),
        upperPrice: upper, remainingPct: remain, daysToHalt: dth,
        extraDays: extra, possibleStreak: cur + extra,
        continuationPct: Math.round(cont * 100), volumeRatio: r2(vr), haltScore: hs,
        trend: ts.trend, trendStrength: ts.strength,
      });
    }

    const from = cs[Math.max(0, n - 1 - w)];
    const ret = w === 1 ? q.changePct : r2(((last.close - from.close) / from.close) * 100);
    const prior = cs.slice(Math.max(0, n - 21), n - 1);
    const priorHigh = prior.length ? Math.max(...prior.map((c) => c.high)) : last.high;
    const bo = last.close >= priorHigh;
    const tp = r2(Math.max(1.2, Math.min(12, atr * 1.4 + Math.max(0, ret) * 0.3)));
    const td = Math.max(1, Math.min(w * 3, Math.ceil(tp / Math.max(0.5, ag))));

    const ms = Math.round(clamp(
      0.34 * clamp((ret / Math.max(2, w * 2)) * 100) +
      0.24 * clamp((atr / 6) * 100) +
      0.2 * clamp((vr / 2) * 100) +
      0.22 * (bo ? 100 : 0)
    ));

    if (ret >= Math.max(1.2, w * 0.5) && atr >= 0.7 && ms >= 32) {
      move.push({
        symbol: q.symbol, name: q.name, sector: q.sector, price,
        changePct: q.changePct, window: w, returnPct: ret,
        atrPct: r2(atr), volumeRatio: r2(vr), breakout: bo,
        targetPct: tp, target1: r2(price * (1 + tp / 100)),
        target2: r2(price * (1 + (tp * 2) / 100)),
        stop: r2(price * (1 - Math.max(1, atr * 0.8) / 100)),
        timeDays: td, moveScore: ms,
      });
    }

    /* --- volume spike list (real volume vs its own 20-session average) --- */
    const hist = cs.slice(0, Math.max(0, n - 1));
    const avg20 = avgVol(hist.slice(-20));
    const dayVol = Number(q.volume) || last.volume || 0;
    const spikeRatio = avg20 > 0 ? dayVol / avg20 : 0;
    const rsiLast = rsi(cs.map((c) => c.close), 14);
    const rsi14 = rsiLast[rsiLast.length - 1] ?? 50;
    const atrLast = atrSeries(cs, 14);
    const atrPct = price > 0 ? ((atrLast[atrLast.length - 1] ?? 0) / price) * 100 : 0;
    const r5 = n > 6 ? ((last.close - cs[n - 6].close) / cs[n - 6].close) * 100 : 0;
    const r20 = n > 21 ? ((last.close - cs[n - 21].close) / cs[n - 21].close) * 100 : 0;
    const mean21 = sma(cs.map((c) => c.close), 21);
    const sma21 = mean21[mean21.length - 1] ?? last.close;
    const priorHigh20 = hist.length ? Math.max(...hist.slice(-20).map((c) => c.high)) : last.high;

    if (spikeRatio >= 2 && q.changePct > 0 && dayVol >= 50000 && n >= 60) {
      const ss = Math.round(clamp(
        0.45 * clamp((spikeRatio / 4) * 100) +
        0.35 * clamp((q.changePct / 8) * 100) +
        0.2 * clamp((r5 / 15) * 100),
      ));
      spikes.push({
        symbol: q.symbol, name: q.name, sector: q.sector, price,
        changePct: q.changePct, volume: dayVol, avgVol20: Math.round(avg20),
        volRatio: r2(spikeRatio), turnover: Math.round(price * dayVol),
        ret5: r2(r5), ret20: r2(r20), rsi: r2(rsi14), streak: cur,
        atrPct: r2(atrPct), trend: ts.trend, spikeScore: ss,
        realBars: realBars.length,
      });
    }

    /* --- price rising list (consecutive higher closes, still above its mean) --- */
    const r3 = n > 4 ? ((last.close - cs[n - 4].close) / cs[n - 4].close) * 100 : 0;
    const break20 = last.close >= priorHigh20;
    if (cur >= 2 && r5 >= 1.5 && last.close > sma21 && n >= 60) {
      const rs = Math.round(clamp(
        0.35 * clamp((cur / 6) * 100) +
        0.25 * clamp((r5 / 12) * 100) +
        0.2 * clamp((spikeRatio / 3) * 100) +
        0.2 * (break20 ? 100 : 0),
      ));
      rising.push({
        symbol: q.symbol, name: q.name, sector: q.sector, price,
        changePct: q.changePct, streak: cur, bestStreak: longest,
        ret1: r2(q.changePct), ret3: r2(r3), ret5: r2(r5), ret20: r2(r20),
        rsi: r2(rsi14), volRatio: r2(spikeRatio), breakout: break20,
        aboveMeanPct: sma21 > 0 ? r2(((last.close - sma21) / sma21) * 100) : 0,
        atrPct: r2(atrPct), trend: ts.trend, riseScore: rs,
        realBars: realBars.length,
      });
    }

    /* --- upper circuit run (repeated halt days, straight from real daily closes) --- */
    if (realBars.length >= 5) {
      const limitAt = new Map();
      let circuitTotal = 0;
      let haltTotal = 0;
      let volSum = 0;
      let gainSum = 0;
      for (let i = 1; i < realBars.length; i++) {
        const b = realBars[i];
        const p = realBars[i - 1];
        if (!(p.close > 0)) continue;
        const ch = ((b.close - p.close) / p.close) * 100;
        if (ch < 9.4) continue;
        // A close-only restored bar has no real range, so it cannot confirm a halt.
        const halt = !b.provisional && b.close >= b.high - 0.011;
        circuitTotal += 1;
        if (halt) haltTotal += 1;
        gainSum += ch;
        volSum += b.volume || 0;
        limitAt.set(b.time, {
          time: b.time,
          pct: r2(ch),
          halt,
          provisional: !!b.provisional,
          volume: b.volume || 0,
        });
      }

      // Consecutive *confirmed* upper-circuit closes ending on the latest real bar.
      let run = 0;
      for (let i = realBars.length - 1; i >= 1; i--) {
        const d = limitAt.get(realBars[i].time);
        if (d && d.halt) run += 1;
        else break;
      }

      const days = [...limitAt.values()].sort((a, b) => a.time.localeCompare(b.time));
      const lastCircuit = days[days.length - 1]?.time ?? null;
      const lastIdx = lastCircuit ? realBars.findIndex((b) => String(b.time) === lastCircuit) : -1;
      const daysSinceLastCircuit = lastIdx >= 0 ? realBars.length - 1 - lastIdx : 999;
      const recent = daysSinceLastCircuit <= 5;
      const atLimit = q.changePct >= 9.4;
      // Show active streaks, or repeated historical circuits only if the last one is recent.
      if (run >= 1 || (circuitTotal >= 3 && recent)) {
        const runDays = days.slice(days.length - run);
        const rs = Math.round(clamp(
          0.5 * clamp((Math.max(run, atLimit ? 1 : 0) / 4) * 100) +
          0.28 * clamp((circuitTotal / 6) * 100) +
          0.22 * clamp((spikeRatio / 3) * 100),
        ));
        circuits.push({
          symbol: q.symbol, name: q.name, sector: q.sector, price,
          changePct: q.changePct, run, total: circuitTotal, haltTotal, atLimit,
          lastCircuit, lastCircuitHalt: days[days.length - 1]?.halt ?? false,
          daysSinceLastCircuit, recent,
          provisional: runDays.some((d) => d.provisional) || (days[days.length - 1]?.provisional ?? false),
          avgGainPct: circuitTotal ? r2(gainSum / circuitTotal) : 0,
          avgVolRatio: avg20 > 0 && circuitTotal ? r2(volSum / circuitTotal / avg20) : null,
          streak: cur, ret5: r2(r5), rsi: r2(rsi14), trend: ts.trend,
          circuitScore: rs, realBars: realBars.length,
          pattern: wavePattern(realBars.slice(-60), 4),
        });
      }
    }

  }
  halt.sort((a, b) => b.haltScore - a.haltScore || b.streak - a.streak || b.changePct - a.changePct);
  move.sort((a, b) => b.moveScore - a.moveScore || b.returnPct - a.returnPct || b.volumeRatio - a.volumeRatio);
  spikes.sort((a, b) => b.spikeScore - a.spikeScore || b.volRatio - a.volRatio || b.changePct - a.changePct);
  rising.sort((a, b) => b.riseScore - a.riseScore || b.streak - a.streak || b.ret5 - a.ret5);
  circuits.sort((a, b) => b.run - a.run || Number(b.recent) - Number(a.recent) || b.circuitScore - a.circuitScore || b.total - a.total || b.changePct - a.changePct);

  /* --- 3/5/8/10-day up-possible / low-down-risk rank (real daily history) --- */
  const horizons = [3, 5, 8, 10];
  const upRank = [];
  for (const q of allQuotes()) {
    const bars = realDaily(q.symbol).filter((b) => b && b.close > 0 && !b.provisional);
    if (bars.length < 25) continue;
    const closes = bars.map((b) => b.close);
    const n2 = closes.length;
    const lastClose = closes[n2 - 1];
    const dayVol = Number(q.volume) || 0;
    const avg20 = avgVol(bars.slice(-21, -1));
    const volRatio = avg20 > 0 ? dayVol / avg20 : 0;
    const rsiArr = rsi(closes, 14);
    const rsi14 = rsiArr[rsiArr.length - 1] ?? 50;
    const ts = trendState(closes);
    const ret5 = n2 > 6 ? ((lastClose - closes[n2 - 6]) / closes[n2 - 6]) * 100 : 0;
    const ret20 = n2 > 21 ? ((lastClose - closes[n2 - 21]) / closes[n2 - 21]) * 100 : 0;

    const byH = {};
    let ok = true;
    let samplesMin = Infinity;
    for (const h of horizons) {
      let total = 0, up = 0, down = 0;
      const start = Math.max(3, n2 - 80); // use available real history; recent windows matter most
      for (let i = start; i + h < n2; i++) {
        const entry = closes[i];
        if (!(entry > 0)) continue;
        total++;
        const exit = closes[i + h];
        // Symmetric definition: Up% and Down% both compare the close h sessions later
        // against entry, so the two percentages are directly comparable.
        if (exit > entry) up++;
        else if (exit < entry) down++;
      }
      const upPct = total ? Math.round((up / total) * 100) : null;
      const downPct = total ? Math.round((down / total) * 100) : null;
      byH[h] = { upPct, downPct, samples: total };
      samplesMin = Math.min(samplesMin, total);
      if (upPct == null || downPct == null || total < 8) ok = false;
    }
    if (!ok) continue;
    const avgUp = (byH[3].upPct + byH[5].upPct + byH[8].upPct + byH[10].upPct) / 4;
    const avgDown = (byH[3].downPct + byH[5].downPct + byH[8].downPct + byH[10].downPct) / 4;
    const maxDown = Math.max(byH[3].downPct, byH[5].downPct, byH[8].downPct, byH[10].downPct);
    const minUp = Math.min(byH[3].upPct, byH[5].upPct, byH[8].upPct, byH[10].upPct);
    // "কমার সম্ভাবনা কম / up হতে পারে" — low symmetric down-risk + robust up-chance
    // across all four horizons (calibrated for ~37 walk-forward real samples).
    const qualifies = maxDown <= 30 && minUp >= 55 && avgUp >= 60 && avgDown <= 30;
    const score = Math.round(clamp(
      0.45 * avgUp +
      0.35 * (100 - avgDown) +
      0.10 * clamp((volRatio / 2) * 100) +
      0.10 * (ts.trend === 'UPTREND' ? 100 : ts.trend === 'SIDEWAYS' ? 55 : 20)
    ));
    const confidence = samplesMin >= 40 ? 'High' : samplesMin >= 20 ? 'Medium' : 'Low';
    if (qualifies && (q.price ?? lastClose) > 0) {
      upRank.push({
        symbol: q.symbol, name: q.name, sector: q.sector,
        price: r2(q.price ?? lastClose), changePct: r2(q.changePct ?? 0),
        volume: dayVol, volRatio: r2(volRatio),
        rsi: r2(rsi14), trend: ts.trend, trendStrength: ts.strength,
        ret5: r2(ret5), ret20: r2(ret20),
        h3: byH[3], h5: byH[5], h8: byH[8], h10: byH[10],
        avgUpPct: r2(avgUp), avgDownPct: r2(avgDown), maxDownPct: maxDown,
        score, confidence, samples: samplesMin, realBars: bars.length,
      });
    }
  }
  upRank.sort((a, b) => b.score - a.score || a.avgDownPct - b.avgDownPct || b.avgUpPct - a.avgUpPct);

  const stats = realSetupStats(allQuotes().map((q) => q.symbol));

  return {
    window: w, circuitPct: CIRCUIT, generatedAt: Date.now(),
    halt: halt.slice(0, cap).map((r, i) => ({ ...r, rank: i + 1 })),
    move: move.slice(0, cap).map((r, i) => ({ ...r, rank: i + 1 })),
    volumeSpike: spikes.slice(0, cap).map((r, i) => ({ ...r, rank: i + 1 })),
    rising: rising.slice(0, cap).map((r, i) => ({ ...r, rank: i + 1 })),
    upperCircuit: circuits.slice(0, cap).map((r, i) => ({ ...r, rank: i + 1 })),
    upRank: upRank.slice(0, cap).map((r, i) => ({ ...r, rank: i + 1 })),
    stats,
  };
}
