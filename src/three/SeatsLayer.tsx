import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { TIERS, sampleSuperellipse } from '../config/stadiumConfig';
import { PALETTE } from '../config/theme';
import {
  STATUS_SOLD,
  findNearestSeatInSection,
  getSeatDataset,
  type BatchData,
  type SectionSummary,
} from '../data/seats';
import { getSectionVibe, scoreToHex } from '../data/vibes';
import { computeSectionHeatmapHex } from '../data/smart';
import { getVenueById } from '../data/venues';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { buildLowPolySeatGeometry, buildLowQualitySeatGeometry } from './geometryBuilders';
import { useSafeGpuDispose } from '../utils/dispose';

const TIER_MAP = new Map(TIERS.map((t) => [t.id, t]));

/**
 * Merges ALL 108 section raycast hulls into ONE BufferGeometry = 1 draw call instead of 108!
 * Stores a faceIndex -> SectionSummary lookup array for instant O(1) hit resolution.
 */
function buildMergedSectionHulls(sections: SectionSummary[]) {
  const segs = 4;
  const positions: number[] = [];
  const indices: number[] = [];
  const triToSection: SectionSummary[] = [];

  for (const sec of sections) {
    const baseVertex = positions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const a = sec.angleStart + (i / segs) * (sec.angleEnd - sec.angleStart);
      const pIn = sampleSuperellipse(a, sec.startRx - 0.35, sec.startRz - 0.35);
      const pOut = sampleSuperellipse(a, sec.endRx + 0.35, sec.endRz + 0.35);
      positions.push(pIn.x, sec.startY + 0.15, pIn.z);
      positions.push(pOut.x, sec.endY + 0.55, pOut.z);
    }

    for (let i = 0; i < segs; i++) {
      const a = baseVertex + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b);
      triToSection.push(sec);
      indices.push(b, c, d);
      triToSection.push(sec);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return { geo, triToSection };
}

const COL_HIGHLIGHT_STAND = new THREE.Color('#C6FF00');
const COL_HIGHLIGHT_SECTION = new THREE.Color('#C6FF00');
const COL_HIGHLIGHT_ROW = new THREE.Color('#22D3EE');
const COL_HIGHLIGHT_HOVER_SEAT = new THREE.Color('#C6FF00');
const COL_HIGHLIGHT_SELECTED = new THREE.Color('#FF2E93');
const COL_HIGHLIGHT_SQUAD = new THREE.Color('#22D3EE');
const COL_HIGHLIGHT_HOLD = new THREE.Color('#FACC15');
const COL_SOLD_SELECTED = new THREE.Color('#706A85');
const COL_ACTIVE_SECTION_TINT = new THREE.Color('#A78BFA');
const COL_DIM_MULT = 0.42;

interface BatchHandle {
  mesh: THREE.InstancedMesh;
  baseRGB: Float32Array;
  dirtySlots: Set<number>;
}

function SeatMarkerBeacon() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const hoveredSeatIndex = useSeatDropStore((s) => s.hoveredSeatIndex);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const reducedMotion = useReducedMotion();
  const groupRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ds = useMemo(() => getSeatDataset(), []);

  const targetIdx =
    drillLevel === 'pov'
      ? null
      : selectedSeatIndex !== null
        ? selectedSeatIndex
        : hoveredSeatIndex;

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g || targetIdx === null) return;
    const t = clock.elapsedTime;
    g.position.y = ds.posY[targetIdx] + 1.0 + (reducedMotion ? 0 : Math.sin(t * 3.8) * 0.12);
    g.rotation.y = reducedMotion ? 0 : t * 1.6;
    const s = reducedMotion ? 1 : 1 + Math.sin(t * 4.2) * 0.06;
    g.scale.set(s, s, s);

    if (pulseRingRef.current && pulseMatRef.current && selectedSeatIndex === targetIdx && !reducedMotion) {
      const p = (t * 0.85) % 1;
      const rs = 0.7 + p * 2.4;
      pulseRingRef.current.scale.set(rs, rs, 1);
      pulseMatRef.current.opacity = (1 - p) * (qualityMode === 'low' ? 0.45 : 0.72);
    }
  });

  if (targetIdx === null) return null;
  const isSold = ds.status[targetIdx] === STATUS_SOLD;
  const isSelected = selectedSeatIndex === targetIdx;
  const color = isSold ? '#9E97B8' : isSelected ? '#FF2E93' : '#C6FF00';

  return (
    <group
      ref={groupRef}
      position={[ds.posX[targetIdx], ds.posY[targetIdx] + 1.0, ds.posZ[targetIdx]]}
    >
      <mesh>
        <octahedronGeometry args={[0.22, 0]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.72, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <ringGeometry args={[0.24, 0.36, 20]} />
        <meshBasicMaterial
          color={color}
          side={THREE.DoubleSide}
          toneMapped={false}
          transparent
          opacity={0.95}
        />
      </mesh>
      {/* Expanding energy ring on selected seat (1 mesh, 0 draw calls when unselected) */}
      {isSelected && !reducedMotion && (
        <mesh ref={pulseRingRef} position={[0, -0.7, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <ringGeometry args={[0.42, 0.58, 24]} />
          <meshBasicMaterial
            ref={pulseMatRef}
            color={color}
            side={THREE.DoubleSide}
            transparent
            opacity={0.65}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

/** Transient single-mesh light wave sweeping outward across the chosen stand (0 draw calls at rest). */
function StandLightWave() {
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const standWaveSeq = useSeatDropStore((s) => s.standWaveSeq);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const reducedMotion = useReducedMotion();
  const ds = useMemo(() => getSeatDataset(), []);
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const startRef = useRef<number | null>(null);
  const activeRef = useRef(false);

  useEffect(() => {
    if (!activeStand || standWaveSeq === 0 || reducedMotion) {
      activeRef.current = false;
      return;
    }
    startRef.current = performance.now() / 1000;
    activeRef.current = true;
    if (meshRef.current) meshRef.current.visible = true;
  }, [activeStand, standWaveSeq, reducedMotion]);

  useFrame(() => {
    if (!activeRef.current || !meshRef.current || !matRef.current || startRef.current === null) return;
    const dur = qualityMode === 'low' ? 0.52 : 0.78;
    const p = (performance.now() / 1000 - startRef.current) / dur;
    if (p >= 1) {
      activeRef.current = false;
      meshRef.current.visible = false;
      return;
    }
    const sc = 0.65 + p * 1.45;
    meshRef.current.scale.set(sc, sc, 1);
    matRef.current.opacity = (1 - p) * (qualityMode === 'low' ? 0.42 : 0.68);
  });

  if (!activeStand || reducedMotion) return null;
  const sum = ds.standSummaries[activeStand];
  return (
    <mesh
      ref={meshRef}
      visible={false}
      position={[sum.center[0], sum.center[1] + 1.5, sum.center[2]]}
      rotation={[-Math.PI * 0.5, 0, 0]}
    >
      <ringGeometry args={[12, 17, 28]} />
      <meshBasicMaterial
        ref={matRef}
        color="#C6FF00"
        side={THREE.DoubleSide}
        transparent
        opacity={0.0}
        depthWrite={false}
      />
    </mesh>
  );
}

function SeatBatch({
  batch,
  geometry,
  registerHandle,
}: {
  batch: BatchData;
  geometry: THREE.BufferGeometry;
  registerHandle: (batchIndex: number, handle: BatchHandle | null) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const tier = TIER_MAP.get(batch.tierId)!;
    const baseCol = new THREE.Color(tier.seatColor);
    const altCol = new THREE.Color(tier.seatColorAlt);
    const soldCol = new THREE.Color(PALETTE.sold);
    const accentLime = new THREE.Color('#8CB828');
    const accentPink = new THREE.Color('#C42979');
    const baseRGB = new Float32Array(batch.count * 3);

    // Write directly into instanceMatrix Float32Array (~4x faster than Object3D.updateMatrix!)
    const matArr = mesh.instanceMatrix.array as Float32Array;
    const chosen = new THREE.Color();
    for (let i = 0; i < batch.count; i++) {
      const y = batch.yaw[i];
      const cy = Math.cos(y);
      const sy = Math.sin(y);
      const o = i * 16;
      matArr[o] = cy;
      matArr[o + 1] = 0;
      matArr[o + 2] = -sy;
      matArr[o + 3] = 0;
      matArr[o + 4] = 0;
      matArr[o + 5] = 1;
      matArr[o + 6] = 0;
      matArr[o + 7] = 0;
      matArr[o + 8] = sy;
      matArr[o + 9] = 0;
      matArr[o + 10] = cy;
      matArr[o + 11] = 0;
      matArr[o + 12] = batch.posX[i];
      matArr[o + 13] = batch.posY[i];
      matArr[o + 14] = batch.posZ[i];
      matArr[o + 15] = 1;

      if (batch.status[i] === STATUS_SOLD) chosen.copy(soldCol);
      else if (batch.colorTint[i] === 2) chosen.copy(batch.tierId === 1 ? accentLime : accentPink);
      else if (batch.colorTint[i] === 1) chosen.copy(altCol);
      else chosen.copy(baseCol);

      baseRGB[i * 3] = chosen.r;
      baseRGB[i * 3 + 1] = chosen.g;
      baseRGB[i * 3 + 2] = chosen.b;
      mesh.setColorAt(i, chosen);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(...batch.center),
      batch.boundingRadius,
    );

    registerHandle(batch.batchIndex, {
      mesh,
      baseRGB,
      dirtySlots: new Set(),
    });
    return () => registerHandle(batch.batchIndex, null);
  }, [batch, geometry, registerHandle]);

  return (
    <instancedMesh
      key={`${batch.key}-${geometry.uuid}`}
      ref={meshRef}
      args={[geometry, undefined, batch.count]}
      frustumCulled={true}
      name={`seats-${batch.key}`}
    >
      <meshLambertMaterial />
    </instancedMesh>
  );
}

export function SeatsLayer() {
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const dataset = useMemo(() => getSeatDataset(), []);
  // Allocate only the active seat geometry to lower GPU VRAM on integrated GPUs
  const seatGeo = useMemo(
    () => (qualityMode === 'low' ? buildLowQualitySeatGeometry() : buildLowPolySeatGeometry()),
    [qualityMode],
  );
  const mergedHulls = useMemo(() => buildMergedSectionHulls(dataset.sections), [dataset.sections]);
  useSafeGpuDispose([seatGeo, mergedHulls.geo]);
  // O(1) lookup: blockIndex * 3 + (tierId - 1) -> section vibe color hex
  const vibeHexByMetric = useMemo(() => {
    const metrics = ['hype', 'chill', 'photos', 'budget'] as const;
    const out: Record<(typeof metrics)[number], string[]> = {
      hype: [],
      chill: [],
      photos: [],
      budget: [],
    };
    for (const sec of dataset.sections) {
      const idx = sec.blockIndex * 3 + (sec.tierId - 1);
      const v = getSectionVibe(sec.key);
      for (const m of metrics) {
        out[m][idx] = scoreToHex(m, v[m]);
      }
    }
    return out;
  }, [dataset.sections]);
  const handlesRef = useRef<Array<BatchHandle | null>>([]);
  const pointerDownRef = useRef({ x: 0, y: 0 });
  const prevStandDimRef = useRef<string | null>(null);

  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const activeRow = useSeatDropStore((s) => s.activeRow);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const hoveredStand = useSeatDropStore((s) => s.hoveredStand);
  const hoveredSectionKey = useSeatDropStore((s) => s.hoveredSectionKey);
  const hoveredRow = useSeatDropStore((s) => s.hoveredRow);
  const hoveredSeatIndex = useSeatDropStore((s) => s.hoveredSeatIndex);
  const vibeTint = useSeatDropStore((s) => s.vibeTint);
  const heatmapMode = useSeatDropStore((s) => s.heatmapMode);
  const demandPricingEnabled = useSeatDropStore((s) => s.demandPricingEnabled);
  const holdSeatIndex = useSeatDropStore((s) => s.holdSeatIndex);
  const derbyMode = useSeatDropStore((s) => s.derbyMode);
  const indiaPrideActive = useSeatDropStore((s) => s.indiaPrideActive);
  const festivalFusionActive = useSeatDropStore((s) => s.festivalFusionActive);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const squadSeatIndices = useSeatDropStore((s) => s.squadSeatIndices);
  const clearHover = useSeatDropStore((s) => s.clearHover);
  const prevVibeTintRef = useRef<string | null>(null);
  const prevHeatmapRef = useRef<string>('');
  const prevDerbyRef = useRef<string>('');
  const prevFlagRef = useRef<string>('');
  const prevQualityRef = useRef<string>(qualityMode);

  // O(1) lookup for Smart Heatmap overlay across all 60,304 seats (0 extra draw calls)
  const heatmapHexByMode = useMemo(() => {
    const modes = ['price', 'popularity', 'availability', 'quality'] as const;
    const out: Record<(typeof modes)[number], string[]> = {
      price: [],
      popularity: [],
      availability: [],
      quality: [],
    };
    for (const sec of dataset.sections) {
      const idx = sec.blockIndex * 3 + (sec.tierId - 1);
      for (const m of modes) {
        out[m][idx] = computeSectionHeatmapHex(m, sec, demandPricingEnabled);
      }
    }
    return out;
  }, [dataset.sections, demandPricingEnabled]);

  const registerHandle = useMemo(
    () => (batchIndex: number, handle: BatchHandle | null) => {
      handlesRef.current[batchIndex] = handle;
    },
    [],
  );

  // Leave memoized seat geometries alive across React 19 StrictMode double-effects
  useEffect(() => {
    return () => {
      handlesRef.current = [];
    };
  }, []);

  // Clean fast cursor feedback
  useEffect(() => {
    const active =
      (hoveredStand !== null && drillLevel === 'bowl') ||
      hoveredSectionKey !== null ||
      hoveredRow !== null ||
      hoveredSeatIndex !== null;
    document.body.style.cursor = active ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [drillLevel, hoveredStand, hoveredSectionKey, hoveredRow, hoveredSeatIndex]);

  // Fast surgical instanceColor highlighter (restores only dirty slots, zero 60k allocs)
  useEffect(() => {
    const ds = dataset;
    const handles = handlesRef.current;
    const tmpCol = new THREE.Color();
    const touchedBatches = new Set<number>();

    const activeStandDimKey =
      drillLevel === 'stand' || drillLevel === 'block' || drillLevel === 'row' || drillLevel === 'seat'
        ? activeStand
        : null;
    const standDimChanged = prevStandDimRef.current !== activeStandDimKey;
    const vibeTintChanged = prevVibeTintRef.current !== vibeTint;
    const heatmapKey = heatmapMode ? `${heatmapMode}-${demandPricingEnabled ? 1 : 0}` : '';
    const heatmapChanged = prevHeatmapRef.current !== heatmapKey;
    const derbyKey = derbyMode ? activeVenueId : '';
    const derbyChanged = prevDerbyRef.current !== derbyKey;
    const flagKey = `${indiaPrideActive ? 1 : 0}-${festivalFusionActive ? 1 : 0}`;
    const flagChanged = prevFlagRef.current !== flagKey;
    prevStandDimRef.current = activeStandDimKey;
    prevVibeTintRef.current = vibeTint;
    prevHeatmapRef.current = heatmapKey;
    prevDerbyRef.current = derbyKey;
    prevFlagRef.current = flagKey;
    const venue = getVenueById(activeVenueId);

    // Only rewrite all 60k slots if standDim/vibeTint/heatmap/derby/flag changed, or if qualityMode changed WITH active tint/dim
    const qualityChanged = prevQualityRef.current !== qualityMode;
    prevQualityRef.current = qualityMode;
    if (
      standDimChanged ||
      vibeTintChanged ||
      heatmapChanged ||
      derbyChanged ||
      flagChanged ||
      (qualityChanged && (activeStandDimKey || vibeTint || heatmapMode || derbyMode || indiaPrideActive || festivalFusionActive))
    ) {
      for (let bIdx = 0; bIdx < ds.batches.length; bIdx++) {
        const h = handles[bIdx];
        if (!h) continue;
        const batch = ds.batches[bIdx];
        const mult =
          activeStandDimKey && batch.standId !== activeStandDimKey ? COL_DIM_MULT : 1.0;
        const derbyHex =
          batch.standId === 'N' || batch.standId === 'W'
            ? venue.accentPrimary
            : venue.accentSecondary;
        for (let slot = 0; slot < batch.count; slot++) {
          const gi = batch.globalIndices[slot];
          if (indiaPrideActive && batch.status[slot] !== STATUS_SOLD) {
            tmpCol.set(batch.tierId === 3 ? '#FF9933' : batch.tierId === 2 ? '#FFFFFF' : '#138808').multiplyScalar(mult);
          } else if (festivalFusionActive && batch.status[slot] !== STATUS_SOLD) {
            const festCols = ['#FACC15', '#FF2E93', '#22D3EE', '#F97316', '#A855F7'];
            tmpCol.set(festCols[(gi + batch.tierId) % festCols.length]).multiplyScalar(mult);
          } else if (heatmapMode && batch.status[slot] !== STATUS_SOLD) {
            const hex = heatmapHexByMode[heatmapMode][ds.blockIdx[gi] * 3 + (batch.tierId - 1)];
            tmpCol.set(hex ?? '#22D3EE').multiplyScalar(mult);
          } else if (vibeTint && batch.status[slot] !== STATUS_SOLD) {
            const hex = vibeHexByMetric[vibeTint][ds.blockIdx[gi] * 3 + (batch.tierId - 1)];
            tmpCol.set(hex ?? '#8B5CF6').multiplyScalar(mult);
          } else if (derbyMode && batch.status[slot] !== STATUS_SOLD) {
            tmpCol.set(derbyHex).multiplyScalar(mult);
          } else {
            tmpCol.setRGB(
              h.baseRGB[slot * 3] * mult,
              h.baseRGB[slot * 3 + 1] * mult,
              h.baseRGB[slot * 3 + 2] * mult,
            );
          }
          h.mesh.setColorAt(slot, tmpCol);
        }
        h.dirtySlots.clear();
        touchedBatches.add(bIdx);
      }
    } else {
      for (let bIdx = 0; bIdx < handles.length; bIdx++) {
        const h = handles[bIdx];
        if (!h || h.dirtySlots.size === 0) continue;
        const batch = ds.batches[bIdx];
        const mult =
          activeStandDimKey && batch.standId !== activeStandDimKey ? COL_DIM_MULT : 1.0;
        const derbyHex =
          batch.standId === 'N' || batch.standId === 'W'
            ? venue.accentPrimary
            : venue.accentSecondary;
        h.dirtySlots.forEach((slot) => {
          const gi = batch.globalIndices[slot];
          if (heatmapMode && batch.status[slot] !== STATUS_SOLD) {
            const hex = heatmapHexByMode[heatmapMode][ds.blockIdx[gi] * 3 + (batch.tierId - 1)];
            tmpCol.set(hex ?? '#22D3EE').multiplyScalar(mult);
          } else if (vibeTint && batch.status[slot] !== STATUS_SOLD) {
            const hex = vibeHexByMetric[vibeTint][ds.blockIdx[gi] * 3 + (batch.tierId - 1)];
            tmpCol.set(hex ?? '#8B5CF6').multiplyScalar(mult);
          } else if (derbyMode && batch.status[slot] !== STATUS_SOLD) {
            tmpCol.set(derbyHex).multiplyScalar(mult);
          } else {
            tmpCol.setRGB(
              h.baseRGB[slot * 3] * mult,
              h.baseRGB[slot * 3 + 1] * mult,
              h.baseRGB[slot * 3 + 2] * mult,
            );
          }
          h.mesh.setColorAt(slot, tmpCol);
        });
        h.dirtySlots.clear();
        touchedBatches.add(bIdx);
      }
    }

    const paintSeat = (gi: number, col: THREE.Color) => {
      const bIdx = ds.seatToBatch[gi];
      const slot = ds.seatToSlot[gi];
      const h = handles[bIdx];
      if (!h) return;
      h.mesh.setColorAt(slot, col);
      h.dirtySlots.add(slot);
      touchedBatches.add(bIdx);
    };

    const paintRow = (sectionKey: string, rowNum: number, col: THREE.Color, skipSold = true) => {
      const rows = ds.sectionRows.get(sectionKey);
      const rSum = rows?.find((r) => r.row === rowNum);
      if (!rSum) return;
      for (let i = 0; i < rSum.count; i++) {
        const gi = rSum.start + i;
        if (skipSold && ds.status[gi] === STATUS_SOLD) continue;
        paintSeat(gi, col);
      }
    };

    const paintSection = (sectionKey: string, col: THREE.Color, blend = 0.72) => {
      const rows = ds.sectionRows.get(sectionKey);
      if (!rows) return;
      for (const rSum of rows) {
        for (let i = 0; i < rSum.count; i++) {
          const gi = rSum.start + i;
          if (ds.status[gi] === STATUS_SOLD) continue;
          const bIdx = ds.seatToBatch[gi];
          const slot = ds.seatToSlot[gi];
          const h = handles[bIdx];
          if (!h) continue;
          tmpCol.setRGB(h.baseRGB[slot * 3], h.baseRGB[slot * 3 + 1], h.baseRGB[slot * 3 + 2]);
          tmpCol.lerp(col, blend);
          h.mesh.setColorAt(slot, tmpCol);
          h.dirtySlots.add(slot);
          touchedBatches.add(bIdx);
        }
      }
    };

    if (drillLevel === 'bowl' && hoveredStand) {
      for (const batch of ds.batches) {
        if (batch.standId !== hoveredStand) continue;
        const h = handles[batch.batchIndex];
        if (!h) continue;
        for (let slot = 0; slot < batch.count; slot++) {
          if (batch.status[slot] === STATUS_SOLD) continue;
          tmpCol.setRGB(h.baseRGB[slot * 3], h.baseRGB[slot * 3 + 1], h.baseRGB[slot * 3 + 2]);
          tmpCol.lerp(COL_HIGHLIGHT_STAND, 0.42);
          h.mesh.setColorAt(slot, tmpCol);
          h.dirtySlots.add(slot);
        }
        touchedBatches.add(batch.batchIndex);
      }
    }

    if (hoveredSectionKey) {
      paintSection(hoveredSectionKey, COL_HIGHLIGHT_SECTION, 0.68);
    }

    if (activeSectionKey && (drillLevel === 'block' || drillLevel === 'row' || drillLevel === 'seat')) {
      paintSection(activeSectionKey, COL_ACTIVE_SECTION_TINT, 0.32);
    }

    if (activeSectionKey && hoveredRow !== null && drillLevel === 'block') {
      paintRow(activeSectionKey, hoveredRow, COL_HIGHLIGHT_ROW, true);
    }
    if (activeSectionKey && activeRow !== null && (drillLevel === 'row' || drillLevel === 'seat')) {
      paintRow(activeSectionKey, activeRow, COL_HIGHLIGHT_ROW, true);
    }

    if (hoveredSeatIndex !== null && drillLevel !== 'pov') {
      paintSeat(
        hoveredSeatIndex,
        ds.status[hoveredSeatIndex] === STATUS_SOLD ? COL_SOLD_SELECTED : COL_HIGHLIGHT_HOVER_SEAT,
      );
    }

    // Squad Mode side-by-side seat glow
    if (squadSeatIndices.length > 0) {
      for (const gi of squadSeatIndices) {
        paintSeat(gi, COL_HIGHLIGHT_SQUAD);
      }
    }

    if (holdSeatIndex !== null && ds.status[holdSeatIndex] !== STATUS_SOLD) {
      paintSeat(holdSeatIndex, COL_HIGHLIGHT_HOLD);
    }

    if (selectedSeatIndex !== null) {
      paintSeat(
        selectedSeatIndex,
        ds.status[selectedSeatIndex] === STATUS_SOLD ? COL_SOLD_SELECTED : COL_HIGHLIGHT_SELECTED,
      );
    }

    touchedBatches.forEach((bIdx) => {
      const h = handles[bIdx];
      if (h && h.mesh.instanceColor) h.mesh.instanceColor.needsUpdate = true;
    });
  }, [
    dataset,
    drillLevel,
    activeStand,
    activeSectionKey,
    activeRow,
    selectedSeatIndex,
    hoveredStand,
    hoveredSectionKey,
    hoveredRow,
    hoveredSeatIndex,
    vibeTint,
    vibeHexByMetric,
    heatmapMode,
    heatmapHexByMode,
    demandPricingEnabled,
    holdSeatIndex,
    derbyMode,
    indiaPrideActive,
    festivalFusionActive,
    activeVenueId,
    squadSeatIndices,
    qualityMode,
  ]);

  const handleHullPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const store = useSeatDropStore.getState();
    if (store.drillLevel === 'intro' || store.drillLevel === 'pov') return;
    if (e.faceIndex === undefined || e.faceIndex === null) return;
    const sec = mergedHulls.triToSection[e.faceIndex];
    if (!sec) return;
    e.stopPropagation();

    if (store.drillLevel === 'bowl') {
      if (store.hoveredStand !== sec.standId) store.setHoverStand(sec.standId);
      if (store.hoveredSectionKey !== null) store.setHoverSection(null);
      return;
    }

    if (store.drillLevel === 'stand') {
      if (store.activeStand === sec.standId) {
        if (store.hoveredSectionKey !== sec.key) store.setHoverSection(sec.key);
      } else if (store.hoveredStand !== sec.standId) {
        store.setHoverStand(sec.standId);
      }
      return;
    }

    if (store.activeSectionKey === sec.key) {
      const seatIdx = findNearestSeatInSection(sec.key, e.point.x, e.point.y, e.point.z);
      if (seatIdx === null) return;
      const row = dataset.rowNum[seatIdx];
      if (store.drillLevel === 'block') {
        if (store.hoveredRow !== row) store.setHoverRow(row);
        if (store.hoveredSeatIndex !== null) store.setHoverSeat(null);
      } else {
        if (store.hoveredSeatIndex !== seatIdx) store.setHoverSeat(seatIdx);
        if (store.hoveredRow !== row) store.setHoverRow(row);
      }
    }
  };

  const handleHullPointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleHullClick = (e: ThreeEvent<MouseEvent>) => {
    const dx = e.clientX - pointerDownRef.current.x;
    const dy = e.clientY - pointerDownRef.current.y;
    if (Math.hypot(dx, dy) > 7) return;

    const store = useSeatDropStore.getState();
    if (store.drillLevel === 'intro' || store.drillLevel === 'pov') return;
    if (e.faceIndex === undefined || e.faceIndex === null) return;
    const sec = mergedHulls.triToSection[e.faceIndex];
    if (!sec) return;
    e.stopPropagation();

    if (store.drillLevel === 'bowl') {
      store.selectStand(sec.standId);
      return;
    }

    if (store.drillLevel === 'stand') {
      if (store.activeStand === sec.standId) {
        store.selectSection(sec.key);
      } else {
        store.selectStand(sec.standId);
      }
      return;
    }

    if (store.activeSectionKey !== sec.key) {
      store.selectSection(sec.key);
      return;
    }

    const seatIdx = findNearestSeatInSection(sec.key, e.point.x, e.point.y, e.point.z);
    if (seatIdx === null) return;

    if (store.drillLevel === 'block') {
      store.selectRow(dataset.rowNum[seatIdx]);
      return;
    }

    store.selectSeat(seatIdx);
  };

  return (
    <group name="seats-layer" onPointerLeave={() => clearHover()}>
      {/* 12 batched InstancedMeshes (~60,304 seats) */}
      {dataset.batches.map((batch) => (
        <SeatBatch
          key={batch.key}
          batch={batch}
          geometry={seatGeo}
          registerHandle={registerHandle}
        />
      ))}

      {/* Single merged raycast hull mesh (1 draw call instead of 108!) */}
      <mesh
        geometry={mergedHulls.geo}
        onPointerMove={handleHullPointerMove}
        onPointerDown={handleHullPointerDown}
        onClick={handleHullClick}
        name="raycast-hulls-merged"
      >
        <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Glowing beacon over hovered / selected seat + transient stand light wave */}
      <SeatMarkerBeacon />
      <StandLightWave />
    </group>
  );
}
