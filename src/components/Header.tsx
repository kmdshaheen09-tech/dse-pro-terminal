import { useEffect, useState } from 'react';
import { Bell, CircleDot, Clock3, Database, Radio, ShieldCheck, TrendingDown, TrendingUp, Wifi, WifiOff } from 'lucide-react';
import { clock, compact, num } from '../lib/format';
import type { Breadth, SourceInfo } from '../types';

interface Props {
  connected: boolean;
  breadth?: Breadth | null;
  source?: SourceInfo | null;
  alertCount: number;
  onAlertsClick: () => void;
}

export default function Header({ connected, breadth, source, alertCount, onAlertsClick }: Props) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const adv = breadth?.advancers ?? 0;
  const dec = breadth?.decliners ?? 0;
  const total = Math.max(1, adv + dec);

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-base-950/95 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3 px-3 py-2 lg:px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-accent/30 to-blue-700/20 ring-1 ring-accent/30">
            <TrendingUp className="h-5 w-5 text-accent" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight tracking-tight text-slate-50">
              DSE <span className="text-accent">PRO</span> Terminal
            </h1>
            <p className="text-[9px] uppercase tracking-[0.18em] text-slate-500">Market Analytics Suite</p>
          </div>
        </div>

        <div className="hidden items-center gap-2 rounded-md border border-white/5 bg-base-900 px-2.5 py-1.5 md:flex">
          <span className={`flex items-center gap-1.5 text-[10px] font-semibold ${connected ? 'text-up' : 'text-down'}`}>
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? 'LIVE' : 'OFFLINE'}
          </span>
          <span className="h-3 w-px bg-white/10" />
          <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400"><Clock3 className="h-3 w-3" />{clock(now)}</span>
          <span className="h-3 w-px bg-white/10" />
          <span
            title={source?.priceSource ?? 'ডাটা উৎস লোড হচ্ছে'}
            className={`flex items-center gap-1 text-[10px] font-semibold ${source?.live && !source.stale ? 'text-up' : 'text-amber-400'}`}
          >
            {source?.live ? <Radio className="h-3 w-3" /> : <Database className="h-3 w-3" />}
            {source?.live ? (source.stale ? 'CACHED' : 'DSE LIVE') : 'DEMO DATA'}
          </span>
          {source?.session && (
            <>
              <span className="h-3 w-px bg-white/10" />
              <span className={`text-[10px] ${source.session.isOpen ? 'text-up' : 'text-slate-500'}`}>
                {source.session.isOpen ? 'মার্কেট খোলা' : 'মার্কেট বন্ধ'}
              </span>
            </>
          )}
        </div>

        <div className="hidden items-center gap-3 rounded-md border border-white/5 bg-base-900 px-3 py-1.5 lg:flex">
          <span className="text-[10px] uppercase tracking-wide text-slate-500">Market Breadth</span>
          <span className="flex items-center gap-1 font-mono text-[11px] font-semibold text-up"><TrendingUp className="h-3 w-3" />{adv}</span>
          <span className="flex items-center gap-1 font-mono text-[11px] font-semibold text-down"><TrendingDown className="h-3 w-3" />{dec}</span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-down/40">
            <div className="h-full bg-up transition-all" style={{ width: `${(adv / total) * 100}%` }} />
          </div>
          <span className="font-mono text-[10px] text-slate-500">Vol {compact(breadth?.totalVolume)}</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-md border border-up/20 bg-up/5 px-2 py-1 text-[10px] text-up sm:flex">
            <ShieldCheck className="h-3 w-3" /> Risk Engine Active
          </div>
          <button
            onClick={onAlertsClick}
            className="relative flex items-center gap-1.5 rounded-md border border-white/10 bg-base-800 px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-accent/40 hover:text-white"
          >
            <Bell className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">অ্যালার্ট</span>
            {alertCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-down px-1 text-[9px] font-bold text-white">
                {alertCount}
              </span>
            )}
          </button>
          <div className="hidden items-center gap-1.5 rounded-md bg-base-800 px-2 py-1.5 text-[10px] text-slate-400 xl:flex">
            <CircleDot className="h-2.5 w-2.5 text-gold" />
            <span className="font-mono">{num(breadth?.advancers ?? 0, 0)} / {num(breadth?.decliners ?? 0, 0)}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
