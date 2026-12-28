import { useEffect, useMemo, useState } from 'react';
import { Award, Crown, Download, Ticket, X } from 'lucide-react';
import {
  buildCollectibleStub,
  loadCollectibles,
  saveCollectible,
  type CollectibleStub,
} from '../data/collectibles';
import { calcSquadPricing } from '../data/mockCheckout';
import { formatInr, getSeatDataset, getSeatRecord } from '../data/seats';
import { getVenueById, SHOW_THEME_META } from '../data/venues';
import {
  VIP_UPGRADE_DELTA_INR,
  useSeatDropStore,
} from '../store/useSeatDropStore';
import { VIP_SKYBOX_POSE } from '../three/CameraRig';
import { captureViewSnapshot } from '../utils/capture';
import { generateStoryCardDataUrl, triggerPngDownload } from '../utils/storyCard';
import { HolographicTicket } from './HolographicTicket';

export function CheckoutModal() {
  const ticketModalOpen = useSeatDropStore((s) => s.ticketModalOpen);
  const ticketModalTab = useSeatDropStore((s) => s.ticketModalTab);
  const setTicketModalTab = useSeatDropStore((s) => s.setTicketModalTab);
  const closeTicketModal = useSeatDropStore((s) => s.closeTicketModal);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const ticketMode = useSeatDropStore((s) => s.ticketMode);
  const squadSeatIndices = useSeatDropStore((s) => s.squadSeatIndices);
  const familyMode = useSeatDropStore((s) => s.familyMode);
  const kidCount = useSeatDropStore((s) => s.kidCount);
  const isVipUpgraded = useSeatDropStore((s) => s.isVipUpgraded);
  const seatPovSnapshot = useSeatDropStore((s) => s.seatPovSnapshot);
  const vipPovSnapshot = useSeatDropStore((s) => s.vipPovSnapshot);
  const openVipCompare = useSeatDropStore((s) => s.openVipCompare);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const selectedZoneId = useSeatDropStore((s) => s.selectedZoneId);
  const showTheme = useSeatDropStore((s) => s.showTheme);
  const venue = getVenueById(activeVenueId);

  const [savedList, setSavedList] = useState<CollectibleStub[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busyCard, setBusyCard] = useState(false);

  const ds = useMemo(() => getSeatDataset(), []);
  const targetSeatIdx = selectedSeatIndex ?? ds.sampleUpperSeatIndex;

  useEffect(() => {
    if (ticketModalOpen) {
      setSavedList(loadCollectibles());
      setStatusMsg(null);
    }
  }, [ticketModalOpen]);

  const activeStub = useMemo(() => {
    if (activeMode !== 'football') {
      const zone = venue.zones.find((z) => z.id === selectedZoneId) ?? venue.zones[0];
      const themeLabel =
        activeMode === 'show' ? SHOW_THEME_META[showTheme].label.toUpperCase() : 'CRICKET';
      return {
        id: `SD-LOCAL-${venue.id}-${zone.id}-${Date.now().toString(36).toUpperCase()}`,
        seatId: `${venue.id.slice(0, 6).toUpperCase()}-${zone.id.toUpperCase()}`,
        editionNumber: (zone.seatsLeft % 900) + 12,
        totalSupply: Math.max(1200, zone.seatsLeft + 2500),
        rarity: zone.badge === 'BACKSTAGE' || zone.badge === 'VIP' || zone.badge === 'VIP DECK' ? 'PLATINUM' as const : 'HOLO' as const,
        rarityColor: zone.badge === 'VIP' || zone.badge === 'VIP DECK' ? '#F5B942' : '#C6FF00',
        seatLabel: `${zone.label.toUpperCase()}`,
        priceInr: zone.priceInr,
        isVip: zone.id === 'vipdeck' || zone.id === 'pavilion',
        isSquad: false,
        vibeTag: activeMode === 'show' ? `MEMORY TICKET • ${themeLabel}` : 'CRICKET PASS • DEMO',
        droppedAt: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        povSnapshot: seatPovSnapshot,
        eventTitle: venue.eventTitle,
        venueName: `${venue.name} • ${venue.city}`,
        subtitle: venue.inspiredBy,
        modeLabel: activeMode === 'show' ? 'LIVE SHOW MEMORY' : 'CRICKET PASS',
        footerNote: venue.showDetails?.acousticNote ?? 'Fictional match & demo QR only',
      };
    }

    const rec = getSeatRecord(targetSeatIdx);
    const hasSquad = ticketMode === 'squad' && squadSeatIndices.length > 1;
    const baseTotal = hasSquad
      ? calcSquadPricing(squadSeatIndices, familyMode, kidCount).total
      : rec.priceInr;
    const priceInr = isVipUpgraded ? baseTotal + VIP_UPGRADE_DELTA_INR : baseTotal;
    const stub = buildCollectibleStub(targetSeatIdx, {
      totalSupply: ds.totalSeats,
      isVip: isVipUpgraded,
      priceInr,
      squadIndices: hasSquad ? squadSeatIndices : undefined,
      povSnapshot: isVipUpgraded ? vipPovSnapshot ?? seatPovSnapshot : seatPovSnapshot,
    });
    if (activeVenueId !== 'pulse-arena') {
      return {
        ...stub,
        eventTitle: venue.eventTitle,
        venueName: `${venue.name} • ${venue.city}`,
        subtitle: venue.inspiredBy,
      };
    }
    return stub;
  }, [
    activeMode,
    activeVenueId,
    venue,
    selectedZoneId,
    showTheme,
    targetSeatIdx,
    ticketMode,
    squadSeatIndices,
    familyMode,
    kidCount,
    isVipUpgraded,
    ds.totalSeats,
    seatPovSnapshot,
    vipPovSnapshot,
  ]);

  if (!ticketModalOpen) return null;

  const handleDownloadStory = async () => {
    setBusyCard(true);
    setStatusMsg('Rendering 1080×1920 story card...');
    try {
      const dataUrl = await generateStoryCardDataUrl(activeStub);
      triggerPngDownload(dataUrl, `seatdrop-demo-${activeStub.seatId}.png`);
      setStatusMsg('Story card PNG downloaded (1080×1920)!');
    } catch {
      setStatusMsg('Could not generate story card.');
    } finally {
      setBusyCard(false);
    }
  };

  const handleSaveCollectible = () => {
    const next = saveCollectible(activeStub);
    setSavedList(next);
    setStatusMsg('Saved to local My Drops vault (no blockchain / no NFT)!');
  };

  const handleVipClick = () => {
    const rec = getSeatRecord(targetSeatIdx);
    const seatSnap =
      seatPovSnapshot ??
      captureViewSnapshot({
        position: [rec.x, rec.y + 1.18, rec.z],
        lookAt: [0, 2.0, 0],
        fov: 62,
      });
    const vipSnap =
      vipPovSnapshot ??
      captureViewSnapshot({
        position: VIP_SKYBOX_POSE.position,
        lookAt: VIP_SKYBOX_POSE.target,
        fov: VIP_SKYBOX_POSE.fov,
      });
    openVipCompare(seatSnap, vipSnap);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-void/72 backdrop-blur-sm">
      <div className="glass-card rounded-3xl p-3.5 sm:p-4 w-full max-w-lg border-violet/45 shadow-2xl max-h-[94vh] overflow-y-auto chip-scroll">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div>
            <div className="flex items-center gap-2">
              <Ticket className="w-5 h-5 text-lime" />
              <h2 className="font-display-tight text-2xl sm:text-3xl text-ink leading-none">
                {ticketModalTab === 'ticket' ? 'TICKET DROPPED' : 'MY DROPS'}
              </h2>
              <span className="sticker-badge bg-pink text-ink text-[8px]">DEMO</span>
            </div>
            <p className="text-[10px] font-mono text-muted mt-0.5">
              Tilt card with mouse/phone • Demo only — no real payment, no blockchain
            </p>
          </div>
          <button
            type="button"
            onClick={closeTicketModal}
            className="text-muted hover:text-ink p-1 cursor-pointer"
            aria-label="Close ticket modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 bg-white/5 rounded-xl p-1 mb-3">
          <button
            type="button"
            onClick={() => setTicketModalTab('ticket')}
            className={`rounded-lg py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
              ticketModalTab === 'ticket' ? 'bg-lime text-void' : 'text-muted hover:text-ink'
            }`}
          >
            Holographic Ticket
          </button>
          <button
            type="button"
            onClick={() => setTicketModalTab('drops')}
            className={`rounded-lg py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
              ticketModalTab === 'drops' ? 'bg-violet text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            Collectibles ({savedList.length})
          </button>
        </div>

        {ticketModalTab === 'ticket' ? (
          <div className="flex flex-col gap-3">
            <HolographicTicket stub={activeStub} />

            {statusMsg && (
              <div className="text-center text-[11px] font-mono text-lime">{statusMsg}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busyCard}
                onClick={handleDownloadStory}
                className="rounded-xl bg-lime hover:brightness-110 text-void font-mono text-[11px] font-bold uppercase tracking-wider py-2.5 px-3 flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{busyCard ? 'Rendering...' : '1080×1920 Story'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveCollectible}
                className="rounded-xl bg-violet hover:brightness-110 text-ink font-mono text-[11px] font-bold uppercase tracking-wider py-2.5 px-3 flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Award className="w-4 h-4" />
                <span>Save Collectible</span>
              </button>
            </div>

            {activeMode === 'football' && !isVipUpgraded && (
              <button
                type="button"
                onClick={handleVipClick}
                className="w-full rounded-xl border border-amber-300/50 bg-amber-300/12 hover:bg-amber-300 hover:text-void text-amber-200 font-mono text-[11px] font-bold uppercase tracking-wider py-2.5 px-3 flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Crown className="w-4 h-4" />
                <span>Upgrade to VIP Skybox & Compare Views</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="text-[10px] font-mono text-amber-200 bg-amber-300/10 border border-amber-300/25 rounded-xl px-3 py-2">
              Stored locally in your browser (`localStorage`). Zero blockchain, zero crypto, zero NFTs.
            </div>
            {savedList.length === 0 ? (
              <div className="text-center font-mono text-xs text-muted py-8">
                No collectibles yet — save your holographic ticket!
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {savedList.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white/5 border border-white/10 p-2.5 flex items-center gap-3"
                  >
                    <div className="w-20 h-12 rounded-xl overflow-hidden bg-void-elev shrink-0 border border-white/10">
                      {item.povSnapshot && (
                        <img
                          src={item.povSnapshot}
                          alt={item.seatLabel}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 font-mono">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[8px] font-bold px-1.5 py-0.5 rounded-full text-void"
                          style={{ backgroundColor: item.rarityColor }}
                        >
                          {item.rarity}
                        </span>
                        <span className="text-[10px] text-lime font-bold">
                          #{String(item.editionNumber).padStart(5, '0')}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-ink truncate mt-0.5">
                        {item.seatLabel}
                      </div>
                      <div className="text-[9px] text-muted">
                        {formatInr(item.priceInr)} DEMO • {item.droppedAt}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
