import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PITCH } from '../config/stadiumConfig';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
export { computeSightlineEstimates, type SightlineEstimates } from '../utils/sightlines';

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
