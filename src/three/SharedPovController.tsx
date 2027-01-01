import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { computePovYawPitch, type SeatViewTarget } from '../data/seatView';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';

interface SharedPovControllerProps {
  target: SeatViewTarget | null;
  controlsRef: RefObject<OrbitControlsImpl | null>;
}

/**
 * Shared 360° Seat POV controller for Cricket & Live Shows (matches Football CameraRig behavior).
 * Handles smooth GSAP entry vs fast 0.28s teleport, mouse/touch drag look-around,
 * and Arrow/WASD keyboard panning while OrbitControls stay disabled.
 */
export function SharedPovController({ target, controlsRef }: SharedPovControllerProps) {
  const { camera, gl, size } = useThree();
  const reducedMotion = useReducedMotion();

  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const camSeq = useSeatDropStore((s) => s.camSeq);
  const teleportSeq = useSeatDropStore((s) => s.teleportSeq);
  const droneMode = useSeatDropStore((s) => s.droneMode);

  const lastTeleportRef = useRef(0);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const keysHeldRef = useRef(new Set<string>());
  const povEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const povRef = useRef({
    active: false,
    yaw: 0,
    pitch: -0.05,
    targetYaw: 0,
    targetPitch: -0.05,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  // Transition camera into the selected seat / standing pit eye position facing pitch/stage
  useEffect(() => {
    tweenRef.current?.kill();

    if (drillLevel !== 'pov' || !target) {
      povRef.current.active = false;
      return;
    }

    const isPortrait = size.width < size.height * 0.9;
    const eye: [number, number, number] = [
      target.position[0],
      target.position[1] + target.eyeHeight,
      target.position[2],
    ];
    const { yaw: initYaw, pitch: initPitch } = computePovYawPitch(eye, target.lookAt);
    const fov = isPortrait ? Math.min(76, target.fov + 8) : target.fov;

    const finishPov = () => {
      povRef.current.active = true;
      povRef.current.yaw = initYaw;
      povRef.current.pitch = initPitch;
      povRef.current.targetYaw = initYaw;
      povRef.current.targetPitch = initPitch;
      camera.position.set(...eye);
      povEuler.set(initPitch, initYaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(povEuler);
      if ('fov' in camera) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    };

    const isFast = teleportSeq !== lastTeleportRef.current;
    lastTeleportRef.current = teleportSeq;

    if (reducedMotion) {
      finishPov();
      return;
    }

    povRef.current.active = false;
    const controls = controlsRef.current;
    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls ? controls.target.x : target.lookAt[0],
      ty: controls ? controls.target.y : target.lookAt[1],
      tz: controls ? controls.target.z : target.lookAt[2],
      fov: 'fov' in camera ? camera.fov : 52,
    };

    tweenRef.current = gsap.to(state, {
      px: eye[0],
      py: eye[1],
      pz: eye[2],
      tx: target.lookAt[0],
      ty: target.lookAt[1],
      tz: target.lookAt[2],
      fov,
      duration: isFast ? 0.28 : 0.85,
      ease: isFast ? 'expo.out' : 'power3.inOut',
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        camera.lookAt(state.tx, state.ty, state.tz);
        if ('fov' in camera) {
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
      },
      onComplete: finishPov,
    });

    return () => {
      tweenRef.current?.kill();
    };
  }, [drillLevel, target, camSeq, teleportSeq, camera, controlsRef, povEuler, reducedMotion, size.width, size.height]);

  // Pointer/touch drag + keyboard Arrow/WASD look-around
  useEffect(() => {
    const el = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (useSeatDropStore.getState().drillLevel !== 'pov') return;
      // Interrupt entry tween immediately so dragging works from the very first frame
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
      }
      if (!povRef.current.active) {
        povEuler.setFromQuaternion(camera.quaternion, 'YXZ');
        povRef.current.yaw = povEuler.y;
        povRef.current.pitch = THREE.MathUtils.clamp(povEuler.x, -0.68, 0.92);
        povRef.current.targetYaw = povRef.current.yaw;
        povRef.current.targetPitch = povRef.current.pitch;
        povRef.current.active = true;
      }
      povRef.current.dragging = true;
      povRef.current.lastX = e.clientX;
      povRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!povRef.current.dragging || useSeatDropStore.getState().drillLevel !== 'pov') return;
      const dx = e.clientX - povRef.current.lastX;
      const dy = e.clientY - povRef.current.lastY;
      povRef.current.lastX = e.clientX;
      povRef.current.lastY = e.clientY;
      povRef.current.targetYaw += dx * 0.0045;
      povRef.current.targetPitch = THREE.MathUtils.clamp(
        povRef.current.targetPitch + dy * 0.004,
        -0.68,
        0.92,
      );
    };
    const onPointerUp = () => {
      povRef.current.dragging = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysHeldRef.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keysHeldRef.current.delete(e.key.toLowerCase());

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl, camera, povEuler]);

  useFrame((_, delta) => {
    if (drillLevel !== 'pov' || !povRef.current.active || droneMode !== 'off') return;
    const dt = Math.min(delta, 0.05);
    const keys = keysHeldRef.current;
    const turnSpeed = 1.65;
    if (keys.has('arrowleft') || keys.has('a')) povRef.current.targetYaw += turnSpeed * dt;
    if (keys.has('arrowright') || keys.has('d')) povRef.current.targetYaw -= turnSpeed * dt;
    if (keys.has('arrowup') || keys.has('w')) {
      povRef.current.targetPitch = THREE.MathUtils.clamp(
        povRef.current.targetPitch + turnSpeed * 0.7 * dt,
        -0.68,
        0.92,
      );
    }
    if (keys.has('arrowdown') || keys.has('s')) {
      povRef.current.targetPitch = THREE.MathUtils.clamp(
        povRef.current.targetPitch - turnSpeed * 0.7 * dt,
        -0.68,
        0.92,
      );
    }
    const damp = 1 - Math.exp(-10 * dt);
    povRef.current.yaw += (povRef.current.targetYaw - povRef.current.yaw) * damp;
    povRef.current.pitch += (povRef.current.targetPitch - povRef.current.pitch) * damp;
    povEuler.set(povRef.current.pitch, povRef.current.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(povEuler);
  });

  if (!target || drillLevel !== 'seat') return null;

  // Compact selected-seat beacon ring while previewing seat before entering 360° POV
  return (
    <group position={[target.position[0], target.position[1] + 0.9, target.position[2]]}>
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshBasicMaterial color={target.isSold ? '#9E97B8' : '#FF2E93'} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.78, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <ringGeometry args={[0.55, 0.9, 20]} />
        <meshBasicMaterial
          color={target.isSold ? '#9E97B8' : '#C6FF00'}
          side={THREE.DoubleSide}
          transparent
          opacity={0.9}
        />
      </mesh>
    </group>
  );
}
