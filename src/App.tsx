import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bot,
  CandlestickChart,
  History,
  Layers3,
  LineChart,
  RefreshCw,
  Rocket,
  SlidersHorizontal,
  TrendingUp,
  LayoutDashboard,
} from 'lucide-react';
import Header from './components/Header';
import GlobalTicker from './components/GlobalTicker';
import Sidebar from './components/Sidebar';
import DsexPanel from './components/DsexPanel';
import Watchlist from './components/Watchlist';
import SectorHeatmap from './components/SectorHeatmap';
import SheetGuard from './components/SheetGuard';
import InstallPrompt from './components/InstallPrompt';
import InfoNote from './components/InfoNote';
import Toasts, { type Toast } from './components/Toasts';
import { StatCard } from './components/ui';

// Heavy sheet panels are split into separate chunks so the first load stays small
// even on slow public tunnels. Chart/indicator libraries load only when needed.
const SectorRanking = lazy(() => import('./components/SectorRanking'));
const MomentumScreeners = lazy(() => import('./components/MomentumScreeners'));
const TomorrowWatchlist = lazy(() => import('./components/TomorrowWatchlist'));
const BestMonthPanel = lazy(() => import('./components/BestMonthPanel'));
const DualScreener = lazy(() => import('./components/DualScreener'));
const NewsSentiment = lazy(() => import('./components/NewsSentiment'));
const AlertsPanel = lazy(() => import('./components/AlertsPanel'));
const Portfolio = lazy(() => import('./components/Portfolio'));
const ChartPanel = lazy(() => import('./components/ChartPanel'));
const NextDayOutlook = lazy(() => import('./components/NextDayOutlook'));
const SummaryTable = lazy(() => import('./components/SummaryTable'));
const ForecastPanel = lazy(() => import('./components/ForecastPanel'));
const TradeSetupPanel = lazy(() => import('./components/TradeSetupPanel'));
const IndicatorLab = lazy(() => import('./components/IndicatorLab'));
const IndicatorWeights = lazy(() => import('./components/IndicatorWeights'));
const IndicatorWeightsLegacy = lazy(() => import('./components/IndicatorWeightsLegacy'));
const AiCommentPanel = lazy(() => import('./components/AiCommentPanel'));
const DecisionStrip = lazy(() => import('./components/DecisionStrip'));
const CircuitStatusPanel = lazy(() => import('./components/CircuitStatusPanel'));
const DataQualityPanel = lazy(() => import('./components/DataQualityPanel'));

const SheetFallback = () => (
  <div className="rounded border border-white/5 bg-base-900/60 p-6 text-center text-[11px] text-slate-500">
    লোড হচ্ছে…
  </div>
);
import { api, streamEvents } from './lib/api';
import { compact, num, pct, tk, tone } from './lib/format';
import type { IndicatorId } from './lib/indicatorEngine';
import type {
  Alert,
  AlertDraft,
  MomentumPayload,
  TomorrowCandidatesPayload,
  BestMonthPayload,
  AnalysisPayload,
  Breadth,
  CompanyInfo,
  HoldingDraft,
  MarketIndex,
  NewsItem,
  PortfolioPayload,
  Quote,
  ScreenerRow,
  Sector,
  SourceInfo,
} from './types';

type Sheet = 'overview' | 'sectors' | 'screeners' | 'analysis' | 'indicators' | 'indicator-weights' | 'indicator-weights-v2' | 'ai';

const SHEETS: { id: Sheet; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: '১ · DSEX', icon: LayoutDashboard },
  { id: 'sectors', label: '২ · সেক্টর', icon: Layers3 },
  { id: 'screeners', label: '৩ · র্যাঙ্ক', icon: Rocket },
  { id: 'analysis', label: '৪ · চার্ট', icon: CandlestickChart },
  { id: 'indicators', label: '৫ · ইনডিকেটর', icon: SlidersHorizontal },
  { id: 'indicator-weights', label: '৬ · ইনডিকেটর ওয়েস্ট', icon: BarChart3 },
  { id: 'indicator-weights-v2', label: '৭ · ওয়েস্ট (নতুন)', icon: History },
  { id: 'ai', label: '৮ · AI লাইভ', icon: Bot },
];

const VALID_SHEETS: Sheet[] = ['overview', 'sectors', 'screeners', 'analysis', 'indicators', 'indicator-weights', 'indicator-weights-v2', 'ai'];

function sheetFromUrl(): Sheet {
  if (typeof window === 'undefined') return 'overview';
  const value = new URLSearchParams(window.location.search).get('sheet') as Sheet | null;
  return value && VALID_SHEETS.includes(value) ? value : 'overview';
}

export default function App() {
  const [sheet, setSheetState] = useState<Sheet>(sheetFromUrl);
  const setSheet = (next: Sheet) => {
    setSheetState(next);
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (next === 'overview') url.searchParams.delete('sheet');
    else url.searchParams.set('sheet', next);
    window.history.replaceState(null, '', url);
  };
  const [symbol, setSymbol] = useState('GP');
  const [labIndicator, setLabIndicator] = useState<IndicatorId | null>(null);
  const [tf, setTf] = useState('1D');
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [indices, setIndices] = useState<MarketIndex[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [breadth, setBreadth] = useState<Breadth | null>(null);
  const [source, setSource] = useState<SourceInfo | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [symbolNews, setSymbolNews] = useState<NewsItem[]>([]);
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisPayload | null>(null);
  const [fastRows, setFastRows] = useState<ScreenerRow[]>([]);
  const [strongRows, setStrongRows] = useState<ScreenerRow[]>([]);
  const [fastLoading, setFastLoading] = useState(true);
  const [strongLoading, setStrongLoading] = useState(true);
  const [fastUpdated, setFastUpdated] = useState(0);
  const [strongUpdated, setStrongUpdated] = useState(0);
  const [momentum, setMomentum] = useState<MomentumPayload | null>(null);
  const [tomorrow, setTomorrow] = useState<TomorrowCandidatesPayload | null>(null);
  const [tomorrowLoading, setTomorrowLoading] = useState(true);
  const [momentumLoading, setMomentumLoading] = useState(true);
  const [momentumWindow, setMomentumWindow] = useState(5);
  const [bestMonth, setBestMonth] = useState<BestMonthPayload | null>(null);
  const [bestMonthLoading, setBestMonthLoading] = useState(true);
  const [portfolio, setPortfolio] = useState<PortfolioPayload | null>(null);
  const [symbolCircuit, setSymbolCircuit] = useState<any>(null);
  const [symbolCircuitLoading, setSymbolCircuitLoading] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [loadingCompany, setLoadingCompany] = useState(true);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const quote = useMemo(() => quotes.find((q) => q.symbol === symbol), [quotes, symbol]);
  const dsex = useMemo(() => indices.find((i) => i.symbol === 'DSEX') ?? indices[0], [indices]);

  const addToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((list) => [...list.slice(-4), { ...t, id }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 8000);
  }, []);

  /* ---------------------------------------------------------- bootstrap */
  useEffect(() => {
    api.quotes().then(setQuotes).catch((e: Error) => addToast({ kind: 'danger', title: 'API সংযোগ ব্যর্থ', body: e.message }));
    api.indices().then(setIndices).catch(() => undefined);
    api.sectors().then(setSectors).catch(() => undefined);
    api.breadth().then(setBreadth).catch(() => undefined);
    api.source().then(setSource).catch(() => undefined);
    api.news(30).then(setNews).catch(() => undefined);
    api.alerts().then(setAlerts).catch(() => undefined);
    api.portfolio().then(setPortfolio).catch(() => undefined);
  }, [addToast]);

  useEffect(() => {
    let alive = true;
    setLoadingCompany(true);
    setLoadingAnalysis(true);
    api.company(symbol).then((c) => alive && setCompany(c)).catch(() => alive && setCompany(null)).finally(() => alive && setLoadingCompany(false));
    api.analysis(symbol, tf).then((a) => alive && setAnalysis(a)).catch(() => alive && setAnalysis(null)).finally(() => alive && setLoadingAnalysis(false));
    api.news(8, symbol).then((n) => alive && setSymbolNews(n)).catch(() => alive && setSymbolNews([]));
    return () => { alive = false; };
  }, [symbol, tf]);

  useEffect(() => {
    let alive = true;
    setFastLoading(true);
    setStrongLoading(true);
    api.screener('fast', 20)
      .then((r) => alive && setFastRows(r))
      .catch(() => alive && setFastRows([]))
      .finally(() => { alive && setFastLoading(false); alive && setFastUpdated(Date.now()); });
    api.screener('strong', 20)
      .then((r) => alive && setStrongRows(r))
      .catch(() => alive && setStrongRows([]))
      .finally(() => { alive && setStrongLoading(false); alive && setStrongUpdated(Date.now()); });
    return () => { alive = false; };
  }, [quotes.length]);

  useEffect(() => {
    let alive = true;
    setMomentumLoading(true);
    api.momentum(momentumWindow, 20)
      .then((r) => alive && setMomentum(r))
      .catch(() => alive && setMomentum(null))
      .finally(() => alive && setMomentumLoading(false));
    return () => { alive = false; };
  }, [quotes.length, momentumWindow]);

  // Selected symbol's circuit/halt status for Sheet 4 (real daily bars).
  useEffect(() => {
    let alive = true;
    setSymbolCircuitLoading(true);
    api.momentum(5, 80)
      .then((r) => {
        if (!alive) return;
        const row = (r.upperCircuit || []).find((x: any) => x.symbol === symbol) ?? null;
        setSymbolCircuit(row);
      })
      .catch(() => alive && setSymbolCircuit(null))
      .finally(() => alive && setSymbolCircuitLoading(false));
    return () => { alive = false; };
  }, [symbol, quotes.length]);

  useEffect(() => {
    let alive = true;
    setTomorrowLoading(true);
    api.tomorrowCandidates(20)
      .then((r) => alive && setTomorrow(r))
      .catch(() => alive && setTomorrow(null))
      .finally(() => alive && setTomorrowLoading(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    setBestMonthLoading(true);
    api.bestMonth()
      .then((r) => alive && setBestMonth(r))
      .catch(() => alive && setBestMonth(null))
      .finally(() => alive && setBestMonthLoading(false));
    return () => { alive = false; };
  }, [quotes.length]);

  useEffect(() => {
    const t = window.setInterval(() => {
      api.source().then(setSource).catch(() => {});
      api.screener('fast', 20).then(setFastRows).catch(() => {});
      api.screener('strong', 20).then(setStrongRows).catch(() => {});
      api.momentum(momentumWindow, 20).then(setMomentum).catch(() => {});
      api.bestMonth().then(setBestMonth).catch(() => {});
      api.tomorrowCandidates(20).then(setTomorrow).catch(() => {});
    }, 60000);
    return () => window.clearInterval(t);
  }, [momentumWindow]);

  /* --------------------------------------------------------------- SSE */
  useEffect(() => {
    return streamEvents({
      onStatus: setConnected,
      onTick: (p) => {
        setQuotes(p.quotes);
        setIndices(p.indices);
        setSectors(p.sectors);
        setBreadth(p.breadth);
      },
      onNews: (p) => setNews((prev) => [...p.items, ...prev.filter((n) => !p.items.some((x) => x.id === n.id))].slice(0, 40)),
      onAlert: (a) => {
        setAlerts((prev) => prev.map((x) => (x.id === a.id ? a : x)));
        addToast({
          kind: a.type === 'stopLoss' ? 'danger' : 'alert',
          title: a.type === 'stopLoss' ? 'STOP LOSS HIT' : `${a.symbol} অ্যালার্ট ট্রিগার`,
          body: a.message,
        });
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(a.type === 'stopLoss' ? 'STOP LOSS HIT' : `${a.symbol} Alert`, { body: a.message });
        }
      },
    });
  }, [addToast]);

  /* ------------------------------------------------------------ actions */
  const selectSymbol = useCallback((s: string) => {
    setSymbol(s.toUpperCase());
    setSheet('analysis');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const jump = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);

  const openAlerts = () => {
    setAlertsOpen(true);
    setSheet('screeners');
    jump('alerts');
  };

  const addAlert = async (draft: AlertDraft) => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
    try {
      const a = await api.createAlert(draft);
      setAlerts((prev) => [a, ...prev]);
      addToast({ kind: 'success', title: 'অ্যালার্ট তৈরি হয়েছে', body: `${a.symbol} — ${a.type} @ ${a.value}` });
    } catch (e) {
      addToast({ kind: 'danger', title: 'অ্যালার্ট যোগ করা যায়নি', body: (e as Error).message });
    }
  };

  const addHolding = async (draft: HoldingDraft) => {
    try {
      await api.addHolding(draft);
      setPortfolio(await api.portfolio());
      if (draft.stopLoss) await addAlert({ symbol: draft.symbol, type: 'stopLoss', value: draft.stopLoss, note: 'Portfolio stop loss', enabled: true });
      addToast({ kind: 'success', title: 'হোল্ডিং যোগ হয়েছে', body: `${draft.symbol} · ${draft.quantity} শেয়ার` });
    } catch (e) {
      addToast({ kind: 'danger', title: 'হোল্ডিং যোগ করা যায়নি', body: (e as Error).message });
    }
  };

  const setStopLossAlert = (s: string, price: number) => {
    void addAlert({ symbol: s, type: 'stopLoss', value: price, note: 'Auto trade setup stop loss', enabled: true });
  };

  const refreshAll = () => {
    api.source().then(setSource).catch(() => undefined);
    api.quotes().then(setQuotes).catch(() => undefined);
    api.analysis(symbol, tf).then(setAnalysis).catch(() => undefined);
    api.screener('fast', 20).then(setFastRows).catch(() => undefined);
    api.screener('strong', 20).then(setStrongRows).catch(() => undefined);
    api.momentum(momentumWindow, 20).then(setMomentum).catch(() => undefined);
    api.bestMonth().then(setBestMonth).catch(() => undefined);
    api.portfolio().then(setPortfolio).catch(() => undefined);
    addToast({ kind: 'info', title: 'রিফ্রেস সম্পন্ন', body: 'সব ডাটা আবার লোড করা হয়েছে।' });
  };

  return (
    <div className="min-h-screen bg-base-950 text-slate-200">
      <Header connected={connected} breadth={breadth} source={source} alertCount={alerts.filter((a) => a.enabled && !a.triggered).length} onAlertsClick={openAlerts} />

      <GlobalTicker indices={indices} />

      <nav className="sticky top-[57px] z-30 border-b border-white/5 bg-base-900/95 backdrop-blur">
        <div className="flex items-center gap-1 overflow-x-auto px-3 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SHEETS.map((s) => {
            const Icon = s.icon;
            const active = sheet === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSheet(s.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1.5 text-[10px] font-medium transition ${active ? 'bg-accent/15 text-accent' : 'text-slate-500 hover:bg-white/5 hover:text-slate-200'}`}
              >
                <Icon className="h-3 w-3" /> {s.label}
              </button>
            );
          })}
          <button onClick={refreshAll} className="ml-auto flex shrink-0 items-center gap-1 rounded px-2 py-1.5 text-[10px] text-slate-500 hover:text-accent">
            <RefreshCw className="h-3 w-3" /> রিফ্রেস
          </button>
        </div>
      </nav>

      <div className="mx-auto grid max-w-[1800px] gap-3 p-3 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-[104px] lg:self-start">
          <Sidebar
            quotes={quotes}
            sectors={sectors}
            symbol={symbol}
            onSelect={selectSymbol}
            showMarketPanels={sheet === 'overview' || sheet === 'sectors'}
          />
        </div>

        <main className="min-w-0 space-y-3">
          {sheet === 'overview' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                <StatCard label="লাস্ট প্রাইস" value={quote ? tk(quote.price) : '—'} sub={quote?.name} icon={<TrendingUp className="h-3 w-3" />} valueClass={tone(quote?.changePct ?? 0)} />
                <StatCard label="চেঞ্জ" value={quote ? pct(quote.changePct) : '—'} sub={quote ? `${quote.change >= 0 ? '+' : ''}${tk(quote.change)}` : '—'} icon={quote && quote.changePct >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />} valueClass={tone(quote?.changePct ?? 0)} />
                <StatCard label="ডে হাই / লো" value={quote ? `${num(quote.high)} / ${num(quote.low)}` : '—'} sub="আজকের রেঞ্জ" icon={<Activity className="h-3 w-3" />} />
                <StatCard label="ভলিউম" value={quote ? compact(quote.volume) : '—'} sub="শেয়ার" icon={<BarChart3 className="h-3 w-3" />} />
                <StatCard label="DSEX" value={dsex ? num(dsex.value) : '—'} sub={dsex ? pct(dsex.changePct) : '—'} icon={<LineChart className="h-3 w-3" />} valueClass={tone(dsex?.changePct ?? 0)} />
                <StatCard label="স্ক্রিনার স্কোর" value={strongRows.find((r) => r.symbol === symbol)?.strengthScore?.toString() ?? '—'} sub="STRONG স্কোর" icon={<Bell className="h-3 w-3" />} valueClass="text-accent" />
              </div>
              <div className="grid gap-3 xl:grid-cols-2">
                <Watchlist quotes={quotes} symbol={symbol} onSelect={selectSymbol} />
                <SectorHeatmap sectors={sectors} bestSectors={bestMonth?.sectors ?? []} onSelect={selectSymbol} />
              </div>
              <DsexPanel indices={indices} breadth={breadth} source={source} />
            </div>
          )}

          <Suspense fallback={<SheetFallback />}>
            {sheet === 'sectors' && <SectorRanking sectors={sectors} onSelect={selectSymbol} />}

          {sheet === 'screeners' && (
            <div className="space-y-3">
              <MomentumScreeners
                payload={momentum}
                loading={momentumLoading}
                window={momentumWindow}
                onWindow={setMomentumWindow}
                onSelect={selectSymbol}
                live={!!source?.live}
              />
              <TomorrowWatchlist payload={tomorrow} loading={tomorrowLoading} onSelect={selectSymbol} />
              <BestMonthPanel payload={bestMonth} loading={bestMonthLoading} onSelect={selectSymbol} />
              <DualScreener
                fastRows={fastRows}
                strongRows={strongRows}
                fastLoading={fastLoading}
                strongLoading={strongLoading}
                fastUpdated={fastUpdated}
                strongUpdated={strongUpdated}
                onSelect={selectSymbol}
              />
              <div className="grid gap-3 xl:grid-cols-2">
                <div id="news" className="scroll-mt-28"><NewsSentiment news={news} onSymbolClick={selectSymbol} /></div>
                <div id="alerts" className="scroll-mt-28">
                  {alertsOpen && <div className="mb-1 text-[10px] text-accent">↓ অ্যালার্ট প্যানেল</div>}
                  <AlertsPanel
                    alerts={alerts}
                    quotes={quotes}
                    defaultSymbol={symbol}
                    onAdd={(d) => void addAlert(d)}
                    onToggle={(a) => {
                      const next = { ...a, enabled: !a.enabled };
                      setAlerts((prev) => prev.map((x) => (x.id === a.id ? next : x)));
                      void api.updateAlert(a.id, { enabled: next.enabled });
                    }}
                    onDelete={(id) => { setAlerts((prev) => prev.filter((x) => x.id !== id)); void api.deleteAlert(id); }}
                    onSelect={selectSymbol}
                  />
                </div>
              </div>
              <div id="portfolio" className="scroll-mt-28">
                <Portfolio portfolio={portfolio} quotes={quotes} onAdd={(d) => void addHolding(d)} onDelete={(id) => { void api.deleteHolding(id).then(() => api.portfolio().then(setPortfolio)); }} onSelect={selectSymbol} />
              </div>
            </div>
          )}

          {sheet === 'analysis' && (
            <SheetGuard key={`${symbol}-${tf}`} title="চার্ট ও বিশ্লেষণ">
              <div className="space-y-3">
                <div id="decision" className="scroll-mt-28">
                  <DecisionStrip symbol={symbol} quote={quote} analysis={analysis} source={source} loading={loadingAnalysis} />
                </div>
                <div id="terminal" className="scroll-mt-28">
                  <ChartPanel symbol={symbol} tf={tf} onTfChange={setTf} quote={quote} forecast={analysis?.forecast} />
                </div>
                <div id="setup" className="scroll-mt-28">
                  <TradeSetupPanel symbol={symbol} setup={analysis?.setup} quote={quote} onSetStopLoss={setStopLossAlert} />
                </div>
                <div id="circuit-status" className="scroll-mt-28">
                  <CircuitStatusPanel symbol={symbol} row={symbolCircuit} loading={symbolCircuitLoading} />
                </div>
                <div id="next-day" className="scroll-mt-28">
                  <NextDayOutlook outlook={analysis?.nextDay ?? null} loading={loadingAnalysis} symbol={symbol} />
                </div>
                <div id="forecast" className="scroll-mt-28">
                  <ForecastPanel forecast={analysis?.forecast} loading={loadingAnalysis} />
                </div>
                <div id="data-quality" className="scroll-mt-28">
                  <DataQualityPanel symbol={symbol} quote={quote} analysis={analysis} source={source} company={company} />
                </div>
                <div id="summary" className="scroll-mt-28">
                  <SummaryTable company={company} news={symbolNews} quote={quote} loading={loadingCompany} />
                </div>
                <div id="ai-live" className="scroll-mt-28">
                  <AiCommentPanel symbol={symbol} />
                </div>
              </div>
            </SheetGuard>
          )}

          {sheet === 'indicators' && (
            <SheetGuard title="ইনডিকেটর ল্যাব">
              <IndicatorLab
                quotes={quotes}
                symbol={symbol}
                source={source}
                initialIndicator={labIndicator ?? undefined}
                onSelect={(s) => setSymbol(s.toUpperCase())}
              />
            </SheetGuard>
          )}

          {sheet === 'indicator-weights' && (
            <SheetGuard title="ইনডিকেটর ওয়েস্ট — BUY TOP 20 (আগের ভার্সন)">
              <IndicatorWeightsLegacy
                quotes={quotes}
                symbol={symbol}
                source={source}
                onOpenIndicator={(s, id) => {
                  setSymbol(s.toUpperCase());
                  setLabIndicator(id);
                  setSheet('indicators');
                }}
              />
            </SheetGuard>
          )}

          {sheet === 'indicator-weights-v2' && (
            <SheetGuard title="ইনডিকেটর ওয়েস্ট — ট্যাগ · HALT · BEST (নতুন)">
              <IndicatorWeights
                quotes={quotes}
                symbol={symbol}
                source={source}
                onOpenIndicator={(s, id) => {
                  setSymbol(s.toUpperCase());
                  setLabIndicator(id);
                  setSheet('indicators');
                }}
              />
            </SheetGuard>
          )}
          {sheet === 'ai' && (
            <SheetGuard key={symbol} title="AI লাইভ কমেন্ট">
              <AiCommentPanel symbol={symbol} />
            </SheetGuard>
          )}
          </Suspense>

          <InfoNote />

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 px-1 py-4 text-[9px] text-slate-600">
            <span>
              DSE Pro Terminal v1.0 ·{' '}
              {source?.live
                ? `লাইভ দাম: dsebd.org · ${source.symbolCount} টি স্টক · ${source.indices} টি ইনডেক্স · ${source.historySource}`
                : 'অফলাইন ডেমো ডাটা · লাইভ ফিডে সংযোগ হলে স্বয়ংক্রিয়ভাবে বাস্তব দামে চলে যাবে'}
            </span>
            <span>টেকনিক্যাল অ্যানালাইসিস বিনিয়োগ পরামর্শ নয় · নিজের ঝুঁকি মূল্যায়ন করুন</span>
          </footer>
        </main>
      </div>

      <InstallPrompt />
      <Toasts toasts={toasts} onDismiss={(id) => setToasts((list) => list.filter((t) => t.id !== id))} />
    </div>
  );
}
