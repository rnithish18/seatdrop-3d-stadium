import { Square } from 'lucide-react';
import { useSeatDropStore } from '../store/useSeatDropStore';

export const TOUR_STOPS = [
  { label: 'Aerial Hero' },
  { label: 'North Bowl Sweep' },
  { label: 'Club Tier T2' },
  { label: 'Pitchside Edge' },
  { label: 'VIP Skybox Suite' },
  { label: 'Upper Deck Panorama' },
] as const;

export function TourHud() {
  const tourActive = useSeatDropStore((s) => s.tourActive);
  const tourStopIndex = useSeatDropStore((s) => s.tourStopIndex);
  const stopTour = useSeatDropStore((s) => s.stopTour);

  if (!tourActive) return null;
  const current = TOUR_STOPS[tourStopIndex % TOUR_STOPS.length];

  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 -translate-x-1/2 z-40 glass-card rounded-full px-4 py-2 flex items-center gap-3 border-lime/55 shadow-[0_0_24px_rgba(198,255,0,0.28)]">
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
        <span className="w-2 h-2 rounded-full bg-lime animate-pulse" />
        <span className="text-lime font-bold">Auto-Tour</span>
        <span className="text-muted">
          {tourStopIndex + 1}/{TOUR_STOPS.length}
        </span>
        <span className="text-ink hidden sm:inline">• {current.label}</span>
      </div>
      <button
        type="button"
        onClick={stopTour}
        data-testid="tour-stop"
        className="rounded-full bg-pink text-ink hover:brightness-110 px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
      >
        <Square className="w-3 h-3 fill-current" />
        <span>Stop</span>
      </button>
    </div>
  );
}
