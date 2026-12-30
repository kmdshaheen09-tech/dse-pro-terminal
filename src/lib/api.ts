import type {
  Alert,
  AlertDraft,
  BestMonthPayload,
  AnalysisPayload,
  Breadth,
  TomorrowCandidatesPayload,
  Candle,
  CompanyInfo,
  Holding,
  HoldingDraft,
  HistoryPayload,
  IndexChartPayload,
  MarketIndex,
  MomentumPayload,
  NewsItem,
  PortfolioPayload,
  Quote,
  RankBatchPayload,
  ScreenerRow,
  Sector,
  SourceInfo,
} from '../types';

const BASE = '';

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

async function request<T>(path: string, init?: RequestInit, timeoutMs = 12000): Promise<T> {
  const method = init?.method ?? 'GET';
  const attempts = method === 'GET' ? 3 : 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(`${BASE}${path}`, {
        ...init,
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      });
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt === attempts - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      continue;
    }

    if (!res.ok) {
      const retryable = RETRYABLE.has(res.status) && attempt < attempts - 1;
      clearTimeout(timer);
      if (retryable) {
        lastError = new Error(`${res.status} ${res.statusText}`);
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      const body = await res.text().catch(() => '');
      throw new Error(`${res.status} ${res.statusText} ${body}`.trim());
    }

    try {
      if (res.status === 204) return undefined as T;
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Request failed');
}

export const api = {
  health: () => request<{ ok: boolean; time: number; symbols: number; clients: number; mode: string }>('/api/health'),
  source: () => request<SourceInfo>('/api/source'),
  quotes: () => request<Quote[]>('/api/quotes'),
  quote: (symbol: string) => request<Quote>(`/api/quote/${encodeURIComponent(symbol)}`),
  symbols: () => request<{ symbol: string; name: string; sector: string; cap: string; div: number }[]>('/api/symbols'),
  history: (symbol: string, tf: string) =>
    request<HistoryPayload>(`/api/history?symbol=${encodeURIComponent(symbol)}&tf=${encodeURIComponent(tf)}`),
  historyStatus: () =>
    request<{
      ok: boolean;
      daily: { symbols: number; bars: number; from: string | null; to: string | null; version: number };
      intraday: { symbols: number; bars: number; from: string | null; to: string | null; version: number };
      source: SourceInfo;
    }>('/api/history/status'),
  importHistory: (body: {
    folder?: string;
    csv?: string;
    date?: string;
    filename?: string;
    records?: { symbol: string; date: string; open: number; high: number; low: number; close: number; volume: number }[];
    clear?: boolean;
  }) =>
    request<{
      ok: boolean;
      imported?: number;
      skipped?: number;
      symbols?: number;
      bars?: number;
      from?: string | null;
      to?: string | null;
      files?: number;
      fileErrors?: number;
      errors?: { file: string; error: string }[];
      error?: string;
      source: SourceInfo;
    }>('/api/history/import', { method: 'POST', body: JSON.stringify(body) }, 180000),
  indices: () => request<MarketIndex[]>('/api/indices'),
  indexChart: (code = 'DSEX', range = '1D') =>
    request<IndexChartPayload>(`/api/index/chart?code=${encodeURIComponent(code)}&range=${encodeURIComponent(range)}`),
  sectors: () => request<Sector[]>('/api/sectors'),
  momentum: (window = 5, limit = 20) =>
    request<MomentumPayload>(`/api/momentum?window=${window}&limit=${limit}`),
  tomorrowCandidates: (limit = 20) =>
    request<TomorrowCandidatesPayload>(`/api/tomorrow-candidates?limit=${limit}`),
  bestMonth: () => request<BestMonthPayload>('/api/best-month'),
  breadth: () => request<Breadth>('/api/breadth'),
  news: (limit = 30, symbol?: string) =>
    request<NewsItem[]>(`/api/news?limit=${limit}${symbol ? `&symbol=${encodeURIComponent(symbol)}` : ''}`),
  company: (symbol: string) => request<CompanyInfo>(`/api/company/${encodeURIComponent(symbol)}`),
  screener: (type: 'strong' | 'fast', limit = 24, sector?: string) =>
    request<ScreenerRow[]>(
      `/api/screener?type=${type}&limit=${limit}${sector ? `&sector=${encodeURIComponent(sector)}` : ''}`,
    ),
  analysis: (symbol: string, tf = '1D') =>
    request<AnalysisPayload>(`/api/analysis/${encodeURIComponent(symbol)}?tf=${encodeURIComponent(tf)}`),
  rankBatch: (tf = '1D', force = false) =>
    request<RankBatchPayload>(
      `/api/rank-batch?tf=${encodeURIComponent(tf)}${force ? '&force=1' : ''}`,
      undefined,
      60000,
    ),
  alerts: () => request<Alert[]>('/api/alerts'),
  createAlert: (draft: AlertDraft) => request<Alert>('/api/alerts', { method: 'POST', body: JSON.stringify(draft) }),
  updateAlert: (id: string, patch: Partial<Alert>) =>
    request<Alert>(`/api/alerts/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteAlert: (id: string) => request<void>(`/api/alerts/${id}`, { method: 'DELETE' }),
  portfolio: () => request<PortfolioPayload>('/api/portfolio'),
  addHolding: (draft: HoldingDraft) => request<Holding>('/api/portfolio', { method: 'POST', body: JSON.stringify(draft) }),
  updateHolding: (id: string, patch: Partial<Holding>) =>
    request<Holding>(`/api/portfolio/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteHolding: (id: string) => request<void>(`/api/portfolio/${id}`, { method: 'DELETE' }),
};

export type { Candle };

export function streamEvents(
  handlers: {
    onTick?: (p: { quotes: Quote[]; indices: MarketIndex[]; breadth: Breadth; sectors: Sector[] }) => void;
    onAlert?: (a: Alert) => void;
    onNews?: (p: { items: NewsItem[] }) => void;
    onStatus?: (connected: boolean) => void;
  },
): () => void {
  const source = new EventSource('/api/stream');
  source.addEventListener('open', () => handlers.onStatus?.(true));
  source.addEventListener('hello', () => handlers.onStatus?.(true));
  source.addEventListener('tick', (e) => {
    try {
      handlers.onTick?.(JSON.parse((e as MessageEvent).data));
    } catch {
      /* ignore malformed frame */
    }
  });
  source.addEventListener('alert', (e) => {
    try {
      handlers.onAlert?.(JSON.parse((e as MessageEvent).data) as Alert);
    } catch {
      /* ignore */
    }
  });
  source.addEventListener('news', (e) => {
    try {
      handlers.onNews?.(JSON.parse((e as MessageEvent).data));
    } catch {
      /* ignore */
    }
  });
  source.onerror = () => handlers.onStatus?.(false);
  return () => source.close();
}
