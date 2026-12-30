import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Panel } from './ui';

interface Props {
  title: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Keeps one broken sheet from taking down the whole terminal. */
export default class SheetGuard extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[sheet:${this.props.title}]`, error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Panel title={`${this.props.title} — লোড হতে পারেনি`} subtitle="অন্য শীটগুলো কাজ করছে" icon={<AlertTriangle className="h-3.5 w-3.5 text-down" />}>
        <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
          <p className="font-mono text-[11px] text-slate-400">{this.state.error.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-1.5 rounded border border-accent/30 bg-accent/10 px-3 py-1.5 text-[10px] font-semibold text-accent hover:bg-accent/20"
          >
            <RefreshCw className="h-3 w-3" /> আবার লোড করুন
          </button>
        </div>
      </Panel>
    );
  }
}
