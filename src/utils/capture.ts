export interface CameraShotSpec {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
  width?: number;
  height?: number;
}

type CaptureFn = (spec: CameraShotSpec) => string | null;

let activeCapturer: CaptureFn | null = null;

export function registerViewCapturer(fn: CaptureFn | null) {
  activeCapturer = fn;
}

/**
 * Synchronously captures a snapshot of the live 3D stadium from any exact camera pose
 * without needing preserveDrawingBuffer=true (zero GPU overhead during normal play).
 */
export function captureViewSnapshot(spec: CameraShotSpec): string | null {
  if (!activeCapturer) return null;
  try {
    return activeCapturer(spec);
  } catch {
    return null;
  }
}
