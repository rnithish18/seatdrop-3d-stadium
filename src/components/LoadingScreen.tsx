import { MATCH } from '../config/match';
import { useSeatDropStore } from '../store/useSeatDropStore';

export function LoadingScreen() {
  const progress = useSeatDropStore((s) => s.loadProgress);
  const isReady = useSeatDropStore((s) => s.isReady);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-void scanline-bg transition-opacity duration-500 ${
        isReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden={isReady}
    >
      <div className="relative flex flex-col items-center gap-5 px-6 text-center max-w-md w-full">
        <span className="sticker-badge bg-lime text-void">
          {MATCH.venue} • 60K BOWL
        </span>
        <h1 className="font-display-tight text-6xl sm:text-7xl tracking-wide text-ink drop-shadow-[0_0_24px_rgba(139,92,246,0.55)]">
          {MATCH.brand}
        </h1>
        <p className="text-xs sm:text-sm font-mono uppercase tracking-[0.18em] text-muted">
          {MATCH.home.name} <span className="text-pink">VS</span> {MATCH.away.name}
        </p>

        <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden border border-white/15 mt-2">
          <div
            className="h-full bg-gradient-to-r from-violet via-pink to-lime transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex w-full justify-between text-[11px] font-mono text-muted">
          <span>Generating ~60,000 seats</span>
          <span className="text-lime font-bold tabular-nums">{Math.round(progress)}%</span>
        </div>
      </div>
    </div>
  );
}
