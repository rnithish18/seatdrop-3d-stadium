import { ArrowLeft, Move } from 'lucide-react';
import { COPY } from '../config/match';
import { STATUS_SOLD, formatInr, getSeatRecord } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';

export function PovControls() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const exitPov = useSeatDropStore((s) => s.exitPov);

  if (drillLevel !== 'pov' || selectedSeatIndex === null) return null;

  const rec = getSeatRecord(selectedSeatIndex);
  const isSold = rec.status === STATUS_SOLD;

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 right-3 sm:right-auto z-20 flex flex-col gap-2 max-w-[calc(100vw-88px)] sm:max-w-sm">
      <div className="glass-card rounded-2xl px-4 py-3 border-lime/45 pointer-events-auto">
        <div className="flex items-center gap-2 mb-1">
          <span className="sticker-badge bg-lime text-void text-[9px]">
            {isSold ? COPY.sold : COPY.goodView}
          </span>
          <span className="text-[10px] font-mono text-muted flex items-center gap-1">
            <Move className="w-3 h-3 text-cyan" /> 360° drag / arrows
          </span>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="font-display-tight text-2xl text-ink leading-none">
              {rec.blockCode} • R{rec.row} • S{rec.number}
            </div>
            <div className="text-[11px] font-mono text-muted mt-1">
              Tier {rec.tier} • {formatInr(rec.priceInr)} •{' '}
              <span className={isSold ? 'text-pink' : 'text-lime'}>
                {isSold ? 'Sold' : 'Available'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={exitPov}
            className="rounded-xl bg-white/10 hover:bg-pink hover:text-ink text-ink px-3 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
