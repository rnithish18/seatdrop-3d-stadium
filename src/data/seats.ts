import {
  AISLE_WIDTH,
  BLOCK_BOUNDARIES,
  SEAT_SEED,
  SEAT_WIDTH,
  STANDS,
  TIERS,
  buildArcLengthTable,
  getTierRowRadii,
  sampleSuperellipse,
  type StandId,
  type TierId,
} from '../config/stadiumConfig';

export const STATUS_AVAILABLE = 0;
export const STATUS_SOLD = 1;
export const STATUS_VIP = 2;

export const STAND_INDEX_MAP: Record<StandId, number> = {
  E: 0,
  S: 1,
  W: 2,
  N: 3,
};

export interface SeatRecord {
  id: string;
  globalIndex: number;
  stand: StandId;
  tier: TierId;
  blockIndex: number; // 0..35
  blockCode: string;
  row: number; // 1-based
  number: number; // 1-based within block row (never crosses aisle)
  priceInr: number;
  status: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  sectionKey: string;
}

export interface BatchData {
  key: string;
  batchIndex: number;
  standId: StandId;
  standIndex: number;
  tierId: TierId;
  count: number;
  globalIndices: Uint32Array;
  posX: Float32Array;
  posY: Float32Array;
  posZ: Float32Array;
  yaw: Float32Array;
  status: Uint8Array;
  colorTint: Uint8Array; // 0 base, 1 alt, 2 accent band
  center: [number, number, number];
  boundingRadius: number;
}

export interface StandSummary {
  id: StandId;
  name: string;
  short: string;
  accent: string;
  angleStart: number;
  angleEnd: number;
  angleMid: number;
  total: number;
  available: number;
  sold: number;
  minPrice: number;
  maxPrice: number;
  center: [number, number, number];
  normalX: number;
  normalZ: number;
}

export interface SectionSummary {
  key: string; // e.g. "S04-T2"
  blockCode: string; // e.g. "S04"
  blockIndex: number; // 0..35
  localBlockIndex: number;
  standId: StandId;
  standName: string;
  tierId: TierId;
  tierName: string;
  rows: number;
  total: number;
  available: number;
  sold: number;
  minPrice: number;
  maxPrice: number;
  angleStart: number;
  angleEnd: number;
  angleMid: number;
  startRx: number;
  startRz: number;
  endRx: number;
  endRz: number;
  startY: number;
  endY: number;
  center: [number, number, number];
  normalX: number;
  normalZ: number;
}

export interface RowSummary {
  key: string; // "S04-T2-R8"
  sectionKey: string;
  blockCode: string;
  tierId: TierId;
  row: number;
  start: number; // start globalIndex
  count: number;
  total: number;
  available: number;
  priceInr: number;
  center: [number, number, number];
  normalX: number;
  normalZ: number;
}

export interface StadiumSeatDataset {
  totalSeats: number;
  availableSeats: number;
  soldSeats: number;
  posX: Float32Array;
  posY: Float32Array;
  posZ: Float32Array;
  yaw: Float32Array;
  standIdx: Uint8Array;
  tierId: Uint8Array;
  blockIdx: Uint8Array;
  rowNum: Uint8Array;
  seatNum: Uint8Array;
  priceInr: Uint16Array;
  status: Uint8Array;
  seatToBatch: Uint8Array;
  seatToSlot: Uint32Array;
  batches: BatchData[];
  blockTotals: Uint16Array;
  blockAvailable: Uint16Array;
  standSummaries: Record<StandId, StandSummary>;
  sections: SectionSummary[];
  sectionMap: Map<string, SectionSummary>;
  blockRowSpans: Map<string, { start: number; count: number }>;
  rowSummaries: Map<string, RowSummary>;
  sectionRows: Map<string, RowSummary[]>;
  sampleUpperSeatIndex: number;
}

/** Deterministic Mulberry32 PRNG so seat statuses match across shared links. */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundTo99(value: number): number {
  return Math.max(499, Math.round(value / 100) * 100 - 1);
}

let cachedDataset: StadiumSeatDataset | null = null;

export function makeSectionKey(blockCode: string, tierId: TierId): string {
  return `${blockCode}-T${tierId}`;
}

export function makeRowKey(blockCode: string, tierId: TierId, row: number): string {
  return `${blockCode}-T${tierId}-R${row}`;
}

export function getSeatDataset(): StadiumSeatDataset {
  if (cachedDataset) return cachedDataset;

  const rng = createSeededRng(SEAT_SEED);

  const tmpX: number[] = [];
  const tmpY: number[] = [];
  const tmpZ: number[] = [];
  const tmpYaw: number[] = [];
  const tmpStand: number[] = [];
  const tmpTier: number[] = [];
  const tmpBlock: number[] = [];
  const tmpRow: number[] = [];
  const tmpNum: number[] = [];
  const tmpPrice: number[] = [];
  const tmpStatus: number[] = [];
  const tmpTint: number[] = [];

  const batchBuckets = new Map<string, number[]>();
  for (const s of STANDS) {
    for (const t of TIERS) {
      batchBuckets.set(`${s.id}-T${t.id}`, []);
    }
  }

  const blockTotals = new Uint16Array(BLOCK_BOUNDARIES.length);
  const blockAvailable = new Uint16Array(BLOCK_BOUNDARIES.length);
  const blockRowSpans = new Map<string, { start: number; count: number }>();
  const rowSummaries = new Map<string, RowSummary>();
  const sectionRows = new Map<string, RowSummary[]>();

  const sections: SectionSummary[] = [];
  const sectionMap = new Map<string, SectionSummary>();
  for (const blk of BLOCK_BOUNDARIES) {
    for (const tier of TIERS) {
      const endR = getTierRowRadii(tier, tier.rows - 1);
      const midRx = (tier.startRx + endR.rx) * 0.5;
      const midRz = (tier.startRz + endR.rz) * 0.5;
      const midY = (tier.startY + endR.y) * 0.5;
      const midPt = sampleSuperellipse(blk.angleMid, midRx, midRz);
      const key = makeSectionKey(blk.blockCode, tier.id);
      const sec: SectionSummary = {
        key,
        blockCode: blk.blockCode,
        blockIndex: blk.globalBlockIndex,
        localBlockIndex: blk.localBlockIndex,
        standId: blk.stand.id,
        standName: blk.stand.name,
        tierId: tier.id,
        tierName: tier.name,
        rows: tier.rows,
        total: 0,
        available: 0,
        sold: 0,
        minPrice: Infinity,
        maxPrice: 0,
        angleStart: blk.angleStart,
        angleEnd: blk.angleEnd,
        angleMid: blk.angleMid,
        startRx: tier.startRx,
        startRz: tier.startRz,
        endRx: endR.rx,
        endRz: endR.rz,
        startY: tier.startY,
        endY: endR.y,
        center: [midPt.x, midY, midPt.z],
        normalX: midPt.nx,
        normalZ: midPt.nz,
      };
      sections.push(sec);
      sectionMap.set(key, sec);
      sectionRows.set(key, []);
    }
  }

  const standSummaries = {} as Record<StandId, StandSummary>;
  for (const s of STANDS) {
    const angleMid = (s.angleStart + s.angleEnd) * 0.5;
    const midPt = sampleSuperellipse(angleMid, 88, 67);
    standSummaries[s.id] = {
      id: s.id,
      name: s.name,
      short: s.short,
      accent: s.accent,
      angleStart: s.angleStart,
      angleEnd: s.angleEnd,
      angleMid,
      total: 0,
      available: 0,
      sold: 0,
      minPrice: Infinity,
      maxPrice: 0,
      center: [midPt.x, 22, midPt.z],
      normalX: midPt.nx,
      normalZ: midPt.nz,
    };
  }

  let availableSeats = 0;
  let soldSeats = 0;
  let sampleUpperSeatIndex = 0;
  let bestUpperScore = Infinity;

  // Fixed-seed sell heat tuned to ~30% sold across the bowl
  const blockSellHeat = BLOCK_BOUNDARIES.map((b) => {
    const isSideline = b.stand.id === 'N' || b.stand.id === 'S';
    return (isSideline ? 0.275 : 0.17) + rng() * 0.15;
  });

  for (const tier of TIERS) {
    for (let r = 0; r < tier.rows; r++) {
      const { rx, rz, y } = getTierRowRadii(tier, r);
      const arcTable = buildArcLengthTable(rx, rz, 512);
      const rowNum = r + 1;
      const rowFactor = 1.18 - (r / Math.max(tier.rows - 1, 1)) * 0.28;

      for (const blk of BLOCK_BOUNDARIES) {
        const sStart = arcTable.lengthAtAngle(blk.angleStart);
        let sEnd = arcTable.lengthAtAngle(blk.angleEnd);
        if (sEnd < sStart) sEnd += arcTable.totalLength;

        const halfAisle = AISLE_WIDTH * 0.5;
        const usableStart = sStart + halfAisle;
        const usableEnd = sEnd - halfAisle;
        const usableLen = usableEnd - usableStart;
        if (usableLen < SEAT_WIDTH) continue;

        const seatCount = Math.floor(usableLen / SEAT_WIDTH);
        const startOffset = usableStart + (usableLen - (seatCount - 1) * SEAT_WIDTH) * 0.5;

        const standIdx = STAND_INDEX_MAP[blk.stand.id];
        const bucket = batchBuckets.get(`${blk.stand.id}-T${tier.id}`)!;
        const spanStart = tmpX.length;

        const basePrice = tier.basePriceInr * blk.stand.priceMultiplier * rowFactor;
        const isCenterBlock =
          (blk.stand.id === 'N' || blk.stand.id === 'S') &&
          blk.localBlockIndex >= 3 &&
          blk.localBlockIndex <= 6;
        const price = roundTo99(basePrice * (isCenterBlock ? 1.12 : 1.0));

        const tierHeat = tier.id === 1 ? 0.08 : tier.id === 2 ? 0.04 : -0.03;
        const centerHeat = isCenterBlock ? 0.07 : 0;
        const rowSoldProb = Math.min(
          0.62,
          Math.max(0.06, blockSellHeat[blk.globalBlockIndex] + tierHeat + centerHeat + (rng() - 0.5) * 0.1),
        );

        let streakRemaining = 0;
        let streakStatus = STATUS_AVAILABLE;
        let rowAvail = 0;

        for (let s = 0; s < seatCount; s++) {
          const arcPos = startOffset + s * SEAT_WIDTH;
          const angle = arcTable.angleAtLength(arcPos);
          const pt = sampleSuperellipse(angle, rx, rz);
          const yaw = Math.atan2(-pt.nx, -pt.nz);

          if (streakRemaining <= 0) {
            const isSold = rng() < rowSoldProb;
            streakStatus = isSold ? STATUS_SOLD : STATUS_AVAILABLE;
            streakRemaining = isSold
              ? 1 + Math.floor(rng() * 4)
              : 1 + Math.floor(rng() * 6);
          }
          streakRemaining--;

          const idx = tmpX.length;
          tmpX.push(pt.x);
          tmpY.push(y);
          tmpZ.push(pt.z);
          tmpYaw.push(yaw);
          tmpStand.push(standIdx);
          tmpTier.push(tier.id);
          tmpBlock.push(blk.globalBlockIndex);
          tmpRow.push(rowNum);
          tmpNum.push(s + 1);
          tmpPrice.push(price);
          tmpStatus.push(streakStatus);

          const stripe = ((blk.localBlockIndex + Math.floor(r / 4)) % 2 === 0) ? 0 : 1;
          const accent = r === 0 || r === tier.rows - 1 ? 2 : stripe;
          tmpTint.push(accent);

          bucket.push(idx);
          blockTotals[blk.globalBlockIndex]++;
          if (streakStatus === STATUS_AVAILABLE) {
            availableSeats++;
            blockAvailable[blk.globalBlockIndex]++;
            rowAvail++;
          } else {
            soldSeats++;
          }

          if (
            tier.id === 3 &&
            blk.stand.id === 'S' &&
            blk.localBlockIndex === 1 &&
            rowNum === 14 &&
            s === Math.floor(seatCount * 0.5)
          ) {
            const score = Math.abs(pt.z - 80);
            if (score < bestUpperScore) {
              bestUpperScore = score;
              sampleUpperSeatIndex = idx;
            }
          }
        }

        const secKey = makeSectionKey(blk.blockCode, tier.id);
        const rowKey = makeRowKey(blk.blockCode, tier.id, rowNum);
        blockRowSpans.set(rowKey, { start: spanStart, count: seatCount });

        const midPt = sampleSuperellipse(blk.angleMid, rx, rz);
        const rSum: RowSummary = {
          key: rowKey,
          sectionKey: secKey,
          blockCode: blk.blockCode,
          tierId: tier.id,
          row: rowNum,
          start: spanStart,
          count: seatCount,
          total: seatCount,
          available: rowAvail,
          priceInr: price,
          center: [midPt.x, y, midPt.z],
          normalX: midPt.nx,
          normalZ: midPt.nz,
        };
        rowSummaries.set(rowKey, rSum);
        sectionRows.get(secKey)!.push(rSum);

        const sec = sectionMap.get(secKey)!;
        sec.total += seatCount;
        sec.available += rowAvail;
        sec.sold += seatCount - rowAvail;
        if (price < sec.minPrice) sec.minPrice = price;
        if (price > sec.maxPrice) sec.maxPrice = price;

        const st = standSummaries[blk.stand.id];
        st.total += seatCount;
        st.available += rowAvail;
        st.sold += seatCount - rowAvail;
        if (price < st.minPrice) st.minPrice = price;
        if (price > st.maxPrice) st.maxPrice = price;
      }
    }
  }

  const totalSeats = tmpX.length;
  const posX = Float32Array.from(tmpX);
  const posY = Float32Array.from(tmpY);
  const posZ = Float32Array.from(tmpZ);
  const yaw = Float32Array.from(tmpYaw);
  const standIdx = Uint8Array.from(tmpStand);
  const tierId = Uint8Array.from(tmpTier);
  const blockIdx = Uint8Array.from(tmpBlock);
  const rowNum = Uint8Array.from(tmpRow);
  const seatNum = Uint8Array.from(tmpNum);
  const priceInr = Uint16Array.from(tmpPrice);
  const status = Uint8Array.from(tmpStatus);
  const colorTint = Uint8Array.from(tmpTint);

  const seatToBatch = new Uint8Array(totalSeats);
  const seatToSlot = new Uint32Array(totalSeats);

  const batches: BatchData[] = [];
  let bIdx = 0;
  for (const s of STANDS) {
    for (const t of TIERS) {
      const key = `${s.id}-T${t.id}`;
      const list = batchBuckets.get(key)!;
      const count = list.length;
      const bGlobal = new Uint32Array(count);
      const bX = new Float32Array(count);
      const bY = new Float32Array(count);
      const bZ = new Float32Array(count);
      const bYaw = new Float32Array(count);
      const bStatus = new Uint8Array(count);
      const bTint = new Uint8Array(count);

      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;

      for (let i = 0; i < count; i++) {
        const gi = list[i];
        bGlobal[i] = gi;
        seatToBatch[gi] = bIdx;
        seatToSlot[gi] = i;
        const x = posX[gi];
        const y = posY[gi];
        const z = posZ[gi];
        bX[i] = x;
        bY[i] = y;
        bZ[i] = z;
        bYaw[i] = yaw[gi];
        bStatus[i] = status[gi];
        bTint[i] = colorTint[gi];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }

      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const radius = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5 + 2.0;

      batches.push({
        key,
        batchIndex: bIdx,
        standId: s.id,
        standIndex: STAND_INDEX_MAP[s.id],
        tierId: t.id,
        count,
        globalIndices: bGlobal,
        posX: bX,
        posY: bY,
        posZ: bZ,
        yaw: bYaw,
        status: bStatus,
        colorTint: bTint,
        center: [cx, cy, cz],
        boundingRadius: radius,
      });
      bIdx++;
    }
  }

  cachedDataset = {
    totalSeats,
    availableSeats,
    soldSeats,
    posX,
    posY,
    posZ,
    yaw,
    standIdx,
    tierId,
    blockIdx,
    rowNum,
    seatNum,
    priceInr,
    status,
    seatToBatch,
    seatToSlot,
    batches,
    blockTotals,
    blockAvailable,
    standSummaries,
    sections,
    sectionMap,
    blockRowSpans,
    rowSummaries,
    sectionRows,
    sampleUpperSeatIndex,
  };

  return cachedDataset;
}

export function getSeatRecord(globalIndex: number): SeatRecord {
  const ds = getSeatDataset();
  const blk = BLOCK_BOUNDARIES[ds.blockIdx[globalIndex]];
  const tier = ds.tierId[globalIndex] as TierId;
  const row = ds.rowNum[globalIndex];
  const number = ds.seatNum[globalIndex];
  return {
    id: `${blk.stand.id}-T${tier}-${blk.blockCode}-R${String(row).padStart(2, '0')}-S${String(number).padStart(2, '0')}`,
    globalIndex,
    stand: blk.stand.id,
    tier,
    blockIndex: blk.globalBlockIndex,
    blockCode: blk.blockCode,
    row,
    number,
    priceInr: ds.priceInr[globalIndex],
    status: ds.status[globalIndex],
    x: ds.posX[globalIndex],
    y: ds.posY[globalIndex],
    z: ds.posZ[globalIndex],
    yaw: ds.yaw[globalIndex],
    sectionKey: makeSectionKey(blk.blockCode, tier),
  };
}

/**
 * Finds contiguous available seats side by side in the same row without crossing an aisle.
 */
export function findAdjacentSquadSeats(
  blockCode: string,
  tier: TierId,
  row: number,
  squadSize: number,
): number[] | null {
  const ds = getSeatDataset();
  const span = ds.blockRowSpans.get(makeRowKey(blockCode, tier, row));
  if (!span || span.count < squadSize) return null;

  let runStart = -1;
  let runLen = 0;
  for (let offset = 0; offset < span.count; offset++) {
    const gi = span.start + offset;
    if (ds.status[gi] === STATUS_AVAILABLE) {
      if (runLen === 0) runStart = gi;
      runLen++;
      if (runLen === squadSize) {
        return Array.from({ length: squadSize }, (_, k) => runStart + k);
      }
    } else {
      runLen = 0;
      runStart = -1;
    }
  }
  return null;
}

/** Finds nearest seat inside a given section to a 3D hit point (~500 checks max). */
export function findNearestSeatInSection(
  sectionKey: string,
  hx: number,
  hy: number,
  hz: number,
): number | null {
  const ds = getSeatDataset();
  const rows = ds.sectionRows.get(sectionKey);
  if (!rows) return null;

  let bestIdx: number | null = null;
  let bestDist2 = Infinity;
  for (const r of rows) {
    const dy = hy - r.center[1];
    if (Math.abs(dy) > 2.4) continue;
    for (let i = 0; i < r.count; i++) {
      const gi = r.start + i;
      const dx = hx - ds.posX[gi];
      const dz = hz - ds.posZ[gi];
      const d2 = dx * dx + dy * dy * 2.5 + dz * dz;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        bestIdx = gi;
      }
    }
  }
  return bestDist2 < 6.5 ? bestIdx : null;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
