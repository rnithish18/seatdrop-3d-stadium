import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { INSPECT_VIEWS } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { getSeatDataset } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { CameraRig } from './CameraRig';
import { LightingAndFX } from './LightingAndFX';
import { PitchAndScreens } from './PitchAndScreens';
import { SeatsLayer } from './SeatsLayer';
import { StadiumStructure } from './StadiumStructure';
import { Surroundings } from './Surroundings';

function PerfReporter() {
  const { gl } = useThree();
  const setPerfStats = useSeatDropStore((s) => s.setPerfStats);
  const benchSeq = useSeatDropStore((s) => s.benchSeq);
  const camSeq = useSeatDropStore((s) => s.camSeq);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const ds = useMemo(() => getSeatDataset(), []);
  const frameCount = useRef(0);
  const accTime = useRef(0);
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
    benchRef.current = {
      settleLeft: 1.15,
      frames: 0,
      elapsed: 0,
      done: false,
      avgFps: 0,
    };
  }, [benchSeq, camSeq, qualityMode]);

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
      setPerfStats({
        fps,
        avgFps10s: b.avgFps,
        avgWindowSec: Number(Math.min(b.elapsed, 10).toFixed(1)),
        avgDone: b.done,
        drawCalls: trackedRef.current.sceneCalls || gl.info.render.calls,
        triangles: trackedRef.current.sceneTriangles || gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        totalSeats: ds.totalSeats,
        availableSeats: ds.availableSeats,
        soldSeats: ds.soldSeats,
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
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const bloomEnabled = useSeatDropStore((s) => s.bloomEnabled);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const preset = LIGHTING_PRESETS[timeOfDay];

  const dpr: [number, number] = qualityMode === 'high' ? [1, 1.5] : [1, 1.0];

  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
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
        <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

        <LightingAndFX />
        <Surroundings />
        <StadiumStructure />
        <PitchAndScreens />
        <SeatsLayer />
        <CameraRig />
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
