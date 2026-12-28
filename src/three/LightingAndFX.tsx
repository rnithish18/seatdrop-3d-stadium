import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ROOF, sampleSuperellipse } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { useSeatDropStore } from '../store/useSeatDropStore';

const TOWER_ANGLES = [
  Math.PI * 0.16,
  Math.PI * 0.84,
  Math.PI * 1.16,
  Math.PI * 1.84,
];

// Additional subtle roof-ring flood banks along sides & ends
const ROOF_BANK_ANGLES = [
  0,
  Math.PI * 0.25,
  Math.PI * 0.5,
  Math.PI * 0.75,
  Math.PI,
  Math.PI * 1.25,
  Math.PI * 1.5,
  Math.PI * 1.75,
];

export function LightingAndFX() {
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const beamsEnabled = useSeatDropStore((s) => s.beamsEnabled);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const preset = LIGHTING_PRESETS[timeOfDay];

  const beamUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#D8E8FF') },
      uOpacity: { value: preset.beamOpacity },
    }),
    [],
  );

  useEffect(() => {
    beamUniforms.uColor.value.set(timeOfDay === 'golden' ? '#FFD7AA' : '#D5D8FF');
    beamUniforms.uOpacity.value = beamsEnabled ? preset.beamOpacity : 0;
  }, [beamsEnabled, preset, timeOfDay, beamUniforms]);

  // Precompute tower transforms + aim quaternions toward pitch center
  const towers = useMemo(() => {
    const target = new THREE.Vector3(0, 0, 0);
    return TOWER_ANGLES.map((angle, i) => {
      const base = sampleSuperellipse(angle, ROOF.outerRx + 5.5, ROOF.outerRz + 5.5);
      const head = sampleSuperellipse(angle, ROOF.outerRx - 10, ROOF.outerRz - 10);
      const headPos = new THREE.Vector3(head.x, 76, head.z);

      const dir = new THREE.Vector3().subVectors(target, headPos);
      const length = dir.length();
      const mid = new THREE.Vector3().addVectors(headPos, target).multiplyScalar(0.5);
      // ConeGeometry points up (+Y) from base to apex; align -Y along dir so apex is at lamp head
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, -1, 0),
        dir.clone().normalize(),
      );

      const headQuat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        dir.clone().normalize(),
      );

      return {
        id: i,
        baseX: base.x,
        baseZ: base.z,
        headPos,
        mid,
        length,
        quat,
        headQuat,
        angle,
      };
    });
  }, []);

  const beamMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: beamUniforms,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 2.4);
            float heightFade = smoothstep(0.08, 0.55, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
            float alpha = uOpacity * fresnel * heightFade;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    [beamUniforms],
  );

  useEffect(() => {
    return () => {
      beamMaterial.dispose();
    };
  }, [beamMaterial]);

  return (
    <group name="lighting-and-fx">
      {/* Main Scene Light Rig */}
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />
      <hemisphereLight
        args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]}
      />
      <directionalLight
        color={preset.keyColor}
        intensity={preset.keyIntensity}
        position={preset.keyPos}
      />
      <directionalLight
        color={preset.fillColor}
        intensity={preset.fillIntensity}
        position={preset.fillPos}
      />

      {/* Exterior Plaza Uplight Fill so park & facade ribs read clearly */}
      {timeOfDay === 'night' && (
        <>
          <pointLight
            position={[0, 48, 0]}
            color="#D5DBFF"
            intensity={155}
            distance={230}
            decay={1.4}
          />
          <directionalLight
            color="#8B5CF6"
            intensity={0.62}
            position={[180, 42, 160]}
          />
        </>
      )}

      {/* Football-only 4 Exterior Cantilevered Floodlight Pylons & 8 Roof Pods */}
      {activeMode === 'football' && towers.map((t) => (
        <group key={`tower-${t.id}`}>
          {/* Angled pylon mast from ground plaza leaning over roof */}
          <mesh
            position={[
              (t.baseX + t.headPos.x) * 0.5,
              t.headPos.y * 0.5,
              (t.baseZ + t.headPos.z) * 0.5,
            ]}
            quaternion={new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              new THREE.Vector3(
                t.headPos.x - t.baseX,
                t.headPos.y,
                t.headPos.z - t.baseZ,
              ).normalize(),
            )}
          >
            <cylinderGeometry args={[1.05, 2.35, Math.hypot(t.headPos.x - t.baseX, t.headPos.y, t.headPos.z - t.baseZ), 6]} />
            <meshStandardMaterial color="#1B182C" roughness={0.5} metalness={0.65} />
          </mesh>

          {/* Lamp head housing */}
          <group position={t.headPos} quaternion={t.headQuat}>
            <mesh>
              <boxGeometry args={[14.5, 4.4, 1.8]} />
              <meshStandardMaterial color="#1F1A36" roughness={0.42} metalness={0.65} />
            </mesh>
            {/* Exterior rear neon accent bar so pylon reads sleek from behind */}
            <mesh position={[0, 1.6, -0.95]}>
              <boxGeometry args={[12.8, 0.42, 0.14]} />
              <meshStandardMaterial
                color="#8B5CF6"
                emissive="#A78BFA"
                emissiveIntensity={preset.floodEmissive * 0.55}
                toneMapped={false}
              />
            </mesh>
            {/* Glowing LED bank */}
            <mesh position={[0, 0, 1.0]}>
              <planeGeometry args={[13.2, 3.4]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#E8F0FF"
                emissiveIntensity={preset.floodEmissive}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Volumetric-style Fresnel light beam cone */}
          {beamsEnabled && preset.beamOpacity > 0 && (
            <mesh
              position={t.mid}
              quaternion={t.quat}
              material={beamMaterial}
            >
              <coneGeometry args={[19, t.length, 16, 1, true]} />
            </mesh>
          )}
        </group>
      ))}

      {/* 8 Inner Roof Floodlight Pods */}
      {activeMode === 'football' && ROOF_BANK_ANGLES.map((a, idx) => {
        const p = sampleSuperellipse(a, ROOF.innerRx + 0.8, ROOF.innerRz + 0.8);
        return (
          <mesh
            key={`pod-${idx}`}
            position={[p.x, ROOF.innerY - 1.35, p.z]}
            rotation={[0, Math.atan2(-p.nx, -p.nz), 0]}
          >
            <boxGeometry args={[8.5, 0.9, 1.3]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive={idx % 2 === 0 ? '#E8EEFF' : '#C6FF00'}
              emissiveIntensity={preset.floodEmissive * 0.72}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
