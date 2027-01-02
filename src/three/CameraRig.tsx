import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { INSPECT_VIEWS, VIP_SKYBOX_POSE } from '../config/stadiumConfig';
import { getSeatDataset } from '../data/seats';
import { computePovYawPitch, FOOTBALL_LOOK_AT, SEATED_EYE_HEIGHT } from '../data/seatView';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { registerViewCapturer } from '../utils/capture';

export { VIP_SKYBOX_POSE };

const TOUR_KEYFRAMES: Array<{
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}> = [
  { position: [200, 168, 212], target: [0, 6, 0], fov: 46 },
  { position: [-140, 82, -135], target: [0, 14, 0], fov: 48 },
  { position: [-12, 24, 24], target: [0, 20, 74], fov: 54 },
  { position: [-36, 2.4, 18], target: [48, 12, -6], fov: 54 },
  VIP_SKYBOX_POSE,
  { position: [-42, 42.6, 86.2], target: [12, 3.0, -4], fov: 56 },
];

interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

const FOOTBALL_PRESET_POSES: Record<
  Exclude<import('../store/useSeatDropStore').FootballPreset, 'none'>,
  CameraPose
> = {
  goal: { position: [61, 4.2, 0], target: [-42, 2.2, 0], fov: 56 },
  midfield: { position: [0, 12.5, 48], target: [0, 1.8, 0], fov: 52 },
  corner: { position: [56, 3.8, 37], target: [42, 2.2, 0], fov: 58 },
  goalline: { position: [52.6, 2.1, 21], target: [52.5, 1.6, 0], fov: 50 },
  penalty: { position: [38.5, 1.75, 0], target: [52.5, 1.5, 0], fov: 58 },
  tactical: { position: [0, 86, 86], target: [0, 1.5, 0], fov: 46 },
};

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, gl, scene, size } = useThree();
  const reducedMotion = useReducedMotion();

  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const activeRow = useSeatDropStore((s) => s.activeRow);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const inspectOverride = useSeatDropStore((s) => s.inspectOverride);
  const footballPreset = useSeatDropStore((s) => s.footballPreset);
  const camSeq = useSeatDropStore((s) => s.camSeq);
  const teleportSeq = useSeatDropStore((s) => s.teleportSeq);
  const lastTeleportRef = useRef(0);
  const tourActive = useSeatDropStore((s) => s.tourActive);
  const setTourStopIndex = useSeatDropStore((s) => s.setTourStopIndex);
  const stopTour = useSeatDropStore((s) => s.stopTour);
  const skipIntro = useSeatDropStore((s) => s.skipIntro);
  const droneMode = useSeatDropStore((s) => s.droneMode);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);

  const ds = useMemo(() => getSeatDataset(), []);
  const tweenRef = useRef<gsap.core.Timeline | gsap.core.Tween | null>(null);
  const introPlayedRef = useRef(false);

  // 360° Seat POV look-around state
  const povRef = useRef({
    active: false,
    yaw: 0,
    pitch: -0.06,
    targetYaw: 0,
    targetPitch: -0.06,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const keysHeldRef = useRef(new Set<string>());
  const povEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

  // Compute ideal camera pose for the current drill-down state
  const getTargetPose = useMemo(() => {
    return (): CameraPose => {
      const isPortrait = size.width < size.height * 0.9;

      if (inspectOverride) {
        if (inspectOverride === 'upper') {
          const idx = ds.sampleUpperSeatIndex;
          return {
            position: [ds.posX[idx], ds.posY[idx] + 1.18, ds.posZ[idx]],
            target: [0, 3.0, 0],
            fov: isPortrait ? 64 : 56,
          };
        }
        const base = INSPECT_VIEWS[inspectOverride];
        const distScale = inspectOverride === 'above' && isPortrait ? 1.84 : 1.0;
        return {
          position: [
            base.position[0] * distScale,
            base.position[1] * (inspectOverride === 'above' && isPortrait ? 1.72 : 1.0),
            base.position[2] * distScale,
          ],
          target: [...base.target],
          fov:
            inspectOverride === 'above' && isPortrait
              ? 66
              : isPortrait && inspectOverride !== 'above'
                ? base.fov + 8
                : base.fov,
        };
      }

      if (drillLevel === 'bowl' && footballPreset !== 'none') {
        const p = FOOTBALL_PRESET_POSES[footballPreset];
        return {
          position: [...p.position],
          target: [...p.target],
          fov: isPortrait ? p.fov + 8 : p.fov,
        };
      }

      if (drillLevel === 'bowl' || drillLevel === 'intro') {
        const base = INSPECT_VIEWS.above;
        const distScale = isPortrait ? 1.84 : 1.0;
        return {
          position: [
            base.position[0] * distScale,
            base.position[1] * (isPortrait ? 1.72 : 1.0),
            base.position[2] * distScale,
          ],
          target: [0, 6, 0],
          fov: isPortrait ? 66 : base.fov,
        };
      }

      if (drillLevel === 'stand' && activeStand) {
        const st = ds.standSummaries[activeStand];
        // Hover over the center-opposite side of the bowl facing straight into the stand
        const dist = isPortrait ? 105 : 86;
        return {
          position: [
            st.center[0] - st.normalX * (dist + 60),
            st.center[1] + 24,
            st.center[2] - st.normalZ * (dist + 60),
          ],
          target: [st.center[0] * 0.9, st.center[1] - 1, st.center[2] * 0.9],
          fov: isPortrait ? 62 : 52,
        };
      }

      if (drillLevel === 'block' && activeSectionKey) {
        const sec = ds.sectionMap.get(activeSectionKey);
        if (sec) {
          const dIn = isPortrait ? 46 : 36;
          return {
            position: [
              sec.center[0] - sec.normalX * dIn,
              sec.center[1] + 9.5,
              sec.center[2] - sec.normalZ * dIn,
            ],
            target: [sec.center[0], sec.center[1] - 0.5, sec.center[2]],
            fov: isPortrait ? 60 : 50,
          };
        }
      }

      if (drillLevel === 'row' && activeSectionKey && activeRow !== null) {
        const rows = ds.sectionRows.get(activeSectionKey);
        const r = rows?.find((x) => x.row === activeRow);
        if (r) {
          const dIn = isPortrait ? 20 : 14;
          return {
            position: [
              r.center[0] - r.normalX * dIn,
              r.center[1] + 5.6,
              r.center[2] - r.normalZ * dIn,
            ],
            target: [r.center[0], r.center[1] + 0.5, r.center[2]],
            fov: isPortrait ? 58 : 48,
          };
        }
      }

      if (drillLevel === 'seat' && selectedSeatIndex !== null) {
        const x = ds.posX[selectedSeatIndex];
        const y = ds.posY[selectedSeatIndex];
        const z = ds.posZ[selectedSeatIndex];
        const yaw = ds.yaw[selectedSeatIndex];
        // Elevated over-the-shoulder vantage clear above the seats behind, framing beacon + pitch
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        // Nudge Tier 3 back-row camera slightly lower to avoid peeking under the roof fascia overhang
        const isTier3 = ds.tierId[selectedSeatIndex] === 3;
        return {
          position: [x - fwdX * 3.1, y + (isTier3 ? 2.85 : 4.35), z - fwdZ * 3.1],
          target: [x + fwdX * 14, Math.max(1.5, y - (isTier3 ? 3.1 : 2.4)), z + fwdZ * 14],
          fov: isPortrait ? 62 : 52,
        };
      }

      if (drillLevel === 'vip') {
        return {
          position: [...VIP_SKYBOX_POSE.position],
          target: [...VIP_SKYBOX_POSE.target],
          fov: isPortrait ? 68 : VIP_SKYBOX_POSE.fov,
        };
      }

      if (drillLevel === 'pov' && selectedSeatIndex !== null) {
        const x = ds.posX[selectedSeatIndex];
        const y = ds.posY[selectedSeatIndex];
        const z = ds.posZ[selectedSeatIndex];
        return {
          position: [x, y + 1.18, z],
          target: [0, 2.0, 0],
          fov: isPortrait ? 72 : 62,
        };
      }

      return {
        position: INSPECT_VIEWS.above.position,
        target: INSPECT_VIEWS.above.target,
        fov: INSPECT_VIEWS.above.fov,
      };
    };
  }, [
    ds,
    drillLevel,
    activeStand,
    activeSectionKey,
    activeRow,
    selectedSeatIndex,
    inspectOverride,
    footballPreset,
    size.width,
    size.height,
  ]);

  // One-time skippable intro drone flight into the roaring bowl
  useEffect(() => {
    if (introPlayedRef.current || drillLevel !== 'intro') return;
    introPlayedRef.current = true;
    const controls = controlsRef.current;
    if (!controls) return;

    if (reducedMotion) {
      skipIntro();
      return;
    }

    const bowlPose = getTargetPose();
    const state = {
      px: 265,
      py: 215,
      pz: -180,
      tx: 0,
      ty: 18,
      tz: 0,
      fov: 54,
    };

    camera.position.set(state.px, state.py, state.pz);
    controls.target.set(state.tx, state.ty, state.tz);
    controls.update();

    const tl = gsap.timeline({
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        controls.target.set(state.tx, state.ty, state.tz);
        if ('fov' in camera) {
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
        controls.update();
      },
      onComplete: () => {
        if (useSeatDropStore.getState().drillLevel === 'intro') {
          skipIntro();
        }
      },
    });

    // Swoop low across the roof ring and dip briefly into the bowl before settling into hero view
    tl.to(state, {
      px: -120,
      py: 95,
      pz: 155,
      tx: 0,
      ty: 4,
      tz: 0,
      fov: 50,
      duration: 1.65,
      ease: 'power2.inOut',
    }).to(state, {
      px: bowlPose.position[0],
      py: bowlPose.position[1],
      pz: bowlPose.position[2],
      tx: bowlPose.target[0],
      ty: bowlPose.target[1],
      tz: bowlPose.target[2],
      fov: bowlPose.fov,
      duration: 1.45,
      ease: 'power3.out',
    });

    tweenRef.current = tl;
  }, [camera, drillLevel, getTargetPose, reducedMotion, skipIntro]);

  // Register synchronous pose snapshot capturer (zero GPU overhead during normal play)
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
      const outW = spec.width ?? 640;
      const outH = spec.height ?? 360;
      const off = document.createElement('canvas');
      off.width = outW;
      off.height = outH;
      const ctx = off.getContext('2d')!;
      const scale = Math.max(outW / src.width, outH / src.height);
      const dw = src.width * scale;
      const dh = src.height * scale;
      ctx.drawImage(src, (outW - dw) * 0.5, (outH - dh) * 0.5, dw, dh);
      const dataUrl = off.toDataURL('image/jpeg', 0.86);
      off.width = 0;
      off.height = 0;

      // Restore exact camera immediately
      camera.position.copy(prevPos);
      camera.quaternion.copy(prevQuat);
      if ('fov' in camera) {
        camera.fov = prevFov;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld();

      return dataUrl;
    });
    return () => registerViewCapturer(null);
  }, [camera, gl, scene]);

  // Smooth GSAP Auto-Tour reel (works identically in LOW and HQ; stops anytime)
  useEffect(() => {
    if (!tourActive) return;
    const controls = controlsRef.current;
    if (!controls) return;
    povRef.current.active = false;
    tweenRef.current?.kill();

    let cancelled = false;
    let idx = 0;

    const runStop = () => {
      if (cancelled || !useSeatDropStore.getState().tourActive) return;
      const kf = TOUR_KEYFRAMES[idx % TOUR_KEYFRAMES.length];
      setTourStopIndex(idx % TOUR_KEYFRAMES.length);
      idx += 1;

      if (reducedMotion) {
        camera.position.set(...kf.position);
        controls.target.set(...kf.target);
        if ('fov' in camera) {
          camera.fov = kf.fov;
          camera.updateProjectionMatrix();
        }
        controls.update();
        const t = window.setTimeout(runStop, 2600);
        tweenRef.current = gsap.delayedCall(999, () => window.clearTimeout(t));
        return;
      }

      const state = {
        px: camera.position.x,
        py: camera.position.y,
        pz: camera.position.z,
        tx: controls.target.x,
        ty: controls.target.y,
        tz: controls.target.z,
        fov: 'fov' in camera ? camera.fov : 50,
      };
      const tl = gsap.timeline({ onComplete: runStop });
      tl.to(state, {
        px: kf.position[0],
        py: kf.position[1],
        pz: kf.position[2],
        tx: kf.target[0],
        ty: kf.target[1],
        tz: kf.target[2],
        fov: kf.fov,
        duration: 2.5,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.set(state.px, state.py, state.pz);
          controls.target.set(state.tx, state.ty, state.tz);
          if ('fov' in camera) {
            camera.fov = state.fov;
            camera.updateProjectionMatrix();
          }
          controls.update();
        },
      }).to({}, { duration: 1.4 });
      tweenRef.current = tl;
    };

    runStop();
    return () => {
      cancelled = true;
      tweenRef.current?.kill();
    };
  }, [tourActive, camera, reducedMotion, setTourStopIndex]);

  // Smooth GSAP camera move on every drill-down / view transition (paused during 3D intros)
  useEffect(() => {
    if (drillLevel === 'intro' || tourActive || activeIntro !== 'none') {
      if (activeIntro !== 'none') tweenRef.current?.kill();
      return;
    }
    const controls = controlsRef.current;
    const targetPose = getTargetPose();

    tweenRef.current?.kill();

    if (drillLevel === 'pov' && selectedSeatIndex !== null) {
      const sx = ds.posX[selectedSeatIndex];
      const sy = ds.posY[selectedSeatIndex] + SEATED_EYE_HEIGHT;
      const sz = ds.posZ[selectedSeatIndex];
      const { yaw: initYaw, pitch: initPitch } = computePovYawPitch([sx, sy, sz], FOOTBALL_LOOK_AT);

      const finishPov = () => {
        povRef.current.active = true;
        povRef.current.yaw = initYaw;
        povRef.current.pitch = initPitch;
        povRef.current.targetYaw = initYaw;
        povRef.current.targetPitch = initPitch;
      };

      const isFastTeleport = teleportSeq !== lastTeleportRef.current;
      lastTeleportRef.current = teleportSeq;
      if (reducedMotion) {
        camera.position.set(sx, sy, sz);
        if ('fov' in camera) {
          camera.fov = targetPose.fov;
          camera.updateProjectionMatrix();
        }
        finishPov();
        return;
      }

      povRef.current.active = false;
      const s = {
        px: camera.position.x,
        py: camera.position.y,
        pz: camera.position.z,
        tx: controls ? controls.target.x : 0,
        ty: controls ? controls.target.y : 2,
        tz: controls ? controls.target.z : 0,
        fov: 'fov' in camera ? camera.fov : 52,
      };
      tweenRef.current = gsap.to(s, {
        px: sx,
        py: sy,
        pz: sz,
        tx: 0,
        ty: 2.2,
        tz: 0,
        fov: targetPose.fov,
        duration: isFastTeleport ? 0.28 : 0.92,
        ease: isFastTeleport ? 'expo.out' : 'power3.inOut',
        onUpdate: () => {
          camera.position.set(s.px, s.py, s.pz);
          camera.lookAt(s.tx, s.ty, s.tz);
          if ('fov' in camera) {
            camera.fov = s.fov;
            camera.updateProjectionMatrix();
          }
        },
        onComplete: finishPov,
      });
      return;
    }

    povRef.current.active = false;
    if (!controls) return;

    if (reducedMotion) {
      camera.position.set(...targetPose.position);
      controls.target.set(...targetPose.target);
      if ('fov' in camera) {
        camera.fov = targetPose.fov;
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
      px: targetPose.position[0],
      py: targetPose.position[1],
      pz: targetPose.position[2],
      tx: targetPose.target[0],
      ty: targetPose.target[1],
      tz: targetPose.target[2],
      fov: targetPose.fov,
      duration: 0.92,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        controls.target.set(state.tx, state.ty, state.tz);
        if ('fov' in camera) {
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
        controls.update();
      },
    });
  }, [camSeq, drillLevel, selectedSeatIndex, camera, ds, getTargetPose, reducedMotion, activeIntro, tourActive]);

  // Cancel GSAP tween immediately on user drag/zoom
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      tweenRef.current?.kill();
      const s = useSeatDropStore.getState();
      if (s.drillLevel === 'intro') {
        skipIntro();
      }
      if (s.tourActive) {
        stopTour();
      }
    };
    controls.addEventListener('start', onStart);
    return () => {
      controls.removeEventListener('start', onStart);
      tweenRef.current?.kill();
    };
  }, [skipIntro, stopTour]);

  // 360° Seat POV pointer drag + keyboard arrows/WASD
  useEffect(() => {
    const el = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (useSeatDropStore.getState().drillLevel !== 'pov') return;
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
    const onKeyDown = (e: KeyboardEvent) => keysHeldRef.current.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => keysHeldRef.current.delete(e.key.toLowerCase());

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl]);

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

    // Euler YXZ: camera looks down -Z, yaw = atan2(sx, sz) points cleanly toward pitch center
    povEuler.set(povRef.current.pitch, povRef.current.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(povEuler);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={drillLevel !== 'pov' && droneMode === 'off' && activeIntro === 'none'}
      enableDamping
      dampingFactor={0.075}
      minDistance={3}
      maxDistance={780}
      maxPolarAngle={Math.PI * 0.495}
    />
  );
}
