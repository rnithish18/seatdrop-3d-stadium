import { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { INSPECT_VIEWS } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { getSeatDataset } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { CameraRig } from './CameraRig';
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
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const weatherPreset = useSeatDropStore((s) => s.weatherPreset);
  const modalPaused = useSeatDropStore(
    (s) => s.ticketModalOpen || s.exploreModalOpen || s.labsModalOpen || s.compareModalOpen,
  );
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

  const dpr: [number, number] = qualityMode === 'high' ? [1, 1.5] : [1, 1.0];

  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        frameloop={modalPaused ? 'demand' : 'always'}
        dpr={dpr}
        camera={{
          position: INSPECT_VIEWS.above.position,
          fov: INSPECT_VIEWS.above.fov,
          near: 0.5,
          far: 1850,
        }}
        gl={{
          antialias: qualityMode === 'high',
          powerPreference: 'high-performance',
          toneMappingExposure: 1.05,
        }}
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

        {bloomEnabled && qualityMode === 'high' && (
          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              resolutionScale={0.5}
              luminanceThreshold={1.25}
              intensity={0.44}
              radius={0.5}
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
