import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { LIGHTING_PRESETS } from '../config/theme';
import {
  buildCricketSeatLayout,
  cricketSeatToViewTarget,
  findNearestSeatByPoint,
} from '../data/seatView';
import { getVenueById, type VenueRecord } from '../data/venues';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore, type CricketCamPreset } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';
import { registerViewCapturer } from '../utils/capture';
import { useSafeGpuDispose } from '../utils/dispose';
import { SharedPovController } from './SharedPovController';

const CRICKET_CAM_POSES: Record<
  CricketCamPreset,
  { position: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  overview: { position: [210, 175, 225], target: [0, 8, 0], fov: 46 },
  pitch: { position: [0, 2.6, 22], target: [0, 1.5, -18], fov: 56 },
  bowler: { position: [0, 2.1, -14.5], target: [0, 1.2, 18], fov: 52 },
  pavilion: { position: [0, 24, -108], target: [0, 2, 10], fov: 52 },
  sixzone: { position: [96, 44, 72], target: [0, 4, 0], fov: 58 },
  fanzone: { position: [-52, 20, 48], target: [68, 14, -52], fov: 60 },
  sixpred: { position: [-6, 4.2, 16], target: [96, 22, 68], fov: 62 },
  dugout: { position: [71, 2.4, 2], target: [-12, 2.2, 0], fov: 58 },
};

function createCricketFieldTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  // Base lush stadium outfield
  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, size, size);

  // Concentric mowed rings
  for (let r = 490; r > 40; r -= 26) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = (Math.floor(r / 26) % 2 === 0) ? '#156035' : '#18703E';
    ctx.fill();
  }

  // Faint radial stripes overlay
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#A7F3D0';
  for (let i = 0; i < 16; i += 2) {
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 490, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 30-yard fielding circle (dashed white)
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 196, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Boundary rope (crisp white outer circle)
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(c, c, 444, 0, Math.PI * 2);
  ctx.stroke();

  // Central clay square (wicket block)
  ctx.fillStyle = '#A38B5F';
  ctx.fillRect(c - 42, c - 78, 84, 156);
  // Active 22-yard center pitch strip
  ctx.fillStyle = '#D4B98A';
  ctx.fillRect(c - 12, c - 68, 24, 136);
  // Popping creases
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c - 18, c - 52);
  ctx.lineTo(c + 18, c - 52);
  ctx.moveTo(c - 18, c + 52);
  ctx.lineTo(c + 18, c + 52);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCricketScoreTexture(venue: VenueRecord): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const st = venue.cricketStats;

  const grad = ctx.createLinearGradient(0, 0, 1024, 384);
  grad.addColorStop(0, '#07060D');
  grad.addColorStop(0.5, '#130D2E');
  grad.addColorStop(1, '#07060D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 384);

  ctx.strokeStyle = venue.accentPrimary;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 360);

  ctx.fillStyle = venue.accentPrimary;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(`${venue.name}  •  DEMO SCOREBOARD`, 42, 62);

  ctx.fillStyle = '#F6F4FF';
  ctx.font = '900 106px "Anton", Impact, sans-serif';
  ctx.fillText(`${st?.battingTeam ?? 'IND'}  ${st?.score ?? '186/4'}`, 42, 198);

  ctx.fillStyle = venue.accentSecondary;
  ctx.font = '700 42px "JetBrains Mono", monospace';
  ctx.fillText(`(${st?.overs ?? '18.2'} ov)   CRR ${st?.runRate ?? '10.15'}`, 42, 266);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText(st?.target ?? 'Target 204', 42, 330);

  // Recent balls strip on right
  const balls = st?.lastSixBalls ?? ['6', '4', '1', '0', '6', '2'];
  balls.forEach((b, i) => {
    const bx = 610 + i * 62;
    ctx.fillStyle = b === '6' ? '#FF2E93' : b === '4' ? '#22D3EE' : b === 'W' ? '#EF4444' : '#334155';
    ctx.beginPath();
    ctx.arc(bx, 180, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b, bx, 182);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9E97B8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('LAST 6 BALLS', 592, 134);
  ctx.fillStyle = '#C6FF00';
  ctx.fillText(st?.striker ?? 'A. Patel 68*', 592, 250);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(st?.bowler ?? 'R. Verma 2/34', 592, 290);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function WicketSet({ z }: { z: number }) {
  return (
    <group position={[0, 0, z]}>
      {[-0.12, 0, 0.12].map((sx, i) => (
        <mesh key={i} position={[sx, 0.36, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.72, 5]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.74, 0]}>
        <boxGeometry args={[0.28, 0.03, 0.03]} />
        <meshStandardMaterial color="#FEF08A" />
      </mesh>
    </group>
  );
}

/**
 * Huge circular/oval Cricket Bowl (inspired by Narendra Modi Stadium / oversized Indian domes).
 * Rendered inside the shared R3F Canvas via React.lazy for zero impact on Football mode FPS.
 */
export function CricketVenueScene() {
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const cricketOverlay = useSeatDropStore((s) => s.cricketOverlay);
  const cricketCamPreset = useSeatDropStore((s) => s.cricketCamPreset);
  const cricketCamSeq = useSeatDropStore((s) => s.cricketCamSeq);
  const sixHitActive = useSeatDropStore((s) => s.sixHitActive);
  const sixHitSeq = useSeatDropStore((s) => s.sixHitSeq);
  const chantWaveActive = useSeatDropStore((s) => s.chantWaveActive);
  const chantWaveSeq = useSeatDropStore((s) => s.chantWaveSeq);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const setPerfStats = useSeatDropStore((s) => s.setPerfStats);
  const droneMode = useSeatDropStore((s) => s.droneMode);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const selectSeatView = useSeatDropStore((s) => s.selectSeatView);
  const pointerDownRef = useRef({ x: 0, y: 0 });

  const venue = getVenueById(activeVenueId);
  const preset = LIGHTING_PRESETS[timeOfDay];
  const reducedMotion = useReducedMotion();

  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const seatMeshRef = useRef<THREE.InstancedMesh>(null);
  const confettiRef = useRef<THREE.InstancedMesh>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const waveRingRef = useRef<THREE.Mesh>(null);
  const sixBurstRef = useRef<THREE.Mesh>(null);
  const sixBurstMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const haloMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const sixProgressRef = useRef(0);

  const fieldTex = useMemo(() => createCricketFieldTexture(), []);
  const scoreTex = useMemo(() => createCricketScoreTexture(venue), [venue]);

  // Low-poly seat geometry (single InstancedMesh => 1 draw call for entire mega-bowl!)
  const seatGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.95, 0.56, 0.7);
    return g;
  }, []);

  useSafeGpuDispose([fieldTex, scoreTex, seatGeo]);

  // Shared deterministic 3-tier circular/oval bowl (~12,632 low-poly seat markers)
  const seatData = useMemo(() => buildCricketSeatLayout(qualityMode), [qualityMode]);

  // Populate seat matrices + venue accent / overlay colors
  useEffect(() => {
    const mesh = seatMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const c1 = new THREE.Color(venue.accentPrimary);
    const c2 = new THREE.Color(venue.accentSecondary);
    const cBase = new THREE.Color('#2E2656');
    const cAlt = new THREE.Color('#433580');
    const cSold = new THREE.Color('#30323F');
    const cLime = new THREE.Color('#C6FF00');
    const cPink = new THREE.Color('#FF2E93');
    const cCyan = new THREE.Color('#22D3EE');
    const tmp = new THREE.Color();

    for (let i = 0; i < seatData.length; i++) {
      const s = seatData[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Deterministic fixed availability look (~28% grey sold)
      if (s.sold) {
        tmp.copy(cSold);
      } else if (cricketOverlay === 'boundary' && s.tier === 1) {
        tmp.copy(cLime);
      } else if (
        cricketOverlay === 'sixzone' &&
        s.tier >= 2 &&
        Math.sin(s.ang * 2) > -0.2
      ) {
        tmp.copy(cPink);
      } else if (
        cricketOverlay === 'fanzones' &&
        Math.abs(Math.sin(s.ang * 2)) > 0.88
      ) {
        tmp.copy(cCyan);
      } else {
        const stripe = Math.floor((s.ang / (Math.PI * 2)) * 16) % 2 === 0;
        tmp.copy(s.tier === 2 ? (stripe ? c1 : c2) : stripe ? cBase : cAlt).multiplyScalar(
          s.tier === 2 ? 0.72 : 1.0,
        );
      }
      mesh.setColorAt(i, tmp);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    setPerfStats({
      ...useSeatDropStore.getState().perfStats,
      totalSeats: seatData.length,
      availableSeats: Math.round(seatData.length * 0.72),
      soldSeats: Math.round(seatData.length * 0.28),
    });
  }, [seatData, venue, cricketOverlay, setPerfStats]);

  // Six Ball Trajectory curve (pitch crease -> deep mid-wicket upper tier ~98m est.)
  const sixCurve = useMemo(
    () =>
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 1.2, 10),
        new THREE.Vector3(44, 48, 36),
        new THREE.Vector3(96, 22, 68),
      ),
    [],
  );
  const sixApexPos = useMemo(() => sixCurve.getPointAt(0.5), [sixCurve]);
  const sixImpactPos = useMemo(() => sixCurve.getPointAt(1), [sixCurve]);
  const sixTubeGeo = useMemo(
    () => new THREE.TubeGeometry(sixCurve, 44, 0.42, 6, false),
    [sixCurve],
  );

  // Confetti pool for Six Celebration
  const confettiSeeds = useMemo(
    () =>
      Array.from({ length: 180 }, (_, i) => ({
        x: ((i * 37) % 160) - 80,
        y: 26 + (i % 40),
        z: ((i * 53) % 150) - 75,
        speed: 4 + (i % 7),
        phase: i * 0.7,
      })),
    [],
  );

  // Register screenshot capturer for Cricket DEMO ticket & story cards
  useEffect(() => {
    registerViewCapturer((spec) => {
      const prevPos = camera.position.clone();
      const prevQuat = camera.quaternion.clone();
      const prevFov = 'fov' in camera ? camera.fov : 50;
      camera.position.set(...spec.position);
      camera.lookAt(...spec.lookAt);
      if ('fov' in camera && spec.fov) {
        camera.fov = spec.fov;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();
      gl.render(scene, camera);
      const src = gl.domElement;
      if (src.width === 0 || src.height === 0) return null;
      const off = document.createElement('canvas');
      off.width = spec.width ?? 640;
      off.height = spec.height ?? 360;
      const ctx = off.getContext('2d')!;
      const scale = Math.max(off.width / src.width, off.height / src.height);
      ctx.drawImage(
        src,
        (off.width - src.width * scale) * 0.5,
        (off.height - src.height * scale) * 0.5,
        src.width * scale,
        src.height * scale,
      );
      camera.position.copy(prevPos);
      camera.quaternion.copy(prevQuat);
      if ('fov' in camera) {
        camera.fov = prevFov;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();
      const url = off.toDataURL('image/jpeg', 0.86);
      off.width = 0;
      off.height = 0;
      return url;
    });
    return () => registerViewCapturer(null);
  }, [camera, gl, scene]);

  // Immediately cancel any camera-preset tween the moment the user enters 360° Seat POV
  useEffect(() => {
    if (drillLevel === 'pov' || activeIntro !== 'none') {
      tweenRef.current?.kill();
      tweenRef.current = null;
    }
  }, [drillLevel, activeIntro]);

  // Camera presets (skip while inside 360° Seat POV or 3D intro so presets never override)
  useEffect(() => {
    const st = useSeatDropStore.getState();
    if (st.drillLevel === 'pov' || st.activeIntro !== 'none') return;
    const pose = CRICKET_CAM_POSES[cricketCamPreset];
    const controls = controlsRef.current;
    if (!controls) return;
    tweenRef.current?.kill();
    if (reducedMotion) {
      camera.position.set(...pose.position);
      controls.target.set(...pose.target);
      if ('fov' in camera) {
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
      }
      controls.update();
      return;
    }
    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
      fov: 'fov' in camera ? camera.fov : 46,
    };
    tweenRef.current = gsap.to(state, {
      px: pose.position[0],
      py: pose.position[1],
      pz: pose.position[2],
      tx: pose.target[0],
      ty: pose.target[1],
      tz: pose.target[2],
      fov: pose.fov,
      duration: 0.95,
      ease: 'power3.inOut',
      onUpdate: () => {
        if (useSeatDropStore.getState().drillLevel === 'pov') {
          tweenRef.current?.kill();
          tweenRef.current = null;
          return;
        }
        camera.position.set(state.px, state.py, state.pz);
        controls.target.set(state.tx, state.ty, state.tz);
        if ('fov' in camera) {
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
        controls.update();
      },
    });
  }, [cricketCamPreset, cricketCamSeq, camera, reducedMotion]);

  // Trigger optional audio on Six Hit / Chant (ONLY if user enabled sound!)
  useEffect(() => {
    if (sixHitSeq > 0) {
      sixProgressRef.current = 0;
      if (goalSoundEnabled) stadiumAudio.triggerGoalRoar(3.2);
    }
  }, [sixHitSeq, goalSoundEnabled]);

  useEffect(() => {
    if (chantWaveSeq > 0 && goalSoundEnabled) {
      stadiumAudio.triggerCricketChant(3.6);
    }
  }, [chantWaveSeq, goalSoundEnabled]);

  const confettiDummy = useMemo(() => new THREE.Object3D(), []);
  const confettiCol = useMemo(() => new THREE.Color(), []);
  const confettiPalette = useMemo(() => ['#C6FF00', '#FF2E93', '#22D3EE', '#FDE047'], []);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    if (sixHitActive && ballRef.current) {
      sixProgressRef.current = (sixProgressRef.current + dt * 0.48) % 1;
      const p = sixCurve.getPointAt(sixProgressRef.current);
      ballRef.current.position.copy(p);
    }
    if (sixHitActive && sixBurstRef.current && sixBurstMatRef.current) {
      if (reducedMotion) {
        sixBurstRef.current.visible = false;
      } else {
        const bp = (t * 0.72) % 1;
        sixBurstRef.current.visible = true;
        const bs = 0.6 + bp * 3.8;
        sixBurstRef.current.scale.set(bs, bs, 1);
        sixBurstMatRef.current.opacity = (1 - bp) * (qualityMode === 'low' ? 0.5 : 0.78);
      }
    }
    if (haloMatRef.current && !reducedMotion) {
      // Gentle stadium breathing light (~5.5s cycle)
      haloMatRef.current.emissiveIntensity = ledBoost * (1.35 + 0.2 * Math.sin(t * 1.15));
    }
    if (sixHitActive && confettiRef.current) {
      for (let i = 0; i < confettiSeeds.length; i++) {
        const s = confettiSeeds[i];
        const yy = ((s.y - t * s.speed * 1.8) % 44 + 44) % 44 + 3;
        confettiDummy.position.set(
          s.x + Math.sin(t * 2 + s.phase) * 2.5,
          yy,
          s.z + Math.cos(t * 1.8 + s.phase) * 2.5,
        );
        confettiDummy.rotation.set(t * 3 + s.phase, t * 2, s.phase);
        confettiDummy.scale.set(0.85, 0.85, 0.85);
        confettiDummy.updateMatrix();
        confettiRef.current.setMatrixAt(i, confettiDummy.matrix);
        confettiRef.current.setColorAt(i, confettiCol.set(confettiPalette[i % confettiPalette.length]));
      }
      confettiRef.current.instanceMatrix.needsUpdate = true;
      if (confettiRef.current.instanceColor) confettiRef.current.instanceColor.needsUpdate = true;
    }
    if (waveRingRef.current && chantWaveActive) {
      const s = 1 + ((t * 0.55) % 0.65);
      waveRingRef.current.scale.set(s, s, 1);
    }
  });

  const ledBoost = timeOfDay === 'day' ? 0.6 : timeOfDay === 'golden' ? 1.0 : 1.5;

  return (
    <group name="cricket-venue-scene">
      {/* Ground park apron */}
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, -0.18, 0]}>
        <circleGeometry args={[360, 48]} />
        <meshStandardMaterial color={preset.bg === '#07060D' ? '#0D1318' : '#1E3125'} roughness={0.95} />
      </mesh>

      {/* Huge Circular/Oval Outfield + Pitch + 30-yard Circle + Boundary Rope */}
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[84, 64]} />
        <meshStandardMaterial
          map={fieldTex}
          roughness={0.85}
          metalness={0.04}
          emissive="#10361E"
          emissiveMap={fieldTex}
          emissiveIntensity={timeOfDay === 'day' ? 0.08 : 0.24}
        />
      </mesh>

      {/* Wickets at both ends of 22-yard strip */}
      <WicketSet z={-10.06} />
      <WicketSet z={10.06} />

      {/* Outer Bowl Structural Shell & Tier Steps (non-blocking for seat raycasts) */}
      {[
        { rx: 81, rz: 75, h: 1.4, y: 0.7 },
        { rx: 102, rz: 95, h: 12.2, y: 7.4 },
        { rx: 122, rz: 114, h: 13.0, y: 20.5 },
        { rx: 141, rz: 132, h: 42.0, y: 21.0 },
      ].map((ring, idx) => (
        <mesh
          key={`shell-${idx}`}
          position={[0, ring.y, 0]}
          scale={[ring.rx / ring.rz, 1, 1]}
          raycast={() => null}
        >
          <cylinderGeometry args={[ring.rz, ring.rz, ring.h, 48, 1, true]} />
          <meshStandardMaterial
            color={idx === 3 ? '#151226' : '#1A162C'}
            roughness={0.78}
            metalness={0.22}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Massive Instanced Seat Bowl (single draw call) */}
      <instancedMesh
        ref={seatMeshRef}
        key={`cricket-seats-${seatData.length}`}
        args={[seatGeo, undefined, seatData.length]}
        frustumCulled={false}
        raycast={() => null}
      >
        <meshStandardMaterial roughness={0.62} metalness={0.08} />
      </instancedMesh>

      {/* Seamless invisible hit-surfaces covering all 3 tiers (zero gaps between seats!) */}
      {[
        { rTop: 93, rBot: 76, h: 9.2, y: 5.9, sx: 1.07 },
        { rTop: 112, rBot: 96, h: 10.6, y: 18.8, sx: 1.07 },
        { rTop: 130, rBot: 115, h: 11.2, y: 32.3, sx: 1.07 },
      ].map((hit, idx) => (
        <mesh
          key={`hit-tier-${idx}`}
          position={[0, hit.y, 0]}
          scale={[hit.sx, 1, 1]}
          onPointerDown={(e) => {
            pointerDownRef.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={(e) => {
            if (useSeatDropStore.getState().drillLevel === 'pov') return;
            if (Math.hypot(e.clientX - pointerDownRef.current.x, e.clientY - pointerDownRef.current.y) > 7) return;
            const seat = findNearestSeatByPoint(seatData, e.point.x, e.point.y, e.point.z);
            if (!seat) return;
            e.stopPropagation();
            selectSeatView(cricketSeatToViewTarget(seat, activeVenueId));
          }}
        >
          <cylinderGeometry args={[hit.rTop, hit.rBot, hit.h, 36, 1, true]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Glowing Roof Halo Ring (LED Ring around mega-dome) */}
      <mesh
        position={[0, 41.8, 0]}
        rotation={[Math.PI * 0.5, 0, 0]}
        scale={[1.07, 1, 1]}
      >
        <torusGeometry args={[124, 1.35, 8, 64]} />
        <meshStandardMaterial
          ref={haloMatRef}
          color={venue.accentPrimary}
          emissive={venue.accentPrimary}
          emissiveIntensity={ledBoost * 1.5}
          toneMapped={false}
        />
      </mesh>
      <mesh
        position={[0, 41.5, 0]}
        rotation={[Math.PI * 0.5, 0, 0]}
        scale={[1.07, 1, 1]}
      >
        <torusGeometry args={[136, 0.85, 8, 64]} />
        <meshStandardMaterial
          color={venue.accentSecondary}
          emissive={venue.accentSecondary}
          emissiveIntensity={ledBoost * 1.35}
          toneMapped={false}
        />
      </mesh>

      {/* North & South White Sight Screens */}
      {[-75.5, 75.5].map((sz, i) => (
        <mesh key={`sight-${i}`} position={[0, 5.2, sz]}>
          <boxGeometry args={[20, 9.2, 0.65]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.4} emissive="#E2E8F0" emissiveIntensity={0.22} />
        </mesh>
      ))}

      {/* Architectural Pavilion (North) */}
      <group position={[0, 14, -108]}>
        <mesh>
          <boxGeometry args={[48, 22, 16]} />
          <meshStandardMaterial color="#18152E" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 4, 8.2]}>
          <boxGeometry args={[42, 8.5, 0.4]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#38BDF8"
            emissiveIntensity={0.45}
            transparent
            opacity={0.55}
            roughness={0.12}
            metalness={0.85}
          />
        </mesh>
        <mesh position={[0, 11.4, 2]}>
          <boxGeometry args={[52, 0.8, 22]} />
          <meshStandardMaterial
            color={venue.accentPrimary}
            emissive={venue.accentPrimary}
            emissiveIntensity={ledBoost}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Team Dugouts on East & West inner boundary */}
      {[-76, 76].map((dx, i) => (
        <mesh key={`c-dug-${i}`} position={[dx, 1.5, 0]}>
          <boxGeometry args={[3.4, 3, 14]} />
          <meshStandardMaterial
            color={i === 0 ? venue.accentPrimary : venue.accentSecondary}
            transparent
            opacity={0.62}
          />
        </mesh>
      ))}

      {/* 4 Corner Fan Zone Neon Pavilions */}
      {[
        [-84, 78],
        [84, 78],
        [-84, -78],
        [84, -78],
      ].map(([fx, fz], i) => (
        <group key={`fz-${i}`} position={[fx, 2.6, fz]}>
          <mesh>
            <cylinderGeometry args={[6.5, 7.2, 5.2, 8]} />
            <meshStandardMaterial
              color={cricketOverlay === 'fanzones' ? '#22D3EE' : '#1E1B36'}
              emissive={cricketOverlay === 'fanzones' ? '#22D3EE' : venue.accentSecondary}
              emissiveIntensity={cricketOverlay === 'fanzones' ? 1.5 : 0.35}
            />
          </mesh>
        </group>
      ))}

      {/* Giant Cricket LED Scoreboard (South Deck) */}
      <group position={[0, 38, 108]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0, -0.8]}>
          <boxGeometry args={[46, 17.5, 1.6]} />
          <meshStandardMaterial color="#0D0A18" metalness={0.75} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[44, 16.5]} />
          <meshStandardMaterial
            map={scoreTex}
            emissiveMap={scoreTex}
            emissive="#FFFFFF"
            emissiveIntensity={timeOfDay === 'day' ? 0.65 : 1.1}
          />
        </mesh>
      </group>

      {/* 4 Towering Floodlight Masts */}
      {[
        [118, 110],
        [-118, 110],
        [118, -110],
        [-118, -110],
      ].map(([mx, mz], i) => (
        <group key={`c-mast-${i}`} position={[mx, 0, mz]}>
          <mesh position={[0, 36, 0]}>
            <cylinderGeometry args={[1.2, 2.3, 72, 6]} />
            <meshStandardMaterial color="#27223B" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 72, 0]} rotation={[0.25, Math.atan2(-mx, -mz), 0]}>
            <boxGeometry args={[18, 7.5, 2]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Boundary Finder & Six-Hit Zone Floor Rings */}
      {cricketOverlay === 'boundary' && (
        <mesh position={[0, 0.25, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <ringGeometry args={[68, 75.5, 64]} />
          <meshBasicMaterial color="#C6FF00" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}
      {cricketOverlay === 'sixzone' && (
        <mesh position={[0, 0.28, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <ringGeometry args={[75.5, 83, 64, 1, 0, Math.PI * 1.15]} />
          <meshBasicMaterial color="#FF2E93" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Crowd Chant Pulse Wave */}
      {chantWaveActive && (
        <mesh
          ref={waveRingRef}
          position={[0, 14, 0]}
          rotation={[Math.PI * 0.5, 0, 0]}
        >
          <torusGeometry args={[86, 1.5, 6, 64]} />
          <meshBasicMaterial color={venue.accentPrimary} transparent opacity={0.72} />
        </mesh>
      )}

      {/* Six Ball Trajectory Arc + Glowing Ball + Confetti */}
      {sixHitActive && (
        <group>
          <mesh geometry={sixTubeGeo}>
            <meshBasicMaterial color="#FF2E93" transparent opacity={0.88} />
          </mesh>
          {/* Apex height marker ring (~48m est.) */}
          <mesh position={[sixApexPos.x, sixApexPos.y, sixApexPos.z]} rotation={[Math.PI * 0.5, 0, 0]}>
            <torusGeometry args={[2.6, 0.25, 6, 20]} />
            <meshBasicMaterial color="#C6FF00" transparent opacity={0.85} />
          </mesh>
          {/* SIX burst impact shockwave ring */}
          <mesh
            ref={sixBurstRef}
            position={[sixImpactPos.x, sixImpactPos.y + 0.4, sixImpactPos.z]}
            rotation={[-Math.PI * 0.5, 0, 0]}
          >
            <ringGeometry args={[3.5, 5.2, 24]} />
            <meshBasicMaterial
              ref={sixBurstMatRef}
              color="#C6FF00"
              side={THREE.DoubleSide}
              transparent
              opacity={0.7}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={ballRef}>
            <sphereGeometry args={[1.6, 12, 12]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive="#C6FF00"
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
          <instancedMesh ref={confettiRef} args={[undefined, undefined, confettiSeeds.length]}>
            <planeGeometry args={[1.4, 0.7]} />
            <meshBasicMaterial side={THREE.DoubleSide} />
          </instancedMesh>
        </group>
      )}

      <SharedPovController target={activeSeatView} controlsRef={controlsRef} />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={droneMode === 'off' && drillLevel !== 'pov' && activeIntro === 'none'}
        enableDamping
        dampingFactor={0.075}
        minDistance={6}
        maxDistance={520}
        maxPolarAngle={Math.PI * 0.495}
      />
    </group>
  );
}
