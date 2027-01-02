import { create } from 'zustand';
import type { InspectViewId, StandId, TierId } from '../config/stadiumConfig';
import type { TimeOfDay } from '../config/theme';
import {
  DEFAULT_VENUE_ID,
  getVenueById,
  type EventMode,
  type ShowTheme,
  type VenueId,
} from '../data/venues';
import type { VibeMetric } from '../data/vibes';
import {
  loadFanProfile,
  saveFanProfile,
  type FanProfile,
  type HeatmapMode,
} from '../data/smart';
import {
  loadFunProgress,
  saveFunProgress,
  type FanAvatarConfig,
  type FunProgress,
  type ThemePresetId,
  type WeatherPreset,
} from '../data/atmosphere';
import type { MatchdayPhase, TwinCategory } from '../data/matchday';
import { getSeatRecord } from '../data/seats';
import type { SeatViewTarget } from '../data/seatView';
import {
  detectStartupRenderMode,
  type WebGlDiagnostics,
} from '../utils/webglProbe';
import { loadSoundPreference, stadiumAudio } from '../utils/audio';

export type ActiveIntroKind = 'none' | 'main' | 'football' | 'cricket' | 'show';

export type QualityMode = 'high' | 'low';
export type DrillLevel = 'intro' | 'bowl' | 'stand' | 'block' | 'row' | 'seat' | 'pov' | 'vip';
export type ActiveDrawer = 'none' | 'vibe' | 'squad';
export type GoalTargetSide = 'left' | 'right';
export type FootballPreset = 'none' | 'goal' | 'midfield' | 'corner' | 'goalline' | 'penalty' | 'tactical';
export type CricketOverlay = 'none' | 'boundary' | 'sixzone' | 'fanzones';
export type CricketCamPreset = 'overview' | 'pitch' | 'bowler' | 'pavilion' | 'sixzone' | 'fanzone' | 'sixpred' | 'dugout';
export type ShowCamPreset =
  | 'overview'
  | 'frontrow'
  | 'gapit'
  | 'vipdeck'
  | 'backstage'
  | 'soundboard'
  | 'balcony'
  | 'entrance';
export type SmartTab = 'rec' | 'search' | 'heatmap' | 'chat' | 'profile';
export type FunTab = 'fx' | 'passport' | 'lineup' | 'director' | 'theme';
export type MatchdayTab = 'twin' | 'food' | 'merch' | 'parking' | 'access' | 'sim';
export type LabsTab = 'vr' | 'ar' | 'lounge' | 'wall';
export type DroneMode = 'off' | 'free' | 'orbit' | 'land';
export type TicketSkin = 'holo' | 'gold' | 'cyber' | 'sunset' | 'emerald';
export type StadiumMoodId = 'tension' | 'explosion' | 'rainy-derby' | 'festival' | 'sunrise' | 'death-over';
export const VIP_UPGRADE_DELTA_INR = 5500;
export const HOLD_DURATION_MS = 5 * 60 * 1000;

export interface PerfStats {
  fps: number;
  avgFps10s: number;
  avgWindowSec: number;
  avgDone: boolean;
  drawCalls: number;
  triangles: number;
  geometries: number;
  gpuRenderer: string;
  totalSeats: number;
  availableSeats: number;
  soldSeats: number;
}

interface SeatDropState {
  renderMode: '3d' | '2d';
  startupWebGlDiag: WebGlDiagnostics | null;
  diagnosticsModalOpen: boolean;
  qualityMode: QualityMode;
  manualQualityOverride: boolean;
  autoLowNotice: boolean;
  bloomEnabled: boolean;
  beamsEnabled: boolean;
  timeOfDay: TimeOfDay;
  inspectView: InspectViewId;
  inspectViewSeq: number;
  loadProgress: number;
  isReady: boolean;
  showDevStats: boolean;
  benchSeq: number;
  perfStats: PerfStats;

  // Phase 2 drill-down & selection
  drillLevel: DrillLevel;
  activeStand: StandId | null;
  activeSectionKey: string | null;
  activeRow: number | null;
  selectedSeatIndex: number | null;
  activeSeatView: SeatViewTarget | null;
  hoveredStand: StandId | null;
  hoveredSectionKey: string | null;
  hoveredRow: number | null;
  hoveredSeatIndex: number | null;
  minimapTier: TierId;
  minimapOpen: boolean;
  camSeq: number;
  teleportSeq: number;
  standWaveSeq: number;
  modeWipeSeq: number;
  inspectOverride: InspectViewId | null;

  // Phase 3: Gen Z Features
  activeDrawer: ActiveDrawer;
  vibeTint: VibeMetric | null;
  squadSeatIndices: number[];
  squadSize: number;
  familyMode: boolean;
  kidCount: number;
  goalMode: boolean;
  goalSoundEnabled: boolean;
  goalTriggerSeq: number;
  testShotActive: boolean;
  testShotSeq: number;
  testShotGoal: GoalTargetSide;

  // Phase 4: Ticket, VIP Compare, Collectible & Auto-Tour
  ticketModalOpen: boolean;
  ticketModalTab: 'ticket' | 'drops';
  ticketMode: 'single' | 'squad';
  vipCompareOpen: boolean;
  isVipUpgraded: boolean;
  seatPovSnapshot: string | null;
  vipPovSnapshot: string | null;
  tourActive: boolean;
  tourStopIndex: number;

  // Batch 3: India Edition & Three Modes
  activeMode: EventMode;
  activeVenueId: VenueId;
  exploreModalOpen: boolean;
  footballPreset: FootballPreset;
  derbyMode: boolean;
  varReviewOpen: boolean;
  supporterZonesVisible: boolean;
  cricketOverlay: CricketOverlay;
  cricketCamPreset: CricketCamPreset;
  cricketCamSeq: number;
  sixHitActive: boolean;
  sixHitSeq: number;
  chantWaveActive: boolean;
  chantWaveSeq: number;
  showTheme: ShowTheme;
  showCamPreset: ShowCamPreset;
  showCamSeq: number;
  wristbandWave: boolean;
  showFlashlights: boolean;
  stageDropActive: boolean;
  lightShowRainbow: boolean;
  // Group E & F
  indiaPrideActive: boolean;
  festivalFusionActive: boolean;
  xrayMode: boolean;
  dreamArenaName: string | null;
  eraMode: '2020' | '2026' | '2035';
  selectedZoneId: string | null;
  selectedZoneLabel: string | null;
  selectedZonePriceInr: number | null;

  // Batch 4: Smart Features
  smartDrawerOpen: boolean;
  smartTab: SmartTab;
  heatmapMode: HeatmapMode | null;
  demandPricingEnabled: boolean;
  compareSeatA: number | null;
  compareSeatB: number | null;
  compareModalOpen: boolean;
  compareSnapA: string | null;
  compareSnapB: string | null;
  holdSeatIndex: number | null;
  holdExpiresAt: number | null;
  holdExpiredNotice: boolean;
  fanProfile: FanProfile;

  // Batch 5: Fun, Atmosphere & Rewards
  funDrawerOpen: boolean;
  funTab: FunTab;
  weatherPreset: WeatherPreset;
  fireworksActive: boolean;
  playerHologramsActive: boolean;
  crowdEnergy: number;
  activeChantLabel: string | null;
  spaceDiveActive: boolean;
  spaceDiveSeq: number;
  directorActive: boolean;
  directorShotLabel: string;
  funProgress: FunProgress;

  // Batch 6: Matchday, Digital Twin & Accessibility
  matchdayDrawerOpen: boolean;
  matchdayTab: MatchdayTab;
  twinPinsVisible: boolean;
  twinFilter: TwinCategory | 'all';
  selectedPoiId: string | null;
  bookedParkingId: string | null;
  accessibleRouteActive: boolean;
  matchdayPhase: MatchdayPhase;
  demoCart: Record<string, number>;

  // Batch 7: Experimental Labs (WebXR VR, AR Nav, Fan Lounge, Fan Wall)
  labsModalOpen: boolean;
  labsTab: LabsTab;

  // Upgrade Pass: Drone, God Mode, Team Entrance, Ticket Skin, Mood Engine
  droneMode: DroneMode;
  godModeOpen: boolean;
  teamEntranceActive: boolean;
  teamEntranceSeq: number;
  ticketSkin: TicketSkin;
  activeMood: StadiumMoodId | null;

  // Actions
  setQualityMode: (mode: QualityMode, manual?: boolean) => void;
  toggleQualityMode: () => void;
  autoFallbackToLow: () => void;
  dismissAutoLowNotice: () => void;
  setBloomEnabled: (v: boolean) => void;
  setBeamsEnabled: (v: boolean) => void;
  setTimeOfDay: (t: TimeOfDay) => void;
  jumpToInspectView: (view: InspectViewId) => void;
  setLoadProgress: (p: number) => void;
  markReady: () => void;
  toggleDevStats: () => void;
  restartBench: () => void;
  setPerfStats: (stats: PerfStats) => void;

  skipIntro: () => void;
  goToBowl: () => void;
  selectStand: (stand: StandId) => void;
  selectSection: (sectionKey: string) => void;
  selectRow: (row: number) => void;
  selectSeat: (globalIndex: number) => void;
  selectSeatView: (target: SeatViewTarget) => void;
  enterSeatViewPov: (target?: SeatViewTarget, fast?: boolean) => void;
  clearSeatView: () => void;
  enterPov: (globalIndex?: number) => void;
  exitPov: () => void;
  stepBack: () => void;
  setHoverStand: (stand: StandId | null) => void;
  setHoverSection: (sectionKey: string | null) => void;
  setHoverRow: (row: number | null) => void;
  setHoverSeat: (seatIndex: number | null) => void;
  clearHover: () => void;
  setMinimapTier: (tier: TierId) => void;
  toggleMinimap: () => void;
  setMinimapOpen: (open: boolean) => void;

  // Phase 3 actions
  setActiveDrawer: (d: ActiveDrawer) => void;
  toggleDrawer: (d: Exclude<ActiveDrawer, 'none'>) => void;
  setVibeTint: (v: VibeMetric | null) => void;
  setSquadSize: (n: number) => void;
  setFamilyMode: (v: boolean) => void;
  setKidCount: (n: number) => void;
  applySquadSeats: (indices: number[], flyToSeat?: boolean) => void;
  clearSquad: () => void;
  hydrateSharedSquad: (indices: number[], familyMode: boolean, kidCount: number) => void;
  toggleGoalMode: () => void;
  setGoalSoundEnabled: (v: boolean) => void;
  fireTestShot: (goal?: GoalTargetSide) => void;
  stopTestShot: () => void;

  // Phase 4 actions
  openTicketModal: (
    tab?: 'ticket' | 'drops',
    povSnapshot?: string | null,
    mode?: 'single' | 'squad',
  ) => void;
  closeTicketModal: () => void;
  setTicketModalTab: (tab: 'ticket' | 'drops') => void;
  setSeatPovSnapshot: (url: string | null) => void;
  setVipPovSnapshot: (url: string | null) => void;
  openVipCompare: (seatSnap?: string | null, vipSnap?: string | null) => void;
  closeVipCompare: (keepVip?: boolean) => void;
  setVipUpgraded: (v: boolean) => void;
  startTour: () => void;
  stopTour: () => void;
  setTourStopIndex: (idx: number) => void;

  // Batch 3 actions
  setExploreModalOpen: (v: boolean) => void;
  selectVenue: (id: VenueId) => void;
  setFootballPreset: (p: FootballPreset) => void;
  toggleDerbyMode: () => void;
  setVarReviewOpen: (v: boolean) => void;
  toggleSupporterZones: () => void;
  setCricketOverlay: (o: CricketOverlay) => void;
  setCricketCamPreset: (p: CricketCamPreset) => void;
  fireSixHit: () => void;
  stopSixHit: () => void;
  toggleChantWave: () => void;
  setShowTheme: (t: ShowTheme) => void;
  setShowCamPreset: (p: ShowCamPreset) => void;
  toggleWristbandWave: () => void;
  toggleShowFlashlights: () => void;
  toggleStageDrop: () => void;
  toggleLightShowRainbow: () => void;
  toggleIndiaPride: () => void;
  toggleFestivalFusion: () => void;
  toggleXrayMode: () => void;
  setDreamArenaName: (name: string | null) => void;
  setEraMode: (era: '2020' | '2026' | '2035') => void;
  teleportToSeat: (globalIndex: number) => void;
  selectVenueZone: (zone: { id: string; label: string; priceInr: number } | null) => void;

  // Batch 4 actions
  setSmartDrawerOpen: (v: boolean) => void;
  toggleSmartDrawer: (tab?: SmartTab) => void;
  setSmartTab: (t: SmartTab) => void;
  setHeatmapMode: (m: HeatmapMode | null) => void;
  setDemandPricingEnabled: (v: boolean) => void;
  pinCompareSeat: (slot: 'A' | 'B', globalIndex: number) => void;
  openCompareModal: (snapA?: string | null, snapB?: string | null) => void;
  closeCompareModal: () => void;
  clearCompareSeats: () => void;
  holdSeat: (globalIndex: number) => void;
  releaseHold: (expired?: boolean) => void;
  dismissHoldExpiredNotice: () => void;
  updateFanProfile: (patch: Partial<FanProfile>) => void;

  // Batch 5 actions
  setFunDrawerOpen: (v: boolean) => void;
  toggleFunDrawer: (tab?: FunTab) => void;
  setFunTab: (t: FunTab) => void;
  setWeatherPreset: (w: WeatherPreset) => void;
  toggleFireworks: () => void;
  togglePlayerHolograms: () => void;
  triggerChant: (label: string, boost: number) => void;
  startSpaceDive: () => void;
  stopSpaceDive: () => void;
  toggleDirector: () => void;
  setDirectorShotLabel: (label: string) => void;
  setThemePreset: (t: ThemePresetId) => void;
  updateAvatar: (patch: Partial<FanAvatarConfig>) => void;
  unlockBadge: (badgeId: string, xpBonus?: number) => void;

  // Batch 6 actions
  setMatchdayDrawerOpen: (v: boolean) => void;
  toggleMatchdayDrawer: (tab?: MatchdayTab) => void;
  setMatchdayTab: (t: MatchdayTab) => void;
  setTwinPinsVisible: (v: boolean) => void;
  setTwinFilter: (f: TwinCategory | 'all') => void;
  setSelectedPoiId: (id: string | null) => void;
  bookParking: (id: string | null) => void;
  setAccessibleRouteActive: (v: boolean) => void;
  setMatchdayPhase: (p: MatchdayPhase) => void;
  addCartItem: (itemId: string) => void;
  removeCartItem: (itemId: string) => void;
  clearCart: () => void;

  // Batch 7 actions
  setLabsModalOpen: (v: boolean) => void;
  setLabsTab: (t: LabsTab) => void;

  // Upgrade Pass actions
  setDroneMode: (m: DroneMode) => void;
  setGodModeOpen: (v: boolean) => void;
  toggleGodMode: () => void;
  toggleTeamEntrance: () => void;
  setTicketSkin: (s: TicketSkin) => void;
  setCrowdEnergy: (n: number) => void;
  applyStadiumMood: (mood: StadiumMoodId) => void;

  // 2D Mode / WebGL fallback actions
  setRenderMode: (mode: '3d' | '2d') => void;
  switchTo2dMode: (diag?: WebGlDiagnostics | null) => void;
  setStartupWebGlDiag: (diag: WebGlDiagnostics | null) => void;
  setDiagnosticsModalOpen: (open: boolean) => void;

  // Entry gate, intros & tutorial
  gateDismissed: boolean;
  activeIntro: ActiveIntroKind;
  introSeq: number;
  introPhaseLabel: string;
  mainIntroPortalsReady: boolean;
  portalTargetVenueId: VenueId | null;
  tutorialOpen: boolean;
  tutorialTab: 'tour' | 'guide';
  dismissGate: (soundOn: boolean) => void;
  playIntro: (kind: Exclude<ActiveIntroKind, 'none'>) => void;
  setIntroUiState: (patch: { introPhaseLabel?: string; mainIntroPortalsReady?: boolean }) => void;
  selectIntroPortal: (venueId: VenueId) => void;
  clearIntroPortal: () => void;
  skipActiveIntro: () => void;
  finishIntro: () => void;
  setTutorialOpen: (open: boolean) => void;
  setTutorialTab: (tab: 'tour' | 'guide') => void;
}

/** Step 0: Phones default directly to LOW mode; optional ?quality=low|high deep-link. */
function detectInitialQuality(): QualityMode {
  if (typeof window === 'undefined') return 'high';
  try {
    const q = new URLSearchParams(window.location.search).get('quality');
    if (q === 'low') return 'low';
    if (q === 'high') return 'high';
  } catch {
    // ignore URL parse issues
  }
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = window.innerWidth < 768;
  const mobileUa = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '');
  const lowMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (small || mobileUa || coarse || (typeof lowMem === 'number' && lowMem <= 4)) {
    return 'low';
  }
  return 'high';
}

const initialRenderProbe = detectStartupRenderMode();
const initialQuality = detectInitialQuality();
const isWideDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
const initialVenueId: VenueId = (() => {
  if (typeof window === 'undefined') return DEFAULT_VENUE_ID;
  try {
    const v = new URLSearchParams(window.location.search).get('venue') as VenueId | null;
    if (v) {
      const found = getVenueById(v);
      if (found.id === v) return v;
    }
  } catch {
    // ignore URL parse issues
  }
  return DEFAULT_VENUE_ID;
})();
const initialVenue = getVenueById(initialVenueId);
const hasSeenIntro = (() => {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem('seatdrop_intro_seen') === '1';
  } catch {
    return false;
  }
})();

export const useSeatDropStore = create<SeatDropState>((set, get) => ({
  renderMode: initialRenderProbe.mode,
  startupWebGlDiag: initialRenderProbe.diagnostics,
  diagnosticsModalOpen: false,
  qualityMode: initialQuality,
  manualQualityOverride: false,
  autoLowNotice: false,
  bloomEnabled: initialQuality === 'high',
  beamsEnabled: initialQuality === 'high',
  timeOfDay: 'night',
  inspectView: 'above',
  inspectViewSeq: 0,
  loadProgress: initialRenderProbe.mode === '2d' ? 100 : 12,
  isReady: initialRenderProbe.mode === '2d',
  showDevStats: false,
  benchSeq: 0,
  perfStats: {
    fps: 0,
    avgFps10s: 0,
    avgWindowSec: 0,
    avgDone: false,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    gpuRenderer: 'Detecting...',
    totalSeats: 0,
    availableSeats: 0,
    soldSeats: 0,
  },

  drillLevel: initialVenueId === DEFAULT_VENUE_ID && !hasSeenIntro ? 'intro' : 'bowl',
  activeStand: null,
  activeSectionKey: null,
  activeRow: null,
  selectedSeatIndex: null,
  activeSeatView: null,
  hoveredStand: null,
  hoveredSectionKey: null,
  hoveredRow: null,
  hoveredSeatIndex: null,
  minimapTier: 1,
  minimapOpen: isWideDesktop,
  camSeq: 0,
  teleportSeq: 0,
  standWaveSeq: 0,
  modeWipeSeq: 0,
  inspectOverride: null,

  activeDrawer: 'none',
  vibeTint: null,
  squadSeatIndices: [],
  squadSize: 4,
  familyMode: false,
  kidCount: 1,
  goalMode: false,
  goalSoundEnabled: loadSoundPreference(), // ON by default for first-time visitors, persisted
  goalTriggerSeq: 0,
  gateDismissed: false,
  activeIntro: 'none',
  introSeq: 0,
  introPhaseLabel: '',
  mainIntroPortalsReady: false,
  portalTargetVenueId: null,
  tutorialOpen: false,
  tutorialTab: 'tour',
  testShotActive: false,
  testShotSeq: 0,
  testShotGoal: 'right',

  ticketModalOpen: false,
  ticketModalTab: 'ticket',
  ticketMode: 'single',
  vipCompareOpen: false,
  isVipUpgraded: false,
  seatPovSnapshot: null,
  vipPovSnapshot: null,
  tourActive: false,
  tourStopIndex: 0,

  activeMode: initialVenue.mode,
  activeVenueId: initialVenueId,
  exploreModalOpen: false,
  footballPreset: 'none',
  derbyMode: Boolean(initialVenue.footballDetails?.isDerby),
  varReviewOpen: false,
  supporterZonesVisible: Boolean(initialVenue.footballDetails?.isDerby),
  cricketOverlay: 'none',
  cricketCamPreset: 'overview',
  cricketCamSeq: 0,
  sixHitActive: false,
  sixHitSeq: 0,
  chantWaveActive: false,
  chantWaveSeq: 0,
  showTheme: initialVenue.showDetails?.defaultTheme ?? 'edm',
  showCamPreset: 'overview',
  showCamSeq: 0,
  wristbandWave: true,
  showFlashlights: false,
  stageDropActive: false,
  lightShowRainbow: false,
  indiaPrideActive: false,
  festivalFusionActive: false,
  xrayMode: false,
  dreamArenaName: null,
  eraMode: '2026',
  selectedZoneId: initialVenue.zones[0]?.id ?? null,
  selectedZoneLabel: initialVenue.zones[0]?.label ?? null,
  selectedZonePriceInr: initialVenue.zones[0]?.priceInr ?? null,

  smartDrawerOpen: false,
  smartTab: 'search',
  heatmapMode: null,
  demandPricingEnabled: true,
  compareSeatA: null,
  compareSeatB: null,
  compareModalOpen: false,
  compareSnapA: null,
  compareSnapB: null,
  holdSeatIndex: null,
  holdExpiresAt: null,
  holdExpiredNotice: false,
  fanProfile: loadFanProfile(),

  funDrawerOpen: false,
  funTab: 'fx',
  weatherPreset: 'clear',
  fireworksActive: false,
  playerHologramsActive: false,
  crowdEnergy: 64,
  activeChantLabel: null,
  spaceDiveActive: false,
  spaceDiveSeq: 0,
  directorActive: false,
  directorShotLabel: 'Hero Orbit',
  funProgress: loadFunProgress(),

  matchdayDrawerOpen: false,
  matchdayTab: 'twin',
  twinPinsVisible: false,
  twinFilter: 'all',
  selectedPoiId: null,
  bookedParkingId: null,
  accessibleRouteActive: false,
  matchdayPhase: 'kickoff',
  demoCart: {},

  labsModalOpen: false,
  labsTab: 'vr',

  droneMode: 'off',
  godModeOpen: false,
  teamEntranceActive: false,
  teamEntranceSeq: 0,
  ticketSkin: 'holo',
  activeMood: null,

  setQualityMode: (mode, manual = true) =>
    set({
      qualityMode: mode,
      manualQualityOverride: manual,
      autoLowNotice: false,
      bloomEnabled: mode === 'high',
      beamsEnabled: mode === 'high',
    }),
  toggleQualityMode: () =>
    set((s) => {
      const next: QualityMode = s.qualityMode === 'high' ? 'low' : 'high';
      return {
        qualityMode: next,
        manualQualityOverride: true,
        autoLowNotice: false,
        bloomEnabled: next === 'high',
        beamsEnabled: next === 'high',
      };
    }),
  autoFallbackToLow: () =>
    set((s) => {
      if (s.qualityMode === 'low' || s.manualQualityOverride) return s;
      return {
        qualityMode: 'low',
        bloomEnabled: false,
        beamsEnabled: false,
        autoLowNotice: true,
      };
    }),
  dismissAutoLowNotice: () => set({ autoLowNotice: false }),
  setBloomEnabled: (v) => set({ bloomEnabled: v }),
  setBeamsEnabled: (v) => set({ beamsEnabled: v }),
  setTimeOfDay: (t) => set({ timeOfDay: t }),
  jumpToInspectView: (view) =>
    set((s) => ({
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : s.drillLevel === 'pov' ? 'seat' : s.drillLevel,
      inspectView: view,
      inspectOverride: view,
      inspectViewSeq: s.inspectViewSeq + 1,
      camSeq: s.camSeq + 1,
      testShotActive: false,
    })),
  setLoadProgress: (p) => set({ loadProgress: Math.min(100, Math.max(0, p)) }),
  markReady: () => set({ loadProgress: 100, isReady: true }),
  toggleDevStats: () => set((s) => ({ showDevStats: !s.showDevStats })),
  restartBench: () => set((s) => ({ benchSeq: s.benchSeq + 1 })),
  setPerfStats: (perfStats) => set({ perfStats }),

  skipIntro: () => {
    try {
      window.sessionStorage.setItem('seatdrop_intro_seen', '1');
    } catch {
      // ignore storage restrictions
    }
    set((s) => ({
      drillLevel: 'bowl',
      inspectOverride: null,
      camSeq: s.camSeq + 1,
    }));
  },

  goToBowl: () =>
    set((s) => ({
      drillLevel: 'bowl',
      droneMode: 'off',
      activeStand: null,
      activeSectionKey: null,
      activeRow: null,
      selectedSeatIndex: null,
      activeSeatView: null,
      hoveredStand: null,
      hoveredSectionKey: null,
      hoveredRow: null,
      hoveredSeatIndex: null,
      inspectOverride: null,
      testShotActive: false,
      camSeq: s.camSeq + 1,
    })),

  selectStand: (stand) =>
    set((s) => ({
      drillLevel: 'stand',
      activeStand: stand,
      activeSectionKey: null,
      activeRow: null,
      selectedSeatIndex: null,
      activeSeatView: null,
      hoveredStand: null,
      hoveredSectionKey: null,
      hoveredRow: null,
      hoveredSeatIndex: null,
      inspectOverride: null,
      testShotActive: false,
      standWaveSeq: s.standWaveSeq + 1,
      camSeq: s.camSeq + 1,
    })),

  selectSection: (sectionKey) => {
    const [blockCode, tierStr] = sectionKey.split('-T');
    const stand = blockCode[0] as StandId;
    const tierId = Number(tierStr) as TierId;
    set((s) => ({
      drillLevel: 'block',
      activeStand: stand,
      activeSectionKey: sectionKey,
      activeRow: null,
      selectedSeatIndex: null,
      hoveredSectionKey: null,
      hoveredRow: null,
      hoveredSeatIndex: null,
      minimapTier: tierId,
      inspectOverride: null,
      testShotActive: false,
      camSeq: s.camSeq + 1,
    }));
  },

  selectRow: (row) =>
    set((s) => ({
      drillLevel: 'row',
      activeRow: row,
      selectedSeatIndex: null,
      hoveredRow: null,
      hoveredSeatIndex: null,
      inspectOverride: null,
      testShotActive: false,
      camSeq: s.camSeq + 1,
    })),

  selectSeat: (globalIndex) => {
    const rec = getSeatRecord(globalIndex);
    set((s) => {
      const nextExplored = [
        globalIndex,
        ...s.fanProfile.exploredSeats.filter((x) => x !== globalIndex),
      ].slice(0, 12);
      const nextProfile = { ...s.fanProfile, exploredSeats: nextExplored };
      saveFanProfile(nextProfile);
      return {
        drillLevel: 'seat',
        activeStand: rec.stand,
        activeSectionKey: rec.sectionKey,
        activeRow: rec.row,
        selectedSeatIndex: globalIndex,
        hoveredSeatIndex: null,
        minimapTier: rec.tier,
        inspectOverride: null,
        testShotActive: false,
        fanProfile: nextProfile,
        camSeq: s.camSeq + 1,
      };
    });
  },

  selectSeatView: (target) =>
    set((s) => ({
      activeSeatView: target,
      selectedZoneId: target.zoneId ?? s.selectedZoneId,
      drillLevel: 'seat',
      droneMode: 'off',
      activeDrawer: 'none',
      smartDrawerOpen: false,
      funDrawerOpen: false,
      matchdayDrawerOpen: false,
      godModeOpen: false,
      inspectOverride: null,
    })),

  enterSeatViewPov: (target, fast = false) =>
    set((s) => {
      const next = target ?? s.activeSeatView;
      if (!next) return s;
      return {
        activeSeatView: next,
        selectedZoneId: next.zoneId ?? s.selectedZoneId,
        drillLevel: 'pov',
        droneMode: 'off',
        activeDrawer: 'none',
        smartDrawerOpen: false,
        funDrawerOpen: false,
        matchdayDrawerOpen: false,
        godModeOpen: false,
        inspectOverride: null,
        teleportSeq: fast ? s.teleportSeq + 1 : s.teleportSeq,
        camSeq: s.camSeq + 1,
      };
    }),

  clearSeatView: () =>
    set((s) => ({
      activeSeatView: null,
      drillLevel: 'bowl',
      inspectOverride: null,
      camSeq: s.camSeq + 1,
    })),

  enterPov: (globalIndex) => {
    const state = get();
    const target = globalIndex ?? state.selectedSeatIndex;
    if (target === null) return;
    const rec = getSeatRecord(target);
    set((s) => ({
      drillLevel: 'pov',
      activeStand: rec.stand,
      activeSectionKey: rec.sectionKey,
      activeRow: rec.row,
      selectedSeatIndex: target,
      hoveredSeatIndex: null,
      minimapTier: rec.tier,
      inspectOverride: null,
      activeDrawer: 'none',
      testShotActive: false,
      camSeq: s.camSeq + 1,
    }));
  },

  exitPov: () =>
    set((s) => ({
      drillLevel: s.selectedSeatIndex !== null ? 'seat' : s.activeRow !== null ? 'row' : 'block',
      inspectOverride: null,
      testShotActive: false,
      camSeq: s.camSeq + 1,
    })),

  stepBack: () => {
    const s = get();
    if (s.tourActive) {
      s.stopTour();
      return;
    }
    if (s.drillLevel === 'vip') {
      set({
        drillLevel: s.selectedSeatIndex !== null ? 'pov' : 'bowl',
        vipCompareOpen: false,
        inspectOverride: null,
        camSeq: s.camSeq + 1,
      });
      return;
    }
    if (s.activeMode !== 'football') {
      if (s.drillLevel === 'pov') {
        set((st) => ({
          drillLevel: st.activeSeatView ? 'seat' : 'bowl',
          inspectOverride: null,
          camSeq: st.camSeq + 1,
        }));
      } else {
        set((st) => ({
          drillLevel: 'bowl',
          activeSeatView: null,
          inspectOverride: null,
          camSeq: st.camSeq + 1,
        }));
      }
      return;
    }
    if (s.drillLevel === 'pov') s.exitPov();
    else if (s.drillLevel === 'seat') {
      set({
        drillLevel: 'row',
        selectedSeatIndex: null,
        inspectOverride: null,
        testShotActive: false,
        camSeq: s.camSeq + 1,
      });
    } else if (s.drillLevel === 'row') {
      set({
        drillLevel: 'block',
        activeRow: null,
        selectedSeatIndex: null,
        inspectOverride: null,
        camSeq: s.camSeq + 1,
      });
    } else if (s.drillLevel === 'block') {
      set({
        drillLevel: 'stand',
        activeSectionKey: null,
        activeRow: null,
        selectedSeatIndex: null,
        inspectOverride: null,
        camSeq: s.camSeq + 1,
      });
    } else if (s.drillLevel === 'stand') {
      s.goToBowl();
    }
  },

  setHoverStand: (hoveredStand) => set({ hoveredStand }),
  setHoverSection: (hoveredSectionKey) => set({ hoveredSectionKey }),
  setHoverRow: (hoveredRow) => set({ hoveredRow }),
  setHoverSeat: (hoveredSeatIndex) => set({ hoveredSeatIndex }),
  clearHover: () =>
    set({
      hoveredStand: null,
      hoveredSectionKey: null,
      hoveredRow: null,
      hoveredSeatIndex: null,
    }),
  setMinimapTier: (minimapTier) => set({ minimapTier }),
  toggleMinimap: () => set((s) => ({ minimapOpen: !s.minimapOpen })),
  setMinimapOpen: (minimapOpen) => set({ minimapOpen }),

  setActiveDrawer: (activeDrawer) => set({ activeDrawer }),
  toggleDrawer: (d) =>
    set((s) => ({
      activeDrawer: s.activeDrawer === d ? 'none' : d,
      smartDrawerOpen: false,
      funDrawerOpen: false,
      matchdayDrawerOpen: false,
      godModeOpen: false,
      minimapOpen: s.activeDrawer === d ? s.minimapOpen : window.innerWidth >= 768 ? s.minimapOpen : false,
    })),
  setVibeTint: (vibeTint) =>
    set((s) => ({
      vibeTint,
      heatmapMode: vibeTint ? null : s.heatmapMode,
    })),
  setSquadSize: (n) =>
    set((s) => {
      const clamped = Math.max(2, Math.min(8, Math.round(n)));
      return {
        squadSize: clamped,
        kidCount: Math.min(s.kidCount, Math.max(0, clamped - 1)),
      };
    }),
  setFamilyMode: (familyMode) =>
    set((s) => ({
      familyMode,
      kidCount: familyMode ? Math.max(1, Math.min(s.squadSize - 1, s.kidCount || 1)) : 0,
    })),
  setKidCount: (n) =>
    set((s) => ({ kidCount: Math.max(0, Math.min(s.squadSize - 1, Math.round(n))) })),
  applySquadSeats: (indices, flyToSeat = true) => {
    if (indices.length === 0) return;
    const mid = indices[Math.floor(indices.length / 2)];
    const rec = getSeatRecord(mid);
    set((s) => ({
      squadSeatIndices: indices,
      squadSize: Math.max(2, Math.min(8, indices.length)),
      ...(flyToSeat
        ? {
            drillLevel: 'seat',
            activeStand: rec.stand,
            activeSectionKey: rec.sectionKey,
            activeRow: rec.row,
            selectedSeatIndex: mid,
            minimapTier: rec.tier,
            inspectOverride: null,
            camSeq: s.camSeq + 1,
          }
        : {}),
    }));
  },
  clearSquad: () => set({ squadSeatIndices: [] }),
  hydrateSharedSquad: (indices, familyMode, kidCount) => {
    if (indices.length === 0) return;
    const mid = indices[Math.floor(indices.length / 2)];
    const rec = getSeatRecord(mid);
    set((s) => ({
      squadSeatIndices: indices,
      squadSize: Math.max(2, Math.min(8, indices.length)),
      familyMode,
      kidCount: familyMode ? Math.min(indices.length - 1, kidCount) : 0,
      activeDrawer: 'squad',
      drillLevel: 'row',
      activeStand: rec.stand,
      activeSectionKey: rec.sectionKey,
      activeRow: rec.row,
      selectedSeatIndex: mid,
      minimapTier: rec.tier,
      inspectOverride: null,
      camSeq: s.camSeq + 1,
    }));
  },
  toggleGoalMode: () =>
    set((s) => {
      const next = !s.goalMode;
      return {
        goalMode: next,
        goalTriggerSeq: next ? s.goalTriggerSeq + 1 : s.goalTriggerSeq,
      };
    }),
  setGoalSoundEnabled: (goalSoundEnabled) => {
    stadiumAudio.setMuted(!goalSoundEnabled);
    set({ goalSoundEnabled });
  },
  fireTestShot: (goal) =>
    set((s) => ({
      testShotActive: true,
      testShotGoal: goal ?? s.testShotGoal,
      testShotSeq: s.testShotSeq + 1,
    })),
  stopTestShot: () => set({ testShotActive: false }),

  openTicketModal: (tab = 'ticket', povSnapshot, mode) =>
    set((s) => ({
      ticketModalOpen: true,
      ticketModalTab: tab,
      ticketMode: mode ?? s.ticketMode,
      activeDrawer: 'none',
      seatPovSnapshot: povSnapshot !== undefined ? povSnapshot : s.seatPovSnapshot,
    })),
  closeTicketModal: () => set({ ticketModalOpen: false }),
  setTicketModalTab: (ticketModalTab) => set({ ticketModalTab }),
  setSeatPovSnapshot: (seatPovSnapshot) => set({ seatPovSnapshot }),
  setVipPovSnapshot: (vipPovSnapshot) => set({ vipPovSnapshot }),
  openVipCompare: (seatSnap, vipSnap) =>
    set((s) => ({
      vipCompareOpen: true,
      ticketModalOpen: false,
      activeDrawer: 'none',
      drillLevel: 'vip',
      testShotActive: false,
      seatPovSnapshot: seatSnap !== undefined ? seatSnap : s.seatPovSnapshot,
      vipPovSnapshot: vipSnap !== undefined ? vipSnap : s.vipPovSnapshot,
      camSeq: s.camSeq + 1,
    })),
  closeVipCompare: (keepVip = false) =>
    set((s) => ({
      vipCompareOpen: false,
      isVipUpgraded: keepVip ? true : s.isVipUpgraded,
      ticketModalOpen: keepVip ? true : s.ticketModalOpen,
      drillLevel: keepVip
        ? 'vip'
        : s.selectedSeatIndex !== null
          ? 'pov'
          : 'bowl',
      camSeq: s.camSeq + 1,
    })),
  setVipUpgraded: (isVipUpgraded) => set({ isVipUpgraded }),
  startTour: () =>
    set((s) => ({
      tourActive: true,
      tourStopIndex: 0,
      droneMode: 'off',
      activeDrawer: 'none',
      ticketModalOpen: false,
      vipCompareOpen: false,
      inspectOverride: null,
      drillLevel: 'bowl',
      camSeq: s.camSeq + 1,
    })),
  stopTour: () =>
    set((s) => ({
      tourActive: false,
      camSeq: s.camSeq + 1,
    })),
  setTourStopIndex: (tourStopIndex) => set({ tourStopIndex }),

  setExploreModalOpen: (exploreModalOpen) => set({ exploreModalOpen }),
  selectVenue: (id) => {
    const venue = getVenueById(id);
    const introKey = `seatdrop_mode_intro_${venue.mode}`;
    let playModeIntro = false;
    try {
      if (get().gateDismissed && window.sessionStorage.getItem(introKey) !== '1') {
        playModeIntro = true;
        window.sessionStorage.setItem(introKey, '1');
      }
    } catch {
      // ignore storage errors
    }
    set((s) => {
      const nextStamps = s.funProgress.stamps.includes(venue.id)
        ? s.funProgress.stamps
        : [...s.funProgress.stamps, venue.id];
      const nextProgress: FunProgress = {
        ...s.funProgress,
        stamps: nextStamps,
        xp: s.funProgress.xp + (nextStamps.length > s.funProgress.stamps.length ? 60 : 0),
      };
      saveFunProgress(nextProgress);
      return {
      activeVenueId: venue.id,
      activeMode: venue.mode,
      exploreModalOpen: false,
      funProgress: nextProgress,
      directorActive: false,
      spaceDiveActive: false,
      droneMode: 'off',
      drillLevel: 'bowl',
      activeStand: null,
      activeSectionKey: null,
      activeRow: null,
      selectedSeatIndex: null,
      activeSeatView: null,
      activeDrawer: 'none',
      ticketModalOpen: false,
      vipCompareOpen: false,
      tourActive: false,
      goalMode: false,
      testShotActive: false,
      footballPreset: 'none',
      derbyMode: Boolean(venue.footballDetails?.isDerby),
      varReviewOpen: false,
      supporterZonesVisible: Boolean(venue.footballDetails?.isDerby),
      cricketOverlay: 'none',
      cricketCamPreset: 'overview',
      cricketCamSeq: s.cricketCamSeq + 1,
      sixHitActive: false,
      chantWaveActive: false,
      showTheme: venue.showDetails?.defaultTheme ?? 'edm',
      showCamPreset: 'overview',
      showCamSeq: s.showCamSeq + 1,
      wristbandWave: true,
      showFlashlights: false,
      selectedZoneId: venue.zones[0]?.id ?? null,
      selectedZoneLabel: venue.zones[0]?.label ?? null,
      selectedZonePriceInr: venue.zones[0]?.priceInr ?? null,
      inspectOverride: null,
      modeWipeSeq: s.modeWipeSeq + 1,
      camSeq: s.camSeq + 1,
      activeIntro: playModeIntro ? venue.mode : s.activeIntro,
      introSeq: playModeIntro ? s.introSeq + 1 : s.introSeq,
      };
    });
  },
  setFootballPreset: (footballPreset) =>
    set((s) => ({
      footballPreset,
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : 'bowl',
      inspectOverride: null,
      camSeq: s.camSeq + 1,
    })),
  toggleDerbyMode: () => set((s) => ({ derbyMode: !s.derbyMode })),
  setVarReviewOpen: (varReviewOpen) => set({ varReviewOpen }),
  toggleSupporterZones: () => set((s) => ({ supporterZonesVisible: !s.supporterZonesVisible })),
  setCricketOverlay: (cricketOverlay) => set({ cricketOverlay }),
  setCricketCamPreset: (cricketCamPreset) =>
    set((s) => ({
      cricketCamPreset,
      drillLevel: 'bowl',
      activeSeatView: null,
      cricketCamSeq: s.cricketCamSeq + 1,
    })),
  fireSixHit: () =>
    set((s) => ({ sixHitActive: true, sixHitSeq: s.sixHitSeq + 1, cricketOverlay: 'sixzone' })),
  stopSixHit: () => set({ sixHitActive: false }),
  toggleChantWave: () =>
    set((s) => ({
      chantWaveActive: !s.chantWaveActive,
      chantWaveSeq: !s.chantWaveActive ? s.chantWaveSeq + 1 : s.chantWaveSeq,
    })),
  setShowTheme: (showTheme) => set({ showTheme }),
  setShowCamPreset: (showCamPreset) =>
    set((s) => ({
      showCamPreset,
      drillLevel: 'bowl',
      activeSeatView: null,
      showCamSeq: s.showCamSeq + 1,
    })),
  toggleWristbandWave: () => set((s) => ({ wristbandWave: !s.wristbandWave })),
  toggleShowFlashlights: () => set((s) => ({ showFlashlights: !s.showFlashlights })),
  toggleStageDrop: () => set((s) => ({ stageDropActive: !s.stageDropActive, crowdEnergy: Math.min(100, s.crowdEnergy + 15) })),
  toggleLightShowRainbow: () => set((s) => ({ lightShowRainbow: !s.lightShowRainbow })),
  toggleIndiaPride: () => set((s) => ({ indiaPrideActive: !s.indiaPrideActive })),
  toggleFestivalFusion: () => set((s) => ({ festivalFusionActive: !s.festivalFusionActive })),
  toggleXrayMode: () => set((s) => ({ xrayMode: !s.xrayMode })),
  setDreamArenaName: (dreamArenaName) => set({ dreamArenaName }),
  setEraMode: (eraMode) => set({ eraMode }),
  teleportToSeat: (globalIndex) => {
    const rec = getSeatRecord(globalIndex);
    set((s) => ({
      drillLevel: 'pov',
      droneMode: 'off',
      activeStand: rec.stand,
      activeSectionKey: rec.sectionKey,
      activeRow: rec.row,
      selectedSeatIndex: globalIndex,
      hoveredSeatIndex: null,
      minimapTier: rec.tier,
      activeDrawer: 'none',
      smartDrawerOpen: false,
      funDrawerOpen: false,
      matchdayDrawerOpen: false,
      godModeOpen: false,
      inspectOverride: null,
      teleportSeq: s.teleportSeq + 1,
      camSeq: s.camSeq + 1,
    }));
  },
  selectVenueZone: (zone) =>
    set({
      selectedZoneId: zone?.id ?? null,
      selectedZoneLabel: zone?.label ?? null,
      selectedZonePriceInr: zone?.priceInr ?? null,
    }),

  setSmartDrawerOpen: (smartDrawerOpen) => set({ smartDrawerOpen }),
  toggleSmartDrawer: (tab) =>
    set((s) => ({
      smartDrawerOpen: tab ? (s.smartDrawerOpen && s.smartTab === tab ? false : true) : !s.smartDrawerOpen,
      smartTab: tab ?? s.smartTab,
      activeDrawer: 'none',
      funDrawerOpen: false,
      matchdayDrawerOpen: false,
      godModeOpen: false,
    })),
  setSmartTab: (smartTab) => set({ smartTab }),
  setHeatmapMode: (heatmapMode) => set({ heatmapMode, vibeTint: heatmapMode ? null : get().vibeTint }),
  setDemandPricingEnabled: (demandPricingEnabled) => set({ demandPricingEnabled }),
  pinCompareSeat: (slot, globalIndex) =>
    set(slot === 'A' ? { compareSeatA: globalIndex } : { compareSeatB: globalIndex }),
  openCompareModal: (snapA, snapB) =>
    set((s) => ({
      compareModalOpen: true,
      compareSnapA: snapA !== undefined ? snapA : s.compareSnapA,
      compareSnapB: snapB !== undefined ? snapB : s.compareSnapB,
    })),
  closeCompareModal: () => set({ compareModalOpen: false }),
  clearCompareSeats: () =>
    set({ compareSeatA: null, compareSeatB: null, compareSnapA: null, compareSnapB: null, compareModalOpen: false }),
  holdSeat: (globalIndex) =>
    set({
      holdSeatIndex: globalIndex,
      holdExpiresAt: Date.now() + HOLD_DURATION_MS,
      holdExpiredNotice: false,
    }),
  releaseHold: (expired = false) =>
    set({
      holdSeatIndex: null,
      holdExpiresAt: null,
      holdExpiredNotice: expired,
    }),
  dismissHoldExpiredNotice: () => set({ holdExpiredNotice: false }),
  updateFanProfile: (patch) =>
    set((s) => {
      const next = { ...s.fanProfile, ...patch };
      saveFanProfile(next);
      return { fanProfile: next };
    }),

  setFunDrawerOpen: (funDrawerOpen) => set({ funDrawerOpen }),
  toggleFunDrawer: (tab) =>
    set((s) => ({
      funDrawerOpen: tab ? (s.funDrawerOpen && s.funTab === tab ? false : true) : !s.funDrawerOpen,
      funTab: tab ?? s.funTab,
      activeDrawer: 'none',
      smartDrawerOpen: false,
      matchdayDrawerOpen: false,
      godModeOpen: false,
    })),
  setFunTab: (funTab) => set({ funTab }),
  setWeatherPreset: (weatherPreset) => {
    set({ weatherPreset });
    get().unlockBadge('weather', 30);
  },
  toggleFireworks: () =>
    set((s) => {
      const next = !s.fireworksActive;
      if (next) {
        const nextBadges = s.funProgress.badges.includes('pyro')
          ? s.funProgress.badges
          : [...s.funProgress.badges, 'pyro'];
        const nextProgress = {
          ...s.funProgress,
          badges: nextBadges,
          xp: s.funProgress.xp + (nextBadges.length > s.funProgress.badges.length ? 40 : 0),
        };
        saveFunProgress(nextProgress);
        return {
          fireworksActive: true,
          crowdEnergy: Math.min(100, s.crowdEnergy + 12),
          funProgress: nextProgress,
        };
      }
      return { fireworksActive: false };
    }),
  togglePlayerHolograms: () => {
    const next = !get().playerHologramsActive;
    set({ playerHologramsActive: next });
    if (next) get().unlockBadge('holo', 35);
  },
  triggerChant: (label, boost) => {
    set((s) => ({
      activeChantLabel: label,
      crowdEnergy: Math.min(100, s.crowdEnergy + boost),
      chantWaveActive: true,
      chantWaveSeq: s.chantWaveSeq + 1,
    }));
    get().unlockBadge('chant', 30);
  },
  startSpaceDive: () => {
    set((s) => ({
      spaceDiveActive: true,
      spaceDiveSeq: s.spaceDiveSeq + 1,
      directorActive: false,
      tourActive: false,
      droneMode: 'off',
      funDrawerOpen: false,
    }));
    get().unlockBadge('space', 50);
  },
  stopSpaceDive: () => set({ spaceDiveActive: false }),
  toggleDirector: () => {
    const next = !get().directorActive;
    set({ directorActive: next, tourActive: false, spaceDiveActive: false, droneMode: 'off' });
    if (next) get().unlockBadge('director', 40);
  },
  setDirectorShotLabel: (directorShotLabel) => set({ directorShotLabel }),
  setThemePreset: (theme) => {
    set((s) => {
      const nextProgress = { ...s.funProgress, theme };
      saveFunProgress(nextProgress);
      return { funProgress: nextProgress };
    });
    get().unlockBadge('theme', 25);
  },
  updateAvatar: (patch) =>
    set((s) => {
      const nextProgress = {
        ...s.funProgress,
        avatar: { ...s.funProgress.avatar, ...patch },
      };
      saveFunProgress(nextProgress);
      return { funProgress: nextProgress };
    }),
  unlockBadge: (badgeId, xpBonus = 30) =>
    set((s) => {
      if (s.funProgress.badges.includes(badgeId)) return s;
      const nextProgress = {
        ...s.funProgress,
        badges: [...s.funProgress.badges, badgeId],
        xp: s.funProgress.xp + xpBonus,
      };
      saveFunProgress(nextProgress);
      return { funProgress: nextProgress };
    }),

  setMatchdayDrawerOpen: (matchdayDrawerOpen) => set({ matchdayDrawerOpen }),
  toggleMatchdayDrawer: (tab) =>
    set((s) => {
      const nextOpen = tab
        ? s.matchdayDrawerOpen && s.matchdayTab === tab
          ? false
          : true
        : !s.matchdayDrawerOpen;
      return {
        matchdayDrawerOpen: nextOpen,
        matchdayTab: tab ?? s.matchdayTab,
        twinPinsVisible: nextOpen ? true : s.twinPinsVisible,
        activeDrawer: 'none',
        smartDrawerOpen: false,
        funDrawerOpen: false,
        godModeOpen: false,
      };
    }),
  setMatchdayTab: (matchdayTab) => set({ matchdayTab }),
  setTwinPinsVisible: (twinPinsVisible) => set({ twinPinsVisible }),
  setTwinFilter: (twinFilter) => set({ twinFilter }),
  setSelectedPoiId: (selectedPoiId) => set({ selectedPoiId }),
  bookParking: (bookedParkingId) =>
    set({ bookedParkingId, twinPinsVisible: true }),
  setAccessibleRouteActive: (accessibleRouteActive) =>
    set({ accessibleRouteActive, twinPinsVisible: accessibleRouteActive ? true : get().twinPinsVisible }),
  setMatchdayPhase: (matchdayPhase) => set({ matchdayPhase }),
  addCartItem: (itemId) =>
    set((s) => ({
      demoCart: { ...s.demoCart, [itemId]: (s.demoCart[itemId] ?? 0) + 1 },
    })),
  removeCartItem: (itemId) =>
    set((s) => {
      const cur = s.demoCart[itemId] ?? 0;
      const next = { ...s.demoCart };
      if (cur <= 1) delete next[itemId];
      else next[itemId] = cur - 1;
      return { demoCart: next };
    }),
  clearCart: () => set({ demoCart: {} }),

  setLabsModalOpen: (labsModalOpen) => set({ labsModalOpen }),
  setLabsTab: (labsTab) => set({ labsTab }),

  setDroneMode: (droneMode) =>
    set((s) => ({
      droneMode,
      tourActive: droneMode !== 'off' ? false : s.tourActive,
      directorActive: droneMode !== 'off' ? false : s.directorActive,
    })),
  setGodModeOpen: (godModeOpen) => set({ godModeOpen }),
  toggleGodMode: () =>
    set((s) => ({
      godModeOpen: !s.godModeOpen,
      activeDrawer: 'none',
      smartDrawerOpen: false,
      funDrawerOpen: false,
      matchdayDrawerOpen: false,
    })),
  toggleTeamEntrance: () =>
    set((s) => {
      const next = !s.teamEntranceActive;
      return {
        teamEntranceActive: next,
        teamEntranceSeq: next ? s.teamEntranceSeq + 1 : s.teamEntranceSeq,
        crowdEnergy: next ? Math.min(100, s.crowdEnergy + 18) : s.crowdEnergy,
      };
    }),
  setTicketSkin: (ticketSkin) => set({ ticketSkin }),
  setCrowdEnergy: (n) => set({ crowdEnergy: Math.max(0, Math.min(100, Math.round(n))) }),
  applyStadiumMood: (mood) => {
    set((s) => {
      if (mood === 'tension') {
        return { activeMood: mood, timeOfDay: 'night', weatherPreset: 'clear', fireworksActive: false, goalMode: false, derbyMode: false, indiaPrideActive: false, festivalFusionActive: false, crowdEnergy: 78, teamEntranceActive: false };
      }
      if (mood === 'explosion') {
        return { activeMood: mood, timeOfDay: 'night', weatherPreset: 'clear', fireworksActive: true, goalMode: true, crowdEnergy: 100, festivalFusionActive: false, goalTriggerSeq: s.goalTriggerSeq + 1 };
      }
      if (mood === 'rainy-derby') {
        return { activeMood: mood, timeOfDay: 'night', weatherPreset: 'rain', derbyMode: true, fireworksActive: false, goalMode: false, crowdEnergy: 88, teamEntranceActive: false };
      }
      if (mood === 'festival') {
        return { activeMood: mood, timeOfDay: 'night', weatherPreset: 'clear', fireworksActive: true, festivalFusionActive: true, indiaPrideActive: false, crowdEnergy: 96, goalMode: false };
      }
      if (mood === 'sunrise') {
        return { activeMood: mood, timeOfDay: 'golden', weatherPreset: 'mist', fireworksActive: false, goalMode: false, derbyMode: false, festivalFusionActive: false, indiaPrideActive: false, crowdEnergy: 38, teamEntranceActive: false };
      }
      // death-over
      return { activeMood: mood, timeOfDay: 'night', weatherPreset: 'haze', fireworksActive: true, crowdEnergy: 94, goalMode: false, indiaPrideActive: true };
    });
    get().unlockBadge('explorer', 20);
  },

  setRenderMode: (renderMode) =>
    set((s) => ({
      renderMode,
      isReady: renderMode === '2d' ? true : s.isReady,
      loadProgress: renderMode === '2d' ? 100 : s.loadProgress,
      drillLevel: renderMode === '2d' && s.drillLevel === 'intro' ? 'bowl' : s.drillLevel,
    })),

  switchTo2dMode: (diag) =>
    set((s) => ({
      renderMode: '2d',
      startupWebGlDiag: diag !== undefined ? diag : s.startupWebGlDiag,
      isReady: true,
      loadProgress: 100,
      // Preserves selectedSeatIndex, activeSeatView, activeStand, activeSectionKey, activeRow, squadSeatIndices, activeMode, activeVenueId!
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : s.drillLevel,
      droneMode: 'off',
      tourActive: false,
      directorActive: false,
      godModeOpen: false,
      labsModalOpen: false,
      funDrawerOpen: false,
      matchdayDrawerOpen: false,
      smartDrawerOpen: false,
    })),

  setStartupWebGlDiag: (startupWebGlDiag) => set({ startupWebGlDiag }),
  setDiagnosticsModalOpen: (diagnosticsModalOpen) => set({ diagnosticsModalOpen }),

  dismissGate: (soundOn) => {
    stadiumAudio.setMuted(!soundOn);
    if (soundOn) stadiumAudio.unlock();
    try {
      window.sessionStorage.setItem('seatdrop_intro_seen', '1');
    } catch {
      // ignore storage errors
    }
    set((s) => ({
      gateDismissed: true,
      goalSoundEnabled: soundOn,
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : s.drillLevel,
      activeIntro: 'main',
      introSeq: s.introSeq + 1,
      introPhaseLabel: 'THE DROP',
      mainIntroPortalsReady: false,
      portalTargetVenueId: null,
    }));
  },

  playIntro: (kind) => {
    if (get().goalSoundEnabled) stadiumAudio.unlock();
    set((s) => ({
      gateDismissed: true,
      activeMode: kind === 'main' ? 'football' : kind,
      activeVenueId:
        kind === 'main'
          ? 'pulse-arena'
          : kind === 'cricket' && s.activeMode !== 'cricket'
            ? 'motera-titan-dome'
            : kind === 'football' && s.activeMode !== 'football'
              ? 'pulse-arena'
              : kind === 'show' && s.activeMode !== 'show'
                ? 'pulse-live-amphidome'
                : s.activeVenueId,
      activeIntro: kind,
      introSeq: s.introSeq + 1,
      introPhaseLabel:
        kind === 'main'
          ? 'THE DROP'
          : kind === 'cricket'
            ? 'CRICKET • SIX'
            : kind === 'football'
              ? 'FOOTBALL • FREE KICK'
              : 'LIVE SHOW • DROP',
      mainIntroPortalsReady: false,
      portalTargetVenueId: null,
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : s.drillLevel,
    }));
  },

  setIntroUiState: (patch) =>
    set((s) => ({
      introPhaseLabel: patch.introPhaseLabel ?? s.introPhaseLabel,
      mainIntroPortalsReady: patch.mainIntroPortalsReady ?? s.mainIntroPortalsReady,
    })),

  selectIntroPortal: (venueId) => set({ portalTargetVenueId: venueId, mainIntroPortalsReady: false }),
  clearIntroPortal: () => set({ portalTargetVenueId: null }),

  skipActiveIntro: () => {
    const cur = get().activeIntro;
    stadiumAudio.fadeOutAndStop(0.28);
    if (cur === 'cricket' || cur === 'football' || cur === 'show') {
      try {
        window.sessionStorage.setItem(`seatdrop_mode_intro_${cur}`, '1');
      } catch {
        // ignore storage errors
      }
    }
    set((s) => ({
      activeIntro: 'none',
      introPhaseLabel: '',
      mainIntroPortalsReady: false,
      portalTargetVenueId: null,
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : s.drillLevel,
      camSeq: s.camSeq + 1,
      cricketCamSeq: cur === 'cricket' ? s.cricketCamSeq + 1 : s.cricketCamSeq,
      showCamSeq: cur === 'show' ? s.showCamSeq + 1 : s.showCamSeq,
    }));
  },

  finishIntro: () => {
    const cur = get().activeIntro;
    if (cur === 'cricket' || cur === 'football' || cur === 'show') {
      try {
        window.sessionStorage.setItem(`seatdrop_mode_intro_${cur}`, '1');
      } catch {
        // ignore storage errors
      }
    }
    set((s) => ({
      activeIntro: 'none',
      introPhaseLabel: '',
      mainIntroPortalsReady: false,
      portalTargetVenueId: null,
      drillLevel: s.drillLevel === 'intro' ? 'bowl' : s.drillLevel,
      camSeq: s.camSeq + 1,
      cricketCamSeq: cur === 'cricket' ? s.cricketCamSeq + 1 : s.cricketCamSeq,
      showCamSeq: cur === 'show' ? s.showCamSeq + 1 : s.showCamSeq,
    }));
  },

  setTutorialOpen: (tutorialOpen) => set({ tutorialOpen }),
  setTutorialTab: (tutorialTab) => set({ tutorialTab }),
}));
