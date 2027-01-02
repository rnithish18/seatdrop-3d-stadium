import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  Flashlight,
  Music,
  ShieldAlert,
  Sparkles,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { formatInr } from '../data/seats';
import { getCricketZoneSeatTarget, getShowZoneSeatTarget } from '../data/seatView';
import { getVenueById, SHOW_THEME_META, type ShowTheme } from '../data/venues';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  useSeatDropStore,
  type CricketCamPreset,
  type FootballPreset,
  type ShowCamPreset,
} from '../store/useSeatDropStore';
import { captureViewSnapshot } from '../utils/capture';

const FOOTBALL_PRESETS: Array<{ id: FootballPreset; label: string }> = [
  { id: 'none', label: 'Bowl' },
  { id: 'goal', label: 'Goal View' },
  { id: 'midfield', label: 'Midfield' },
  { id: 'corner', label: 'Corner' },
  { id: 'goalline', label: 'Goal Line' },
  { id: 'penalty', label: 'Penalty' },
  { id: 'tactical', label: 'Tactical' },
];

const CRICKET_CAMS: Array<{ id: CricketCamPreset; label: string }> = [
  { id: 'overview', label: 'Dome' },
  { id: 'pitch', label: 'Pitch' },
  { id: 'bowler', label: 'Bowler' },
  { id: 'dugout', label: 'Dugout' },
  { id: 'pavilion', label: 'Pavilion' },
  { id: 'sixzone', label: 'Six Zone' },
  { id: 'sixpred', label: 'Six Pred' },
  { id: 'fanzone', label: 'Fan Army' },
];

const SHOW_CAMS: Array<{ id: ShowCamPreset; label: string }> = [
  { id: 'overview', label: 'Arena' },
  { id: 'entrance', label: 'Entrance' },
  { id: 'frontrow', label: 'Front Row' },
  { id: 'gapit', label: 'GA Pit' },
  { id: 'vipdeck', label: 'VIP Deck' },
  { id: 'backstage', label: 'Backstage' },
  { id: 'soundboard', label: 'Soundboard' },
  { id: 'balcony', label: 'Balcony' },
];

const SHOW_THEMES: ShowTheme[] = ['edm', 'bollywood', 'regional'];

function VarReviewOverlay() {
  const open = useSeatDropStore((s) => s.varReviewOpen);
  const setOpen = useSeatDropStore((s) => s.setVarReviewOpen);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const venue = getVenueById(activeVenueId);
  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed top-20 left-1/2 -translate-x-1/2 z-40 glass-card rounded-2xl p-3.5 w-[280px] sm:w-[330px] border-cyan/55 shadow-2xl">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-cyan" />
          <span className="font-display-tight text-lg text-ink leading-none">
            VAR REVIEW SCREEN
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted hover:text-ink cursor-pointer"
          aria-label="Close VAR review"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="rounded-xl bg-void-elev/90 border border-cyan/35 p-2.5 font-mono text-[10px] space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-cyan font-bold uppercase">Simulated Check</span>
          <span className="sticker-badge bg-lime text-void text-[8px]">ONSIDE</span>
        </div>
        <div className="text-ink font-bold">
          {venue.footballDetails?.homeShort ?? 'VTX'} vs {venue.footballDetails?.awayShort ?? 'NEU'} • {venue.footballDetails?.clock ?? '74:12'}
        </div>
        <div className="text-muted">
          Calibration lines drawn on pitch geometry (demo replay — not official match data).
        </div>
        <div className="flex items-center justify-between text-[9px] pt-1 border-t border-white/10">
          <span className="text-cyan">● Defender line: +18.5m</span>
          <span className="text-pink">● Attacker line: +17.1m</span>
        </div>
      </div>
    </div>
  );
}

export function ModeHud() {
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const setVipUpgraded = useSeatDropStore((s) => s.setVipUpgraded);

  // Football
  const footballPreset = useSeatDropStore((s) => s.footballPreset);
  const setFootballPreset = useSeatDropStore((s) => s.setFootballPreset);
  const derbyMode = useSeatDropStore((s) => s.derbyMode);
  const toggleDerbyMode = useSeatDropStore((s) => s.toggleDerbyMode);
  const varReviewOpen = useSeatDropStore((s) => s.varReviewOpen);
  const setVarReviewOpen = useSeatDropStore((s) => s.setVarReviewOpen);
  const supporterZonesVisible = useSeatDropStore((s) => s.supporterZonesVisible);
  const toggleSupporterZones = useSeatDropStore((s) => s.toggleSupporterZones);

  // Cricket
  const cricketOverlay = useSeatDropStore((s) => s.cricketOverlay);
  const setCricketOverlay = useSeatDropStore((s) => s.setCricketOverlay);
  const cricketCamPreset = useSeatDropStore((s) => s.cricketCamPreset);
  const setCricketCamPreset = useSeatDropStore((s) => s.setCricketCamPreset);
  const sixHitActive = useSeatDropStore((s) => s.sixHitActive);
  const fireSixHit = useSeatDropStore((s) => s.fireSixHit);
  const stopSixHit = useSeatDropStore((s) => s.stopSixHit);
  const chantWaveActive = useSeatDropStore((s) => s.chantWaveActive);
  const toggleChantWave = useSeatDropStore((s) => s.toggleChantWave);

  // Live Show
  const showTheme = useSeatDropStore((s) => s.showTheme);
  const setShowTheme = useSeatDropStore((s) => s.setShowTheme);
  const showCamPreset = useSeatDropStore((s) => s.showCamPreset);
  const setShowCamPreset = useSeatDropStore((s) => s.setShowCamPreset);
  const wristbandWave = useSeatDropStore((s) => s.wristbandWave);
  const toggleWristbandWave = useSeatDropStore((s) => s.toggleWristbandWave);
  const showFlashlights = useSeatDropStore((s) => s.showFlashlights);
  const toggleShowFlashlights = useSeatDropStore((s) => s.toggleShowFlashlights);
  const stageDropActive = useSeatDropStore((s) => s.stageDropActive);
  const toggleStageDrop = useSeatDropStore((s) => s.toggleStageDrop);
  const lightShowRainbow = useSeatDropStore((s) => s.lightShowRainbow);
  const toggleLightShowRainbow = useSeatDropStore((s) => s.toggleLightShowRainbow);
  const fireTestShot = useSeatDropStore((s) => s.fireTestShot);

  // Zone selection for Cricket / Show memory ticket drop
  const selectedZoneId = useSeatDropStore((s) => s.selectedZoneId);
  const selectVenueZone = useSeatDropStore((s) => s.selectVenueZone);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const enterSeatViewPov = useSeatDropStore((s) => s.enterSeatViewPov);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);

  const [footballOpen, setFootballOpen] = useState(false);
  const [dropCount, setDropCount] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (dropCount === null) return;
    if (dropCount === 0) {
      if (!useSeatDropStore.getState().stageDropActive) {
        useSeatDropStore.getState().toggleStageDrop();
      }
      const done = window.setTimeout(() => setDropCount(null), 550);
      return () => window.clearTimeout(done);
    }
    const t = window.setTimeout(() => setDropCount((c) => (c !== null ? c - 1 : null)), 720);
    return () => window.clearTimeout(t);
  }, [dropCount]);

  if (drillLevel === 'intro' || activeIntro !== 'none') return null;

  const venue = getVenueById(activeVenueId);
  const selectedZone =
    venue.zones.find((z) => z.id === selectedZoneId) ?? venue.zones[0];

  const getZoneTarget = () =>
    activeSeatView && activeSeatView.zoneId === selectedZone?.id
      ? activeSeatView
      : activeMode === 'cricket'
        ? getCricketZoneSeatTarget(selectedZone?.id ?? 'boundary', activeVenueId)
        : getShowZoneSeatTarget(selectedZone?.id ?? 'frontrow', activeVenueId);

  const dropZoneTicket = () => {
    setVipUpgraded(false);
    const t = getZoneTarget();
    const snap = captureViewSnapshot({
      position: [t.position[0], t.position[1] + t.eyeHeight, t.position[2]],
      lookAt: t.lookAt,
      fov: t.fov,
    });
    openTicketModal('ticket', snap, 'single');
  };

  // FOOTBALL compact collapsible pill bar (keeps PULSE ARENA completely uncluttered!)
  if (activeMode === 'football') {
    if (drillLevel === 'pov') return null;
    return (
      <>
        <VarReviewOverlay />
        <div className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 z-20 hidden sm:flex flex-col items-center gap-1.5">
          {footballOpen && (
            <div className="glass-card rounded-2xl p-2 flex items-center gap-1 flex-wrap justify-center max-w-[90vw] border-violet/40">
              {FOOTBALL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFootballPreset(p.id)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                    footballPreset === p.id
                      ? 'bg-lime text-void'
                      : 'bg-white/5 text-ink/85 hover:bg-white/15'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <span className="w-px h-4 bg-white/15 mx-0.5" />
              <button
                type="button"
                onClick={toggleSupporterZones}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  supporterZonesVisible ? 'bg-cyan text-void' : 'bg-white/5 text-ink/85 hover:bg-white/15'
                }`}
              >
                Ultras
              </button>
              <button
                type="button"
                onClick={() => setVarReviewOpen(!varReviewOpen)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  varReviewOpen ? 'bg-cyan text-void' : 'bg-white/5 text-ink/85 hover:bg-white/15'
                }`}
              >
                VAR
              </button>
              <button
                type="button"
                onClick={toggleDerbyMode}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  derbyMode ? 'bg-pink text-ink' : 'bg-white/5 text-ink/85 hover:bg-white/15'
                }`}
              >
                {derbyMode ? 'Derby Night ON' : 'Derby Night'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFootballPreset('penalty');
                  fireTestShot('right');
                }}
                className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer bg-lime/20 text-lime hover:bg-lime hover:text-void transition"
              >
                Take Penalty
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setFootballOpen((v) => !v)}
            className="glass-card rounded-full px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 text-ink/90 hover:border-lime/50 cursor-pointer"
          >
            <Camera className="w-3 h-3 text-lime" />
            <span>Match Cams • VAR • Derby</span>
            {footballOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>
        </div>
      </>
    );
  }

  // CRICKET Mode HUD (hide cleanly while inside 360° Seat POV or previewing a picked seat)
  if (activeMode === 'cricket') {
    if (drillLevel === 'pov' || drillLevel === 'seat') return null;
    const st = venue.cricketStats;
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-2.5 sm:p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
        {/* Left: Live Demo Scoreboard + Zones */}
        <div className="pointer-events-auto glass-card rounded-2xl p-3 max-w-sm w-full sm:w-[340px] border-lime/35">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-lime" />
                <span className="font-display-tight text-xl text-ink leading-none">
                  {st?.battingTeam} {st?.score}
                </span>
                <span className="text-[10px] font-mono text-cyan">({st?.overs} ov)</span>
              </div>
              <div className="text-[9px] font-mono text-muted mt-0.5">
                {venue.inspiredBy} • CRR {st?.runRate} (DEMO)
              </div>
            </div>
            <span className="sticker-badge bg-pink text-ink text-[8px]">DEMO</span>
          </div>

          {/* Last 6 balls */}
          <div className="flex items-center gap-1 mb-2">
            <span className="text-[9px] font-mono text-muted uppercase mr-1">Last 6:</span>
            {st?.lastSixBalls.map((b, i) => (
              <span
                key={i}
                className={`w-5 h-5 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${
                  b === '6'
                    ? 'bg-pink text-ink'
                    : b === '4'
                      ? 'bg-cyan text-void'
                      : b === 'W'
                        ? 'bg-red-500 text-ink'
                        : 'bg-white/10 text-ink'
                }`}
              >
                {b}
              </span>
            ))}
          </div>

          {/* Zone chips */}
          <div className="flex gap-1 overflow-x-auto chip-scroll pb-1 mb-2">
            {venue.zones.map((z) => {
              const active = selectedZone?.id === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => selectVenueZone(z)}
                  className={`px-2 py-1 rounded-lg text-[9px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer transition ${
                    active ? 'bg-lime text-void' : 'bg-white/5 text-ink/80 hover:bg-white/15'
                  }`}
                >
                  {z.label}
                </button>
              );
            })}
          </div>

          {selectedZone && (
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
              <div className="min-w-0 font-mono">
                <div className="text-[11px] font-bold text-ink truncate">
                  {selectedZone.label}{' '}
                  <span className="text-lime">{formatInr(selectedZone.priceInr)}</span>
                </div>
                <div className="text-[9px] text-muted truncate">
                  {selectedZone.seatsLeft} open • {selectedZone.blurb}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => enterSeatViewPov(getZoneTarget(), true)}
                  className="rounded-xl bg-cyan text-void px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer hover:brightness-110"
                  title="Enter 360° seat view"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>360°</span>
                </button>
                <button
                  type="button"
                  onClick={dropZoneTicket}
                  className="rounded-xl bg-lime text-void px-3 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer hover:brightness-110"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Drop</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Overlays, Six Celebration, Chant & Camera Presets */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {sixHitActive && (
            <div className="sticker-badge sd-event-pop bg-pink text-ink text-xs px-3 py-1">
              SIX! • 98m (est.) • BALL ARC LIVE
            </div>
          )}
          {cricketOverlay === 'sixzone' && !sixHitActive && (
            <div className="sticker-badge bg-cyan text-void text-[9px] px-2.5 py-1">
              SIX HUNTER: 68% est. catch zone (deep mid-wicket)
            </div>
          )}
          {cricketOverlay === 'fanzones' && (
            <div className="sticker-badge bg-lime text-void text-[9px] px-2.5 py-1">
              FAN ARMY ZONES: HOME (E/N) vs AWAY (W/S)
            </div>
          )}
          <div className="glass-card rounded-2xl p-1.5 flex items-center gap-1 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => setCricketOverlay(cricketOverlay === 'boundary' ? 'none' : 'boundary')}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer ${
                cricketOverlay === 'boundary' ? 'bg-lime text-void' : 'bg-white/5 text-ink/85'
              }`}
            >
              Boundary
            </button>
            <button
              type="button"
              onClick={() => setCricketOverlay(cricketOverlay === 'sixzone' ? 'none' : 'sixzone')}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer ${
                cricketOverlay === 'sixzone' ? 'bg-pink text-ink' : 'bg-white/5 text-ink/85'
              }`}
            >
              Six Zone
            </button>
            <button
              type="button"
              onClick={() => setCricketOverlay(cricketOverlay === 'fanzones' ? 'none' : 'fanzones')}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer ${
                cricketOverlay === 'fanzones' ? 'bg-cyan text-void' : 'bg-white/5 text-ink/85'
              }`}
            >
              Fan Zones
            </button>
            <button
              type="button"
              onClick={() => (sixHitActive ? stopSixHit() : fireSixHit())}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer flex items-center gap-1 ${
                sixHitActive ? 'bg-pink text-ink' : 'bg-lime text-void'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>{sixHitActive ? 'Stop Six' : 'Hit Six!'}</span>
            </button>
            <button
              type="button"
              onClick={toggleChantWave}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer flex items-center gap-1 ${
                chantWaveActive ? 'bg-violet text-ink' : 'bg-white/5 text-ink/85'
              }`}
              title={st?.chantLabel}
            >
              <Sparkles className="w-3 h-3 text-lime" />
              <span>{chantWaveActive ? 'Chanting!' : 'Chant'}</span>
            </button>
          </div>

          <div className="glass-card rounded-2xl p-1 flex items-center gap-1 overflow-x-auto max-w-full chip-scroll">
            {CRICKET_CAMS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCricketCamPreset(c.id)}
                className={`px-2 py-1 rounded-xl text-[10px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer ${
                  cricketCamPreset === c.id ? 'bg-cyan text-void' : 'text-muted hover:text-ink'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // LIVE SHOWS Mode HUD (hide cleanly while inside 360° Seat POV or previewing a picked seat/pit)
  if (drillLevel === 'pov' || drillLevel === 'seat') return null;
  const sd = venue.showDetails;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-2.5 sm:p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
      {/* Left: Artist / Event Details + Zone Picker + Memory Ticket */}
      <div className="pointer-events-auto glass-card rounded-2xl p-3 max-w-sm w-full sm:w-[350px] border-pink/40">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div>
            <div className="flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-pink" />
              <span className="font-display-tight text-xl text-ink leading-none">
                {venue.eventTitle}
              </span>
            </div>
            <div className="text-[9px] font-mono text-muted mt-0.5">
              {sd?.setTime} • {sd?.duration} (Fictional)
            </div>
            <div className="text-[9px] font-mono text-amber-200/85 mt-0.5">
              {sd?.acousticNote}
            </div>
          </div>
          <span className="sticker-badge bg-cyan text-void text-[8px]">SHOW</span>
        </div>

        {/* Zones: Front-Row, GA Standing Pit, VIP Deck, Backstage, Balcony */}
        <div className="flex gap-1 overflow-x-auto chip-scroll pb-1 my-2">
          {venue.zones.map((z) => {
            const active = selectedZone?.id === z.id;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => selectVenueZone(z)}
                className={`px-2 py-1 rounded-lg text-[9px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer transition ${
                  active ? 'bg-pink text-ink' : 'bg-white/5 text-ink/80 hover:bg-white/15'
                }`}
              >
                {z.badge ?? z.label}
              </button>
            );
          })}
        </div>

        {selectedZone && (
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
            <div className="min-w-0 font-mono">
              <div className="text-[11px] font-bold text-ink truncate">
                {selectedZone.label}{' '}
                <span className="text-lime">{formatInr(selectedZone.priceInr)}</span>
              </div>
              <div className="text-[9px] text-muted truncate">
                {selectedZone.seatsLeft} left • {selectedZone.category}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => enterSeatViewPov(getZoneTarget(), true)}
                className="rounded-xl bg-cyan text-void px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer hover:brightness-110"
                title="Enter 360° seat/pit view"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>360°</span>
              </button>
              <button
                type="button"
                onClick={dropZoneTicket}
                className="rounded-xl bg-lime text-void px-3 py-1.5 text-[10px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer hover:brightness-110"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Memory</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right: Theme Switcher + Wristbands / Flashlights + Stage View Presets */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="glass-card rounded-2xl p-1.5 flex items-center gap-1 flex-wrap justify-end">
          {SHOW_THEMES.map((t) => {
            const tm = SHOW_THEME_META[t];
            const active = showTheme === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setShowTheme(t)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  active ? 'text-void' : 'bg-white/5 text-ink/85 hover:bg-white/15'
                }`}
                style={active ? { backgroundColor: tm.primary } : undefined}
              >
                {tm.label}
              </button>
            );
          })}
          <span className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={toggleWristbandWave}
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer ${
              wristbandWave ? 'bg-lime text-void' : 'bg-white/5 text-ink/85'
            }`}
          >
            Wristbands
          </button>
          <button
            type="button"
            onClick={toggleShowFlashlights}
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer flex items-center gap-1 ${
              showFlashlights ? 'bg-amber-300 text-void' : 'bg-white/5 text-ink/85'
            }`}
          >
            <Flashlight className="w-3 h-3" />
            <span>Wave</span>
          </button>
          <button
            type="button"
            onClick={toggleLightShowRainbow}
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer ${
              lightShowRainbow ? 'bg-gradient-to-r from-cyan via-pink to-lime text-void' : 'bg-white/5 text-ink/85'
            }`}
          >
            Light Show
          </button>
          <button
            type="button"
            onClick={() => {
              if (stageDropActive) {
                setDropCount(null);
                toggleStageDrop();
                return;
              }
              if (reducedMotion) {
                toggleStageDrop();
                return;
              }
              setDropCount(3);
            }}
            className={`btn-magnetic px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer border ${
              stageDropActive ? 'bg-pink text-ink border-pink' : 'bg-white/5 text-lime border-lime/40 hover:bg-lime/15'
            }`}
          >
            {dropCount !== null ? `Drop in ${dropCount}...` : stageDropActive ? 'Drop LIVE!' : 'Stage Drop'}
          </button>
        </div>

        {/* Non-blocking Concert Drop Countdown (1 Hz, pointer-events: none) */}
        {dropCount !== null && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-24 z-40 flex justify-center"
          >
            <div
              key={dropCount}
              className="sd-event-pop font-display-tight text-7xl sm:text-8xl text-lime drop-shadow-[0_6px_24px_rgba(0,0,0,0.9)]"
            >
              {dropCount === 0 ? 'DROP!' : dropCount}
            </div>
          </div>
        )}

        <div className="glass-card rounded-2xl p-1 flex items-center gap-1 overflow-x-auto max-w-full chip-scroll">
          {SHOW_CAMS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setShowCamPreset(c.id)}
              className={`px-2 py-1 rounded-xl text-[10px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer ${
                showCamPreset === c.id ? 'bg-cyan text-void' : 'text-muted hover:text-ink'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
