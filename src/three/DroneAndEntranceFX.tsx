import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { getSeatDataset } from '../data/seats';
import { getCricketZoneSeatTarget, getShowZoneSeatTarget } from '../data/seatView';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';

/**
 * Lazy-loaded inside <Canvas>.
 * 1. Drone Mode: free flight (WASD/Arrows + Q/E), smooth orbit, or land at selected seat.
 * 2. Team Entrance: league-style LED walkout carpet, flanking pylons & emerging squad lines (0 draw calls when off).
 */
export function DroneAndEntranceFX() {
  const { camera } = useThree();
  const reducedMotion = useReducedMotion();

  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const selectedZoneId = useSeatDropStore((s) => s.selectedZoneId);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const enterSeatViewPov = useSeatDropStore((s) => s.enterSeatViewPov);
  const droneMode = useSeatDropStore((s) => s.droneMode);
  const setDroneMode = useSeatDropStore((s) => s.setDroneMode);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const teleportToSeat = useSeatDropStore((s) => s.teleportToSeat);

  const teamEntranceActive = useSeatDropStore((s) => s.teamEntranceActive);
  const teamEntranceSeq = useSeatDropStore((s) => s.teamEntranceSeq);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);

  const keysRef = useRef(new Set<string>());
  const orbitAngleRef = useRef(0.65);
  const landTweenRef = useRef<gsap.core.Tween | null>(null);
  const walkProgressRef = useRef(0);

  const carpetMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pylonMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const homeLineRef = useRef<THREE.InstancedMesh>(null);
  const awayLineRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const lookVec = useMemo(() => new THREE.Vector3(0, 4, 0), []);

  // Track held keys for Free Fly drone mode
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysRef.current.add(e.key.toLowerCase());
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysRef.current.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Drone Mode: Landing dive onto selected seat (or sample upper seat)
  useEffect(() => {
    landTweenRef.current?.kill();
    if (droneMode !== 'land') return;

    if (activeMode !== 'football') {
      const target =
        activeSeatView ??
        (activeMode === 'cricket'
          ? getCricketZoneSeatTarget(selectedZoneId ?? 'boundary', activeVenueId)
          : getShowZoneSeatTarget(selectedZoneId ?? 'gapit', activeVenueId));
      const endPos: [number, number, number] = [
        target.position[0],
        target.position[1] + target.eyeHeight,
        target.position[2],
      ];
      if (reducedMotion) {
        setDroneMode('off');
        enterSeatViewPov(target, true);
        return;
      }
      const state = { px: camera.position.x, py: camera.position.y, pz: camera.position.z };
      landTweenRef.current = gsap.to(state, {
        px: endPos[0],
        py: endPos[1],
        pz: endPos[2],
        duration: 1.4,
        ease: 'power3.inOut',
        onUpdate: () => {
          camera.position.set(state.px, state.py, state.pz);
          camera.lookAt(...target.lookAt);
        },
        onComplete: () => {
          setDroneMode('off');
          enterSeatViewPov(target, true);
        },
      });
      return;
    }

    const ds = getSeatDataset();
    const targetIdx = selectedSeatIndex ?? ds.sampleUpperSeatIndex;
    const sx = ds.posX[targetIdx];
    const sy = ds.posY[targetIdx] + 1.4;
    const sz = ds.posZ[targetIdx];

    if (reducedMotion) {
      setDroneMode('off');
      teleportToSeat(targetIdx);
      return;
    }

    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
    };
    landTweenRef.current = gsap.to(state, {
      px: sx,
      py: sy,
      pz: sz,
      duration: 1.55,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        camera.lookAt(0, 2.2, 0);
      },
      onComplete: () => {
        setDroneMode('off');
        teleportToSeat(targetIdx);
      },
    });

    return () => {
      landTweenRef.current?.kill();
    };
  }, [droneMode, activeMode, selectedSeatIndex, camera, reducedMotion, setDroneMode, teleportToSeat]);

  // Reset walkout animation + optional crowd roar when sound is enabled
  useEffect(() => {
    if (teamEntranceSeq > 0) {
      walkProgressRef.current = 0;
      if (goalSoundEnabled) stadiumAudio.triggerGoalRoar(3.2);
    }
  }, [teamEntranceSeq, goalSoundEnabled]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;

    // 1. Drone Orbit
    if (droneMode === 'orbit') {
      orbitAngleRef.current += dt * (reducedMotion ? 0.08 : 0.36);
      const r = activeMode === 'cricket' ? 175 : activeMode === 'show' ? 96 : 138;
      const h = (activeMode === 'cricket' ? 76 : 58) + Math.sin(t * 0.55) * 10;
      camera.position.set(
        Math.cos(orbitAngleRef.current) * r,
        h,
        Math.sin(orbitAngleRef.current) * r,
      );
      lookVec.set(0, 5, 0);
      camera.lookAt(lookVec);
    }

    // 2. Drone Free Fly (WASD / Arrows + Q/E + Shift speed boost)
    if (droneMode === 'free') {
      const keys = keysRef.current;
      const speed = (keys.has('shift') ? 95 : 46) * dt;
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      if (fwd.lengthSq() > 0.0001) fwd.normalize();
      right.crossVectors(fwd, up).normalize();

      if (keys.has('w') || keys.has('arrowup')) camera.position.addScaledVector(fwd, speed);
      if (keys.has('s') || keys.has('arrowdown')) camera.position.addScaledVector(fwd, -speed);
      if (keys.has('d') || keys.has('arrowright')) camera.position.addScaledVector(right, speed);
      if (keys.has('a') || keys.has('arrowleft')) camera.position.addScaledVector(right, -speed);
      if (keys.has('e')) camera.position.y += speed * 0.7;
      if (keys.has('q')) camera.position.y -= speed * 0.7;

      // Clamp to safe bowl envelope so users never lose the stadium
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -260, 260);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, 2.5, 220);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -260, 260);
      // Gentle yaw turn with Z / C for keyboard-only navigation
      if (keys.has('z')) camera.rotation.y += 1.2 * dt;
      if (keys.has('c')) camera.rotation.y -= 1.2 * dt;
      camera.lookAt(
        camera.position.x + fwd.x * 24,
        Math.max(0, camera.position.y - 3.5),
        camera.position.z + fwd.z * 24,
      );
    }

    // 3. Team Entrance Walkout Animation (Football only)
    if (teamEntranceActive && activeMode === 'football') {
      walkProgressRef.current = Math.min(1, walkProgressRef.current + dt * 0.22);
      const pulse = 1.2 + Math.sin(t * 7.5) * 0.7;
      if (carpetMatRef.current) carpetMatRef.current.emissiveIntensity = pulse;
      if (pylonMatRef.current) pylonMatRef.current.emissiveIntensity = pulse + 0.6;

      const updateSquad = (mesh: THREE.InstancedMesh | null, xOffset: number) => {
        if (!mesh) return;
        for (let i = 0; i < 11; i++) {
          const zStart = 39 + i * 2.1;
          const zEnd = 4 + (i % 3) * 1.9 + Math.floor(i / 3) * 1.2;
          const xSpread =
            walkProgressRef.current > 0.62
              ? xOffset + (i - 5) * 1.65 * ((walkProgressRef.current - 0.62) / 0.38)
              : xOffset;
          const zPos = THREE.MathUtils.lerp(zStart, zEnd, Math.min(1, walkProgressRef.current * 1.1));
          const bob = Math.abs(Math.sin(t * 6.5 + i * 0.8)) * 0.14;
          dummy.position.set(xSpread, 0.95 + bob, zPos);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };

      updateSquad(homeLineRef.current, -1.65);
      updateSquad(awayLineRef.current, 1.65);
    }
  });

  if (!teamEntranceActive || activeMode !== 'football') return null;

  return (
    <group name="team-entrance-walkout-fx">
      {/* Pulsing LED walkout carpet from South tunnel to midfield */}
      <mesh position={[0, 0.08, 22]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <planeGeometry args={[6.4, 38]} />
        <meshStandardMaterial
          ref={carpetMatRef}
          color="#1D123A"
          emissive="#8B5CF6"
          emissiveIntensity={1.4}
          transparent
          opacity={0.92}
        />
      </mesh>
      {/* Side lime LED rails */}
      {[-3.35, 3.35].map((rx, i) => (
        <mesh key={`rail-${i}`} position={[rx, 0.14, 22]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <planeGeometry args={[0.28, 38]} />
          <meshBasicMaterial color="#C6FF00" />
        </mesh>
      ))}
      {/* Flanking glowing light pylons */}
      {[-4.2, 4.2].map((px) =>
        [8, 16, 24, 32].map((pz) => (
          <mesh key={`pylon-${px}-${pz}`} position={[px, 2.2, pz]}>
            <cylinderGeometry args={[0.14, 0.24, 4.4, 6]} />
            <meshStandardMaterial
              ref={px === -4.2 && pz === 8 ? pylonMatRef : undefined}
              color="#FFFFFF"
              emissive={px < 0 ? '#FF2E93' : '#22D3EE'}
              emissiveIntensity={1.8}
              toneMapped={false}
            />
          </mesh>
        )),
      )}
      {/* Home team (VORTEX FC — Violet/Lime) emerging line */}
      <instancedMesh ref={homeLineRef} args={[undefined, undefined, 11]}>
        <capsuleGeometry args={[0.38, 1.05, 4, 6]} />
        <meshStandardMaterial color="#8B5CF6" emissive="#C6FF00" emissiveIntensity={0.65} />
      </instancedMesh>
      {/* Away team (NEON UNITED — Cyan/Pink) emerging line */}
      <instancedMesh ref={awayLineRef} args={[undefined, undefined, 11]}>
        <capsuleGeometry args={[0.38, 1.05, 4, 6]} />
        <meshStandardMaterial color="#22D3EE" emissive="#FF2E93" emissiveIntensity={0.65} />
      </instancedMesh>
    </group>
  );
}
