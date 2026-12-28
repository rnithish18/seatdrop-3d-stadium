import type { TierId } from '../config/stadiumConfig';
import {
  STATUS_AVAILABLE,
  getSeatDataset,
  getSeatRecord,
  type SeatRecord,
  type SectionSummary,
} from './seats';

export type VibeMetric = 'hype' | 'chill' | 'photos' | 'budget';

export interface SectionVibe {
  sectionKey: string;
  hype: number;
  chill: number;
  photos: number;
  budget: number;
  tag: string;
  tagColor: string;
}

export interface QuizAnswers {
  energy: 'feral' | 'balanced' | 'chill';
  priority: 'view' | 'photos' | 'budget';
  height: 'low' | 'mid' | 'high';
}

export interface VibeRecommendation {
  seat: SeatRecord;
  vibe: SectionVibe;
  matchScore: number;
  blurb: string;
}

function clamp100(n: number): number {
  return Math.max(8, Math.min(99, Math.round(n)));
}

let cachedVibes: Map<string, SectionVibe> | null = null;

export function getSectionVibeMap(): Map<string, SectionVibe> {
  if (cachedVibes) return cachedVibes;

  const ds = getSeatDataset();
  let globalMin = Infinity;
  let globalMax = 0;
  for (const s of ds.sections) {
    if (s.minPrice < globalMin) globalMin = s.minPrice;
    if (s.maxPrice > globalMax) globalMax = s.maxPrice;
  }
  const priceRange = Math.max(1, globalMax - globalMin);

  const map = new Map<string, SectionVibe>();
  for (const sec of ds.sections) {
    const isEnd = sec.standId === 'E' || sec.standId === 'W';
    const isSide = !isEnd;
    const midFrac =
      isSide
        ? 1 - Math.abs(sec.localBlockIndex - 4.5) / 4.5
        : 1 - Math.abs(sec.localBlockIndex - 3.5) / 3.5;

    // Behind-goal lower bowl & supporter corners feel loudest
    const hypeBase = isEnd ? 84 : 62;
    const hypeTier = sec.tierId === 1 ? 14 : sec.tierId === 2 ? 4 : -14;
    const hype = clamp100(hypeBase + hypeTier + (isEnd ? 4 : midFrac * 12));

    // Higher upper deck & outer sideline wings stay calmer
    const chillBase = sec.tierId === 3 ? 84 : sec.tierId === 2 ? 56 : 30;
    const chill = clamp100(chillBase + (isSide ? 10 : -8) + (1 - midFrac) * 10);

    // Sweeping Club Tier (T2) diagonals frame pitch + roof ring + giant LED boards
    const cornerBonus = 1 - Math.abs(midFrac - 0.35);
    const photosTier = sec.tierId === 2 ? 84 : sec.tierId === 3 ? 72 : 60;
    const photos = clamp100(photosTier + cornerBonus * 14);

    // Normalized directly from real INR prices (cheaper -> higher score)
    const avgPrice = (sec.minPrice + sec.maxPrice) * 0.5;
    const budget = clamp100(18 + (1 - (avgPrice - globalMin) / priceRange) * 80);

    let tag = 'BALANCED';
    let tagColor = '#8B5CF6';
    if (hype >= 90) {
      tag = 'ULTRA HYPE';
      tagColor = '#FF2E93';
    } else if (photos >= 88 && sec.tierId === 2) {
      tag = 'MAIN CHARACTER';
      tagColor = '#C6FF00';
    } else if (budget >= 84) {
      tag = 'STEAL DEAL';
      tagColor = '#22D3EE';
    } else if (chill >= 82) {
      tag = 'SOFT VIBES';
      tagColor = '#A78BFA';
    } else if (sec.tierId === 1 && isSide && midFrac > 0.65) {
      tag = 'PITCHSIDE FLEX';
      tagColor = '#C6FF00';
    }

    map.set(sec.key, {
      sectionKey: sec.key,
      hype,
      chill,
      photos,
      budget,
      tag,
      tagColor,
    });
  }

  cachedVibes = map;
  return map;
}

export function getSectionVibe(sectionKey: string): SectionVibe {
  return (
    getSectionVibeMap().get(sectionKey) ?? {
      sectionKey,
      hype: 50,
      chill: 50,
      photos: 50,
      budget: 50,
      tag: 'BALANCED',
      tagColor: '#8B5CF6',
    }
  );
}

export function scoreToHex(metric: VibeMetric, score: number): string {
  const t = Math.max(0, Math.min(1, score / 100));
  if (metric === 'hype') {
    return t > 0.78 ? '#FF2E93' : t > 0.55 ? '#F97316' : '#4C1D95';
  }
  if (metric === 'chill') {
    return t > 0.75 ? '#22D3EE' : t > 0.5 ? '#6366F1' : '#312E81';
  }
  if (metric === 'photos') {
    return t > 0.78 ? '#C6FF00' : t > 0.55 ? '#84CC16' : '#3F3F73';
  }
  // budget
  return t > 0.75 ? '#C6FF00' : t > 0.5 ? '#22D3EE' : '#581C87';
}

export const VIBE_META: Record<
  VibeMetric,
  { label: string; short: string; color: string }
> = {
  hype: { label: 'Hype', short: 'Hype', color: '#FF2E93' },
  chill: { label: 'Chill', short: 'Chill', color: '#22D3EE' },
  photos: { label: 'Best Photos', short: 'Photos', color: '#C6FF00' },
  budget: { label: 'Budget', short: 'Budget', color: '#A78BFA' },
};

export function findMyVibeSeats(answers: QuizAnswers): VibeRecommendation[] {
  const ds = getSeatDataset();
  const vibeMap = getSectionVibeMap();

  const desiredTier: TierId =
    answers.height === 'low' ? 1 : answers.height === 'mid' ? 2 : 3;

  const scored = ds.sections
    .filter((s) => s.available > 0)
    .map((sec: SectionSummary) => {
      const v = vibeMap.get(sec.key)!;
      let score = 0;

      if (answers.energy === 'feral') score += v.hype * 0.9;
      else if (answers.energy === 'chill') score += v.chill * 0.9;
      else score += (v.hype + v.chill) * 0.45;

      if (answers.priority === 'photos') score += v.photos * 0.95;
      else if (answers.priority === 'budget') score += v.budget * 1.05;
      else {
        const isMidline =
          (sec.standId === 'N' || sec.standId === 'S') &&
          sec.localBlockIndex >= 3 &&
          sec.localBlockIndex <= 6;
        score += isMidline ? 88 : 56;
      }

      if (sec.tierId === desiredTier) score += 32;
      else if (Math.abs(sec.tierId - desiredTier) === 1) score += 10;

      return { sec, v, rawScore: score };
    })
    .sort((a, b) => b.rawScore - a.rawScore);

  const picked: VibeRecommendation[] = [];
  const usedSections = new Set<string>();
  const usedStands = new Map<string, number>();

  for (const item of scored) {
    if (picked.length >= 3) break;
    if (usedSections.has(item.sec.key)) continue;
    const standUses = usedStands.get(item.sec.standId) ?? 0;
    if (standUses >= 2 && picked.length < 3) continue;

    const rows = ds.sectionRows.get(item.sec.key) ?? [];
    // Prefer middle rows for clean unobstructed sightlines
    const orderedRows = [...rows].sort(
      (a, b) =>
        Math.abs(a.row - Math.ceil(item.sec.rows * 0.45)) -
        Math.abs(b.row - Math.ceil(item.sec.rows * 0.45)),
    );

    let seatIdx: number | null = null;
    for (const r of orderedRows) {
      if (r.available === 0) continue;
      for (let i = Math.floor(r.count * 0.35); i < r.count; i++) {
        if (ds.status[r.start + i] === STATUS_AVAILABLE) {
          seatIdx = r.start + i;
          break;
        }
      }
      if (seatIdx === null) {
        for (let i = 0; i < r.count; i++) {
          if (ds.status[r.start + i] === STATUS_AVAILABLE) {
            seatIdx = r.start + i;
            break;
          }
        }
      }
      if (seatIdx !== null) break;
    }

    if (seatIdx === null) continue;
    const seat = getSeatRecord(seatIdx);
    usedSections.add(item.sec.key);
    usedStands.set(item.sec.standId, standUses + 1);

    const blurb =
      picked.length === 0
        ? answers.priority === 'budget'
          ? 'Smartest ₹ in the house'
          : answers.energy === 'feral'
            ? 'Peak roar + zero chill'
            : 'Golden-angle hero view'
        : picked.length === 1
          ? answers.priority === 'photos'
            ? 'Story-ready roof & pitch frame'
            : 'Killer sightline, open now'
          : 'Underrated backup pick';

    const matchScore = Math.min(99, Math.max(72, Math.round(74 + (item.rawScore / 230) * 25)));
    picked.push({ seat, vibe: item.v, matchScore, blurb });
  }

  return picked;
}

export interface FanPersonality {
  title: string;
  tagline: string;
  color: string;
  profileVibe: 'hype' | 'chill' | 'photos' | 'budget' | 'balanced';
}

export function getFanPersonality(answers: QuizAnswers): FanPersonality {
  if (answers.energy === 'feral' && answers.height === 'low') {
    return { title: 'ULTRA ROARER', tagline: 'Front-row decibels, zero chill, chants all 90.', color: '#FF2E93', profileVibe: 'hype' };
  }
  if (answers.priority === 'budget') {
    return { title: 'BUDGET LEGEND', tagline: 'Smartest ₹ per thrill in the entire dome.', color: '#22D3EE', profileVibe: 'budget' };
  }
  if (answers.priority === 'photos') {
    return { title: 'GOLDEN HOUR SNIPER', tagline: 'Every row framed like a festival reel.', color: '#C6FF00', profileVibe: 'photos' };
  }
  if (answers.energy === 'chill') {
    return { title: 'TACTICAL BRAIN', tagline: 'Clean midfield sightlines & calm vibes.', color: '#A78BFA', profileVibe: 'chill' };
  }
  return { title: 'ALL-ROUNDER FAN', tagline: 'Balanced hype, sharp view, story-ready seat.', color: '#FACC15', profileVibe: 'balanced' };
}
