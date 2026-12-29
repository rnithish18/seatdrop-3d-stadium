import type { StandId, TierId } from '../config/stadiumConfig';
import {
  STATUS_AVAILABLE,
  formatInr,
  getSeatDataset,
  getSeatRecord,
  type SeatRecord,
  type SectionSummary,
} from './seats';
import { getSectionVibe } from './vibes';

export type HeatmapMode = 'price' | 'popularity' | 'availability' | 'quality';
export type ProfileVibe = 'balanced' | 'hype' | 'chill' | 'photos' | 'budget';

export interface FanProfile {
  name: string;
  maxBudgetInr: number;
  vibe: ProfileVibe;
  preferredTier: TierId | 0; // 0 = any
  exploredSeats: number[]; // recent global seat indices
}

export interface ViewScoreBreakdown {
  total: number; // 0..100 estimated score
  sightline: number;
  distanceM: number; // estimate from pitch center
  angleDeg: number; // estimate off centerline
  elevation: number;
  photo: number;
  label: string;
}

export interface DemandPriceResult {
  baseInr: number;
  demoInr: number;
  surgePct: number;
  tierLabel: string;
}

const PROFILE_KEY = 'seatdrop_fan_profile_v1';

export const DEFAULT_FAN_PROFILE: FanProfile = {
  name: 'Fan #01',
  maxBudgetInr: 4500,
  vibe: 'balanced',
  preferredTier: 0,
  exploredSeats: [],
};

export function loadFanProfile(): FanProfile {
  if (typeof window === 'undefined') return DEFAULT_FAN_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_FAN_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 24) : DEFAULT_FAN_PROFILE.name,
      maxBudgetInr: Math.max(1000, Math.min(10000, Number(parsed.maxBudgetInr) || DEFAULT_FAN_PROFILE.maxBudgetInr)),
      vibe: ['balanced', 'hype', 'chill', 'photos', 'budget'].includes(parsed.vibe) ? parsed.vibe : 'balanced',
      preferredTier: [0, 1, 2, 3].includes(Number(parsed.preferredTier)) ? (Number(parsed.preferredTier) as TierId | 0) : 0,
      exploredSeats: Array.isArray(parsed.exploredSeats) ? parsed.exploredSeats.slice(0, 12).map(Number).filter(Number.isFinite) : [],
    };
  } catch {
    return DEFAULT_FAN_PROFILE;
  }
}

export function saveFanProfile(profile: FanProfile) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}

/**
 * Geometry-based View Score /100 (ESTIMATE — not real architectural survey data).
 */
export function computeSeatViewScore(rec: SeatRecord): ViewScoreBreakdown {
  const distanceM = Math.round(Math.hypot(rec.x, rec.z));
  // Angle from sideline centerline (Z axis = best midfield view)
  const rawAngle = Math.abs(Math.atan2(Math.abs(rec.x), Math.max(1, Math.abs(rec.z))) * (180 / Math.PI));
  const angleDeg = Math.round(rawAngle);

  const distScore = Math.max(38, Math.min(100, Math.round(108 - (distanceM - 44) * 0.88)));
  const sightline = Math.max(42, Math.min(100, Math.round(100 - angleDeg * 0.48)));
  const elevation =
    rec.tier === 2
      ? 96
      : rec.tier === 1
        ? rec.row <= 4
          ? 74
          : 88
        : rec.row <= 10
          ? 79
          : 66;
  const photo = Math.max(40, Math.min(100, Math.round(sightline * 0.45 + elevation * 0.35 + distScore * 0.2)));
  const total = Math.max(
    40,
    Math.min(99, Math.round(sightline * 0.36 + distScore * 0.32 + elevation * 0.22 + photo * 0.1)),
  );
  const label =
    total >= 90
      ? 'Elite View (est.)'
      : total >= 80
        ? 'Great View (est.)'
        : total >= 70
          ? 'Solid View (est.)'
          : 'Upper Value (est.)';

  return { total, sightline, distanceM, angleDeg, elevation, photo, label };
}

/**
 * Deterministic demand-based DEMO pricing derived from fixed-seed section occupancy.
 * Always clearly labeled as Simulated DEMO pricing.
 */
export function computeDemandPrice(
  rec: SeatRecord,
  section: SectionSummary | undefined,
  enabled: boolean,
): DemandPriceResult {
  const baseInr = rec.priceInr;
  if (!enabled || !section) {
    return { baseInr, demoInr: baseInr, surgePct: 0, tierLabel: 'Base' };
  }
  const occupancy = section.total > 0 ? 1 - section.available / section.total : 0.3;
  // Add gentle deterministic tier/stand demand weight
  const standBoost = rec.stand === 'S' || rec.stand === 'N' ? 0.08 : 0.02;
  const tierBoost = rec.tier === 2 ? 0.07 : rec.tier === 1 ? 0.04 : 0;
  const rawPct = Math.round(Math.max(0, Math.min(28, (occupancy - 0.18) * 52 + (standBoost + tierBoost) * 100)));
  const demoInr = Math.round((baseInr * (1 + rawPct / 100)) / 50) * 50;
  const tierLabel = rawPct >= 18 ? 'High Demand' : rawPct >= 10 ? 'Warm' : 'Standard';
  return { baseInr, demoInr, surgePct: rawPct, tierLabel };
}

export const HEATMAP_META: Record<
  HeatmapMode,
  { id: HeatmapMode; label: string; low: string; high: string; note: string }
> = {
  price: {
    id: 'price',
    label: 'Price',
    low: '₹1,299',
    high: '₹4,999+',
    note: 'Simulated INR pricing curve',
  },
  popularity: {
    id: 'popularity',
    label: 'Popularity',
    low: 'Low',
    high: 'Hot',
    note: 'Simulated demand from occupancy',
  },
  availability: {
    id: 'availability',
    label: 'Seats Left',
    low: 'Few',
    high: 'Open',
    note: 'Fixed-seed open inventory',
  },
  quality: {
    id: 'quality',
    label: 'View Quality',
    low: 'Value',
    high: 'Elite',
    note: 'Geometry-based estimate /100',
  },
};

function lerpHex(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - c) + ((b >> 16) & 255) * c);
  const g = Math.round(((a >> 8) & 255) * (1 - c) + ((b >> 8) & 255) * c);
  const bl = Math.round((a & 255) * (1 - c) + (b & 255) * c);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

/** O(1) section heatmap lookup for the 60,304 InstancedMesh bowl. */
export function computeSectionHeatmapHex(
  mode: HeatmapMode,
  sec: SectionSummary,
  demandEnabled: boolean,
): string {
  if (mode === 'price') {
    const avg = (sec.minPrice + sec.maxPrice) * 0.5 * (demandEnabled ? 1.09 : 1);
    const t = (avg - 1250) / 3800;
    return lerpHex('#22D3EE', '#FF2E93', t);
  }
  if (mode === 'popularity') {
    const occ = sec.total > 0 ? 1 - sec.available / sec.total : 0.3;
    const boost = sec.standId === 'S' || sec.standId === 'N' ? 0.14 : 0;
    const t = (occ - 0.15 + boost) / 0.45;
    return lerpHex('#3B82F6', '#FF2E93', t);
  }
  if (mode === 'availability') {
    const frac = sec.total > 0 ? sec.available / sec.total : 0.5;
    return lerpHex('#F97316', '#C6FF00', (frac - 0.45) / 0.4);
  }
  // quality estimate
  const score =
    (sec.tierId === 2 ? 0.85 : sec.tierId === 1 ? 0.72 : 0.38) +
    (sec.standId === 'S' || sec.standId === 'N' ? 0.14 : -0.1);
  return lerpHex('#6366F1', '#C6FF00', score);
}

export interface RankedSeat {
  seat: SeatRecord;
  viewScore: ViewScoreBreakdown;
  pricing: DemandPriceResult;
  rankScore: number;
  reason: string;
}

function sampleRepresentativeSeats(): SeatRecord[] {
  const ds = getSeatDataset();
  const list: SeatRecord[] = [];
  for (const sec of ds.sections) {
    const rows = ds.sectionRows.get(sec.key) ?? [];
    if (rows.length === 0) continue;
    const pickRows = [rows[Math.min(2, rows.length - 1)], rows[Math.floor(rows.length / 2)], rows[Math.max(0, rows.length - 3)]];
    for (const r of pickRows) {
      const mid = r.start + Math.floor(r.count * 0.5);
      for (let off = 0; off < r.count; off++) {
        const gi = r.start + ((mid - r.start + off) % r.count);
        if (ds.status[gi] === STATUS_AVAILABLE) {
          list.push(getSeatRecord(gi));
          break;
        }
      }
    }
  }
  return list;
}

export function recommendSeats(
  profile: FanProfile,
  demandEnabled: boolean,
  count = 5,
): RankedSeat[] {
  const ds = getSeatDataset();
  const candidates = sampleRepresentativeSeats();
  const ranked: RankedSeat[] = [];

  for (const seat of candidates) {
    const sec = ds.sectionMap.get(seat.sectionKey);
    const pricing = computeDemandPrice(seat, sec, demandEnabled);
    const viewScore = computeSeatViewScore(seat);
    const vibe = getSectionVibe(seat.sectionKey);

    let score = viewScore.total * 0.55;
    if (pricing.demoInr <= profile.maxBudgetInr) score += 22;
    else score -= Math.min(30, (pricing.demoInr - profile.maxBudgetInr) / 140);

    if (profile.preferredTier !== 0 && seat.tier === profile.preferredTier) score += 14;
    if (profile.vibe === 'hype') score += vibe.hype * 0.28;
    else if (profile.vibe === 'chill') score += vibe.chill * 0.28;
    else if (profile.vibe === 'photos') score += vibe.photos * 0.28;
    else if (profile.vibe === 'budget') score += vibe.budget * 0.34;
    else score += (vibe.hype + vibe.photos) * 0.14;

    const reason =
      pricing.demoInr <= profile.maxBudgetInr && viewScore.total >= 86
        ? 'Top view under budget'
        : profile.vibe === 'hype'
          ? 'Max crowd energy'
          : profile.vibe === 'budget'
            ? 'Strong value pick'
            : vibe.tag;

    ranked.push({
      seat,
      viewScore,
      pricing,
      rankScore: Math.round(score),
      reason,
    });
  }

  // Ensure diverse sections
  ranked.sort((a, b) => b.rankScore - a.rankScore);
  const picked: RankedSeat[] = [];
  const usedSec = new Set<string>();
  for (const item of ranked) {
    if (usedSec.has(item.seat.sectionKey)) continue;
    usedSec.add(item.seat.sectionKey);
    picked.push(item);
    if (picked.length >= count) break;
  }
  return picked;
}

export function searchSeats(
  rawQuery: string,
  profile: FanProfile,
  demandEnabled: boolean,
  limit = 6,
): RankedSeat[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return recommendSeats(profile, demandEnabled, limit);

  const ds = getSeatDataset();
  let maxPrice = Infinity;
  const underMatch = q.match(/(?:under|below|max|<)\s*₹?\s*(\d{3,5})/);
  if (underMatch) maxPrice = Number(underMatch[1]);
  else if (q.includes('cheap') || q.includes('budget')) maxPrice = 1800;

  let standFilter: StandId | null = null;
  if (/\bnorth\b/.test(q)) standFilter = 'N';
  else if (/\bsouth\b/.test(q)) standFilter = 'S';
  else if (/\beast\b/.test(q)) standFilter = 'E';
  else if (/\bwest\b/.test(q)) standFilter = 'W';

  let tierFilter: TierId | null = null;
  if (/\b(t1|tier\s*1|lower|front|pitch)\b/.test(q)) tierFilter = 1;
  else if (/\b(t2|tier\s*2|club|mid)\b/.test(q)) tierFilter = 2;
  else if (/\b(t3|tier\s*3|upper|top|deck)\b/.test(q)) tierFilter = 3;

  const blockMatch = q.match(/\b([nesw]0?\d)\b/);
  const blockCodeFilter = blockMatch
    ? `${blockMatch[1][0].toUpperCase()}${blockMatch[1].slice(1).padStart(2, '0')}`
    : null;

  const rowMatch = q.match(/\b(?:row|r)\s*(\d{1,2})\b/);
  const rowFilter = rowMatch ? Number(rowMatch[1]) : null;

  const results: RankedSeat[] = [];
  for (const sec of ds.sections) {
    if (standFilter && sec.standId !== standFilter) continue;
    if (tierFilter && sec.tierId !== tierFilter) continue;
    if (blockCodeFilter && sec.blockCode !== blockCodeFilter) continue;
    const rows = ds.sectionRows.get(sec.key) ?? [];
    for (const r of rows) {
      if (rowFilter !== null && r.row !== rowFilter) continue;
      if (rowFilter === null && r.row !== rows[Math.floor(rows.length / 2)]?.row && r.row !== rows[0]?.row) continue;
      for (let off = 0; off < r.count; off++) {
        const gi = r.start + off;
        if (ds.status[gi] !== STATUS_AVAILABLE) continue;
        const seat = getSeatRecord(gi);
        const pricing = computeDemandPrice(seat, sec, demandEnabled);
        if (pricing.demoInr > maxPrice) continue;
        const viewScore = computeSeatViewScore(seat);
        const rankScore =
          viewScore.total +
          (q.includes('photo') ? viewScore.photo * 0.4 : 0) +
          (q.includes('cheap') || q.includes('budget') ? (5500 - pricing.demoInr) / 100 : 0) +
          (q.includes('best') || q.includes('view') ? viewScore.sightline * 0.35 : 0);
        results.push({
          seat,
          viewScore,
          pricing,
          rankScore: Math.round(rankScore),
          reason: `${sec.tierName} • ${viewScore.distanceM}m est.`,
        });
        break; // one representative seat per row
      }
      if (results.length > 180) break;
    }
  }

  results.sort((a, b) => b.rankScore - a.rankScore);
  const deduped: RankedSeat[] = [];
  const seen = new Set<string>();
  for (const item of results) {
    if (seen.has(item.seat.sectionKey)) continue;
    seen.add(item.seat.sectionKey);
    deduped.push(item);
    if (deduped.length >= limit) break;
  }
  return deduped;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  seats?: RankedSeat[];
}

/**
 * Local rule-based stadium assistant (zero external APIs, zero cost).
 */
export function answerAssistantQuery(
  input: string,
  profile: FanProfile,
  demandEnabled: boolean,
): { text: string; seats?: RankedSeat[] } {
  const q = input.trim().toLowerCase();
  if (!q) {
    return {
      text: 'Ask me for seats (e.g. "best under ₹2,000", "south club tier", "row 5"), pricing, gates, squad booking, or modes!',
    };
  }
  if (q.includes('surge') || q.includes('demand') || q.includes('dynamic')) {
    return {
      text: 'Demand-based pricing here is a SIMULATED demo curve (+0% to +28%) based on each block’s fixed-seed occupancy. Toggle "Demand DEMO" in Heatmap or the floating seat card to compare against base INR fares.',
    };
  }
  if (q.includes('squad') || q.includes('group') || q.includes('family') || q.includes('together')) {
    return {
      text: 'Open the Squad pill in the top bar to lock 2–8 side-by-side aisle-free seats in the same row, split the INR total, toggle Family Booking (25% demo kid discount), and share a fixed-seed URL.',
    };
  }
  if (q.includes('cricket') || q.includes('show') || q.includes('concert') || q.includes('india')) {
    return {
      text: 'Click the bright lime Modes pill at top-left to explore India Edition venues: Football (Salt Lake-inspired derby), Cricket (oversized circular dome + Hit Six + chants), and Live Shows (EDM/Bollywood/Regional + GA Pit).',
    };
  }
  if (q.includes('hold') || q.includes('timer') || q.includes('reserve')) {
    return {
      text: 'Select any available seat and tap "Hold 5m" in the Floating Seat Panel to start a local 5-minute DEMO hold countdown. No real payment or backend lock is used.',
    };
  }
  if (q.includes('compare') || q.includes('t1 vs t2') || q.includes('vs')) {
    const t1 = searchSeats('t1 south', profile, demandEnabled, 1)[0];
    const t2 = searchSeats('t2 south', profile, demandEnabled, 1)[0];
    const picks = [t1, t2].filter(Boolean) as RankedSeat[];
    return {
      text: 'Club Tier (T2) usually scores higher for tactical sightline and photos (est.), while Lower Bowl (T1) gives closer pitch roar. Pin Seat A & B in the Floating Seat Panel to compare live 3D POVs side by side!',
      seats: picks,
    };
  }
  if (q.includes('gate') || q.includes('parking') || q.includes('food')) {
    return {
      text: 'Tap the Twin pill in the top bar for our clickable Digital Twin: Gates, Street Food Map, Merch, Parking P1–P4 routes, Accessible step-free bays, and the 5-phase Matchday Simulator!',
    };
  }
  if (q.includes('drone') || q.includes('fly')) {
    return {
      text: 'Open God Mode (amber God pill) to launch Drone Mode: Free Fly (WASD/Arrows + Q/E), Orbit, or Land directly at your selected seat!',
    };
  }
  if (q.includes('god mode') || q.includes('mood') || q.includes('entrance') || q.includes('walkout')) {
    return {
      text: 'Tap the amber God pill in the top bar for God Mode: 6 Stadium Mood presets, Roof X-Ray, lights, weather, fireworks, Crowd Roar slider, Team Entrance walkout, Drone Mode & Teleport Seat!',
    };
  }
  if (q.includes('skin') || q.includes('poster') || q.includes('fan wall')) {
    return {
      text: 'Drop any ticket to try the animated Skin Lab (Holo/Gold/Cyber/Sunset/Pitch) and download a 1080×1920 Main Character Poster. Open Labs → Fan Wall for local preset reactions!',
    };
  }
  if (q.includes('view') || q.includes('score')) {
    return {
      text: 'View Score (/100) is a deterministic geometry estimate combining distance from pitch center, angle off midfield centerline, tier elevation, and photo framing. Tap any seat to inspect its breakdown!',
    };
  }

  const hits = searchSeats(q, profile, demandEnabled, 3);
  if (hits.length > 0) {
    const top = hits[0];
    return {
      text: `Found ${hits.length} solid demo picks matching "${input}". Top match: ${top.seat.blockCode} • R${top.seat.row} • S${top.seat.number} (${formatInr(top.pricing.demoInr)} DEMO, View ${top.viewScore.total}/100 est.).`,
      seats: hits,
    };
  }
  return {
    text: 'I did not find seats matching that exact filter. Try "best under 2000", "club tier north", "budget upper", or ask about Squad, Hold, or Demand pricing.',
  };
}
