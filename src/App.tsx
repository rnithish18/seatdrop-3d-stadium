import { Suspense, lazy, useEffect } from 'react';
import { DiagnosticsModal } from './components/AppErrorBoundary';
import { EntryGateAndIntros } from './components/EntryGateAndIntros';
import { LoadingScreen } from './components/LoadingScreen';
import { MiniMap } from './components/MiniMap';
import { ModeWipeOverlay } from './components/ModeWipeOverlay';
import { PovControls } from './components/PovControls';
import { SelectionHud } from './components/SelectionHud';
import { SquadPanel } from './components/SquadPanel';
import { TopBar } from './components/TopBar';
import { TourHud } from './components/TourHud';
import { TutorialGuide } from './components/TutorialGuide';
import { VibePanel } from './components/VibePanel';
import { VipCompareModal } from './components/VipCompareModal';
import { parseSquadFromUrl } from './data/mockCheckout';
import { THEME_PALETTES } from './data/atmosphere';
import { stadiumAudio } from './utils/audio';
import { attachGlobalMotionEffects } from './utils/motionFx';
import { runPlainWebGlProbe } from './utils/webglProbe';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import { useSeatDropStore } from './store/useSeatDropStore';

const StadiumScene = lazy(() =>
  import('./three/StadiumScene').then((m) => ({ default: m.StadiumScene })),
);
const TwoDMode = lazy(() =>
  import('./components/TwoDMode').then((m) => ({ default: m.TwoDMode })),
);

const CheckoutModal = lazy(() =>
  import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal })),
);
const ExploreModal = lazy(() =>
  import('./components/ExploreModal').then((m) => ({ default: m.ExploreModal })),
);
const ModeHud = lazy(() =>
  import('./components/ModeHud').then((m) => ({ default: m.ModeHud })),
);
const SmartDrawer = lazy(() =>
  import('./components/SmartDrawer').then((m) => ({ default: m.SmartDrawer })),
);
const FloatingSeatPanel = lazy(() =>
  import('./components/FloatingSeatPanel').then((m) => ({ default: m.FloatingSeatPanel })),
);
const SeatCompareModal = lazy(() =>
  import('./components/SeatCompareModal').then((m) => ({ default: m.SeatCompareModal })),
);
const FunDrawer = lazy(() =>
  import('./components/FunDrawer').then((m) => ({ default: m.FunDrawer })),
);
const MatchdayDrawer = lazy(() =>
  import('./components/MatchdayDrawer').then((m) => ({ default: m.MatchdayDrawer })),
);
const LabsModal = lazy(() =>
  import('./components/LabsModal').then((m) => ({ default: m.LabsModal })),
);
const GodModePanel = lazy(() =>
  import('./components/GodModePanel').then((m) => ({ default: m.GodModePanel })),
);

function DirectorBanner() {
  const active = useSeatDropStore((s) => s.directorActive);
  const label = useSeatDropStore((s) => s.directorShotLabel);
  const toggleDirector = useSeatDropStore((s) => s.toggleDirector);
  if (!active) return null;
  return (
    <div className="pointer-events-auto fixed bottom-16 left-1/2 -translate-x-1/2 z-40 glass-card rounded-full px-3.5 py-1.5 flex items-center gap-2.5 text-[10px] font-mono border-pink/55">
      <span className="text-pink font-bold">● DIRECTOR</span>
      <span className="text-ink uppercase">{label}</span>
      <button
        type="button"
        onClick={toggleDirector}
        className="text-lime font-bold uppercase cursor-pointer hover:underline"
      >
        Stop
      </button>
    </div>
  );
}

function GoalFlashBanner() {
  const goalMode = useSeatDropStore((s) => s.goalMode);
  if (!goalMode) return null;
  return (
    <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30">
      <div className="sticker-badge bg-pink text-ink text-sm sm:text-base px-4 py-1 shadow-[0_0_28px_rgba(255,46,147,0.85)] animate-pulse">
        GOAL! VORTEX SCORES • LIGHT SHOW LIVE
      </div>
    </div>
  );
}

function AutoLowToast() {
  const autoLowNotice = useSeatDropStore((s) => s.autoLowNotice);
  const dismiss = useSeatDropStore((s) => s.dismissAutoLowNotice);
  const setQualityMode = useSeatDropStore((s) => s.setQualityMode);

  if (!autoLowNotice) return null;
  return (
    <div className="pointer-events-auto fixed bottom-20 left-1/2 -translate-x-1/2 z-40 glass-card rounded-full px-3.5 py-2 flex items-center gap-2.5 text-[10px] font-mono border-amber-300/45 shadow-xl max-w-[92vw]">
      <span className="text-amber-200 truncate">
        Switched to LOW for smoother FPS
      </span>
      <button
        type="button"
        onClick={() => setQualityMode('high', true)}
        className="text-lime font-bold uppercase cursor-pointer hover:underline shrink-0"
      >
        Force HQ
      </button>
      <button
        type="button"
        onClick={dismiss}
        className="text-muted hover:text-ink cursor-pointer shrink-0"
        aria-label="Dismiss notice"
      >
        ✕
      </button>
    </div>
  );
}

export default function App() {
  useKeyboardNav();

  const renderMode = useSeatDropStore((s) => s.renderMode);
  const diagnosticsModalOpen = useSeatDropStore((s) => s.diagnosticsModalOpen);
  const startupWebGlDiag = useSeatDropStore((s) => s.startupWebGlDiag);
  const setDiagnosticsModalOpen = useSeatDropStore((s) => s.setDiagnosticsModalOpen);
  const setStartupWebGlDiag = useSeatDropStore((s) => s.setStartupWebGlDiag);
  const setRenderMode = useSeatDropStore((s) => s.setRenderMode);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const themePreset = useSeatDropStore((s) => s.funProgress.theme);
  const isReady = useSeatDropStore((s) => s.isReady);

  // Apply live Theme Customizer CSS variables across the entire UI
  useEffect(() => {
    const p = THEME_PALETTES[themePreset] ?? THEME_PALETTES.cyber;
    const root = document.documentElement;
    root.style.setProperty('--color-lime', p.lime);
    root.style.setProperty('--color-pink', p.pink);
    root.style.setProperty('--color-cyan', p.cyan);
    root.style.setProperty('--color-violet', p.violet);
    root.style.setProperty('--color-violet-bright', p.violetBright);
  }, [themePreset]);
  useEffect(() => {
    if (!isReady) return;
    const parsed = parseSquadFromUrl();
    if (parsed) {
      useSeatDropStore
        .getState()
        .hydrateSharedSquad(parsed.seatIndices, parsed.familyMode, parsed.kidCount);
    }
  }, [isReady]);

  // Delegated click ripple + desktop-only magnetic buttons & tilt cards
  useEffect(() => {
    return attachGlobalMotionEffects(() => useSeatDropStore.getState().qualityMode === 'low');
  }, []);

  // Soft delegated UI click sound when audio is unlocked & enabled
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.getAttribute('aria-label') === 'Mute sound') return;
      stadiumAudio.playUiClick();
    };
    window.addEventListener('click', onClick, { passive: true });
    return () => window.removeEventListener('click', onClick);
  }, []);

  const handleTry3dGlobal = () => {
    const diag = runPlainWebGlProbe();
    if (diag.plainWebGl2 === 'PASS') {
      setStartupWebGlDiag(null);
      setDiagnosticsModalOpen(false);
      setRenderMode('3d');
      return;
    }
    setStartupWebGlDiag(diag);
  };

  if (renderMode === '2d') {
    return (
      <main className="relative w-full h-full overflow-hidden bg-void">
        <Suspense
          fallback={
            <div className="w-full h-full bg-void flex items-center justify-center font-mono text-xs text-muted uppercase tracking-widest">
              Opening 2D Mode…
            </div>
          }
        >
          <TwoDMode />
          <ExploreModal />
          <CheckoutModal />
        </Suspense>
        <DiagnosticsModal
          open={diagnosticsModalOpen}
          initialDiag={startupWebGlDiag}
          onClose={() => setDiagnosticsModalOpen(false)}
          onTry3d={handleTry3dGlobal}
        />
        <TutorialGuide />
        <EntryGateAndIntros />
      </main>
    );
  }

  return (
    <main className="relative w-full h-full overflow-hidden bg-void">
      <Suspense fallback={null}>
        <StadiumScene />
      </Suspense>
      <TopBar />
      {activeMode === 'football' && (
        <>
          <GoalFlashBanner />
          <SelectionHud />
          <VibePanel />
          <SquadPanel />
          <MiniMap />
          <TourHud />
          <VipCompareModal />
        </>
      )}
      <PovControls />
      <Suspense fallback={null}>
        <ModeHud />
        <SmartDrawer />
        <FunDrawer />
        <MatchdayDrawer />
        <FloatingSeatPanel />
        <SeatCompareModal />
        <ExploreModal />
        <GodModePanel />
        <LabsModal />
        <CheckoutModal />
      </Suspense>
      <DirectorBanner />
      <AutoLowToast />
      <ModeWipeOverlay />
      <LoadingScreen />
      <DiagnosticsModal
        open={diagnosticsModalOpen}
        initialDiag={startupWebGlDiag}
        onClose={() => setDiagnosticsModalOpen(false)}
        onTry3d={handleTry3dGlobal}
      />
      <TutorialGuide />
      <EntryGateAndIntros />
    </main>
  );
}
