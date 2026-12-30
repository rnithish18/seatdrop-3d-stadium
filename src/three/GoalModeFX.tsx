import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRng, getSeatDataset } from '../data/seats';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';

const FLASH_COLORS = ['#FFFFFF', '#FFF4C8', '#C6FF00', '#22D3EE', '#FF99CC'];
const CONFETTI_COLORS = ['#C6FF00', '#FF2E93', '#8B5CF6', '#22D3EE', '#FFFFFF'];

export function GoalModeFX() {
  const goalMode = useSeatDropStore((s) => s.goalMode);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const goalTriggerSeq = useSeatDropStore((s) => s.goalTriggerSeq);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const reducedMotion = useReducedMotion();

  const flashCount = qualityMode === 'high' ? 2200 : 700;
  const confettiCount = qualityMode === 'high' ? 650 : 200;

  const pointsRef = useRef<THREE.Points>(null);
  const confettiRef = useRef<THREE.InstancedMesh>(null);
  const waveRef = useRef<THREE.Mesh>(null);
  const waveMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const startTimeRef = useRef(0);

  // Trigger optional Web Audio roar (ONLY when user enabled sound)
  useEffect(() => {
    if (goalMode && goalSoundEnabled) {
      stadiumAudio.triggerGoalRoar(4.4);
    }
    if (!goalMode) {
      stadiumAudio.stopAll();
    }
  }, [goalMode, goalSoundEnabled, goalTriggerSeq]);

  // Phone flashlights scattered deterministically across real seats (1 draw call!)
  const flashlightGeo = useMemo(() => {
    const ds = getSeatDataset();
    const rng = createSeededRng(774411);
    const positions = new Float32Array(flashCount * 3);
    const colors = new Float32Array(flashCount * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < flashCount; i++) {
      const idx = Math.floor(rng() * ds.totalSeats);
      positions[i * 3] = ds.posX[idx];
      positions[i * 3 + 1] = ds.posY[idx] + 1.15;
      positions[i * 3 + 2] = ds.posZ[idx];
      tmp.set(FLASH_COLORS[Math.floor(rng() * FLASH_COLORS.length)]);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [flashCount]);

  // Precomputed confetti initial velocities & phases (1 InstancedMesh draw call!)
  const confettiData = useMemo(() => {
    const rng = createSeededRng(552299);
    return Array.from({ length: confettiCount }, () => ({
      x0: (rng() - 0.5) * 92,
      y0: 26 + rng() * 24,
      z0: (rng() - 0.5) * 58,
      vx: (rng() - 0.5) * 6,
      vy: 4 + rng() * 8,
      vz: (rng() - 0.5) * 6,
      fall: 5.5 + rng() * 4.5,
      spinX: (rng() - 0.5) * 6,
      spinY: (rng() - 0.5) * 6,
      phase: rng() * Math.PI * 2,
      color: CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)],
    }));
  }, [confettiCount]);

  useEffect(() => {
    return () => {
      flashlightGeo.dispose();
    };
  }, [flashlightGeo]);

  useEffect(() => {
    const mesh = confettiRef.current;
    if (!mesh || !goalMode) return;
    const tmp = new THREE.Color();
    confettiData.forEach((c, i) => {
      tmp.set(c.color);
      mesh.setColorAt(i, tmp);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    startTimeRef.current = performance.now() / 1000;
  }, [confettiData, goalMode, goalTriggerSeq]);

  useFrame(({ clock }) => {
    if (!goalMode) return;
    const t = clock.elapsedTime;

    // Gentle twinkle on phone flashlight points (< 1 Hz calm pulse)
    if (pointsRef.current) {
      const mat = pointsRef.current.material as THREE.PointsMaterial;
      mat.size = reducedMotion ? 1.8 : 1.7 + Math.sin(t * 3.2) * 0.35;
      mat.opacity = reducedMotion ? 0.9 : 0.8 + Math.sin(t * 3.8) * 0.16;
    }

    // Goal shockwave expanding ring across the pitch (1.1s once per trigger)
    if (waveRef.current && waveMatRef.current) {
      const age = performance.now() / 1000 - startTimeRef.current;
      if (reducedMotion || age > 1.2) {
        waveRef.current.visible = false;
      } else {
        const p = age / 1.2;
        waveRef.current.visible = true;
        const sc = 0.5 + p * 6.8;
        waveRef.current.scale.set(sc, sc, 1);
        waveMatRef.current.opacity = (1 - p) * (qualityMode === 'low' ? 0.5 : 0.78);
      }
    }

    // Confetti burst loop above the pitch
    const mesh = confettiRef.current;
    if (!mesh) return;
    const loopDur = 6.2;
    const elapsed = (performance.now() / 1000 - startTimeRef.current) % loopDur;
    for (let i = 0; i < confettiData.length; i++) {
      const c = confettiData[i];
      if (reducedMotion) {
        dummy.position.set(c.x0, 14 + (i % 20), c.z0);
        dummy.rotation.set(c.phase, c.phase, 0);
      } else {
        const y = c.y0 + c.vy * elapsed - 0.5 * c.fall * elapsed * elapsed * 0.35;
        const wrappedY = ((y % 44) + 44) % 44 + 2;
        dummy.position.set(
          c.x0 + Math.sin(t * 1.4 + c.phase) * 3.5 + c.vx * elapsed * 0.25,
          wrappedY,
          c.z0 + Math.cos(t * 1.2 + c.phase) * 3.2 + c.vz * elapsed * 0.25,
        );
        dummy.rotation.set(t * c.spinX + c.phase, t * c.spinY, c.phase);
      }
      dummy.scale.set(0.85, 0.45, 0.12);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!goalMode) return null;

  return (
    <group name="goal-mode-fx">
      {/* Phone flashlights dotted across 60k-seat bowl (1 draw call) */}
      <points ref={pointsRef} geometry={flashlightGeo}>
        <pointsMaterial
          vertexColors
          size={1.9}
          sizeAttenuation
          transparent
          opacity={0.92}
          depthWrite={false}
          toneMapped={false}
        />
      </points>

      {/* Neon confetti rain (1 draw call) */}
      <instancedMesh ref={confettiRef} args={[undefined, undefined, confettiCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} />
      </instancedMesh>

      {/* Expanding goal shockwave ring across the pitch */}
      <mesh ref={waveRef} visible={false} position={[0, 0.35, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <ringGeometry args={[8, 10.5, 36]} />
        <meshBasicMaterial
          ref={waveMatRef}
          color="#FF2E93"
          side={THREE.DoubleSide}
          transparent
          opacity={0.0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
