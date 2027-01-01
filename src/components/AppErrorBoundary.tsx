import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';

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

export interface WebGlDiagnostics {
  plainWebGl2: 'PASS' | 'FAIL';
  plainWebGl1: 'PASS' | 'FAIL' | 'SKIPPED';
  probeCreationError: string;
  canvasCreationError: string;
  gpuRenderer: string;
  browser: string;
  userAgent: string;
}

function detectBrowserLabel(ua: string): string {
  const edge = ua.match(/Edg\/([\d.]+)/);
  if (edge) return `Edge ${edge[1]}`;
  const chrome = ua.match(/Chrome\/([\d.]+)/);
  if (chrome) return `Chrome ${chrome[1]}`;
  const firefox = ua.match(/Firefox\/([\d.]+)/);
  if (firefox) return `Firefox ${firefox[1]}`;
  const safari = ua.match(/Version\/([\d.]+).*Safari/);
  if (safari) return `Safari ${safari[1]}`;
  return 'Unknown browser';
}

function readRendererFromContext(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (renderer) return renderer;
    }
    return String(gl.getParameter(gl.RENDERER) || 'Unavailable');
  } catch {
    return 'Unavailable';
  }
}

function disposeTempContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null) {
  if (!gl) return;
  try {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // ignore cleanup failures
  }
}

function runPlainWebGlProbe(canvasCreationError: string): WebGlDiagnostics {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
  const browser = detectBrowserLabel(ua);
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 1;
  probeCanvas.height = 1;

  let probeCreationError = '';
  const onCreationError = (e: Event) => {
    const msg = (e as WebGLContextEvent).statusMessage;
    if (msg) probeCreationError = msg;
  };
  probeCanvas.addEventListener('webglcontextcreationerror', onCreationError, false);

  let gl2: WebGL2RenderingContext | null = null;
  let gl1: WebGLRenderingContext | null = null;
  let gpuRenderer = 'Unavailable';

  try {
    gl2 = probeCanvas.getContext('webgl2');
    if (gl2) {
      gpuRenderer = readRendererFromContext(gl2);
    } else {
      gl1 = (probeCanvas.getContext('webgl') ||
        probeCanvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      if (gl1) gpuRenderer = readRendererFromContext(gl1);
    }
  } catch (err) {
    if (!probeCreationError && err instanceof Error) probeCreationError = err.message;
  } finally {
    probeCanvas.removeEventListener('webglcontextcreationerror', onCreationError, false);
    disposeTempContext(gl2);
    disposeTempContext(gl1);
    probeCanvas.width = 0;
    probeCanvas.height = 0;
  }

  return {
    plainWebGl2: gl2 ? 'PASS' : 'FAIL',
    plainWebGl1: gl2 ? 'SKIPPED' : gl1 ? 'PASS' : 'FAIL',
    probeCreationError: probeCreationError || 'None reported',
    canvasCreationError: canvasCreationError || 'None reported',
    gpuRenderer,
    browser,
    userAgent: ua,
  };
}

interface ArenaFallbackCardProps {
  error: Error;
  isWebGl?: boolean;
  onRetry: () => void;
  fullScreen?: boolean;
  creationError?: string;
  attemptLabel?: string;
}

export function ArenaFallbackCard({
  error,
  isWebGl = false,
  onRetry,
  fullScreen = false,
  creationError = '',
  attemptLabel = '',
}: ArenaFallbackCardProps) {
  const [diag, setDiag] = useState<WebGlDiagnostics | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isWebGl) return;
    setDiag(runPlainWebGlProbe(creationError));
  }, [isWebGl, creationError]);

  const diagText = diag
    ? [
        `Error: ${error.message || 'Unknown'}`,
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
        .join('\n')
    : '';

  const handleCopy = async () => {
    if (!diagText) return;
    try {
      await navigator.clipboard.writeText(diagText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked — text box remains selectable
    }
  };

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
          {diag?.plainWebGl2 === 'FAIL'
            ? 'Plain WebGL2 also failed on a fresh canvas in this browser, so SEATDROP cannot fix this in app code. Check Chrome graphics settings and your Intel UHD driver below.'
            : isWebGl
              ? 'Your browser could not start a WebGL2 3D context right now. Retry with a fresh canvas or inspect the diagnostics below.'
              : 'SEATDROP hit a rendering error instead of showing a blank screen. You can retry right away or reload the page.'}
        </p>

        <div className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-left font-mono text-[10px] sm:text-[11px] text-amber-200 break-words select-text">
          {error.message || 'Unknown WebGL / rendering error'}
        </div>

        {diag && (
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
        )}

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
          <p className="text-[10px] font-mono text-muted/90 leading-snug">
            Check: <span className="text-ink">chrome://settings/system</span> (graphics acceleration ON) •{' '}
            <span className="text-ink">chrome://gpu</span> (WebGL2 status) • Update Intel UHD Graphics driver & relaunch Chrome
          </p>
        )}
      </div>
    </div>
  );
}
