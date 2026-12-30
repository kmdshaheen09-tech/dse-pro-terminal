export const tk = (n: number | null | undefined, digits = 2) =>
  n == null || !Number.isFinite(n) ? '—' : `৳${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const num = (n: number | null | undefined, digits = 2) =>
  n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const pct = (n: number | null | undefined, digits = 2) =>
  n == null || !Number.isFinite(n) ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`;

export const compact = (n: number | null | undefined) => {
  if (n == null || !Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
};

export const tone = (n: number | null | undefined) => (n == null ? 'text-slate-400' : n > 0 ? 'text-up' : n < 0 ? 'text-down' : 'text-slate-400');

export const timeAgo = (ts: number) => {
  const diff = Math.max(0, Date.now() - ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'এখনই';
  if (min < 60) return `${min} মিনিট আগে`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} ঘণ্টা আগে`;
  return `${Math.floor(hr / 24)} দিন আগে`;
};

export const clock = (ts: number) =>
  new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export const sentimentLabel = (s: number) => (s >= 0.35 ? 'ইতিবাচক' : s <= -0.35 ? 'নেতিবাচক' : 'নিরপেক্ষ');
