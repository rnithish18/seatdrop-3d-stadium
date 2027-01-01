import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOF, TIERS, VIP_RING, sampleSuperellipse } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { getVenueById } from '../data/venues';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
import {
  buildSuperellipseRingGeometry,
  buildSuperellipseWallGeometry,
  buildTierAislesGeometry,
  buildTierConcreteGeometry,
} from './geometryBuilders';
import { createVipGlassTexture } from './proceduralTextures';
import { useSafeGpuDispose } from '../utils/dispose';

export function StadiumStructure() {
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const goalMode = useSeatDropStore((s) => s.goalMode);
  const derbyMode = useSeatDropStore((s) => s.derbyMode);
  const xrayMode = useSeatDropStore((s) => s.xrayMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const venue = getVenueById(activeVenueId);
  const reducedMotion = useReducedMotion();
  const preset = LIGHTING_PRESETS[timeOfDay];

  const ribsRef = useRef<THREE.InstancedMesh>(null);
  const vipMullionRef = useRef<THREE.InstancedMesh>(null);
  const haloMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const outerGlowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bandLowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bandHighMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const goalColors = useMemo(
    () => [
      new THREE.Color('#C6FF00'),
      new THREE.Color('#FF2E93'),
      new THREE.Color('#22D3EE'),
      new THREE.Color('#8B5CF6'),
    ],
    [],
  );

  const geometries = useMemo(() => {
    const tierConcretes = TIERS.map((t) => buildTierConcreteGeometry(t, 96));
    const tierAisles = TIERS.map((t) => buildTierAislesGeometry(t));

    // Pitchside barrier wall surrounding the field
    const pitWall = buildSuperellipseWallGeometry(65.6, 44.6, 0, 65.6, 44.6, 1.55, 96, true);

    // VIP ring floor, ceiling, glowing curved glass facade, balcony rail
    const vipFloor = buildSuperellipseRingGeometry(
      VIP_RING.innerRx,
      VIP_RING.innerRz,
      VIP_RING.outerRx,
      VIP_RING.outerRz,
      VIP_RING.floorY,
      VIP_RING.floorY,
      96,
    );
    const vipGlass = buildSuperellipseWallGeometry(
      VIP_RING.innerRx + 1.2,
      VIP_RING.innerRz + 1.2,
      VIP_RING.floorY,
      VIP_RING.innerRx + 1.2,
      VIP_RING.innerRz + 1.2,
      VIP_RING.ceilY,
      96,
      true,
      1,
    );
    const vipRail = buildSuperellipseWallGeometry(
      VIP_RING.innerRx - 0.1,
      VIP_RING.innerRz - 0.1,
      VIP_RING.floorY,
      VIP_RING.innerRx - 0.1,
      VIP_RING.innerRz - 0.1,
      VIP_RING.floorY + 1.05,
      96,
      true,
    );

    // Outer stadium facade bowl & horizontal glowing trim bands
    const outerShell = buildSuperellipseWallGeometry(
      ROOF.facadeRx - 2.5,
      ROOF.facadeRz - 2.5,
      0,
      ROOF.outerRx - 1.5,
      ROOF.outerRz - 1.5,
      ROOF.outerY,
      96,
      false,
    );
    const outerBandLow = buildSuperellipseWallGeometry(
      ROOF.facadeRx - 1.4,
      ROOF.facadeRz - 1.4,
      15.2,
      ROOF.facadeRx - 1.2,
      ROOF.facadeRz - 1.2,
      16.2,
      96,
      false,
    );
    const outerBandHigh = buildSuperellipseWallGeometry(
      ROOF.outerRx - 2.6,
      ROOF.outerRz - 2.6,
      36.2,
      ROOF.outerRx - 2.3,
      ROOF.outerRz - 2.3,
      37.4,
      96,
      false,
    );

    // Roof main canopy (top + underside)
    const roofTop = buildSuperellipseRingGeometry(
      ROOF.innerRx,
      ROOF.innerRz,
      ROOF.outerRx,
      ROOF.outerRz,
      ROOF.innerY,
      ROOF.outerY,
      96,
    );
    const roofOuterEdge = buildSuperellipseWallGeometry(
      ROOF.outerRx,
      ROOF.outerRz,
      ROOF.outerY - 2.2,
      ROOF.outerRx,
      ROOF.outerRz,
      ROOF.outerY,
      96,
      false,
    );
    // Luminous inner roof halo ring
    const roofHalo = buildSuperellipseWallGeometry(
      ROOF.innerRx,
      ROOF.innerRz,
      ROOF.innerY - 1.05,
      ROOF.innerRx,
      ROOF.innerRz,
      ROOF.innerY + 0.35,
      96,
      true,
    );
    const roofHaloOuter = buildSuperellipseWallGeometry(
      ROOF.innerRx - 0.15,
      ROOF.innerRz - 0.15,
      ROOF.innerY - 1.05,
      ROOF.innerRx + 1.4,
      ROOF.innerRz + 1.4,
      ROOF.innerY - 1.05,
      96,
      false,
    );
    // Secondary pink accent ring on outer roofline
    const roofOuterGlow = buildSuperellipseWallGeometry(
      ROOF.outerRx + 0.12,
      ROOF.outerRz + 0.12,
      ROOF.outerY - 1.3,
      ROOF.outerRx + 0.12,
      ROOF.outerRz + 0.12,
      ROOF.outerY - 0.45,
      96,
      false,
    );

    const ribGeo = new THREE.BoxGeometry(1.65, ROOF.outerY - 0.4, 4.2);
    const mullionGeo = new THREE.BoxGeometry(0.45, VIP_RING.ceilY - VIP_RING.floorY, 0.55);

    return {
      tierConcretes,
      tierAisles,
      pitWall,
      vipFloor,
      vipGlass,
      vipRail,
      outerShell,
      outerBandLow,
      outerBandHigh,
      roofTop,
      roofOuterEdge,
      roofHalo,
      roofHaloOuter,
      roofOuterGlow,
      ribGeo,
      mullionGeo,
    };
  }, []);

  const vipTexture = useMemo(() => createVipGlassTexture(), []);

  useEffect(() => {
    vipTexture.needsUpdate = true;
  }, [vipTexture]);

  useSafeGpuDispose([
    vipTexture,
    ...geometries.tierConcretes,
    ...geometries.tierAisles,
    geometries.pitWall,
    geometries.vipFloor,
    geometries.vipGlass,
    geometries.vipRail,
    geometries.outerShell,
    geometries.outerBandLow,
    geometries.outerBandHigh,
    geometries.roofTop,
    geometries.roofOuterEdge,
    geometries.roofHalo,
    geometries.roofHaloOuter,
    geometries.roofOuterGlow,
    geometries.ribGeo,
    geometries.mullionGeo,
  ]);

  // Populate architectural exterior ribs & VIP suite dividers
  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (ribsRef.current) {
      for (let i = 0; i < ROOF.ribCount; i++) {
        const angle = (i / ROOF.ribCount) * Math.PI * 2;
        const p = sampleSuperellipse(angle, ROOF.facadeRx - 0.3, ROOF.facadeRz - 0.3);
        dummy.position.set(p.x, ROOF.outerY * 0.49, p.z);
        dummy.rotation.set(0, Math.atan2(p.nx, p.nz), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribsRef.current.setMatrixAt(i, dummy.matrix);
      }
      ribsRef.current.instanceMatrix.needsUpdate = true;
      ribsRef.current.computeBoundingSphere();
    }

    if (vipMullionRef.current) {
      for (let i = 0; i < VIP_RING.suiteCount; i++) {
        const angle = (i / VIP_RING.suiteCount) * Math.PI * 2;
        const p = sampleSuperellipse(angle, VIP_RING.innerRx + 1.0, VIP_RING.innerRz + 1.0);
        dummy.position.set(p.x, (VIP_RING.floorY + VIP_RING.ceilY) * 0.5, p.z);
        dummy.rotation.set(0, Math.atan2(p.nx, p.nz), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        vipMullionRef.current.setMatrixAt(i, dummy.matrix);
      }
      vipMullionRef.current.instanceMatrix.needsUpdate = true;
      vipMullionRef.current.computeBoundingSphere();
    }
  }, []);

  const ringColor = derbyMode
    ? venue.accentPrimary
    : timeOfDay === 'day'
      ? '#A78BFA'
      : '#C6FF00';
  const outerAccentColor = derbyMode ? venue.accentSecondary : '#FF2E93';
  const ringIntensity = preset.ringEmissive;

  // Goal Mode light show (capped <= 2 Hz) + calm ambient stadium breathing light (~5.5s cycle)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!goalMode) {
      if (!reducedMotion && haloMatRef.current) {
        haloMatRef.current.emissiveIntensity = ringIntensity * (0.9 + 0.1 * Math.sin(t * 1.15));
      }
      return;
    }
    const idx = reducedMotion ? 0 : Math.floor(t * 2.0) % goalColors.length;
    const nextIdx = (idx + 1) % goalColors.length;
    const col = goalColors[idx];
    const col2 = goalColors[nextIdx];
    const boost = reducedMotion ? ringIntensity * 1.35 : ringIntensity * (1.2 + 0.4 * Math.sin(t * 6.0));

    if (haloMatRef.current) {
      haloMatRef.current.color.copy(col);
      haloMatRef.current.emissive.copy(col);
      haloMatRef.current.emissiveIntensity = boost;
    }
    if (outerGlowMatRef.current) {
      outerGlowMatRef.current.color.copy(col2);
      outerGlowMatRef.current.emissive.copy(col2);
      outerGlowMatRef.current.emissiveIntensity = boost * 0.9;
    }
    if (bandLowMatRef.current) {
      bandLowMatRef.current.color.copy(col);
      bandLowMatRef.current.emissive.copy(col);
      bandLowMatRef.current.emissiveIntensity = boost;
    }
    if (bandHighMatRef.current) {
      bandHighMatRef.current.color.copy(col2);
      bandHighMatRef.current.emissive.copy(col2);
      bandHighMatRef.current.emissiveIntensity = boost;
    }
  });

  // Restore theme colors cleanly when Goal Mode turns off
  useEffect(() => {
    if (goalMode) return;
    if (haloMatRef.current) {
      haloMatRef.current.color.set(ringColor);
      haloMatRef.current.emissive.set(ringColor);
      haloMatRef.current.emissiveIntensity = ringIntensity;
    }
    if (outerGlowMatRef.current) {
      outerGlowMatRef.current.color.set(outerAccentColor);
      outerGlowMatRef.current.emissive.set(outerAccentColor);
      outerGlowMatRef.current.emissiveIntensity = ringIntensity * 0.72;
    }
    if (bandLowMatRef.current) {
      bandLowMatRef.current.color.set(derbyMode ? venue.accentPrimary : '#8B5CF6');
      bandLowMatRef.current.emissive.set(derbyMode ? venue.accentPrimary : '#8B5CF6');
      bandLowMatRef.current.emissiveIntensity = timeOfDay === 'day' ? 0.25 : 2.1;
    }
    if (bandHighMatRef.current) {
      bandHighMatRef.current.color.set(outerAccentColor);
      bandHighMatRef.current.emissive.set(outerAccentColor);
      bandHighMatRef.current.emissiveIntensity = timeOfDay === 'day' ? 0.25 : 1.9;
    }
  }, [goalMode, ringColor, outerAccentColor, derbyMode, venue.accentPrimary, ringIntensity, timeOfDay]);

  return (
    <group name="stadium-structure">
      {/* Concrete tiers & radial aisles */}
      {geometries.tierConcretes.map((geo, idx) => (
        <mesh key={`tier-conc-${idx}`} geometry={geo} receiveShadow={false}>
          <meshStandardMaterial
            color={idx === 0 ? '#1A1728' : idx === 1 ? '#1E1A30' : '#191627'}
            roughness={0.88}
            metalness={0.12}
          />
        </mesh>
      ))}
      {geometries.tierAisles.map((geo, idx) => (
        <mesh key={`tier-aisle-${idx}`} geometry={geo}>
          <meshStandardMaterial
            color="#2E2942"
            roughness={0.82}
            metalness={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Inner pitchside concrete wall */}
      <mesh geometry={geometries.pitWall}>
        <meshStandardMaterial color="#141122" roughness={0.78} metalness={0.22} />
      </mesh>

      {/* VIP Skybox Ring */}
      <mesh geometry={geometries.vipFloor}>
        <meshStandardMaterial color="#211D34" roughness={0.68} metalness={0.35} />
      </mesh>
      <mesh geometry={geometries.vipGlass}>
        <meshStandardMaterial
          map={vipTexture}
          emissiveMap={vipTexture}
          emissive="#D9B8FF"
          emissiveIntensity={timeOfDay === 'day' ? 0.3 : 1.05}
          roughness={0.2}
          metalness={0.65}
        />
      </mesh>
      <mesh geometry={geometries.vipRail}>
        <meshStandardMaterial
          color="#5F567E"
          roughness={0.3}
          metalness={0.7}
          transparent
          opacity={0.45}
        />
      </mesh>
      <instancedMesh
        ref={vipMullionRef}
        args={[geometries.mullionGeo, undefined, VIP_RING.suiteCount]}
      >
        <meshStandardMaterial color="#0E0B1A" roughness={0.5} metalness={0.65} />
      </instancedMesh>

      {/* Exterior Shell & Sculptural Vertical Fins */}
      <mesh geometry={geometries.outerShell}>
        <meshStandardMaterial
          color={xrayMode ? '#22D3EE' : '#231D3D'}
          roughness={0.58}
          metalness={0.42}
          transparent={xrayMode}
          opacity={xrayMode ? 0.16 : 1}
          wireframe={xrayMode}
        />
      </mesh>
      <mesh geometry={geometries.outerBandLow}>
        <meshStandardMaterial
          ref={bandLowMatRef}
          color="#8B5CF6"
          emissive="#8B5CF6"
          emissiveIntensity={timeOfDay === 'day' ? 0.25 : 2.1}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={geometries.outerBandHigh}>
        <meshStandardMaterial
          ref={bandHighMatRef}
          color="#FF2E93"
          emissive="#FF2E93"
          emissiveIntensity={timeOfDay === 'day' ? 0.25 : 1.9}
          toneMapped={false}
        />
      </mesh>
      <instancedMesh ref={ribsRef} args={[geometries.ribGeo, undefined, ROOF.ribCount]}>
        <meshStandardMaterial color="#342C58" roughness={0.48} metalness={0.52} />
      </instancedMesh>

      {/* Floating Roof Canopy (DoubleSide so visible from above AND from inside upper seats) */}
      <mesh geometry={geometries.roofTop}>
        <meshStandardMaterial
          color={xrayMode ? '#8B5CF6' : '#211C38'}
          roughness={0.56}
          metalness={0.42}
          side={THREE.DoubleSide}
          transparent={xrayMode}
          opacity={xrayMode ? 0.18 : 1}
          wireframe={xrayMode}
        />
      </mesh>
      <mesh geometry={geometries.roofOuterEdge}>
        <meshStandardMaterial color="#231F36" roughness={0.45} metalness={0.55} />
      </mesh>

      {/* Glowing Inner Roof Oculus Ring (blooms vividly in High mode!) */}
      <mesh geometry={geometries.roofHalo}>
        <meshStandardMaterial
          ref={haloMatRef}
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={ringIntensity}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geometries.roofHaloOuter}>
        <meshStandardMaterial
          color="#8B5CF6"
          emissive="#8B5CF6"
          emissiveIntensity={ringIntensity * 0.85}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geometries.roofOuterGlow}>
        <meshStandardMaterial
          ref={outerGlowMatRef}
          color="#FF2E93"
          emissive="#FF2E93"
          emissiveIntensity={ringIntensity * 0.72}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
