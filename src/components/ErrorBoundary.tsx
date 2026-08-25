import React, { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('FlowMind ErrorBoundary caught an exception:', error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.hash = '';
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-6 text-ink-900">
          <div className="clay-max max-w-lg w-full p-8 text-center space-y-6 shadow-clay-lg">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center mx-auto shadow-clay-sm">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-ink-900 tracking-tight">Workspace Refresh Needed</h2>
              <p className="text-sm text-ink-500 leading-relaxed">
                An unexpected UI state transition occurred. Click below to refresh your workspace.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3.5 rounded-xl bg-ink-900/5 text-left text-xs font-mono text-ink-700 overflow-x-auto border border-ink-900/10">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="clay-max-royal w-full sm:w-auto px-6 py-3 text-xs font-bold uppercase tracking-wider rounded-xl shadow-clay flex items-center justify-center gap-2 hover:scale-105 transition-all"
              >
                <RefreshCw className="w-4 h-4" /> Reload Workspace
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
                className="btn-ghost w-full sm:w-auto px-6 py-3 text-xs font-bold text-ink-700 rounded-xl shadow-clay-sm flex items-center justify-center gap-2 hover:border-royal-400 transition-all"
              >
                <Home className="w-4 h-4" /> Go to Home Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
