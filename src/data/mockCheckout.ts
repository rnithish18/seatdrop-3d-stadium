import { BLOCK_BOUNDARIES, type TierId } from '../config/stadiumConfig';
import {
  findAdjacentSquadSeats,
  getSeatDataset,
  getSeatRecord,
  makeRowKey,
} from './seats';
import { getSectionVibe } from './vibes';

export const DEMO_CONVENIENCE_FEE_RATE = 0.06; // 6% demo booking fee
export const DEMO_KID_DISCOUNT_RATE = 0.25; // 25% off kid demo fare in Family mode

export interface SquadPricing {
  seatCount: number;
  adultCount: number;
  kidCount: number;
  subtotal: number;
  kidDiscount: number;
  demoFee: number;
  total: number;
  perPerson: number;
}

export function calcSquadPricing(
  seatIndices: number[],
  familyMode: boolean,
  kidCountRequested: number,
): SquadPricing {
  const ds = getSeatDataset();
  const seatCount = seatIndices.length;
  if (seatCount === 0) {
    return {
      seatCount: 0,
      adultCount: 0,
      kidCount: 0,
      subtotal: 0,
      kidDiscount: 0,
      demoFee: 0,
      total: 0,
      perPerson: 0,
    };
  }

  const prices = seatIndices.map((gi) => ds.priceInr[gi]);
  const subtotal = prices.reduce((a, b) => a + b, 0);
  const kidCount = familyMode
    ? Math.max(0, Math.min(seatCount - 1, kidCountRequested))
    : 0;
  const adultCount = seatCount - kidCount;

  // Apply demo kid discount to cheapest seats in the row (same row prices match)
  const sortedPrices = [...prices].sort((a, b) => a - b);
  const kidDiscount = Math.round(
    sortedPrices.slice(0, kidCount).reduce((sum, p) => sum + p * DEMO_KID_DISCOUNT_RATE, 0),
  );
  const afterDiscount = subtotal - kidDiscount;
  const demoFee = Math.round(afterDiscount * DEMO_CONVENIENCE_FEE_RATE);
  const total = afterDiscount + demoFee;
  const perPerson = Math.ceil(total / seatCount);

  return {
    seatCount,
    adultCount,
    kidCount,
    subtotal,
    kidDiscount,
    demoFee,
    total,
    perPerson,
  };
}

/**
 * Finds contiguous side-by-side available seats in the same row (NEVER crosses an aisle).
 * Family mode favors calmer T1/T2 sideline blocks.
 */
export function findBestSquadCluster(
  squadSize: number,
  familyMode: boolean,
  preferredTier?: TierId,
): number[] | null {
  const ds = getSeatDataset();
  const clamped = Math.max(2, Math.min(8, Math.round(squadSize)));

  // Score candidate sections so results feel genuinely thoughtful
  const candidates = [...ds.sections].sort((a, b) => {
    const va = getSectionVibe(a.key);
    const vb = getSectionVibe(b.key);
    let sa = a.available * 0.05;
    let sb = b.available * 0.05;

    if (preferredTier) {
      if (a.tierId === preferredTier) sa += 80;
      if (b.tierId === preferredTier) sb += 80;
    }
    if (familyMode) {
      const sideA = a.standId === 'N' || a.standId === 'S' ? 40 : 0;
      const sideB = b.standId === 'N' || b.standId === 'S' ? 40 : 0;
      // Favor gentle-rake T2 Club & T1 Lower bowls over steep Upper Deck for families
      const tierA = a.tierId === 2 ? 55 : a.tierId === 1 ? 45 : 0;
      const tierB = b.tierId === 2 ? 55 : b.tierId === 1 ? 45 : 0;
      sa += va.chill * 0.65 + sideA + tierA;
      sb += vb.chill * 0.65 + sideB + tierB;
    } else {
      sa += va.hype * 0.45 + va.photos * 0.65;
      sb += vb.hype * 0.45 + vb.photos * 0.65;
    }
    return sb - sa;
  });

  for (const sec of candidates) {
    const rows = ds.sectionRows.get(sec.key) ?? [];
    // Prefer lower-middle rows for best squad sightline
    const sortedRows = [...rows].sort(
      (r1, r2) =>
        Math.abs(r1.row - Math.ceil(sec.rows * 0.42)) -
        Math.abs(r2.row - Math.ceil(sec.rows * 0.42)),
    );
    for (const r of sortedRows) {
      if (r.available < clamped) continue;
      const run = findAdjacentSquadSeats(sec.blockCode, sec.tierId, r.row, clamped);
      if (run) return run;
    }
  }
  return null;
}

/**
 * Resolve a seat ID like "S-T2-S04-R08-S10" back to its fixed-seed globalIndex in O(rowCount).
 */
export function resolveSeatIdToIndex(seatId: string): number | null {
  const m = /^([NESW])-T([123])-([NESW]\d{2})-R(\d{1,2})-S(\d{1,3})$/.exec(
    seatId.trim().toUpperCase(),
  );
  if (!m) return null;
  const tier = Number(m[2]) as TierId;
  const blockCode = m[3];
  const row = Number(m[4]);
  const seatNum = Number(m[5]);

  // Quick sanity check that block exists
  if (!BLOCK_BOUNDARIES.some((b) => b.blockCode === blockCode)) return null;
  const ds = getSeatDataset();
  const span = ds.blockRowSpans.get(makeRowKey(blockCode, tier, row));
  if (!span || seatNum < 1 || seatNum > span.count) return null;
  return span.start + (seatNum - 1);
}

export function buildSquadShareUrl(
  seatIndices: number[],
  familyMode: boolean,
  kidCount: number,
): string {
  const ids = seatIndices.map((gi) => getSeatRecord(gi).id).join(',');
  const url = new URL(window.location.href);
  url.searchParams.set('squad', ids);
  if (familyMode) {
    url.searchParams.set('family', '1');
    url.searchParams.set('kids', String(kidCount));
  } else {
    url.searchParams.delete('family');
    url.searchParams.delete('kids');
  }
  return url.toString();
}

export function parseSquadFromUrl(): {
  seatIndices: number[];
  familyMode: boolean;
  kidCount: number;
} | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('squad');
  if (!raw) return null;

  const indices: number[] = [];
  for (const part of raw.split(',')) {
    const idx = resolveSeatIdToIndex(part);
    if (idx !== null && !indices.includes(idx)) indices.push(idx);
  }
  if (indices.length === 0) return null;

  const familyMode = params.get('family') === '1';
  const kidCount = Math.max(0, Number(params.get('kids') ?? '0') || 0);
  return { seatIndices: indices.slice(0, 8), familyMode, kidCount };
}
