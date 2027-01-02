import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { AppErrorBoundary, ArenaFallbackCard } from '../components/AppErrorBoundary';
import { runPlainWebGlProbe } from '../utils/webglProbe';
import { INSPECT_VIEWS } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { getSeatDataset } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { CameraRig } from './CameraRig';
import { CinematicIntros3D } from './CinematicIntros3D';
import { FootballModeExtras } from './FootballModeExtras';
import { GoalModeFX } from './GoalModeFX';
import { LightingAndFX } from './LightingAndFX';
import { PitchAndScreens } from './PitchAndScreens';
import { SeatsLayer } from './SeatsLayer';
import { StadiumStructure } from './StadiumStructure';
import { Surroundings } from './Surroundings';
import { TestShotFX } from './TestShotFX';

const CricketVenueScene = lazy(() =>
  import('./CricketVenueScene').then((m) => ({ default: m.CricketVenueScene })),
);
const ShowVenueScene = lazy(() =>
  import('./ShowVenueScene').then((m) => ({ default: m.ShowVenueScene })),
);
const AtmosphereFX = lazy(() =>
  import('./AtmosphereFX').then((m) => ({ default: m.AtmosphereFX })),
);
const DigitalTwinFX = lazy(() =>
  import('./DigitalTwinFX').then((m) => ({ default: m.DigitalTwinFX })),
);
const DroneAndEntranceFX = lazy(() =>
  import('./DroneAndEntranceFX').then((m) => ({ default: m.DroneAndEntranceFX })),
);

function detectGpuRenderer(gl: { getContext: () => WebGLRenderingContext | WebGL2RenderingContext }): string {
  try {
    const ctx = gl.getContext();
    const ext = ctx.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const raw = String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return raw.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 42) || 'Unknown WebGL';
    }
    return String(ctx.getParameter(ctx.RENDERER) || 'WebGL').slice(0, 42);
  } catch {
    return 'Unknown WebGL';
  }
}

function PerfReporter() {
  const { gl } = useThree();
  const setPerfStats = useSeatDropStore((s) => s.setPerfStats);
  const benchSeq = useSeatDropStore((s) => s.benchSeq);
  const camSeq = useSeatDropStore((s) => s.camSeq);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const autoFallbackToLow = useSeatDropStore((s) => s.autoFallbackToLow);
  const ds = useMemo(() => getSeatDataset(), []);
  const frameCount = useRef(0);
  const accTime = useRef(0);
  const gpuRef = useRef('Detecting...');
  const lowFpsStreakRef = useRef(0);
  const readyAtRef = useRef<number | null>(null);
  // 10-second steady-state FPS benchmark window (waits 1.15s for camera move to finish)
  const benchRef = useRef({
    settleLeft: 1.15,
    frames: 0,
    elapsed: 0,
    done: false,
    avgFps: 0,
  });
  // Capture true scene draw calls & triangles even when EffectComposer runs fullscreen bloom passes
  const trackedRef = useRef({ sceneCalls: 0, sceneTriangles: 0 });

  useEffect(() => {
    gpuRef.current = detectGpuRenderer(gl);
    readyAtRef.current = performance.now();
  }, [gl]);

  useEffect(() => {
    benchRef.current = {
      settleLeft: 1.15,
      frames: 0,
      elapsed: 0,
      done: false,
      avgFps: 0,
    };
  }, [benchSeq, camSeq, qualityMode, activeMode, activeVenueId]);

  useEffect(() => {
    const origRender = gl.render.bind(gl);
    gl.render = (scene, camera) => {
      origRender(scene, camera);
      const calls = gl.info.render.calls;
      const tris = gl.info.render.triangles;
      // EffectComposer's final blit/bloom quads report 1-2 calls; keep the real geometry pass
      if (calls > 2 || tris > 10) {
        trackedRef.current.sceneCalls = calls;
        trackedRef.current.sceneTriangles = tris;
      }
    };
    return () => {
      gl.render = origRender;
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.25);
    frameCount.current += 1;
    accTime.current += delta;

    const b = benchRef.current;
    if (b.settleLeft > 0) {
      b.settleLeft -= dt;
    } else if (!b.done) {
      b.frames += 1;
      b.elapsed += delta;
      b.avgFps = b.elapsed > 0 ? Number((b.frames / b.elapsed).toFixed(1)) : 0;
      if (b.elapsed >= 10.0) {
        b.done = true;
      }
    }

    if (accTime.current >= 0.4) {
      const fps = Math.round(frameCount.current / accTime.current);

      // Step 0: auto-switch to LOW if sustained FPS stays below 24 for 4 seconds
      const store = useSeatDropStore.getState();
      const settled =
        readyAtRef.current !== null && performance.now() - readyAtRef.current > 3500;
      if (
        settled &&
        store.drillLevel !== 'intro' &&
        store.qualityMode === 'high' &&
        !store.manualQualityOverride
      ) {
        if (fps < 24 && fps > 0) {
          lowFpsStreakRef.current += accTime.current;
          if (lowFpsStreakRef.current >= 4.0) {
            lowFpsStreakRef.current = 0;
            autoFallbackToLow();
          }
        } else {
          lowFpsStreakRef.current = Math.max(0, lowFpsStreakRef.current - accTime.current);
        }
      }

      const isFootball = store.activeMode === 'football';
      setPerfStats({
        fps,
        avgFps10s: b.avgFps,
        avgWindowSec: Number(Math.min(b.elapsed, 10).toFixed(1)),
        avgDone: b.done,
        drawCalls: trackedRef.current.sceneCalls || gl.info.render.calls,
        triangles: trackedRef.current.sceneTriangles || gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        gpuRenderer: gpuRef.current,
        totalSeats: isFootball ? ds.totalSeats : store.perfStats.totalSeats,
        availableSeats: isFootball ? ds.availableSeats : store.perfStats.availableSeats,
        soldSeats: isFootball ? ds.soldSeats : store.perfStats.soldSeats,
      });
      frameCount.current = 0;
      accTime.current = 0;
    }
  });

  return null;
}

function ReadySignal() {
  const markReady = useSeatDropStore((s) => s.markReady);
  const setLoadProgress = useSeatDropStore((s) => s.setLoadProgress);
  const fired = useRef(false);

  useEffect(() => {
    setLoadProgress(72);
    const id = requestAnimationFrame(() => {
      if (!fired.current) {
        fired.current = true;
        setLoadProgress(100);
        setTimeout(() => markReady(), 180);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [markReady, setLoadProgress]);

  return null;
}

export function StadiumScene() {
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const bloomEnabled = useSeatDropStore((s) => s.bloomEnabled);
  const setQualityMode = useSeatDropStore((s) => s.setQualityMode);
  const markReady = useSeatDropStore((s) => s.markReady);
  const switchTo2dMode = useSeatDropStore((s) => s.switchTo2dMode);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const weatherPreset = useSeatDropStore((s) => s.weatherPreset);
  const modalPaused = useSeatDropStore(
    (s) => s.ticketModalOpen || s.exploreModalOpen || s.labsModalOpen || s.compareModalOpen,
  );
  // Attempt 0: safe default attributes (alpha: false, stencil: false, powerPreference: 'default')
  // Attempt 1: single retry on a fresh <canvas> with minimal browser-default alpha: true
  const [safeRetry, setSafeRetry] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [canvasError, setCanvasError] = useState<Error | null>(null);
  const [isIntegratedGpu, setIsIntegratedGpu] = useState(false);
  const creationErrorRef = useRef('');
  const retryTimerRef = useRef<number | null>(null);
  const canvasCleanupRef = useRef<(() => void) | null>(null);
  const preset = LIGHTING_PRESETS[timeOfDay];

  const fogColor =
    weatherPreset === 'mist'
      ? '#475569'
      : weatherPreset === 'haze'
        ? '#785A4A'
        : weatherPreset === 'rain'
          ? '#182235'
          : preset.fogColor;
  const fogNear = weatherPreset === 'mist' ? 140 : weatherPreset === 'rain' ? 220 : weatherPreset === 'haze' ? 190 : preset.fogNear;
  const fogFar = weatherPreset === 'mist' ? 480 : weatherPreset === 'rain' ? 680 : weatherPreset === 'haze' ? 620 : preset.fogFar;

  // Lower backbuffer VRAM on integrated GPUs (Intel UHD / Iris / Vega / mobile) & LOW mode
  const dpr: [number, number] =
    safeRetry || qualityMode === 'low' || isIntegratedGpu ? [1, 1.0] : [1, 1.25];

  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  const scheduleFreshCanvas = useCallback((nextSafeRetry: boolean) => {
    if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current);
    setRetrying(true);
    setCanvasError(null);
    setContextLost(false);
    setSafeRetry(nextSafeRetry);
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      setCanvasKey((k) => k + 1);
      setRetrying(false);
    }, 150);
  }, []);

  const handleCanvasError = useCallback(
    (err: Error) => {
      const isWebGl = /webgl|context|shader|gl/i.test(err.message);
      // Only ONE automatic retry on a fresh canvas using safe browser-default options
      if (!safeRetry && isWebGl) {
        setQualityMode('low', false);
        scheduleFreshCanvas(true);
        return;
      }
      if (isWebGl) {
        switchTo2dMode(runPlainWebGlProbe(creationErrorRef.current || err.message));
        return;
      }
      setCanvasError(err);
      useSeatDropStore.getState().skipIntro();
      markReady();
    },
    [safeRetry, setQualityMode, scheduleFreshCanvas, switchTo2dMode, markReady],
  );

  const handleRetryCanvas = useCallback(() => {
    creationErrorRef.current = '';
    setQualityMode('low', false);
    scheduleFreshCanvas(true);
  }, [setQualityMode, scheduleFreshCanvas]);

  const createSafeGl = useCallback(
    (rawCanvas: unknown) => {
      const canvas = rawCanvas as HTMLCanvasElement;
      creationErrorRef.current = '';
      const onCreationError = (e: Event) => {
        const msg = (e as WebGLContextEvent).statusMessage;
        if (msg) creationErrorRef.current = msg;
      };
      canvas.addEventListener('webglcontextcreationerror', onCreationError, false);
      try {
        const renderer = new THREE.WebGLRenderer({
          canvas,
          // Attempt 0 avoids backbuffer alpha; Attempt 1 matches default browser WebGL2 attributes
          alpha: safeRetry,
          antialias: false,
          depth: true,
          stencil: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
          preserveDrawingBuffer: false,
        });
        renderer.toneMappingExposure = 1.05;
        return renderer;
      } finally {
        canvas.removeEventListener('webglcontextcreationerror', onCreationError, false);
      }
    },
    [safeRetry],
  );

  const handleCanvasCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.toneMappingExposure = 1.05;
      const rendererName = detectGpuRenderer(gl);
      setIsIntegratedGpu(/intel|uhd|iris|vega|mali|adreno|swiftshader/i.test(rendererName));

      canvasCleanupRef.current?.();
      const el = gl.domElement;
      const onLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onRestored = () => {
        setContextLost(false);
      };
      el.addEventListener('webglcontextlost', onLost, false);
      el.addEventListener('webglcontextrestored', onRestored, false);
      canvasCleanupRef.current = () => {
        el.removeEventListener('webglcontextlost', onLost, false);
        el.removeEventListener('webglcontextrestored', onRestored, false);
      };
    },
    [],
  );

  if (canvasError) {
    const isWebGl = /webgl|context|shader|gl/i.test(canvasError.message);
    return (
      <div className="absolute inset-0 w-full h-full">
        <ArenaFallbackCard
          error={canvasError}
          isWebGl={isWebGl}
          creationError={creationErrorRef.current}
          attemptLabel={safeRetry ? '2/2 (safe default retry failed)' : '1/2'}
          onRetry={handleRetryCanvas}
          onUse2d={() => switchTo2dMode(runPlainWebGlProbe(creationErrorRef.current || canvasError.message))}
        />
      </div>
    );
  }

  if (retrying) {
    return (
      <div className="absolute inset-0 w-full h-full bg-void flex items-center justify-center">
        <span className="font-mono text-xs text-muted uppercase tracking-widest">
          Starting fresh 3D canvas…
        </span>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full">
      <AppErrorBoundary
        key={`canvas-eb-${canvasKey}`}
        scope="canvas"
        onError={handleCanvasError}
        fallback={() => null}
      >
        <Canvas
          frameloop={modalPaused ? 'demand' : 'always'}
          dpr={dpr}
          camera={{
            position: INSPECT_VIEWS.above.position,
            fov: INSPECT_VIEWS.above.fov,
            near: 0.5,
            far: 1850,
          }}
          gl={(defaults) => createSafeGl(defaults.canvas)}
          onCreated={handleCanvasCreated}
        >
          <color attach="background" args={[preset.bg]} />
          <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

          <LightingAndFX />
          {activeMode === 'football' ? (
            <>
              <Surroundings />
              <StadiumStructure />
              <PitchAndScreens />
              <FootballModeExtras />
              <SeatsLayer />
              <GoalModeFX />
              <TestShotFX />
              <CameraRig />
            </>
          ) : activeMode === 'cricket' ? (
            <Suspense fallback={null}>
              <CricketVenueScene />
            </Suspense>
          ) : (
            <Suspense fallback={null}>
              <ShowVenueScene />
            </Suspense>
          )}
          <Suspense fallback={null}>
            <AtmosphereFX />
            <DigitalTwinFX />
            <DroneAndEntranceFX />
          </Suspense>
          <PerfReporter />
          <ReadySignal />
          <CinematicIntros3D />

          {!safeRetry && bloomEnabled && qualityMode === 'high' && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                resolutionScale={isIntegratedGpu ? 0.35 : 0.45}
                luminanceThreshold={1.25}
                intensity={0.44}
                radius={0.5}
              />
            </EffectComposer>
          )}
        </Canvas>
      </AppErrorBoundary>

      {contextLost && (
        <div
          role="alert"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-void/90"
        >
          <div className="glass-card rounded-3xl p-5 max-w-sm w-full border border-amber-300/45 text-center flex flex-col items-center gap-3">
            <span className="sticker-badge bg-amber-300 text-void text-[10px]">
              GPU CONTEXT PAUSED
            </span>
            <p className="text-xs text-muted leading-relaxed">
              The 3D graphics context was dropped by your browser. You can switch to 2D Mode without losing your selected seat.
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => switchTo2dMode(runPlainWebGlProbe('WebGL context lost mid-session'))}
                className="rounded-full bg-lime text-void hover:brightness-110 px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition"
              >
                Switch to 2D Mode
              </button>
              <button
                type="button"
                onClick={handleRetryCanvas}
                className="rounded-full bg-white/10 hover:bg-white/20 text-ink px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition"
              >
                Restore 3D View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
