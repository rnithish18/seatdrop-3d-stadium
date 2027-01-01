import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROOF, sampleSuperellipse } from '../config/stadiumConfig';
import { LIGHTING_PRESETS } from '../config/theme';
import { createSeededRng } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { buildSuperellipseRingGeometry } from './geometryBuilders';
import { createSkylineWindowTexture } from './proceduralTextures';
import { useSafeGpuDispose } from '../utils/dispose';

const TREE_COUNT = 220;
const BOLLARD_COUNT = 72;
const SKYLINE_COUNT = 54;

export function Surroundings() {
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const preset = LIGHTING_PRESETS[timeOfDay];

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const bollardRef = useRef<THREE.InstancedMesh>(null);
  const skylineRef = useRef<THREE.InstancedMesh>(null);

  const plazaGeo = useMemo(
    () =>
      buildSuperellipseRingGeometry(
        ROOF.facadeRx - 5,
        ROOF.facadeRz - 5,
        ROOF.outerRx + 24,
        ROOF.outerRz + 24,
        -0.12,
        -0.12,
        72,
      ),
    [],
  );
  const walkwayGlowGeo = useMemo(
    () =>
      buildSuperellipseRingGeometry(
        ROOF.outerRx + 8,
        ROOF.outerRz + 8,
        ROOF.outerRx + 9.4,
        ROOF.outerRz + 9.4,
        -0.06,
        -0.06,
        72,
      ),
    [],
  );
  const windowTex = useMemo(() => createSkylineWindowTexture(), []);

  const skyUniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(preset.skyTop) },
      uMid: { value: new THREE.Color(preset.skyMid) },
      uHorizon: { value: new THREE.Color(preset.skyHorizon) },
    }),
    [],
  );

  useEffect(() => {
    skyUniforms.uTop.value.set(preset.skyTop);
    skyUniforms.uMid.value.set(preset.skyMid);
    skyUniforms.uHorizon.value.set(preset.skyHorizon);
  }, [preset, skyUniforms]);

  useEffect(() => {
    windowTex.needsUpdate = true;
  }, [windowTex]);

  useSafeGpuDispose([windowTex, plazaGeo, walkwayGlowGeo]);

  useEffect(() => {
    const rng = createSeededRng(99104);
    const dummy = new THREE.Object3D();

    // Trees placed in rings inside the lit surrounding park
    if (trunkRef.current && canopyRef.current) {
      const c = new THREE.Color();
      for (let i = 0; i < TREE_COUNT; i++) {
        const angle = rng() * Math.PI * 2;
        const ring = 152 + Math.pow(rng(), 0.78) * 145;
        const x = Math.cos(angle) * (ring + 22);
        const z = Math.sin(angle) * ring;
        const s = 0.75 + rng() * 0.9;

        dummy.position.set(x, 2.2 * s, z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 6.2 * s, z);
        dummy.scale.set(s * (0.9 + rng() * 0.35), s * (0.85 + rng() * 0.4), s);
        dummy.updateMatrix();
        canopyRef.current.setMatrixAt(i, dummy.matrix);

        c.set(rng() > 0.35 ? '#1B3D32' : rng() > 0.5 ? '#264E38' : '#2E3A54');
        canopyRef.current.setColorAt(i, c);
      }
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
      canopyRef.current.computeBoundingSphere();
    }

    // Lit path bollards ringing the plaza promenade
    if (bollardRef.current) {
      const c = new THREE.Color();
      for (let i = 0; i < BOLLARD_COUNT; i++) {
        const angle = (i / BOLLARD_COUNT) * Math.PI * 2;
        const p = sampleSuperellipse(angle, ROOF.outerRx + 14.5, ROOF.outerRz + 14.5);
        dummy.position.set(p.x, 1.35, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardRef.current.setMatrixAt(i, dummy.matrix);
        c.set(i % 3 === 0 ? '#C6FF00' : i % 3 === 1 ? '#8B5CF6' : '#FF2E93');
        bollardRef.current.setColorAt(i, c);
      }
      bollardRef.current.instanceMatrix.needsUpdate = true;
      if (bollardRef.current.instanceColor) bollardRef.current.instanceColor.needsUpdate = true;
      bollardRef.current.computeBoundingSphere();
    }

    // Distant futuristic city skyline ring for horizon depth
    if (skylineRef.current) {
      for (let i = 0; i < SKYLINE_COUNT; i++) {
        const angle = (i / SKYLINE_COUNT) * Math.PI * 2 + (rng() - 0.5) * 0.06;
        const dist = 345 + rng() * 95;
        const w = 14 + rng() * 24;
        const h = 36 + Math.pow(rng(), 1.3) * 115;
        const d = 14 + rng() * 22;
        dummy.position.set(Math.cos(angle) * dist, h * 0.5 - 1, Math.sin(angle) * dist);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        skylineRef.current.setMatrixAt(i, dummy.matrix);
      }
      skylineRef.current.instanceMatrix.needsUpdate = true;
      skylineRef.current.computeBoundingSphere();
    }
  }, []);

  return (
    <group name="surroundings">
      {/* Gradient Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[1250, 24, 16]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vPos;
            void main() {
              vPos = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform vec3 uTop;
            uniform vec3 uMid;
            uniform vec3 uHorizon;
            varying vec3 vPos;
            void main() {
              float h = normalize(vPos).y;
              vec3 col = mix(uHorizon, uMid, smoothstep(-0.08, 0.25, h));
              col = mix(col, uTop, smoothstep(0.22, 0.82, h));
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      {/* Expansive dark urban park lawn */}
      <mesh rotation={[-Math.PI * 0.5, 0, 0]} position={[0, -0.35, 0]}>
        <circleGeometry args={[1120, 48]} />
        <meshStandardMaterial
          color={timeOfDay === 'day' ? '#365D42' : '#102022'}
          roughness={0.96}
          metalness={0.02}
        />
      </mesh>

      {/* Concrete Stadium Plaza */}
      <mesh geometry={plazaGeo}>
        <meshStandardMaterial
          color={timeOfDay === 'day' ? '#585A6B' : '#26213A'}
          roughness={0.86}
          metalness={0.14}
        />
      </mesh>

      {/* Glowing Plaza Promenade Ring */}
      <mesh geometry={walkwayGlowGeo}>
        <meshBasicMaterial
          color="#8B5CF6"
          transparent
          opacity={timeOfDay === 'day' ? 0.28 : 0.72}
        />
      </mesh>

      {/* Radial park approach avenues (4 cardinal walkways) */}
      {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((a, i) => (
        <mesh
          key={`path-${i}`}
          position={[Math.cos(a) * 210, -0.22, Math.sin(a) * 195]}
          rotation={[-Math.PI * 0.5, 0, -a]}
        >
          <planeGeometry args={[175, 16]} />
          <meshStandardMaterial
            color={timeOfDay === 'day' ? '#666A7D' : '#19162B'}
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Instanced stylized park trees (2 draw calls total!) */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, TREE_COUNT]}>
        <cylinderGeometry args={[0.35, 0.52, 4.4, 5]} />
        <meshStandardMaterial color="#2C2224" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, TREE_COUNT]}>
        <icosahedronGeometry args={[3.4, 0]} />
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>

      {/* Instanced glowing park bollards */}
      <instancedMesh ref={bollardRef} args={[undefined, undefined, BOLLARD_COUNT]}>
        <cylinderGeometry args={[0.24, 0.28, 2.7, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Instanced distant city skyline */}
      <instancedMesh ref={skylineRef} args={[undefined, undefined, SKYLINE_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#0F0B1F"
          map={windowTex}
          emissiveMap={windowTex}
          emissive="#A78BFA"
          emissiveIntensity={timeOfDay === 'day' ? 0.08 : 0.78}
          roughness={0.8}
        />
      </instancedMesh>
    </group>
  );
}
