import { BellRing, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';

export interface Toast {
  id: string;
  title: string;
  body?: string;
  kind: 'alert' | 'success' | 'info' | 'danger';
}

const ICONS = {
  alert: BellRing,
  success: CheckCircle2,
  info: Info,
  danger: ShieldAlert,
};

const STYLES = {
  alert: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  success: 'border-up/40 bg-up/10 text-up',
  info: 'border-accent/40 bg-accent/10 text-accent',
  danger: 'border-down/40 bg-down/10 text-down',
};

export default function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[320px] max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((t) => {
        const Icon = ICONS[t.kind];
        return (
          <div key={t.id} className={`pointer-events-auto flex items-start gap-2 rounded-lg border p-3 shadow-panel backdrop-blur ${STYLES[t.kind]}`}>
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold">{t.title}</div>
              {t.body && <div className="mt-0.5 text-[10px] opacity-80">{t.body}</div>}
            </div>
            <button onClick={() => onDismiss(t.id)} className="opacity-60 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
          </div>
        );
      })}
    </div>
  );
}
