import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { DIRECTOR_SHOTS } from '../data/atmosphere';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';

const FORMATION_HOME: Array<[number, number]> = [
  [-45, 0],
  [-32, -20], [-32, -7], [-32, 7], [-32, 20],
  [-16, -15], [-18, 0], [-16, 15],
  [-4, -21], [-2, 0], [-4, 21],
];
const FORMATION_AWAY: Array<[number, number]> = [
  [45, 0],
  [32, -20], [32, -7], [32, 7], [32, 20],
  [18, -10], [18, 10],
  [8, -19], [10, 0], [8, 19], [2, 0],
];

/**
 * Batch 5 Atmosphere & Fun 3D FX layer (lazy-loaded inside shared Canvas).
 * Adds 0 draw calls when all FX toggles are off.
 */
export function AtmosphereFX() {
  const weatherPreset = useSeatDropStore((s) => s.weatherPreset);
  const fireworksActive = useSeatDropStore((s) => s.fireworksActive);
  const playerHologramsActive = useSeatDropStore((s) => s.playerHologramsActive);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const spaceDiveActive = useSeatDropStore((s) => s.spaceDiveActive);
  const spaceDiveSeq = useSeatDropStore((s) => s.spaceDiveSeq);
  const stopSpaceDive = useSeatDropStore((s) => s.stopSpaceDive);
  const directorActive = useSeatDropStore((s) => s.directorActive);
  const setDirectorShotLabel = useSeatDropStore((s) => s.setDirectorShotLabel);
  const reducedMotion = useReducedMotion();

  const { camera } = useThree();
  const rainRef = useRef<THREE.Points>(null);
  const fwRef = useRef<THREE.InstancedMesh>(null);
  const laserGroupRef = useRef<THREE.Group>(null);
  const holoRef = useRef<THREE.InstancedMesh>(null);
  const tweenRef = useRef<gsap.core.Timeline | gsap.core.Tween | null>(null);

  // Rain streaks positions
  const rainPositions = useMemo(() => {
    const n = 520;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = (((i * 73) % 260) - 130);
      arr[i * 3 + 1] = ((i * 29) % 95) + 2;
      arr[i * 3 + 2] = (((i * 97) % 220) - 110);
    }
    return arr;
  }, []);

  // Starfield for Space-to-Stadium dive
  const starPositions = useMemo(() => {
    const n = 420;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = ((i * 193) % 900) - 450;
      arr[i * 3 + 1] = 280 + ((i * 61) % 520);
      arr[i * 3 + 2] = ((i * 137) % 900) - 450;
    }
    return arr;
  }, []);

  // Firework burst seeds
  const fwSeeds = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => {
        const cluster = i % 3;
        const idx = Math.floor(i / 3);
        const theta = (idx / 24) * Math.PI * 2;
        const phi = ((idx * 37) % 100) / 100 * Math.PI;
        return {
          cluster,
          ox: cluster === 0 ? -58 : cluster === 1 ? 0 : 58,
          oy: cluster === 1 ? 94 : 84,
          oz: cluster === 2 ? -24 : 18,
          dx: Math.sin(phi) * Math.cos(theta),
          dy: Math.cos(phi),
          dz: Math.sin(phi) * Math.sin(theta),
          col: cluster === 0 ? '#C6FF00' : cluster === 1 ? '#FF2E93' : '#22D3EE',
        };
      }),
    [],
  );

  // Reusable animation temps (zero GC in useFrame)
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  // Populate 22 translucent Player Holograms (single InstancedMesh draw call)
  useEffect(() => {
    if (!playerHologramsActive || !holoRef.current) return;
    const all = [
      ...FORMATION_HOME.map((p) => ({ p, col: '#8B5CF6' })),
      ...FORMATION_AWAY.map((p) => ({ p, col: '#FF2E93' })),
    ];
    all.forEach((entry, i) => {
      dummy.position.set(entry.p[0], 1.5, entry.p[1]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      holoRef.current!.setMatrixAt(i, dummy.matrix);
      holoRef.current!.setColorAt(i, tmpCol.set(entry.col));
    });
    holoRef.current.instanceMatrix.needsUpdate = true;
    if (holoRef.current.instanceColor) holoRef.current.instanceColor.needsUpdate = true;
  }, [playerHologramsActive, dummy, tmpCol]);

  // Space-to-Stadium Dive camera flight
  useEffect(() => {
    if (!spaceDiveActive || spaceDiveSeq === 0) return;
    tweenRef.current?.kill();
    const state = {
      px: 120,
      py: 590,
      pz: 190,
      tx: 0,
      ty: 260,
      tz: 0,
      fov: 54,
    };
    if (reducedMotion) {
      camera.position.set(200, 168, 212);
      camera.lookAt(0, 6, 0);
      stopSpaceDive();
      return;
    }
    const tl = gsap.timeline({
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        camera.lookAt(state.tx, state.ty, state.tz);
        if ('fov' in camera) {
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
      },
      onComplete: () => stopSpaceDive(),
    });
    tl.to(state, { px: 18, py: 280, pz: 85, tx: 0, ty: 20, tz: 0, fov: 62, duration: 1.5, ease: 'power2.in' })
      .to(state, { px: 200, py: 168, pz: 212, tx: 0, ty: 6, tz: 0, fov: 46, duration: 1.6, ease: 'power3.out' });
    tweenRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [spaceDiveActive, spaceDiveSeq, camera, reducedMotion, stopSpaceDive]);

  // Rule-based AI-style Camera Director sequencer
  useEffect(() => {
    if (!directorActive) return;
    tweenRef.current?.kill();
    let idx = 0;
    let cancelled = false;

    const nextShot = () => {
      if (cancelled || !useSeatDropStore.getState().directorActive) return;
      const shot = DIRECTOR_SHOTS[idx % DIRECTOR_SHOTS.length];
      setDirectorShotLabel(shot.label);
      idx += 1;
      if (reducedMotion) {
        camera.position.set(...shot.position);
        camera.lookAt(...shot.target);
        const t = window.setTimeout(nextShot, 2400);
        tweenRef.current = gsap.delayedCall(999, () => window.clearTimeout(t));
        return;
      }
      const state = {
        px: camera.position.x,
        py: camera.position.y,
        pz: camera.position.z,
        tx: 0,
        ty: 6,
        tz: 0,
      };
      tweenRef.current = gsap.to(state, {
        px: shot.position[0],
        py: shot.position[1],
        pz: shot.position[2],
        tx: shot.target[0],
        ty: shot.target[1],
        tz: shot.target[2],
        duration: 2.6,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.set(state.px, state.py, state.pz);
          camera.lookAt(state.tx, state.ty, state.tz);
        },
        onComplete: () => {
          if (!cancelled) window.setTimeout(nextShot, 900);
        },
      });
    };

    nextShot();
    return () => {
      cancelled = true;
      tweenRef.current?.kill();
    };
  }, [directorActive, camera, reducedMotion, setDirectorShotLabel]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;

    if (weatherPreset === 'rain' && rainRef.current) {
      const pos = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 58;
        if (y < 0) y = 94;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    if (fireworksActive && fwRef.current) {
      for (let i = 0; i < fwSeeds.length; i++) {
        const s = fwSeeds[i];
        const phase = (t * 0.72 + s.cluster * 0.33) % 1;
        const radius = 6 + phase * 34;
        dummy.position.set(
          s.ox + s.dx * radius,
          s.oy + s.dy * radius - phase * phase * 14,
          s.oz + s.dz * radius,
        );
        const sc = (1 - phase) * 1.9 + 0.2;
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        fwRef.current.setMatrixAt(i, dummy.matrix);
        fwRef.current.setColorAt(i, tmpCol.set(s.col));
      }
      fwRef.current.instanceMatrix.needsUpdate = true;
      if (fwRef.current.instanceColor) fwRef.current.instanceColor.needsUpdate = true;
    }

    if (fireworksActive && laserGroupRef.current) {
      laserGroupRef.current.children.forEach((c, idx) => {
        c.rotation.z = Math.sin(t * 1.7 + idx * 1.2) * 0.55;
        c.rotation.x = Math.cos(t * 1.3 + idx * 0.8) * 0.3;
      });
    }

    if (playerHologramsActive && holoRef.current) {
      holoRef.current.position.y = Math.sin(t * 3.2) * 0.35;
    }
  });

  return (
    <group name="batch5-atmosphere-fx">
      {/* Lightweight Rain Streaks */}
      {weatherPreset === 'rain' && (
        <points ref={rainRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[rainPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#93C5FD" size={0.85} transparent opacity={0.68} />
        </points>
      )}

      {/* Fireworks Bursts + Festival Lasers */}
      {fireworksActive && (
        <>
          <instancedMesh ref={fwRef} args={[undefined, undefined, fwSeeds.length]}>
            <octahedronGeometry args={[0.9, 0]} />
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>
          <group ref={laserGroupRef} position={[0, 52, 0]}>
            {[-45, -15, 15, 45].map((lx, i) => (
              <mesh key={`fl-${i}`} position={[lx, 20, 0]}>
                <coneGeometry args={[10, 120, 10, 1, true]} />
                <meshBasicMaterial
                  color={i % 2 === 0 ? '#C6FF00' : '#FF2E93'}
                  transparent
                  opacity={0.12}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        </>
      )}

      {/* Translucent 3D Player Holograms (Football 4-3-3 formations) */}
      {playerHologramsActive && activeMode === 'football' && (
        <instancedMesh ref={holoRef} args={[undefined, undefined, 22]}>
          <cylinderGeometry args={[0.55, 0.72, 2.8, 8]} />
          <meshBasicMaterial transparent opacity={0.78} toneMapped={false} />
        </instancedMesh>
      )}

      {/* Space-to-Stadium Dive Orbital Backdrop */}
      {spaceDiveActive && (
        <group>
          <points>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
            </bufferGeometry>
            <pointsMaterial color="#F8FAFC" size={1.8} />
          </points>
          <mesh position={[0, 420, -140]}>
            <sphereGeometry args={[110, 24, 24]} />
            <meshStandardMaterial color="#1D4ED8" emissive="#0EA5E9" emissiveIntensity={0.45} roughness={0.65} />
          </mesh>
          <mesh position={[0, 420, -140]} rotation={[Math.PI * 0.44, 0.25, 0]}>
            <torusGeometry args={[142, 2.6, 8, 48]} />
            <meshBasicMaterial color="#C6FF00" transparent opacity={0.65} />
          </mesh>
        </group>
      )}
    </group>
  );
}
