export type StandId = 'N' | 'E' | 'S' | 'W';
export type TierId = 1 | 2 | 3;

export const BOWL_EXPONENT = 4.0;
export const SEAT_WIDTH = 0.56; // Center-to-center spacing along row (m)
export const SEAT_BODY_WIDTH = 0.45; // Visual seat width (m)
export const AISLE_WIDTH = 1.65; // Radial aisle gap separating blocks (m)
export const SEAT_SEED = 20261222; // Fixed seed so seat availability matches shared links

export const PITCH = {
  length: 105, // X axis: -52.5 .. +52.5
  width: 68, // Z axis: -34 .. +34
  apronOuterRx: 65.5,
  apronOuterRz: 44.5,
  goalWidth: 7.32,
  goalHeight: 2.44,
  goalDepth: 2.2,
} as const;

export interface StandConfig {
  id: StandId;
  name: string;
  short: string;
  angleStart: number; // Radians [0, 2pi)
  angleEnd: number;
  blockCount: number; // Blocks per tier in this stand
  accent: string;
  priceMultiplier: number;
}

// 0 = +X (East), PI/2 = +Z (South), PI = -X (West), 3*PI/2 = -Z (North)
export const STANDS: StandConfig[] = [
  {
    id: 'E',
    name: 'EAST END',
    short: 'EAST',
    angleStart: -Math.PI * 0.25,
    angleEnd: Math.PI * 0.25,
    blockCount: 8,
    accent: '#FF2E93',
    priceMultiplier: 0.9,
  },
  {
    id: 'S',
    name: 'SOUTH SIDE',
    short: 'SOUTH',
    angleStart: Math.PI * 0.25,
    angleEnd: Math.PI * 0.75,
    blockCount: 10,
    accent: '#C6FF00',
    priceMultiplier: 1.25,
  },
  {
    id: 'W',
    name: 'WEST END',
    short: 'WEST',
    angleStart: Math.PI * 0.75,
    angleEnd: Math.PI * 1.25,
    blockCount: 8,
    accent: '#22D3EE',
    priceMultiplier: 0.95,
  },
  {
    id: 'N',
    name: 'NORTH SIDE',
    short: 'NORTH',
    angleStart: Math.PI * 1.25,
    angleEnd: Math.PI * 1.75,
    blockCount: 10,
    accent: '#8B5CF6',
    priceMultiplier: 1.2,
  },
];

export const TOTAL_BLOCKS_PER_TIER = STANDS.reduce((sum, s) => sum + s.blockCount, 0); // 36

export interface TierConfig {
  id: TierId;
  name: string;
  short: string;
  rows: number;
  startRx: number;
  startRz: number;
  startY: number;
  rowDepth: number;
  rowRise: number;
  basePriceInr: number;
  seatColor: string;
  seatColorAlt: string;
}

export const TIERS: TierConfig[] = [
  {
    id: 1,
    name: 'Lower Bowl',
    short: 'T1',
    rows: 23,
    startRx: 66.2,
    startRz: 45.2,
    startY: 1.65,
    rowDepth: 0.84,
    rowRise: 0.42,
    basePriceInr: 2499,
    seatColor: '#6947FF',
    seatColorAlt: '#7E5EFF',
  },
  {
    id: 2,
    name: 'Club Tier',
    short: 'T2',
    rows: 21,
    startRx: 82.2,
    startRz: 61.2,
    startY: 16.0,
    rowDepth: 0.84,
    rowRise: 0.56,
    basePriceInr: 3999,
    seatColor: '#8B46FA',
    seatColorAlt: '#A55CFF',
  },
  {
    id: 3,
    name: 'Upper Deck',
    short: 'T3',
    rows: 25,
    startRx: 93.2,
    startRz: 72.2,
    startY: 28.6,
    rowDepth: 0.80,
    rowRise: 0.67,
    basePriceInr: 1299,
    seatColor: '#4E3EA8',
    seatColorAlt: '#624FC4',
  },
];

export const VIP_RING = {
  floorY: 11.1,
  ceilY: 15.2,
  innerRx: 84.8,
  innerRz: 63.8,
  outerRx: 91.5,
  outerRz: 70.5,
  suiteCount: 28,
} as const;

export const VIP_SKYBOX_POSE = {
  position: [0, VIP_RING.floorY + 2.15, VIP_RING.innerRz - 0.8] as [number, number, number],
  target: [0, 2.2, -12] as [number, number, number],
  fov: 60,
};

export const ROOF = {
  innerRx: 73.5,
  innerRz: 52.5,
  innerY: 51.8,
  outerRx: 122.0,
  outerRz: 100.0,
  outerY: 55.6,
  facadeRx: 117.5,
  facadeRz: 95.5,
  ribCount: 40,
} as const;

export interface BowlPoint {
  x: number;
  z: number;
  nx: number; // Outward unit normal X
  nz: number; // Outward unit normal Z
  angle: number;
}

export function normalizeAngle(a: number): number {
  const twoPi = Math.PI * 2;
  return ((a % twoPi) + twoPi) % twoPi;
}

export function superellipsePoint(
  angle: number,
  rx: number,
  rz: number,
  n: number = BOWL_EXPONENT,
): { x: number; z: number } {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const exp = 2 / n;
  return {
    x: Math.sign(c) * Math.pow(Math.abs(c), exp) * rx,
    z: Math.sign(s) * Math.pow(Math.abs(s), exp) * rz,
  };
}

/**
 * Outward normal of superellipse (|x|/rx)^n + (|z|/rz)^n = 1.
 */
export function superellipseNormal(
  x: number,
  z: number,
  rx: number,
  rz: number,
  n: number = BOWL_EXPONENT,
): { nx: number; nz: number } {
  const gx = (n / rx) * Math.sign(x) * Math.pow(Math.max(Math.abs(x) / rx, 1e-6), n - 1);
  const gz = (n / rz) * Math.sign(z) * Math.pow(Math.max(Math.abs(z) / rz, 1e-6), n - 1);
  const len = Math.hypot(gx, gz) || 1;
  return { nx: gx / len, nz: gz / len };
}

export function sampleSuperellipse(
  angle: number,
  rx: number,
  rz: number,
  n: number = BOWL_EXPONENT,
): BowlPoint {
  const { x, z } = superellipsePoint(angle, rx, rz, n);
  const { nx, nz } = superellipseNormal(x, z, rx, rz, n);
  return { x, z, nx, nz, angle };
}

export function buildArcLengthTable(rx: number, rz: number, segments = 1024) {
  const angles = new Float32Array(segments + 1);
  const cumLen = new Float32Array(segments + 1);
  const startAngle = -Math.PI * 0.25;
  let prev = superellipsePoint(startAngle, rx, rz);
  angles[0] = startAngle;
  cumLen[0] = 0;

  for (let i = 1; i <= segments; i++) {
    const a = startAngle + (i / segments) * Math.PI * 2;
    const p = superellipsePoint(a, rx, rz);
    const d = Math.hypot(p.x - prev.x, p.z - prev.z);
    angles[i] = a;
    cumLen[i] = cumLen[i - 1] + d;
    prev = p;
  }

  const totalLength = cumLen[segments];

  function angleAtLength(s: number): number {
    const wrapped = ((s % totalLength) + totalLength) % totalLength;
    let lo = 0;
    let hi = segments;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] <= wrapped) lo = mid;
      else hi = mid;
    }
    const span = cumLen[hi] - cumLen[lo] || 1;
    const t = (wrapped - cumLen[lo]) / span;
    return angles[lo] + t * (angles[hi] - angles[lo]);
  }

  function lengthAtAngle(angle: number): number {
    const rel = ((angle - startAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const f = (rel / (Math.PI * 2)) * segments;
    const i0 = Math.min(Math.floor(f), segments - 1);
    const t = f - i0;
    return cumLen[i0] + t * (cumLen[i0 + 1] - cumLen[i0]);
  }

  return { totalLength, angleAtLength, lengthAtAngle };
}

export function getTierRowRadii(tier: TierConfig, rowIndex: number) {
  return {
    rx: tier.startRx + rowIndex * tier.rowDepth,
    rz: tier.startRz + rowIndex * tier.rowDepth,
    y: tier.startY + rowIndex * tier.rowRise,
  };
}

export function getStandByAngle(angle: number): StandConfig {
  const a = normalizeAngle(angle);
  if (a < Math.PI * 0.25 || a >= Math.PI * 1.75) return STANDS[0]; // E
  if (a < Math.PI * 0.75) return STANDS[1]; // S
  if (a < Math.PI * 1.25) return STANDS[2]; // W
  return STANDS[3]; // N
}

export const INSPECT_VIEWS = {
  above: {
    id: 'above' as const,
    label: 'Above',
    position: [200, 168, 212] as [number, number, number],
    target: [0, 6, 0] as [number, number, number],
    fov: 46,
  },
  pitch: {
    id: 'pitch' as const,
    label: 'Pitch',
    position: [-36, 2.2, 18] as [number, number, number],
    target: [48, 13, -6] as [number, number, number],
    fov: 54,
  },
  upper: {
    id: 'upper' as const,
    label: 'Upper Seat',
    // Dynamically anchored to an actual upper-tier South-West seat in CameraRig
    position: [-42, 42.6, 86.2] as [number, number, number],
    target: [12, 3.0, -4] as [number, number, number],
    fov: 56,
  },
};

export type InspectViewId = keyof typeof INSPECT_VIEWS;

/**
 * Radial block boundary angles across the full 360 bowl.
 */
export function getBlockBoundaries(): Array<{
  globalBlockIndex: number;
  stand: StandConfig;
  localBlockIndex: number;
  blockCode: string;
  angleStart: number;
  angleEnd: number;
  angleMid: number;
}> {
  const out: Array<{
    globalBlockIndex: number;
    stand: StandConfig;
    localBlockIndex: number;
    blockCode: string;
    angleStart: number;
    angleEnd: number;
    angleMid: number;
  }> = [];

  let globalBlockIndex = 0;
  for (const stand of STANDS) {
    const span = stand.angleEnd - stand.angleStart;
    const step = span / stand.blockCount;
    for (let b = 0; b < stand.blockCount; b++) {
      const angleStart = stand.angleStart + b * step;
      const angleEnd = angleStart + step;
      out.push({
        globalBlockIndex,
        stand,
        localBlockIndex: b,
        blockCode: `${stand.id}${String(b + 1).padStart(2, '0')}`,
        angleStart,
        angleEnd,
        angleMid: (angleStart + angleEnd) * 0.5,
      });
      globalBlockIndex++;
    }
  }
  return out;
}

export const BLOCK_BOUNDARIES = getBlockBoundaries();
