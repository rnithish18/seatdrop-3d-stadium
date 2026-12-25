import { FastForward } from 'lucide-react';
import { MATCH } from '../config/match';
import { useSeatDropStore } from '../store/useSeatDropStore';

export function IntroOverlay() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const isReady = useSeatDropStore((s) => s.isReady);
  const skipIntro = useSeatDropStore((s) => s.skipIntro);

  if (!isReady || drillLevel !== 'intro') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between p-5 sm:p-8">
      <div className="flex flex-col items-center gap-2 text-center mt-4 sm:mt-6">
        <span className="sticker-badge bg-pink text-ink text-[10px]">
          {MATCH.competition}
        </span>
        <h2 className="font-display-tight text-4xl sm:text-6xl text-ink drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
          DROP INTO {MATCH.venue}
        </h2>
        <p className="font-mono text-xs sm:text-sm tracking-[0.16em] text-lime uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {MATCH.home.name} vs {MATCH.away.name}
        </p>
      </div>

      <button
        type="button"
        onClick={skipIntro}
        className="pointer-events-auto glass-card rounded-full px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.12em] text-lime border-lime/45 hover:bg-lime hover:text-void transition flex items-center gap-2 cursor-pointer mb-2 shadow-[0_0_24px_rgba(198,255,0,0.28)]"
      >
        <span>Skip intro</span>
        <FastForward className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
