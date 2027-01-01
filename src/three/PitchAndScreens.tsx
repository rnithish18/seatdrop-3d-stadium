import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { PITCH, ROOF, TIERS } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { useSeatDropStore } from '../store/useSeatDropStore';
import {
  buildSuperellipseRingGeometry,
  buildSuperellipseWallGeometry,
} from './geometryBuilders';
import {
  createPitchTexture,
  createRibbonTexture,
  createScoreboardTexture,
} from './proceduralTextures';
import { useSafeGpuDispose } from '../utils/dispose';

function GoalFrame({ x }: { x: number }) {
  const dir = x > 0 ? 1 : -1;
  const hw = PITCH.goalWidth * 0.5;
  const h = PITCH.goalHeight;
  const d = PITCH.goalDepth;
  const postR = 0.08;

  return (
    <group position={[x, 0, 0]}>
      {/* Posts */}
      <mesh position={[0, h * 0.5, -hw]}>
        <cylinderGeometry args={[postR, postR, h, 6]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, h * 0.5, hw]}>
        <cylinderGeometry args={[postR, postR, h, 6]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.4} />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0, h, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
        <cylinderGeometry args={[postR, postR, PITCH.goalWidth + postR * 2, 6]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.4} />
      </mesh>
      {/* Semi-transparent net box */}
      <mesh position={[dir * d * 0.5, h * 0.5, 0]}>
        <boxGeometry args={[d, h, PITCH.goalWidth]} />
        <meshBasicMaterial
          color="#E2E8F0"
          wireframe
          transparent
          opacity={0.28}
        />
      </mesh>
    </group>
  );
}

export function PitchAndScreens() {
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const goalMode = useSeatDropStore((s) => s.goalMode);
  const preset = LIGHTING_PRESETS[timeOfDay];
  const scoreMatRef = useRef<MeshStandardMaterial>(null);
  const rib2Ref = useRef<MeshStandardMaterial>(null);
  const pitchRibRef = useRef<MeshBasicMaterial>(null);

  const { pitchTex, scoreTex, ribbonTex } = useMemo(() => {
    return {
      pitchTex: createPitchTexture(),
      scoreTex: createScoreboardTexture(),
      ribbonTex: createRibbonTexture(),
    };
  }, []);

  const geos = useMemo(() => {
    const bowlFloor = buildSuperellipseRingGeometry(0.1, 0.1, 66.2, 45.2, -0.06, -0.06, 96);
    const tier2Ribbon = buildSuperellipseWallGeometry(
      TIERS[1].startRx - 0.56,
      TIERS[1].startRz - 0.56,
      TIERS[1].startY - 1.05,
      TIERS[1].startRx - 0.56,
      TIERS[1].startRz - 0.56,
      TIERS[1].startY - 0.12,
      96,
      true,
      3,
    );
    const tier3Ribbon = buildSuperellipseWallGeometry(
      TIERS[2].startRx - 0.58,
      TIERS[2].startRz - 0.58,
      TIERS[2].startY - 1.05,
      TIERS[2].startRx - 0.58,
      TIERS[2].startRz - 0.58,
      TIERS[2].startY - 0.12,
      96,
      true,
      3,
    );
    const pitchRibbon = buildSuperellipseWallGeometry(
      65.2,
      44.2,
      0.08,
      65.2,
      44.2,
      1.05,
      96,
      true,
      4,
    );
    return { bowlFloor, tier2Ribbon, tier3Ribbon, pitchRibbon };
  }, []);

  useEffect(() => {
    pitchTex.needsUpdate = true;
    scoreTex.needsUpdate = true;
    ribbonTex.needsUpdate = true;
  }, [pitchTex, scoreTex, ribbonTex]);

  useSafeGpuDispose([
    pitchTex,
    scoreTex,
    ribbonTex,
    geos.bowlFloor,
    geos.tier2Ribbon,
    geos.tier3Ribbon,
    geos.pitchRibbon,
  ]);

  // Smooth LED ticker scrolling + Goal Mode flash
  useFrame(({ clock }, delta) => {
    ribbonTex.offset.x = (ribbonTex.offset.x + Math.min(delta, 0.05) * (goalMode ? 0.14 : 0.025)) % 1;
    const pulse = goalMode ? 1.4 + 0.9 * Math.abs(Math.sin(clock.elapsedTime * 11)) : 1.0;
    if (scoreMatRef.current) {
      scoreMatRef.current.emissiveIntensity = (timeOfDay === 'day' ? 0.6 : 1.15) * pulse;
    }
    if (rib2Ref.current) {
      const base = timeOfDay === 'day' ? 0.55 : timeOfDay === 'golden' ? 1.0 : 1.45;
      rib2Ref.current.emissiveIntensity = base * pulse;
    }
    if (pitchRibRef.current) {
      pitchRibRef.current.color.set(
        goalMode && Math.floor(clock.elapsedTime * 8) % 2 === 0 ? '#C6FF00' : '#FFFFFF',
      );
    }
  });

  const ledBoost = timeOfDay === 'day' ? 0.55 : timeOfDay === 'golden' ? 1.0 : 1.45;

  return (
    <group name="pitch-and-screens">
      {/* Dark concrete base floor filling the entire inner bowl apron */}
      <mesh geometry={geos.bowlFloor}>
        <meshStandardMaterial color="#0C1714" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Main FIFA Football Pitch (105x68m + apron pad inside 117x78m plane) */}
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[117, 78]} />
        <meshStandardMaterial
          map={pitchTex}
          roughness={0.82}
          metalness={0.06}
          emissive="#123C24"
          emissiveMap={pitchTex}
          emissiveIntensity={timeOfDay === 'day' ? 0.08 : 0.25 * preset.pitchBoost}
        />
      </mesh>

      {/* Goals */}
      <GoalFrame x={-PITCH.length * 0.5} />
      <GoalFrame x={PITCH.length * 0.5} />

      {/* Team Dugouts on North sideline */}
      {[-12, 12].map((dx, i) => (
        <mesh key={`dugout-${i}`} position={[dx, 1.05, -39.5]}>
          <boxGeometry args={[11.5, 2.1, 2.6]} />
          <meshStandardMaterial
            color={i === 0 ? '#8B5CF6' : '#FF2E93'}
            transparent
            opacity={0.48}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>
      ))}

      {/* 360° Perimeter & Tier LED Fascia Ribbons */}
      <mesh geometry={geos.pitchRibbon}>
        <meshBasicMaterial ref={pitchRibRef} map={ribbonTex} color="#FFFFFF" />
      </mesh>
      <mesh geometry={geos.tier2Ribbon}>
        <meshStandardMaterial
          ref={rib2Ref}
          map={ribbonTex}
          emissiveMap={ribbonTex}
          emissive="#FFFFFF"
          emissiveIntensity={ledBoost}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={geos.tier3Ribbon}>
        <meshStandardMaterial
          map={ribbonTex}
          emissiveMap={ribbonTex}
          emissive="#FFFFFF"
          emissiveIntensity={ledBoost * 0.9}
          toneMapped={false}
        />
      </mesh>

      {/* Two Giant Suspended LED Scoreboards behind East & West Goals */}
      {([
        { x: ROOF.innerRx - 3.5, rotY: -Math.PI * 0.5 },
        { x: -(ROOF.innerRx - 3.5), rotY: Math.PI * 0.5 },
      ] as const).map((cfg, i) => (
        <group
          key={`jumbotron-${i}`}
          position={[cfg.x, 42.5, 0]}
          rotation={[0, cfg.rotY, 0]}
        >
          {/* Steel chassis housing */}
          <mesh position={[0, 0, -0.8]}>
            <boxGeometry args={[28.5, 13.8, 1.4]} />
            <meshStandardMaterial color="#100D1B" roughness={0.5} metalness={0.7} />
          </mesh>
          {/* Neon frame bezel */}
          <mesh position={[0, 6.95, 0]}>
            <boxGeometry args={[28.8, 0.35, 0.35]} />
            <meshStandardMaterial
              color="#C6FF00"
              emissive="#C6FF00"
              emissiveIntensity={ledBoost * 1.4}
              toneMapped={false}
            />
          </mesh>
          {/* Hanger cables to roof */}
          {[-11, 11].map((hx) => (
            <mesh key={`hanger-${hx}`} position={[hx, 8.6, -0.6]}>
              <boxGeometry args={[0.35, 4.4, 0.35]} />
              <meshStandardMaterial color="#27223B" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
          {/* LED Display */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[26.8, 12.6]} />
            <meshStandardMaterial
              ref={i === 0 ? scoreMatRef : undefined}
              map={scoreTex}
              emissiveMap={scoreTex}
              emissive="#FFFFFF"
              emissiveIntensity={
                (timeOfDay === 'day' ? 0.6 : 1.15) * (goalMode ? 1.5 : 1.0)
              }
              roughness={0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
