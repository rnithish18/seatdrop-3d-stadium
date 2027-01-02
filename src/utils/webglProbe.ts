export interface WebGlDiagnostics {
  plainWebGl2: 'PASS' | 'FAIL';
  plainWebGl1: 'PASS' | 'FAIL' | 'SKIPPED';
  probeCreationError: string;
  canvasCreationError: string;
  gpuRenderer: string;
  browser: string;
  userAgent: string;
}

export function detectBrowserLabel(ua: string): string {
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

export function readRendererFromContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
): string {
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

/**
 * Probes WebGL2 support on a tiny detached 1x1 canvas and immediately releases it.
 * Used at startup (before downloading Three.js/R3F chunks) and inside the diagnostics panel.
 */
export function runPlainWebGlProbe(canvasCreationError = ''): WebGlDiagnostics {
  if (typeof document === 'undefined') {
    return {
      plainWebGl2: 'FAIL',
      plainWebGl1: 'FAIL',
      probeCreationError: 'No document environment',
      canvasCreationError: canvasCreationError || 'None reported',
      gpuRenderer: 'Unavailable',
      browser: 'Unknown',
      userAgent: 'SSR',
    };
  }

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
    gl2 = probeCanvas.getContext('webgl2', {
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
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

export function detectStartupRenderMode(): {
  mode: '3d' | '2d';
  diagnostics: WebGlDiagnostics | null;
} {
  if (typeof window === 'undefined') return { mode: '2d', diagnostics: null };
  try {
    const modeParam = new URLSearchParams(window.location.search).get('mode');
    if (modeParam === '2d') {
      return {
        mode: '2d',
        diagnostics: {
          plainWebGl2: 'PASS',
          plainWebGl1: 'SKIPPED',
          probeCreationError: 'Opened directly in 2D mode (?mode=2d)',
          canvasCreationError: 'None reported',
          gpuRenderer: 'Skipped (?mode=2d)',
          browser: detectBrowserLabel(navigator.userAgent || ''),
          userAgent: navigator.userAgent || 'Unknown',
        },
      };
    }
  } catch {
    // ignore URL parse issues
  }
  const diag = runPlainWebGlProbe();
  return {
    mode: diag.plainWebGl2 === 'PASS' ? '3d' : '2d',
    diagnostics: diag.plainWebGl2 === 'PASS' ? null : diag,
  };
}
