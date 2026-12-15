import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error?.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(message) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        message = `Cloud sync issue (${parsed.operationType ?? 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('KnowIQ ErrorBoundary caught:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleRecoverHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] bg-[var(--kq-bg)] text-[var(--kq-text)] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-[var(--kq-text)]">
                Something tripped up
              </h1>
              <p className="text-xs text-[var(--kq-muted)]">
                Your local KnowIQ progress is safely saved.
              </p>
            </div>
          </div>

          <p className="text-xs text-[var(--kq-muted)] bg-[var(--kq-bg)] border border-[var(--kq-border)] rounded-2xl p-3 break-words">
            {this.state.errorMessage}
          </p>

          <div className="flex gap-2">
            <button
              onClick={this.handleRecoverHome}
              className="flex-1 min-h-[42px] rounded-2xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)]"
            >
              Try Again
            </button>
            <button
              onClick={this.handleReload}
              className="flex-1 min-h-[42px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reload KnowIQ
            </button>
          </div>
        </div>
      </div>
    );
  }
}
