import { useEffect, useState } from 'react';
import { Clock, GitCompareArrows, Lock, Unlock } from 'lucide-react';
import {
  STATUS_SOLD,
  formatInr,
  getSeatDataset,
  getSeatRecord,
} from '../data/seats';
import { computeDemandPrice, computeSeatViewScore } from '../data/smart';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { captureViewSnapshot } from '../utils/capture';

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function FloatingSeatPanel() {
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const hoveredSeatIndex = useSeatDropStore((s) => s.hoveredSeatIndex);
  const showDevStats = useSeatDropStore((s) => s.showDevStats);
  const demandPricingEnabled = useSeatDropStore((s) => s.demandPricingEnabled);
  const compareSeatA = useSeatDropStore((s) => s.compareSeatA);
  const compareSeatB = useSeatDropStore((s) => s.compareSeatB);
  const pinCompareSeat = useSeatDropStore((s) => s.pinCompareSeat);
  const openCompareModal = useSeatDropStore((s) => s.openCompareModal);
  const holdSeatIndex = useSeatDropStore((s) => s.holdSeatIndex);
  const holdExpiresAt = useSeatDropStore((s) => s.holdExpiresAt);
  const holdSeat = useSeatDropStore((s) => s.holdSeat);
  const releaseHold = useSeatDropStore((s) => s.releaseHold);
  const teleportToSeat = useSeatDropStore((s) => s.teleportToSeat);
  const holdExpiredNotice = useSeatDropStore((s) => s.holdExpiredNotice);
  const dismissHoldExpiredNotice = useSeatDropStore((s) => s.dismissHoldExpiredNotice);

  const [now, setNow] = useState(Date.now());

  // Lightweight 1-second tick ONLY while a temporary hold is active
  useEffect(() => {
    if (!holdExpiresAt) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= holdExpiresAt) {
        releaseHold(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [holdExpiresAt, releaseHold]);

  if (activeMode !== 'football' || drillLevel === 'intro') return null;

  const targetIdx = selectedSeatIndex ?? hoveredSeatIndex;
  const holdLeftMs = holdExpiresAt ? Math.max(0, holdExpiresAt - now) : 0;

  // Render floating hold badge or expired toast even when no seat is currently hovered
  const holdToast = holdExpiredNotice ? (
    <div className="pointer-events-auto fixed top-20 left-1/2 -translate-x-1/2 z-40 glass-card rounded-full px-3.5 py-1.5 text-[10px] font-mono border-amber-300/45 flex items-center gap-2">
      <span className="text-amber-200">Demo seat hold expired</span>
      <button
        type="button"
        onClick={dismissHoldExpiredNotice}
        className="text-muted hover:text-ink cursor-pointer"
      >
        ✕
      </button>
    </div>
  ) : null;

  if (targetIdx === null || drillLevel === 'pov') {
    return holdToast;
  }

  const ds = getSeatDataset();
  const rec = getSeatRecord(targetIdx);
  const sec = ds.sectionMap.get(rec.sectionKey);
  const isSold = rec.status === STATUS_SOLD;
  const viewScore = computeSeatViewScore(rec);
  const pricing = computeDemandPrice(rec, sec, demandPricingEnabled);
  const isHeld = holdSeatIndex === targetIdx && holdLeftMs > 0;

  const openComparison = () => {
    const aIdx = compareSeatA ?? targetIdx;
    const bIdx = compareSeatB ?? (targetIdx === ds.sampleUpperSeatIndex ? Math.max(0, targetIdx - 120) : ds.sampleUpperSeatIndex);
    const recA = getSeatRecord(aIdx);
    const recB = getSeatRecord(bIdx);
    const snapA = captureViewSnapshot({
      position: [recA.x, recA.y + 1.18, recA.z],
      lookAt: [0, 2.0, 0],
      fov: 62,
    });
    const snapB = captureViewSnapshot({
      position: [recB.x, recB.y + 1.18, recB.z],
      lookAt: [0, 2.0, 0],
      fov: 62,
    });
    if (compareSeatA === null) pinCompareSeat('A', aIdx);
    if (compareSeatB === null) pinCompareSeat('B', bIdx);
    openCompareModal(snapA, snapB);
  };

  return (
    <>
      {holdToast}
      <div
        className={`pointer-events-auto fixed right-3 ${
          showDevStats ? 'top-60' : 'top-20'
        } z-20 glass-card rounded-2xl p-2.5 w-[216px] sm:w-[238px] border-cyan/40 shadow-2xl hidden sm:flex flex-col gap-2`}
        aria-label="Floating seat intelligence panel"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-mono text-[11px] font-bold text-ink">
              {rec.blockCode} • R{rec.row} • S{rec.number}
            </div>
            <div className="text-[9px] font-mono text-muted">
              {viewScore.distanceM}m • {viewScore.angleDeg}° off center (est.)
            </div>
          </div>
          <div className="text-right font-mono shrink-0">
            <div key={viewScore.total} className="sd-flip-in text-base font-bold leading-none text-lime tabular-nums">
              {viewScore.total}
              <span className="text-[9px] text-muted">/100</span>
            </div>
            <div className="text-[8px] text-lime uppercase">est.</div>
          </div>
        </div>

        {/* Mini view score bar */}
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet via-cyan to-lime"
            style={{ width: `${viewScore.total}%` }}
          />
        </div>

        {/* Demand-based DEMO price */}
        <div className="flex items-center justify-between text-[10px] font-mono bg-white/5 rounded-xl px-2 py-1.5">
          <div>
            <div key={pricing.demoInr} className="sd-flip-in text-ink font-bold tabular-nums">{formatInr(pricing.demoInr)}</div>
            {pricing.surgePct > 0 ? (
              <div className="text-[8px] text-pink">
                Base {formatInr(pricing.baseInr)} • +{pricing.surgePct}% DEMO
              </div>
            ) : (
              <div className="text-[8px] text-muted">Base fare (DEMO)</div>
            )}
          </div>
          <span className="text-[8px] uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan">
            {pricing.tierLabel}
          </span>
        </div>

        {/* Hold Seat (5m local DEMO timer) */}
        {!isSold && (
          <button
            type="button"
            onClick={() => (isHeld ? releaseHold(false) : holdSeat(targetIdx))}
            className={`w-full rounded-xl py-1.5 text-[10px] font-mono font-bold uppercase flex items-center justify-center gap-1 cursor-pointer transition ${
              isHeld
                ? 'bg-amber-300 text-void'
                : 'bg-white/10 hover:bg-amber-300 hover:text-void text-amber-200'
            }`}
            title="Local 5-minute demo hold countdown (no backend)"
          >
            {isHeld ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            <span>{isHeld ? `Held ${formatCountdown(holdLeftMs)}` : 'Hold Seat (5m DEMO)'}</span>
          </button>
        )}

        {/* Active hold indicator if holding another seat */}
        {!isHeld && holdSeatIndex !== null && holdLeftMs > 0 && (
          <div className="text-[9px] font-mono text-amber-200 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>Another seat held: {formatCountdown(holdLeftMs)}</span>
          </div>
        )}

        {/* Any-Two-Seat Comparison pins */}
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => pinCompareSeat('A', targetIdx)}
            className={`py-1 rounded-lg text-[9px] font-mono font-bold uppercase cursor-pointer ${
              compareSeatA === targetIdx ? 'bg-violet text-ink' : 'bg-white/5 hover:bg-white/15 text-ink/80'
            }`}
          >
            {compareSeatA === targetIdx ? 'Seat A ✓' : 'Pin A'}
          </button>
          <button
            type="button"
            onClick={() => pinCompareSeat('B', targetIdx)}
            className={`py-1 rounded-lg text-[9px] font-mono font-bold uppercase cursor-pointer ${
              compareSeatB === targetIdx ? 'bg-pink text-ink' : 'bg-white/5 hover:bg-white/15 text-ink/80'
            }`}
          >
            {compareSeatB === targetIdx ? 'Seat B ✓' : 'Pin B'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => teleportToSeat(targetIdx)}
          className="w-full rounded-xl bg-violet hover:brightness-110 text-ink py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition"
          title="Instant warp into 360° Seat POV (skips camera flight)"
        >
          ⚡ Teleport to Seat
        </button>

        <button
          type="button"
          onClick={openComparison}
          className="w-full rounded-xl bg-cyan/20 hover:bg-cyan text-cyan hover:text-void py-1.5 text-[10px] font-mono font-bold uppercase flex items-center justify-center gap-1 cursor-pointer transition"
        >
          <GitCompareArrows className="w-3.5 h-3.5" />
          <span>Compare A vs B</span>
        </button>
      </div>
    </>
  );
}
