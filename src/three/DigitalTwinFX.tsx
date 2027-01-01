import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PARKING_SLOTS, TWIN_POIS } from '../data/matchday';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { useSafeGpuDispose } from '../utils/dispose';

/**
 * Batch 6 clickable 3D Digital Twin POI pins, parking approach route, and step-free accessible route.
 * Adds 0 draw calls when hidden.
 */
export function DigitalTwinFX() {
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const twinPinsVisible = useSeatDropStore((s) => s.twinPinsVisible);
  const twinFilter = useSeatDropStore((s) => s.twinFilter);
  const selectedPoiId = useSeatDropStore((s) => s.selectedPoiId);
  const setSelectedPoiId = useSeatDropStore((s) => s.setSelectedPoiId);
  const bookedParkingId = useSeatDropStore((s) => s.bookedParkingId);
  const accessibleRouteActive = useSeatDropStore((s) => s.accessibleRouteActive);
  const pinGroupRef = useRef<THREE.Group>(null);

  const visiblePois = useMemo(() => {
    if (!twinPinsVisible) return [];
    if (twinFilter === 'all') return TWIN_POIS;
    return TWIN_POIS.filter((p) => p.category === twinFilter);
  }, [twinPinsVisible, twinFilter]);

  const parkingRouteGeo = useMemo(() => {
    if (!bookedParkingId) return null;
    const slot = PARKING_SLOTS.find((p) => p.id === bookedParkingId);
    const pPoi = slot ? TWIN_POIS.find((p) => p.id === slot.poiId) : null;
    const gPoi = slot ? TWIN_POIS.find((p) => p.id === slot.gateId) : null;
    if (!pPoi || !gPoi) return null;
    const mid = new THREE.Vector3(
      (pPoi.x + gPoi.x) * 0.5,
      6.5,
      (pPoi.z + gPoi.z) * 0.5,
    );
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(pPoi.x, 3.2, pPoi.z),
      mid,
      new THREE.Vector3(gPoi.x, 3.2, gPoi.z),
    );
    return new THREE.TubeGeometry(curve, 24, 1.35, 6, false);
  }, [bookedParkingId]);

  const accessibleRouteGeo = useMemo(() => {
    if (!accessibleRouteActive) return null;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-176, 3.0, 32), // P4 Accessible Priority
      new THREE.Vector3(-138, 3.5, 0),  // Gate D step-free entry
      new THREE.Vector3(-106, 8.0, 44), // Exterior ramp/lift
      new THREE.Vector3(-42, 11.5, 68), // Tier 1 concourse edge
      new THREE.Vector3(0, 12.2, 68),   // South T1 Wheelchair Bay
    ]);
    return new THREE.TubeGeometry(curve, 36, 1.25, 6, false);
  }, [accessibleRouteActive]);

  useSafeGpuDispose([parkingRouteGeo, accessibleRouteGeo]);

  useFrame(({ clock }) => {
    if (pinGroupRef.current && twinPinsVisible) {
      pinGroupRef.current.position.y = Math.sin(clock.elapsedTime * 3.0) * 1.1;
    }
  });

  if (activeMode !== 'football') return null;
  if (!twinPinsVisible && !parkingRouteGeo && !accessibleRouteGeo) return null;

  return (
    <group name="digital-twin-fx">
      {twinPinsVisible && (
        <group ref={pinGroupRef}>
          {visiblePois.map((poi) => {
            const selected = poi.id === selectedPoiId;
            return (
              <group
                key={poi.id}
                position={[poi.x, poi.y, poi.z]}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPoiId(poi.id);
                }}
              >
                <mesh position={[0, 10, 0]} scale={selected ? 1.35 : 1}>
                  <octahedronGeometry args={[3.4, 0]} />
                  <meshBasicMaterial color={poi.color} toneMapped={false} />
                </mesh>
                <mesh position={[0, 3, 0]}>
                  <cylinderGeometry args={[0.45, 0.45, 11, 5]} />
                  <meshBasicMaterial color={poi.color} transparent opacity={0.72} />
                </mesh>
                <mesh position={[0, -1.5, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
                  <ringGeometry args={[3.2, 5.2, 16]} />
                  <meshBasicMaterial
                    color={poi.color}
                    transparent
                    opacity={selected ? 0.95 : 0.45}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {parkingRouteGeo && (
        <mesh geometry={parkingRouteGeo}>
          <meshBasicMaterial color="#22D3EE" transparent opacity={0.85} />
        </mesh>
      )}

      {accessibleRouteGeo && (
        <mesh geometry={accessibleRouteGeo}>
          <meshBasicMaterial color="#C6FF00" transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}
