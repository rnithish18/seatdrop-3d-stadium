import { FastForward } from 'lucide-react';
import { MATCH } from '../config/match';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';

const HEADLINE_WORDS = ['ENTER', 'THE', 'ARENA'];

export function IntroOverlay() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const isReady = useSeatDropStore((s) => s.isReady);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const skipIntro = useSeatDropStore((s) => s.skipIntro);
  const reducedMotion = useReducedMotion();

  if (!isReady || drillLevel !== 'intro') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between p-5 sm:p-8 overflow-hidden">
      {/* Neon Portal opening rings (transform + opacity only; skipped in reducedMotion) */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden"
        >
          <div
            className="sd-portal-core absolute w-[48vmin] h-[48vmin] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(198,255,0,0.42) 0%, rgba(139,92,246,0.28) 45%, transparent 72%)',
            }}
          />
          <div className="sd-portal-ring absolute w-[68vmin] h-[68vmin] rounded-full border-[3px] border-dashed border-lime/80" />
          {qualityMode === 'high' && (
            <div className="sd-portal-ring-delayed absolute w-[54vmin] h-[54vmin] rounded-full border-[2px] border-pink/75" />
          )}
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center gap-2 text-center mt-4 sm:mt-6">
        <span className="sticker-badge bg-pink text-ink text-[10px]">
          {MATCH.competition}
        </span>
        <h2 className="font-display-tight text-4xl sm:text-6xl text-ink drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)] flex items-center justify-center gap-2.5 sm:gap-3.5 flex-wrap">
          {HEADLINE_WORDS.map((word, idx) => (
            <span
              key={word}
              className="sd-word-reveal"
              style={{
                animationDelay: reducedMotion ? '0ms' : `${idx * 130}ms`,
                color: idx === 2 ? '#C6FF00' : undefined,
              }}
            >
              {word}
            </span>
          ))}
        </h2>
        <p className="font-mono text-xs sm:text-sm tracking-[0.16em] text-lime uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {MATCH.home.name} vs {MATCH.away.name}
        </p>
      </div>

      <button
        type="button"
        onClick={skipIntro}
        className="pointer-events-auto relative z-10 glass-card btn-neon-primary btn-magnetic rounded-full px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.12em] text-lime border-lime/45 hover:bg-lime hover:text-void transition flex items-center gap-2 cursor-pointer mb-2 shadow-[0_0_24px_rgba(198,255,0,0.28)]"
      >
        <span>Skip intro</span>
        <FastForward className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
