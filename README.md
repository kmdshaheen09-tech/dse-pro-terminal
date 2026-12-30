# DSE Pro Terminal & Market Analytics

Dhaka Stock Exchange (DSE) এর জন্য তৈরি একটি পূর্ণাঙ্গ রিয়েল-টাইম ট্রেডিং টার্মিনাল — ক্যান্ডেলস্টিক চার্ট, ১১টি টেকনিক্যাল ইন্ডিকেটর, প্যাটার্ন স্ক্যানার, ক্যান্ডেল-কাউন্ট ফোরকাস্ট, অটো ট্রেড সেটআপ, রিস্ক ক্যালকুলেটর, স্ক্রিনার, গ্লোবাল ইন্ডেক্স, নিউজ সেন্টিমেন্ট, অ্যালার্ট এবং পোর্টফোলিও অ্যানালিটিক্সসহ।

## দ্রুত চালু করুন

```bash
npm install
npm run dev
```

- Frontend (সরাসরি খুলুন): http://localhost:5173
- API: http://localhost:3001
- **এক কমান্ডে সরাসরি অ্যাপ খুলুন:** `bash scripts/open-app.sh` — কোনো টাইম/টোকেন লিংক বা মধ্যবর্তী ক্লিক লাগবে না; সার্ভিস বন্ধ থাকলে নিজে থেকে `ensure.sh` দিয়ে চালু করে দেয়। নির্দিষ্ট শীটে খুলতে: `bash scripts/open-app.sh analysis` (বিকল্প: `overview`, `sectors`, `screeners`, `indicators`)।
- Production build: `npm run build && npm start` → http://localhost:3001
- **দুটোই চালু রাখতে:** `npm run start:all` → http://localhost:3001 (API + production frontend) **এবং** http://localhost:5173 (Vite dev)। প্রতিটি প্রসেস ক্র্যাস/বন্ধ হলে স্বয়ংক্রিয়ভাবে আবার চালু হয়; লগ `logs/api.log` ও `logs/web.log`-এ লেখা হয়।
- **স্বয়ংক্রিয় health-check / self-heal:** `bash scripts/ensure.sh` যেকোনো সময় চালানো নিরাপদ—দুটো এন্ডপয়েন্ট ঠিক থাকলে কিছু করে না, নাহলে পুরনো প্রসেস পরিষ্কার করে একক supervisor চালু করে। `scripts/watchdog.sh` প্রতি ৩০ সেকেন্ডে `ensure.sh` চালায় (single-instance `flock` সহ, তাই duplicates হয় না)। crontab-এ প্রতি মিনিটে আরেকটি `ensure.sh` চলে, এবং OpenCode-এ **DSE Pro keep-alive** নামের automation প্রতি মিনিটে একই কাজ করে—তিনটি স্তরের যেকোনো একটি বেঁচে থাকলেই অ্যাপ নিজে থেকে ফিরে আসে। পুরনো `_busy` সমস্যার কারণ ছিল `flock` fd-এর চাইল্ড প্রসেসে লিক হওয়া; এখন watchdog/supervisor চাইল্ডে fd বন্ধ করা হয়, তাই lock কখনো আটকে থাকে না। স্ট্যাটাস লগ: `logs/watchdog.log`, `logs/cron-ensure.log`, `logs/automation-ensure.log`।

> পরিবেশে `PORT` ভ্যারিয়েবল ব্যবহৃত হলে API আলাদা `API_PORT` (default `3001`) ব্যবহার করে। Vite dev proxy `/api` → `localhost:3001`।

### ৫টি শীট

| শীট | কী আছে |
|---|---|
| **১ · DSEX** | উপরের স্ট্যাট কার্ড + DSEX বাস্তব ইনফো + ফিক্সড-হাইট চার্ট (১D/১W/১M/৩M/১Y) + চার্টের নিচে সহজ বাংলা বর্ণনা |
| **২ · সেক্টর** | ড্রপডাউন থেকে যেকোনো সেক্টর বাছুন → STRONG (UPTREND + বেশি স্কোর) স্টক উপরে রেখে র্যাঙ্ক; সেক্টরের বেস্ট মাস, গড় বাড়া ও ট্রেন্ড-শুরুর তারিখও দেখা যায় |
| **৩ · র্যাঙ্ক** | **HALT + UPTREND** — ১০% upper circuit-এর কাছে থাকা ও টানা ওপরের দিকে যাওয়া স্টকের টপ ২০ (কতদিন আর ওঠার সম্ভাবনা, হাল্টে কতদিন) + **HIGH MOVE** — ১/৩/৫/১০ দিনের স্ক্যান উইন্ডোসহ বেশি মুভমেন্টের টপ ২০, মডেল করা টার্গেট ১/২, স্টপ ও সময় + **BEST MONTH** — সব লাইভ স্টক (বর্তমানে ৩৪১) ও ১৮ সেক্টরের বেস্ট ক্যালেন্ডার মাস + **TOMORROW WATCHLIST** (শুধু শেষ সেশনের আসল DSE স্ন্যাপশট; কোনো ঐতিহাসিক যাচাই নেই) + FAST RUN টপ ২০ + STRONG MOVE টপ ২০। নিচে নিউজ, অ্যালার্ট ও পোর্টফোলিও |
| **৪ · চার্ট** | ক্যান্ডেলস্টিক চার্ট + কোম্পানি সামারি + ফোরকাস্ট + ট্রেড সেটআপ + রিস্ক তথ্য (যদি কোনো অংশ লোড না হয় শুধু এই শীটে “আবার লোড করুন” বাটন দেখা যায়, বাকি অ্যাপ চলতে থাকে) |
| **৫ · ইনডিকেটর** | TradingView-স্টাইল ইনডিকেটর ল্যাব: স্টক সার্চ, ২৫টি ইনডিকেটর (MACD 5-in-1, Adaptive Timing, Spectra Inflection, Confluence Suite, PrimeWave AI, Kalman SuperTrend Sentinel, Early Swing, ZigZag Day Count, AlphaX Swing Architect, Advanced Trend Momentum, Adaptive RSI Supertrend, RSI Pattern Matcher), ১২টি টাইমফ্রেম (5m → 1m, 1M), চার্টে overlay/oscillator প্যান, ইনডিকেটর বদলালেই নিচের summary বদলায়, এবং চার্টের নিচে ১৮টি স্ক্রিপ্টের **হুবহু প্রকাশিত বিবরণ** (English) দেখা যায়। ডিফল্ট `HTF বায়াস ON` (display-only) — 1D সিগন্যাল + 1W HTF bias |

শেষে **তথ্য ও নির্দেশনা** প্যানেল আছে—সহজ বাংলায় লেখা, আপনি চাইলে সম্পাদনা করে `আপডেট করুন` চাপলে আপনার ব্রাউজারে সংরক্ষিত হয় (`Default` দিয়ে আবার ফিরিয়ে আনা যায়)।

## ফিচারসমূহ

| ফিচার | বিবরণ |
|---|---|
| **রিয়েল-টাইম ডাটা** | SSE (`/api/stream`) মাধ্যমে প্রতি ২ সেকেন্ডে push; দর/ভলিউম ১০ সেকেন্ডে DSE থেকে আপডেট |
| **চার্ট** | TradingView Lightweight Charts — ক্যান্ডেলস্টিক, ভলিউম, ৯টি টাইমফ্রেম (1m → 1M), জুম ইন/আউট, রিসেট, ক্রসহেয়ার OHLC টুলটিপ |
| **ইন্ডিকেটর** | EMA 20/50/200, SMA 20, Bollinger Bands, VWAP, Supertrend, RSI, MACD, Stochastic — individual toggle |
| **ইন্ডিকেটর ল্যাব** | ২৫টি TradingView-স্ক্রিপ্টের সমতুল্য মডেল (Pine Script সরাসরি চলে না) · ১২ টাইমফ্রেম · স্টক সার্চ · সুইং মোড · ডাইনামিক summary · Entry/SL/TP1-TP3 ও Fib/forecast টার্গেট · চার্টের নিচে `src/lib/indicatorDocs.ts`-এ সংরক্ষিত ১৮টি স্ক্রিপ্টের হুবহু প্রকাশিত বিবরণ (bearish/SELL সিগন্যাল ও TP1/TP2/TP3 = 1R/2R/3R টার্গেটসহ)। নতুন স্ক্রিপ্ট যোগ করতে `INDICATORS` + `computeIndicator()` case, আর হুবহু বিবরণ যোগ করতে `SCRIPT_DOCS`-এ এন্ট্রি দিন |
| **প্যাটার্ন** | Doji, Hammer, Shooting Star, Engulfing, Morning/Evening Star, Three White Soldiers, Marubozu, Harami ইত্যাদি — চার্টে arrow marker |
| **ক্যান্ডেল ফোরকাস্ট** | ডাউনট্রেন্ডে কত ক্যান্ডেল পর `+X%` উঠবে / আপট্রেন্ডে কত ক্যান্ডেল পর `−X%` নামবে — ঐতিহাসিক অ্যানালগ + সুপারট্রেন্ড + প্যাটার্ন ভিত্তিক, সম্ভাবনা ও নমুনা সহ |
| **অটো ট্রেড সেটআপ** | সাপোর্ট/রেজিস্ট্যান্স, Fibonacci, ATR, pivot থেকে entry / buy zone / stop loss / T1-T3 টার্গেট ও confidence score |
| **রিস্ক ক্যালকুলেটর** | ক্যাপিটাল, রিস্ক %, পজিশন সাইজ, R:R, break-even win rate, সর্বোচ্চ ক্ষতি |
| **স্ক্রিনার** | FAST RUN (ভলিউম স্পাইক + স্ট্রিক + মোমেন্টাম), STRONG UP ইন্ডিকেটর-ভিত্তিক র্যাঙ্ক, **HALT + UPTREND** (আসল দাম + ১০% circuit-analyse; কতদিন আর ওঠা ও হাল্টে যাওয়ার সম্ভব্য দিন MODELLED) এবং **HIGH MOVE** (১/৩/৫/১০ দিন স্ক্যান, MODELLED টার্গেট/স্টপ/সময়) |
| **গ্লোবাল ইন্ডেক্স** | DSEX/DSES/DS30 + Dow, NASDAQ, S&P 500, FTSE, Nikkei, Sensex, Nifty, Hang Seng, SET — সব বাস্তব দাম |
| **নিউজ সেন্টিমেন্ট** | স্বয়ংক্রিয় −১…+১ স্কোর,aggregate gauge, ফিল্টার, স্টক-নির্দিষ্ট আপডেট |
| **সামারি টেবিল** | DSE কর্পোরেট ডিসক্লোজার থেকে লভ্যাংশ ইতিহাস, ৫২-সপ্তাহের হাই/লো, আগের ক্লোজ + সাম্প্রতিক খবর |
| **অ্যালার্ট** | দর উপর/নিচে, % চেঞ্জ, কাস্টম স্টপ লস — ইন-অ্যাপ টোস্ট + ব্রাউজার নোটিফিকেশন |
| **পোর্টফোলিও** | হোল্ডিং, লাইভ P&L, অ্যালোকেশন pie, ৬০-সেশন ইকুইটি কার্ভ, স্টপ লস হিট অ্যালার্ট |

## ডাটা সম্পর্কে

অ্যাপটি **প্রথমে বাস্তব DSE লাইভ ডাটা** (`https://dsebd.org/api/live/snapshot`) ব্যবহার করে — স্টকের LTP, আগের ক্লোজ, ওপেন/হাই/লো, ভলিউম, ইন্ডেক্স, সেক্টর ও ব্রেডথ সবই বাস্তব। প্রতি ১০ সেকেন্ডে রিফ্রেশ হয়। শেষ successful snapshot `server/snapshot-cache.json`-এ সংরক্ষিত থাকে, তাই আপস্ট্রিম ধীর বা অনুপলব্ধ হলেও অ্যাপ তাৎক্ষণিক খুলে বাস্তব দাম দেখায়। ১ম শীটের DSEX চার্টও DSE-র নিজস্ব `index-intraday` / `index-history` endpoint থেকে আসে (মডেল করা নয়)। গ্লোবাল ইন্ডেক্স Yahoo Finance থেকে আসে (৫ মিনিটে একবার)। হেডারে `DSE LIVE` বা `DEMO DATA` ব্যাজ দেখে উৎস যাচাই করতে পারবেন।

কোনো কারণে আপস্ট্রিম পৌঁছানো যাচ্ছে না এমন ক্ষেত্রেই শুধু **ডেমো ফলব্যাক** চালু হয়; সেতেও দাম বাস্তব সিম্বলের উপর ভিত্তি করে তৈরি এবং UI-তে স্পষ্টভাবে `DEMO DATA` লেখা থাকে।

**গুরুত্বপূর্ণ সীমাবদ্ধতা:** DSE-র public API থেকে ঐতিহাসিক OHLC পাওয়া যায় না। তাই আগের দিনের ক্যান্ডেলগুলো **মডেল করা** (deterministic) — কিন্তু সর্বশেষ ক্যান্ডেলের দাম, আগের ক্লোজ, ওপেন/হাই/লো ও ভলিউম বাস্তব ফিড থেকে আসে, ফলে চার্ট, কোট, স্ক্রিনার ও রিস্ক ক্যালকুলেটর একই দাম দেখায়। ঐতিহাসিক সিরিজ প্রোডাকশনে লাইসেন্সকৃত OHLC/provider দিয়ে প্রতিস্থাপন করুন (`server/dse.js` অ্যাডাপ্টার)।

**HALT + UPTREND / HIGH MOVE একই সীমাবদ্ধতার অধীন:** দাম ও change% আসল DSE স্ন্যাপশট থেকে আসে; কিন্তু টানা-দিন, হাল্টে যাওয়ার সম্ভব্য দিন, টার্গেট ১/২, স্টপ ও সময়-অনুমান নির্ধারক মডেল করা সিরিজ থেকে আসে (বাস্তব শেষ দাম দিয়ে অ্যাঙ্কর করা)। তাই এগুলো যাচাইকৃত ভবিষ্যত বা নিশ্চিত লাভের দাবি নয়—UI-তেও স্পষ্টভাবে `MODELLED` লেখা আছে। ১০% upper circuit একটি ধারণা; DSE-র প্রকৃত circuit নীতি ভেরিয়ে যেতে পারে।

কর্পোরেট ডিসক্লোজার (`/api/live/company-disclosures`) থেকে লভ্যাংশ ও খবর আসে; ডিসক্লোজারে হার উল্লেখ না থাকলে হার `—` দেখানো হয় (কোনো মিথ্যা সংখ্যা দেখানো হয় না)।

## API

| Endpoint | কাজ |
|---|---|
| `GET /api/health`, `/api/source`, `/api/quotes`, `/api/quote/:symbol`, `/api/symbols` | মার্কেট ডাটা ও উৎস যাচাই |
| `GET /api/history?symbol=GP&tf=1D` | OHLCV (API: `1m,5m,15m,30m,1h,2h,3h,4h,1D,1d,1W,1w,2w,1M`) · ইনডিকেটর শীটে `1m` = ১ মিনিট, `1M` = মাস; শীট ৪-এ `1m` মানে ১ মিনিট |
| `GET /api/indices`, `/api/sectors`, `/api/breadth` | ইন্ডেক্স, সেক্টর, ব্রেডথ |
| `GET /api/index/chart?code=DSEX&range=1D\|1W\|1M\|3M\|1Y` | DSEX বাস্তব চার্ট সিরিজ (DSE থেকে) |
| `GET /api/news?limit=30&symbol=GP` | নিউজ + সেন্টিমেন্ট · স্কোর যাচাই না হলে `sentimentUnverified: true` (UI-তে `UNSCORED`, OVERALL-এ অন্তর্ভুক্ত নয়); real fetch ব্যর্থ হলে `demo: true` |
| `GET /api/company/:symbol` | লভ্যাংশ, স্ট্যাটস |
| `GET /api/analysis/:symbol?tf=1D` | ফোরকাস্ট, সেটআপ, প্যাটার্ন · `tf` শুধু history/chart বদলায়; ফোরকাস্ট/সেটআপ/accuracy সবসময় `signalTf: 1D` |
| `GET /api/rank-batch?tf=1D&force=1` | ৬ষ্ঠ শীটের জন্য এক কলে সব স্টকের কম্প্যাক্ট OHLCV + ১D forecast/setup/accuracy/HTF (৫ মিনিট ক্যাশ; `force=1` দিয়ে রিফ্রেশ) |
| `GET /api/tomorrow-candidates?limit=20` | শেষ সেশনের আসল স্ন্যাপশট থেকে tomorrow watchlist (no historical confirmation) |
| `GET /api/screener?type=fast\|strong&limit=20&sector=Banking` | র্যাঙ্কড স্ক্রিনার (ঐচ্ছিক সেক্টর ফিল্টার) |
| `GET /api/momentum?window=5&limit=20` | `halt` (টানা হাল্ট/আপট্রেন্ড) ও `move` (হাই মুভমেন্ট) টপ ২০; `window` = 1/3/5/10 দিন |
| `GET /api/best-month` | সব স্টক ও সেক্টরের বেস্ট মাস, সেরা বছর/মেয়াদ ও ট্রেন্ড-শুরুর তারিখ |
| `GET/POST/PATCH/DELETE /api/alerts` | কাস্টম অ্যালার্ট |
| `GET/POST/PATCH/DELETE /api/portfolio` | হোল্ডিং |
| `GET /api/stream` | Server-Sent Events (tick / alert / news) |

অ্যালার্ট ও পোর্টফোলিও `server/store.json` এ সংরক্ষিত হয়।

## ৬ষ্ঠ শীট — ইনডিকেটর ওয়েস্ট (BUY TOP 20)

`/?sheet=indicator-weights` বা সাইডবারের **“৬ · ইনডিকেটর ওয়েস্ট”** বাটন থেকে খোলে। ৫ম শীট (ইনডিকেটর ল্যাব) অপরিবর্তিত আছে।

- একসাথে ১–৩টি ইনডিকেটর, যেকোনো টাইমফ্রেম, টপ ১০/২০/৩০, ভলিউম/দাম/সম্ভাবনা/ক্যান্ডেল ফিল্টার।
- স্কোর = ইনডিকেটর নরমালাইজড স্কোর + ১D forecast probability + ক্যান্ডেল-স্পিড + HTF confirmation + confluence bonus।
- প্রতি সারিতে **Buy price / buy zone**, **কত ক্যান্ডেল পর্যন্ত (১D)** — ঐতিহাসিক ২৫–৭৫% রেঞ্জ + ≈ ক্যালেন্ডার দিন, **ফাস্ট মুভ হ্যাঁ/না** (≤৩ ক্যান্ডেলে অর্ধেকের বেশি মুভ), সম্ভাবনা (+ miss), SL, T1/T2, R:R, ওয়েস্ট % ও ক্রমবর্ধম ক্রম দেখা যায়।
- ওয়েস্ট মোড: rank-ভিত্তিক (ডিফল্ট), score-অনুপাত, সমান, বা ATR risk-parity — প্রতি স্টকে সর্বোচ্চ ১০% ক্যাপসহ মোট ১০০%।
- ক্যাপিটাল দিলে DSE লট (১০০) অনুযায়ী পরিমাণ হিসাব; এক ক্লিকে পোর্টফোলিও, SL অ্যালার্ট, ওয়াচলিস্ট বা CSV export।
- সারিতে ক্লিক করলে ওই সিম্বল ও ইনডিকেটর নিয়ে ৫ম শীটে চলে যায়।
- ক্যান্ডেল-কাউন্ট ও Buy price সবসময় ১D `signalTf` থেকে আসে; টার্গেট = দৈনিক ATR(14)-ভিত্তিক `max(0.8%, min(2.4%, ATR% × 1.2))` (উইকলি নয়)। টাইমফ্রেম শুধু ইনডিকেটর/চার্ট বদলায়। “পর্যন্ত” = সর্বোচ্চ ২৪টি ১D ক্যান্ডেল পর্যন্ত মাপা ঐতিহাসিক রেঞ্জ, গ্যারান্টি নয়।

## অ্যাপের মতো ইনস্টল (PWA)

`http://localhost:3001` (production build) খুললেই ডান-নিচে **“DSE Pro-কে অ্যাপ বানান”** বাটন দেখা যায়। Chrome/Edge-এ এটি চাপ দিয়ে বা ঠিকানা বারের ইনস্টল আইকন দিয়ে অ্যাপ ইনস্টল করুন; iPhone Safari-এ Share → **Add to Home Screen**। ইনস্টল করলে হোম স্ক্রিনে আইকন তৈরি হয় এবং অ্যাপটি ব্রাউজারের ট্যাব ছাড়া **standalone** মোডে খোলে।

- Manifest: `/manifest.webmanifest` · Icons: `/icon-192.png`, `/icon-512.png`, `/icon-maskable-512.png` · Service worker: `/sw.js`
- Service worker শুধু অ্যাপ শেল (HTML/CSS/JS/আইকন) ক্যাশে করে; `/api/**` ও `/api/stream` সবসময় লাইভ নেটওয়ার্ক থেকে আসে—ফলে দাম কখনো স্টেল থাকে না।
- অফলাইনে গেলে শেষ লোড করা অ্যাপ শেল খোলে (API ডাটা ছাড়া)।
- Shortcut: ইনস্টল করা অ্যাপে সরাসরি HALT+UPTREND / DSEX / চার্ট শীট খোলা যায় (`/?sheet=...`)।

## প্রযুক্তি

React 18 · TypeScript · Vite · Tailwind CSS · TradingView Lightweight Charts · Recharts · Express · SSE · shared TA engine (`shared/`).

## দাবিত্যাগ

এই টুলের সব গণনা শিক্ষামূলক/বিশ্লেষণাত্মক। কোনো বিনিয়োগ পরামর্শ নয়। বাজারে বিনিয়োগের আগে নিজের গবেষণা ও ঝুঁকি মূল্যায়ন করুন।
