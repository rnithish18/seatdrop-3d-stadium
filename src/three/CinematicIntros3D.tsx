import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { getSeatDataset } from '../data/seats';
import type { VenueId } from '../data/venues';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';

function createWordTexture(text: string, color: string, accent = '#07060D'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 76px "Anton", Impact, Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = accent;
  ctx.strokeText(text, 256, 82, 468);
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 82, 468);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTicketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#1B0D3F');
  g.addColorStop(0.5, '#8B5CF6');
  g.addColorStop(1, '#FF2E93');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#C6FF00';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(352, 16);
  ctx.lineTo(352, 240);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#C6FF00';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('THE DROP • DEMO PASS', 34, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 72px "Anton", Impact, sans-serif';
  ctx.fillText('SEATDROP', 34, 146);
  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('PULSE ARENA • 60K BOWL', 34, 198);

  ctx.fillStyle = '#07060D';
  ctx.fillRect(376, 68, 102, 102);
  ctx.fillStyle = '#C6FF00';
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DEMO', 427, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalLabelTexture(label: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 96);
  ctx.fillStyle = 'rgba(7,6,13,0.72)';
  ctx.beginPath();
  ctx.roundRect(8, 14, 240, 68, 34);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px "Anton", Impact, sans-serif';
  ctx.fillText(label.toUpperCase(), 128, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ParticleSeed {
  vx: number;
  vy: number;
  vz: number;
  ang: number;
  rad: number;
  hue: number;
  phase: number;
}

const MODE_PORTALS: Array<{ venueId: VenueId; label: string; color: string; x: number }> = [
  { venueId: 'motera-titan-dome', label: 'Cricket', color: '#C6FF00', x: -24 },
  { venueId: 'pulse-arena', label: 'Football', color: '#8B5CF6', x: 0 },
  { venueId: 'pulse-live-amphidome', label: 'Live Shows', color: '#FF2E93', x: 24 },
];

/**
 * Self-contained 3D GSAP Intro Director mounted inside the single R3F <Canvas>.
 * Renders nothing (0 draw calls, 0 VRAM) when activeIntro === 'none'.
 * Disposes every geometry/material/CanvasTexture on completion, Skip, or unmount.
 */
export function CinematicIntros3D() {
  const { camera, size } = useThree();
  const isPortrait = size.width < size.height * 0.9;
  const reducedMotion = useReducedMotion();

  const activeIntro = useSeatDropStore((s) => s.activeIntro);
  const introSeq = useSeatDropStore((s) => s.introSeq);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const portalTargetVenueId = useSeatDropStore((s) => s.portalTargetVenueId);
  const setIntroUiState = useSeatDropStore((s) => s.setIntroUiState);
  const selectVenue = useSeatDropStore((s) => s.selectVenue);
  const finishIntro = useSeatDropStore((s) => s.finishIntro);
  const clearIntroPortal = useSeatDropStore((s) => s.clearIntroPortal);

  if (activeIntro === 'none') return null;

  return (
    <ActiveIntroRig
      key={`${activeIntro}-${introSeq}`}
      kind={activeIntro}
      isLow={qualityMode === 'low'}
      isPortrait={isPortrait}
      reducedMotion={reducedMotion}
      camera={camera}
      portalTargetVenueId={portalTargetVenueId}
      setIntroUiState={setIntroUiState}
      selectVenue={selectVenue}
      finishIntro={finishIntro}
      clearIntroPortal={clearIntroPortal}
    />
  );
}

interface ActiveIntroRigProps {
  kind: 'main' | 'cricket' | 'football' | 'show';
  isLow: boolean;
  isPortrait: boolean;
  reducedMotion: boolean;
  camera: THREE.Camera;
  portalTargetVenueId: VenueId | null;
  setIntroUiState: (patch: { introPhaseLabel?: string; mainIntroPortalsReady?: boolean }) => void;
  selectVenue: (id: VenueId) => void;
  finishIntro: () => void;
  clearIntroPortal: () => void;
}

function ActiveIntroRig({
  kind,
  isLow,
  isPortrait,
  reducedMotion,
  camera,
  portalTargetVenueId,
  setIntroUiState,
  selectVenue,
  finishIntro,
  clearIntroPortal,
}: ActiveIntroRigProps) {
  const particleCount = isLow ? 140 : 320;
  const ds = useMemo(() => (kind === 'main' ? getSeatDataset() : null), [kind]);
  const heroSeat = useMemo<[number, number, number]>(() => {
    if (!ds) return [36, 18, 52];
    const i = ds.sampleUpperSeatIndex;
    return [ds.posX[i], ds.posY[i] + 1.2, ds.posZ[i]];
  }, [ds]);

  // Refs for animated 3D props
  const blackWallRef = useRef<THREE.MeshBasicMaterial>(null);
  const ticketRef = useRef<THREE.Mesh>(null);
  const portalGroupRef = useRef<THREE.Group>(null);
  const waveRingRef = useRef<THREE.Mesh>(null);
  const waveMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const tierRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const wordRefs = useRef<Array<THREE.Mesh | null>>([]);
  const seatBeaconRef = useRef<THREE.Group>(null);
  const portalsRowRef = useRef<THREE.Group>(null);
  const ballRef = useRef<THREE.Mesh>(null);
  const batRef = useRef<THREE.Mesh>(null);
  const impactRingRef = useRef<THREE.Mesh>(null);
  const risingStageRef = useRef<THREE.Group>(null);
  const lasersRef = useRef<THREE.Group>(null);
  const wristbandsRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.InstancedMesh>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lookTargetRef = useRef(new THREE.Vector3(0, 8, 0));

  // Animation control state mutated cleanly by GSAP (zero React re-renders per frame!)
  const fxState = useRef({
    particleMode: 0, // 0 hidden, 1 ticket->portal, 2 fireworks, 3 shock sparks, 4 show burst
    particleT: 0,
    wristbandWave: 0,
    laserSpread: 0,
    spinPortals: false,
  });

  // Shared disposable GPU assets created only for this intro playback
  const assets = useMemo(() => {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const ticketTex = kind === 'main' ? track(createTicketTexture()) : null;
    const wordTexes =
      kind === 'main'
        ? [
            track(createWordTexture('YOUR SEAT', '#F6F4FF', '#8B5CF6')),
            track(createWordTexture('YOUR VIEW', '#22D3EE', '#07060D')),
            track(createWordTexture('YOUR MOMENT', '#C6FF00', '#FF2E93')),
          ]
        : kind === 'cricket'
          ? [track(createWordTexture('NIGHT MATCH. LOUD.', '#C6FF00', '#07060D'))]
          : kind === 'football'
            ? [track(createWordTexture('GAME ON.', '#C6FF00', '#8B5CF6'))]
            : [track(createWordTexture('DROP IS LIVE.', '#FF2E93', '#07060D'))];

    const portalLabels =
      kind === 'main'
        ? MODE_PORTALS.map((p) => track(createPortalLabelTexture(p.label, p.color)))
        : [];

    const pGeo = track(new THREE.OctahedronGeometry(0.65, 0));
    const pMat = track(new THREE.MeshBasicMaterial({ toneMapped: false }));
    const wGeo = track(new THREE.BoxGeometry(0.55, 0.55, 0.55));
    const wMat = track(new THREE.MeshBasicMaterial({ toneMapped: false }));
    const ringGeo = track(new THREE.TorusGeometry(1, 0.08, 8, 42));
    const planeGeo = track(new THREE.PlaneGeometry(1, 1));
    const sphereGeo = track(new THREE.SphereGeometry(0.85, 14, 14));
    const coneGeo = track(new THREE.ConeGeometry(8, 85, 12, 1, true));

    const seeds: ParticleSeed[] = Array.from({ length: particleCount }, (_, i) => {
      const a = (i / particleCount) * Math.PI * 2 * 5 + (i % 7) * 0.3;
      const spd = 8 + ((i * 37) % 100) * 0.35;
      return {
        vx: Math.cos(a) * spd,
        vy: (((i * 53) % 100) / 100 - 0.15) * 34,
        vz: Math.sin(a) * spd,
        ang: (i / particleCount) * Math.PI * 2,
        rad: 9 + (i % 12) * 0.9,
        hue: i % 3,
        phase: (i % 19) * 0.2,
      };
    });

    const wbCoords: Array<{ x: number; z: number; d: number; c: number }> = [];
    if (kind === 'show') {
      const count = isLow ? 160 : 320;
      for (let i = 0; i < count; i++) {
        const x = -22 + (((i * 73) % 100) / 100) * 58;
        const z = -26 + (((i * 151) % 100) / 100) * 52;
        wbCoords.push({ x, z, d: (x + 24) / 62, c: i % 3 });
      }
    }

    return {
      disposables,
      ticketTex,
      wordTexes,
      portalLabels,
      pGeo,
      pMat,
      wGeo,
      wMat,
      ringGeo,
      planeGeo,
      sphereGeo,
      coneGeo,
      seeds,
      wbCoords,
    };
  }, [kind, particleCount, isLow]);

  // Dispose every intro GPU asset on exit / Skip / unmount
  useEffect(() => {
    return () => {
      tlRef.current?.kill();
      tlRef.current = null;
      assets.disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore on lost context
        }
      });
    };
  }, [assets]);

  // Color instanced particle pool once
  useEffect(() => {
    const pm = particlesRef.current;
    if (pm) {
      const cols = [
        new THREE.Color('#C6FF00'),
        new THREE.Color('#FF2E93'),
        new THREE.Color('#22D3EE'),
      ];
      assets.seeds.forEach((s, i) => pm.setColorAt(i, cols[s.hue]));
      if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    }
    const wm = wristbandsRef.current;
    if (wm && assets.wbCoords.length > 0) {
      const cols = [
        new THREE.Color('#8B5CF6'),
        new THREE.Color('#22D3EE'),
        new THREE.Color('#FF2E93'),
      ];
      assets.wbCoords.forEach((p, i) => wm.setColorAt(i, cols[p.c]));
      if (wm.instanceColor) wm.instanceColor.needsUpdate = true;
    }
  }, [assets]);

  // Handle clicking one of the 3 floating 3D portals -> fly camera straight through it!
  useEffect(() => {
    if (kind !== 'main' || !portalTargetVenueId) return;
    const p = MODE_PORTALS.find((m) => m.venueId === portalTargetVenueId);
    if (!p) return;
    tlRef.current?.kill();
    stadiumAudio.playBassDrop(0.75);
    const camState = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: lookTargetRef.current.x,
      ty: lookTargetRef.current.y,
      tz: lookTargetRef.current.z,
      fov: camera instanceof THREE.PerspectiveCamera ? camera.fov : 50,
    };
    const tl = gsap.timeline({
      onComplete: () => {
        clearIntroPortal();
        selectVenue(portalTargetVenueId);
        // Ensure mode intro plays right after flying through the portal
        const targetMode =
          portalTargetVenueId === 'motera-titan-dome'
            ? 'cricket'
            : portalTargetVenueId === 'pulse-live-amphidome'
              ? 'show'
              : 'football';
        useSeatDropStore.getState().playIntro(targetMode);
      },
    });
    tl.to(camState, {
      px: p.x,
      py: 26,
      pz: -18,
      tx: p.x,
      ty: 26,
      tz: -60,
      fov: 76,
      duration: reducedMotion ? 0.15 : 0.65,
      ease: 'expo.in',
      onUpdate: () => {
        camera.position.set(camState.px, camState.py, camState.pz);
        lookTargetRef.current.set(camState.tx, camState.ty, camState.tz);
        camera.lookAt(lookTargetRef.current);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = camState.fov;
          camera.updateProjectionMatrix();
        }
      },
    });
    tlRef.current = tl;
  }, [kind, portalTargetVenueId, camera, reducedMotion, clearIntroPortal, selectVenue]);

  // Build master GSAP timeline for the active 3D intro
  useEffect(() => {
    tlRef.current?.kill();
    stadiumAudio.stopAll();

    const camState = {
      px: 0,
      py: 92,
      pz: 168,
      tx: 0,
      ty: 92,
      tz: 120,
      fov: 50,
    };
    const applyCam = () => {
      camera.position.set(camState.px, camState.py, camState.pz);
      lookTargetRef.current.set(camState.tx, camState.ty, camState.tz);
      camera.lookAt(lookTargetRef.current);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = camState.fov;
        camera.updateProjectionMatrix();
      }
    };

    const tl = gsap.timeline();
    tlRef.current = tl;

    if (reducedMotion) {
      if (kind === 'main') {
        camState.px = 0; camState.py = 62; camState.pz = 112;
        camState.tx = 0; camState.ty = 26; camState.tz = 0; camState.fov = 52;
        applyCam();
        if (blackWallRef.current) blackWallRef.current.opacity = 0;
        if (ticketRef.current) ticketRef.current.visible = false;
        if (portalGroupRef.current) portalGroupRef.current.visible = false;
        if (portalsRowRef.current) portalsRowRef.current.visible = true;
        fxState.current.spinPortals = true;
        setIntroUiState({ introPhaseLabel: 'CHOOSE YOUR MODE', mainIntroPortalsReady: true });
      } else {
        wordRefs.current.forEach((w) => {
          if (w) {
            w.visible = true;
            w.scale.set(34, 10.6, 1);
          }
        });
        tl.to({}, { duration: 1.6, onComplete: () => finishIntro() });
      }
      return () => {
        tl.kill();
      };
    }

    // ---------- MAIN INTRO: "THE DROP" (8.0s) ----------
    if (kind === 'main') {
      camState.px = 0; camState.py = 92; camState.pz = 166;
      camState.tx = 0; camState.ty = 92; camState.tz = 132; camState.fov = 52;
      applyCam();
      setIntroUiState({ introPhaseLabel: 'THE DROP', mainIntroPortalsReady: false });

      if (ticketRef.current) {
        ticketRef.current.visible = true;
        ticketRef.current.position.set(0, 92, 130);
        ticketRef.current.scale.set(0.35, 0.35, 0.35);
        ticketRef.current.rotation.set(0.35, -1.6, 0);
      }
      if (portalGroupRef.current) portalGroupRef.current.visible = false;
      if (portalsRowRef.current) portalsRowRef.current.visible = false;
      if (seatBeaconRef.current) seatBeaconRef.current.visible = false;

      // 0-1s: black + glowing 3D ticket spins toward viewer
      tl.call(() => stadiumAudio.playHeartbeat(1.0), [], 0);
      tl.call(() => stadiumAudio.playHeartbeat(1.15), [], 0.62);
      if (ticketRef.current) {
        tl.to(ticketRef.current.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.92, ease: 'power3.out' }, 0);
        tl.to(ticketRef.current.rotation, { x: 0, y: 0.15, z: 0, duration: 0.92, ease: 'power3.out' }, 0);
      }

      // 1-2s: bursts into particles forming a neon portal
      tl.call(() => {
        stadiumAudio.playTicketRip();
        stadiumAudio.playFloodlightThud(0);
        setIntroUiState({ introPhaseLabel: 'PORTAL OPEN' });
        if (ticketRef.current) ticketRef.current.visible = false;
        if (portalGroupRef.current) {
          portalGroupRef.current.visible = true;
          portalGroupRef.current.scale.set(0.2, 0.2, 0.2);
        }
        fxState.current.particleMode = 1;
        fxState.current.particleT = 0;
      }, [], 1.0);
      tl.to(fxState.current, { particleT: 1, duration: 1.0, ease: 'power2.out' }, 1.0);
      if (portalGroupRef.current) {
        tl.to(portalGroupRef.current.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.85, ease: 'expo.out' }, 1.05);
      }
      if (blackWallRef.current) {
        tl.to(blackWallRef.current, { opacity: 0.0, duration: 0.85, ease: 'power2.inOut' }, 1.45);
      }

      // 2-4s: dive through portal as stadium tiers assemble & seats wave
      tl.call(() => {
        stadiumAudio.playFloodlightThud(1);
        setIntroUiState({ introPhaseLabel: 'ASSEMBLING BOWL' });
      }, [], 2.0);
      tl.call(() => stadiumAudio.playFloodlightThud(2), [], 2.6);
      tl.call(() => stadiumAudio.playFloodlightThud(3), [], 3.1);
      tl.to(
        camState,
        { px: 42, py: 38, pz: 84, tx: 0, ty: 10, tz: 0, fov: 66, duration: 1.15, ease: 'expo.inOut', onUpdate: applyCam },
        2.0,
      );
      tl.to(
        camState,
        { px: 76, py: 42, pz: 46, tx: 0, ty: 12, tz: 0, fov: 52, duration: 0.85, ease: 'power2.out', onUpdate: applyCam },
        3.15,
      );
      tl.call(() => {
        if (portalGroupRef.current) portalGroupRef.current.visible = false;
        fxState.current.particleMode = 0;
      }, [], 2.9);

      // Tier assembly ring lock-ins
      tierRingRefs.current.forEach((m, i) => {
        if (!m) return;
        m.visible = true;
        m.position.y = -20;
        tl.to(m.position, { y: i === 0 ? 4 : i === 1 ? 18 : 34, duration: 0.65, ease: 'expo.out' }, 2.1 + i * 0.35);
      });
      if (waveRingRef.current && waveMatRef.current) {
        waveRingRef.current.visible = true;
        waveRingRef.current.scale.set(8, 8, 1);
        waveMatRef.current.opacity = 0.85;
        tl.to(waveRingRef.current.scale, { x: 112, y: 112, z: 1, duration: 1.5, ease: 'power2.out' }, 2.25);
        tl.to(waveMatRef.current, { opacity: 0, duration: 0.55 }, 3.35);
      }

      // 4-6s: orbit past floodlights + giant 3D word slams on the beat
      tl.to(
        camState,
        { px: -64, py: 46, pz: 58, tx: 0, ty: 14, tz: 0, fov: 50, duration: 2.0, ease: 'power1.inOut', onUpdate: applyCam },
        4.0,
      );
      [
        { t: 4.02, label: 'YOUR SEAT', idx: 0 },
        { t: 4.68, label: 'YOUR VIEW', idx: 1 },
        { t: 5.34, label: 'YOUR MOMENT', idx: 2 },
      ].forEach(({ t, label, idx }) => {
        tl.call(() => {
          stadiumAudio.playWordHit(idx);
          setIntroUiState({ introPhaseLabel: label });
          wordRefs.current.forEach((wm, wi) => {
            if (!wm) return;
            wm.visible = wi === idx;
            if (wi === idx) {
              wm.scale.set(0.2, 0.2, 1);
              gsap.to(wm.scale, { x: 48, y: 15, z: 1, duration: 0.28, ease: 'back.out(1.7)' });
            }
          });
        }, [], t);
      });

      // 6-8s: rapid zoom to one glowing seat, then reveal 3 floating 3D portals
      tl.call(() => {
        wordRefs.current.forEach((wm) => {
          if (wm) wm.visible = false;
        });
        tierRingRefs.current.forEach((m) => {
          if (m) m.visible = false;
        });
        if (seatBeaconRef.current) seatBeaconRef.current.visible = true;
        stadiumAudio.playCrowdRoar(2.4, 0.45);
        setIntroUiState({ introPhaseLabel: 'LOCK IN' });
      }, [], 6.0);
      tl.to(
        camState,
        {
          px: heroSeat[0] * 0.72,
          py: heroSeat[1] + 7,
          pz: heroSeat[2] * 0.72,
          tx: heroSeat[0],
          ty: heroSeat[1],
          tz: heroSeat[2],
          fov: 58,
          duration: 0.85,
          ease: 'expo.out',
          onUpdate: applyCam,
        },
        6.0,
      );
      tl.call(() => {
        if (seatBeaconRef.current) seatBeaconRef.current.visible = false;
        if (portalsRowRef.current) {
          portalsRowRef.current.visible = true;
          portalsRowRef.current.scale.set(0.15, 0.15, 0.15);
          gsap.to(portalsRowRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.75, ease: 'back.out(1.4)' });
        }
        fxState.current.spinPortals = true;
        setIntroUiState({ introPhaseLabel: 'CHOOSE YOUR PORTAL', mainIntroPortalsReady: true });
      }, [], 6.95);
      tl.to(
        camState,
        { px: 0, py: isPortrait ? 38 : 36, pz: isPortrait ? 116 : 82, tx: 0, ty: 24, tz: 0, fov: isPortrait ? 60 : 50, duration: 1.0, ease: 'power3.out', onUpdate: applyCam },
        6.95,
      );
      return () => {
        tl.kill();
      };
    }

    // ---------- CRICKET INTRO (5.0s) ----------
    if (kind === 'cricket') {
      camState.px = 0; camState.py = 2.6; camState.pz = -18;
      camState.tx = 0; camState.ty = 1.4; camState.tz = 10; camState.fov = 56;
      applyCam();
      if (ballRef.current) {
        ballRef.current.visible = true;
        ballRef.current.position.set(0, 1.8, -10.5);
      }
      if (batRef.current) {
        batRef.current.visible = true;
        batRef.current.rotation.set(0.45, 0, -0.3);
      }
      tl.call(() => stadiumAudio.playFloodlightThud(0), [], 0.05);
      if (ballRef.current) {
        tl.to(ballRef.current.position, { z: 9.6, y: 1.05, duration: 1.15, ease: 'power1.in' }, 0);
      }
      tl.to(
        camState,
        { px: 0.6, py: 2.0, pz: 1.5, tx: 0, ty: 1.2, tz: 10.5, fov: 60, duration: 1.15, ease: 'power1.in', onUpdate: applyCam },
        0,
      );
      // Bat impact + slow-motion whip
      tl.call(() => {
        stadiumAudio.playBatCrack();
        setIntroUiState({ introPhaseLabel: 'SIX!' });
        if (impactRingRef.current) {
          impactRingRef.current.visible = true;
          impactRingRef.current.position.set(0, 1.1, 9.6);
          impactRingRef.current.scale.set(0.5, 0.5, 1);
          gsap.to(impactRingRef.current.scale, { x: 16, y: 16, z: 1, duration: 0.7, ease: 'power2.out' });
        }
      }, [], 1.15);
      if (batRef.current) {
        tl.to(batRef.current.rotation, { x: -1.1, z: 0.6, duration: 0.25, ease: 'expo.out' }, 1.12);
      }
      // Follow the SIX into the crowd
      if (ballRef.current) {
        tl.to(ballRef.current.position, { x: 40, y: 42, z: 26, duration: 1.1, ease: 'power2.out' }, 1.3);
        tl.to(ballRef.current.position, { x: 86, y: 24, z: 54, duration: 1.05, ease: 'power1.in' }, 2.4);
      }
      tl.to(
        camState,
        { px: 18, py: 28, pz: 32, tx: 66, ty: 30, tz: 40, fov: 56, duration: 1.9, ease: 'power2.inOut', onUpdate: applyCam },
        1.45,
      );
      // Fireworks + "NIGHT MATCH. LOUD."
      tl.call(() => {
        stadiumAudio.playCrowdRoar(2.4, 0.55);
        stadiumAudio.playWordHit(2);
        fxState.current.particleMode = 2;
        fxState.current.particleT = 0;
        setIntroUiState({ introPhaseLabel: 'NIGHT MATCH. LOUD.' });
        const w = wordRefs.current[0];
        if (w) {
          w.visible = true;
          w.scale.set(0.2, 0.2, 1);
          gsap.to(w.scale, { x: 76, y: 23, z: 1, duration: 0.35, ease: 'back.out(1.6)' });
        }
      }, [], 3.35);
      tl.to(fxState.current, { particleT: 1, duration: 1.6, ease: 'power2.out' }, 3.35);
      tl.to(
        camState,
        { px: 0, py: 132, pz: 215, tx: 0, ty: 12, tz: 0, fov: 48, duration: 1.45, ease: 'power3.out', onUpdate: applyCam },
        3.55,
      );
      tl.call(() => finishIntro(), [], 5.0);
      return () => {
        tl.kill();
      };
    }

    // ---------- FOOTBALL INTRO (5.0s) ----------
    if (kind === 'football') {
      camState.px = 21; camState.py = 2.8; camState.pz = 14;
      camState.tx = 52.5; camState.ty = 1.6; camState.tz = 0; camState.fov = 56;
      applyCam();
      if (ballRef.current) {
        ballRef.current.visible = true;
        ballRef.current.position.set(28, 0.5, 9.5);
      }
      tl.call(() => stadiumAudio.playFloodlightThud(1), [], 0.05);
      // Curling free kick into top corner of right goal
      if (ballRef.current) {
        tl.to(ballRef.current.position, { x: 40, y: 4.4, z: 5.5, duration: 0.78, ease: 'power1.out' }, 0);
        tl.to(ballRef.current.position, { x: 52.9, y: 2.0, z: -1.8, duration: 0.8, ease: 'power1.in' }, 0.78);
      }
      tl.to(
        camState,
        { px: 43, py: 3.1, pz: 4.5, tx: 52.8, ty: 2.0, tz: -1.5, fov: 62, duration: 1.55, ease: 'power2.inOut', onUpdate: applyCam },
        0,
      );
      // Goal net ripple + shockwave lights the stands
      tl.call(() => {
        stadiumAudio.playGoalNetAndWhistle();
        setIntroUiState({ introPhaseLabel: 'GOAL! SHOCKWAVE' });
        fxState.current.particleMode = 3;
        fxState.current.particleT = 0;
        if (waveRingRef.current && waveMatRef.current) {
          waveRingRef.current.visible = true;
          waveRingRef.current.position.set(52.5, 0.4, 0);
          waveRingRef.current.scale.set(2, 2, 1);
          waveMatRef.current.opacity = 0.92;
          gsap.to(waveRingRef.current.scale, { x: 118, y: 118, z: 1, duration: 1.35, ease: 'power2.out' });
          gsap.to(waveMatRef.current, { opacity: 0, duration: 0.5, delay: 0.9 });
        }
        if (impactRingRef.current) {
          impactRingRef.current.visible = true;
          impactRingRef.current.position.set(52.6, 2.0, -1.8);
          impactRingRef.current.rotation.set(0, Math.PI * 0.5, 0);
          impactRingRef.current.scale.set(0.4, 0.4, 1);
          gsap.to(impactRingRef.current.scale, { x: 7, y: 7, z: 1, duration: 0.65, ease: 'power2.out' });
        }
      }, [], 1.62);
      tl.to(fxState.current, { particleT: 1, duration: 1.5, ease: 'power2.out' }, 1.62);
      // Pull out high + "GAME ON."
      tl.to(
        camState,
        { px: 0, py: 96, pz: 158, tx: 0, ty: 8, tz: 0, fov: 48, duration: 2.2, ease: 'power3.inOut', onUpdate: applyCam },
        2.5,
      );
      tl.call(() => {
        stadiumAudio.playCrowdRoar(2.4, 0.52);
        stadiumAudio.playWordHit(2);
        setIntroUiState({ introPhaseLabel: 'GAME ON.' });
        const w = wordRefs.current[0];
        if (w) {
          w.visible = true;
          w.scale.set(0.2, 0.2, 1);
          gsap.to(w.scale, { x: 58, y: 18, z: 1, duration: 0.32, ease: 'back.out(1.6)' });
        }
      }, [], 3.0);
      tl.call(() => finishIntro(), [], 5.0);
      return () => {
        tl.kill();
      };
    }

    // ---------- LIVE SHOWS INTRO (5.0s) ----------
    camState.px = 46; camState.py = 11; camState.pz = 26;
    camState.tx = -52; camState.ty = 8; camState.tz = 0; camState.fov = 58;
    applyCam();
    if (risingStageRef.current) risingStageRef.current.position.y = -15;
    if (lasersRef.current) lasersRef.current.visible = false;

    tl.call(() => {
      stadiumAudio.playCountdownBeat(3);
      setIntroUiState({ introPhaseLabel: '3 • WRISTBANDS LIVE' });
    }, [], 0.05);
    tl.to(fxState.current, { wristbandWave: 1, duration: 1.45, ease: 'power2.inOut' }, 0.05);
    tl.call(() => {
      stadiumAudio.playCountdownBeat(2);
      setIntroUiState({ introPhaseLabel: '2 • STAGE RISING' });
    }, [], 0.72);
    if (risingStageRef.current) {
      tl.to(risingStageRef.current.position, { y: 0, duration: 1.3, ease: 'power3.out' }, 0.72);
    }
    tl.call(() => {
      stadiumAudio.playCountdownBeat(1);
      setIntroUiState({ introPhaseLabel: '1 • GET READY' });
    }, [], 1.4);
    tl.call(() => {
      stadiumAudio.playBassDrop(1.7);
      setIntroUiState({ introPhaseLabel: 'DROP IS LIVE.' });
      if (lasersRef.current) lasersRef.current.visible = true;
      fxState.current.laserSpread = 1;
      fxState.current.particleMode = 4;
      fxState.current.particleT = 0;
      const w = wordRefs.current[0];
      if (w) {
        w.visible = true;
        w.scale.set(0.2, 0.2, 1);
        gsap.to(w.scale, { x: 46, y: 14, z: 1, duration: 0.34, ease: 'back.out(1.7)' });
      }
    }, [], 2.1);
    tl.to(fxState.current, { particleT: 1, duration: 2.0, ease: 'power2.out' }, 2.1);
    tl.to(
      camState,
      { px: -4, py: 10.5, pz: 0, tx: -52, ty: 11.5, tz: 0, fov: isPortrait ? 66 : 58, duration: 2.6, ease: 'power3.inOut', onUpdate: applyCam },
      2.1,
    );
    tl.call(() => finishIntro(), [], 5.0);
    return () => {
      tl.kill();
    };
  }, [kind, isPortrait, reducedMotion, camera, heroSeat, setIntroUiState, finishIntro]);

  // Smooth per-frame instanced particles, wristbands, portals, laser fan
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (ticketRef.current?.visible) {
      ticketRef.current.rotation.z = Math.sin(t * 2.5) * 0.06;
    }
    if (portalGroupRef.current?.visible) {
      portalGroupRef.current.rotation.z += dt * 1.4;
    }
    if (portalsRowRef.current?.visible && fxState.current.spinPortals) {
      portalsRowRef.current.children.forEach((child, i) => {
        const ring = child.children[0];
        if (ring) ring.rotation.z += dt * (i === 1 ? -1.1 : 1.1);
      });
    }
    if (lasersRef.current?.visible && fxState.current.laserSpread > 0) {
      lasersRef.current.children.forEach((beam, i) => {
        beam.rotation.z = Math.sin(t * 1.3 + i * 0.8) * 0.38 + (i - 2.5) * 0.14;
      });
    }

    const wb = wristbandsRef.current;
    if (wb && assets.wbCoords.length > 0) {
      const wave = fxState.current.wristbandWave;
      for (let i = 0; i < assets.wbCoords.length; i++) {
        const p = assets.wbCoords[i];
        const on = Math.max(0, Math.min(1, (wave - p.d * 0.72) * 3.5));
        const pulse = on * (0.75 + 0.35 * Math.sin(t * 3.5 + i * 0.4));
        dummy.position.set(p.x, 1.4 + on * 0.6, p.z);
        dummy.scale.setScalar(0.15 + pulse * 0.85);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        wb.setMatrixAt(i, dummy.matrix);
      }
      wb.instanceMatrix.needsUpdate = true;
    }

    const pm = particlesRef.current;
    if (pm) {
      const mode = fxState.current.particleMode;
      const pt = fxState.current.particleT;
      if (mode === 0) {
        pm.visible = false;
      } else {
        pm.visible = true;
        for (let i = 0; i < assets.seeds.length; i++) {
          const s = assets.seeds[i];
          if (mode === 1) {
            // Ticket burst -> swirl into neon portal ring around [0, 92, 130]
            const swirl = Math.min(1, pt * 1.35);
            const ang = s.ang + pt * 5.2;
            const bx = s.vx * pt * 0.7;
            const by = 92 + s.vy * pt * 0.5;
            const bz = 130 + s.vz * pt * 0.3;
            const rx = Math.cos(ang) * s.rad;
            const ry = 92 + Math.sin(ang) * s.rad;
            dummy.position.set(
              bx + (rx - bx) * swirl,
              by + (ry - by) * swirl,
              bz + (130 - bz) * swirl,
            );
            dummy.scale.setScalar(Math.max(0.1, (1 - pt * 0.35) * 1.1));
          } else if (mode === 2) {
            // Cricket fireworks burst over mega-dome
            const originX = (i % 3 - 1) * 58;
            const originZ = (i % 2 === 0 ? -1 : 1) * 44;
            dummy.position.set(
              originX + s.vx * pt * 0.9,
              52 + s.vy * pt * 0.75 - pt * pt * 14,
              originZ + s.vz * pt * 0.9,
            );
            dummy.scale.setScalar(Math.max(0.05, (1 - pt) * 1.45));
          } else if (mode === 3) {
            // Football goal net spark burst at [52.6, 2.0, -1.8]
            dummy.position.set(
              52.6 - Math.abs(s.vx) * pt * 0.55,
              2.2 + Math.abs(s.vy) * pt * 0.4 - pt * pt * 10,
              -1.8 + s.vz * pt * 0.7,
            );
            dummy.scale.setScalar(Math.max(0.05, (1 - pt) * 1.15));
          } else {
            // Live Show overhead burst over pit
            dummy.position.set(
              -12 + s.vx * pt * 1.35,
              18 + Math.abs(s.vy) * pt * 0.85,
              s.vz * pt * 1.1,
            );
            dummy.scale.setScalar(Math.max(0.05, (1 - pt * 0.8) * 1.3));
          }
          dummy.rotation.set(t * 2 + s.phase, t * 1.5, 0);
          dummy.updateMatrix();
          pm.setMatrixAt(i, dummy.matrix);
        }
        pm.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const handlePortalClick = (venueId: VenueId) => {
    stadiumAudio.playUiClick();
    useSeatDropStore.getState().selectIntroPortal(venueId);
  };

  return (
    <group name="cinematic-intro-3d">
      {/* Main Intro: Black curtain fading cleanly into bowl */}
      {kind === 'main' && (
        <mesh position={[0, 92, 134]}>
          <planeGeometry args={[180, 120]} />
          <meshBasicMaterial
            ref={blackWallRef}
            color="#07060D"
            transparent
            opacity={1}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Main Intro: Glowing 3D Ticket spinning toward viewer */}
      {kind === 'main' && assets.ticketTex && (
        <mesh ref={ticketRef} position={[0, 92, 130]}>
          <boxGeometry args={[16, 8, 0.45]} />
          <meshBasicMaterial map={assets.ticketTex} toneMapped={false} />
        </mesh>
      )}

      {/* Main Intro: Neon Vortex Portal Rings */}
      {kind === 'main' && (
        <group ref={portalGroupRef} position={[0, 92, 130]} visible={false}>
          <mesh geometry={assets.ringGeo} scale={[12, 12, 1]}>
            <meshBasicMaterial color="#C6FF00" toneMapped={false} />
          </mesh>
          <mesh geometry={assets.ringGeo} scale={[14.5, 14.5, 1]}>
            <meshBasicMaterial color="#FF2E93" toneMapped={false} />
          </mesh>
          <mesh geometry={assets.ringGeo} scale={[17, 17, 1]}>
            <meshBasicMaterial color="#8B5CF6" toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* Main Intro: Tier-assembly glowing rings */}
      {kind === 'main' &&
        [
          { rx: 69, rz: 48, color: '#22D3EE' },
          { rx: 84, rz: 63, color: '#8B5CF6' },
          { rx: 98, rz: 76, color: '#C6FF00' },
        ].map((tr, i) => (
          <mesh
            key={tr.color}
            ref={(el) => {
              tierRingRefs.current[i] = el;
            }}
            visible={false}
            rotation={[Math.PI * 0.5, 0, 0]}
            scale={[tr.rx, tr.rz, 1]}
          >
            <torusGeometry args={[1, 0.015, 6, 48]} />
            <meshBasicMaterial color={tr.color} toneMapped={false} />
          </mesh>
        ))}

      {/* Expanding Seat-Wave / Goal Shockwave Ring */}
      {(kind === 'main' || kind === 'football') && (
        <mesh
          ref={waveRingRef}
          visible={false}
          position={[0, 1.8, 0]}
          rotation={[-Math.PI * 0.5, 0, 0]}
        >
          <ringGeometry args={[0.85, 1.0, 48]} />
          <meshBasicMaterial
            ref={waveMatRef}
            color="#C6FF00"
            side={THREE.DoubleSide}
            transparent
            opacity={0}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Main Intro: Single glowing Hero Seat Beacon */}
      {kind === 'main' && (
        <group ref={seatBeaconRef} position={heroSeat} visible={false}>
          <mesh>
            <octahedronGeometry args={[1.3, 0]} />
            <meshBasicMaterial color="#C6FF00" toneMapped={false} />
          </mesh>
          <mesh position={[0, 18, 0]}>
            <cylinderGeometry args={[0.2, 1.4, 36, 10, 1, true]} />
            <meshBasicMaterial
              color="#FF2E93"
              transparent
              opacity={0.42}
              side={THREE.DoubleSide}
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Main Intro: Three Floating Interactive 3D Mode Portals */}
      {kind === 'main' && (
        <group ref={portalsRowRef} position={[0, 26, 0]} visible={false}>
          {MODE_PORTALS.map((p, idx) => (
            <group
              key={p.venueId}
              position={[isPortrait ? p.x * 0.62 : p.x, 0, 0]}
              scale={isPortrait ? 0.68 : 1}
              onClick={(e) => {
                e.stopPropagation();
                handlePortalClick(p.venueId);
              }}
            >
              <mesh geometry={assets.ringGeo} scale={[8.8, 8.8, 1]}>
                <meshBasicMaterial color={p.color} toneMapped={false} />
              </mesh>
              <mesh geometry={assets.planeGeo} scale={[14, 5.2, 1]} position={[0, 0, 0.2]}>
                <meshBasicMaterial
                  map={assets.portalLabels[idx]}
                  transparent
                  depthTest={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Giant 3D Beat Word Planes */}
      {assets.wordTexes.map((tex, idx) => (
        <mesh
          key={`word-${idx}`}
          ref={(el) => {
            wordRefs.current[idx] = el;
          }}
          visible={false}
          position={
            kind === 'cricket'
              ? [34, 42, 22]
              : kind === 'show'
                ? [-44, 18.5, 0]
                : [0, 32, 0]
          }
          rotation={kind === 'show' ? [0, Math.PI * 0.5, 0] : [0, 0, 0]}
          renderOrder={10}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={tex}
            transparent
            depthTest={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Cricket & Football flying ball */}
      {(kind === 'cricket' || kind === 'football') && (
        <mesh ref={ballRef} geometry={assets.sphereGeo} visible={false}>
          <meshBasicMaterial
            color={kind === 'cricket' ? '#FF2E93' : '#FFFFFF'}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Cricket Bat */}
      {kind === 'cricket' && (
        <mesh ref={batRef} position={[0.45, 0.9, 9.8]} visible={false}>
          <boxGeometry args={[0.32, 2.1, 0.14]} />
          <meshBasicMaterial color="#FDE68A" toneMapped={false} />
        </mesh>
      )}

      {/* Cricket & Football Impact Ripple Ring */}
      {(kind === 'cricket' || kind === 'football') && (
        <mesh ref={impactRingRef} visible={false}>
          <ringGeometry args={[0.65, 1.0, 28]} />
          <meshBasicMaterial
            color={kind === 'cricket' ? '#C6FF00' : '#22D3EE'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Live Shows: Rising Glowing Stage Monolith + Sweeping Lasers + Wristband Wave */}
      {kind === 'show' && (
        <>
          <group ref={risingStageRef}>
            <mesh position={[-52, 8.5, 0]}>
              <boxGeometry args={[2.5, 17, 46]} />
              <meshBasicMaterial color="#FF2E93" transparent opacity={0.42} toneMapped={false} />
            </mesh>
            <mesh position={[-44, 1.6, 0]}>
              <boxGeometry args={[16, 3.2, 48]} />
              <meshBasicMaterial color="#1F123A" />
            </mesh>
          </group>

          <group ref={lasersRef} position={[-52, 18, 0]} visible={false}>
            {[-20, -12, -4, 4, 12, 20].map((zOff, i) => (
              <mesh
                key={zOff}
                geometry={assets.coneGeo}
                position={[0, 0, zOff]}
                rotation={[0, 0, Math.PI * 0.5]}
              >
                <meshBasicMaterial
                  color={i % 3 === 0 ? '#C6FF00' : i % 3 === 1 ? '#22D3EE' : '#FF2E93'}
                  transparent
                  opacity={0.22}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>

          <instancedMesh
            ref={wristbandsRef}
            args={[assets.wGeo, assets.wMat, Math.max(1, assets.wbCoords.length)]}
            frustumCulled={false}
          />
        </>
      )}

      {/* Shared Instanced Particle Pool (single draw call!) */}
      <instancedMesh
        ref={particlesRef}
        args={[assets.pGeo, assets.pMat, particleCount]}
        frustumCulled={false}
      />
    </group>
  );
}
