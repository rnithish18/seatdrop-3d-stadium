import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Gauge,
  Glasses,
  HelpCircle,
  Map as MapIcon,
  Moon,
  Play,
  Search,
  Sparkles,
  Square,
  Sun,
  Sunset,
  Ticket,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { MATCH } from '../config/match';
import type { TimeOfDay } from '../config/theme';
import { getVenueById } from '../data/venues';
import { getSeatRecord } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';

const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string; Icon: typeof Sun }> = [
  { id: 'day', label: 'Day', Icon: Sun },
  { id: 'golden', label: 'Golden', Icon: Sunset },
  { id: 'night', label: 'Night', Icon: Moon },
];

function DevStatsCard() {
  const showDevStats = useSeatDropStore((s) => s.showDevStats);
  const restartBench = useSeatDropStore((s) => s.restartBench);
  const perfStats = useSeatDropStore((s) => s.perfStats);

  if (!showDevStats) return null;

  return (
    <div
      data-testid="dev-stats"
      className="glass-card rounded-2xl px-3 py-2 font-mono text-[10px] sm:text-[11px] leading-snug text-ink min-w-[186px] sm:min-w-[216px]"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1">
        <span className="text-muted flex items-center gap-1">
          <Gauge className="w-3 h-3 text-lime" /> DEV
        </span>
        <span
          className={`font-bold tabular-nums ${
            perfStats.fps >= 50
              ? 'text-lime'
              : perfStats.fps >= 28
                ? 'text-amber-300'
                : 'text-pink'
          }`}
        >
          {perfStats.fps} FPS
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted">
          10s avg {perfStats.avgDone ? '✓' : `(${perfStats.avgWindowSec.toFixed(1)}s)`}
        </span>
        <span className={`tabular-nums font-bold ${perfStats.avgDone ? 'text-cyan' : 'text-ink/80'}`}>
          {perfStats.avgFps10s.toFixed(1)} FPS
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted">Draw calls</span>
        <span className="tabular-nums font-semibold">{perfStats.drawCalls}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted">Triangles</span>
        <span className="tabular-nums font-semibold">
          {perfStats.triangles.toLocaleString('en-US')}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-muted">Seats</span>
        <span className="tabular-nums text-violet-bright font-semibold">
          {perfStats.totalSeats.toLocaleString('en-US')}
        </span>
      </div>
      <div className="text-[9px] text-cyan truncate mt-1 pt-1 border-t border-white/10" title={perfStats.gpuRenderer}>
        GPU: {perfStats.gpuRenderer}
      </div>
      <div className="flex justify-between text-[9px] text-muted pt-0.5">
        <span>Avail: {perfStats.availableSeats.toLocaleString('en-US')}</span>
        <span>Sold: {perfStats.soldSeats.toLocaleString('en-US')}</span>
      </div>
      <button
        type="button"
        onClick={restartBench}
        className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 py-1 text-[9px] font-mono font-bold uppercase tracking-wider text-lime cursor-pointer transition"
      >
        Re-measure 10s
      </button>
    </div>
  );
}

export function TopBar() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const activeRow = useSeatDropStore((s) => s.activeRow);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const stepBack = useSeatDropStore((s) => s.stepBack);
  const goToBowl = useSeatDropStore((s) => s.goToBowl);
  const selectStand = useSeatDropStore((s) => s.selectStand);
  const selectSection = useSeatDropStore((s) => s.selectSection);
  const selectRow = useSeatDropStore((s) => s.selectRow);

  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const setTimeOfDay = useSeatDropStore((s) => s.setTimeOfDay);
  const goalMode = useSeatDropStore((s) => s.goalMode);
  const toggleGoalMode = useSeatDropStore((s) => s.toggleGoalMode);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const setGoalSoundEnabled = useSeatDropStore((s) => s.setGoalSoundEnabled);
  const activeDrawer = useSeatDropStore((s) => s.activeDrawer);
  const toggleDrawer = useSeatDropStore((s) => s.toggleDrawer);
  const squadSeatIndices = useSeatDropStore((s) => s.squadSeatIndices);
  const tourActive = useSeatDropStore((s) => s.tourActive);
  const startTour = useSeatDropStore((s) => s.startTour);
  const stopTour = useSeatDropStore((s) => s.stopTour);
  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const setExploreModalOpen = useSeatDropStore((s) => s.setExploreModalOpen);
  const smartDrawerOpen = useSeatDropStore((s) => s.smartDrawerOpen);
  const toggleSmartDrawer = useSeatDropStore((s) => s.toggleSmartDrawer);
  const funDrawerOpen = useSeatDropStore((s) => s.funDrawerOpen);
  const toggleFunDrawer = useSeatDropStore((s) => s.toggleFunDrawer);
  const matchdayDrawerOpen = useSeatDropStore((s) => s.matchdayDrawerOpen);
  const toggleMatchdayDrawer = useSeatDropStore((s) => s.toggleMatchdayDrawer);
  const setLabsModalOpen = useSeatDropStore((s) => s.setLabsModalOpen);
  const godModeOpen = useSeatDropStore((s) => s.godModeOpen);
  const toggleGodMode = useSeatDropStore((s) => s.toggleGodMode);
  const dreamArenaName = useSeatDropStore((s) => s.dreamArenaName);

  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const toggleQualityMode = useSeatDropStore((s) => s.toggleQualityMode);
  const showDevStats = useSeatDropStore((s) => s.showDevStats);
  const toggleDevStats = useSeatDropStore((s) => s.toggleDevStats);
  const setTutorialOpen = useSeatDropStore((s) => s.setTutorialOpen);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);

  if (drillLevel === 'intro' || activeIntro !== 'none') return null;

  const venue = getVenueById(activeVenueId);
  const seatRec = selectedSeatIndex !== null ? getSeatRecord(selectedSeatIndex) : null;
  const canGoBack = drillLevel !== 'bowl';

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
      {/* Left: Brand + Back + Breadcrumb + Feature Drawer Pills */}
      <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[56vw] sm:max-w-[52vw]">
        <div className="glass-card rounded-2xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-2 w-fit">
          {canGoBack && (
            <button
              type="button"
              onClick={stepBack}
              className="rounded-xl bg-white/10 hover:bg-lime hover:text-void text-ink px-2 py-1.5 sm:px-2.5 flex items-center gap-1 text-[10px] sm:text-[11px] font-mono font-bold uppercase cursor-pointer transition shrink-0"
              aria-label="Go back one level"
              title="Back (Esc)"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={goToBowl}
                className="font-display-tight text-lg sm:text-2xl leading-none text-ink hover:text-lime transition cursor-pointer"
              >
                {MATCH.brand}
              </button>
              <span className="sticker-badge bg-lime text-void text-[8px] sm:text-[9px] whitespace-nowrap">
                {activeMode === 'cricket'
                  ? 'CRICKET • DEMO'
                  : activeMode === 'show'
                    ? 'LIVE SHOW • DEMO'
                    : drillLevel === 'pov'
                      ? '360° POV'
                      : drillLevel === 'vip'
                        ? 'VIP SUITE'
                        : 'FINAL • DEMO'}
              </span>
            </div>
            <div className="hidden sm:block text-[10px] font-mono text-muted tracking-wider mt-0.5 truncate max-w-[44vw]">
              {dreamArenaName ? (
                <>
                  <span className="text-lime">{dreamArenaName.toUpperCase()}</span>
                  <span className="ml-1 text-muted">(Dream Arena • DEMO)</span>
                </>
              ) : activeVenueId === 'pulse-arena' ? (
                <>
                  <span className="text-violet-bright">{MATCH.home.name}</span>
                  <span className="mx-1 text-pink">VS</span>
                  <span className="text-cyan">{MATCH.away.name}</span>
                  <span className="ml-1">• {MATCH.venue}</span>
                </>
              ) : (
                <>
                  <span className="text-lime">{venue.name}</span>
                  <span className="mx-1 text-white/40">•</span>
                  <span className="text-ink/85">{venue.city}</span>
                  <span className="ml-1.5 text-amber-200/80 text-[9px]">
                    ({venue.inspiredBy})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* India / Modes + Mode-specific compact pills */}
        {drillLevel !== 'pov' && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setExploreModalOpen(true)}
              className="rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border bg-lime text-void border-lime shadow-[0_0_16px_rgba(198,255,0,0.38)] hover:brightness-110"
              title="Browse Cricket, Football & Live Shows (India Edition)"
            >
              <Compass className="w-3 h-3" />
              <span>Modes</span>
            </button>

            {activeMode === 'football' && (
              <>
                <button
                  type="button"
                  onClick={() => toggleSmartDrawer()}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                    smartDrawerOpen
                      ? 'bg-cyan text-void border-cyan shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                      : 'glass-card text-ink/90 hover:border-cyan/50'
                  }`}
                  title="Smart Search, Recommender, Heatmap, Assistant & Profile"
                >
                  <Search className={`w-3 h-3 ${smartDrawerOpen ? 'text-void' : 'text-cyan'}`} />
                  <span className={smartDrawerOpen ? 'text-void' : ''}>Smart</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleDrawer('vibe')}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                    activeDrawer === 'vibe'
                      ? 'bg-violet text-ink border-violet-bright shadow-[0_0_16px_rgba(139,92,246,0.55)]'
                      : 'glass-card text-ink/90 hover:border-lime/50'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-lime" />
                  <span>Vibe</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleDrawer('squad')}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                    activeDrawer === 'squad'
                      ? 'bg-cyan text-void border-cyan shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                      : 'glass-card text-ink/90 hover:border-cyan/50'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>
                    Squad{squadSeatIndices.length > 0 ? ` (${squadSeatIndices.length})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => (tourActive ? stopTour() : startTour())}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                    tourActive
                      ? 'bg-pink text-ink border-pink shadow-[0_0_16px_rgba(255,46,147,0.55)]'
                      : 'glass-card text-ink/90 hover:border-lime/50'
                  }`}
                  title="Run Auto-Tour demo reel (stops anytime)"
                >
                  {tourActive ? <Square className="w-2.5 h-2.5 fill-current" /> : <Play className="w-2.5 h-2.5 fill-current text-lime" />}
                  <span>{tourActive ? 'Stop' : 'Tour'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => toggleFunDrawer()}
              className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                funDrawerOpen
                  ? 'bg-pink text-ink border-pink shadow-[0_0_16px_rgba(255,46,147,0.55)]'
                  : 'glass-card text-ink/90 hover:border-pink/50'
              }`}
              title="Atmosphere, Weather, Fireworks, Passport, Avatar, Lineup & Theme"
            >
              <Flame className={`w-3 h-3 ${funDrawerOpen ? 'text-ink' : 'text-pink'}`} />
              <span>Fun</span>
            </button>

            {activeMode === 'football' && (
              <button
                type="button"
                onClick={() => toggleMatchdayDrawer()}
                className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                  matchdayDrawerOpen
                    ? 'bg-lime text-void border-lime shadow-[0_0_16px_rgba(198,255,0,0.45)]'
                    : 'glass-card text-ink/90 hover:border-lime/50'
                }`}
                title="Matchday Digital Twin, Food, Merch, Parking, Accessibility & Simulator"
              >
                <MapIcon className={`w-3 h-3 ${matchdayDrawerOpen ? 'text-void' : 'text-lime'}`} />
                <span>Twin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setLabsModalOpen(true)}
              className="glass-card rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition text-ink/90 hover:border-violet/60"
              title="Experimental Labs: WebXR VR, AR Portal, Fan Lounge & Fan Wall"
            >
              <Glasses className="w-3 h-3 text-violet-bright" />
              <span className="hidden sm:inline">Labs</span>
            </button>

            <button
              type="button"
              onClick={toggleGodMode}
              className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                godModeOpen
                  ? 'bg-amber-300 text-void border-amber-300 shadow-[0_0_16px_rgba(252,211,77,0.55)]'
                  : 'glass-card text-amber-200 hover:border-amber-300/60'
              }`}
              title="God Mode — Unified Control Deck"
            >
              <Sparkles className={`w-3 h-3 ${godModeOpen ? 'text-void' : 'text-amber-300'}`} />
              <span>God</span>
            </button>

            <button
              type="button"
              onClick={() => openTicketModal('drops')}
              className="glass-card rounded-full px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition text-ink/90 hover:border-amber-300/50"
              title="Open saved local collectible tickets"
            >
              <Ticket className="w-3 h-3 text-amber-300" />
              <span className="hidden sm:inline">Drops</span>
            </button>
          </div>
        )}

        {/* Clickable Drill-down Breadcrumb */}
        {canGoBack && (
          <nav
            aria-label="Seat breadcrumb"
            className="glass-card rounded-full px-2.5 py-1 flex items-center gap-0.5 text-[10px] font-mono font-bold uppercase tracking-wider overflow-x-auto max-w-full chip-scroll"
          >
            <button
              type="button"
              onClick={goToBowl}
              className="text-muted hover:text-lime px-1 cursor-pointer whitespace-nowrap"
            >
              Bowl
            </button>
            {activeStand && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectStand(activeStand)}
                  className={`px-1 cursor-pointer whitespace-nowrap ${
                    drillLevel === 'stand' ? 'text-lime' : 'text-muted hover:text-ink'
                  }`}
                >
                  {activeStand === 'N'
                    ? 'North'
                    : activeStand === 'S'
                      ? 'South'
                      : activeStand === 'E'
                        ? 'East'
                        : 'West'}
                </button>
              </>
            )}
            {activeSectionKey && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectSection(activeSectionKey)}
                  className={`px-1 cursor-pointer whitespace-nowrap ${
                    drillLevel === 'block' ? 'text-lime' : 'text-muted hover:text-ink'
                  }`}
                >
                  {activeSectionKey}
                </button>
              </>
            )}
            {activeRow !== null && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectRow(activeRow)}
                  className={`px-1 cursor-pointer whitespace-nowrap ${
                    drillLevel === 'row' ? 'text-lime' : 'text-muted hover:text-ink'
                  }`}
                >
                  R{activeRow}
                </button>
              </>
            )}
            {activeMode === 'football' && seatRec && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <span className="text-pink px-1 whitespace-nowrap">S{seatRec.number}</span>
              </>
            )}
            {activeMode !== 'football' && activeSeatView && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <span className="text-pink px-1 whitespace-nowrap">{activeSeatView.label}</span>
              </>
            )}
          </nav>
        )}
      </div>

      {/* Right: Day/Golden/Night + Goal Mode + Sound + HQ/LOW + Stats */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {/* Time of day switcher */}
          <div className="glass-card rounded-full p-0.5 flex items-center gap-0.5">
            {TIME_OPTIONS.map(({ id, label, Icon }) => {
              const active = timeOfDay === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTimeOfDay(id)}
                  className={`px-2 py-1 rounded-full flex items-center gap-1 text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                    active
                      ? id === 'day'
                        ? 'bg-amber-300 text-void'
                        : id === 'golden'
                          ? 'bg-orange-400 text-void'
                          : 'bg-violet text-ink'
                      : 'text-muted hover:text-ink'
                  }`}
                  title={`Switch lighting to ${label}`}
                  aria-label={label}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Goal Mode (football) + Sound toggle (off by default) */}
          {activeMode === 'football' && (
            <button
              type="button"
              onClick={toggleGoalMode}
              className={`rounded-full px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition border ${
                goalMode
                  ? 'bg-pink text-ink border-pink shadow-[0_0_20px_rgba(255,46,147,0.65)]'
                  : 'glass-card text-pink border-pink/40 hover:bg-pink/15'
              }`}
              title="Toggle Goal Mode celebration"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{goalMode ? 'GOAL!' : 'Goal'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setGoalSoundEnabled(!goalSoundEnabled)}
            className={`glass-card rounded-full p-1.5 cursor-pointer transition ${
              goalSoundEnabled ? 'text-lime border-lime/40' : 'text-muted hover:text-ink'
            }`}
            title={goalSoundEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-label={goalSoundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {goalSoundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleQualityMode}
            className={`glass-card rounded-full px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition ${
              qualityMode === 'high' ? 'text-lime border-lime/40' : 'text-pink border-pink/40'
            }`}
            title="Toggle High / Low quality mode (Q)"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{qualityMode === 'high' ? 'HQ' : 'LOW'}</span>
          </button>

          <button
            type="button"
            onClick={toggleDevStats}
            className={`glass-card rounded-full p-1.5 sm:px-2.5 sm:py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition ${
              showDevStats ? 'text-cyan border-cyan/40' : 'text-muted'
            }`}
            title="Toggle dev stats overlay (D)"
            aria-label="Toggle dev stats"
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="glass-card rounded-full p-1.5 text-lime hover:bg-lime hover:text-void border-lime/40 cursor-pointer transition"
            title="Open Tutorial & Feature Guide (?)"
            aria-label="Open tutorial and feature guide"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>

        <DevStatsCard />
      </div>
    </div>
  );
}
