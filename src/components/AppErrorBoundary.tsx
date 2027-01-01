import { Component, type ErrorInfo, type ReactNode } from 'react';

interface BoundaryProps {
  children: ReactNode;
  scope?: 'app' | 'canvas';
  onError?: (error: Error) => void;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface BoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep console detail for diagnostics without silently blanking the screen
    console.error(`[SEATDROP ${this.props.scope ?? 'app'} error]`, error, info.componentStack);
    this.props.onError?.(error);
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) {
      return this.props.fallback(error, this.reset);
    }

    const isWebGl = /webgl|context|shader|gl/i.test(error.message);
    return (
      <ArenaFallbackCard
        error={error}
        isWebGl={isWebGl}
        onRetry={this.reset}
        fullScreen={this.props.scope !== 'canvas'}
      />
    );
  }
}

interface ArenaFallbackCardProps {
  error: Error;
  isWebGl?: boolean;
  onRetry: () => void;
  fullScreen?: boolean;
}

export function ArenaFallbackCard({
  error,
  isWebGl = false,
  onRetry,
  fullScreen = false,
}: ArenaFallbackCardProps) {
  return (
    <div
      role="alert"
      className={`${
        fullScreen ? 'fixed inset-0 z-50' : 'fixed inset-0 z-40'
      } flex items-center justify-center p-4 bg-void overflow-y-auto`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 35%, rgba(139,92,246,0.22) 0%, rgba(7,6,13,0) 62%)',
      }}
    >
      <div className="glass-card rounded-3xl p-5 sm:p-7 max-w-md w-full border border-pink/40 text-center flex flex-col items-center gap-3.5 shadow-2xl">
        <span className="sticker-badge bg-pink text-ink text-[10px]">
          {isWebGl ? 'WEBGL UNAVAILABLE' : 'ARENA RENDER ERROR'}
        </span>

        <h1 className="font-display-tight text-3xl sm:text-4xl text-ink tracking-wide">
          {isWebGl ? '3D GPU Context Blocked' : 'Something Went Wrong'}
        </h1>

        <p className="text-xs sm:text-sm text-muted leading-relaxed">
          {isWebGl
            ? 'Your browser could not start a WebGL 3D context right now. Close extra heavy tabs, enable Hardware Acceleration in Chrome Settings → System, or retry in Low quality.'
            : 'SEATDROP hit a rendering error instead of showing a blank screen. You can retry right away or reload the page.'}
        </p>

        <div className="w-full rounded-xl bg-black/55 border border-white/10 px-3 py-2 text-left font-mono text-[10px] sm:text-[11px] text-amber-200 break-words max-h-24 overflow-y-auto select-text">
          {error.message || 'Unknown WebGL / rendering error'}
        </div>

        <div className="flex items-center justify-center gap-2.5 flex-wrap w-full pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-full bg-lime text-void hover:brightness-110 px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition"
          >
            Retry in LOW Mode
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-white/10 hover:bg-white/20 text-ink px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition"
          >
            Reload Page
          </button>
        </div>

        {isWebGl && (
          <p className="text-[10px] font-mono text-muted/85">
            Chrome fix: Settings → System → &ldquo;Use graphics acceleration when available&rdquo; → Relaunch
          </p>
        )}
      </div>
    </div>
  );
}
