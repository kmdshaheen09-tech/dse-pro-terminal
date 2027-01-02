import{e as n}from"./index-BkV6D6lv.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const o=n("ExternalLink",[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"M10 14 21 3",key:"gplh6r"}],["path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",key:"a6xqqp"}]]),s=[{id:"viprasol",shortTitle:"Viprasol Quantum X-Ray",title:"Viprasol Quantum Market X-Ray",author:"Viprasol",url:"https://www.tradingview.com/script/u0igi8zn-Viprasol-Quantum-Market-X-Ray/",description:`OVERVIEW
Viprasol Quantum Market X-Ray reads price behaviour from candles and draws it in layers: liquidity levels at confirmed swings and sweeps of those levels, failed breakouts (traps), pressure bands built from candle pressure, displacement candles and the zones they leave, single-candle patterns (forensics), untraded gaps (vacuums), exhaustion clouds, and ranked nearby price targets. A dashboard sums these up as evidence for each side, market conditions, MTF overview and key levels.

KEY LAYERS (Pine spec)
- Liquidity Intelligence: confirmed swing pivots (no future leakage), BSL/SSL levels, equal-high/low clustering (ATR tolerance), touch/strength, active vs swept history.
- Liquidity Sweep Detector: wick penetration beyond level with close back inside; minimum penetration/strength filters; sweep footprint markers.
- Smart Money Traps: range breakout that fails to hold within failure window.
- Market Pressure Waves: EMA-smoothed bull/bear pressure from body/wick/close-position/range/momentum/relative-volume; wave mid (EMA hl2) with bull/bear amplitude bands; pressure reversal state.
- Displacement Energy: high-body ATR/close-position/volume displacement score, energy decay, directional markers.
- Candle Forensics: rejection, wick imbalance, absorption-like, failed auction proxy, momentum exhaustion, strong candles.
- Liquidity Vacuum: large range corridor with low historical overlap.
- Exhaustion Clouds: score from extension, pressure weakening, wick dominance, volume/body absorption.
- Price Gravity Engine: nearest unswept liquidity/displacement targets ranked by distance/strength.

LIMITATIONS / APP MAPPING
- TV boxes/labels/table/polylines/dashboard/MTF request.security UI এই অ্যাপে সরাসরি আঁকা হয় না; core calculation faithful রেখে markers/series/summary rows-এ দেখানো হয়েছে।
- Volume না থাকলে relative-volume নির্ভর অংশ neutral হিসেবে ধরা হয় (Pine-র N/A আচরণের সমতুল্য)।
- এটি বিশ্লেষণ/শিক্ষামূলক টুল; কোনো গ্যারান্টি নয়।`},{id:"trendduration",shortTitle:"Trend Duration Forecast",title:"Trend Duration Forecast [ChartPrime]",author:"ChartPrime",url:"https://www.tradingview.com/script/L3SJFfAQ-Trend-Duration-Forecast-ChartPrime/",description:`⯁ OVERVIEW
The Trend Duration Forecast [ChartPrime] indicator is designed to estimate the probable lifespan of a bullish or bearish trend. Using a Hull Moving Average (HMA) to detect directional shifts, it tracks the duration of each historical trend and calculates an average to forecast how long the current trend is statistically likely to continue. This allows traders to visualize both real-time trend strength and potential exhaustion zones with exceptional clarity.

⯁ KEY FEATURES
- Dynamic Trend Detection: Utilizes the Hull Moving Average to identify when price transitions into a new uptrend or downtrend.
- Trend Duration Counting: Measures the number of bars in each completed bullish and bearish phase to understand trend persistence.
- Forecast Projection: Automatically projects an estimated trend continuation line based on the average length of recent trends.
- Real-Time Updates: Continuously updates the “Real Length” label as the trend develops.
- Historical Data Table: Displays previous trend durations for both bullish and bearish cycles, along with their averages.
- Adaptive Sampling: Uses a customizable sample size to smooth out volatility in the forecast and provide statistically meaningful projections.
- Color-Based Clarity: Highlights uptrends in green and downtrends in orange for instant visual interpretation.

⯁ USAGE
- Use the Trend Detection Sensitivity setting to control how fast or slow the indicator reacts to trend changes — lower values increase responsiveness, while higher values smooth out noise.
- Compare the Real Length of the ongoing trend with the Probable Length forecast to estimate whether the move is nearing exhaustion.
- Observe the historical duration table to understand the average lifespan of trends in the current market structure.
- Use the color-coded HMA line and projection arrows to identify when momentum strength is fading and prepare for possible reversals.
- Ideal for swing or trend-following strategies where trend longevity is crucial to managing entries and exits effectively.

⯁ CONCLUSION
The Trend Duration Forecast [ChartPrime] gives traders a quantitative edge by combining real-time trend tracking with statistical forecasting. It helps identify not only when a new trend begins, but also how long it’s likely to persist based on past market behavior. This indicator enhances timing precision for both entries and exits, supporting smarter trend-following decisions with clear, data-driven insights.`},{id:"zeroloop4in1",shortTitle:"Zero-Loop 4-in-1 Confluence",title:"Zero-Loop 4-in-1 Confluence Suite [Pineify]",author:"Pineify",url:"https://www.tradingview.com/script/lwKuQYuA-Zero-Loop-4-in-1-Confluence-Suite-Pineify/",description:`Overview
Zero-Loop 4-in-1 Confluence Suite combines four commonly paired technical modules — a Dual EMA trend ribbon, Bollinger Bands with Keltner squeeze detection, an ATR trailing structure line, and an RSI + relative volume confluence filter — inside one Pine Script v6 indicator slot, complete with a compact corner status HUD and five built-in alert conditions.

Problem Definition
Traders on TradingView's Basic plan are limited to two indicator slots per chart and a 0.5-second historical calculation limit (RE10110). Stacking four standalone studies exceeds the Basic slot limit, while many all-in-one scripts rely on historical for-loops or per-bar table redraws that trigger runtime timeouts or repainting signals on lower timeframes.

Design Rationale
- Strict O(1) per-bar architecture: Every calculation uses native vectorized ta.* functions evaluated unconditionally in global scope with zero loops, keeping historical execution fast enough for Basic accounts.
- Bar-close confirmation by default: Signal triangles fire only on confirmed bar closes (barstate.isconfirmed) and only on fresh transitions into the chosen confluence score, avoiding intrabar flickering and repetitive clutter.
- Last-bar HUD rendering: The 2x6 status table updates strictly on barstate.islast instead of redrawing on every historical candle.
- Minimal resource footprint: Uses 11 of 64 plot outputs and 0 manual drawing slots, leaving room for additional studies or overlays.

How It Works
- Module 1 (Dual EMA Ribbon): Tracks trend direction via Fast EMA (default 21) and Slow EMA (default 55) with an optional bull/bear ribbon cloud.
- Module 2 (Bollinger Bands + Squeeze): Plots Bollinger Bands (20, 2.0) and highlights volatility compression whenever the Bollinger envelope contracts inside a Keltner Channel (20, 1.5x ATR).
- Module 3 (ATR Trailing Structure): Uses an O(1) ATR trailing support/resistance line (period 10, multiplier 3.0) with clean line-break color flips.
- Module 4 (Momentum & Volume Confluence): Scores bullish and bearish alignment from 0 to 4 across EMA trend, ATR structure, RSI threshold (52/48), and relative volume participation (Volume / 20-bar SMA). Plots a signal marker when alignment reaches the configured minimum score (default 3/4).
- Alerts: Exposes five alertcondition() triggers — Bullish Confluence Signal, Bearish Confluence Signal, BB Squeeze Release, ATR Trailing Flip, and EMA Ribbon Cross.

How to Use
1. Add the indicator to a liquid chart (for example BTCUSDT, SPY, or NVDA on 15m or 1H) so it uses only one indicator slot.
2. Read the top-right HUD for live trend bias, ATR trailing level, squeeze status, RSI reading, and relative volume.
3. Adjust Minimum Confluence Score (3/4 by default; raise to 4/4 for stricter filtering or lower to 2/4 for earlier entries).
4. Toggle individual visual layers off in Settings to keep the chart uncluttered while keeping confluence scoring intact.

Inputs & Customization
- 1. Trend Ribbon: Fast/Slow EMA lengths and ribbon cloud toggle.
- 2. Volatility Channel: Shared BB/KC length, BB standard deviation multiplier, and Keltner squeeze multiplier.
- 3. ATR Trailing Structure: ATR lookback period and distance multiplier.
- 4. Momentum & Confluence Signals: RSI length and bull/bear thresholds, relative volume threshold, minimum confluence score (1-4), and confirmed-bar-only switch.
- 5. Status HUD Table: Visibility switch and corner placement (Top Right, Bottom Right, Top Left, Bottom Left).

Limitations & Notes
- Consolidating four modules into one script saves chart slots, not account entitlements: TradingView's script sandbox limits (64 plots, 0.5s Basic runtime, alert counts) still apply.
- On instruments without volume data (such as certain FX CFDs or indices), the relative volume filter passes automatically and displays N/A in the HUD.
- Confluence markers summarize historical and current indicator alignment and do not forecast future price action or constitute financial advice.`},{id:"kalman",shortTitle:"Kalman Sentinel",title:"Kalman SuperTrend Sentinel [WillyAlgoTrader]",author:"WillyAlgoTrader",url:"https://www.tradingview.com/script/HwjhOMQX-Kalman-SuperTrend-Sentinel-WillyAlgoTrader/",description:`🛡️ Kalman SuperTrend Sentinel is an overlay trend-following indicator that rebuilds the classic SuperTrend around a two-state Kalman filter (level + slope), a spike-resistant volatility estimate, a variance-ratio regime detector and a forward-looking forecast — then turns every confirmed flip into a fully managed trade with stop, three targets, break-even and statistics.The core insight: a SuperTrend fails in three predictable ways. Its center (HL2) lags on steady trends, its ATR band balloons after a single shock bar, and it keeps flipping back and forth when the market is mean-reverting. Each of these failures has a statistical fix — a slope-aware filter, a robust variance estimate and a regime test — and when they share one state model, the same numbers that draw the trail also tell you when to trust it, when it is about to break and when a move is running ahead of itself.Works on any market with price data — crypto, forex, stocks, indices, futures — and on any timeframe.🧩 WHY THESE COMPONENTS WORK TOGETHERA standard SuperTrend answers only one question: is price above or below a volatility band? It cannot tell a one-bar spike from a real breakout, it cannot tell a trending market from a choppy one, and it gives no warning before it flips. Adding a separate moving average, a separate ATR filter and a separate chop indicator does not solve this, because each tool measures noise differently and their thresholds never agree.This indicator runs everything from one shared model:Robust one-bar σ → Kalman level + slope (spike-weighted) → SuperTrend bands around the Kalman baseline → Variance-ratio regime → Composite score + entry filters → Trade engine → Kalman forecast with Break / Exhaustion edgesThe robust σ sets the measurement noise of the Kalman filter, the width of the SuperTrend band and the unit of every threshold, so all parts speak the same language. The Kalman filter supplies a baseline that does not lag on steady trends and a slope that becomes the trend-strength reading. The spike detector down-weights shock bars inside the filter and holds SuperTrend flips on those bars. The regime test decides whether a flip is worth trading. The filter's own uncertainty (its covariance matrix) produces the forecast range, so the forecast edges are not arbitrary lines but the model's honest estimate of where price should be.Without the robust σ, one gap would widen the band and distort every threshold. Without the slope state, the baseline would lag like an EMA. Without the regime test, the trail would whipsaw through every range. Without the forecast, you would only learn that the trend broke after the flip.🔍 WHAT MAKES IT ORIGINAL1️⃣ Robust one-bar volatility (σ) — spikes cannot inflate it.Volatility is measured from one-bar changes of the source, not from the true range, and each squared change is clipped before it enters the average: — d = source − source[1] — σ² = EMA(min(d², c² × σ²[prev])), with c = Spike Threshold (default 4.0) — Fast window: Volatility Window (default 20). Slow baseline: Baseline Volatility Window (default 100) — Seed: median of the first 10 squared changes / 0.455 (the median of a squared normal variable), so an opening gap cannot poison the estimateWhy this matters: a single 10σ bar moves an ATR-based band for many bars. Here it moves σ by at most a bounded step, so the trail width reflects the market, not the outlier.2️⃣ Kalman level + slope filter — no EMA lag on a steady trend.The baseline is a local linear trend model with state [level, slope]: — Prediction: level = level + slope, slope = slope; P = F × P × Fᵀ + Q — Measurement noise R = σ² (from 1️⃣) — Process noise Q = R × q × [[1/3, 1/2], [1/2, 1]], with q = α^4 / 4 and α = 2 / (Smoothing Length + 1) — This calibration puts the steady-state level gain at α, so a Smoothing Length of 20 responds like a 20-period EMA — but because slope is part of the state, the baseline tracks a straight-line trend without the EMA's constant lagWhy this matters: the same filter gives a smooth baseline, a slope for trend strength and a covariance matrix for the forecast (8️⃣).3️⃣ Spike weighting and level-shift acceptance inside the filter. — Spike: |d| / σ > Spike Threshold (default 4.0). The bar's weight drops to w = threshold / |z|, i.e. its measurement noise becomes R / w, so the filter takes only part of the shock — Level shift: if price holds at least half of the jump for Level Shift Confirmation bars (default 3), the jump is accepted as real: P(level) += innovation² and P(slope) += 0.25 × innovation², and the baseline catches up within a couple of bars — If price gives back more than half of the jump first, the move stays classified as a spike; the reverting bar is not treated as a new jumpWhy this matters: a lone spike barely moves the baseline, while a genuine gap is absorbed quickly instead of being smoothed in over dozens of bars.4️⃣ SuperTrend rebuilt on the Kalman baseline — with spike-proof flips. — Raw bands: baseline ± Band Factor × σ — The active band ratchets only in the trend direction (lower band only rises in an uptrend, upper band only falls in a downtrend); the inactive band always tracks its raw value — Flip: the source closes beyond the active band — Spike-Proof Flips (default on): a close beyond the band on a spike bar does not flip at once; the flip waits for the next close. Because the inactive band is never reset by that bar, a real breakout is confirmed one bar later and a lone spike that reverts never flips the trailPresets (Smoothing Length / Band Factor): Conservative 30 / 4.0σ, Default 20 / 3.0σ, Aggressive 14 / 2.5σ, Scalping 10 / 2.0σ, Custom. On simulated random-walk data the Default preset flips about as often as a classic SuperTrend (10, 3 × ATR).5️⃣ Trend strength as an N-invariant z-score. — z = slope × sqrt(Smoothing Length) / σ — It compares the projected move over the smoothing window with a random walk of the same length, so the same reading means the same thing on any length and any symbol (on a random walk |z| stays below about 1.4 most of the time) — Used for the dashboard and for the optional Counter-Slope Limit filter: a flip is skipped only when the slope still points strongly against it (z below −limit in the flip direction). The slope normally lags the old direction at a flip, so a positive slope is never required6️⃣ Variance-ratio regime detector — Trend / Mixed / Chop. — k = max(2, Smoothing Length / 2) — VR = EMA((source − source[k])² / k) / EMA(d²), window Regime Window (default 100) — VR > 1 means moves extend (trending); VR < 1 means moves revert (choppy) — Trend: VR > 1.2 (ends below 1.1). Chop: VR < Chop Threshold (default 0.8, ends 0.1 higher). Otherwise Mixed — Block Entries in Chop (default on) skips new entries from flat while the regime is Chop; the trail is drawn paler there and an optional gray background marks itWhy this matters: chop is exactly where a SuperTrend loses — it buys the top of each oscillation and sells the bottom. A variance ratio detects that mean-reverting behaviour directly instead of guessing it from an oscillator.7️⃣ Volatility regime and composite score. — Volatility ratio = σ(fast) / σ(baseline). Expansion above 1.3, Compression below 0.8; each regime ends halfway back to 1.0 so it does not flicker. Block Entries in Volatility Expansion (default on) skips new entries right after a shock — Score (0–100) = Efficiency + Volatility + Thrust: — 🧭 Efficiency (0–40): 40 × min(1, ER / 0.6), where ER = |source − source[N]| / sum(|d|) over the smoothing length — 📊 Volatility (0–30): 30 in Compression, 20 in Normal, 5 in Expansion — 🚀 Thrust (0–30): 30 × min(1, max(0, margin) / 1.5), where margin = how far the close is beyond the band it just broke, in σ — Min Score (default 0 = off) can skip weak flips. The breakdown is shown in every BUY / SELL tooltip8️⃣ Kalman forecast whisker — the model's own uncertainty, projected forward.From the last bar, the filter projects h bars ahead: — center(h) = level + h × slope — σ(h) = 1.3 × sqrt(P00 + 2h × P01 + h² × P11 + h × σ²) — The first three terms are the level and slope uncertainty from the covariance matrix; h × σ² is the random-walk spread; the factor 1.3 was calibrated so that on simulated data about two thirds of prices land inside ±1σ(h)Drawn as a dashed projection path ending in a ±σ error bar with a price tag (Whisker style, default 20 bars / 1σ). Lines and Cone styles are available.9️⃣ Break and Exhaustion edges — early warnings on the forecast. — ⚠ Break: a short orange tick at Edge Horizon bars ahead (default 5), Break Edge σ (default 0.75) against the trend. A close beyond it means the trend scenario is failing before the SuperTrend flips: tighten the stop or skip new entries in the trend direction. If the SuperTrend line is nearer, the tick sits on the line — ◎ Exhaustion: the end of the whisker in the trend direction. A close beyond it means the move is running faster than the model expects — a common place to take partial profit — The far end against the trend is shown as a plain price, because by then the SuperTrend has usually already flipped — Optional history marks (off by default) apply the same test bar by bar against the forecast made Edge Horizon bars earlier, one mark per excursionThe Break edge sits close to price on purpose: a 20-bar band is usually wider than the trail itself, so only a near-term edge can warn before the flip.🔟 Pullback re-entry marks.A ↻ mark appears inside a trend when three conditions happen in order: — price first extends at least 1σ beyond the Kalman baseline — then pulls back into the zone between the baseline and the SuperTrend line without flipping it — then closes back beyond the baseline and beyond the previous bar's extremeMarks are not shown in Chop and only appear when there is no open position in that direction. They are informational — the trade engine does not trade them.1️⃣1️⃣ Integrated trade engine with full lifecycle. — Every confirmed flip opens a market trade; an opposite flip reverses the trade. Filters gate only new entries from flat — a reversal of an open trade is never blocked — SL Mode: ATR (default; SL Multiplier × ATR), SuperTrend (stop at the trail, minimum 0.5 × ATR — trades usually end by reversal, the classic SuperTrend behaviour) or Wick-Anchored (beyond the signal-bar wick + 0.25 × ATR, minimum 0.5 × ATR) — Targets from the actual stop distance: TP1 / TP2 / TP3 = 1R / 2R / 3R (Balanced), with Conservative, Aggressive, Scalping and Custom presets — Break-Even After TP1 (default on); optional Trail Stop with SuperTrend (tightens only, effective from the next bar) — Closure paths: SL, break-even stop, TP3, reversal. TP1 and TP2 are registered without closing — Session filter (London, New York, London + New York, Asia, Custom with time zone) and Skip Weekends for entries from flat⚙️ HOW IT WORKS — CALCULATION FLOWStep 1 — Robust σ: the one-bar change is tested against the current σ (spike test), then clipped and folded into the fast and baseline σ.Step 2 — Kalman update: the filter predicts level and slope, weights the bar (spike or normal), accepts a level shift if a jump has held, and updates the state and covariance.Step 3 — SuperTrend: raw bands are placed around the new baseline at ± Band Factor × σ, the active band ratchets, and the trend flips on a close beyond it unless the bar is a spike.Step 4 — Regimes and score: the variance ratio, volatility ratio, trend z-score, efficiency and breakout margin are computed and combined into the 0–100 score.Step 5 — Trade management: on confirmed bars the open trade checks TP3 → TP2 → TP1 → stop, moves the stop to break-even after TP1 and, if enabled, trails it with the SuperTrend line.Step 6 — Signals: a flip on a closed bar becomes a BUY / SELL if it reverses an open trade, or if the engine is flat and all enabled filters pass.Step 7 — Entries: the stop is placed by the selected SL Mode, targets are derived from the actual risk, and the levels are fixed for the life of the trade.Step 8 — Context marks: pullback, spike, level-shift and optional history edge marks are evaluated on the closed bar.Step 9 — Forecast: on the last bar the projection path, ±σ whisker, Break tick and Exhaustion tag are redrawn.Step 10 — Dashboard and alerts: the table is rebuilt on the last bar and alerts fire in the order management → closures → reversal → entries → info.📖 HOW TO USE🎯 Quick start: 1. Add the indicator to any chart; leave Signal Preset on Default for a first look 2. Check the dashboard row Preset to see the Smoothing Length and Band Factor actually in use 3. Pick an SL Mode: ATR for short, target-driven trades; SuperTrend if you want to stay in the trend until the line flips 4. Keep Block Entries in Chop on; add the Session Filter on intraday charts if you only trade active hours 5. Create one alert with "Any alert() function call" to receive every event; enable Webhook JSON Format for automation👁️ Reading the chart: — 🟢 / 🔴 Stepped line: the SuperTrend trail — below price in an uptrend, above in a downtrend; paler in Chop — Thin gray line: the Kalman baseline; the soft fill between it and the trail shows the trend zone — Dot at the start of a segment: the flip bar — ▲ BUY / ▼ SELL: a trade was opened; hover for score breakdown, strength, volatility, trail and SL | TP1 — ↻: pullback re-entry candidate (not traded) — Small dot above / below a bar: a spike that was down-weighted; diamond: an accepted level shift — Dashed path + whisker on the right: the Kalman forecast with its price and ±σ range — ⚠ Break tick: the near-term level whose breach warns that the trend is failing — ◎ Exhaustion tag: the far end with the trend — a stretched move — Entry / SL / TP lines with filled price labels: the active trade; TP lines turn solid teal when hit, the SL line dims at break-even — Optional backgrounds: gray = Chop, amber / blue = volatility expansion / compression, faint blue = selected session📊 Dashboard fields: — Header: trend direction, colored by trend — Market: Trend, Timeframe, Signal (position), Last Signal (side · score · bars ago), Session (open / closed / off) — Kalman: Preset (active values), SuperTrend (level and distance in %), Trend Strength (z), Score with breakdown, Volatility (regime and ratio), Regime (Trend / Mixed / Chop with VR), Forecast (+N bars: price ± σ), Last Spike, Last Level Shift — Trade: Entry, SL (BE @ / Trail @ when moved), TP1–TP3 (✓ when hit), R:R, SL Dist — or "Flat · waiting for signal" — Stats: Trades, Wins, Losses, Win Rate with gauge, Form (last 10 trades) for 24 Hours, 30 Days or All-Time — Footer: short name and version🔧 Tuning guide: — Too many flips in sideways markets: switch to the Conservative preset, raise the Band Factor (Custom), or lower the Chop Threshold to 0.85 so more chop is detected — Entries come too late: use the Aggressive preset or lower the Smoothing Length (Custom) — Stops are hit before the trend develops: use SL Mode SuperTrend or a wider Risk Preset — Gaps distort the trail: lower Level Shift Confirmation to 2 so real gaps are accepted faster — Too many ↻ or ⚠ marks: raise Break Edge (Advanced) or turn the marks off; the forecast tags stay — Custom fields seem to do nothing: they only apply when the matching preset is set to Custom⚙️ KEY SETTINGS REFERENCE⚙️ Main Settings: — Source (default Close): the series the filter tracks and the trail flips on — Signal Preset (default Default): Smoothing Length / Band Factor = 30 / 4.0, 20 / 3.0, 14 / 2.5, 10 / 2.0 or Custom — Smoothing Length (Custom) (default 21): EMA-equivalent responsiveness of the baseline; used only with Custom — Band Factor ×σ (Custom) (default 2.0): trail distance from the baseline; used only with Custom — Spike-Proof Flips (default on): a flip on a spike bar waits for the next close🎨 Visual Settings: — Theme (default Auto), Show SuperTrend Line (on), Show Kalman Baseline (on), Show Trend Fill (on), Show Buy/Sell Labels (on), Show Spike Markers (on), Show Pullback Marks (on) — Show Forecast Edge Marks on History (default off) — Show Forecast (on) with Bars (20) and Width σ (1.0); Forecast Style (Whisker / Lines / Cone); Label Forecast Edges (on) — Show Chop Background, Show Volatility Background, Show Session Background, Color Candles (all off) — Signal Label Size and SL/TP & Level Label Size (Small), Show Watermark (on)🔍 Filters (new entries from flat only): — Block Entries in Chop (default on) with Chop Threshold (VR) (0.8) — Block Entries in Volatility Expansion (default on) with Expansion Threshold (1.3) and Compression Threshold (0.8) — Counter-Slope Limit (z) (default 0 = off) — Min Score (default 0 = off) — Session Filter (off) with Session (London + New York), Custom Window (0900-1700), Custom Time Zone (Exchange) — Skip Weekends (off)🛡️ Risk Management: — SL Mode (default ATR): SuperTrend / Wick-Anchored / ATR — Risk Preset (default Balanced): SL 1.5 × ATR, TP 1R / 2R / 3R; Conservative 2.5 × ATR, 1R / 2R / 4R; Aggressive 1.0 × ATR, 1.5R / 2.5R / 4R; Scalping 0.8 × ATR, 0.8R / 1.5R / 2R; Custom — ATR Length (default 13); SL Multiplier (1.5) and TP1 / TP2 / TP3 (1 / 2 / 3) apply only with Custom — Break-Even After TP1 (on), Trail Stop with SuperTrend (off) — Show SL/TP Lines, Show SL/TP Labels, Show % Distance on Labels (all on); line styles Entry Dotted, SL Solid, TP Dashed📊 Dashboard: — Show Dashboard (on), Dashboard Position (Top Right), Dashboard Font Size (Small) — Section toggles: Market, Kalman, Trade, Stats (all on) — Win Rate Period (default All-Time): 24 Hours / 30 Days / All-Time🔧 Advanced: — Volatility Window (20), Baseline Volatility Window (100), Spike Threshold (4.0σ) — Regime Window (100) — Edge Horizon (5 bars), Break Edge (0.75σ), Exhaustion Edge (1.5σ, history marks) — Level Shift Confirmation (3 bars)🔔 ALERTSTrade events (fire in this order on a bar): — 🛡️ BREAK-EVEN — stop moved to entry (JSON event be, action move_sl) — 🔒 TRAIL STOP — stop tightened by the SuperTrend (event trail, action move_sl) — 🎯 TP1 HIT / 🎯🎯 TP2 HIT — level and entry (events tp1 / tp2, action tp) — 🏆 TP3 HIT — trade closed as a win (event tp3, action close) — 🛑 SL HIT / 🛡️ BE STOP-OUT / 🔒 TRAIL STOP-OUT — level, entry, win / loss (events sl / be_stop, action close) — 🔄 REVERSAL — closed side, new side, win / loss (event reversal, action close) — 🟢 LONG / 🔴 SHORT — entry, SL, TP1–TP3, R:R, score, strength, volatility ratio, trail (event entry, action buy / sell)Informational (off by default): — ▲ BULL FLIP / ▼ BEAR FLIP — the trail flipped but a filter blocked the entry — ◆ LEVEL SHIFT — a jump was accepted by the baseline — ↻ PULLBACK LONG / SHORT — re-entry candidate — ⚠ SCENARIO BREAK / ◎ EXHAUSTION — forecast edge crossed (history-mark rules) — ⚡ VOL EXPANSION / 💤 VOL COMPRESSION — volatility regime changeAll alerts are sent once per bar close. Webhook JSON Format switches every alert to one JSON schema with the common fields event, action, side, id, ticker, tf, time and price; numbers never contain NaN. One trade keeps the same id in all of its events.⚠️ IMPORTANT NOTES — 🚫 No repainting of signals. BUY / SELL, trade events, pullback, spike, level-shift and edge marks are all evaluated on confirmed bars (barstate.isconfirmed), and every alert uses once-per-bar-close. No higher-timeframe data and no future bars are used. As with any live indicator, the trail, baseline and forecast on the still-open bar update with each tick until the bar closes; the forecast is a projection that is redrawn on the last bar by design. — 📐 The statistics are bar-based: a trade counts as a win once TP1 is touched, intrabar TP / SL conflicts are resolved in favour of TP, and commissions, spread and slippage are not included. All statistics reset when the chart reloads. They are not a backtest — past behaviour does not guarantee future results. — 📐 The forecast range, regime thresholds and preset flip rates were calibrated on simulated price data. Real markets have fatter tails and changing regimes, so coverage and filter behaviour will differ by instrument. — ⚖️ Filters only gate new entries from flat. An open trade is always managed and a reversal always passes, so a position is never left facing the trail. — ⚖️ Pullback marks and forecast edges are informational; the trade engine does not trade them. — 🛠️ This is a trend-analysis and trade-management tool, not an automated trading bot. It provides a filtered SuperTrend, regime context, forecast warnings and structured trade levels — trade decisions remain yours. — 🌐 Works on all markets and timeframes with price data. The session filter is ignored on daily and higher timeframes. — 🔖 Description matches script version v5.3.2.`},{id:"alphax",shortTitle:"AlphaX Swing Architect",title:"[ A L P H A X ] Swing Architect Predictive Swing Mapping",author:"AlphaX-Trade",url:"https://www.tradingview.com/script/cxTiOA9V-A-L-P-H-A-X-Swing-Architect-Predictive-Swing-Mapping/",description:`AlphaX Swing Architect – Predictive Swing Mapping, Fibonacci Target Projection & Exhaustion DetectionAlphaX Swing Architect is a professional-grade swing analysis and projection system built on a proprietary multi-factor swing engine. It detects completed swing highs and lows, measures their historical characteristics, and projects where the next swing is statistically likely to terminate — using Fibonacci-scaled target zones, time-based duration estimates, and real-time exhaustion tracking. Designed for swing traders and intraday position traders on XAUUSD, indices, forex, and crypto.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━🔬 The Swing Engine — How It WorksAt the core of AlphaX Swing Architect is a dynamic swing detection system that identifies confirmed swing highs and swing lows using adaptive highest/lowest scanning across a configurable lookback window. Unlike simple pivot detection, this engine waits for structural confirmation — a swing high is only registered when price breaks below a new high after establishing it, and a swing low is only registered when price breaks above a new low after establishing it.Once a swing completes, the engine measures three critical properties:[]Swing Size — The percentage move from swing high to swing low (or vice versa)[]Swing Duration — How many bars the swing took to completeSwing Velocity — The speed of the move (percentage per bar)These measurements are stored in a rolling historical buffer (configurable from 3 to 25 samples). The engine then uses this history to project where and when the current swing is likely to end.Three projection methods are available:[]Average — Balanced projection using the arithmetic mean of all samples[]Median — Outlier-resistant projection using the middle valueWeighted — Recency-biased projection where recent swings carry more influence than older onesThe Weighted method adapts fastest to changing market conditions — ideal for instruments that alternate between calm and volatile phases.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━📊 Six Analysis LayersAlphaX Swing Architect combines six independent analysis layers into a single cohesive system:1 ─ Swing Zones (Shaded Boxes)Shaded boxes mark the confirmed swing high and swing low levels. Each box extends forward to the projection offset and displays:[]The exact price level of the swing point[]Volume data — Buy volume sum at swing lows, Sell volume sum at swing highsDirectional arrows — ▲ for support zones (swing lows), ▼ for resistance zones (swing highs)The boxes are expanded vertically using ATR-based padding so the text sits clearly inside the zone without overlapping with price action. Box colors follow the AlphaX theme — green for bullish swing lows (support), red for bearish swing highs (resistance).━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━2 ─ Swing Leg LinesSolid colored lines connecting swing highs to swing lows — green for bullish legs, red for bearish legsEach completed swing leg is drawn as a solid line connecting the swing high to the swing low. This provides immediate visual context for the market's structural rhythm.[]Green lines — Bullish swing legs (price moved from low to high)[]Red lines — Bearish swing legs (price moved from high to low)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━3 ─ Fibonacci Target ProjectionThis is the primary predictive feature. Based on the historical average swing size, four target levels are projected forward:[]0.618 Level (Teal) — Conservative target. The minimum expected move if the swing follows historical patterns. Ideal for partial profit taking.[]1.000 Level (Green/Red) — The full projected move based on historical average. This is the primary target — the dashed projection line terminates here.[]1.272 Level (Orange) — Extended target. Reached during momentum continuation moves. Indicates the swing is stronger than average.[]1.618 Level (Red) — Extreme target. Reached during blow-off tops or capitulation sell-offs. Indicates exceptional momentum — also a high-probability exhaustion zone.Each level is displayed as a short horizontal marker with a label showing the Fibonacci ratio. The main projection line (dashed) connects the last swing point to the 1.000 target level and shows both the projected percentage move and the target price.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━4 ─ Time ProjectionVertical dotted line showing the estimated number of bars until swing completionUsing the weighted average of historical swing durations, the engine projects how many bars the current swing is expected to last. This appears as a vertical dotted line at the estimated completion point.[]Helps traders anticipate when a reversal might occur, not just at what price[]Particularly useful for time-based strategies and options trading where timing matters as much as directionCan be toggled on/off independently━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━5 ─ Exhaustion Detection SystemOrange warning label appearing when the current swing reaches the configurable threshold of the projected averageThe exhaustion engine continuously tracks the current swing's progress as a percentage of the projected average swing size. When the current move reaches the configurable threshold (default 85%), a warning fires.[]⚠ Exhaustion Warning — Appears on the chart showing current progress vs projected target (e.g., "⚠ 2.1% / 2.5%")[]This is the highest probability reversal zone — historical data suggests the swing is running out of steam[]The warning does not guarantee reversal but indicates that statistically, most swings of this instrument have completed by this point[]Configurable threshold allows aggressive (70%) or conservative (100%) detection━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━6 ─ Confidence-Scored Reversal SignalsWhen the exhaustion system detects that a swing has reached its projected completion zone, the signal engine evaluates multiple confluence factors before generating an entry signal.[]▲ Green Label (Bull Signal) — Dark text on green background. Fires when a bearish swing reaches exhaustion and a bullish reversal candle confirms.[]▼ Red Label (Bear Signal) — White text on red background. Fires when a bullish swing reaches exhaustion and a bearish reversal candle confirms.Each signal is classified into tiers based on confidence score:[]S-Tier (75%+) — Highest probability. Strong trend alignment, high consistency, volume confirmation, deep exhaustion.[]A-Tier (55–74%) — High probability. Most factors aligned but one or two may be neutral.B-Tier (35–54%) — Moderate probability. Basic conditions met but some factors are weak.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━🧠 Multi-Factor Confidence ScoringEvery reversal signal is scored by a real-time confidence engine that evaluates six independent factors:Trend Alignment (up to 25 points)[]HH/HL structure detected → bullish signal scores maximum[]LH/LL structure detected → bearish signal scores maximum[]Neutral structure → reduced score[]Counter-trend signal → zero points (strongest filter)Exhaustion Depth (up to 20 points)[]Current swing has reached or exceeded the projected average size[]Only fires when exhaustion warning is activeHistorical Consistency (up to 20 points)[]Measures how consistent historical swing sizes have been using statistical coefficient of variation[]Higher consistency → more reliable projections → higher scoreErratic swing sizes → lower score → projections less trustworthyVolume Confirmation (up to 15 points)[]Volume delta within the current swing leg[]Bullish signals score higher when sell volume dominates (selling exhaustion)Bearish signals score higher when buy volume dominates (buying exhaustion)Sufficient History (up to 10 points)[]Full sample buffer filled → maximum score[]Partial buffer → reduced scorePrevents signals from firing before enough data existsZone Proximity (up to 10 points)[]How close price is to the projected target level[]At or beyond target → maximum scoreStill far from target → reduced score━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━📐 Trend Structure AnalysisThe engine analyzes the sequence of swing highs and swing lows to determine the market's structural trend:[]UPTREND — Higher highs and higher lows dominate recent swing history. Bullish signals carry maximum confidence. Bearish signals are penalized.[]DOWNTREND — Lower highs and lower lows dominate. Bearish signals carry maximum confidence. Bullish signals are penalized.NEUTRAL — Mixed structure. Both signal types receive moderate baseline scores.The trend strength percentage shows how dominant the pattern is across the lookback window (configurable from 2 to 10 swings).━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━📊 Volume Delta AnalysisWithin each active swing leg, the engine separates volume into bullish (close > open) and bearish (close < open) components:[]Buy Volume Sum — Total volume on bullish candles within the leg[]Sell Volume Sum — Total volume on bearish candles within the leg[]Delta Volume — Buy minus Sell — shows net buying or selling pressure[]Volume Ratio — Delta as a percentage of total — shows conviction strengthThis data is displayed both on the swing zone boxes and in the dashboard.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━📐 Dashboard IntelligenceA comprehensive AlphaX-branded dashboard provides real-time metrics organized into four sections:Swing History[]Individual percentage moves of the most recent completed swings[]Color-coded from green (bullish) to red (bearish) with gradient intensityProjection[]Next swing direction and projected percentage size[]Target price level[]Projection method in use[]Estimated duration in barsActive Swing[]Current progress as percentage of projected target[]Exhaustion status (Active or Warning)Current velocity compared to historical average (Fast / Normal / Slow / Crawling)Analysis[]Trend structure (Uptrend / Downtrend / Neutral) with strength percentage[]Projection consistency score (High / Moderate / Low / Erratic)[]Volume delta direction and magnitude[]Total completed swing countCurrent bull and bear signal confidence scores━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━🚀 How to Trade with AlphaX Swing Architect — Step by StepStep 1 — Let History Build[]Allow the indicator to detect at least 3–5 completed swings before acting on projections[]Check the Dashboard: Is Consistency score above 50%? If not, projections are unreliable — wait for more data.Step 2 — Identify the Active Swing[]Look at the dashed projection line — it shows where the current swing is expected to terminate[]Check the Fibonacci targets for multiple take-profit levelsNote the time projection — when is the swing expected to complete?Step 3 — Monitor Exhaustion[]Watch the Dashboard "Progress" row — it shows current swing size vs projected size[]When progress exceeds 85% (or your configured threshold), the ⚠ exhaustion warning appearsThis is the zone where reversals are most likely — prepare for a potential entryComplete trade flow: Swing detection → Projection → Exhaustion warning → Reversal signal → TargetStep 4 — Enter on Confirmed Signal[]Wait for a confidence-scored label (▲ or ▼) to appear[]Check the tier — S-Tier and A-Tier signals have the highest probabilityEnter in the signal direction with a stop loss beyond the swing extremeStep 5 — Set Targets Using Fibonacci Levels[]Use the 0.618 level for partial profit (conservative)[]Use the 1.000 level for full projected target[]Use the 1.272 and 1.618 levels for extended runners[]Trail your stop as price moves through each levelStep 6 — Exit When Next Exhaustion Fires[]When the new swing you entered reaches its own exhaustion zone, consider taking remaining profit[]The cycle then repeats — wait for the next swing projection and reversal signal━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━⚡ Key Features[]🔬 Dynamic swing detection with structural confirmation — no repainting[]📐 Fibonacci-scaled multi-target projection (0.618, 1.000, 1.272, 1.618)[]⏱ Time-based duration projection — estimates when the swing may complete[]⚠ Real-time exhaustion detection — warns when swing reaches statistical completion zone[]📊 Three projection methods — Average, Median, and Weighted (recency-biased)[]🧠 Multi-factor confidence scoring — trend, exhaustion, consistency, volume, history, proximity[]▲▼ S/A/B Tier classified reversal signals with readable label colors[]📈 Trend structure analysis — HH/HL/LH/LL pattern detection with strength scoring[]📊 Volume delta analysis — buy vs sell volume within each swing leg[]☁ Expanded swing zones with clear text positioning away from price action[]📐 Comprehensive AlphaX-branded dashboard with four analysis sections[]🎨 Cohesive dual-tone color theme — Green for bull, Red for bear, Orange for warnings[]🔔 15+ alert conditions — swing changes, signals by tier, and exhaustion warnings[]⚙ Fully configurable — all detection lengths, thresholds, and visual elements adjustable━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━⚙ Settings ReferenceSwing Detection[]Swing Detection Length — Bars used to find swing highs/lows (default: 30)[]Pivot Confirmation Bars — Additional bars required to confirm swing validityProjection[]Future Projection Offset — How far targets are drawn into the future visually[]Historical Swing Samples — Number of completed swings in the calculation buffer (default: 6)[]Projection Method — Average, Median, or Weighted aggregation[]Show Fibonacci Targets — Toggle the four Fib extension levelsShow Time Projection — Toggle the estimated duration markerSwing Zones[]Show Swing Zones — Toggle the shaded boxes at swing points[]Show Swing Leg Lines — Toggle the connecting lines between highs and lows[]Extend Zones Forward — Keep zones extending right indefinitely[]Zone ATR Thickness — Controls the vertical size of the zone boxesExhaustion Detection[]Show Exhaustion Warnings — Toggle the ⚠ warning labels[]Exhaustion Threshold % — How much of the projected swing must be completed before warning (default: 85%)Trend Context[]Show Trend Context — Toggle HH/HL/LH/LL structure analysis[]Trend Lookback Swings — How many swing points to analyze for structure (default: 4)Signals[]Show Entry Signals — Toggle reversal signal labels[]Min Signal Confidence % — Minimum score required for a signal to display (default: 35%)Signal Cooldown — Minimum bars between consecutive signals (default: 5)Dashboard[]Show Dashboard — Toggle the information panel[]Position — Top Left, Top Right, Bottom Left, Bottom RightDashboard Text Size — Tiny, Small, NormalColors[]Bull Primary / Bright / Dim — Green family for bullish elements[]Bear Primary / Bright / Dim — Red family for bearish elements[]Fib 0.618 / 1.000 / 1.272 / 1.618 — Individual Fibonacci level colors[]Exhaustion Warning — Orange for warning elementsNeutral / Neutral Light — Gray for structural elements━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━🔔 Alert Conditions[]New Bullish Swing Started — Fires when swing direction changes to bullish[]New Bearish Swing Started — Fires when swing direction changes to bearish[]Swing Direction Changed — Fires on any direction change[]S-Tier Bull / Bear Reversal — Confidence ≥ 75%[]A-Tier Bull / Bear Reversal — Confidence 55–74%[]B-Tier Bull / Bear Reversal — Confidence 35–54%[]Any Bull / Bear / Any Signal — Combined alert conditions[]Swing Exhaustion Warning — Fires when current swing enters the projected completion zoneAll alert messages include {{ticker}} and {{interval}} placeholders for clean webhook integration.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━🎯 Default Settings — Optimized ForThe default configuration is tuned for XAUUSD (Gold) and major indices on the 5-minute to 1-hour timeframes:[]Swing Detection Length at 30 captures meaningful swing structure without noise[]6 historical samples provide balanced projection without excessive lag[]Weighted projection method adapts to gold's alternating calm/volatile sessions[]Exhaustion threshold at 85% catches most reversals before they fully formConfidence minimum at 35% filters weak setups while keeping valid signalsFor other instruments or timeframes, adjust:[]Higher timeframes (4H, Daily) — Increase Swing Length to 40–60, increase Samples to 8–12[]Lower timeframes (1m, 5m) — Reduce Swing Length to 15–25, keep Samples at 5–6[]Forex majors — Use defaults or reduce Swing Length slightly for tighter swings[]Crypto — Increase Swing Length to 35–50 (higher volatility creates wider swings)[]Less noise — Increase Min Confidence %, increase Exhaustion Threshold, increase Swing Length[]More signals — Decrease Min Confidence %, decrease Exhaustion Threshold to 75%━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━👥 Who This Is For[]🥇 Swing Traders — Built specifically for identifying and projecting swing completion zones[]📐 Fibonacci Traders — Automatic multi-level Fib projections based on actual historical swing data, not arbitrary levels[]📊 Gold & Index Traders — Tuned for instruments with rhythmic swing behavior[]🧠 Statistical Traders — Consistency scoring and confidence metrics provide a quantitative framework[]⏱ Time-Based Traders — Duration projection helps anticipate when reversals may occur[]📈 Traders who want a clean chart — No indicator soup. Zones, projections, and a dashboard — everything serves a purpose⚠ Traders who struggle with exits — Exhaustion detection tells you when the move is statistically over━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━📝 Notes[]All calculations are non-repainting — swing points are confirmed only after structural validation[]Projections update in real-time on the last bar as new swing data becomes available[]Dashboard updates on the last bar only for performance optimization[]Volume analysis uses candle direction (close vs open) as a proxy for buy/sell pressure — this is an approximation, not true order flow[]Maximum 500 labels, 500 boxes, and 500 lines are used — on very low timeframes with extended history, oldest drawings may be automatically removed by TradingView's rendering limits[]The indicator requires at least 3 completed swings before projections become meaningful — allow sufficient chart history to load━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━⚠ DisclaimerThis indicator is a technical analysis and visualization tool intended for educational and informational purposes only. It does not constitute financial advice or a recommendation to buy or sell any financial instrument. All signals and projections are generated from historical and real-time price data using mathematical and statistical calculations — their accuracy or profitability is not guaranteed. Past swing behavior does not guarantee future swing sizes or durations. Always conduct your own analysis, use proper risk management, and consult a licensed financial advisor before making any trading decisions. The author accepts no responsibility for any losses incurred from the use of this indicator.━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━Built for traders who demand clarity, confidence, and precision from their charts.`},{id:"trendmom",shortTitle:"Advanced Trend Momentum",title:"Advanced Trend Momentum [Alpha Extract]",author:"AlphaExtract",url:"https://www.tradingview.com/script/D2PYwt3y-Advanced-Trend-Momentum-Alpha-Extract/",description:"The Advanced Trend Momentum [Alpha Extract] indicator provides traders with deep insights into market dynamics by combining exponential moving average analysis with RSI momentum assessment and dynamic support/resistance detection. This sophisticated multi-dimensional tool helps identify trend changes, momentum divergences, and key structural levels, offering actionable buy and sell signals based on trend strength and momentum convergence.🔶 CALCULATIONThe indicator processes market data through multiple analytical methods:Dual EMA Analysis: Calculates fast and slow exponential moving averages with dynamic trend direction assessment and ATR-normalized strength measurement.RSI Momentum Engine: Implements RSI-based momentum analysis with enhanced overbought/oversold detection and momentum velocity calculations.Pivot-Based Structure: Identifies and tracks dynamic support and resistance levels using pivot point analysis with configurable level management.Signal Integration: Combines trend direction, momentum characteristics, and structural proximity to generate high-probability trading signals.Formula:Fast EMA = EMA(Close, Fast Length)Slow EMA = EMA(Close, Slow Length)Trend Direction = Fast EMA > Slow EMA ? 1 : -1Trend Strength = |Fast EMA - Slow EMA| / ATR(Period) × 100RSI Momentum = RSI(Close, RSI Length)Momentum Value = Change(Close, 5) / ATR(10) × 100Pivot Support/Resistance = Dynamic pivot arrays with configurable lookback periodsBullish Signal = Trend Change + Momentum Confirmation + Strength > 1%Bearish Signal = Trend Change + Momentum Confirmation + Strength > 1%🔶 DETAILSVisual Features:Trend EMAs: Fast and slow exponential moving averages with dynamic color coding (bullish/bearish)Enhanced RSI: RSI oscillator with color-coded zones, gradient fills, and reference bands at overbought/oversold levelsTrend Fill: Dynamic gradient between EMAs indicating trend strength and directionSupport/Resistance Lines: Horizontal levels extending from pivot-based calculations with configurable maximum levelsMomentum Candles: Color-coded candlestick overlay reflecting combined trend and momentum conditionsDivergence Markers: Diamond-shaped signals highlighting bullish and bearish momentum divergencesAnalysis Table: Real-time summary of trend direction, strength percentage, RSI value, and momentum readingInterpretation:Trend Direction: Bullish when Fast EMA crosses above Slow EMA with strength confirmationTrend Strength > 1%: Strong trending conditions with institutional participationRSI > 70: Overbought conditions, potential selling opportunityRSI < 30: Oversold conditions, potential buying opportunityMomentum Divergence: Price and momentum moving opposite directions signal potential reversalsSupport/Resistance Proximity: Dynamic levels provide optimal entry/exit zonesCombined Signals: Trend changes with momentum confirmation generate high-probability opportunities🔶 EXAMPLESTrend Confirmation: Fast EMA crossing above Slow EMA with trend strength exceeding 1% and positive momentum confirms strong bullish conditions.Example: During institutional accumulation phases, EMA crossovers with momentum confirmation have historically preceded significant upward moves, providing optimal long entry points.15min4HMomentum Divergence Detection: RSI reaching overbought levels while momentum decreases despite rising prices signals potential trend exhaustion.Example: Bearish divergence signals appearing at resistance levels have marked major market tops, allowing traders to secure profits before corrections.Support/Resistance Integration: Dynamic pivot-based levels combined with trend and momentum signals create high-probability trading zones.Example: Bullish trend changes occurring near established support levels offer optimal risk-reward entries with clearly defined stop-loss levels.Multi-Dimensional Confirmation: The indicator's combination of trend, momentum, and structural analysis provides comprehensive market validation.Example: When trend direction aligns with momentum characteristics near key structural levels, the confluence creates institutional-grade trading opportunities with enhanced probability of success.🔶 SETTINGSCustomization Options:Trend Analysis: Fast EMA Length (default: 12), Slow EMA Length (default: 26), Trend Strength Period (default: 14)Support & Resistance: Pivot Length for level detection (default: 10), Maximum S/R Levels displayed (default: 3), Toggle S/R visibilityMomentum Settings: RSI Length (default: 14), Oversold Level (default: 30), Overbought Level (default: 70)Visual Configuration: Color schemes for bullish/bearish/neutral conditions, transparency settings for fills, momentum candle overlay toggleDisplay Options: Analysis table visibility, divergence marker size, alert system configurationThe Advanced Trend Momentum [Alpha Extract] indicator provides traders with comprehensive insights into market dynamics through its sophisticated integration of trend analysis, momentum assessment, and structural level detection. By combining multiple analytical dimensions into a unified framework, this tool helps identify high-probability opportunities while filtering out market noise through its multi-confirmation approach, enabling traders to make informed decisions across various market cycles and timeframes."},{id:"adaptiveRsi",shortTitle:"Adaptive RSI Supertrend",title:"Adaptive RSI Supertrend [MarkitTick]",author:"MarkitTick",url:"https://www.tradingview.com/script/lKGFmFUB-Adaptive-RSI-Supertrend-MarkitTick/",description:`💡 A highly advanced, multi-dimensional momentum and volatility tracking ecosystem designed for professional market analysis. Rather than relying on traditional price-based trailing stops, this indicator projects a volatility-banded Supertrend directly onto an Adaptive Relative Strength Index (ARSI). This creates an incredibly responsive momentum oscillator that dynamically adjusts its own thresholds based on underlying market kinematics. By integrating high-order digital signal processing filters, higher timeframe confirmations, and volume-weighted validation, this tool provides a comprehensive, terminal-style perspective on market regime, momentum acceleration, and localized price extremes without succumbing to the noise typical of standard oscillators.✨ Originality and UtilityThe standard Relative Strength Index is frequently plagued by false signals, erratic whipsaws during consolidation, and a failure to contextualize momentum within broader structural trends. This script resolves these systemic inefficiencies through a deliberate and mathematically sound synthesis of disparate analytical domains. The combination of an ARSI with a localized Supertrend is not an arbitrary pairing; it solves the problem of static overbought/oversold boundaries. By mapping average true range (ATR) bands onto the RSI itself, the indicator creates dynamic, breathing support and resistance levels for momentum. Furthermore, the integration of advanced smoothing algorithms (Kalman and LLAMA) strips out high-frequency noise, ensuring that crossovers between the ARSI and the Supertrend-derived Merged Line represent statistically significant momentum shifts rather than fleeting market anomalies. This unified framework replaces the need for an overlapping array of disparate indicators, offering a singular, high-contrast dashboard for absolute market clarity.🔬 Methodology and ConceptsThe internal architecture of this tool is built upon several synchronized analytical layers, heavily optimized to protect the integrity of the underlying logic while delivering seamless visual output.● Adaptive Momentum CoreAt the heart of the script is the ARSI, which abandons traditional static lookbacks in favor of a responsive differential tracking model. It evaluates the absolute range of price action against directional movement, feeding these differences through a recursive smoothing engine. This results in an oscillator that remains highly sensitive to genuine trend initiation while heavily penalizing sideways chop.● Digital Signal Processing (DSP) FiltersThe raw momentum data is processed through user-selectable DSP algorithms to extract the true signal from market noise. The Kalman Filter dynamically estimates the true state of momentum by balancing process noise against measurement noise, adapting instantly to volatility spikes. Alternatively, the LLAMA filter applies an efficiency-ratio-driven alpha scaling model, tightening its smoothing factor during periods of low efficiency and relaxing it during strong directional bursts.● Oscillator-Bound SupertrendInstead of applying a Supertrend to price, the script calculates a specialized ATR based on the frame-to-frame variance of the ARSI. It then projects upper and lower deviation bands around the ARSI, maintaining a directional bias based on trailing breakouts. The resulting baseline is then averaged with the DSP-filtered signal to create the "Merged Line," serving as the ultimate zero-lag trailing threshold for momentum.● Multi-Factor Regime ScoringThe script continuously evaluates the broader market context by scoring four distinct components: the absolute level of the ARSI, the trigonometric angle of the ARSI trajectory, the state of the oscillator Supertrend, and the relationship of price to a macroeconomic baseline moving average. These factors are normalized and aggregated into a 0-100 Regime Score, offering a unified metric of trend health.🎨 Visual GuideThe visual presentation is engineered for high-contrast, dark-mode optimized aesthetics, providing immediate, terminal-style data processing without chart clutter.● Chart Elements Color-Matched Candles: Price candles are painted based on the kinetic relationship between the ARSI and its signal line. Neon Cyan indicates strong bullish momentum, Dark Teal indicates weak bullish momentum, Deep Crimson indicates strong bearish momentum, and Maroon denotes weak bearish pressure. Slate Gray represents a neutral momentum state. Dynamic Support/Resistance Boxes: Translucent, neon-bordered zones (Cyan for Support, Crimson for Resistance) highlight localized structural extremes, providing immediate context for price breakouts. Trade Projection Labels: When crossover signals fire, dashed projection lines emerge, extending forward to display precisely calculated Entry (Slate), Stop Loss (Crimson), and multi-tiered Take Profit (Neon Green) levels based on dynamic risk-to-reward parameters. Chart Angle Label: A floating text label displays the exact trigonometric angle and classification of the current trend (e.g., "Strong Uptrend / 45.2°").● Oscillator Pane Elements Adaptive RSI Line: Plotted with a dynamic gradient that transitions from Deep Crimson (extreme weakness) to Neon Cyan (extreme strength), instantly conveying momentum depth. Merged Signal Line: A distinct Neon Purple to Deep Pink gradient line acting as the trailing support/resistance for the ARSI. Divergence Histogram: Translucent Cyan and Red histogram bars plot the delta between the ARSI and the Merged Line, visualizing the acceleration or deceleration of momentum crosses. Background Shading: The oscillator pane background shifts to a deep blue/purple tone during overbought (above 80) and oversold (below 20) extremes. A striking Electric Gold background illuminates periods where momentum enters a highly compressed "Squeeze" state. Signal Markers: Crisp "BULL" (Cyan) and "BEAR" (Red) text labels appear on the oscillator when fully validated crossovers occur.● The Analytics DashboardA fixed, dark-background HUD presents granular telemetry using segmented block bars and color-coded text for rapid scannability: ARSI Level: Percentage reading of the current momentum state. Signal Strength: Block visualization of the DSP-filtered baseline. Angle Momentum & Acceleration: Metrics tracking the velocity and delta-velocity of the trend trajectory. Supertrend & Market Bias: Text readouts indicating the dominant structural direction. HTF Trend & Volume: Validation checks displaying the alignment of higher timeframes and localized volume surges. Volatility ATR & Last Cross: Precise numerical readouts of market expansion and the duration since the last major signal. Regime Score: The composite 0-100 metric, color-coded from Crimson (Bear) to Neon Magenta (Transition) to Cyan (Bull).📖 How to Use Identify Momentum Regime: Monitor the Dashboard's Regime Score. A score above 70 combined with a Neon Cyan ARSI line indicates an environment where long positions are statistically favored. Trade the Crossover: Wait for the ARSI to cross the Merged Line. Validated crosses will generate a distinct "BULL" or "BEAR" label. Check the Dashboard to ensure the Volume Filter and HTF Trend are aligned (marked with a green checkmark). Navigate Squeezes: When the oscillator background turns Electric Gold, the market is experiencing a severe volatility contraction. Avoid initiating new positions during the squeeze. Wait for the background color to clear, accompanied by an Alert indicating a Squeeze Breakout, before trading the subsequent expansion. Manage Risk via Trade Labels: Upon a valid signal, utilize the automatically projected Entry, SL, and TP lines on the main chart to structure your position sizing according to the script's ATR-derived risk mechanics.⚙️ Inputs and Settings ARSI & Signal Lengths: Controls the primary lookback periods for the oscillator and its baseline. Signal Filter Type: Select between RMA, Kalman Filter, or LLAMA to dictate the specific mathematical model used for noise reduction. Supertrend ATR Length & Factor: Adjusts the sensitivity and width of the volatility bands applied to the oscillator. Volume Filter Multiplier: Determines the threshold required for volume validation (e.g., 1.5 requires volume to be 50% above its moving average). HTF Timeframe: Defines the higher timeframe used for macro-trend alignment (defaults to Daily). Squeeze Angle Threshold: The maximum absolute angle permitted to trigger a volatility contraction state. Trade Labels (Risk:Reward): Allows fine-tuning of the Stop Loss padding and the precise ratios for TP1, TP2, and TP3 targets.🔍 Deconstruction of the Underlying Scientific and Academic FrameworkThis indicator relies on a robust foundation of applied mathematics and digital signal processing. The core methodology employs non-linear dynamic state estimation. Unlike standard moving averages that suffer from inherent group delay, the integration of algorithms akin to the Kalman filter allows the script to recursively project the next state of momentum and update that projection based on incoming price data. This minimizes lag while aggressively smoothing standard deviation anomalies. Furthermore, the application of volatility banding (ATR) directly to an bounded oscillator (RSI) represents a shift from price-domain analysis to momentum-domain analysis. By calculating the variance of the momentum itself, the script acknowledges that momentum has its own distinct volatility profile, independent of price action. The kinematics of the trend are evaluated using trigonometric functions to derive the slope (velocity) and the rate of change of the slope (acceleration). This multidimensional approach ensures that signals are not generated merely by price crossing a threshold, but by a mathematically validated shift in the kinetic energy of the market.⚠️ DisclaimerAll provided scripts and indicators are strictly for educational exploration and must not be interpreted as financial advice or a recommendation to execute trades. We expressly disclaim all liability for any financial losses or damages that may result, directly or indirectly, from the reliance on or application of these tools. Market participation carries inherent risk where past performance never guarantees future returns, leaving all investment decisions and due diligence solely at your own discretion.`},{id:"rsiPattern",shortTitle:"RSI Pattern Matcher",title:"RSI Pattern Matcher & Forward Projection (HxZmYT4c)",author:"Onuriano",url:"https://www.tradingview.com/script/HxZmYT4c/",description:"RSI Pattern Matcher & Forward Projection is an advanced RSI-based analysis tool that combines historical pattern matching, statistical forward projection, Bollinger Bands, and an EMA overlay — all applied directly on the RSI panel.Instead of using RSI as a simple overbought/oversold indicator, this script treats the RSI as a pattern signal. It scans hundreds of historical bars to find past moments where RSI behavior and price direction closely matched the current market structure, then statistically projects what RSI is most likely to do next.### How It WorksThe indicator builds a fingerprint of the current market using the last N bars (Pattern Length), capturing:- RSI value for each bar in the window- Price direction per bar (rising, falling, or flat)It then scans the full lookback window and marks a historical bar as a match when:- Each RSI value falls within the defined tolerance (e.g. ±4 points per bar)- At least 60% of the price direction steps align with the current patternOnce matches are collected, the script averages what happened to RSI over the following bars after each match. This averaged path is rendered as a step-by-step dashed projection line extending to the right of the last bar.Bollinger Bands (length 14, multiplier 2.0) and EMA 12 are computed on the RSI itself — not on price. Both indicators are also extended forward by the same projection length using linear slope extrapolation, giving a complete forward context for the RSI forecast.### What It DisplaysRSI Line — main aqua line (standard RSI)RSI EMA 12 — orange line tracking the short-term RSI average; crossovers signal early momentum shiftsBollinger Bands on RSI:  • Yellow middle band (SMA 14)  • Red upper band (overbought pressure zone)  • Green lower band (oversold pressure zone)  • Gray fill between bandsForward Projection (dashed lines extending beyond last bar):  • RSI forecast path — averaged from historical analogs, color-coded by zone  • BB Upper extension — red dashed  • BB Lower extension — green dashed  • BB Basis extension — yellow dashed  • EMA 12 extension — orange dashedLive RSI Label — current RSI value displayed next to the last bar, color-coded in real time (red ≥ 70, green ≤ 30, aqua otherwise)Forecast Label — projected RSI value shown at the end of the forward windowInfo Table (top right):  • Matches found vs maximum  • Dominant directional bias (Up / Down / Flat)  • Direction distribution percentages  • Average, best-case, and worst-case price change across all matches  • Estimated RSI value N bars ahead  • Confidence score based on match count### Confidence Score≥ 10 matches → 90%≥  7 matches → 75%≥  5 matches → 60%≥  3 matches → 40%<  3 matches → 20%A warning is displayed on the table when fewer than 3 matches are found. In this case, increase RSI Tolerance or Lookback to find more historical analogs.### InputsRSI Period — RSI calculation length (default: 14)RSI Source — price input for RSI (default: close)Pattern Length — bars used to build the current pattern fingerprint (2–20, default: 3)Projection Length — bars ahead to project all forward lines (1–20, default: 3)RSI Tolerance — max RSI difference per bar allowed when matching (±0.5–10, default: ±4.0)Lookback — historical bars to scan for matches (50–999, default: 500)Max Matches — maximum historical matches to average (3–20, default: 10)### How To Use1. Add the indicator to any chart — it plots on a separate RSI panel2. Check the info table for match count; if below 3, raise RSI Tolerance or Lookback3. Read the dominant direction and confidence score for a quick bias assessment4. Follow the dashed projection line to see where RSI is historically likely to go5. Use the extended BB bands to anticipate whether RSI may reach overbought or    oversold territory within the projection window6. Watch the EMA extension — if the projected RSI crosses above or below the    extended EMA, it can signal a momentum shift ahead7. Compare the forecast RSI label against the 70 and 30 levels for reversal context8. Use best-case and worst-case % change figures to frame risk/reward expectations9. Higher timeframes (1H, 4H, Daily) generally produce cleaner RSI patterns    and more meaningful matches### Best Used For- Anticipating RSI direction before price confirms- Identifying overbought/oversold exhaustion using historical analogs- Spotting early momentum shifts via RSI EMA crossovers- Using BB band position to contextualize RSI extremes- Filtering trade entries with forward projection confluence- Multi-layer RSI analysis combining pattern matching, bands, and trend### OriginalityThis script combines four independent analytical layers into a single RSI panel:a historical analog pattern matcher, a statistical forward projection engine, Bollinger Bands applied to RSI (not price), and a linear slope extrapolation system for all forward indicators. The specific combination — simultaneous RSI and price direction fingerprinting, 60% direction alignment threshold, per-bar averaged projection, and slope-based BB/EMA extension — represents the author's own approach to making RSI forecasting both visual and statistically grounded.### DisclaimerThis indicator is for educational and analytical purposes only. Pattern matching based on historical RSI behavior does not guarantee future results. Past analogs may not repeat. Always apply proper risk management and combine this tool with additional analysis before making any trading decisions."},{id:"obsidian",shortTitle:"Obsidian Trend Relay",title:"Obsidian Trend Relay [JOAT]",author:"officialjackofalltrades",url:"https://www.tradingview.com/script/YH1DnW4I-Obsidian-Trend-Relay-JOAT/",description:`[b]Obsidian Trend Relay [JOAT][/b]

[b]Introduction[/b]

Obsidian Trend Relay is an open-source multi-timeframe trend and risk-ladder indicator. It combines zero-lag EMA logic, SuperTrend, an EMA ribbon, three higher-timeframe confirmation votes, prediction threshold rails, proximity warnings, candle coloring, risk ladder boxes, right-side price labels, and a top-right dashboard.

The script is built for users who want a directional trend context layer with structured visual planning. It does not claim to forecast price. Instead, it shows when local trend, ribbon structure, SuperTrend, and higher-timeframe votes align or conflict.

[image]https://www.tradingview.com/x/khzRKMcf/[/image]

[b]Core Concepts[/b]

[b]1. Zero-Lag EMA Core[/b]

The zero-lag component reduces the smoothing delay of a standard EMA by comparing the first EMA against a second smoothing pass. This creates a responsive trend anchor used for reclaim and rejection logic.

[pine]
// Conceptual summary
// zlema = 2 * ema(source, length) - ema(ema(source, length), length)
[/pine]

[b]2. SuperTrend and EMA Ribbon[/b]

SuperTrend provides an ATR-based directional rail. The EMA ribbon checks whether fast, mid, slow, and base averages are stacked in directional order. Both must be read together with the zero-lag line.

[b]3. Multi-Timeframe Relay Votes[/b]

Three higher-timeframe checks compare zero-lag and EMA structure using request.security() with lookahead off. The dashboard displays each vote and the total confluence score.

[b]4. Prediction and Proximity Rails[/b]

The prediction engine creates upper/lower threshold rails around the trend anchor. Proximity warnings identify when price is near a key transition rail and may be close to a directional decision point.

[b]5. Risk Ladder[/b]

When a relay signal appears, the script can draw a reward box, risk box, warning zone, entry, stop, and T1/T2/T3 rails. These are visual planning tools only.

[b]Features[/b]

[list]
[*][b]Zero-lag trend anchor:[/b] Responsive baseline for reclaim and rejection context
[*][b]SuperTrend filter:[/b] ATR-based directional rail
[*][b]EMA ribbon:[/b] Visual trend stack using multiple moving averages
[*][b]Three HTF votes:[/b] Higher-timeframe confluence with lookahead off
[*][b]Prediction rails:[/b] Upper/lower threshold bands around the zero-lag engine
[*][b]Proximity warning:[/b] Highlights price near key trend rails
[*][b]Risk ladder boxes:[/b] Draws risk, warning, reward, entry, stop, and T1/T2/T3 levels
[*][b]Gradient candle tinting:[/b] Colors candles from confluence and trend state
[*][b]Top-right dashboard:[/b] Shows local trend, ribbon, HTF votes, prediction, proximity, and ladder state
[*][b]Confirmed-bar logic:[/b] Relay and ladder events use confirmed bars
[/list]

[b]Input Parameters[/b]

[b]Trend Engine:[/b]
[list]
[*]Source
[*]Zero Lag Length
[*]SuperTrend ATR Length
[*]SuperTrend Factor
[*]Ribbon Fast, Mid, Slow, and Base lengths
[/list]

[b]MTF and Risk:[/b]
[list]
[*]Higher Timeframe 1, 2, and 3
[*]Minimum Confluence Votes
[*]Stop ATR Mult
[*]Target ATR Mult
[*]Show Risk Ladder
[/list]

[b]How to Use This Indicator[/b]

[b]Step 1: Check confluence[/b]
Use the dashboard to see whether the local trend and higher timeframes agree.

[b]Step 2: Read the ribbon[/b]
A clean stacked ribbon provides stronger trend context than a mixed ribbon.

[b]Step 3: Watch proximity rails[/b]
Proximity warnings indicate price is near a transition threshold.

[b]Step 4: Treat the ladder as a visual plan[/b]
The risk ladder maps possible risk and reward levels, but it does not execute trades or ensure outcomes.

[b]Indicator Limitations[/b]

[list]
[*]Higher-timeframe values can update during an unfinished higher-timeframe candle
[*]Trend tools can lag during sharp reversals
[*]Risk ladder levels are visual only
[*]Sideways markets may generate mixed confluence readings
[/list]

[b]Originality Statement[/b]

Obsidian Trend Relay combines zero-lag trend anchoring, SuperTrend, EMA ribbon stacking, three higher-timeframe votes, prediction thresholds, proximity warnings, and managed risk ladders into one open-source Pine v6 trend relay. Its purpose is to organize trend alignment and risk visualization in one coherent chart layer.

[b]Disclaimer[/b]

This script is for educational and informational use only. It is not financial advice or a promise of future results. Always use independent judgment and risk management.

-Made with passion by jackofalltrades
`},{id:"volpower",shortTitle:"Volatility Power Zones",title:"Volatility Power Zones",author:"onderarslantas107",url:"https://www.tradingview.com/script/G6NfG3eM/",description:`ENGLISH DESCRIPTION

Volatility Power Zones is a multi-layer visual trading tool designed to combine volatility pressure, trend direction, momentum strength, volume confirmation and ATR-based trade zones into one clean chart structure.

This indicator is not designed to be used only by reading a single number. The healthiest interpretation comes from combining the Omega Score, the WVF line, the 3D ATR band, the green/red band structure, volume condition and power nodes together.

The main idea is simple: the market is stronger when price structure, trend, RSI, volume and WVF position support the same direction. When these elements separate from each other, the market should be treated with more caution.

CORE CALCULATIONS

The system uses Williams Vix Fix logic as the volatility-pressure base.

WVF is calculated from the highest high over the selected length and the current close:

WVF = ((Highest High - Close) / Highest High) × 100

Then this WVF value is smoothed with EMA to create the main WVF line.

The upper and lower WVF levels are created by multiplying the smoothed WVF value with user-defined upper and lower multipliers.

The WVF structure is then fitted onto the price chart by anchoring it around the recent lowest low and scaling it visually. This allows the WVF pressure line and band to be read directly on the chart instead of only in a separate oscillator panel.

ATR is used to create the 3D band zone around the WVF line. The band is divided into four visual layers:

Outer 3D Zone
Mid 3D Zone
Inner 3D Zone
Core 3D Zone

These layers create a soft depth effect and help the user visually understand expansion, compression and possible breakout areas.

OMEGA POWER SCORE

The Omega Score is calculated from four main components:

1. Trend Power
   EMA 21 is compared with EMA 55.
   If EMA 21 is above EMA 55, trend power is bullish.
   If EMA 21 is below EMA 55, trend power is bearish.

2. RSI Power
   RSI above 55 adds bullish strength.
   RSI below 45 adds bearish strength.
   RSI between 45 and 55 is treated as neutral.

3. WVF Power
   If price is above the fitted WVF line, WVF power is bullish.
   If price is below the fitted WVF line, WVF power is bearish.

4. Volume Power
   If volume is above its 20-period average and the candle is bullish, volume power supports the bulls.
   If volume is above its 20-period average and the candle is bearish, volume power supports the bears.
   If volume is weak, volume power is neutral.

These four values are combined into one raw score and converted into a percentage between 0 and 100.

Omega Score above 55 suggests bullish pressure.
Omega Score below 45 suggests bearish pressure.
Between 45 and 55 is a neutral or decision zone.

HOW TO USE THE INDICATOR

The best trading zones are not created by the score alone. A strong setup appears when the Omega Score, the green band, the WVF line and price behavior confirm each other.

Bullish trade zones are healthier when:

The Omega Score is above 55.
Price is above the WVF line.
The band is green.
EMA trend is bullish.
RSI is above the neutral zone.
Volume supports the move.
Power nodes appear near a pivot low or after compression.

Bearish trade zones are healthier when:

The Omega Score is below 45.
Price is below the WVF line.
The band is red.
EMA trend is bearish.
RSI is below the neutral zone.
Volume supports selling pressure.
Power nodes appear near a pivot high or after compression.

The green band should not be used alone. The score should not be used alone. The strongest reading comes when the visual band and the Omega Score agree at the same time.

BAND COMPRESSION AND BREAKOUT LOGIC

One of the most important parts of this indicator is the 3D ATR band.

When the band becomes narrow, compressed or visually tight, it can show that the market is preparing for a larger move. These areas can be breakout preparation zones.

A narrow band does not mean the breakout direction is guaranteed. Direction should be confirmed by:

Omega Score
WVF line position
Price closing above or below the band
Volume increase
EMA trend direction
RSI strength

The best breakout areas usually appear when price compresses around the WVF band, the band becomes tight, and then price breaks away with rising Omega Score and stronger volume.

For bullish breakout conditions, look for price moving above the WVF upper zone while Omega Score turns bullish and the band color supports the move.

For bearish breakout conditions, look for price moving below the WVF lower zone while Omega Score turns bearish and the band color supports the move.

POWER NODES

Power Nodes are visual pivot-based markers. They appear around confirmed pivot highs and pivot lows. The number shown near the node is the current Omega Score.

These nodes are useful for reading market strength at turning points.

A low pivot with a strong Omega Score may suggest accumulation or bullish recovery.
A high pivot with a weak Omega Score may suggest distribution or bearish pressure.
A pivot with neutral score should be treated carefully because it may represent range movement.

Power Nodes should not be treated as automatic buy or sell signals. They are confirmation markers. The healthiest use is to combine the node score with the band color, WVF line, trend and volume.

PANEL INTERPRETATION

The panel shows the internal state of the indicator.

OMEGA shows the total combined power percentage.
TREND shows EMA 21 versus EMA 55.
RSI shows momentum condition.
WVF shows whether price is above or below the WVF line.
VOLUME shows whether current volume is strong or weak.
ATR shows current volatility.
SIGNAL gives a combined reading such as STRONG-BUY, STRONG-SELL or HOLD.
POWERS displays internal trend and volume power values.

The panel is designed as a decision-support area. It should be read together with the chart, not separately.

BEST PRACTICE

The strongest setups usually appear when multiple parts of the system agree:

Green band + Omega above 55 + price above WVF + bullish trend + strong volume = healthier bullish zone.

Red band + Omega below 45 + price below WVF + bearish trend + strong volume = healthier bearish zone.

Narrow band + rising volume + breakout from WVF zone + score confirmation = possible breakout trade zone.

Neutral score + mixed band + weak volume = avoid or wait zone.

This indicator is designed to reduce random decisions by forcing the user to look at combined evidence instead of only one signal.

IMPORTANT NOTE

No indicator can predict the market with certainty. OMEGA WVF 3D Power Nodes should be used as a visual decision-support tool. It is most useful when combined with price action, risk management, higher timeframe direction and personal trading rules.
TÜRKÇE AÇIKLAMA

OMEGA WVF 3D Power Nodes; volatilite baskısı, trend yönü, momentum gücü, hacim onayı ve ATR tabanlı trade bölgelerini tek grafik üzerinde birleştirmek için tasarlanmış çok katmanlı görsel bir analiz aracıdır.

Bu gösterge sadece tek bir rakama bakılarak kullanılmak için tasarlanmamıştır. En sağlıklı yorum; Omega Skoru, WVF çizgisi, 3D ATR bandı, yeşil/kırmızı bant yapısı, hacim durumu ve power node noktaları birlikte değerlendirildiğinde ortaya çıkar.

Ana fikir şudur: fiyat yapısı, trend, RSI, hacim ve WVF konumu aynı yönü desteklediğinde piyasa daha güçlü okunur. Bu parçalar birbirinden ayrıştığında piyasa daha dikkatli izlenmelidir.

TEMEL HESAPLAMALAR

Sistem volatilite baskısı için Williams Vix Fix mantığını temel alır.

WVF, seçilen uzunluk içindeki en yüksek fiyat ile mevcut kapanış arasındaki farktan hesaplanır:

WVF = ((En Yüksek Fiyat - Kapanış) / En Yüksek Fiyat) × 100

Daha sonra bu WVF değeri EMA ile yumuşatılır ve ana WVF çizgisi oluşturulur.

Üst ve alt WVF seviyeleri, yumuşatılmış WVF değerinin kullanıcı tarafından belirlenen üst ve alt çarpanlarla çarpılmasıyla elde edilir.

WVF yapısı daha sonra fiyat grafiğine oturtulur. Bunun için yakın dönem en düşük fiyat referans alınır ve WVF değeri görsel olarak fiyat ölçeğine taşınır. Böylece WVF baskı çizgisi ve bandı ayrı bir osilatör gibi değil, doğrudan fiyat grafiği üzerinde okunabilir.

ATR, WVF çizgisinin etrafında 3D bant bölgesi oluşturmak için kullanılır. Bant dört görsel katmana ayrılmıştır:

Dış 3D Bölge
Orta 3D Bölge
İç 3D Bölge
Çekirdek 3D Bölge

Bu katmanlar derinlik hissi verir ve kullanıcının genişleme, daralma ve olası breakout bölgelerini daha rahat görmesini sağlar.

OMEGA GÜÇ SKORU

Omega Skoru dört ana bileşenden oluşur:

1. Trend Gücü
   EMA 21, EMA 55 ile karşılaştırılır.
   EMA 21, EMA 55’in üzerindeyse trend gücü pozitiftir.
   EMA 21, EMA 55’in altındaysa trend gücü negatiftir.

2. RSI Gücü
   RSI 55 üzerindeyse pozitif momentum kabul edilir.
   RSI 45 altındaysa negatif momentum kabul edilir.
   RSI 45 ile 55 arasındaysa nötr bölge kabul edilir.

3. WVF Gücü
   Fiyat WVF çizgisinin üzerindeyse WVF gücü pozitiftir.
   Fiyat WVF çizgisinin altındaysa WVF gücü negatiftir.

4. Hacim Gücü
   Hacim 20 periyotluk ortalamanın üzerindeyse ve mum pozitifse hacim boğaları destekler.
   Hacim 20 periyotluk ortalamanın üzerindeyse ve mum negatifse hacim ayıları destekler.
   Hacim zayıfsa hacim gücü nötr kabul edilir.

Bu dört güç değeri birleştirilir ve 0 ile 100 arasında yüzdelik Omega Skoru oluşturulur.

Omega Skoru 55 üzerindeyse pozitif baskı öne çıkar.
Omega Skoru 45 altındaysa negatif baskı öne çıkar.
45 ile 55 arası karar, denge veya nötr bölge olarak okunur.

GÖSTERGE NASIL KULLANILMALI?

En iyi trade bölgeleri yalnızca skorla oluşmaz. Güçlü kurulumlar; Omega Skoru, yeşil bant, WVF çizgisi ve fiyat davranışı aynı yönü desteklediğinde oluşur.

Daha sağlıklı yükseliş bölgeleri için:

Omega Skoru 55 üzerinde olmalı.
Fiyat WVF çizgisinin üzerinde olmalı.
Bant yeşil olmalı.
EMA trendi pozitif olmalı.
RSI nötr bölgenin üzerinde olmalı.
Hacim hareketi desteklemeli.
Power node dip bölgesinde veya sıkışma sonrası oluşmalı.

Daha sağlıklı düşüş bölgeleri için:

Omega Skoru 45 altında olmalı.
Fiyat WVF çizgisinin altında olmalı.
Bant kırmızı olmalı.
EMA trendi negatif olmalı.
RSI nötr bölgenin altında olmalı.
Hacim satış baskısını desteklemeli.
Power node tepe bölgesinde veya sıkışma sonrası oluşmalı.

Yeşil bant tek başına kullanılmamalıdır. Omega Skoru da tek başına kullanılmamalıdır. En güçlü okuma, görsel bant ile skor aynı anda aynı yönü gösterdiğinde oluşur.

BANT DARALMASI VE BREAKOUT MANTIĞI

Bu göstergenin en önemli bölümlerinden biri 3D ATR bandıdır.

Bant daraldığında, sıkıştığında veya görsel olarak inceldiğinde piyasanın daha büyük bir harekete hazırlandığı düşünülebilir. Bu bölgeler breakout hazırlık alanları olabilir.

Fakat bant daralması tek başına yön garantisi vermez. Yön şu parçalarla teyit edilmelidir:

Omega Skoru
WVF çizgisi konumu
Fiyatın bandın üstüne veya altına kapanış yapması
Hacim artışı
EMA trend yönü
RSI gücü

En iyi breakout bölgeleri genellikle fiyat WVF bandı etrafında sıkışırken, bant daralırken ve ardından Omega Skoru ile hacim artışı eşliğinde fiyatın banttan uzaklaşmasıyla oluşur.

Pozitif breakout için fiyatın WVF üst bölgesinin üzerine çıkması, Omega Skorunun pozitif tarafa dönmesi ve bant renginin hareketi desteklemesi beklenebilir.

Negatif breakout için fiyatın WVF alt bölgesinin altına inmesi, Omega Skorunun negatif tarafa dönmesi ve bant renginin hareketi desteklemesi beklenebilir.

POWER NODE NOKTALARI

Power Node noktaları pivot tabanlı görsel işaretlerdir. Onaylanmış tepe ve dip bölgelerinde görünürler. Node yanında görünen rakam mevcut Omega Skorunu gösterir.

Bu noktalar dönüş bölgelerinde piyasa gücünü okumak için kullanılır.

Dip pivot bölgesinde yüksek Omega Skoru, toparlanma veya alım baskısı ihtimalini güçlendirebilir.
Tepe pivot bölgesinde düşük Omega Skoru, dağıtım veya satış baskısı ihtimalini güçlendirebilir.
Nötr skorlu pivotlar dikkatli değerlendirilmelidir çünkü piyasa yatay veya kararsız olabilir.

Power Node noktaları otomatik al/sat sinyali gibi görülmemelidir. Bunlar teyit işaretleridir. En sağlıklı kullanım; node skoru, bant rengi, WVF çizgisi, trend ve hacim birlikte değerlendirildiğinde oluşur.

PANEL OKUMA

Panel göstergenin iç durumunu gösterir.

OMEGA toplam birleşik güç yüzdesini gösterir.
TREND EMA 21 ve EMA 55 ilişkisini gösterir.
RSI momentum durumunu gösterir.
WVF fiyatın WVF çizgisinin üzerinde mi altında mı olduğunu gösterir.
VOLUME mevcut hacmin güçlü mü zayıf mı olduğunu gösterir.
ATR mevcut volatiliteyi gösterir.
SIGNAL birleşik okuma sonucunu STRONG-BUY, STRONG-SELL veya HOLD olarak verir.
POWERS trend ve hacim güç değerlerini gösterir.

Panel tek başına değil, grafik yapısıyla birlikte okunmalıdır. Panel karar destek alanıdır.

EN SAĞLIKLI KULLANIM

En güçlü kurulumlar sistemin birden fazla parçası aynı yönü gösterdiğinde oluşur:

Yeşil bant + Omega 55 üzeri + fiyat WVF üzerinde + pozitif trend + güçlü hacim = daha sağlıklı yükseliş bölgesi.

Kırmızı bant + Omega 45 altı + fiyat WVF altında + negatif trend + güçlü hacim = daha sağlıklı düşüş bölgesi.

Daralan bant + artan hacim + WVF bölgesinden breakout + skor teyidi = olası güçlü trade bölgesi.

Nötr skor + karışık bant + zayıf hacim = bekleme veya işlemden uzak durma bölgesi.

Bu gösterge, kullanıcıyı tek bir sinyale bağlı kalmaktan uzaklaştırmak ve birleşik kanıtlarla daha sağlıklı karar vermeye yönlendirmek için tasarlanmıştır.

ÖNEMLİ NOT

Hiçbir gösterge piyasayı kesin olarak tahmin edemez. OMEGA WVF 3D Power Nodes bir karar destek ve görsel analiz aracıdır. En verimli kullanım; fiyat aksiyonu, risk yönetimi, üst zaman dilimi yönü ve kişisel işlem kurallarıyla birlikte yapılır.
`},{id:"volflow",shortTitle:"Volatility Price Flow",title:"Volatility Price Flow",author:"Texmoonbeam",url:"https://www.tradingview.com/script/bIltvgis-Volatility-Price-Flow/",description:`Capitalize on market volatility with our new volatility price flow indicator. We have designed this indicator to process historical price movements and indicate when price may have reached exhaustion in the context of current volatility.

This is achieved by taking the price deviation from a user defined moving average, and applying a weighting to the deviations from the candle body and candle wick on both buy side and sell side, over a user defined period. The period of the base moving average, type of moving average and the period of the historical price deviations can all be modified. This creates a typical 'band' style indicator, though with a unique characteristic that the buy and sell side vary independently as well as the band expansion being based on weighted variables tied to the actual price changes, rather than just a standard deviation the moves uniformly.

Additionally, these bands can be merged with an anchored vwap - we do this so that the deviations of price from the moving average can include a more volume based approach to identifying potential pivots.

The end result is an indicator that reflects the current market price movements, identifies and capitalizes on impulsive or beginning moves to indicate potential tops / bottoms / reversals.

The signals are simple - anytime price closes within a band, having been outside the band, a signal is displayed. As a basic guide to setting the indicator up for the first time, we suggest reducing all of the multipliers to a value less than 1. Then gradually increase each one, until the signals reduce in quantity and improve in quality, starting with the price deviation multiplier, then the volatility multiplier and finally the expansion multiplier.

Last of all, alerts can be created based on the current chart timeframe and indicator settings, simply by adding an alert that uses the built in buy or sell signal.

Note: We cannot guarantee the accuracy of the signals provided, since the user creates the signals by modifying the settings, and as such we can take no responsibility for any trading losses incurred using the indicator and highly encourage all users to manage their risk and only risk what you can afford to lose.`},{id:"vesper",shortTitle:"Vesper Structure Ledger",title:"Vesper Structure Ledger [JOAT]",author:"officialjackofalltrades",url:"https://www.tradingview.com/script/AoyVyHM5-Vesper-Structure-Ledger-JOAT/",description:`[b]Vesper Structure Ledger [JOAT][/b]

[b]Introduction[/b]

Vesper Structure Ledger is an open-source market structure indicator built around KAMA trend context, pivot-based BOS and CHoCH events, liquidity sweeps, equal high/low probes, premium/discount zones, demand/supply boxes, right-side structural rails, managed signal boxes, and a top-right dashboard.

The script is intended to make structure easier to read without relying on arrows or cluttered labels. It distinguishes continuation structure from potential character shifts, then adds trend, impulse, volume, and higher-timeframe context before qualifying stronger events.

[image]https://www.tradingview.com/x/ixPhsd97/[/image]

[b]Core Concepts[/b]

[b]1. KAMA Trend Core[/b]

The KAMA engine uses an efficiency ratio to adapt smoothing. When price moves efficiently, the trend line responds faster. In noisy conditions, it slows down and reduces whipsaw sensitivity.

[b]2. Pivot Structure Memory[/b]

Confirmed pivot highs and lows are stored as structural references. These levels become the next possible break points for BOS or CHoCH events.

[pine]
// Conceptual summary
// pivot high and pivot low become current structure rails
// confirmed closes through those rails create BOS or CHoCH events
[/pine]

[b]3. BOS vs CHoCH[/b]

A Break of Structure confirms continuation in the current structural direction. A Change of Character marks a break against that direction and can signal a potential shift. Vesper also tracks BOS counts before allowing some character changes to carry more weight.

[b]4. Sweeps and Equal Levels[/b]

Liquidity sweeps occur when price probes beyond a swing level and closes back through it. Equal high and equal low probes mark nearby repeated liquidity levels.

[b]5. Demand/Supply and Managed Structure Map[/b]

Confirmed qualified signals can create demand or supply zones and a managed visual box with entry, invalidation, and target levels. These levels are for context and planning only.

[b]Features[/b]

[list]
[*][b]Adaptive KAMA trend line:[/b] Efficiency-ratio smoothing for trend context
[*][b]BOS and CHoCH logic:[/b] Separates continuation breaks from possible character shifts
[*][b]BOS-count gating:[/b] Adds context before stronger reversal interpretation
[*][b]Liquidity sweeps:[/b] Detects confirmed wick-and-reclaim events around swing levels
[*][b]Equal high/low probes:[/b] Marks repeated nearby liquidity levels
[*][b]Premium/discount fill:[/b] Shows position inside the recent structure range
[*][b]Demand and supply boxes:[/b] Projects reaction zones from qualified structure
[*][b]Right-side rails:[/b] Labels KAMA, swing high, swing low, and equilibrium
[*][b]Managed signal box:[/b] Displays entry, invalidation, and target levels
[*][b]Top-right dashboard:[/b] Shows trend, KAMA, slope, structure, BOS count, sweep, equal level, context, impulse, targets, and state
[/list]

[b]Input Parameters[/b]

[b]Trend Core:[/b]
[list]
[*]KAMA Length
[*]Fast Period
[*]Slow Period
[*]Source
[/list]

[b]Structure Core:[/b]
[list]
[*]Pivot Left and Pivot Right
[*]Structure Objects
[*]Show BOS
[*]Show CHoCH
[*]Show Target Lines
[/list]

[b]Liquidity Core:[/b]
[list]
[*]Show Liquidity Sweeps
[*]Sweep Lookback
[*]Sweep Buffer ATR
[*]Show Equal Levels
[/list]

[b]How to Use This Indicator[/b]

[b]Step 1: Read trend context[/b]
Use KAMA and the dashboard trend row to understand whether price is above or below the adaptive trend.

[b]Step 2: Watch BOS and CHoCH[/b]
BOS events suggest continuation. CHoCH events warn that character may be changing.

[b]Step 3: Mark liquidity[/b]
Sweeps and equal-level probes identify areas where price has tested or reclaimed liquidity.

[b]Step 4: Use zones as references[/b]
Demand/supply boxes and right-side rails help frame current structure. They are not automatic entries.

[b]Indicator Limitations[/b]

[list]
[*]Pivot-based structure confirms after the right-side pivot window completes
[*]CHoCH events can fail in strong continuation markets
[*]Sweeps require confirmed closes and may appear after the wick forms
[*]Zone boxes are contextual references, not assurances of support or resistance
[/list]

[b]Originality Statement[/b]

Vesper Structure Ledger combines adaptive KAMA trend state, pivot structure, BOS/CHoCH classification, BOS-count context, sweep logic, equal-level probes, premium/discount mapping, projected demand/supply boxes, and managed structure rails in one open-source Pine v6 tool. The purpose is to create a cohesive structure ledger, not a collection of unrelated labels.

[b]Disclaimer[/b]

This script is for educational and informational use only. It is not financial advice and does not predict future market behavior. Always use independent analysis and risk management.

-Made with passion by jackofalltrades
`},{id:"smc200",shortTitle:"SMC PRO EMA200",title:"SMC PRO EMA 200 + Auto Targets [Thomas-Sterling]",author:"Thomas-Sterling",url:"https://www.tradingview.com/script/QDF9oLAu-SMC-PRO-EMA-200-Auto-Targets-Thomas-Sterling/",description:`Introducing SMC PRO, a Smart Money Concepts indicator designed to help traders analyze market structure, identify potential trend changes and visualize important trading levels directly on TradingView.
This indicator combines BOS, CHoCH, Order Blocks, Fair Value Gaps, liquidity-related structure and EMA 200 with automatic Entry, Stop Loss and Take-Profit levels.
🔹KEY FEATURES
🔹1.Break of Structure (BOS)
Identifies potential bullish and bearish breaks of previously confirmed swing levels.
Helps traders analyze possible market structure continuation.
🔹2. Change of Character (CHoCH)
Highlights potential changes in market structure.
Bullish CHoCH may indicate a potential shift toward bullish price action.
Bearish CHoCH may indicate a potential shift toward bearish price action.
🔹3. EMA 200 Trend Analysis
Displays the 200-period Exponential Moving Average directly on the chart.
Price above EMA 200 may indicate bullish conditions.
Price below EMA 200 may indicate bearish conditions.
An optional EMA filter can restrict automatic trade levels to setups aligned with the EMA direction.
🔹4. Automatic Entry & Stop Loss
Calculates potential Entry levels when a qualifying BOS or CHoCH occurs.
BUY Stop Loss is placed at the latest confirmed swing low.
SELL Stop Loss is placed at the latest confirmed swing high.
Separate horizontal lines and price labels make trade levels easier to read.
🔹5. Three Automatic Take-Profit Targets
TP1 — Risk-to-Reward 1:1.
TP2 — Risk-to-Reward 1:2.
TP3 — Risk-to-Reward 1:3.
Risk-to-reward settings can be customized.
Targets are calculated from the entry-to-stop-loss distance and do not guarantee that price will reach them.
🔹6. Order Blocks (OB)
Highlights the latest detected bullish and bearish Order Block zones.
Blue zones represent bullish Order Blocks.
Red zones represent bearish Order Blocks.
Helps traders study potential areas of buying or selling interest.
🔹7. Fair Value Gaps (FVG)
Detects bullish and bearish three-candle price imbalances.
Aqua zones indicate bullish FVGs.
Orange zones indicate bearish FVGs.
Helps traders visualize potential imbalance and retracement areas.
🔹8. Equal Highs & Equal Lows
Identifies potential EQH and EQL levels using a configurable ATR-based tolerance.
Helps traders visualize areas where liquidity may be concentrated.
🔹9. Strong Highs & Weak Lows
Displays simplified Strong High, Strong Low, Weak High and Weak Low structure references.
Helps traders interpret potential market structure direction.
🔹10. Trading Alerts
Bullish BOS alerts.
Bearish BOS alerts.
Bullish CHoCH alerts.
Bearish CHoCH alerts.
Automatic BUY and SELL level alerts.
Bullish and bearish FVG alerts.
🔹HOW DOES IT WORK?
🔹Step 1: The indicator identifies confirmed swing highs and swing lows.
🔹Step 2: It detects qualifying bullish or bearish structure breaks.
🔹Step 3: It classifies the break as BOS or CHoCH according to the previous structure state.
🔹Step 4: When the required conditions are met, it calculates potential Entry, Stop Loss and three Take-Profit levels.
🔹Step 5: Traders can use EMA 200, Order Blocks, FVGs and EQH/EQL as additional chart-analysis tools.
🔹Step 6: Traders can configure TradingView alerts for supported conditions.
https://www.tradingview.com/x/lH6TeB8l/
🔹HOW TO USE
Add SMC PRO to your TradingView chart.
Start by testing on the 1-hour timeframe.
Review the overall market trend using EMA 200.
Observe BOS, CHoCH, Order Blocks and FVG zones.
Review the automatic trade levels before making any decision.
Backtest the indicator on your preferred market and timeframe.
Use a demo account before considering live trading.
🔹SUPPORTED MARKETS
GOLD — XAUUSD. Bitcoin — BTCUSD. US Oil — USOIL.
Forex pairs and other supported TradingView symbols.`},{id:"reactivetrail",shortTitle:"Reactive Trail",title:"Reactive Trail System [WillyAlgoTrader]",author:"WillyAlgoTrader",url:"https://www.tradingview.com/script/73fIFFEV-Reactive-Trail-System-WillyAlgoTrader/",description:`[b]📊 Reactive Trail System (RTS)[/b] is an overlay trend-following indicator that combines a momentum-adaptive trailing stop, a dual volatility engine, a 0–100 signal quality score, and a complete trade-management layer (Entry / SL / TP1–TP3 / break-even) — all tracked live on a sectioned dashboard with win-rate statistics.

The core insight: a trailing stop should not have a fixed width. When momentum is strong, price moves cleanly and the trail can hug price to lock in profit. When momentum fades, price gets noisy and the trail must widen to survive the chop. RTS measures momentum every bar and reshapes the trail width automatically — up to 40% tighter in strong moves — so one setting adapts to changing conditions instead of being permanently too tight or too loose.

If you are new to trailing stops: think of the trail as a colored line that follows price from below in an uptrend (green) and from above in a downtrend (red). As long as price stays on the right side of the line, the trend is alive. When price closes through the line, the trend flips — and RTS turns that flip into a fully managed trade idea with a stop-loss and three targets drawn on the chart for you.

Works on all markets (crypto, forex, stocks, indices, commodities) and all timeframes.

[b]🧩 WHY THESE COMPONENTS WORK TOGETHER[/b]

A classic supertrend-style trail has three chronic problems. First, its width is fixed — the same multiplier that protects you in chop gives back too much profit in a strong trend. Second, a raw trail flip says nothing about signal quality — a flip in dead, low-volume conditions looks identical to a flip with real participation. Third, a flip is not a trade — you still have to decide where the stop goes, where the targets go, and when to move to break-even.

RTS solves all three with one integrated pipeline:

[b]Baseline MA (6 engines) → Dual volatility measure (ATR + StDev) → RSI momentum engine → Adaptive trail width → Ratcheting trail state machine → HTF bias + volume filters → 0–100 signal score → Wick-anchored SL + TP1/TP2/TP3 → Break-even automation → Trade outcome statistics[/b]

The baseline MA defines the anchor the trail hangs from. The volatility engine defines the raw distance. The RSI momentum engine then compresses that distance when momentum is strong — this is what makes the trail "reactive" rather than static. The ratcheting state machine guarantees the trail only ever tightens in the trade's favor (it never backs away from price). The HTF and volume filters decide whether a flip is allowed to become a trade. The scoring engine grades every entry so you can tell an A-setup from a C-setup at a glance. The risk engine converts the signal into concrete levels anchored to real market structure (the signal bar's wick), and the trade engine tracks every touch, break-even move, stop-out and reversal — feeding honest statistics back to the dashboard.

Remove any link and the chain breaks: without momentum adaptation the trail is just another supertrend; without filters every flip fires; without the wick-anchored stop the levels ignore structure; without outcome tracking you never learn how the system actually behaves on your market.

[b]🔍 WHAT MAKES IT ORIGINAL[/b]

1️⃣ [b]Momentum-adaptive trail width — the trail breathes with the market.[/b]

Instead of a fixed multiplier, RTS computes a momentum distance from the smoothed RSI and uses it to compress the trail:

 — momDist = min(|RSI_smoothed − 50| / 50, 1.0) — 0 means dead-center momentum, 1 means extreme
 — effectiveMultiplier = TrailMultiplier × (1 − Adaptivity × momDist × 0.4)
 — trailOffset = volatility × effectiveMultiplier

With default Trail Multiplier 2.0 and Adaptivity 1.0, the trail runs at full width in neutral conditions and tightens by up to 40% when RSI pushes toward extremes. Set Adaptivity to 0 and you get a classic fixed-width trail; the default 1.0 gives maximum adaptation. RSI length 13 with EMA smoothing 3 keeps the width changes calm instead of jittery.

Why this matters: strong momentum = clean price movement = you can afford a tight trail that protects open profit. Weak momentum = noise = the trail widens automatically so you don't get shaken out.

2️⃣ [b]Dual volatility engine — ATR, StDev, or a stabilized Hybrid.[/b]

Trail distance can be measured three ways (Volatility Length default 13):

 — ATR: classic bar-range volatility
 — StDev: close-to-close dispersion
 — Hybrid (default): (ATR + StDev) / 2

ATR reacts to wicks and gaps; StDev reacts to closing dispersion. Averaging them dampens the weakness of each — a single wild wick inflates ATR but barely moves StDev, so the Hybrid stays stable where a pure-ATR trail would suddenly balloon.

3️⃣ [b]Six baseline engines including KAMA and T3 — with a volume-safety fallback.[/b]

The trail anchors to a baseline MA selectable from HMA, ALMA (default, length 21), KAMA, T3, VWMA and EMA. KAMA and T3 are computed from their full formulas internally (Kaufman efficiency-ratio smoothing constant sc = (ER × (fast − slow) + slow)², and Tillson's six-stage EMA cascade with a = 0.7). If you pick VWMA on an instrument whose data feed reports no volume (common on some forex feeds), RTS silently falls back to EMA instead of plotting garbage.

4️⃣ [b]Ratcheting trail state machine — the stop never retreats.[/b]

In a bull regime the trail is trail = max(previous trail, baseline − offset): it can only rise. In a bear regime it can only fall. A flip requires a full bar [b]close[/b] beyond the trail — intrabar wicks through the line do not flip the trend. This one-way ratchet is what makes the line usable as an actual trailing stop rather than a wavy band.

5️⃣ [b]Non-repainting HTF bias filter.[/b]

Optional filter: longs only when the higher timeframe (default 240 = 4H) closes above its 50 EMA, shorts only below. The HTF request uses the last [b]closed[/b] HTF bar (index [1] with lookahead), so the bias never changes retroactively — what you see in a live chart is what a backtest would have seen.

6️⃣ [b]Signal quality score 0–100 — every entry is graded, not just fired.[/b]

Each entry gets a transparent confluence score:

 — Momentum component (0–40): min(momDist / 0.6, 1) × 40
 — Volume component (0–30): participation vs the 20-bar volume SMA, clamped; fixed 15 when the feed has no volume
 — HTF alignment (10 or 30): 30 when the higher timeframe agrees with the trade direction, 10 when it doesn't

The score is shown in the BUY/SELL label tooltip, in the dashboard "Last signal" row, and in every entry alert. A 90-score long (strong momentum, heavy volume, HTF agrees) and a 45-score long are both valid flips — but you instantly know which one deserves full size.

7️⃣ [b]Wick-anchored stop-loss — structure-aware risk, not a blind ATR offset.[/b]

Default SL mode anchors the stop to the signal bar's actual wick:

 — Long SL = min(low − 0.25 × ATR, close − 0.5 × ATR)
 — Short SL = max(high + 0.25 × ATR, close + 0.5 × ATR)

The 0.25 × ATR buffer sits the stop just beyond the wick (where stop-hunts reach), and the 0.5 × ATR minimum distance prevents absurdly tight stops on small-bodied signal bars. A classic fixed ATR mode (SL = entry ± multiplier × ATR, ATR length 14) is available too. Targets are pure R-multiples of the [b]actual[/b] risk: TP = entry ± risk × multiplier.

Four one-click risk presets: Conservative (SL 2.5×ATR, TP 1R/2R/4R), Balanced (default: 1.5×ATR, 1R/2R/3R), Aggressive (1.0×ATR, 1.5R/2.5R/4R), Scalping (0.8×ATR, 0.8R/1.5R/2R), plus a fully manual Custom preset with input validation (TP1 < TP2 < TP3 enforced).

8️⃣ [b]Full trade lifecycle engine with honest intrabar rules.[/b]

RTS doesn't just draw levels — it tracks the trade like a journal:

 — Hits are checked only on [b]confirmed[/b] bars, and never on the entry bar itself (entry-bar guard)
 — TP-priority model: if a bar touches both a TP and the SL, the TP touch registers first (this optimistic assumption is disclosed right in the dashboard tooltip)
 — Break-even automation: once TP1 is touched, the stop moves to entry; a BE moved this bar cannot stop you out on the same bar
 — Opposite confirmed signal reverses the position (closes the old trade, opens the new one)
 — Win definition is fixed and transparent: a trade counts as a WIN once TP1 has been touched (TP3 close, BE stop-out after TP1, or reversal after TP1); closed before TP1 = loss

9️⃣ [b]Persistent trade visualization.[/b]

Entry (subtle dotted), SL (solid, prominent) and TP1/TP2/TP3 (dashed) lines extend with the live trade. When a TP is touched, its line turns solid teal with a ✓ on the label. When break-even activates, the original SL line dims to a record and the entry label is annotated "→ SL (BE)". After the trade closes, the drawing persists as a record until the next entry replaces it — you can scroll back and see exactly how each trade resolved.

🔟 [b]Dashboard 2.0 with period-filtered statistics.[/b]

A sectioned panel (Market / Trade / Stats — each toggleable, position and font size configurable):

 — Market: trend direction, trend age in bars, HTF bias, smoothed RSI, last signal with score and bars-ago
 — Trade: entry, SL (with "BE @" marker), TP1–TP3 with ✓ checkmarks, R:R at TP1, SL distance in % — collapses to one row when flat
 — Stats: closed trades, wins, losses, win rate with a ▰▱ gauge, and a "Form" strip of the last 10 results

The win-rate window is selectable: last 24 Hours, last 30 Days, or All-Time — computed from timestamped trade closures kept in a rolling 31-day buffer. Statistics reset on chart reload, and this is disclosed directly in the dashboard tooltips.

[b]📖 HOW IT WORKS — CALCULATION FLOW[/b]

[b]Step 1 — Baseline:[/b] the selected MA engine (ALMA 21 by default) is computed as the trail anchor.

[b]Step 2 — Volatility:[/b] ATR and StDev over 13 bars are combined per the selected engine into one volatility measure.

[b]Step 3 — Momentum:[/b] RSI(13) is EMA-smoothed(3); its distance from 50 (normalized 0–1) compresses the trail multiplier by up to 40%.

[b]Step 4 — Trail update:[/b] the ratcheting state machine raises the trail in bull regimes / lowers it in bear regimes; a confirmed close through the trail flips the regime.

[b]Step 5 — Filtering:[/b] the flip becomes an entry signal only if it passes the optional HTF bias and volume-confirmation filters, on a confirmed bar, after the warm-up period.

[b]Step 6 — Scoring:[/b] the entry is graded 0–100 from momentum, volume participation and HTF alignment.

[b]Step 7 — Risk placement:[/b] SL is anchored to the signal bar's wick (or fixed ATR), TP1–TP3 are projected as R-multiples of the actual risk per the active preset.

[b]Step 8 — Trade tracking:[/b] every confirmed bar is checked for TP touches, break-even activation, stop-out or reversal; outcomes update the win/loss statistics and the Form strip.

[b]📖 HOW TO USE[/b]

🎯 [b]Quick start:[/b]
 1. Add the indicator to your chart. Defaults (ALMA 21, Hybrid volatility, Balanced preset) are ready to use.
 2. Wait for a ▲ BUY or ▼ SELL label — hover it to see the score, RSI, SL and TP1.
 3. Check the dashboard: score of the last signal, HTF bias, and current R:R.
 4. Prefer high-score signals (70+) where the HTF bias agrees with the trade direction.
 5. Manage by the drawn levels: partial at TP1 (stop moves to break-even automatically), remainder toward TP2/TP3 or until the trail flips.

👁️ [b]Reading the chart:[/b]
 — 🟢 Green trail line below price = bull regime; it can only rise
 — 🔴 Red trail line above price = bear regime; it can only fall
 — ▲ BUY / ▼ SELL labels = filtered, confirmed entries (tooltip shows score and levels)
 — Dotted line = entry reference · solid red = stop-loss · dashed green = TP1/TP2/TP3
 — Teal solid TP line with ✓ = target reached · dimmed SL + "→ SL (BE)" = stop moved to entry
 — Optional: soft trend fill between trail and baseline, and regime-colored candles

📊 [b]Dashboard fields:[/b]
 — Trend / Age: current regime and bars since the last flip
 — HTF Bias: higher-timeframe direction (Off when the filter is disabled)
 — RSI: the smoothed momentum value driving trail width
 — Last signal: direction · score (bars ago)
 — Entry / SL / TP1–TP3 / R:R / SL Dist: full live trade card
 — Trades / Wins / Losses / Win rate: statistics for the selected period (24H / 30D / All-Time)
 — Form: last 10 results, ▰ = win, ▱ = loss, newest on the right

🔧 [b]Tuning guide:[/b]
 — [b]Too many flips / whipsaws:[/b] raise Trail Multiplier toward 2.5–3.0, raise Baseline Length toward 34–55, or enable the HTF Bias Filter
 — [b]Exits feel too late:[/b] lower Trail Multiplier toward 1.8, or keep Adaptivity at 1.0 so strong momentum tightens the trail
 — [b]Trail width feels jumpy:[/b] lower Momentum Adaptivity to 0.4–0.6 or raise Momentum Smoothing to 5–8
 — [b]Too few signals:[/b] disable the volume filter, or shorten Baseline Length toward 13–21
 — [b]Stops too tight on your market:[/b] switch the preset to Conservative, or use ATR mode with a higher SL multiplier
 — [b]Scalping lower timeframes:[/b] Scalping preset + Volatility Length 10 + consider HMA baseline


[b]⚙️ KEY SETTINGS[/b]

⚙️ [b]Main:[/b]
 — [b]Baseline MA Type[/b] (default ALMA): trail anchor engine — HMA / ALMA / KAMA / T3 / VWMA / EMA
 — [b]Baseline Length[/b] (default 21): higher = smoother, fewer flips
 — [b]Momentum (RSI) Length[/b] (default 13) and [b]Smoothing[/b] (default 3): the adaptive-width driver
 — [b]Volatility Engine[/b] (default Hybrid) and [b]Length[/b] (default 13)
 — [b]Trail Multiplier[/b] (default 2.0): base trail distance in volatility units
 — [b]Momentum Adaptivity[/b] (default 1.0): 0 = fixed width, 1 = up to 40% tightening

🔍 [b]Filters:[/b]
 — [b]HTF Bias Filter[/b] (default off) + [b]Higher Timeframe[/b] (default 240): trade only with the bigger trend
 — [b]Volume Confirmation[/b] (default off) + [b]Threshold[/b] (default 1.2 × SMA20): require real participation; auto-bypassed on no-volume feeds

🛡️ [b]Risk Management:[/b]
 — [b]Risk Preset[/b] (default Balanced): Conservative / Balanced / Aggressive / Scalping / Custom
 — [b]SL Mode[/b] (default Wick-Anchored): structure-based stop or fixed ATR
 — [b]ATR Length[/b] (default 14), [b]SL / TP1 / TP2 / TP3 multipliers[/b] (Custom preset)
 — [b]Break-Even After TP1[/b] (default on)
 — SL/TP lines, labels, % distance and per-line styles are all configurable

🎨 [b]Visual:[/b]
 — Theme Auto / Dark / Light (auto-detects chart background), trail / baseline / fill / labels / candle-coloring toggles, font sizes, bull & bear colors

📊 [b]Dashboard:[/b]
 — Show/hide the panel and each section, position (4 corners), font size, Win Rate Period (24 Hours / 30 Days / All-Time)

[b]🔔 ALERTS[/b]

 — 🟢 LONG / 🔴 SHORT — entry with price, SL, TP1–TP3, R:R and score; plain text or JSON webhook payload for bot integration
 — 🎯 TP1 HIT / 🎯🎯 TP2 HIT — target touches
 — 🏆 TP3 HIT — final target, trade closed
 — 🛑 SL HIT / 🛡️ BE STOP-OUT — stop-outs with entry and stop price
 — 🛡️ BREAK-EVEN — stop moved to entry after TP1
 — 🔄 REVERSAL — opposite signal closed the trade and opened the other direction
 — ▲ / ▼ FLIP (optional, informational) — trail flipped but the entry was blocked by filters

All alerts fire once per confirmed bar close. Set up a single alert with "Any alert() function call" and toggle the categories you want in the settings.

[b]⚠️ IMPORTANT NOTES[/b]

 — 🚫 [b]No repainting.[/b] Signals require barstate.isconfirmed; a flip needs a full bar close through the trail; the HTF filter reads only the last closed higher-timeframe bar; all alerts use bar-close frequency. What you see on historical bars is what the live chart produced.
 — 📐 [b]Intrabar assumption disclosed.[/b] When a single bar touches both a TP and the SL, the TP registers first (optimistic model). This is stated in the dashboard tooltip so the statistics are interpreted correctly.
 — 📐 [b]Statistics are session-based.[/b] Win/loss counts and the Form strip are computed from the loaded chart history and reset on chart reload. Past performance does not guarantee future results.
 — ⚖️ [b]Scope.[/b] RTS is a trend-following system — like any trail-based approach it performs best in trending conditions and will flip more often in tight ranges. Use the HTF and volume filters and the score to skip low-quality environments.
 — 🛠️ [b]This is an analysis tool, not an automated trading bot.[/b] It identifies trend regimes, grades entries, and draws structured risk levels — trade decisions remain yours.
 — 🌐 Works on all markets and timeframes. Instruments without volume data are handled automatically (VWMA falls back to EMA, the volume filter bypasses, scoring uses a neutral volume component).

The indicator is completely free.`},{id:"psar200macd",shortTitle:"SAR + EMA200 + MACD",title:"Parabolic SAR + EMA 200 + MACD Signals",author:"Saleh_Toodarvari",url:"https://www.tradingview.com/script/eevVxLxD-Parabolic-SAR-EMA-200-MACD-Signals/",description:`Parabolic SAR + EMA 200 + MACD Signals Indicator, a powerful tool designed to help traders identify optimal entry points in the market.

This indicator combines three popular technical indicators: Parabolic SAR (Stop and Reverse), EMA200 (Exponential Moving Average 200) and MACD (Moving Average Convergence Divergence) - to provide clear and concise buy and sell signals based on market trends.

The MACD component of this indicator calculates the difference between two exponentially smoothed moving averages, providing insight into the trend strength of the market. The Parabolic SAR component helps identify potential price reversals, while the EMA200 acts as a key level of support and resistance, providing additional confirmation of the overall trend direction.

Whether you're a seasoned trader or just starting out, the MACD-Parabolic SAR-EMA200 Indicator is a must-have tool for anyone looking to improve their trading strategy and maximize profits in today's dynamic markets.

[b]Buy conditions[/b]
[list]
[*] The price should be above the EMA 200
[*] Parabolic SAR should show an upward trend
[*] MACD Delta should be positive
[/list]

[b]ُSell conditions[/b]
[list]
[*] The price should be below the EMA 200
[*] Parabolic SAR should show an downward trend
[*] MACD Delta should be negative
[/list]
`},{id:"adaptiveSTai",shortTitle:"Adaptive SuperTrend AI",title:"Adaptive SuperTrend AI - Regime-Tuned [Dots3Red]",author:"Dots3Red",url:"https://www.tradingview.com/script/ZKzpGyvs-Adaptive-SuperTrend-AI-Regime-Tuned-Dots3Red/",description:`📈 [b]ADAPTIVE SUPERTREND AI — REGIME-TUNED [Dots3Red][/b]
Classic SuperTrend uses one fixed ATR multiplier forever. That single number is a compromise: tight enough to track trends closely, it whipsaws during ranges; wide enough to survive ranges, it lags badly once a real trend starts. This script replaces the fixed multiplier with one that changes based on what kind of market is actually happening, using the same regime-detection engine shared across the Dots3Red catalog.


🧠 [b]THE REGIME ENGINE[/b]
Every bar is classified into one of four states using ADX and the Choppiness Index together:

• 📈 TRENDING — ADX confirms directional strength and Choppiness confirms low chop
• 🔁 RANGING — the opposite: weak directional strength, high chop
• ⚡ VOLATILE — current ATR has expanded well beyond its baseline, regardless of direction or chop
• ❔ UNCERTAIN — none of the above conditions are clearly met

The raw regime reading is smoothed by taking the most frequent classification over a short lookback window, so a single noisy bar can't flip the regime label back and forth.


🤔 [b]WHY RANGING GETS THE WIDEST BAND, NOT TRENDING[/b]
This is the part that looks backwards at first glance, so it's worth explaining directly. A ranging market chops back and forth around a mean — if the band were narrow here, ordinary noise would cross it constantly, causing false flips. So RANGING gets the widest multiplier (default 3.5×), letting normal chop stay inside the band. A TRENDING market is moving with genuine conviction, so a moderate multiplier (default 2.5×) tracks the move closely without giving back excessive profit before flipping on an actual reversal. VOLATILE conditions get the widest multiplier of all (default 4.5×) as a purely defensive setting, since sudden expansion is unpredictable by nature.

When the regime changes, the active multiplier doesn't jump to its new value instantly — it glides toward it over a configurable number of bars. This prevents the band from visibly teleporting on a regime transition, which would otherwise look jarring and could itself trigger a false flip right at the transition point.

The underlying band mechanics — the ratcheting upper/lower band logic, and a flip only when price closes beyond the active band — are the same as classic SuperTrend. Only the multiplier driving the band width is dynamic.


✅ [b]THE CONFIDENCE LAYER[/b]
A SuperTrend flip is a single binary event: price crossed the band, direction changed. This script adds a secondary read on how convincing that flip actually is, using 8 independent checks against the new direction:

1. Close vs. a trend moving average
2. MACD histogram sign
3. Recent higher-high / lower-low structure
4. Close vs. the SuperTrend's own midline (hl2)
5. RSI side of 50
6. +DI vs. -DI dominance
7. Volume above its moving average on a trend-direction bar
8. Whether the regime is currently TRENDING

Every confirmed flip shows this count directly on its label — "▲ 6/8" means 6 of the 8 checks currently agree with the new uptrend. A flip with 7/8 agreement and one with 3/8 are treated identically by the raw band mechanics, but this layer gives a way to distinguish a well-supported flip from a marginal one at a glance.


🎯 [b]FLIP WIN-RATE TRACKING[/b]
Each flip is graded once the following flip occurs: did price actually finish above the flip price (for an up-flip) or below it (for a down-flip) by the time direction changed again? This produces a running win rate — for example "58% (n=34)" — shown in the dashboard. It is a simple, honest measure of how the flips on this specific chart have actually played out, not a backtest or a promise about future flips.


🔒 [b]NON-REPAINTING[/b]
Flips, confidence readings, and labels are all evaluated only on confirmed (closed) bars. A flip that appears on the chart will not later disappear or move to a different bar as new price data arrives.


🎨 [b]VISUALS AND CUSTOMIZATION[/b]
The SuperTrend line and gradient fill are colored by current direction. Flip labels appear directly on confirmed flip bars with their confidence count. An optional background tint can shade the chart by current regime. All four core colors (bullish, bearish, volatile/warning, and uncertain/neutral) are fully customizable in settings, independent of the script's default palette.

The dashboard (position configurable) shows: current direction, current regime, the active ATR multiplier, the confidence count with a progress bar, the running flip win rate, and the raw ADX, Choppiness, and ATR ratio readings behind the regime classification.


🧭 [b]HOW TO USE[/b]
[b]👀 Reading the line and fill[/b] — the colored line and gradient fill show current direction at a glance. This is the same information classic SuperTrend gives you; the difference here is in how the band width behind that line was chosen.

[b]🧠 Check the regime before trusting the band width[/b] — the dashboard's Regime row tells you why the band is currently as wide (or narrow) as it is. A band that looks unusually wide isn't a bug — it likely means the engine has classified the market as RANGING or VOLATILE and widened defensively. Knowing the current regime helps set expectations for how the band will behave if conditions stay the same.

[b]✅ Use the confidence count to gauge flip quality, not to filter flips[/b] — every flip is real and non-repainting regardless of its confidence count. The count is a lens for judging how broadly supported a given flip is, not a gate that decides whether one occurs. A "▲ 7/8" flip and a "▲ 3/8" flip both mean the band was crossed; the number tells you how much independent agreement existed at that moment, which is useful context when deciding how much weight to put on that particular signal versus your own analysis.

[b]🎯 Watch the flip win rate as a running self-check on this chart[/b] — because it only starts once flips have accumulated and been graded, treat an early or low-sample win rate as inconclusive rather than a verdict. It becomes more informative the longer the script runs on a given symbol and timeframe.

[b]🔔 Regime changes are themselves informative[/b] — the alert for a regime change fires independently of any flip. A shift from RANGING to TRENDING, for example, can be useful context on its own, since it signals the band is about to glide toward a different multiplier even before any flip occurs.

[b]🚫 This script describes band behavior, not entries or exits[/b] — it does not tell you when to open or close a position. Use it as one input alongside price action, structure, and whatever other analysis you already rely on.


⚙️ [b]SETTINGS[/b]
[b]📈 SuperTrend Core[/b]
• ATR Length
• Factor — Trending / Ranging / Volatile / Uncertain — the four regime-driven multipliers
• Factor Transition (bars) — how gradually the multiplier glides between regimes

[b]🧠 Regime Engine[/b]
• ADX Length, Choppiness Length, ATR Baseline Period
• Trending / Ranging Thresholds — where the combined ADX+Choppiness score is classified
• Volatile ATR Multiple — how far above baseline ATR counts as volatility expansion
• Regime Smoothing — lookback window for the majority-vote smoothing

[b]✅ Confidence Layer[/b]
• Trend MA Length, RSI Length, Structure Lookback — parameters for the 8 confidence checks

[b]🎨 Visualization[/b]
• Gradient Fill, Flip Labels, Regime Background Tint — each toggleable independently
• Full color customization for all four regime/direction colors

[b]🖥️ Dashboard[/b]
• Show/hide, position


📝 [b]NOTES[/b]
The regime engine needs a short warm-up period before its smoothing window is fully populated; early bars on a fresh chart may show less stable regime labels than bars further along. The flip win rate starts empty and only becomes meaningful after several flips have occurred and been graded.


⚠️ [b]DISCLAIMER[/b]
This is an analytical and visualization tool. It does not generate trade signals and does not constitute financial advice. Historical flip win rate does not guarantee future performance.`},{id:"gann",shortTitle:"Gann Octave Pro",title:"Gann Octave Pro - Angles & Time Cycles",author:"TimePriceDecoder",url:"https://www.tradingview.com/script/aaYkgBW2-Gann-Octave-Pro-Angles-Time-Cycles/",description:` 🎯 Gann Octave Pro - Angles & Time Cycles

## Complete Gann Trading System - Price, Angles & Time in One Indicator

A professional-grade Gann analysis tool combining **Octave Price Levels**, **Gann Angles (1x1, 2x1, 1x2)**, and **Advanced Time Cycle Projections**. Perfect for traders seeking precision market timing through geometric confluence.

---

## 🌟 Key Features

### 📐 Octave Price Levels
- **5 Key Levels**: 0%, 25%, 50%, 75%, 100%
- **Color-Coded**: Green (support) → Blue (50% pivot) → Red (resistance) → Black (boundaries)
- **Dynamic Updates**: Auto-adjusts to swing structure
- **Trading Edge**: 50% level is the most powerful reversal zone

### 📏 Gann Angles
- **1x1 Angle** (Black) - Natural 45° trend line
- **2x1 Angle** (Red) - Steep acceleration zone
- **1x2 Angle** (Red) - Gradual support/resistance
- **Customizable Extension**: Fixed bars or % of swing length

### ⏰ Advanced Time Cycles 

**Three Calculation Methods:**

1. **Angle-Level Confluence** ⭐ (Recommended)
   - Calculates intersections of Gann angles with octave levels
   - Most sophisticated timing system
   - Based on price-time geometry

2. **Swing Duration** - Uses actual swing bar length

3. **Harmonic (Swing/8)** - Classic Gann harmonic division

**Cycle Visualization:**
- **Full Cycles** (Purple, solid) - Major turning points, labeled "◆ FC1 (176 bars) [50 ago]"
- **Sub-Cycles** (Blue, dotted) - Minor pivots, labeled "S1 [25]"
- **Mid-Cycles** (Orange, dashed) - Half-cycle inflection points
- **Past Display**: Shows 4 complete past cycles for validation
- **Future Projection**: Projects 8 future cycles for anticipation

---

## 🎯 How to Use

### Quick Start
1. Apply to chart (works all timeframes/instruments)
2. Select period: Default 44 bars (adjust based on timeframe)
3. Choose cycle method: "Angle-Level Confluence" for best results
4. Observe past cycles to validate timing accuracy

### Trading Strategies

**Triple Confluence Setup** (Highest Probability)
- Price at octave level (especially 50%)
- Price touches Gann angle (1x1 most reliable)
- Time cycle arrives (full cycle preferred)
- **Entry**: On confluence | **Stop**: Below/above octave level | **Target**: Next level

**Cycle Anticipation**
- Enter 1-2 bars before cycle line if price at octave level
- Exit at next cycle or target octave level
- **Edge**: Anticipate cycles instead of reacting

**Angle Breakout + Cycle**
- Price breaks 1x1 angle + next cycle within 20 bars
- Hold through cycle, exit at 2x1 angle or next major level

---

## ⚙️ Customization

### Period Selection (88-Based)
11 harmonic options: 3, 6, 11, 22, **44**, 88, 176, 352, 704, 1408, 2816 bars
- **Intraday** (15m-1h): Period 3-4
- **Swing Trading** (4h-Daily): Period 4-5
- **Position Trading** (Daily-Weekly): Period 5-6

### Visual Controls
- **Colors**: Independent for all elements
- **Line Widths**: Separate controls (1-5) for levels, angles, cycles
- **Label Size**: Tiny/Small/Normal/Large (unified)
- **Label Position**: Top/Middle/Bottom
- **Show/Hide**: Toggle any component

### Alerts
- 50% octave level breakouts
- Customizable messages

---

## 💡 Pro Tips

1. **Validate First**: Observe 2-3 past cycles before trading
2. **Adjust to Volatility**: High volatility = lower period (22-44), Low = higher (88-176)
3. **Multiple Timeframes**: Apply on different timeframes for confirmation
4. **Respect 50% Level**: Most powerful reversal zone in Gann theory
5. **Focus on Full Cycles**: Highest probability setups (◆ FC markers)
6. **Combine with Price Action**: Indicator shows WHERE/WHEN, price action shows HOW

---

## 🚀 What Makes It Unique

✅ **Intelligent Confluence Cycles** - Unique angle-level intersection calculation
✅ **Historical Validation** - See past cycles to trust future projections
✅ **Professional Design** - Color-coded hierarchy, clean labels, no clutter
✅ **Complete Automation** - Everything updates in real-time
✅ **Three-Dimensional Analysis** - Price + Angles + Time = complete picture

---

## 📊 Best Markets
- Stock indices (S&P 500, NASDAQ, Dow)
- Forex majors (EUR/USD, GBP/USD, USD/JPY)
- Commodities (Gold, Silver, Oil)
- Crypto (BTC, ETH)
- Liquid stocks

✅ Complete Gann system (price + angles + time)
✅ 3 time cycle methods
✅ Auto swing detection
✅ 4 past + 8 future cycle projections
✅ Professional visualization
✅ Extensive customization
✅ Real-time alerts
✅ Works all markets/timeframes

---

## ⚠️ Disclaimer

This indicator is for educational purposes and applies W.D. Gann methodology principles. Not financial advice. Always use proper risk management, position sizing, and stop losses. Practice on paper before live trading. Past performance doesn't guarantee future results.

---

**The market moves in patterns of price and time. This indicator helps you see them.**

Trade with geometry. Trade with time. Trade with confidence.

`},{id:"volprofile",shortTitle:"Volume Profile Anatomy",title:"Volume Profile Anatomies (D / B / P / Double Zone)",author:"kingshukghosh71",url:"https://www.tradingview.com/script/cpHBt1Ra-Volume-Profile-Anatomies-D-B-P-Double-Zone/",description:`You know how volume profiles all kind of look like blobs, and people talk about "D-shaped" and "P-shaped" profiles like everyone's supposed to just see it? This indicator does the squinting for you — it builds a real volume profile from the chart's bars, finds the POC and value area, then politely tells you which of the four classic anatomies you're looking at.

The four shapes it recognises:

① D-shape — balanced market, normal volatility. The boring-but-healthy one.

② B-shape — balanced, but with strong short-term volatility. Two humps, POC sitting low.

③ P-shape — bull run momentum. POC parked up high.

④ Double Zone — the bimodal one. Two distinct peaks with a proper valley between them, i.e. consolidation with a split personality.

How it works-
Spreads each bar's volume across the rows it overlaps → builds the profile
Smooths it, finds the POC, then looks for a second peak (must be a decent size, must be far enough away from the main one)
If that second peak exists and there's a real valley between the two → Double Zone
Otherwise it checks where the POC sits in the range: high → P, low → B, middle → D
Green above the POC, red below, POC row in gold, value area solid, everything outside the VA faded

Live mode-
Runs on the last bar, draws the histogram beside price (left or right, your call), plus dashed VAH/VAL lines, a solid POC line, a trend arrow along the recent move, and a title + caption telling you what it found. There's also a diagnostics table with POC position as a %, second peak location, value area width, and bias — for the people who like numbers with their pictures.

Gallery mode-
This is the fun bit. It generates four synthetic profiles from gaussian mixtures, runs the same classifier and same renderer on them, then builds a believable candle path from the resulting levels (trend leg → consolidation around POC/VAH/VAL → breakout). Result: a 2×2 poster of the four anatomies, sitting to the right of your last bar.

⚠️ disclaimer-
This is a visualisation and pattern-classification tool, not a trading system. It doesn't predict anything, it doesn't know your risk tolerance, and it definitely doesn't know what the market's about to do. The gallery panels are synthetic illustrations generated for teaching purposes — they are not real market data and shouldn't be read as setups.`},{id:"pressurewave",shortTitle:"Pressure Wave Meter",title:"Pressure Wave Meter",author:"hasanaksoy199264",url:"https://www.tradingview.com/script/3MxkcU4Z/",description:`# Pressure Wave Meter (PWM)

### Measure the Strength Behind Every Price Movement

Pressure Wave Meter (PWM) is a price-action measurement tool designed to identify directional price waves and quantify their strength, efficiency, and internal structure.

Instead of generating conventional buy/sell signals or predicting future price movements, PWM focuses on measuring what price has already demonstrated.

It identifies bullish and bearish waves, evaluates their characteristics, and assigns each wave a weighted strength score from 0 to 100.

The objective is simple: **Measure the quality of price movement, not predict its destination.**

---

## 1. How It Works

PWM tracks closing prices to identify directional waves.

- A lower close initiates a bearish wave.
- A higher close initiates a bullish wave.
- Each new directional closing extreme extends the active wave.
- Counter-directional movements are tolerated within configurable limits.
- A wave ends when the pullback exceeds the ATR-based tolerance, or when price fails to establish a new extreme within the allowed number of bars.

Importantly, wave extremes are determined by closing prices rather than candle wicks.

This provides a consistent framework for measuring directional progress based on confirmed closing-price movement.

## 2. The Pressure Score

Every qualified wave receives a score between 0 and 100.

The score combines five independent measurement components:

### Efficiency — 30%

Measures how efficiently price travels in one direction.

Calculated as:

Net Directional Progress / Cumulative True Range × 100

Higher efficiency indicates that price has covered more distance relative to the total range traversed.

### Close Location — 25%

Measures where candles close within their individual ranges.

For bullish waves, closes near candle highs contribute more positively.

For bearish waves, closes near candle lows contribute more positively.

The calculation is range-weighted, so larger candles have a greater influence.

### Body Dominance — 15%

Measures the contribution of directional candle bodies relative to total candle range.

Larger directional bodies indicate stronger directional participation within the measured wave.

### Directional Volume — 15%

Measures the percentage of total wave volume occurring on directionally closing candles.

For bullish waves, it considers candles closing above the previous close.

For bearish waves, it considers candles closing below the previous close.

If volume data is unavailable, this component is automatically excluded and the remaining weights are normalized.

### Size (ATR Progress) — 15%

Measures the magnitude of the wave relative to Average True Range.

The component reaches its maximum contribution at 3 ATR of directional progress.

This helps distinguish relatively small movements from larger price expansions.

---

## 3. Wave Classification

The final weighted score is classified into four grades:

- **A (75–100):** High-quality directional movement.
- **B (60–74):** Strong directional movement.
- **C (45–59):** Moderate directional movement.
- **D (0–44):** Relatively weak directional movement.

These grades describe the measured characteristics of a wave, not its probability of continuation.

## 4. Momentum Analysis

PWM also evaluates changes in directional progress throughout a wave.

It divides the wave into two halves and compares average price progress per bar.

The resulting ratio provides three classifications:

- **Accelerating (≥ 1.25):** The second half progresses faster than the first.
- **Steady (0.60–1.24):** The pace remains relatively consistent.
- **Fading (≤ 0.60):** The second half progresses more slowly.

Momentum is a measurement of relative speed, not a prediction of reversal.

## 5. Pullback Measurement

Not every counter-directional candle terminates a wave.

PWM measures pullback depth in ATR units and tracks the number of bars since the last directional extreme.

Two conditions control wave termination:

- **Pullback Tolerance:** The maximum counter-directional closing-price deviation allowed, measured in ATR.
- **Maximum Bars Without New Extreme:** The maximum number of bars allowed without establishing a new directional closing extreme.

This allows minor pullbacks to occur without immediately terminating the active wave.

When a reversal threshold is exceeded, the opposite wave begins from the previous wave's extreme.

## 6. Dashboard & Visual Information

The dashboard provides a detailed overview of the active wave:

- Directional Pressure
- Wave Status
- Pressure Score and Grade
- Number of Bars
- Absolute Price Progress
- Progress in ATR
- Efficiency
- Close Location
- Body Dominance
- Directional Volume
- Momentum
- Pullback Depth

The chart also displays directional wave lines, live measurement labels, and optional candle coloring.

Historical wave labels can be retained in a compact format, subject to a configurable minimum score.

---

## 7. How to Use It

PWM is designed as an analytical tool rather than a standalone trading system.

Some practical ways to use it:

**Compare directional waves**

Compare consecutive bullish and bearish waves to understand which direction has demonstrated greater efficiency and structural strength.

**Evaluate price expansion**

Observe ATR progress alongside efficiency to distinguish large, efficient movements from large but inefficient ones.

**Monitor momentum changes**

Use the acceleration ratio to identify when a wave is gaining or losing speed.

**Analyze pullbacks**

Monitor pullback depth and duration to understand how price behaves between directional extremes.

**Compare wave quality**

Use the score and its individual components to compare different waves across the same chart.

### Suggested Approach

Rather than interpreting a single score in isolation, evaluate the complete structure:

- Direction
- Efficiency
- Close Location
- Body Dominance
- Volume Participation
- ATR Progress
- Momentum
- Pullback Depth

The combination provides a more comprehensive description of the observed price movement.

---

## 8. Important Notes

- PWM does not generate buy or sell signals.
- It does not predict future price movements.
- It does not calculate take-profit or stop-loss levels.
- It does not use conventional trend-following signals.
- Wave detection is based on closing prices, not wick extremes.
- Measurements are updated when a new directional closing extreme forms.
- Scores represent the measured characteristics of the wave at its latest extreme.

**Pressure Wave Meter is built around one principle:**

*Don't predict price movement. Measure it.*`},{id:"trendangle",shortTitle:"Trendline Angle Pro",title:"Trendline Angle Pro V6 (Degree + Strategy)",author:"dewanpro",url:"https://www.tradingview.com/script/DUCODGjC-Trendline-Angle-Pro-V6-Degree-Strategy/",description:`Trendline Angle Pro V6: Degree, Zones and Strategy
What it does: This script measures the angle of a trend in degrees and shows how strong the move is. It normalises the angle by ATR, so the same degree values mean the same thing on stocks, indices, options underlyings, crypto, commodities, metals and forex.
Angle zones
• Steep (45° or more): strong momentum
• Moderate (20° to 45°): healthy, sustainable trend
• Flat (below 20°): weak momentum or consolidation
• Downtrends use the same zones with negative angles.
What you see on the chart
• Pivot-based support and resistance trendlines, each labelled with its degree and zone.
• The last major swing line with points moved and degree.
• An angle fan from the latest major swing: 20° red, 40° blue and 45° dark green.
• A dashboard with the live angle, zone, meaning and ATR.
Strategy rules
• Long entry: the live angle is +20° or more, the fast EMA (9) is above the slow EMA (50), and price crosses back above the fast EMA.
• Short entry: the mirror image, with the angle at -20° or steeper.
• Exits: a 1.5 ATR stop, a 2:1 reward-to-risk target, or an exit when the angle turns flat.
• Shorts: these can be switched off, for example for cash-segment stocks.
2. How to Use It
1. Pick the timeframe: Use 5 to 15 minutes for intraday on indices, or the daily chart for swing trades.
2. Read the zone first: Trade in the direction of a Moderate or Steep angle. Stay out when the zone is Flat.
3. Use the fan lines: A pullback that holds the 40° or 45° line is a stronger setup. A close below the 20° red line suggests momentum is gone.
4. Size positions by risk: Risk 0.5% to 1% of capital per trade, using the stop distance (1.5 ATR) to work out quantity. Don't use fixed large lots.
5. Options: Take the signal from the index or stock chart, then choose the option strategy separately. Defined-risk positions are safer for beginners.
6. Test before going live: Backtest each market with realistic commission and slippage. Then paper trade for a few weeks before risking real money.
3. Honest Note on Profit
Consistent profit comes from risk control, patience and testing on each market, not from the indicator alone. The settings that suit Nifty will not suit Bitcoin or Gold, so tune the angle scale, EMAs and stop for each. Avoid over-fitting: a backtest with 100 or more trades across different market phases is more trustworthy than a short, perfect-looking one.
4. Terms and Conditions / Disclaimer
Disclaimer: This script is for educational and informational purposes only. It is not investment advice, a recommendation, or a solicitation to buy or sell any security, option, cryptocurrency, commodity or other instrument. Trading in stocks, derivatives, crypto and forex involves substantial risk of loss, and you can lose more than your initial capital, especially with leverage and options. Past performance and backtest results do not guarantee future results. Backtests have limits, including hindsight, slippage, liquidity and changing market conditions. The author makes no guarantee of profit and accepts no liability for any loss arising from use of this script. You are solely responsible for your trading decisions. Consult a SEBI-registered investment adviser or a qualified professional before trading. Use of this script means you accept these terms.
Script by Sanjay Dewan.`},{id:"markettmatrix",shortTitle:"Market Matrix",title:"Market Matrix (Zeiierman)",author:"Zeiierman",url:"https://www.tradingview.com/script/r72jbjT4-Market-Matrix-Zeiierman/",description:`█ [b]Overview[/b]
[b]Market Matrix (Zeiierman)[/b] is a multi-timeframe market analysis dashboard that brings together price structure, trend, momentum, and market strength into six compact indicator panels.

Instead of switching between multiple indicators and timeframes, Market Matrix displays higher-timeframe candlesticks alongside several technical indicators, providing a comprehensive overview of broader market conditions directly on the current chart.

The dashboard also integrates moving averages, Swing Anchored VWAP, and optional chart tools to help traders evaluate price behavior within the context of the higher timeframe.
[image]https://www.tradingview.com/x/scOoc3FC/[/image]
⚪ [b]Assumption[/b]
Market Matrix is built around a simple multi-timeframe trading assumption:

Understanding the broader market structure, trend, and momentum can help traders make more informed decisions on lower timeframes.

Price movements on lower timeframes often occur within larger trends and structures that may not be immediately visible on the current chart.

By bringing higher-timeframe information into one dashboard, Market Matrix helps traders identify the prevailing market direction, recognize potential shifts in momentum, and evaluate whether shorter-term price movements align with the broader market environment.
[image]https://www.tradingview.com/x/nqjrnWlU/[/image]
█ [b]How It Works[/b]
Market Matrix retrieves price and indicator data from a selected higher timeframe and reconstructs them into six miniature chart panels displayed alongside the current price chart.

Each panel provides a different perspective on market behavior.
[image]https://www.tradingview.com/x/09ZX8jSR/[/image]
⚪ [b]1. HTF Candlesticks & Moving Averages[/b]
Displays higher-timeframe candlesticks together with configurable moving averages, helping traders visualize the broader price structure, trend direction, and potential areas of dynamic support and resistance.

The panel also integrates the following Zeiierman indicator:

⯈ [b]Dynamic Swing Anchored VWAP (Zeiierman)[/b]
Dynamically anchors a volume-weighted average price calculation to detected market swings, helping identify changes in trend and price behavior around evolving swing structures. Optional HH, LH, HL, and LL labels highlight confirmed market structure.

[url=https://www.tradingview.com/script/SxgyrEde-Dynamic-Swing-Anchored-VWAP-Zeiierman/]View Original Indicator[/url]

⚪ [b]2. Relative Strength Index (RSI)[/b]
Measures the strength of recent price movements to evaluate bullish and bearish momentum.

Overbought and oversold levels help highlight periods of elevated or depressed momentum, while a signal moving average provides additional context for momentum changes.

⚪ [b]3. Moving Average Convergence Divergence (MACD)[/b]
Measures the relationship between two moving averages to evaluate trend momentum and potential changes in direction.

The MACD and signal lines highlight momentum shifts, while the histogram visualizes strengthening or weakening momentum.

⚪ [b]4. Relative Trend Index (RTI)[/b]
Evaluates price strength relative to its recent statistical range, helping identify directional momentum, trend conditions, and potential overbought or oversold areas.

[url=https://www.tradingview.com/script/VwmUNNwp-Relative-Trend-Index-RTI-by-Zeiierman/]View Original Indicator[/url]

⚪ [b]5. Absolute Strength Index (ASI)[/b]
Measures directional market strength by comparing price performance against historical return benchmarks.

It helps identify bullish and bearish pressure, momentum exhaustion, and potential changes in market direction.

[url=https://www.tradingview.com/script/EFGQPt1E-Absolute-Strength-Index-ASI-Zeiierman/]View Original Indicator[/url]

⚪ [b]6. Range Oscillator[/b]
Measures how far price moves from a dynamically calculated center relative to volatility.

The oscillator highlights directional expansion, range extremes, and transitions between bullish and bearish market conditions through its adaptive color visualization.

[url=https://www.tradingview.com/script/mlL8CpJq-Range-Oscillator-Zeiierman/]View Original Indicator[/url]

⚪ [b]Main Chart Tools[/b]
In addition to the six higher-timeframe panels, Market Matrix includes optional chart tools such as an EMA with a volatility band, volume bars, automatic Fibonacci levels, and a linear regression channel.

These features provide additional context for analyzing price action directly on the current chart.

█ [b]How to Use[/b]

⚪ [b]Higher-Timeframe Market Overview[/b]
Use Market Matrix to quickly understand the broader market structure, prevailing trend, and momentum conditions without leaving the current chart.

The six panels provide a combined view of higher-timeframe price action and technical conditions, helping traders distinguish between trending, ranging, and potentially reversing markets.

⚪ [b]Aligning Lower-Timeframe Trades[/b]
Market Matrix is particularly useful when trading lower timeframes while following the direction of a higher timeframe.

For example, traders can use the dashboard to identify whether the broader market is bullish or bearish, then look for potential entries, pullbacks, or continuation setups on their current chart.

When multiple higher-timeframe indicators support the same direction, they may provide additional context for assessing lower-timeframe opportunities.

The dashboard is intended as a market-analysis and confirmation tool rather than a standalone buy or sell signal system.
[image]https://www.tradingview.com/x/czbJqreL/[/image]

█ [b]Settings[/b]
Market Matrix includes customizable settings for all six indicator panels and the main chart tools.

Users can select the higher timeframe, adjust the panel layout, turn individual features on or off, customize indicator calculations, and modify line styles, colors, reference levels, and fills.

All indicator and panel settings are organized into dedicated sections with descriptive tooltips, making it easier to understand and customize each component without needing to reference the individual indicators separately.

-----------------
Disclaimer

The content provided in my scripts, indicators, ideas, algorithms, and systems is for educational and informational purposes only. It does not constitute financial advice, investment recommendations, or a solicitation to buy or sell any financial instruments. I will not accept liability for any loss or damage, including without limitation any loss of profit, which may arise directly or indirectly from the use of or reliance on such information.

All investments involve risk, and the past performance of a security, industry, sector, market, financial product, trading strategy, backtest, or individual's trading does not guarantee future results or returns. Investors are fully responsible for any investment decisions they make. Such decisions should be based solely on an evaluation of their financial circumstances, investment objectives, risk tolerance, and liquidity needs.
`},{id:"nextcandle",shortTitle:"Next Candle Predictor",title:"Next Candle Predictor",author:"WickyWackyTrader",url:"https://www.tradingview.com/script/dwVbPC7Z-Next-Candle-Predictor/",description:`Next Candle Predictor for TradingView

This Pine Script indicator helps predict potential price movements for the next candle based on historical price action patterns. It analyzes recent candles' characteristics including body size, wick length, and volume to calculate a directional bias.

Key Features
• Analyzes recent price action to predict next candle direction (Bullish, Bearish, or Neutral)
• Visual indicators include small directional arrows and a prediction line
• Customizable sensitivity and lookback period
• Works best on lower timeframes for short-term price action trading
• Displays clear prediction labels that extend into future bars

How It Works

The script analyzes recent candles by examining candle body size (weighted by your preference), wick length (weighted by your preference) and volume activity (weighted by your preference). These factors combine to create a directional strength indicator that determines if the next candle is likely to be bullish, bearish, or neutral.

Visual Feedback
Green up arrows indicate bullish predictions. Red down arrows indicate bearish predictions. A directional line extends from the last candle showing predicted price movement, and a label displays the prediction text at the end of the line.

Settings
• Lookback Candle Count: Number of historical candles to analyze (2–20)
• Wick/Body/Volume Weight Factors: Adjust importance of each component
• Prediction Sensitivity: Threshold for triggering directional bias
• Prediction Line Length: How far the prediction line extends

Perfect for day traders and scalpers looking for an edge in short-term directional bias.`},{id:"ichimokulunqfx",shortTitle:"Ichimoku Kumo Stats",title:"Ichimoku Cloud, Kumo Breakout & TK Cross Stats [LunqFX]",author:"LunqFX",url:"https://www.tradingview.com/script/9k6JcoYs-Ichimoku-Cloud-Kumo-Breakout-TK-Cross-Stats-LunqFX/",description:`Ichimoku Cloud draws the full Ichimoku Kinko Hyo — Tenkan-sen, Kijun-sen, the Kumo cloud and the Chikou span — and reads the five classic checks for you in a compact checklist. It also marks the two Ichimoku events traders watch most, the TK cross and the Kumo breakout, and tests every one of them on the symbol you are looking at: did price move 1 ATR in the event's direction before it moved 1 ATR against it?

❶ THE LINES
▸ Tenkan-sen — midpoint of the last 9 bars (ivory)
▸ Kijun-sen — midpoint of the last 26 bars (blue)
▸ Senkou Span A / B — the cloud, projected 26 bars forward; jade when A is above B, vermilion when below
▸ Chikou span — the close, shifted 26 bars back

❷ THE FIVE CHECKS
Price vs cloud · Tenkan vs Kijun · Chikou vs price (bar 26 bars back) · Cloud ahead · Kijun slope (rising/falling/flat over 5 bars; flat = less than 0.1 ATR). Headline: "4 / 5 BULLISH", "3 / 5 BEARISH", or MIXED.

❸ THE EVENTS
▸ TK — Tenkan crosses Kijun ("with the cloud" when aligned with price vs cloud, otherwise "against")
▸ KUMO ▲ / ▼ — a close out of the cloud, above its top or below its bottom
Every event is followed until price moves 1 ATR (default) in one direction.

❹ THE STATISTICS
with cloud / against · any bar (alternating-direction baseline) · Kumo breakout follow-through rate and count.

❺ SETTINGS & VISUALS
Ichimoku — Tenkan · Kijun · Senkou B · Displacement; Events — mark TK crosses / Kumo breakouts · follow-through test (× ATR) · bars to settle · label size; Lines — Tenkan · Kijun · Chikou on/off; Panel — show · position · text size; Visuals — Neon candles (jade rising, vermilion falling) · Glow candles. Off = your own candles.

❻ NON-REPAINTING
TK crosses and Kumo breakouts are taken on closed bars and never move. The checklist updates with the live bar. LIMITATIONS: all five checks lag price by design; statistics describe loaded history of one symbol/timeframe and say nothing certain about the next event; no entries, stop loss, targets or position sizing. Educational purposes only, not financial advice.`},{id:"pricevolbreakout",shortTitle:"P&V Breakout",title:"Price and Volume Breakout Buy Strategy [TradeDots]",author:"tradedots",url:"https://www.tradingview.com/script/jc2hs2qK-Price-and-Volume-Breakout-Buy-Strategy-TradeDots/",description:`The "Price and Volume Breakout Buy Strategy" is a trading strategy designed to identify buying opportunities by detecting concurrent price and volume breakouts over a specified range of candlesticks.

HOW IT WORKS
The strategy first takes the specific number of candlesticks as the examination window for both price and volume. These values are used as benchmarks to identify breakout conditions. A trade is initiated when both the closing price and the trading volume surpass the maximum values observed within the predetermined window. Price must be above a designated moving average, serving as the trend indicator, ensuring that all trades align with the prevailing market trend.

APPLICATION
Optimized for assets demonstrating high volatility and significant momentum spikes (e.g. Bitcoin and Ethereum); may be less effective on broader markets like the S&P 500 due to less pronounced volume and price shifts.

DEFAULT SETUP
Commission: 0.01% · Initial Capital: $10,000 · Equity per Trade: 70%.

RELEASE NOTES (May 17, 2024)
- Included order direction options: "Long", "Short", "Long and Short"
- Included scripts for bearish price and volume breakout

RISK DISCLAIMER
Trading entails substantial risk, and most day traders incur losses. All content, tools, scripts, articles, and education provided by TradeDots serve purely informational and educational purposes. Past performances are not definitive predictors of future results.`},{id:"adaptivemtffusion",shortTitle:"Adaptive MTF Fusion",title:"Adaptive MTF Trend Fusion [AlgoPro]",author:"AlgoProTrading",url:"https://www.tradingview.com/script/rehtVqWA-Adaptive-MTF-Trend-Fusion-AlgoPro/",description:`Adaptive MTF Trend Fusion [AlgoPro] is an advanced multi-timeframe trend modeling system. It combines multi-timeframe moving average structure, multi-timeframe VWAP-based price weighting, volatility-adjusted trend bands, and adaptive visual confirmation into one decision framework. Rather than relying on a single moving average or static channel, it blends multiple timeframe calculations into a dynamic fusion midline.

SYSTEM ARCHITECTURE & CORE TREND ENGINE
• Adaptive Timeframe Mapping: Auto Higher / Auto Middle / Auto Lower / Manual modes; confirmed higher-timeframe logic to avoid future-leak behavior.
• Selectable Smoothing Models: SMA, EMA, WMA, HMA, RMA, VWMA, DEMA, TEMA, THMA, and JMA; independent MA enable/weight control; MA blended across three chosen timeframes.
• VWAP-Based Price Alignment: Rolling VWAP (user-defined length) or Daily-reset VWAP, with separate weight control.
• Volatility-Scaled Confirmation: ATR-based upper/lower thresholds expanding/contracting with volatility; user-defined confirming candles; directional state machine until opposite side confirms.

VISUAL TREND STRUCTURE
• Adaptive Fusion Band: internal band around the midline, dynamically coloured by price position and trend state.
• Volatility Gradient Fill: between price and active volatility buffer during confirmed trend expansion; brightness responds to volume pressure.
• Trend Flip Signals: clean bullish/bearish markers near the volatility structure with layered glow circles.
• Midline Retest Signals: after a pullback through the midline, a retest marker on reclaim (bullish) or rejection (bearish).

INTERFACE CONFIGURATION
Multi-Timeframe Controls (Auto Higher/Middle/Lower/Manual) · Moving Average type & length · Rolling/Daily VWAP & length · ATR length, volatility multiplier, smoothing, confirmation candle count · Fusion Band visibility, width & multiplier · Bull/Bear/Neutral colours, signal sizes, dashboard position & size.

Educational market-analysis tool; not financial advice. Trend state can lag and whipsaw; combine with your own risk management.`},{id:"matestbarssince",shortTitle:"MA Bars Since",title:"How Old Is this Bull Run Getting? Check MA Test Bars Since",author:"TradeStation",url:"https://www.tradingview.com/script/SgGMKJRi-How-Old-Is-this-Bull-Run-Getting-Check-MA-Test-Bars-Since/",description:`There are many price-based techniques for anticipating the end of a move. However, the simple passage of time can also help because bull markets don't last forever. While old age doesn't necessarily cause investors to sell, a reversal becomes more likely the longer a trend lasts.

So, how long have prices been going up? Our earlier script, MA Streak, offered one solution by counting the number of bars that a given moving average has been rising or falling. Today's script takes a different approach by counting the number of candles since price touched or crossed a given moving average. It tracks the 50-day simple moving average (SMA) by default. It can be adjusted to other types like exponential and weighted with the AvgType input.

The histogram counts candles since the last MA test: in the S&P 500 example with a 200-day SMA, price last touched the 200-day SMA 386 sessions ago (June 29, 2020) — relatively long based on history, but not unprecedented (407 in February 2018, 475 in October 2014, record 627 in the 1950s). The conclusion: the run without a test was above average, but not yet record-setting.

Important Information: This content is for informational and educational purposes only. This is not a recommendation regarding any investment or investment strategy. Past performance is no guarantee of future performance; investing involves risks including possible loss of principal.`},{id:"sequencesnap",shortTitle:"Sequence Snap",title:"Sequence Snap | RSI-Confirmed Reversal Scalper",author:"Sequence Snap",url:"https://www.tradingview.com/script/49jNhJXM-Sequence-Snap-RSI-Confirmed-Reversal-Scalper/",description:`Sequence Snap | RSI-Confirmed Reversal Scalper
Looks for a run of same-direction candles breaking away from a reversal candle, then checks RSI agrees before taking the trade. Exit is one fixed stop and one fixed reward target, nothing dynamic.

Pattern Shape
• Candles In The Run (default 5, options 2/3/4/5): how many candles in a row must push the same direction after the reversal candle.
• Wobble Allowance (%) (default 0.05): lets one candle in the run close slightly against the trend and still count; 0 requires a perfectly clean run. Bullish run: every close > open, every low > reversal low, and each close[i] > close[i+1] * (1 - tolerance/100). Bearish mirror for highs.

Momentum Check
• Require RSI Agreement (default true), RSI Length 14. Longs need RSI > 40 and rising; Shorts need RSI < 60 and falling.

Trade Management
• Reward Target: 0.5R / 1R / 1.5R (default) / 2R. Allow Longs = true, Allow Shorts = false by default.
• Long stop = reversal candle low, target = entry + (entry - stop) × R; Short stop = reversal candle high, target = entry - (stop - entry) × R. One stop, one target, no trailing.

Visuals
• Entry arrows, stop/target lines drawn only while a position is open (linebr), optional entry background flash, and a dashboard with Position, RSI, Run Length, Wobble Allowance, RSI Filter, Longs/Shorts and Target.

Risk: fixed R targets and stops do not adapt to volatility; gaps, circuit limits and halts can prevent fills. Past strategy results do not guarantee future performance.`},{id:"macdHtfPanels",shortTitle:"MACD with HTF Panels",title:"MACD with HTF Panels [theUltimator5]",author:"TheUltimator5",url:"https://www.tradingview.com/script/pUwmpOyc-MACD-with-HTF-Panels-theUltimator5/",description:`💡 A clean MACD study paired with miniature higher-timeframe (HTF) chart panels drawn directly to the right of price, giving multi-timeframe momentum context in one glance without leaving the chart.

🔶 MAIN MACD (chart timeframe)
• Standard inputs: Fast Length 12, Slow Length 26, Signal Smoothing 9, source close.
• MACD Line = EMA(close, fast) − EMA(close, slow) — Yellow, linewidth 2.
• Signal Line = EMA(MACD, signal) — Aqua, linewidth 1.
• Histogram = MACD − Signal — Fuchsia base, column colour by zero side and slope:
  above zero & rising = Lime; above zero & falling = Green 50%; below zero & rising = Red 50%; below zero & falling = Red.
• Dashed zero line.

🔶 HTF SIDE PANELS
• 1–4 panels (default 4): 1 = HTF1 centered; 2 = HTF1 top / HTF2 bottom; 3 = three stacked; 4 = 2×2 grid.
• Auto timeframe ladder: 5, 15, 30, 60, 240, D, W, M, 3M, 6M, 12M — HTF1 is the nearest ladder TF strictly above the chart TF, HTF2/3/4 step further out; manual TF overrides available.
• Each panel keeps a rolling window of HTF OHLC + MACD/Signal/Histogram (default 30 bars, newest first).
• Optional mini-candles (off by default; lime bull / fuchsia bear, 60% transparency), MACD/Signal lines and histogram columns scaled independently of price into an ATR-based vertical band.
• Panel title labels to the left of each panel (on by default); candle width and panel spacing configurable.

🔶 SIGNAL TABLE
• On by default, position selectable (Bottom Right default). Top row names the active lines (MACD, Signal, Histogram); one row per HTF shows the timeframe and each line's current formatted value, with histogram cells using the same rising/falling colour logic (values rounding to zero shown grey to avoid flicker).

📖 HOW TO USE
• Read the chart-timeframe MACD for immediate momentum and use the HTF panels + table to check whether higher timeframes agree.
• Lime/red histogram columns show both direction and acceleration; aligned colours across HTFs indicate stronger momentum, mixed colours warn of conflicting timeframes.

⚠️ DISCLAIMER
Educational exploration only, not financial advice; past performance never guarantees future returns.`}],a={macd5:"https://www.tradingview.com/script/TtLghbTF-MACD-5-iN-1-Pro-Tool/",primewave:"https://www.tradingview.com/script/JQuwci97-PrimeWave-AI-AuraNex/",fourier:"https://www.tradingview.com/script/f8d71p5Q-Adaptive-Fourier-Future-Prediction-KG/",scottgo:"https://www.tradingview.com/script/rZvADvIb-SCOTTGO-Advanced-MACD/",aroonflow:"https://www.tradingview.com/script/ZfJ2hD57-Aroon-Money-Flow-Confluence-MarkitTick/",aroonfresh:"https://www.tradingview.com/script/P110B3Q6-AG-Pro-Aroon-Trend-Freshness-AGPro-Series/",rsipro:"https://www.tradingview.com/script/zV4bAZuO-RSI-Pro-Advanced-Relative-Strength-Momentum-Analyzer/",mtfverdict:"https://www.tradingview.com/script/mdMhYucY-Multi-Timeframe-Trend-Dashboard-Verdict-with-Track-Record/",mtfConfluenceGauge:"https://www.tradingview.com/script/QTvCQFyx-MTF-Confluence-Gauge-JOAT/",alphaxsniper:"https://www.tradingview.com/script/gAw6SBoo-A-L-P-H-A-X-Sniper-Tiered-Entry-TP-SL-Levels/",liquiditysweep:"https://www.tradingview.com/script/Bbft6oVM-Liquidity-Sweeps-BOS-Order-Blocks-Thomas/",ichimokulunqfx:"https://www.tradingview.com/script/9k6JcoYs-Ichimoku-Cloud-Kumo-Breakout-TK-Cross-Stats-LunqFX/",pricevolbreakout:"https://www.tradingview.com/script/jc2hs2qK-Price-and-Volume-Breakout-Buy-Strategy-TradeDots/",adaptivemtffusion:"https://www.tradingview.com/script/rehtVqWA-Adaptive-MTF-Trend-Fusion-AlgoPro/",matestbarssince:"https://www.tradingview.com/script/SgGMKJRi-How-Old-Is-this-Bull-Run-Getting-Check-MA-Test-Bars-Since/",sequencesnap:"https://www.tradingview.com/script/49jNhJXM-Sequence-Snap-RSI-Confirmed-Reversal-Scalper/",macdHtfPanels:"https://www.tradingview.com/script/pUwmpOyc-MACD-with-HTF-Panels-theUltimator5/"};function l(t,e,i){return i??a[t]??(e?`https://www.tradingview.com/script/${e}/`:null)}export{o as E,s as S,l as s};
