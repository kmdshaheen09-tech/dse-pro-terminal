import type { ReactNode } from 'react';
import { num, pct, tone } from '../lib/format';

export function Panel({ title, subtitle, icon, action, children, className = '' }: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="flex items-center gap-2 border-b border-white/5 px-3 py-2.5">
        {icon && <span className="text-accent">{icon}</span>}
        <div className="min-w-0">
          <h2 className="truncate text-xs font-semibold uppercase tracking-wide text-slate-200">{title}</h2>
          {subtitle && <p className="truncate text-[10px] text-slate-500">{subtitle}</p>}
        </div>
        {action && <div className="ml-auto flex shrink-0 items-center gap-1">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function StatCard({ label, value, sub, icon, valueClass = '' }: {
  label: string;
  value: string;
  sub?: string;
  icon?: ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-slate-500">
        {icon && <span className="text-accent">{icon}</span>}
        {label}
      </div>
      <div className={`mt-1 font-mono text-lg font-semibold leading-none ${valueClass || 'text-slate-100'}`}>{value}</div>
      {sub && <div className="mt-1 text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

export function ChangeBadge({ value, digits = 2 }: { value: number | null | undefined; digits?: number }) {
  return (
    <span className={`font-mono text-xs font-semibold ${tone(value)}`}>
      {pct(value, digits)}
    </span>
  );
}

export function PriceRow({ label, value, suffix }: { label: string; value: string | number; suffix?: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 py-1.5 text-[11px] last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-mono font-medium text-slate-200">{value}{suffix && <span className="ml-0.5 text-slate-500">{suffix}</span>}</span>
    </div>
  );
}

export function ScoreBar({ value, color }: { value: number; color?: string }) {
  const c = color ?? (value >= 70 ? '#16c784' : value >= 45 ? '#f5b942' : '#ea3943');
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: c }} />
      </div>
      <span className="w-7 font-mono text-[10px] font-semibold" style={{ color: c }}>{num(value, 0)}</span>
    </div>
  );
}

export function Pill({ children, color = 'slate' }: { children: ReactNode; color?: 'slate' | 'green' | 'red' | 'amber' | 'blue' | 'purple' }) {
  const map = {
    slate: 'bg-slate-500/10 text-slate-400',
    green: 'bg-up/10 text-up',
    red: 'bg-down/10 text-down',
    amber: 'bg-amber-500/10 text-amber-400',
    blue: 'bg-sky-500/10 text-sky-400',
    purple: 'bg-purple-500/10 text-purple-400',
  };
  return <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${map[color]}`}>{children}</span>;
}

export function Empty({ text }: { text: string }) {
  return <div className="px-3 py-8 text-center text-[11px] text-slate-600">{text}</div>;
}
