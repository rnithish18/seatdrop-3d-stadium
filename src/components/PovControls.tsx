import { ArrowLeft, Crosshair, Crown, Eye, Move, Sun, Ticket, Zap } from 'lucide-react';
import { COPY } from '../config/match';
import { STATUS_SOLD, formatInr, getSeatRecord } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { VIP_SKYBOX_POSE } from '../config/stadiumConfig';
import { computeSightlineEstimates } from '../utils/sightlines';
import { captureViewSnapshot } from '../utils/capture';

export function PovControls() {
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const enterSeatViewPov = useSeatDropStore((s) => s.enterSeatViewPov);
  const clearSeatView = useSeatDropStore((s) => s.clearSeatView);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const testShotActive = useSeatDropStore((s) => s.testShotActive);
  const testShotGoal = useSeatDropStore((s) => s.testShotGoal);
  const fireTestShot = useSeatDropStore((s) => s.fireTestShot);
  const stopTestShot = useSeatDropStore((s) => s.stopTestShot);
  const exitPov = useSeatDropStore((s) => s.exitPov);
  const stepBack = useSeatDropStore((s) => s.stepBack);
  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const openVipCompare = useSeatDropStore((s) => s.openVipCompare);
  const setVipUpgraded = useSeatDropStore((s) => s.setVipUpgraded);

  // Shared Cricket & Live Shows seat preview ('seat') + 360° POV ('pov') controls
  if (activeMode !== 'football') {
    if (!activeSeatView || (drillLevel !== 'seat' && drillLevel !== 'pov')) return null;
    const isPov = drillLevel === 'pov';
    const captureCurrentSeatSnap = () =>
      captureViewSnapshot({
        position: [
          activeSeatView.position[0],
          activeSeatView.position[1] + activeSeatView.eyeHeight,
          activeSeatView.position[2],
        ],
        lookAt: activeSeatView.lookAt,
        fov: activeSeatView.fov,
      });

    return (
      <div className="pointer-events-none fixed bottom-3 left-3 z-30 flex flex-col gap-2 max-w-[calc(100vw-24px)] sm:max-w-md">
        <div className="glass-card rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 border-lime/45 pointer-events-auto">
          <div className="flex items-center gap-2 mb-1">
            <span className="sticker-badge bg-lime text-void text-[9px]">
              {activeSeatView.isSold
                ? COPY.sold
                : activeSeatView.isStanding
                  ? 'STANDING POV'
                  : COPY.goodView}
            </span>
            <span className="text-[10px] font-mono text-muted flex items-center gap-1">
              <Move className="w-3 h-3 text-cyan" />
              {isPov ? '360° drag • WASD' : 'Tap POV to step in'}
            </span>
          </div>

          <div className="flex items-end justify-between gap-2.5 flex-wrap">
            <div>
              <div className="font-display-tight text-xl sm:text-2xl text-ink leading-none">
                {activeSeatView.label}
              </div>
              <div className="text-[10px] sm:text-[11px] font-mono text-muted mt-1">
                {activeSeatView.tierLabel} • {formatInr(activeSeatView.priceInr)} •{' '}
                <span className={activeSeatView.isSold ? 'text-pink' : 'text-lime'}>
                  {activeSeatView.isSold ? 'Sold' : 'Available'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              {!isPov && (
                <>
                  <button
                    type="button"
                    onClick={() => enterSeatViewPov(activeSeatView, false)}
                    className="rounded-xl bg-cyan text-void hover:brightness-110 px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>POV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => enterSeatViewPov(activeSeatView, true)}
                    className="rounded-xl bg-violet text-ink hover:brightness-110 px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Teleport</span>
                  </button>
                </>
              )}
              {!activeSeatView.isSold && (
                <button
                  type="button"
                  onClick={() => {
                    setVipUpgraded(false);
                    openTicketModal('ticket', captureCurrentSeatSnap(), 'single');
                  }}
                  className="btn-neon-primary btn-magnetic rounded-xl bg-lime text-void hover:brightness-110 px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition shadow-[0_0_16px_rgba(198,255,0,0.35)]"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>{activeMode === 'show' ? 'Memory' : 'Drop'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={isPov ? stepBack : clearSeatView}
                className="rounded-xl bg-white/10 hover:bg-pink hover:text-ink text-ink px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isPov ? 'Exit' : 'Back'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (drillLevel !== 'pov' || selectedSeatIndex === null) return null;

  const rec = getSeatRecord(selectedSeatIndex);
  const isSold = rec.status === STATUS_SOLD;
  const est = computeSightlineEstimates(rec, testShotGoal, timeOfDay);

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100vw-88px)] sm:max-w-sm">
      {/* Test Shot Estimated Sightline Card */}
      {testShotActive && (
        <div className="pointer-events-auto glass-card rounded-2xl px-3.5 py-2.5 border-lime/45">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] font-mono font-bold uppercase text-lime flex items-center gap-1">
              <Crosshair className="w-3.5 h-3.5" /> Test Shot • Estimates
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => fireTestShot(testShotGoal === 'left' ? 'right' : 'left')}
                className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-ink cursor-pointer"
              >
                {testShotGoal === 'left' ? 'Left Goal' : 'Right Goal'}
              </button>
              <button
                type="button"
                onClick={stopTestShot}
                className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded text-muted hover:text-pink cursor-pointer"
              >
                Hide
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
            <div className="bg-white/5 rounded-xl p-1.5">
              <div className="text-[8px] text-muted uppercase">Dist (est.)</div>
              <div className="text-ink font-bold tabular-nums">~{est.distanceMetersEst} m</div>
            </div>
            <div className="bg-white/5 rounded-xl p-1.5">
              <div className="text-[8px] text-muted uppercase">Angle (est.)</div>
              <div className="text-cyan font-bold tabular-nums">
                ~{est.elevationDegEst}° / {est.offCenterDegEst}°
              </div>
            </div>
            <div className="bg-white/5 rounded-xl p-1.5">
              <div className="text-[8px] text-muted uppercase flex items-center gap-0.5">
                <Sun className="w-2.5 h-2.5" /> Glare (est.)
              </div>
              <div
                className={`font-bold leading-tight ${
                  est.sunGlareLevel === 'high'
                    ? 'text-pink'
                    : est.sunGlareLevel === 'mid'
                      ? 'text-amber-300'
                      : 'text-lime'
                }`}
              >
                {est.sunGlareLevel === 'none'
                  ? 'None'
                  : est.sunGlareLevel === 'low'
                    ? 'Low'
                    : est.sunGlareLevel === 'mid'
                      ? 'Med'
                      : 'High'}
              </div>
            </div>
          </div>
          <div className="text-[9px] font-mono text-muted mt-1.5">
            {est.sunGlareLabel} • Elev / off-center from goal line
          </div>
        </div>
      )}

      {/* Main POV Control Bar */}
      <div className="glass-card rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 border-lime/45 pointer-events-auto">
        <div className="flex items-center gap-2 mb-1">
          <span className="sticker-badge bg-lime text-void text-[9px]">
            {isSold ? COPY.sold : COPY.goodView}
          </span>
          <span className="text-[10px] font-mono text-muted flex items-center gap-1">
            <Move className="w-3 h-3 text-cyan" /> 360° drag
          </span>
        </div>

        <div className="flex items-end justify-between gap-2.5">
          <div>
            <div className="font-display-tight text-xl sm:text-2xl text-ink leading-none">
              {rec.blockCode} • R{rec.row} • S{rec.number}
            </div>
            <div className="text-[10px] sm:text-[11px] font-mono text-muted mt-1">
              Tier {rec.tier} • {formatInr(rec.priceInr)} •{' '}
              <span className={isSold ? 'text-pink' : 'text-lime'}>
                {isSold ? 'Sold' : 'Available'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => fireTestShot()}
              className={`rounded-xl px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition ${
                testShotActive
                  ? 'bg-cyan text-void shadow-[0_0_16px_rgba(34,211,238,0.5)]'
                  : 'bg-white/10 text-ink hover:bg-cyan hover:text-void'
              }`}
              title="Fire a free-kick sightline preview"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Shot</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const seatSnap = captureViewSnapshot({
                  position: [rec.x, rec.y + 1.18, rec.z],
                  lookAt: [0, 2.0, 0],
                  fov: 62,
                });
                const vipSnap = captureViewSnapshot({
                  position: VIP_SKYBOX_POSE.position,
                  lookAt: VIP_SKYBOX_POSE.target,
                  fov: VIP_SKYBOX_POSE.fov,
                });
                openVipCompare(seatSnap, vipSnap);
              }}
              className="rounded-xl bg-amber-300/20 border border-amber-300/45 hover:bg-amber-300 hover:text-void text-amber-200 px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
              title="Fly into VIP Skybox and compare views"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>VIP</span>
            </button>
            {!isSold && (
              <button
                type="button"
                onClick={() => {
                  setVipUpgraded(false);
                  const seatSnap = captureViewSnapshot({
                    position: [rec.x, rec.y + 1.18, rec.z],
                    lookAt: [0, 2.0, 0],
                    fov: 62,
                  });
                  openTicketModal('ticket', seatSnap, 'single');
                }}
                className="btn-neon-primary btn-magnetic rounded-xl bg-lime text-void hover:brightness-110 px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition shadow-[0_0_16px_rgba(198,255,0,0.35)]"
                title="Drop DEMO holographic ticket"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Drop</span>
              </button>
            )}
            <button
              type="button"
              onClick={exitPov}
              className="rounded-xl bg-white/10 hover:bg-pink hover:text-ink text-ink px-2.5 py-2 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
