import { MATCH } from '../config/match';
import { getSeatRecord, type SeatRecord } from '../data/seats';
import { getSectionVibe } from '../data/vibes';

export interface CollectibleStub {
  id: string;
  seatId: string;
  editionNumber: number;
  totalSupply: number;
  rarity: 'PLATINUM' | 'NEON RARE' | 'HOLO' | 'CLASSIC';
  rarityColor: string;
  seatLabel: string;
  priceInr: number;
  isVip: boolean;
  isSquad: boolean;
  squadLabel?: string;
  vibeTag: string;
  droppedAt: string;
  povSnapshot: string | null;
  eventTitle?: string;
  venueName?: string;
  subtitle?: string;
  modeLabel?: string;
  footerNote?: string;
}

const STORAGE_KEY = 'seatdrop_local_collectibles_v1';

export function computeRarity(rec: SeatRecord, isVip: boolean): {
  rarity: CollectibleStub['rarity'];
  color: string;
} {
  if (isVip) return { rarity: 'PLATINUM', color: '#F5B942' };
  const vibe = getSectionVibe(rec.sectionKey);
  if (rec.tier === 2 && vibe.photos >= 88) return { rarity: 'HOLO', color: '#C6FF00' };
  if (rec.tier === 1 && vibe.hype >= 85) return { rarity: 'NEON RARE', color: '#FF2E93' };
  return { rarity: 'CLASSIC', color: '#8B5CF6' };
}

export function buildCollectibleStub(
  seatIndex: number,
  options: {
    totalSupply: number;
    isVip: boolean;
    priceInr: number;
    squadIndices?: number[];
    povSnapshot: string | null;
  },
): CollectibleStub {
  const rec = getSeatRecord(seatIndex);
  const { rarity, color } = computeRarity(rec, options.isVip);
  const vibe = getSectionVibe(rec.sectionKey);
  const isSquad = (options.squadIndices?.length ?? 0) > 1;
  let squadLabel: string | undefined;
  if (isSquad && options.squadIndices) {
    const first = getSeatRecord(options.squadIndices[0]);
    const last = getSeatRecord(options.squadIndices[options.squadIndices.length - 1]);
    squadLabel = `${first.blockCode} • R${first.row} • S${first.number}–S${last.number}`;
  }

  return {
    id: `SD-LOCAL-${rec.id}-${Date.now().toString(36).toUpperCase()}`,
    seatId: options.isVip ? `VIP-SKYBOX-S${String((seatIndex % 28) + 1).padStart(2, '0')}` : rec.id,
    editionNumber: (seatIndex % options.totalSupply) + 1,
    totalSupply: options.totalSupply,
    rarity,
    rarityColor: color,
    seatLabel: options.isVip
      ? `VIP SKYBOX • SUITE ${String((seatIndex % 28) + 1).padStart(2, '0')}`
      : `${rec.blockCode} • T${rec.tier} • R${rec.row} • S${rec.number}`,
    priceInr: options.priceInr,
    isVip: options.isVip,
    isSquad,
    squadLabel,
    vibeTag: options.isVip ? 'VIP HOSPITALITY' : vibe.tag,
    droppedAt: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    povSnapshot: options.povSnapshot,
  };
}

export function loadCollectibles(): CollectibleStub[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCollectible(stub: CollectibleStub): CollectibleStub[] {
  const existing = loadCollectibles();
  // Avoid exact duplicate of same seat back-to-back
  const deduped = existing.filter((x) => x.seatId !== stub.seatId);
  const next = [stub, ...deduped].slice(0, 12);
  try {
    // Store without huge base64 strings if quota is tight
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    try {
      const lean = next.map((x) => ({ ...x, povSnapshot: null }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lean));
    } catch {
      // Ignore storage failures cleanly
    }
  }
  return next;
}

export function buildDemoQrPayload(stub: CollectibleStub): string {
  return [
    'SEATDROP-DEMO',
    'NOT-A-REAL-TICKET',
    'NO-BLOCKCHAIN',
    `${MATCH.home.short}vs${MATCH.away.short}`,
    stub.seatId,
    `ED:${stub.editionNumber}/${stub.totalSupply}`,
  ].join('|');
}
