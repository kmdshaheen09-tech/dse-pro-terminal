import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DSE Pro Terminal error:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-base-950 p-6">
        <div className="panel max-w-lg p-6 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-down" />
          <h1 className="mt-3 text-lg font-bold text-slate-100">অ্যাপে একটি সমস্যা হয়েছে</h1>
          <p className="mt-2 font-mono text-[11px] text-slate-500">{this.state.error.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="mx-auto mt-4 flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-semibold text-accent hover:bg-accent/20"
          >
            <RefreshCw className="h-3.5 w-3.5" /> আবার লোড করুন
          </button>
        </div>
      </div>
    );
  }
}
