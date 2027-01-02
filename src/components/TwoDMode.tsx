import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Check,
  Eye,
  HelpCircle,
  Moon,
  Music,
  RefreshCw,
  Sun,
  Sunset,
  Ticket,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import { STANDS, type StandId } from '../config/stadiumConfig';
import type { TimeOfDay } from '../config/theme';
import {
  buildSquadShareUrl,
  calcSquadPricing,
  findBestSquadCluster,
} from '../data/mockCheckout';
import {
  STATUS_AVAILABLE,
  formatInr,
  getSeatDataset,
  getSeatRecord,
} from '../data/seats';
import {
  buildCricketSeatLayout,
  buildShowSeatLayout,
  cricketSeatToViewTarget,
  footballSeatToViewTarget,
  getCricketZoneSeatTarget,
  getShowZoneSeatTarget,
  showSeatToViewTarget,
  type SeatViewTarget,
} from '../data/seatView';
import {
  SHOW_THEME_META,
  VENUES,
  getVenueById,
  type EventMode,
  type ShowTheme,
} from '../data/venues';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { captureViewSnapshot } from '../utils/capture';
import { runPlainWebGlProbe } from '../utils/webglProbe';
import { TwoDPovCanvas } from './TwoDPovCanvas';

const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string; Icon: typeof Sun }> = [
  { id: 'day', label: 'Day', Icon: Sun },
  { id: 'golden', label: 'Golden', Icon: Sunset },
  { id: 'night', label: 'Night', Icon: Moon },
];

const SHOW_THEMES: ShowTheme[] = ['edm', 'bollywood', 'regional'];

function makeFootballStandPath(angleStart: number, angleEnd: number, rxIn: number, rzIn: number, rxOut: number, rzOut: number): string {
  const segs = 16;
  const ptsOut: string[] = [];
  const ptsIn: string[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = angleStart + (i / segs) * (angleEnd - angleStart);
    const ox = 200 + Math.cos(a) * rxOut;
    const oy = 130 + Math.sin(a) * rzOut;
    const ix = 200 + Math.cos(a) * rxIn;
    const iy = 130 + Math.sin(a) * rzIn;
    ptsOut.push(`${ox.toFixed(1)},${oy.toFixed(1)}`);
    ptsIn.unshift(`${ix.toFixed(1)},${iy.toFixed(1)}`);
  }
  return `M ${ptsOut[0]} L ${ptsOut.slice(1).join(' L ')} L ${ptsIn.join(' L ')} Z`;
}

export function TwoDMode() {
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const selectVenue = useSeatDropStore((s) => s.selectVenue);
  const setExploreModalOpen = useSeatDropStore((s) => s.setExploreModalOpen);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const setTimeOfDay = useSeatDropStore((s) => s.setTimeOfDay);
  const showTheme = useSeatDropStore((s) => s.showTheme);
  const setShowTheme = useSeatDropStore((s) => s.setShowTheme);
  const selectedZoneId = useSeatDropStore((s) => s.selectedZoneId);
  const selectVenueZone = useSeatDropStore((s) => s.selectVenueZone);

  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const activeRow = useSeatDropStore((s) => s.activeRow);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);

  const selectStand = useSeatDropStore((s) => s.selectStand);
  const selectSection = useSeatDropStore((s) => s.selectSection);
  const selectRow = useSeatDropStore((s) => s.selectRow);
  const selectSeat = useSeatDropStore((s) => s.selectSeat);
  const selectSeatView = useSeatDropStore((s) => s.selectSeatView);
  const goToBowl = useSeatDropStore((s) => s.goToBowl);
  const stepBack = useSeatDropStore((s) => s.stepBack);

  const squadSeatIndices = useSeatDropStore((s) => s.squadSeatIndices);
  const squadSize = useSeatDropStore((s) => s.squadSize);
  const setSquadSize = useSeatDropStore((s) => s.setSquadSize);
  const familyMode = useSeatDropStore((s) => s.familyMode);
  const setFamilyMode = useSeatDropStore((s) => s.setFamilyMode);
  const kidCount = useSeatDropStore((s) => s.kidCount);
  const applySquadSeats = useSeatDropStore((s) => s.applySquadSeats);
  const clearSquad = useSeatDropStore((s) => s.clearSquad);

  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const setVipUpgraded = useSeatDropStore((s) => s.setVipUpgraded);
  const markReady = useSeatDropStore((s) => s.markReady);
  const setRenderMode = useSeatDropStore((s) => s.setRenderMode);
  const setStartupWebGlDiag = useSeatDropStore((s) => s.setStartupWebGlDiag);
  const setDiagnosticsModalOpen = useSeatDropStore((s) => s.setDiagnosticsModalOpen);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const setGoalSoundEnabled = useSeatDropStore((s) => s.setGoalSoundEnabled);
  const setTutorialOpen = useSeatDropStore((s) => s.setTutorialOpen);

  const [notice, setNotice] = useState<string | null>(null);
  const [copiedSquad, setCopiedSquad] = useState(false);

  // Cricket / Shows 2D SVG drill-down state
  const [crkTier, setCrkTier] = useState<number | null>(null);
  const [crkSector, setCrkSector] = useState<number | null>(null);
  const [crkRow, setCrkRow] = useState<number | null>(null);
  const [shwTier, setShwTier] = useState<number | null>(null);
  const [shwSector, setShwSector] = useState<number | null>(null);
  const [shwRow, setShwRow] = useState<number | null>(null);

  const venue = getVenueById(activeVenueId);
  const ds = useMemo(() => getSeatDataset(), []);
  const cricketSeats = useMemo(
    () => (activeMode === 'cricket' ? buildCricketSeatLayout('low') : []),
    [activeMode],
  );
  const showSeats = useMemo(
    () => (activeMode === 'show' ? buildShowSeatLayout('low') : []),
    [activeMode],
  );

  // Ensure LoadingScreen clears & shared ?squad=... links hydrate immediately in 2D Mode
  useEffect(() => {
    markReady();
  }, [markReady]);

  // Reset non-football sub-drill on venue change
  useEffect(() => {
    setCrkTier(null);
    setCrkSector(null);
    setCrkRow(null);
    setShwTier(null);
    setShwSector(null);
    setShwRow(null);
  }, [activeVenueId]);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleTry3d = () => {
    const diag = runPlainWebGlProbe();
    if (diag.plainWebGl2 === 'PASS') {
      setStartupWebGlDiag(null);
      setDiagnosticsModalOpen(false);
      setRenderMode('3d');
      return;
    }
    setStartupWebGlDiag(diag);
    setDiagnosticsModalOpen(true);
    showToast('WebGL2 is still unavailable in this browser — staying in 2D Mode.');
  };

  const handleSwitchMode = (mode: EventMode) => {
    if (mode === 'football') selectVenue('pulse-arena');
    else if (mode === 'cricket') selectVenue('motera-titan-dome');
    else selectVenue('pulse-live-amphidome');
  };

  // Current active perspective SeatViewTarget (always backed by real seat/zone coordinates)
  const previewTarget: SeatViewTarget = useMemo(() => {
    if (activeMode === 'football') {
      const idx = selectedSeatIndex ?? squadSeatIndices[0] ?? ds.sampleUpperSeatIndex;
      return footballSeatToViewTarget(idx, activeVenueId);
    }
    if (activeMode === 'cricket') {
      if (activeSeatView && activeSeatView.mode === 'cricket') return activeSeatView;
      return getCricketZoneSeatTarget(selectedZoneId ?? 'boundary', activeVenueId);
    }
    if (activeSeatView && activeSeatView.mode === 'show') return activeSeatView;
    return getShowZoneSeatTarget(selectedZoneId ?? 'frontrow', activeVenueId);
  }, [
    activeMode,
    activeVenueId,
    selectedSeatIndex,
    squadSeatIndices,
    activeSeatView,
    selectedZoneId,
    ds.sampleUpperSeatIndex,
  ]);

  const squadPricing = useMemo(
    () => calcSquadPricing(squadSeatIndices, familyMode, kidCount),
    [squadSeatIndices, familyMode, kidCount],
  );

  const handlePickSquad = () => {
    const cluster = findBestSquadCluster(squadSize, familyMode);
    if (!cluster) {
      showToast('No aisle-free row found for that count.');
      return;
    }
    applySquadSeats(cluster, false);
    const first = getSeatRecord(cluster[0]);
    selectStand(first.stand);
    selectSection(first.sectionKey);
    selectRow(first.row);
    selectSeat(cluster[0]);
    showToast(`Locked ${cluster.length} side-by-side seats in ${first.blockCode} R${first.row}!`);
  };

  const handleCopySquadLink = async () => {
    if (squadSeatIndices.length === 0) return;
    const url = buildSquadShareUrl(squadSeatIndices, familyMode, squadPricing.kidCount);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSquad(true);
      showToast('Squad share link copied — works in both 2D & 3D!');
      window.setTimeout(() => setCopiedSquad(false), 2000);
    } catch {
      window.prompt('Copy squad link:', url);
    }
  };

  const handleDropTicket = (mode: 'single' | 'squad') => {
    setVipUpgraded(false);
    const snap = captureViewSnapshot({
      position: [
        previewTarget.position[0],
        previewTarget.position[1] + previewTarget.eyeHeight,
        previewTarget.position[2],
      ],
      lookAt: previewTarget.lookAt,
      fov: previewTarget.fov,
    });
    openTicketModal('ticket', snap, mode);
  };

  // Football drill-down data
  const fbSections = useMemo(
    () =>
      activeStand
        ? ds.sections.filter((s) => s.standId === activeStand)
        : [],
    [ds.sections, activeStand],
  );
  const fbRows = useMemo(
    () => (activeSectionKey ? ds.sectionRows.get(activeSectionKey) ?? [] : []),
    [ds.sectionRows, activeSectionKey],
  );
  const fbRowSpan = useMemo(() => {
    if (!activeSectionKey || activeRow === null) return null;
    return fbRows.find((r) => r.row === activeRow) ?? null;
  }, [fbRows, activeSectionKey, activeRow]);

  // Cricket sector drill-down (8 sectors around the bowl per tier)
  const crkFilteredTier = useMemo(
    () => (crkTier === null ? [] : cricketSeats.filter((s) => s.tier === crkTier)),
    [cricketSeats, crkTier],
  );
  const crkSectorCount = 8;
  const crkSectors = useMemo(() => {
    if (crkTier === null) return [];
    const zoneLabel =
      crkTier === 1 ? 'Boundary' : crkTier === 2 ? 'Club / Fan' : 'Six Deck';
    return Array.from({ length: crkSectorCount }, (_, sec) => {
      const a0 = (sec / crkSectorCount) * Math.PI * 2;
      const a1 = ((sec + 1) / crkSectorCount) * Math.PI * 2;
      const items = crkFilteredTier.filter((s) => s.ang >= a0 && s.ang < a1);
      const avail = items.filter((s) => !s.sold).length;
      const price = items[0]
        ? cricketSeatToViewTarget(items[0], activeVenueId).priceInr
        : venue.startingPriceInr;
      return { sec, label: `B${sec + 1}`, zoneLabel, total: items.length, avail, price, items };
    }).filter((x) => x.total > 0);
  }, [crkFilteredTier, crkTier, activeVenueId, venue.startingPriceInr]);
  const crkActiveSector = crkSectors.find((s) => s.sec === crkSector) ?? null;
  const crkRowList = useMemo(() => {
    if (!crkActiveSector) return [];
    const map = new Map<number, typeof cricketSeats>();
    for (const s of crkActiveSector.items) {
      const arr = map.get(s.row) ?? [];
      arr.push(s);
      map.set(s.row, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [crkActiveSector]);
  const crkActiveRowSeats = crkRowList.find(([r]) => r === crkRow)?.[1] ?? [];

  // Live Shows sector drill-down (6 horseshoe blocks per tier)
  const shwFilteredTier = useMemo(
    () => (shwTier === null ? [] : showSeats.filter((s) => s.tier === shwTier)),
    [showSeats, shwTier],
  );
  const shwSectorCount = 6;
  const shwSectors = useMemo(() => {
    if (shwTier === null) return [];
    const minAng = -Math.PI * 0.64;
    const span = Math.PI * 1.28;
    return Array.from({ length: shwSectorCount }, (_, sec) => {
      const a0 = minAng + (sec / shwSectorCount) * span;
      const a1 = minAng + ((sec + 1) / shwSectorCount) * span + (sec === shwSectorCount - 1 ? 0.01 : 0);
      const items = shwFilteredTier.filter((s) => s.ang >= a0 && s.ang < a1);
      const avail = items.filter((s) => !s.sold).length;
      const price = items[0]
        ? showSeatToViewTarget(items[0], activeVenueId).priceInr
        : venue.startingPriceInr;
      return { sec, label: `S${sec + 1}`, total: items.length, avail, price, items };
    }).filter((x) => x.total > 0);
  }, [shwFilteredTier, shwTier, activeVenueId, venue.startingPriceInr]);
  const shwActiveSector = shwSectors.find((s) => s.sec === shwSector) ?? null;
  const shwRowList = useMemo(() => {
    if (!shwActiveSector) return [];
    const map = new Map<number, typeof showSeats>();
    for (const s of shwActiveSector.items) {
      const arr = map.get(s.row) ?? [];
      arr.push(s);
      map.set(s.row, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [shwActiveSector]);
  const shwActiveRowSeats = shwRowList.find(([r]) => r === shwRow)?.[1] ?? [];

  const handleGoBack = () => {
    if (activeMode === 'football') {
      if (activeRow !== null) selectSection(activeSectionKey!);
      else if (activeSectionKey) selectStand(activeStand!);
      else goToBowl();
      return;
    }
    if (activeMode === 'cricket') {
      if (crkRow !== null) setCrkRow(null);
      else if (crkSector !== null) setCrkSector(null);
      else if (crkTier !== null) setCrkTier(null);
      else stepBack();
      return;
    }
    if (shwRow !== null) setShwRow(null);
    else if (shwSector !== null) setShwSector(null);
    else if (shwTier !== null) setShwTier(null);
    else stepBack();
  };

  const canGoBack =
    activeMode === 'football'
      ? Boolean(activeStand || activeSectionKey || activeRow !== null)
      : activeMode === 'cricket'
        ? crkTier !== null
        : shwTier !== null;

  const footballVenues = VENUES.filter((v) => v.mode === 'football').length;
  const cricketVenues = VENUES.filter((v) => v.mode === 'cricket').length;
  const showVenues = VENUES.filter((v) => v.mode === 'show').length;

  return (
    <div className="h-full w-full overflow-y-auto chip-scroll bg-void text-ink flex flex-col">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-void px-3 py-2.5 sm:px-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {canGoBack && (
            <button
              type="button"
              onClick={handleGoBack}
              className="rounded-xl bg-white/10 hover:bg-lime hover:text-void px-2 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition shrink-0"
              aria-label="Go back one level"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-display-tight text-xl sm:text-2xl leading-none text-ink">
                SEATDROP
              </span>
              <span
                data-testid="mode-2d-badge"
                className="sticker-badge bg-cyan text-void text-[9px] whitespace-nowrap"
              >
                2D Mode
              </span>
            </div>
            <div className="text-[10px] font-mono text-muted truncate">
              {venue.name} • {venue.city} ({venue.inspiredBy})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <div className="rounded-full bg-white/5 border border-white/10 p-0.5 flex items-center gap-0.5">
            {TIME_OPTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTimeOfDay(id)}
                title={`Lighting: ${label}`}
                aria-label={label}
                className={`px-2 py-1 rounded-full flex items-center gap-1 text-[9px] font-mono font-bold uppercase cursor-pointer transition ${
                  timeOfDay === id
                    ? id === 'day'
                      ? 'bg-amber-300 text-void'
                      : id === 'golden'
                        ? 'bg-orange-400 text-void'
                        : 'bg-violet text-ink'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleTry3d}
            className="rounded-full border border-lime/55 bg-lime/15 hover:bg-lime hover:text-void text-lime px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Try 3D again</span>
          </button>

          <button
            type="button"
            onClick={() => setDiagnosticsModalOpen(true)}
            className="rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-cyan px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition"
          >
            <Activity className="w-3 h-3" />
            <span>Diagnostics</span>
          </button>

          <button
            type="button"
            onClick={() => setGoalSoundEnabled(!goalSoundEnabled)}
            title={goalSoundEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-label={goalSoundEnabled ? 'Mute sound' : 'Unmute sound'}
            className={`rounded-full border border-white/15 bg-white/5 hover:bg-white/15 p-1.5 cursor-pointer transition ${
              goalSoundEnabled ? 'text-lime' : 'text-pink'
            }`}
          >
            {goalSoundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            title="Open Tutorial & Feature Guide"
            aria-label="Open tutorial and feature guide"
            className="rounded-full border border-lime/45 bg-lime/15 hover:bg-lime hover:text-void text-lime p-1.5 cursor-pointer transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => openTicketModal('drops')}
            className="rounded-full border border-amber-300/35 bg-white/5 hover:bg-amber-300/20 text-amber-300 px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition"
          >
            <Ticket className="w-3 h-3" />
            <span className="hidden sm:inline">Drops</span>
          </button>
        </div>
      </header>

      {/* Mode Quick-Switch Bar */}
      <div className="px-3 pt-3 sm:px-5 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleSwitchMode('football')}
            className={`rounded-full px-3 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1.5 cursor-pointer border transition ${
              activeMode === 'football'
                ? 'bg-lime text-void border-lime'
                : 'bg-white/5 border-white/15 text-ink hover:border-lime/50'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Football ({footballVenues})</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('cricket')}
            className={`rounded-full px-3 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1.5 cursor-pointer border transition ${
              activeMode === 'cricket'
                ? 'bg-lime text-void border-lime'
                : 'bg-white/5 border-white/15 text-ink hover:border-lime/50'
            }`}
          >
            <Trophy className="w-3 h-3" />
            <span>Cricket ({cricketVenues})</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('show')}
            className={`rounded-full px-3 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1.5 cursor-pointer border transition ${
              activeMode === 'show'
                ? 'bg-lime text-void border-lime'
                : 'bg-white/5 border-white/15 text-ink hover:border-lime/50'
            }`}
          >
            <Music className="w-3 h-3" />
            <span>Live Shows ({showVenues})</span>
          </button>
          <button
            type="button"
            onClick={() => setExploreModalOpen(true)}
            className="rounded-full px-3 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer border border-violet/45 bg-violet/15 text-violet-bright hover:bg-violet hover:text-ink transition"
          >
            <Compass className="w-3 h-3" />
            <span>All Venues</span>
          </button>
        </div>

        <span className="text-[10px] font-mono text-muted">
          Fictional demo data • Same seat IDs & links as 3D
        </span>
      </div>

      {notice && (
        <div className="mx-3 mt-2 sm:mx-5 rounded-xl bg-cyan/15 border border-cyan/45 px-3 py-1.5 text-[11px] font-mono text-cyan">
          {notice}
        </div>
      )}

      {/* Main Responsive Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-5 flex-1">
        {/* LEFT: Interactive SVG Seat Map + Stand > Block > Row > Seat Drill-Down */}
        <section className="lg:col-span-7 flex flex-col gap-3 min-w-0">
          <div className="glass-card rounded-3xl p-3.5 sm:p-4 border-white/15 flex flex-col gap-3">
            {/* Breadcrumb */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <nav className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    if (activeMode === 'football') goToBowl();
                    else if (activeMode === 'cricket') {
                      setCrkTier(null);
                      setCrkSector(null);
                      setCrkRow(null);
                    } else {
                      setShwTier(null);
                      setShwSector(null);
                      setShwRow(null);
                    }
                  }}
                  className="text-lime hover:underline cursor-pointer"
                >
                  {activeMode === 'football' ? 'Bowl' : activeMode === 'cricket' ? 'Dome' : 'Amphidome'}
                </button>
                {activeMode === 'football' && activeStand && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <button
                      type="button"
                      onClick={() => selectStand(activeStand)}
                      className="text-ink hover:text-lime cursor-pointer"
                    >
                      {activeStand} Stand
                    </button>
                  </>
                )}
                {activeMode === 'football' && activeSectionKey && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <button
                      type="button"
                      onClick={() => selectSection(activeSectionKey)}
                      className="text-ink hover:text-lime cursor-pointer"
                    >
                      {activeSectionKey}
                    </button>
                  </>
                )}
                {activeMode === 'football' && activeRow !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <span className="text-pink">R{activeRow}</span>
                  </>
                )}
                {activeMode === 'cricket' && crkTier !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <button
                      type="button"
                      onClick={() => { setCrkSector(null); setCrkRow(null); }}
                      className="text-ink hover:text-lime cursor-pointer"
                    >
                      T{crkTier}
                    </button>
                  </>
                )}
                {activeMode === 'cricket' && crkSector !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <button
                      type="button"
                      onClick={() => setCrkRow(null)}
                      className="text-ink hover:text-lime cursor-pointer"
                    >
                      B{crkSector + 1}
                    </button>
                  </>
                )}
                {activeMode === 'cricket' && crkRow !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <span className="text-pink">R{crkRow}</span>
                  </>
                )}
                {activeMode === 'show' && shwTier !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <button
                      type="button"
                      onClick={() => { setShwSector(null); setShwRow(null); }}
                      className="text-ink hover:text-lime cursor-pointer"
                    >
                      T{shwTier}
                    </button>
                  </>
                )}
                {activeMode === 'show' && shwSector !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <button
                      type="button"
                      onClick={() => setShwRow(null)}
                      className="text-ink hover:text-lime cursor-pointer"
                    >
                      S{shwSector + 1}
                    </button>
                  </>
                )}
                {activeMode === 'show' && shwRow !== null && (
                  <>
                    <ChevronRight className="w-3 h-3 text-white/30" />
                    <span className="text-pink">R{shwRow}</span>
                  </>
                )}
              </nav>

              <span className="text-[9px] font-mono uppercase text-muted">
                Tap SVG to drill: stand → block → row → seat
              </span>
            </div>

            {/* FOOTBALL SVG MAP */}
            {activeMode === 'football' && (
              <>
                <svg
                  viewBox="0 0 400 260"
                  className="w-full h-auto rounded-2xl bg-black/55 border border-white/10"
                  role="img"
                  aria-label="Interactive Football stadium SVG seat map"
                >
                  {/* Stadium Outer Rim */}
                  <ellipse cx="200" cy="130" rx="188" ry="118" fill="#110D22" stroke="#8B5CF6" strokeOpacity="0.45" strokeWidth="2" />
                  {/* Pitch */}
                  <rect x="128" y="88" width="144" height="84" rx="4" fill="#1C6D3D" stroke="#F8FAFC" strokeWidth="1.5" />
                  <line x1="200" y1="88" x2="200" y2="172" stroke="#F8FAFC" strokeWidth="1.2" />
                  <circle cx="200" cy="130" r="14" fill="none" stroke="#F8FAFC" strokeWidth="1.2" />
                  <rect x="128" y="106" width="22" height="48" fill="none" stroke="#F8FAFC" strokeWidth="1" />
                  <rect x="250" y="106" width="22" height="48" fill="none" stroke="#F8FAFC" strokeWidth="1" />

                  {/* 4 Stand Wedges */}
                  {STANDS.map((st) => {
                    const sum = ds.standSummaries[st.id];
                    const selected = activeStand === st.id;
                    const path = makeFootballStandPath(st.angleStart, st.angleEnd, 82, 54, 174, 108);
                    const midA = (st.angleStart + st.angleEnd) * 0.5;
                    const lx = 200 + Math.cos(midA) * 128;
                    const ly = 130 + Math.sin(midA) * 84;
                    return (
                      <g
                        key={st.id}
                        className="cursor-pointer"
                        onClick={() => selectStand(st.id as StandId)}
                        role="button"
                        tabIndex={0}
                        aria-label={`${st.name} from ${formatInr(sum.minPrice)}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectStand(st.id as StandId);
                          }
                        }}
                      >
                        <path
                          d={path}
                          fill={selected ? '#C6FF00' : st.accent}
                          fillOpacity={selected ? 0.42 : 0.2}
                          stroke={selected ? '#C6FF00' : st.accent}
                          strokeWidth={selected ? 2.5 : 1.4}
                        />
                        <text
                          x={lx}
                          y={ly - 4}
                          textAnchor="middle"
                          fill="#F6F4FF"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {st.short.toUpperCase()}
                        </text>
                        <text
                          x={lx}
                          y={ly + 10}
                          textAnchor="middle"
                          fill="#C6FF00"
                          fontSize="9"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {formatInr(sum.minPrice)}+
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Stand Buttons */}
                {!activeStand && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STANDS.map((st) => {
                      const sum = ds.standSummaries[st.id];
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => selectStand(st.id)}
                          className="rounded-xl bg-white/5 hover:bg-white/12 border border-white/12 p-2.5 text-left cursor-pointer transition"
                        >
                          <div className="font-display-tight text-lg text-ink leading-none">
                            {st.name}
                          </div>
                          <div className="text-[10px] font-mono text-lime mt-1">
                            {formatInr(sum.minPrice)}+
                          </div>
                          <div className="text-[9px] font-mono text-muted">
                            {sum.available.toLocaleString('en-IN')} open
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Block Grid */}
                {activeStand && !activeSectionKey && (
                  <div className="flex flex-col gap-2">
                    <div className="text-[10px] font-mono text-muted uppercase">
                      Pick a block & tier in {activeStand} Stand
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 max-h-60 overflow-y-auto chip-scroll pr-1">
                      {fbSections.map((sec) => (
                        <button
                          key={sec.key}
                          type="button"
                          onClick={() => selectSection(sec.key)}
                          className="rounded-xl bg-white/5 hover:bg-violet/25 border border-white/12 hover:border-lime/50 p-2 text-left cursor-pointer transition"
                        >
                          <div className="text-[11px] font-mono font-bold text-ink">
                            {sec.blockCode} • T{sec.tierId}
                          </div>
                          <div className="text-[10px] font-mono text-lime">
                            {formatInr(sec.minPrice)}+
                          </div>
                          <div className="text-[9px] font-mono text-muted">
                            {sec.available} left
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Row List */}
                {activeSectionKey && activeRow === null && (
                  <div className="flex flex-col gap-2">
                    <div className="text-[10px] font-mono text-muted uppercase">
                      Pick a row in {activeSectionKey}
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 max-h-56 overflow-y-auto chip-scroll pr-1">
                      {fbRows.map((r) => (
                        <button
                          key={r.row}
                          type="button"
                          onClick={() => selectRow(r.row)}
                          className="rounded-xl bg-white/5 hover:bg-cyan/20 border border-white/12 hover:border-cyan px-2 py-2 text-center cursor-pointer transition"
                        >
                          <div className="text-[11px] font-mono font-bold text-ink">R{r.row}</div>
                          <div className="text-[9px] font-mono text-lime">{formatInr(r.priceInr)}</div>
                          <div className="text-[8px] font-mono text-muted">{r.available} open</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Seat Strip */}
                {fbRowSpan && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10px] font-mono text-muted uppercase">
                        {activeSectionKey} • Row {fbRowSpan.row} • {fbRowSpan.available} open
                      </span>
                      <div className="flex items-center gap-2 text-[9px] font-mono text-muted">
                        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm bg-violet inline-block" />Open</span>
                        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm bg-zinc-600 inline-block" />Sold</span>
                        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm bg-cyan inline-block" />Squad</span>
                        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-sm bg-pink inline-block" />Picked</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto chip-scroll pr-1">
                      {Array.from({ length: fbRowSpan.count }, (_, off) => {
                        const gi = fbRowSpan.start + off;
                        const isSold = ds.status[gi] !== STATUS_AVAILABLE;
                        const isPicked = selectedSeatIndex === gi;
                        const isSquad = squadSeatIndices.includes(gi);
                        const seatNum = ds.seatNum[gi];
                        return (
                          <button
                            key={gi}
                            type="button"
                            onClick={() => selectSeat(gi)}
                            title={`${getSeatRecord(gi).id} • ${formatInr(ds.priceInr[gi])} • ${isSold ? 'Sold' : 'Available'}`}
                            className={`rounded-lg py-1.5 text-[10px] font-mono font-bold border cursor-pointer transition ${
                              isPicked
                                ? 'bg-pink text-ink border-pink shadow-[0_0_12px_rgba(255,46,147,0.5)]'
                                : isSquad
                                  ? 'bg-cyan text-void border-cyan'
                                  : isSold
                                    ? 'bg-zinc-800 text-zinc-500 border-zinc-700'
                                    : 'bg-violet/30 hover:bg-lime hover:text-void text-ink border-violet-bright/45'
                            }`}
                          >
                            S{seatNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Squad Inline Controls (Same seed, side-by-side in one row, shareable link!) */}
                <div className="rounded-2xl bg-black/45 border border-cyan/35 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold uppercase text-cyan flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Squad Mode (2–8 side-by-side)
                    </span>
                    <div className="flex items-center gap-1">
                      {[2, 3, 4, 6, 8].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSquadSize(n)}
                          className={`w-6 h-6 rounded-md text-[10px] font-mono font-bold cursor-pointer ${
                            squadSize === n ? 'bg-cyan text-void' : 'bg-white/10 text-ink hover:bg-white/20'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFamilyMode(!familyMode)}
                        className={`ml-1 px-2 py-1 rounded-md text-[9px] font-mono font-bold uppercase cursor-pointer ${
                          familyMode ? 'bg-lime text-void' : 'bg-white/10 text-muted hover:text-ink'
                        }`}
                      >
                        Family
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handlePickSquad}
                      className="rounded-xl bg-cyan text-void hover:brightness-110 px-3 py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition"
                    >
                      Find {squadSize} Together
                    </button>
                    {squadSeatIndices.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleCopySquadLink}
                          className="rounded-xl bg-white/10 hover:bg-white/20 text-ink px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer"
                        >
                          {copiedSquad ? <Check className="w-3 h-3 text-lime" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedSquad ? 'Copied' : 'Share Link'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDropTicket('squad')}
                          className="rounded-xl bg-lime text-void hover:brightness-110 px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer"
                        >
                          Drop Squad ({formatInr(squadPricing.perPerson)}/ea)
                        </button>
                        <button
                          type="button"
                          onClick={clearSquad}
                          className="text-[10px] font-mono text-muted hover:text-pink cursor-pointer"
                        >
                          Clear
                        </button>
                      </>
                    )}
                  </div>

                  {squadSeatIndices.length > 0 && (
                    <div className="text-[10px] font-mono text-ink/90">
                      Locked: <span className="text-lime font-bold">{squadSeatIndices.map((i) => getSeatRecord(i).id).join(', ')}</span> • Total{' '}
                      <span className="text-cyan font-bold">{formatInr(squadPricing.total)}</span> ({formatInr(squadPricing.perPerson)}/person)
                    </div>
                  )}
                </div>
              </>
            )}

            {/* CRICKET SVG MAP */}
            {activeMode === 'cricket' && (
              <>
                <svg
                  viewBox="0 0 400 280"
                  className="w-full h-auto rounded-2xl bg-black/55 border border-white/10"
                  role="img"
                  aria-label="Interactive Cricket dome SVG seat map"
                >
                  {[
                    { tier: 3, rx: 162, ry: 122, color: venue.accentPrimary, label: 'T3 UPPER / SIX DECK' },
                    { tier: 2, rx: 132, ry: 99, color: venue.accentSecondary, label: 'T2 CLUB / FAN' },
                    { tier: 1, rx: 102, ry: 76, color: '#22D3EE', label: 'T1 BOUNDARY' },
                  ].map((t) => {
                    const active = crkTier === t.tier;
                    return (
                      <ellipse
                        key={t.tier}
                        cx="200"
                        cy="140"
                        rx={t.rx}
                        ry={t.ry}
                        fill={t.color}
                        fillOpacity={active ? 0.35 : 0.14}
                        stroke={active ? '#C6FF00' : t.color}
                        strokeWidth={active ? 2.6 : 1.6}
                        className="cursor-pointer"
                        onClick={() => {
                          setCrkTier(t.tier);
                          setCrkSector(null);
                          setCrkRow(null);
                        }}
                      />
                    );
                  })}
                  <ellipse cx="200" cy="140" rx="70" ry="52" fill="#156035" stroke="#FFFFFF" strokeWidth="1.4" />
                  <ellipse cx="200" cy="140" rx="34" ry="25" fill="none" stroke="rgba(255,255,255,0.65)" strokeDasharray="4 4" strokeWidth="1.2" />
                  <rect x="196" y="124" width="8" height="32" rx="1" fill="#D4B98A" />
                  <text x="200" y="25" textAnchor="middle" fill="#C6FF00" fontSize="10" fontFamily="JetBrains Mono, monospace">
                    {venue.name.toUpperCase()} • {venue.cricketStats?.battingTeam} {venue.cricketStats?.score}
                  </text>
                </svg>

                {/* Quick Zone Picks */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {venue.zones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        selectVenueZone({ id: z.id, label: z.label, priceInr: z.priceInr });
                        selectSeatView(getCricketZoneSeatTarget(z.id, activeVenueId));
                      }}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase border cursor-pointer transition ${
                        selectedZoneId === z.id
                          ? 'bg-lime text-void border-lime'
                          : 'bg-white/5 border-white/15 text-ink hover:border-lime/50'
                      }`}
                    >
                      {z.label} ({formatInr(z.priceInr)})
                    </button>
                  ))}
                </div>

                {crkTier === null && (
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((t) => {
                      const items = cricketSeats.filter((s) => s.tier === t);
                      const avail = items.filter((s) => !s.sold).length;
                      const price = items[0] ? cricketSeatToViewTarget(items[0], activeVenueId).priceInr : venue.startingPriceInr;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setCrkTier(t)}
                          className="rounded-xl bg-white/5 hover:bg-white/12 border border-white/12 p-2.5 text-left cursor-pointer"
                        >
                          <div className="font-display-tight text-lg text-ink leading-none">
                            Tier {t}
                          </div>
                          <div className="text-[10px] font-mono text-lime mt-1">{formatInr(price)}</div>
                          <div className="text-[9px] font-mono text-muted">{avail.toLocaleString('en-IN')} open</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {crkTier !== null && crkSector === null && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {crkSectors.map((sec) => (
                      <button
                        key={sec.sec}
                        type="button"
                        onClick={() => setCrkSector(sec.sec)}
                        className="rounded-xl bg-white/5 hover:bg-violet/25 border border-white/12 p-2 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-mono font-bold text-ink">{sec.label}</div>
                        <div className="text-[9px] font-mono text-lime">{formatInr(sec.price)}</div>
                        <div className="text-[8px] font-mono text-muted">{sec.avail} open</div>
                      </button>
                    ))}
                  </div>
                )}

                {crkActiveSector && crkRow === null && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-48 overflow-y-auto chip-scroll">
                    {crkRowList.map(([r, seats]) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setCrkRow(r)}
                        className="rounded-xl bg-white/5 hover:bg-cyan/20 border border-white/12 p-2 text-center cursor-pointer"
                      >
                        <div className="text-[10px] font-mono font-bold text-ink">R{r}</div>
                        <div className="text-[8px] font-mono text-muted">{seats.filter((x) => !x.sold).length} open</div>
                      </button>
                    ))}
                  </div>
                )}

                {crkRow !== null && (
                  <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5 max-h-52 overflow-y-auto chip-scroll">
                    {crkActiveRowSeats.map((seat) => {
                      const target = cricketSeatToViewTarget(seat, activeVenueId);
                      const picked = activeSeatView?.id === target.id;
                      return (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => selectSeatView(target)}
                          title={`${target.id} • ${formatInr(target.priceInr)}`}
                          className={`rounded-lg py-1.5 text-[10px] font-mono font-bold border cursor-pointer ${
                            picked
                              ? 'bg-pink text-ink border-pink'
                              : seat.sold
                                ? 'bg-zinc-800 text-zinc-500 border-zinc-700'
                                : 'bg-violet/30 hover:bg-lime hover:text-void text-ink border-violet-bright/45'
                          }`}
                        >
                          S{seat.seatNum}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* LIVE SHOWS SVG MAP */}
            {activeMode === 'show' && (
              <>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {SHOW_THEMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setShowTheme(t)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase cursor-pointer border ${
                        showTheme === t
                          ? 'bg-pink text-ink border-pink'
                          : 'bg-white/5 border-white/15 text-muted hover:text-ink'
                      }`}
                    >
                      {SHOW_THEME_META[t].label}
                    </button>
                  ))}
                </div>

                <svg
                  viewBox="0 0 400 260"
                  className="w-full h-auto rounded-2xl bg-black/55 border border-white/10"
                  role="img"
                  aria-label="Interactive Live Show amphidome SVG seat map"
                >
                  {/* Stage & LED Wall */}
                  <rect x="26" y="72" width="46" height="116" rx="6" fill={SHOW_THEME_META[showTheme].secondary} stroke={SHOW_THEME_META[showTheme].accent} strokeWidth="2" />
                  <text x="49" y="134" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" transform="rotate(-90 49 134)">
                    STAGE / LED
                  </text>
                  {/* Catwalk */}
                  <rect x="72" y="121" width="76" height="18" rx="3" fill="#3B256B" stroke="#C6FF00" strokeWidth="1.2" />
                  {/* GA Pit */}
                  <rect
                    x="80"
                    y="66"
                    width="134"
                    height="128"
                    rx="14"
                    fill="#1D1538"
                    stroke="#22D3EE"
                    strokeDasharray="4 3"
                    strokeWidth="1.4"
                    className="cursor-pointer"
                    onClick={() => {
                      const pitZone = venue.zones.find((z) => z.id === 'gapit') ?? venue.zones[0];
                      selectVenueZone({ id: pitZone.id, label: pitZone.label, priceInr: pitZone.priceInr });
                      selectSeatView(getShowZoneSeatTarget('gapit', activeVenueId));
                    }}
                  />
                  <text x="165" y="134" textAnchor="middle" fill="#22D3EE" fontSize="10" fontFamily="JetBrains Mono, monospace">
                    GA PIT
                  </text>
                  {/* Horseshoe Tier 1 & Tier 2 */}
                  {[
                    { tier: 2, d: 'M 192 26 A 145 104 0 0 1 192 234 L 222 204 A 104 74 0 0 0 222 56 Z', color: '#8B5CF6' },
                    { tier: 1, d: 'M 224 52 A 104 78 0 0 1 224 208 L 246 184 A 74 54 0 0 0 246 76 Z', color: '#FF2E93' },
                  ].map((arc) => (
                    <path
                      key={arc.tier}
                      d={arc.d}
                      fill={arc.color}
                      fillOpacity={shwTier === arc.tier ? 0.45 : 0.2}
                      stroke={shwTier === arc.tier ? '#C6FF00' : arc.color}
                      strokeWidth={shwTier === arc.tier ? 2.4 : 1.4}
                      className="cursor-pointer"
                      onClick={() => {
                        setShwTier(arc.tier);
                        setShwSector(null);
                        setShwRow(null);
                      }}
                    />
                  ))}
                  <text x="310" y="134" textAnchor="middle" fill="#F6F4FF" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    BOWL T1/T2
                  </text>
                </svg>

                {/* Show Standing / Hospitality Zones */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {venue.zones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        selectVenueZone({ id: z.id, label: z.label, priceInr: z.priceInr });
                        selectSeatView(getShowZoneSeatTarget(z.id, activeVenueId));
                      }}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase border cursor-pointer transition ${
                        selectedZoneId === z.id
                          ? 'bg-pink text-ink border-pink'
                          : 'bg-white/5 border-white/15 text-ink hover:border-pink/50'
                      }`}
                    >
                      {z.label} ({formatInr(z.priceInr)})
                    </button>
                  ))}
                </div>

                {shwTier === null && (
                  <div className="grid grid-cols-2 gap-2">
                    {[1, 2].map((t) => {
                      const items = showSeats.filter((s) => s.tier === t);
                      const avail = items.filter((s) => !s.sold).length;
                      const price = items[0] ? showSeatToViewTarget(items[0], activeVenueId).priceInr : venue.startingPriceInr;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setShwTier(t)}
                          className="rounded-xl bg-white/5 hover:bg-white/12 border border-white/12 p-2.5 text-left cursor-pointer"
                        >
                          <div className="font-display-tight text-lg text-ink leading-none">
                            {t === 1 ? 'Lower Bowl (T1)' : 'Upper Balcony (T2)'}
                          </div>
                          <div className="text-[10px] font-mono text-lime mt-1">{formatInr(price)}</div>
                          <div className="text-[9px] font-mono text-muted">{avail.toLocaleString('en-IN')} open</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {shwTier !== null && shwSector === null && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {shwSectors.map((sec) => (
                      <button
                        key={sec.sec}
                        type="button"
                        onClick={() => setShwSector(sec.sec)}
                        className="rounded-xl bg-white/5 hover:bg-pink/25 border border-white/12 p-2 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-mono font-bold text-ink">{sec.label}</div>
                        <div className="text-[9px] font-mono text-lime">{formatInr(sec.price)}</div>
                        <div className="text-[8px] font-mono text-muted">{sec.avail} open</div>
                      </button>
                    ))}
                  </div>
                )}

                {shwActiveSector && shwRow === null && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-48 overflow-y-auto chip-scroll">
                    {shwRowList.map(([r, seats]) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setShwRow(r)}
                        className="rounded-xl bg-white/5 hover:bg-cyan/20 border border-white/12 p-2 text-center cursor-pointer"
                      >
                        <div className="text-[10px] font-mono font-bold text-ink">R{r}</div>
                        <div className="text-[8px] font-mono text-muted">{seats.filter((x) => !x.sold).length} open</div>
                      </button>
                    ))}
                  </div>
                )}

                {shwRow !== null && (
                  <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5 max-h-52 overflow-y-auto chip-scroll">
                    {shwActiveRowSeats.map((seat) => {
                      const target = showSeatToViewTarget(seat, activeVenueId);
                      const picked = activeSeatView?.id === target.id;
                      return (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => selectSeatView(target)}
                          title={`${target.id} • ${formatInr(target.priceInr)}`}
                          className={`rounded-lg py-1.5 text-[10px] font-mono font-bold border cursor-pointer ${
                            picked
                              ? 'bg-pink text-ink border-pink'
                              : seat.sold
                                ? 'bg-zinc-800 text-zinc-500 border-zinc-700'
                                : 'bg-violet/30 hover:bg-lime hover:text-void text-ink border-violet-bright/45'
                          }`}
                        >
                          S{seat.seatNum}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* RIGHT: Live Canvas 2D Perspective Seat View + DEMO Ticket Action */}
        <section className="lg:col-span-5 flex flex-col gap-3 min-w-0">
          <div className="glass-card rounded-3xl p-3.5 sm:p-4 border-lime/35 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-lime" />
                <span className="font-display-tight text-xl text-ink leading-none">
                  SEAT VIEW
                </span>
              </div>
              <span className="sticker-badge bg-lime text-void text-[8px]">
                {previewTarget.isStanding ? 'STANDING POV' : 'CANVAS 2D POV'}
              </span>
            </div>

            <TwoDPovCanvas
              target={previewTarget}
              venue={venue}
              timeOfDay={timeOfDay}
              showTheme={showTheme}
            />

            <div className="rounded-2xl bg-black/50 border border-white/10 p-3 flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display-tight text-2xl text-ink leading-none">
                    {previewTarget.label}
                  </div>
                  <div className="text-[10px] font-mono text-muted mt-1 break-all">
                    ID: <span className="text-cyan">{previewTarget.id}</span>
                  </div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div className="text-lg font-bold text-lime">{formatInr(previewTarget.priceInr)}</div>
                  <div className={`text-[9px] uppercase font-bold ${previewTarget.isSold ? 'text-pink' : 'text-cyan'}`}>
                    {previewTarget.isSold ? 'Sold' : 'Available'}
                  </div>
                </div>
              </div>

              <div className="text-[10px] font-mono text-muted">
                {previewTarget.tierLabel} • Eye height {previewTarget.eyeHeight.toFixed(2)}m • Facing{' '}
                {activeMode === 'show' ? 'Main Stage' : 'Pitch Center'}
              </div>

              <div className="flex items-center gap-2 flex-wrap pt-1.5">
                <button
                  type="button"
                  disabled={previewTarget.isSold}
                  onClick={() => handleDropTicket('single')}
                  className="rounded-xl bg-lime hover:brightness-110 disabled:opacity-40 text-void px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition flex-1 justify-center"
                >
                  <Ticket className="w-4 h-4" />
                  <span>{activeMode === 'show' ? 'Unlock Memory Ticket' : 'Drop DEMO Ticket'}</span>
                </button>
              </div>
              <div className="text-[9px] font-mono text-muted text-center">
                Demo ticket includes QR code marked DEMO, this exact perspective view & 1080×1920 PNG downloads.
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3 text-[10px] font-mono text-muted leading-relaxed">
            <span className="text-ink font-bold">Why 2D Mode?</span> WebGL2 3D is currently unavailable in this browser.
            You still have all {VENUES.length} venues across Football, Cricket & Live Shows, exact seat IDs, shareable squad links, and downloadable DEMO tickets — zero browser flags needed.
          </div>
        </section>
      </div>
    </div>
  );
}
