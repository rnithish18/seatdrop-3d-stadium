import { getSeatRecord } from './seats';
import { getVenueById, type EventMode, type VenueId } from './venues';

export interface SeatViewTarget {
  id: string;
  mode: EventMode;
  venueId: VenueId;
  label: string;
  tierLabel: string;
  priceInr: number;
  isSold: boolean;
  isStanding?: boolean;
  zoneId?: string;
  position: [number, number, number];
  eyeHeight: number;
  lookAt: [number, number, number];
  fov: number;
}

export const SEATED_EYE_HEIGHT = 1.18;
export const STANDING_EYE_HEIGHT = 1.65;

export const FOOTBALL_LOOK_AT: [number, number, number] = [0, 2.0, 0];
export const CRICKET_LOOK_AT: [number, number, number] = [0, 1.5, 0];
export const SHOW_STAGE_LOOK_AT: [number, number, number] = [-54, 10.5, 0];

/** Fast nearest-seat resolver for seamless bowl hit-surfaces (shared by Cricket & Live Shows). */
export function findNearestSeatByPoint<T extends { x: number; y: number; z: number }>(
  seats: T[],
  px: number,
  py: number,
  pz: number,
): T | null {
  if (seats.length === 0) return null;
  let best: T | null = null;
  let bestD2 = Infinity;
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    const dx = s.x - px;
    const dy = (s.y - py) * 1.4;
    const dz = s.z - pz;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = s;
    }
  }
  return best;
}

/**
 * Shared Euler YXZ look-direction math for all three modes (Football, Cricket, Live Shows).
 * Local camera forward is (0, 0, -1).
 */
export function computePovYawPitch(
  eye: [number, number, number],
  lookAt: [number, number, number],
): { yaw: number; pitch: number } {
  const dx = lookAt[0] - eye[0];
  const dy = lookAt[1] - eye[1];
  const dz = lookAt[2] - eye[2];
  const horiz = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.max(-0.68, Math.min(0.92, Math.atan2(dy, Math.max(0.001, horiz))));
  return { yaw, pitch };
}

/** Build a SeatViewTarget from any Football seat in PULSE ARENA's 60,304-seat dataset. */
export function footballSeatToViewTarget(
  globalIndex: number,
  venueId: VenueId = 'pulse-arena',
): SeatViewTarget {
  const rec = getSeatRecord(globalIndex);
  return {
    id: rec.id,
    mode: 'football',
    venueId,
    label: `${rec.blockCode} • R${rec.row} • S${rec.number}`,
    tierLabel: `Tier ${rec.tier}`,
    priceInr: rec.priceInr,
    isSold: rec.status !== 0,
    isStanding: false,
    position: [rec.x, rec.y, rec.z],
    eyeHeight: SEATED_EYE_HEIGHT,
    lookAt: FOOTBALL_LOOK_AT,
    fov: 62,
  };
}

export interface CricketSeatItem {
  index: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tier: number;
  row: number;
  seatNum: number;
  ang: number;
  sold: boolean;
}

/** Shared deterministic Cricket bowl seat layout used by rendering, picking, and POV. */
export function buildCricketSeatLayout(qualityMode: 'high' | 'low'): CricketSeatItem[] {
  const tiers = [
    { id: 1, rows: 16, rx: 82, rz: 76, y: 1.5, dR: 1.15, dY: 0.55 },
    { id: 2, rows: 14, rx: 103, rz: 96, y: 13.8, dR: 1.18, dY: 0.72 },
    { id: 3, rows: 12, rx: 123, rz: 115, y: 27.2, dR: 1.22, dY: 0.85 },
  ];
  const items: CricketSeatItem[] = [];
  let idx = 0;
  for (const t of tiers) {
    for (let r = 0; r < t.rows; r++) {
      const rx = t.rx + r * t.dR;
      const rz = t.rz + r * t.dR;
      const y = t.y + r * t.dY;
      const circ = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
      const count = Math.floor(circ / (qualityMode === 'low' ? 2.15 : 1.75));
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        if (t.id >= 2 && Math.abs(ang - Math.PI * 1.5) < 0.085) continue;
        const x = Math.cos(ang) * rx;
        const z = Math.sin(ang) * rz;
        const sold = ((idx * 2654435761) >>> 0) % 100 < 28;
        items.push({
          index: idx,
          x,
          y,
          z,
          yaw: Math.atan2(-x, -z),
          tier: t.id,
          row: r + 1,
          seatNum: i + 1,
          ang,
          sold,
        });
        idx += 1;
      }
    }
  }
  return items;
}

export function cricketSeatToViewTarget(
  seat: CricketSeatItem,
  venueId: VenueId,
): SeatViewTarget {
  const venue = getVenueById(venueId);
  const zoneId =
    seat.tier === 1
      ? 'boundary'
      : seat.tier === 3
        ? 'sixzone'
        : Math.abs(Math.sin(seat.ang * 2)) > 0.85
          ? 'fanzone'
          : 'pavilion';
  const zone = venue.zones.find((z) => z.id === zoneId) ?? venue.zones[0];
  const tierLabel = seat.tier === 1 ? 'Lower Bowl' : seat.tier === 2 ? 'Club Tier' : 'Upper Deck';
  return {
    id: `CRK-${venueId.slice(0, 4).toUpperCase()}-T${seat.tier}-R${String(seat.row).padStart(2, '0')}-S${String(seat.seatNum).padStart(3, '0')}`,
    mode: 'cricket',
    venueId,
    label: `T${seat.tier} • R${seat.row} • S${seat.seatNum}`,
    tierLabel,
    priceInr: zone.priceInr,
    isSold: seat.sold,
    isStanding: false,
    zoneId: zone.id,
    position: [seat.x, seat.y, seat.z],
    eyeHeight: SEATED_EYE_HEIGHT,
    lookAt: CRICKET_LOOK_AT,
    fov: 60,
  };
}

export function getCricketZoneSeatTarget(
  zoneId: string,
  venueId: VenueId,
): SeatViewTarget {
  const venue = getVenueById(venueId);
  const zone = venue.zones.find((z) => z.id === zoneId) ?? venue.zones[0];
  if (zoneId === 'sixzone') {
    return {
      id: `CRK-${venueId.slice(0, 4).toUpperCase()}-T3-R08-MID`,
      mode: 'cricket',
      venueId,
      label: 'T3 • R8 • Six Deck',
      tierLabel: 'Upper Deck',
      priceInr: zone.priceInr,
      isSold: false,
      zoneId: zone.id,
      position: [98, 33.1, 74],
      eyeHeight: SEATED_EYE_HEIGHT,
      lookAt: CRICKET_LOOK_AT,
      fov: 62,
    };
  }
  if (zoneId === 'pavilion') {
    return {
      id: `CRK-${venueId.slice(0, 4).toUpperCase()}-T2-R06-PAV`,
      mode: 'cricket',
      venueId,
      label: 'T2 • R6 • Club Box',
      tierLabel: 'Pavilion Club',
      priceInr: zone.priceInr,
      isSold: false,
      zoneId: zone.id,
      position: [0, 17.8, -96.5],
      eyeHeight: SEATED_EYE_HEIGHT,
      lookAt: CRICKET_LOOK_AT,
      fov: 58,
    };
  }
  if (zoneId === 'fanzone') {
    return {
      id: `CRK-${venueId.slice(0, 4).toUpperCase()}-T2-R04-FAN`,
      mode: 'cricket',
      venueId,
      label: 'T2 • R4 • Fan Terrace',
      tierLabel: 'Fan Zone',
      priceInr: zone.priceInr,
      isSold: false,
      zoneId: zone.id,
      position: [-76, 16.0, 68],
      eyeHeight: SEATED_EYE_HEIGHT,
      lookAt: CRICKET_LOOK_AT,
      fov: 60,
    };
  }
  // Front/lower boundary rope seat
  return {
    id: `CRK-${venueId.slice(0, 4).toUpperCase()}-T1-R03-BND`,
    mode: 'cricket',
    venueId,
    label: 'T1 • R3 • Boundary',
    tierLabel: 'Lower Bowl',
    priceInr: zone.priceInr,
    isSold: false,
    zoneId: zone.id,
    position: [62, 2.6, 52],
    eyeHeight: SEATED_EYE_HEIGHT,
    lookAt: CRICKET_LOOK_AT,
    fov: 62,
  };
}

export interface ShowSeatItem {
  index: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  ang: number;
  tier: number;
  row: number;
  seatNum: number;
  sold: boolean;
}

/** Shared deterministic Live Show horseshoe seated bowl layout. */
export function buildShowSeatLayout(qualityMode: 'high' | 'low'): ShowSeatItem[] {
  const out: ShowSeatItem[] = [];
  const tiers = [
    { id: 1, rows: 11, rx: 66, rz: 54, y: 2.2, dR: 1.05, dY: 0.62 },
    { id: 2, rows: 10, rx: 81, rz: 67, y: 12.6, dR: 1.15, dY: 0.78 },
  ];
  let idx = 0;
  for (const t of tiers) {
    for (let r = 0; r < t.rows; r++) {
      const rx = t.rx + r * t.dR;
      const rz = t.rz + r * t.dR;
      const y = t.y + r * t.dY;
      const count = qualityMode === 'low' ? 78 : 104;
      for (let i = 0; i < count; i++) {
        const frac = i / (count - 1);
        const ang = -Math.PI * 0.64 + frac * Math.PI * 1.28;
        const x = Math.cos(ang) * rx;
        const z = Math.sin(ang) * rz;
        const sold = ((idx * 1103515245) >>> 0) % 100 < 22;
        out.push({
          index: idx,
          x,
          y,
          z,
          yaw: Math.atan2(-56 - x, -z),
          ang,
          tier: t.id,
          row: r + 1,
          seatNum: i + 1,
          sold,
        });
        idx += 1;
      }
    }
  }
  return out;
}

export function showSeatToViewTarget(
  seat: ShowSeatItem,
  venueId: VenueId,
): SeatViewTarget {
  const venue = getVenueById(venueId);
  const zone = venue.zones.find((z) => z.id === 'balcony') ?? venue.zones[venue.zones.length - 1];
  const tierLabel = seat.tier === 1 ? 'Lower Bowl' : 'Upper Balcony';
  return {
    id: `SHW-${venueId.slice(0, 4).toUpperCase()}-T${seat.tier}-R${String(seat.row).padStart(2, '0')}-S${String(seat.seatNum).padStart(3, '0')}`,
    mode: 'show',
    venueId,
    label: `T${seat.tier} • R${seat.row} • S${seat.seatNum}`,
    tierLabel,
    priceInr: zone.priceInr,
    isSold: seat.sold,
    isStanding: false,
    zoneId: zone.id,
    position: [seat.x, seat.y, seat.z],
    eyeHeight: SEATED_EYE_HEIGHT,
    lookAt: SHOW_STAGE_LOOK_AT,
    fov: 62,
  };
}

/** Standing pit / Front Row / VIP Deck / Backstage / Balcony representative targets. */
export function getShowZoneSeatTarget(
  zoneId: string,
  venueId: VenueId,
  customPos?: [number, number, number],
): SeatViewTarget {
  const venue = getVenueById(venueId);
  const zone = venue.zones.find((z) => z.id === zoneId) ?? venue.zones[0];
  if (zoneId === 'frontrow') {
    const pos: [number, number, number] = customPos ?? [-18, 0.05, 5];
    return {
      id: `SHW-${venueId.slice(0, 4).toUpperCase()}-FRONT-RAIL`,
      mode: 'show',
      venueId,
      label: 'Front-Row Rail',
      tierLabel: 'Standing Pit',
      priceInr: zone.priceInr,
      isSold: false,
      isStanding: true,
      zoneId: zone.id,
      position: pos,
      eyeHeight: STANDING_EYE_HEIGHT,
      lookAt: SHOW_STAGE_LOOK_AT,
      fov: 66,
    };
  }
  if (zoneId === 'gapit') {
    const pos: [number, number, number] = customPos ?? [6, 0.05, 10];
    return {
      id: `SHW-${venueId.slice(0, 4).toUpperCase()}-GA-PIT`,
      mode: 'show',
      venueId,
      label: 'GA Standing Pit',
      tierLabel: 'Standing Pit',
      priceInr: zone.priceInr,
      isSold: false,
      isStanding: true,
      zoneId: zone.id,
      position: pos,
      eyeHeight: STANDING_EYE_HEIGHT,
      lookAt: SHOW_STAGE_LOOK_AT,
      fov: 64,
    };
  }
  if (zoneId === 'vipdeck') {
    return {
      id: `SHW-${venueId.slice(0, 4).toUpperCase()}-VIP-DECK`,
      mode: 'show',
      venueId,
      label: 'VIP Elevated Deck',
      tierLabel: 'Hospitality',
      priceInr: zone.priceInr,
      isSold: false,
      isStanding: true,
      zoneId: zone.id,
      position: [43.5, 8.6, 0],
      eyeHeight: STANDING_EYE_HEIGHT,
      lookAt: SHOW_STAGE_LOOK_AT,
      fov: 58,
    };
  }
  if (zoneId === 'backstage') {
    return {
      id: `SHW-${venueId.slice(0, 4).toUpperCase()}-BACKSTAGE`,
      mode: 'show',
      venueId,
      label: 'Backstage Wing',
      tierLabel: 'All-Access Demo',
      priceInr: zone.priceInr,
      isSold: false,
      isStanding: true,
      zoneId: zone.id,
      position: [-52, 2.8, 28],
      eyeHeight: STANDING_EYE_HEIGHT,
      lookAt: [-18, 5.5, 0],
      fov: 64,
    };
  }
  // Seated bowl balcony
  return {
    id: `SHW-${venueId.slice(0, 4).toUpperCase()}-T2-R06-BAL`,
    mode: 'show',
    venueId,
    label: 'T2 • R6 • Balcony',
    tierLabel: 'Upper Balcony',
    priceInr: zone.priceInr,
    isSold: false,
    isStanding: false,
    zoneId: zone.id,
    position: [64, 16.5, 42],
    eyeHeight: SEATED_EYE_HEIGHT,
    lookAt: SHOW_STAGE_LOOK_AT,
    fov: 62,
  };
}
