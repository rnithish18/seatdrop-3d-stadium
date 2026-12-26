import * as THREE from 'three';
import {
  BLOCK_BOUNDARIES,
  type TierConfig,
  getTierRowRadii,
  sampleSuperellipse,
} from '../config/stadiumConfig';

/**
 * Helper to create a superellipse ring (flat or sloped) with upward normals (+Y).
 */
export function buildSuperellipseRingGeometry(
  innerRx: number,
  innerRz: number,
  outerRx: number,
  outerRz: number,
  yInner: number,
  yOuter: number,
  segments = 128,
  uvTileU = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI * 2;
    const pIn = sampleSuperellipse(angle, innerRx, innerRz);
    const pOut = sampleSuperellipse(angle, outerRx, outerRz);

    // Inner vertex
    positions.push(pIn.x, yInner, pIn.z);
    // Outward radial slope normal approx
    const dr = Math.hypot(pOut.x - pIn.x, pOut.z - pIn.z) || 1;
    const dy = yOuter - yInner;
    const inv = 1 / Math.hypot(dr, dy);
    const ny = dr * inv;
    const nr = -dy * inv;
    normals.push(pIn.nx * nr, ny, pIn.nz * nr);
    uvs.push(t * uvTileU, 0);

    // Outer vertex
    positions.push(pOut.x, yOuter, pOut.z);
    normals.push(pOut.nx * nr, ny, pOut.nz * nr);
    uvs.push(t * uvTileU, 1);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // CCW when viewed from +Y: a (inner,t0) -> c (inner,t1) -> b (outer,t0)
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved vertical/frustum wall around a superellipse perimeter.
 * inward=true faces the pitch; inward=false faces outside.
 */
export function buildSuperellipseWallGeometry(
  rxBottom: number,
  rzBottom: number,
  yBottom: number,
  rxTop: number,
  rzTop: number,
  yTop: number,
  segments = 128,
  inward = true,
  uvTileU = 1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI * 2;
    const pBot = sampleSuperellipse(angle, rxBottom, rzBottom);
    const pTop = sampleSuperellipse(angle, rxTop, rzTop);

    positions.push(pBot.x, yBottom, pBot.z);
    uvs.push(inward ? t * uvTileU : (1 - t) * uvTileU, 0);

    positions.push(pTop.x, yTop, pTop.z);
    uvs.push(inward ? t * uvTileU : (1 - t) * uvTileU, 1);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    if (inward) {
      // Faces inward toward pitch center
      indices.push(a, c, b);
      indices.push(b, c, d);
    } else {
      // Faces outward
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Stepped concrete bowl deck for one tier (low-poly continuous treads + risers + rear lip),
 * kept slightly below seat feet so there is zero Z-fighting.
 */
export function buildTierConcreteGeometry(
  tier: TierConfig,
  segments = 96,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  const profile: Array<[number, number]> = [];
  // Front fascia drop
  const frontBotY = tier.startY - (tier.id === 1 ? 1.65 : 1.15);
  profile.push([tier.startRx - tier.rowDepth * 0.62, frontBotY]);
  profile.push([tier.startRx - tier.rowDepth * 0.62, tier.startY - 0.04]);

  // One tread/riser step every 2 rows keeps triangles low while seating reads cleanly
  for (let r = 0; r < tier.rows; r++) {
    const d = r * tier.rowDepth;
    const y = tier.startY + r * tier.rowRise - 0.04;
    if (r > 0) {
      profile.push([tier.startRx + d - tier.rowDepth * 0.5, y]);
    }
    profile.push([tier.startRx + d + tier.rowDepth * 0.5, y]);
  }

  // Rear parapet cap & drop underside
  const endR = getTierRowRadii(tier, tier.rows - 1);
  const backOffset = endR.rx - tier.startRx + tier.rowDepth * 0.9;
  const backY = endR.y + 0.95;
  profile.push([tier.startRx + backOffset, endR.y - 0.04]);
  profile.push([tier.startRx + backOffset, backY]);
  profile.push([tier.startRx + backOffset + 0.7, backY]);
  profile.push([tier.startRx + backOffset + 0.7, frontBotY]);

  const ringCount = profile.length;
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    for (let p = 0; p < ringCount; p++) {
      const [rx, y] = profile[p];
      const rz = tier.startRz + (rx - tier.startRx);
      const pt = sampleSuperellipse(angle, rx, rz);
      positions.push(pt.x, y, pt.z);
    }
  }

  for (let i = 0; i < segments; i++) {
    const row0 = i * ringCount;
    const row1 = (i + 1) * ringCount;
    for (let p = 0; p < ringCount - 1; p++) {
      const a = row0 + p;
      const b = row0 + p + 1;
      const c = row1 + p;
      const d = row1 + p + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates radial concrete stair aisles separating blocks on a given tier.
 * Merged into one BufferGeometry = 1 draw call per tier!
 */
export function buildTierAislesGeometry(tier: TierConfig): THREE.BufferGeometry {
  const positions: number[] = [];
  const halfW = 0.68;

  const endR = getTierRowRadii(tier, tier.rows - 1);
  const steps = Math.max(8, Math.floor(tier.rows / 2));

  function pushQuad(
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  }

  for (const blk of BLOCK_BOUNDARIES) {
    const angle = blk.angleStart;
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const rx0 = tier.startRx + t0 * (endR.rx - tier.startRx);
      const rz0 = tier.startRz + t0 * (endR.rz - tier.startRz);
      const y0 = tier.startY + t0 * (endR.y - tier.startY) + 0.03;

      const rx1 = tier.startRx + t1 * (endR.rx - tier.startRx);
      const rz1 = tier.startRz + t1 * (endR.rz - tier.startRz);
      const y1 = tier.startY + t1 * (endR.y - tier.startY) + 0.03;

      const p0 = sampleSuperellipse(angle, rx0, rz0);
      const p1 = sampleSuperellipse(angle, rx1, rz1);
      // Tangent vector perpendicular to outward normal
      const tx = -p0.nz * halfW;
      const tz = p0.nx * halfW;

      pushQuad(
        [p0.x - tx, y0, p0.z - tz],
        [p1.x - tx, y1, p1.z - tz],
        [p1.x + tx, y1, p1.z + tz],
        [p0.x + tx, y0, p0.z + tz],
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Ultra-low-poly folded stadium seat geometry (12 triangles, non-indexed for crisp shading).
 * Local +Z faces the pitch.
 */
export function buildLowPolySeatGeometry(): THREE.BufferGeometry {
  const w = 0.225; // half width (0.45m wide body inside 0.56m seat pitch)
  const positions: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
  ) => {
    positions.push(...a, ...b, ...c);
  };

  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  // 1. Pan top (+Y normal)
  pushQuad(
    [-w, 0.22, -0.15],
    [-w, 0.22, 0.20],
    [w, 0.22, 0.20],
    [w, 0.22, -0.15],
  );
  // 2. Pan front drop (+Z normal)
  pushQuad(
    [-w, 0.22, 0.20],
    [-w, 0.04, 0.20],
    [w, 0.04, 0.20],
    [w, 0.22, 0.20],
  );
  // 3. Backrest front (+Z, +Y normal, slight recline)
  pushQuad(
    [-w, 0.58, -0.22],
    [-w, 0.22, -0.15],
    [w, 0.22, -0.15],
    [w, 0.58, -0.22],
  );
  // 4. Backrest top rim (+Y normal)
  pushQuad(
    [-w, 0.58, -0.29],
    [-w, 0.58, -0.22],
    [w, 0.58, -0.22],
    [w, 0.58, -0.29],
  );
  // 5. Backrest rear face (-Z normal)
  pushQuad(
    [w, 0.58, -0.29],
    [w, 0.04, -0.21],
    [-w, 0.04, -0.21],
    [-w, 0.58, -0.29],
  );
  // 6. Subtle side skirt triangles (+X and -X) for silhouette from rows (total 12 tris!)
  pushTri([-w, 0.22, -0.15], [-w, 0.04, 0.20], [-w, 0.22, 0.20]);
  pushTri([w, 0.22, -0.15], [w, 0.22, 0.20], [w, 0.04, 0.20]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Ultra-lean 6-triangle stadium seat for LOW quality / phones (50% fewer seat tris: ~362k vs 724k).
 * Pan top (+Y) + backrest front (+Z/+Y) + backrest rear (-Z), FrontSide culled.
 */
export function buildLowQualitySeatGeometry(): THREE.BufferGeometry {
  const w = 0.23;
  const positions: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
  ) => {
    positions.push(...a, ...b, ...c);
  };
  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  // 1. Pan top (+Y)
  pushQuad([-w, 0.22, -0.15], [-w, 0.22, 0.21], [w, 0.22, 0.21], [w, 0.22, -0.15]);
  // 2. Backrest front (+Z, +Y)
  pushQuad([-w, 0.58, -0.23], [-w, 0.22, -0.15], [w, 0.22, -0.15], [w, 0.58, -0.23]);
  // 3. Backrest rear (-Z)
  pushQuad([w, 0.58, -0.23], [w, 0.04, -0.20], [-w, 0.04, -0.20], [-w, 0.58, -0.23]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
