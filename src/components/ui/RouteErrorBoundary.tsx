import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { isChunkLoadError } from '../../lib/lazyWithRetry';

interface RouteErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Prevents blank white pages if a lazy portal chunk fails or a route throws
 * during rendering, offering cache-clearing reload and home recovery actions.
 */
export class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[RESTORA RouteErrorBoundary]', error, info.componentStack);
  }

  private handleHardReload = async () => {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
    } catch {
      // Ignore cache API failures
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleReturnHome = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined') {
      window.location.assign('/');
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const chunkFailure = isChunkLoadError(this.state.error);

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#F7F4F1] via-[#E5E4E2]/40 to-[#E6E0F0]/55 dark:from-[#1A1310] dark:via-[#241B17] dark:to-[#221C2A]">
        <div className="max-w-md w-full rounded-3xl p-7 bg-white/85 dark:bg-[#241B17]/90 backdrop-blur-xl border border-[#6F4E37]/20 dark:border-white/15 shadow-2xl space-y-4 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#6F4E37]/12 dark:bg-[#E6E0F0]/15 flex items-center justify-center text-[#6F4E37] dark:text-[#E6E0F0]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {chunkFailure ? 'RESTORA Update Ready' : 'Unable to Open This View'}
            </h1>
            <p className="text-xs leading-relaxed text-[#5A463B] dark:text-[#E5E4E2]/80">
              {chunkFailure
                ? 'A newer version of RESTORA was published while your browser kept older portal assets cached. Reload once to open your portal.'
                : 'An unexpected display error interrupted loading this portal view. Reload cleanly or return to RESTORA Home.'}
            </p>
            {this.state.error?.message && !chunkFailure && (
              <p className="text-[11px] font-mono text-[#6F4E37] dark:text-[#E6E0F0]/75 bg-[#E6E0F0]/45 dark:bg-white/6 rounded-xl px-3 py-1.5 break-words">
                {this.state.error.message}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void this.handleHardReload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#6F4E37] text-white text-xs font-bold shadow-md hover:opacity-95 transition-opacity cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload Portal
            </button>
            <button
              type="button"
              onClick={this.handleReturnHome}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-[#6F4E37]/25 dark:border-white/15 text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
