import { ArrowRight, Crown, X } from 'lucide-react';
import { formatInr, getSeatRecord } from '../data/seats';
import {
  VIP_UPGRADE_DELTA_INR,
  useSeatDropStore,
} from '../store/useSeatDropStore';

export function VipCompareModal() {
  const vipCompareOpen = useSeatDropStore((s) => s.vipCompareOpen);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const seatPovSnapshot = useSeatDropStore((s) => s.seatPovSnapshot);
  const vipPovSnapshot = useSeatDropStore((s) => s.vipPovSnapshot);
  const closeVipCompare = useSeatDropStore((s) => s.closeVipCompare);

  if (!vipCompareOpen) return null;

  const rec = selectedSeatIndex !== null ? getSeatRecord(selectedSeatIndex) : null;
  const basePrice = rec?.priceInr ?? 3999;
  const vipTotal = basePrice + VIP_UPGRADE_DELTA_INR;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-end sm:items-center justify-center p-3 sm:p-5 bg-void/45 backdrop-blur-[2px]">
      <div className="glass-card rounded-3xl p-4 sm:p-5 w-full max-w-2xl border-amber-300/45 shadow-2xl max-h-[88vh] overflow-y-auto chip-scroll">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-300" />
              <h2 className="font-display-tight text-2xl sm:text-3xl text-ink leading-none">
                UPGRADE TO VIP SKYBOX
              </h2>
              <span className="sticker-badge bg-amber-300 text-void text-[8px]">DEMO</span>
            </div>
            <p className="text-[11px] font-mono text-muted mt-1">
              Side-by-side live 3D POV comparison • Camera flew straight to the glass VIP suite
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeVipCompare(false)}
            className="text-muted hover:text-ink p-1 cursor-pointer"
            aria-label="Close VIP comparison"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Side-by-side real 3D view snapshots */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {/* Current seat */}
          <div className="rounded-2xl border border-white/15 bg-white/5 overflow-hidden flex flex-col">
            <div className="relative h-36 sm:h-40 bg-void-elev">
              {seatPovSnapshot ? (
                <img
                  src={seatPovSnapshot}
                  alt="Current seat 3D POV"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-mono text-[10px] text-muted">
                  Current seat snapshot
                </div>
              )}
              <span className="absolute top-2 left-2 sticker-badge bg-violet text-ink text-[8px]">
                YOUR SEAT
              </span>
            </div>
            <div className="p-3 font-mono text-[11px]">
              <div className="font-bold text-ink">
                {rec ? `${rec.blockCode} • T${rec.tier} • R${rec.row} • S${rec.number}` : 'Standard Bowl'}
              </div>
              <div className="text-muted text-[10px] mt-0.5">
                Open bowl energy • Standard access
              </div>
              <div className="text-lime font-bold mt-2">{formatInr(basePrice)} (DEMO)</div>
            </div>
          </div>

          {/* VIP Skybox */}
          <div className="rounded-2xl border border-amber-300/60 bg-amber-300/10 overflow-hidden flex flex-col">
            <div className="relative h-36 sm:h-40 bg-void-elev">
              {vipPovSnapshot ? (
                <img
                  src={vipPovSnapshot}
                  alt="VIP Skybox 3D POV"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-mono text-[10px] text-muted">
                  VIP skybox snapshot
                </div>
              )}
              <span className="absolute top-2 left-2 sticker-badge bg-amber-300 text-void text-[8px]">
                VIP SKYBOX
              </span>
            </div>
            <div className="p-3 font-mono text-[11px]">
              <div className="font-bold text-amber-200">
                Mid-Bowl Panoramic Glass Suite
              </div>
              <div className="text-muted text-[10px] mt-0.5">
                Centerline view • Lounge seating • Fast gate
              </div>
              <div className="text-amber-300 font-bold mt-2">
                {formatInr(vipTotal)}{' '}
                <span className="text-[10px] text-ink/75">(+{formatInr(VIP_UPGRADE_DELTA_INR)} DEMO)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-end">
          <button
            type="button"
            onClick={() => closeVipCompare(false)}
            className="rounded-xl bg-white/10 hover:bg-white/20 text-ink px-4 py-2.5 text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition"
          >
            Keep my seat
          </button>
          <button
            type="button"
            onClick={() => closeVipCompare(true)}
            className="rounded-xl bg-amber-300 hover:brightness-110 text-void px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition shadow-[0_0_20px_rgba(245,185,66,0.45)]"
          >
            <Crown className="w-4 h-4" />
            <span>Upgrade to VIP (DEMO)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
