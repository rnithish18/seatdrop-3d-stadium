import { Suspense, lazy, useEffect } from 'react';
import { IntroOverlay } from './components/IntroOverlay';
import { LoadingScreen } from './components/LoadingScreen';
import { MiniMap } from './components/MiniMap';
import { PovControls } from './components/PovControls';
import { SelectionHud } from './components/SelectionHud';
import { SquadPanel } from './components/SquadPanel';
import { TopBar } from './components/TopBar';
import { TourHud } from './components/TourHud';
import { VibePanel } from './components/VibePanel';
import { VipCompareModal } from './components/VipCompareModal';
import { parseSquadFromUrl } from './data/mockCheckout';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import { useSeatDropStore } from './store/useSeatDropStore';
import { StadiumScene } from './three/StadiumScene';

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

  const activeMode = useSeatDropStore((s) => s.activeMode);
  // Hydrate shared ?squad=... link on initial ready load
  const isReady = useSeatDropStore((s) => s.isReady);
  useEffect(() => {
    if (!isReady) return;
    const parsed = parseSquadFromUrl();
    if (parsed) {
      useSeatDropStore
        .getState()
        .hydrateSharedSquad(parsed.seatIndices, parsed.familyMode, parsed.kidCount);
    }
  }, [isReady]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-void">
      <StadiumScene />
      <TopBar />
      {activeMode === 'football' && (
        <>
          <GoalFlashBanner />
          <SelectionHud />
          <VibePanel />
          <SquadPanel />
          <PovControls />
          <MiniMap />
          <TourHud />
          <VipCompareModal />
        </>
      )}
      <Suspense fallback={null}>
        <ModeHud />
        <SmartDrawer />
        <FloatingSeatPanel />
        <SeatCompareModal />
        <ExploreModal />
        <CheckoutModal />
      </Suspense>
      <AutoLowToast />
      <IntroOverlay />
      <LoadingScreen />
    </main>
  );
}
