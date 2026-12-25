import { create } from 'zustand';
import type { InspectViewId, StandId, TierId } from '../config/stadiumConfig';
import type { TimeOfDay } from '../config/theme';
import { getSeatRecord } from '../data/seats';

export type QualityMode = 'high' | 'low';
export type DrillLevel = 'intro' | 'bowl' | 'stand' | 'block' | 'row' | 'seat' | 'pov';

export interface PerfStats {
  fps: number;
  avgFps10s: number;
  avgWindowSec: number;
  avgDone: boolean;
  drawCalls: number;
  triangles: number;
  geometries: number;
  totalSeats: number;
  availableSeats: number;
  soldSeats: number;
}

interface SeatDropState {
  qualityMode: QualityMode;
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

  setQualityMode: (mode: QualityMode) => void;
  toggleQualityMode: () => void;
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
}

function detectInitialQuality(): QualityMode {
  if (typeof window === 'undefined') return 'high';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = window.innerWidth < 768;
  const lowMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if ((coarse && small) || (typeof lowMem === 'number' && lowMem <= 4)) {
    return 'low';
  }
  return 'high';
}

const initialQuality = detectInitialQuality();
const isWideDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;

export const useSeatDropStore = create<SeatDropState>((set, get) => ({
  qualityMode: initialQuality,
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

  setQualityMode: (mode) =>
    set({
      qualityMode: mode,
      bloomEnabled: mode === 'high',
      beamsEnabled: mode === 'high',
    }),
  toggleQualityMode: () =>
    set((s) => {
      const next: QualityMode = s.qualityMode === 'high' ? 'low' : 'high';
      return {
        qualityMode: next,
        bloomEnabled: next === 'high',
        beamsEnabled: next === 'high',
      };
    }),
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
      camSeq: s.camSeq + 1,
    }));
  },

  exitPov: () =>
    set((s) => ({
      drillLevel: s.selectedSeatIndex !== null ? 'seat' : s.activeRow !== null ? 'row' : 'block',
      inspectOverride: null,
      camSeq: s.camSeq + 1,
    })),

  stepBack: () => {
    const s = get();
    if (s.drillLevel === 'pov') s.exitPov();
    else if (s.drillLevel === 'seat') {
      set({
        drillLevel: 'row',
        selectedSeatIndex: null,
        inspectOverride: null,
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
}));
