import { calcSquadPricing } from './mockCheckout';
import { getSeatDataset, getSeatRecord } from './seats';
import { computeDemandPrice, computeSeatViewScore } from './smart';
import { getVenueById, SHOW_THEME_META, type EventMode, type ShowTheme, type VenueId } from './venues';
import { buildCollectibleStub, type CollectibleStub } from './collectibles';
import type { SeatViewTarget } from './seatView';

export interface UnifiedBookingInput {
  mode: EventMode;
  venueId: VenueId;
  seatIndex: number;
  selectedZoneId: string | null;
  seatView?: SeatViewTarget | null;
  showTheme: ShowTheme;
  isVip: boolean;
  isSquad: boolean;
  squadIndices: number[];
  familyMode: boolean;
  kidCount: number;
  demandPricingEnabled: boolean;
  vipDeltaInr: number;
  povSnapshot: string | null;
}

/**
 * Single shared DEMO booking engine for Cricket, Football, and Live Shows.
 * Client-side only — zero backend, zero real payments, zero blockchain.
 */
export function buildUnifiedBookingStub(input: UnifiedBookingInput): CollectibleStub {
  const ds = getSeatDataset();
  const venue = getVenueById(input.venueId);

  if (input.mode !== 'football') {
    const sv = input.seatView;
    const zone = venue.zones.find((z) => z.id === (sv?.zoneId ?? input.selectedZoneId)) ?? venue.zones[0];
    const themeLabel =
      input.mode === 'show' ? SHOW_THEME_META[input.showTheme].label.toUpperCase() : 'CRICKET';
    const surgePct = input.demandPricingEnabled ? Math.min(18, Math.round((1000 / Math.max(200, zone.seatsLeft)) * 6)) : 0;
    const baseFare = sv?.priceInr ?? zone.priceInr;
    const priceInr = Math.round((baseFare * (1 + surgePct / 100)) / 50) * 50;
    return {
      id: `SD-LOCAL-${venue.id}-${sv ? sv.id : zone.id}-${Date.now().toString(36).toUpperCase()}`,
      seatId: sv ? sv.id : `${venue.id.slice(0, 6).toUpperCase()}-${zone.id.toUpperCase()}`,
      editionNumber: (zone.seatsLeft % 900) + 12,
      totalSupply: Math.max(1200, zone.seatsLeft + 2500),
      rarity:
        zone.badge === 'BACKSTAGE' || zone.badge === 'VIP' || zone.badge === 'VIP DECK'
          ? 'PLATINUM'
          : 'HOLO',
      rarityColor:
        zone.badge === 'VIP' || zone.badge === 'VIP DECK' ? '#F5B942' : '#C6FF00',
      seatLabel: sv ? sv.label.toUpperCase() : zone.label.toUpperCase(),
      priceInr,
      isVip: zone.id === 'vipdeck' || zone.id === 'pavilion',
      isSquad: false,
      vibeTag:
        input.mode === 'show'
          ? `MEMORY UNLOCKED • ${themeLabel}`
          : 'CRICKET PASS • DEMO',
      droppedAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      povSnapshot: input.povSnapshot,
      eventTitle: venue.eventTitle,
      venueName: `${venue.name} • ${venue.city}`,
      subtitle: sv ? `${sv.tierLabel} • ${venue.inspiredBy}` : venue.inspiredBy,
      modeLabel: input.mode === 'show' ? 'UNLOCKED MEMORY' : sv ? 'REAL SEAT POV' : 'CRICKET PASS',
      footerNote: venue.showDetails?.acousticNote ?? 'Fictional match & demo QR only',
    };
  }

  const rec = getSeatRecord(input.seatIndex);
  const sec = ds.sectionMap.get(rec.sectionKey);
  const viewScore = computeSeatViewScore(rec);
  const hasSquad = input.isSquad && input.squadIndices.length > 1;
  const demand = computeDemandPrice(rec, sec, input.demandPricingEnabled);
  const baseTotal = hasSquad
    ? calcSquadPricing(input.squadIndices, input.familyMode, input.kidCount).total
    : demand.demoInr;
  const priceInr = input.isVip ? baseTotal + input.vipDeltaInr : baseTotal;
  const stub = buildCollectibleStub(input.seatIndex, {
    totalSupply: ds.totalSeats,
    isVip: input.isVip,
    priceInr,
    squadIndices: hasSquad ? input.squadIndices : undefined,
    povSnapshot: input.povSnapshot,
  });

  const flexLine =
    input.isVip
      ? 'GLASS SUITE FLEX'
      : hasSquad
        ? 'SQUAD LOCKED IN'
        : viewScore.total >= 90
          ? 'MAIN CHARACTER VIEW'
          : viewScore.total >= 80
            ? 'THIS VIEW GOES HARD'
            : 'LOCKED IN & LOUD';

  return {
    ...stub,
    eventTitle: input.venueId === 'pulse-arena' ? undefined : venue.eventTitle,
    venueName: input.venueId === 'pulse-arena' ? undefined : `${venue.name} • ${venue.city}`,
    subtitle: input.venueId === 'pulse-arena' ? `${flexLine} • View ${viewScore.total}/100 est.` : venue.inspiredBy,
    vibeTag: hasSquad ? `SQUAD DROP • ${stub.vibeTag}` : `${flexLine}`,
  };
}
