import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { runPlainWebGlProbe, type WebGlDiagnostics } from '../utils/webglProbe';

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

interface DiagnosticsBlockProps {
  diag: WebGlDiagnostics;
  errorMessage?: string;
  attemptLabel?: string;
}

function DiagnosticsBlock({ diag, errorMessage, attemptLabel }: DiagnosticsBlockProps) {
  const [copied, setCopied] = useState(false);

  const diagText = [
    errorMessage ? `Error: ${errorMessage}` : null,
    attemptLabel ? `Attempt: ${attemptLabel}` : null,
    `Plain WebGL2 test: ${diag.plainWebGl2}`,
    diag.plainWebGl1 !== 'SKIPPED' ? `Plain WebGL1 test: ${diag.plainWebGl1}` : null,
    `App creation error: ${diag.canvasCreationError}`,
    `Probe creation error: ${diag.probeCreationError}`,
    `GPU renderer: ${diag.gpuRenderer}`,
    `Browser: ${diag.browser}`,
    `UA: ${diag.userAgent}`,
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(diagText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked — selectable box remains available
    }
  };

  return (
    <div className="w-full rounded-xl bg-black/65 border border-white/12 p-3 text-left font-mono text-[10px] text-ink/90 flex flex-col gap-1.5 select-text">
      <div className="flex items-center justify-between border-b border-white/10 pb-1">
        <span className="text-cyan font-bold uppercase tracking-wider">WebGL Diagnostics</span>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-md bg-white/10 hover:bg-lime hover:text-void px-2 py-0.5 text-[9px] font-bold uppercase cursor-pointer transition"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <div>
        <span className="text-muted">Plain WebGL2: </span>
        <span className={diag.plainWebGl2 === 'PASS' ? 'text-lime font-bold' : 'text-pink font-bold'}>
          {diag.plainWebGl2}
        </span>
        {diag.plainWebGl1 !== 'SKIPPED' && (
          <>
            <span className="text-muted"> • WebGL1: </span>
            <span className={diag.plainWebGl1 === 'PASS' ? 'text-amber-300 font-bold' : 'text-pink font-bold'}>
              {diag.plainWebGl1}
            </span>
          </>
        )}
      </div>
      {attemptLabel && (
        <div>
          <span className="text-muted">Attempts: </span>
          <span className="text-ink">{attemptLabel}</span>
        </div>
      )}
      <div className="break-words">
        <span className="text-muted">App webglcontextcreationerror: </span>
        <span className="text-amber-200">{diag.canvasCreationError}</span>
      </div>
      <div className="break-words">
        <span className="text-muted">Probe webglcontextcreationerror: </span>
        <span className="text-amber-200">{diag.probeCreationError}</span>
      </div>
      <div className="break-words">
        <span className="text-muted">GPU renderer: </span>
        <span className="text-cyan">{diag.gpuRenderer}</span>
      </div>
      <div className="break-words">
        <span className="text-muted">Browser: </span>
        <span className="text-ink">{diag.browser}</span>
      </div>
    </div>
  );
}

interface DiagnosticsModalProps {
  open: boolean;
  initialDiag: WebGlDiagnostics | null;
  onClose: () => void;
  onTry3d: () => void;
}

export function DiagnosticsModal({
  open,
  initialDiag,
  onClose,
  onTry3d,
}: DiagnosticsModalProps) {
  const [diag, setDiag] = useState<WebGlDiagnostics | null>(initialDiag);

  useEffect(() => {
    if (!open) return;
    setDiag(initialDiag ?? runPlainWebGlProbe());
  }, [open, initialDiag]);

  if (!open || !diag) return null;

  return (
    <div
      role="dialog"
      aria-label="WebGL Diagnostics"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/90 overflow-y-auto"
    >
      <div className="glass-card rounded-3xl p-5 sm:p-6 max-w-lg w-full border border-cyan/45 flex flex-col gap-3 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="sticker-badge bg-cyan text-void text-[9px]">DIAGNOSTICS</span>
            <h2 className="font-display-tight text-2xl sm:text-3xl text-ink mt-1 leading-none">
              WEBGL STATUS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diagnostics"
            className="text-muted hover:text-ink p-1.5 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-muted leading-relaxed">
          {diag.plainWebGl2 === 'FAIL'
            ? 'Plain WebGL2 is unavailable in this browser right now. 2D Mode keeps every venue, seat map, seat view, squad link, and DEMO ticket working with no browser flags.'
            : 'WebGL2 looks available! You can retry 3D Mode at any time while keeping your selected seat.'}
        </p>

        <DiagnosticsBlock diag={diag} />

        <div className="flex items-center justify-end gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setDiag(runPlainWebGlProbe())}
            className="rounded-full bg-white/10 hover:bg-white/20 text-ink px-3.5 py-2 text-[11px] font-mono font-bold uppercase cursor-pointer transition"
          >
            Re-run Probe
          </button>
          <button
            type="button"
            onClick={onTry3d}
            className="rounded-full bg-lime text-void hover:brightness-110 px-4 py-2 text-[11px] font-mono font-bold uppercase cursor-pointer transition"
          >
            Try 3D again
          </button>
        </div>

        <p className="text-[10px] font-mono text-muted/90 leading-snug">
          Chrome check: <span className="text-ink">chrome://settings/system</span> (graphics acceleration ON) •{' '}
          <span className="text-ink">chrome://gpu</span> (WebGL2 status) • Update Intel UHD driver & relaunch
        </p>
      </div>
    </div>
  );
}

interface ArenaFallbackCardProps {
  error: Error;
  isWebGl?: boolean;
  onRetry: () => void;
  onUse2d?: () => void;
  fullScreen?: boolean;
  creationError?: string;
  attemptLabel?: string;
}

export function ArenaFallbackCard({
  error,
  isWebGl = false,
  onRetry,
  onUse2d,
  fullScreen = false,
  creationError = '',
  attemptLabel = '',
}: ArenaFallbackCardProps) {
  const [diag, setDiag] = useState<WebGlDiagnostics | null>(null);

  useEffect(() => {
    if (!isWebGl) return;
    setDiag(runPlainWebGlProbe(creationError));
  }, [isWebGl, creationError]);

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
      <div className="glass-card rounded-3xl p-5 sm:p-6 max-w-lg w-full border border-pink/40 text-center flex flex-col items-center gap-3 shadow-2xl my-auto">
        <span className="sticker-badge bg-pink text-ink text-[10px]">
          {isWebGl ? 'WEBGL UNAVAILABLE' : 'ARENA RENDER ERROR'}
        </span>

        <h1 className="font-display-tight text-3xl sm:text-4xl text-ink tracking-wide">
          {isWebGl ? '3D GPU Context Blocked' : 'Something Went Wrong'}
        </h1>

        <p className="text-xs sm:text-sm text-muted leading-relaxed">
          {isWebGl
            ? 'Your browser could not start a WebGL2 context. Switch to 2D Mode for full seat selection, perspective seat views, squad links, and DEMO tickets.'
            : 'SEATDROP hit a rendering error instead of showing a blank screen. You can retry right away or reload the page.'}
        </p>

        <div className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-left font-mono text-[10px] sm:text-[11px] text-amber-200 break-words select-text">
          {error.message || 'Unknown WebGL / rendering error'}
        </div>

        {diag && (
          <DiagnosticsBlock
            diag={diag}
            errorMessage={error.message}
            attemptLabel={attemptLabel}
          />
        )}

        <div className="flex items-center justify-center gap-2.5 flex-wrap w-full pt-1">
          {onUse2d && (
            <button
              type="button"
              onClick={onUse2d}
              className="rounded-full bg-lime text-void hover:brightness-110 px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition"
            >
              Open 2D Mode
            </button>
          )}
          <button
            type="button"
            onClick={onRetry}
            className={`rounded-full px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition ${
              onUse2d
                ? 'bg-white/10 hover:bg-white/20 text-ink'
                : 'bg-lime text-void hover:brightness-110'
            }`}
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
      </div>
    </div>
  );
}
