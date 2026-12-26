import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PITCH } from '../config/stadiumConfig';
import { LIGHTING_PRESETS, type TimeOfDay } from '../config/theme';
import type { SeatRecord } from '../data/seats';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore, type GoalTargetSide } from '../store/useSeatDropStore';

export interface SightlineEstimates {
  distanceMetersEst: number;
  elevationDegEst: number;
  offCenterDegEst: number;
  sunGlareLabel: string;
  sunGlareLevel: 'none' | 'low' | 'mid' | 'high';
}

export function computeSightlineEstimates(
  seat: SeatRecord,
  goalSide: GoalTargetSide,
  timeOfDay: TimeOfDay,
): SightlineEstimates {
  const gx = goalSide === 'right' ? PITCH.length * 0.5 : -PITCH.length * 0.5;
  const eyeY = seat.y + 1.18;
  const dx = gx - seat.x;
  const dy = 1.2 - eyeY;
  const dz = -seat.z;

  const horiz = Math.hypot(dx, dz);
  const dist3d = Math.hypot(dx, dy, dz);
  const elev = Math.abs((Math.atan2(dy, horiz) * 180) / Math.PI);

  // Angle between pitch centerline (to 0,0) and target goal direction
  const toCenterLen = Math.hypot(-seat.x, -seat.z) || 1;
  const dotGoal = (dx * -seat.x + dz * -seat.z) / ((horiz || 1) * toCenterLen);
  const offCenter = Math.round((Math.acos(THREE.MathUtils.clamp(dotGoal, -1, 1)) * 180) / Math.PI);

  // Estimated sun glare from LIGHTING_PRESETS directional sun position
  if (timeOfDay === 'night') {
    return {
      distanceMetersEst: Math.round(dist3d),
      elevationDegEst: Math.round(elev),
      offCenterDegEst: offCenter,
      sunGlareLabel: 'None (Night, est.)',
      sunGlareLevel: 'none',
    };
  }

  const sunPos = LIGHTING_PRESETS[timeOfDay].keyPos;
  const sunVec = new THREE.Vector3(...sunPos).normalize();
  const viewVec = new THREE.Vector3(dx, 0, dz).normalize();
  const align = viewVec.dot(new THREE.Vector3(sunVec.x, 0, sunVec.z).normalize());
  const lowSunFactor = 1 - Math.min(1, sunVec.y / 0.85);
  const glareScore = Math.max(0, align) * (0.45 + 0.55 * lowSunFactor);

  if (glareScore > 0.62) {
    return {
      distanceMetersEst: Math.round(dist3d),
      elevationDegEst: Math.round(elev),
      offCenterDegEst: offCenter,
      sunGlareLabel: 'High — sun ahead (est.)',
      sunGlareLevel: 'high',
    };
  }
  if (glareScore > 0.32) {
    return {
      distanceMetersEst: Math.round(dist3d),
      elevationDegEst: Math.round(elev),
      offCenterDegEst: offCenter,
      sunGlareLabel: 'Moderate side glare (est.)',
      sunGlareLevel: 'mid',
    };
  }
  return {
    distanceMetersEst: Math.round(dist3d),
    elevationDegEst: Math.round(elev),
    offCenterDegEst: offCenter,
    sunGlareLabel: 'Low (est.)',
    sunGlareLevel: 'low',
  };
}

export function TestShotFX() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const testShotActive = useSeatDropStore((s) => s.testShotActive);
  const testShotGoal = useSeatDropStore((s) => s.testShotGoal);
  const testShotSeq = useSeatDropStore((s) => s.testShotSeq);
  const reducedMotion = useReducedMotion();

  const ballRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const startMsRef = useRef(0);

  const { curve, tubeGeo, targetPos } = useMemo(() => {
    const dir = testShotGoal === 'right' ? 1 : -1;
    const start = new THREE.Vector3(dir * 26, 0.32, dir === 1 ? -7.5 : 7.5);
    const control = new THREE.Vector3(dir * 40, 6.2, dir === 1 ? 5.2 : -5.2);
    const end = new THREE.Vector3(dir * (PITCH.length * 0.5 + 0.1), 2.15, dir === 1 ? 3.1 : -3.1);
    const c = new THREE.QuadraticBezierCurve3(start, control, end);
    const geo = new THREE.TubeGeometry(c, 36, 0.16, 6, false);
    return { curve: c, tubeGeo: geo, targetPos: end };
  }, [testShotGoal]);

  useEffect(() => {
    startMsRef.current = performance.now();
  }, [testShotSeq, testShotActive, testShotGoal]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  useFrame(() => {
    if (!testShotActive || drillLevel !== 'pov') return;
    const cycle = 2.6;
    const elapsed = ((performance.now() - startMsRef.current) / 1000) % cycle;
    const t = reducedMotion ? 0.65 : Math.min(1, elapsed / 1.45);
    // Slight ease-out rocket speed
    const eased = 1 - Math.pow(1 - t, 1.8);

    if (ballRef.current) {
      const p = curve.getPointAt(eased);
      ballRef.current.position.copy(p);
    }

    if (ringRef.current) {
      if (elapsed >= 1.3 && !reducedMotion) {
        const k = Math.min(1, (elapsed - 1.3) / 1.0);
        ringRef.current.visible = true;
        const s = 0.6 + k * 4.5;
        ringRef.current.scale.set(s, s, s);
        const mat = ringRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 1 - k);
      } else {
        ringRef.current.visible = false;
      }
    }
  });

  if (!testShotActive || drillLevel !== 'pov') return null;

  return (
    <group name="test-shot-fx">
      {/* Glowing free-kick arc trail */}
      <mesh geometry={tubeGeo}>
        <meshBasicMaterial
          color="#C6FF00"
          transparent
          opacity={0.78}
          toneMapped={false}
        />
      </mesh>

      {/* Racing neon football */}
      <mesh ref={ballRef}>
        <sphereGeometry args={[0.52, 10, 10]} />
        <meshBasicMaterial color="#FF2E93" toneMapped={false} />
      </mesh>

      {/* Top-corner impact ripple */}
      <mesh
        ref={ringRef}
        position={targetPos}
        rotation={[0, Math.PI * 0.5, 0]}
        visible={false}
      >
        <ringGeometry args={[0.55, 0.85, 24]} />
        <meshBasicMaterial
          color="#C6FF00"
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
