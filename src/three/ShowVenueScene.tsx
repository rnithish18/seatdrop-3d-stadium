import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getVenueById, SHOW_THEME_META, type ShowTheme } from '../data/venues';
import {
  buildShowSeatLayout,
  findNearestSeatByPoint,
  getShowZoneSeatTarget,
  showSeatToViewTarget,
} from '../data/seatView';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore, type ShowCamPreset } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';
import { registerViewCapturer } from '../utils/capture';
import { useSafeGpuDispose } from '../utils/dispose';
import { SharedPovController } from './SharedPovController';

const SHOW_CAM_POSES: Record<
  ShowCamPreset,
  { position: [number, number, number]; target: [number, number, number]; fov: number }
> = {
  overview: { position: [145, 96, 140], target: [-12, 10, 0], fov: 46 },
  frontrow: { position: [-18, 2.2, 2], target: [-56, 10, 0], fov: 64 },
  gapit: { position: [4, 2.4, 14], target: [-52, 12, 0], fov: 62 },
  vipdeck: { position: [48, 18, 0], target: [-54, 12, 0], fov: 54 },
  backstage: { position: [-88, 10, 26], target: [-56, 8, 0], fov: 56 },
  soundboard: { position: [30, 5.5, 0], target: [-56, 12, 0], fov: 56 },
  balcony: { position: [62, 34, 58], target: [-46, 10, 0], fov: 56 },
  entrance: { position: [-52, 8.2, 0], target: [8, 3.6, 0], fov: 66 },
};

function createLedWallTexture(artist: string, theme: ShowTheme): THREE.CanvasTexture {
  const meta = SHOW_THEME_META[theme];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 1024, 512);
  g.addColorStop(0, '#07060D');
  g.addColorStop(0.5, meta.secondary);
  g.addColorStop(1, meta.primary);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Equalizer bars motif
  for (let i = 0; i < 32; i++) {
    const h = 80 + Math.abs(Math.sin(i * 0.55)) * 310;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(7,6,13,0.38)';
    ctx.fillRect(i * 32 + 4, 512 - h, 24, h);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = meta.accent;
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(meta.banner, 512, 130);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 120px "Anton", Impact, sans-serif';
  ctx.fillText(artist.split('×')[0].trim(), 512, 275);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(`${meta.label.toUpperCase()} EDITION • LIVE DEMO`, 512, 355);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Live Shows Concert Amphidome (main stage, thrust catwalk, LED walls, sweeping lasers,
 * Front-Row, GA Standing Pit, VIP Elevated Deck, Backstage, wristbands & flashlight wave).
 * Lazy-loaded inside the shared R3F Canvas.
 */
export function ShowVenueScene() {
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const showTheme = useSeatDropStore((s) => s.showTheme);
  const showCamPreset = useSeatDropStore((s) => s.showCamPreset);
  const showCamSeq = useSeatDropStore((s) => s.showCamSeq);
  const wristbandWave = useSeatDropStore((s) => s.wristbandWave);
  const showFlashlights = useSeatDropStore((s) => s.showFlashlights);
  const stageDropActive = useSeatDropStore((s) => s.stageDropActive);
  const lightShowRainbow = useSeatDropStore((s) => s.lightShowRainbow);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const setPerfStats = useSeatDropStore((s) => s.setPerfStats);
  const droneMode = useSeatDropStore((s) => s.droneMode);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const selectSeatView = useSeatDropStore((s) => s.selectSeatView);
  const pointerDownRef = useRef({ x: 0, y: 0 });

  const venue = getVenueById(activeVenueId);
  const themeMeta = SHOW_THEME_META[showTheme];
  const reducedMotion = useReducedMotion();

  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const standsRef = useRef<THREE.InstancedMesh>(null);
  const pitRef = useRef<THREE.InstancedMesh>(null);
  const laserGroupRef = useRef<THREE.Group>(null);
  const haloMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  const wallTex = useMemo(
    () => createLedWallTexture(venue.eventTitle, showTheme),
    [venue.eventTitle, showTheme],
  );
  useSafeGpuDispose([wallTex]);

  // Trigger brief audio synth chord on theme switch if user enabled sound
  const firstThemeRef = useRef(true);
  useEffect(() => {
    if (firstThemeRef.current) {
      firstThemeRef.current = false;
      return;
    }
    if (goalSoundEnabled) stadiumAudio.triggerShowPulse(showTheme);
  }, [showTheme, goalSoundEnabled]);

  // Shared deterministic horseshoe bowl seats (240° wrapping around stage at -X)
  const bowlSeats = useMemo(() => buildShowSeatLayout(qualityMode), [qualityMode]);

  // GA Standing Pit crowd / wristband dots
  const pitDots = useMemo(() => {
    const out: Array<{ x: number; z: number; phase: number }> = [];
    const n = qualityMode === 'low' ? 680 : 1200;
    for (let i = 0; i < n; i++) {
      const rx = ((i * 73) % 100) / 100;
      const rz = ((i * 151) % 100) / 100;
      const x = -22 + rx * 58; // Between thrust stage edge & VIP deck
      const z = -29 + rz * 58;
      // Leave clean aisle around catwalk thrust
      if (x < -2 && Math.abs(z) < 4.5) continue;
      out.push({ x, z, phase: i * 0.37 });
    }
    return out;
  }, [qualityMode]);

  // Populate static matrices + report seat/pit count
  useEffect(() => {
    const mesh = standsRef.current;
    if (mesh) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < bowlSeats.length; i++) {
        const s = bowlSeats[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    setPerfStats({
      ...useSeatDropStore.getState().perfStats,
      totalSeats: bowlSeats.length + pitDots.length,
      availableSeats: Math.round((bowlSeats.length + pitDots.length) * 0.78),
      soldSeats: Math.round((bowlSeats.length + pitDots.length) * 0.22),
    });
  }, [bowlSeats, pitDots, setPerfStats]);

  // Animate Wristband LED wave, Flashlights, GA pit bounce, & sweeping Lasers
  const cA = useMemo(() => new THREE.Color(), []);
  const cB = useMemo(() => new THREE.Color(), []);
  const cFlash = useMemo(() => new THREE.Color('#FFFBEB'), []);
  const cTmp = useMemo(() => new THREE.Color(), []);
  const pitDummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    cA.set(themeMeta.primary);
    cB.set(themeMeta.accent);

    if (standsRef.current) {
      for (let i = 0; i < bowlSeats.length; i++) {
        const s = bowlSeats[i];
        if (showFlashlights && (i % 3 === 0)) {
          const twinkle = 0.65 + 0.35 * Math.sin(t * 7 + i * 1.1);
          cTmp.copy(cFlash).multiplyScalar(twinkle * 1.35);
        } else if (lightShowRainbow) {
          cTmp.setHSL((s.ang / (Math.PI * 2) + t * 0.35 + 1) % 1, 0.95, 0.56);
        } else if (stageDropActive) {
          // Smooth <= 1.5 Hz pulse (accessibility safe: strictly under 3 flashes/sec)
          const flash = reducedMotion ? 1.2 : 0.88 + 0.42 * Math.sin(t * Math.PI * 2.8);
          cTmp.copy(cB).multiplyScalar(flash);
        } else if (wristbandWave) {
          const w = 0.5 + 0.5 * Math.sin(s.ang * 3.5 - t * 3.6 + s.tier * 0.8);
          cTmp.copy(cA).lerp(cB, w);
        } else {
          cTmp.set(s.tier === 1 ? '#2A1E4D' : '#1E173B');
        }
        standsRef.current.setColorAt(i, cTmp);
      }
      if (standsRef.current.instanceColor) standsRef.current.instanceColor.needsUpdate = true;
    }

    if (pitRef.current) {
      for (let i = 0; i < pitDots.length; i++) {
        const p = pitDots[i];
        const hop = wristbandWave ? Math.abs(Math.sin(t * 5.2 + p.phase)) * 0.45 : 0;
        pitDummy.position.set(p.x, 1.0 + hop, p.z);
        pitDummy.scale.setScalar(showFlashlights && i % 4 === 0 ? 1.35 : 0.95);
        pitDummy.updateMatrix();
        pitRef.current.setMatrixAt(i, pitDummy.matrix);
        const w = 0.5 + 0.5 * Math.sin(p.x * 0.08 - t * 4.2 + p.z * 0.05);
        cTmp.copy(showFlashlights && i % 4 === 0 ? cFlash : cA).lerp(cB, w * (showFlashlights ? 0.25 : 1));
        pitRef.current.setColorAt(i, cTmp);
      }
      pitRef.current.instanceMatrix.needsUpdate = true;
      if (pitRef.current.instanceColor) pitRef.current.instanceColor.needsUpdate = true;
    }

    if (haloMatRef.current && !reducedMotion) {
      // Gentle stadium breathing light (~5.5s cycle)
      haloMatRef.current.emissiveIntensity = stageDropActive
        ? 1.7 + 0.45 * Math.sin(t * Math.PI * 2.6)
        : 1.45 + 0.22 * Math.sin(t * 1.15);
    }

    if (laserGroupRef.current) {
      laserGroupRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 1.45 + idx * 0.9) * 0.42;
        child.rotation.x = Math.cos(t * 1.1 + idx * 0.7) * 0.25;
      });
    }
  });

  // Register screenshot capturer for Concert Memory Ticket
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
    const pose = SHOW_CAM_POSES[showCamPreset];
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
      duration: 0.9,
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
  }, [showCamPreset, showCamSeq, camera, reducedMotion]);

  return (
    <group name="show-venue-scene">
      {/* Arena floor */}
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, -0.1, 0]}>
        <circleGeometry args={[280, 48]} />
        <meshStandardMaterial color="#090812" roughness={0.9} metalness={0.12} />
      </mesh>

      {/* Main Amphidome Outer Shell Ring (non-blocking for seat raycasts) */}
      <mesh position={[0, 20, 0]} scale={[1.15, 1, 1]} raycast={() => null}>
        <cylinderGeometry args={[92, 92, 40, 48, 1, true]} />
        <meshStandardMaterial color="#120E24" side={THREE.DoubleSide} roughness={0.7} />
      </mesh>

      {/* Glowing Roof Halo */}
      <mesh position={[0, 40, 0]} rotation={[Math.PI * 0.5, 0, 0]} scale={[1.15, 1, 1]}>
        <torusGeometry args={[90, 1.2, 8, 64]} />
        <meshStandardMaterial
          ref={haloMatRef}
          color={themeMeta.primary}
          emissive={themeMeta.primary}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Main Concert Stage (-X side) + Thrust Catwalk */}
      <group position={[-54, 0, 0]}>
        {/* Main stage deck */}
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[22, 2.8, 52]} />
          <meshStandardMaterial color="#120F20" roughness={0.35} metalness={0.6} />
        </mesh>
        {/* Glowing stage apron edge */}
        <mesh position={[11.1, 2.7, 0]}>
          <boxGeometry args={[0.35, 0.35, 52.4]} />
          <meshStandardMaterial color={themeMeta.accent} emissive={themeMeta.accent} emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
        {/* Thrust catwalk into Front-Row & GA Pit */}
        <mesh position={[23, 1.35, 0]}>
          <boxGeometry args={[26, 2.7, 7.6]} />
          <meshStandardMaterial color="#161229" roughness={0.3} metalness={0.5} />
        </mesh>
        <mesh position={[23, 2.75, 0]}>
          <boxGeometry args={[26.2, 0.14, 0.45]} />
          <meshStandardMaterial color={themeMeta.primary} emissive={themeMeta.primary} emissiveIntensity={2.0} toneMapped={false} />
        </mesh>

        {/* Giant Center LED Wall + 2 Flanking Side Wings */}
        <mesh position={[-5.5, 15.5, 0]} rotation={[0, Math.PI * 0.5, 0]}>
          <planeGeometry args={[36, 18]} />
          <meshStandardMaterial map={wallTex} emissiveMap={wallTex} emissive="#FFFFFF" emissiveIntensity={1.25} />
        </mesh>
        {[-25, 25].map((wz, i) => (
          <mesh
            key={`wing-${i}`}
            position={[-2.5, 14.5, wz]}
            rotation={[0, Math.PI * 0.5 + (i === 0 ? 0.32 : -0.32), 0]}
          >
            <planeGeometry args={[14, 15]} />
            <meshStandardMaterial map={wallTex} emissiveMap={wallTex} emissive={themeMeta.primary} emissiveIntensity={0.95} />
          </mesh>
        ))}

        {/* Overhead Truss Gantry & Line Array Speakers */}
        <mesh position={[3, 25.5, 0]}>
          <boxGeometry args={[12, 1.4, 54]} />
          <meshStandardMaterial color="#27223B" metalness={0.85} roughness={0.3} />
        </mesh>
        {[-24, 24].map((sz, i) => (
          <mesh key={`spk-${i}`} position={[7.5, 16, sz]}>
            <boxGeometry args={[3.2, 10, 3.6]} />
            <meshStandardMaterial color="#0F0D18" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}

        {/* Front-Row Barrier Rail around thrust stage */}
        <mesh position={[36.5, 0.55, 0]}>
          <boxGeometry args={[0.35, 1.1, 28]} />
          <meshStandardMaterial color={themeMeta.accent} emissive={themeMeta.accent} emissiveIntensity={1.1} />
        </mesh>

        {/* Backstage Compound behind LED wall */}
        <group position={[-24, 3.2, 0]}>
          <mesh>
            <boxGeometry args={[16, 6.4, 36]} />
            <meshStandardMaterial color="#181228" roughness={0.55} metalness={0.4} />
          </mesh>
          <mesh position={[0, 3.5, 0]}>
            <boxGeometry args={[16.6, 0.35, 36.6]} />
            <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={1.2} />
          </mesh>
        </group>

        {/* Sweeping Laser Beams (HQ only for clean LOW performance) */}
        {qualityMode === 'high' && (
          <group ref={laserGroupRef} position={[4, 24, 0]}>
            {[-20, -10, 0, 10, 20].map((lz, i) => (
              <mesh key={`laser-${i}`} position={[0, -12, lz]} rotation={[0, 0, Math.PI * 0.25]}>
                <coneGeometry args={[6.5, 72, 12, 1, true]} />
                <meshBasicMaterial
                  color={i % 2 === 0 ? themeMeta.laser : themeMeta.accent}
                  transparent
                  opacity={0.11}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* GA Standing Pit Floor Pad (clickable for exact standing-pit eye-level POV!) */}
      <mesh
        rotation={[-Math.PI * 0.5, 0, 0]}
        position={[6, 0.04, 0]}
        onPointerDown={(e) => {
          pointerDownRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          if (useSeatDropStore.getState().drillLevel === 'pov') return;
          if (Math.hypot(e.clientX - pointerDownRef.current.x, e.clientY - pointerDownRef.current.y) > 7) return;
          e.stopPropagation();
          const zoneId = e.point.x < -6 ? 'frontrow' : 'gapit';
          selectSeatView(getShowZoneSeatTarget(zoneId, activeVenueId, [e.point.x, 0.05, e.point.z]));
        }}
      >
        <planeGeometry args={[64, 62]} />
        <meshStandardMaterial color="#151128" roughness={0.8} />
      </mesh>

      {/* Instanced GA Pit Crowd + Glowing Wristbands (non-blocking so clicks reach pit floor!) */}
      <instancedMesh ref={pitRef} args={[undefined, undefined, pitDots.length]} raycast={() => null}>
        <sphereGeometry args={[0.52, 6, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* VIP Elevated Deck facing main stage (clickable for VIP deck POV!) */}
      <group
        position={[48, 0, 0]}
        onPointerDown={(e) => {
          pointerDownRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          if (useSeatDropStore.getState().drillLevel === 'pov') return;
          if (Math.hypot(e.clientX - pointerDownRef.current.x, e.clientY - pointerDownRef.current.y) > 7) return;
          e.stopPropagation();
          selectSeatView(getShowZoneSeatTarget('vipdeck', activeVenueId));
        }}
      >
        <mesh position={[0, 4.2, 0]}>
          <boxGeometry args={[14, 8.4, 34]} />
          <meshStandardMaterial color="#1E1736" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[-7.2, 8.6, 0]}>
          <boxGeometry args={[0.45, 0.45, 34.4]} />
          <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      </group>

      {/* Flanking Horseshoe Seated Bowl (reactive to Wristbands & Flashlights) */}
      <instancedMesh
        ref={standsRef}
        key={`show-seats-${bowlSeats.length}`}
        args={[undefined, undefined, bowlSeats.length]}
        frustumCulled={false}
        raycast={() => null}
      >
        <boxGeometry args={[1.05, 0.65, 0.72]} />
        <meshBasicMaterial />
      </instancedMesh>

      {/* Seamless invisible hit-surfaces covering both seated horseshoe tiers (zero gaps!) */}
      {[
        { rTop: 66, rBot: 54, h: 7.4, y: 5.5, sx: 1.2 },
        { rTop: 79, rBot: 67, h: 8.6, y: 16.5, sx: 1.2 },
      ].map((hit, idx) => (
        <mesh
          key={`show-hit-${idx}`}
          position={[0, hit.y, 0]}
          scale={[hit.sx, 1, 1]}
          onPointerDown={(e) => {
            pointerDownRef.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={(e) => {
            if (useSeatDropStore.getState().drillLevel === 'pov') return;
            if (Math.hypot(e.clientX - pointerDownRef.current.x, e.clientY - pointerDownRef.current.y) > 7) return;
            const seat = findNearestSeatByPoint(bowlSeats, e.point.x, e.point.y, e.point.z);
            if (!seat) return;
            e.stopPropagation();
            selectSeatView(showSeatToViewTarget(seat, activeVenueId));
          }}
        >
          <cylinderGeometry args={[hit.rTop, hit.rBot, hit.h, 32, 1, true, -Math.PI * 0.14, Math.PI * 1.28]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}

      <SharedPovController target={activeSeatView} controlsRef={controlsRef} />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={droneMode === 'off' && drillLevel !== 'pov' && activeIntro === 'none'}
        enableDamping
        dampingFactor={0.075}
        minDistance={5}
        maxDistance={380}
        maxPolarAngle={Math.PI * 0.495}
      />
    </group>
  );
}
