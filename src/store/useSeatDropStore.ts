import { create } from 'zustand';
import type { InspectViewId, StandId, TierId } from '../config/stadiumConfig';
import type { TimeOfDay } from '../config/theme';
import type { VibeMetric } from '../data/vibes';
import { getSeatRecord } from '../data/seats';

export type QualityMode = 'high' | 'low';
export type DrillLevel = 'intro' | 'bowl' | 'stand' | 'block' | 'row' | 'seat' | 'pov' | 'vip';
export type ActiveDrawer = 'none' | 'vibe' | 'squad';
export type GoalTargetSide = 'left' | 'right';
export const VIP_UPGRADE_DELTA_INR = 5500;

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
  hoveredStand: StandId | null;
  hoveredSectionKey: string | null;
  hoveredRow: number | null;
  hoveredSeatIndex: number | null;
  minimapTier: TierId;
  minimapOpen: boolean;
  camSeq: number;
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
}

/** Step 0: Phones default directly to LOW mode. */
function detectInitialQuality(): QualityMode {
  if (typeof window === 'undefined') return 'high';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = window.innerWidth < 768;
  const mobileUa = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '');
  const lowMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (small || mobileUa || coarse || (typeof lowMem === 'number' && lowMem <= 4)) {
    return 'low';
  }
  return 'high';
}

const initialQuality = detectInitialQuality();
const isWideDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;

export const useSeatDropStore = create<SeatDropState>((set, get) => ({
  qualityMode: initialQuality,
  manualQualityOverride: false,
  autoLowNotice: false,
  bloomEnabled: initialQuality === 'high',
  beamsEnabled: initialQuality === 'high',
  timeOfDay: 'night',
  inspectView: 'above',
  inspectViewSeq: 0,
  loadProgress: 12,
  isReady: false,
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

  drillLevel: 'intro',
  activeStand: null,
  activeSectionKey: null,
  activeRow: null,
  selectedSeatIndex: null,
  hoveredStand: null,
  hoveredSectionKey: null,
  hoveredRow: null,
  hoveredSeatIndex: null,
  minimapTier: 1,
  minimapOpen: isWideDesktop,
  camSeq: 0,
  inspectOverride: null,

  activeDrawer: 'none',
  vibeTint: null,
  squadSeatIndices: [],
  squadSize: 4,
  familyMode: false,
  kidCount: 1,
  goalMode: false,
  goalSoundEnabled: false, // Sound OFF by default
  goalTriggerSeq: 0,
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

  skipIntro: () =>
    set((s) => ({
      drillLevel: 'bowl',
      inspectOverride: null,
      camSeq: s.camSeq + 1,
    })),

  goToBowl: () =>
    set((s) => ({
      drillLevel: 'bowl',
      activeStand: null,
      activeSectionKey: null,
      activeRow: null,
      selectedSeatIndex: null,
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
      hoveredStand: null,
      hoveredSectionKey: null,
      hoveredRow: null,
      hoveredSeatIndex: null,
      inspectOverride: null,
      testShotActive: false,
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
    set((s) => ({
      drillLevel: 'seat',
      activeStand: rec.stand,
      activeSectionKey: rec.sectionKey,
      activeRow: rec.row,
      selectedSeatIndex: globalIndex,
      hoveredSeatIndex: null,
      minimapTier: rec.tier,
      inspectOverride: null,
      testShotActive: false,
      camSeq: s.camSeq + 1,
    }));
  },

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
      minimapOpen: s.activeDrawer === d ? s.minimapOpen : window.innerWidth >= 768 ? s.minimapOpen : false,
    })),
  setVibeTint: (vibeTint) => set({ vibeTint }),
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
  setGoalSoundEnabled: (goalSoundEnabled) => set({ goalSoundEnabled }),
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
}));
