import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { PITCH } from '../config/stadiumConfig';
import { getVenueById } from '../data/venues';
import { useSeatDropStore } from '../store/useSeatDropStore';

const CORNER_COORDS: Array<[number, number]> = [
  [-PITCH.length * 0.5, -PITCH.width * 0.5],
  [PITCH.length * 0.5, -PITCH.width * 0.5],
  [-PITCH.length * 0.5, PITCH.width * 0.5],
  [PITCH.length * 0.5, PITCH.width * 0.5],
];

/**
 * Lightweight Football Mode extras (tunnel, 4 corner flags, supporter zone glow arcs,
 * Derby accent ribbons, and subtle VAR line overlay). Adds minimal draw calls.
 */
export function FootballModeExtras() {
  const supporterZonesVisible = useSeatDropStore((s) => s.supporterZonesVisible);
  const derbyMode = useSeatDropStore((s) => s.derbyMode);
  const varReviewOpen = useSeatDropStore((s) => s.varReviewOpen);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const venue = getVenueById(activeVenueId);
  const flagRefs = useRef<Array<Mesh | null>>([]);
  const supRef = useRef<Mesh | null>(null);
  const supRef2 = useRef<Mesh | null>(null);

  const homeCol = derbyMode ? venue.accentPrimary : '#8B5CF6';
  const awayCol = derbyMode ? venue.accentSecondary : '#FF2E93';

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < flagRefs.current.length; i++) {
      const m = flagRefs.current[i];
      if (m) m.rotation.y = Math.sin(t * 4.2 + i * 1.4) * 0.22;
    }
    const pulse = 0.22 + 0.14 * Math.sin(t * 3.1);
    if (supRef.current) supRef.current.scale.setScalar(1 + 0.01 * Math.sin(t * 2.5));
    if (supRef2.current) supRef2.current.scale.setScalar(1 + 0.01 * Math.sin(t * 2.5 + 1.5));
    void pulse;
  });

  return (
    <group name="football-mode-extras">
      {/* Player Tunnel on South-Center touchline */}
      <group position={[0, 0, PITCH.width * 0.5 + 5.4]}>
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[7.4, 3.1, 6.2]} />
          <meshStandardMaterial color="#141022" roughness={0.45} metalness={0.65} />
        </mesh>
        <mesh position={[0, 3.15, -0.4]}>
          <boxGeometry args={[7.8, 0.22, 6.8]} />
          <meshStandardMaterial
            color={homeCol}
            emissive={homeCol}
            emissiveIntensity={1.45}
            toneMapped={false}
          />
        </mesh>
        {/* Glowing tunnel arch lip */}
        <mesh position={[0, 1.35, -3.12]}>
          <boxGeometry args={[5.4, 2.7, 0.12]} />
          <meshBasicMaterial color="#050408" />
        </mesh>
      </group>

      {/* 4 Pitch Corner Flags */}
      {CORNER_COORDS.map(([x, z], i) => (
        <group key={`flag-${i}`} position={[x, 0, z]}>
          <mesh position={[0, 0.78, 0]}>
            <cylinderGeometry args={[0.04, 0.045, 1.56, 5]} />
            <meshBasicMaterial color="#F8FAFC" />
          </mesh>
          <mesh
            ref={(el) => {
              flagRefs.current[i] = el;
            }}
            position={[0.24, 1.4, 0]}
          >
            <boxGeometry args={[0.48, 0.28, 0.03]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#C6FF00' : awayCol} />
          </mesh>
        </group>
      ))}

      {/* Supporter / Ultra Zone floor highlight behind East & West Goals */}
      {(supporterZonesVisible || derbyMode) && (
        <>
          <mesh
            ref={supRef}
            position={[-(PITCH.length * 0.5 + 8.5), 0.12, 0]}
            rotation={[-Math.PI * 0.5, 0, 0]}
          >
            <planeGeometry args={[10, 46]} />
            <meshBasicMaterial color={homeCol} transparent opacity={0.34} />
          </mesh>
          <mesh
            ref={supRef2}
            position={[PITCH.length * 0.5 + 8.5, 0.12, 0]}
            rotation={[-Math.PI * 0.5, 0, 0]}
          >
            <planeGeometry args={[10, 46]} />
            <meshBasicMaterial color={awayCol} transparent opacity={0.34} />
          </mesh>
        </>
      )}

      {/* Simulated VAR-style offside calibration line across pitch */}
      {varReviewOpen && (
        <group position={[18.5, 0.16, 0]}>
          <mesh rotation={[-Math.PI * 0.5, 0, 0]}>
            <planeGeometry args={[0.35, PITCH.width]} />
            <meshBasicMaterial color="#22D3EE" transparent opacity={0.92} />
          </mesh>
          <mesh position={[-1.4, 0.01, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
            <planeGeometry args={[0.22, PITCH.width]} />
            <meshBasicMaterial color="#FF2E93" transparent opacity={0.85} />
          </mesh>
          <mesh position={[-0.7, 0.0, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
            <planeGeometry args={[1.4, PITCH.width]} />
            <meshBasicMaterial color="#22D3EE" transparent opacity={0.14} />
          </mesh>
        </group>
      )}
    </group>
  );
}
