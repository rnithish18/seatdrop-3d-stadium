import { GitCompareArrows, X } from 'lucide-react';
import { formatInr, getSeatDataset, getSeatRecord } from '../data/seats';
import { computeDemandPrice, computeSeatViewScore } from '../data/smart';
import { useSeatDropStore } from '../store/useSeatDropStore';

export function SeatCompareModal() {
  const open = useSeatDropStore((s) => s.compareModalOpen);
  const close = useSeatDropStore((s) => s.closeCompareModal);
  const seatAIdx = useSeatDropStore((s) => s.compareSeatA);
  const seatBIdx = useSeatDropStore((s) => s.compareSeatB);
  const snapA = useSeatDropStore((s) => s.compareSnapA);
  const snapB = useSeatDropStore((s) => s.compareSnapB);
  const demandPricingEnabled = useSeatDropStore((s) => s.demandPricingEnabled);
  const enterPov = useSeatDropStore((s) => s.enterPov);

  if (!open || seatAIdx === null || seatBIdx === null) return null;

  const ds = getSeatDataset();
  const recA = getSeatRecord(seatAIdx);
  const recB = getSeatRecord(seatBIdx);
  const scoreA = computeSeatViewScore(recA);
  const scoreB = computeSeatViewScore(recB);
  const priceA = computeDemandPrice(recA, ds.sectionMap.get(recA.sectionKey), demandPricingEnabled);
  const priceB = computeDemandPrice(recB, ds.sectionMap.get(recB.sectionKey), demandPricingEnabled);

  const cards = [
    { key: 'A', rec: recA, score: scoreA, price: priceA, snap: snapA, accent: 'border-violet/60', badge: 'bg-violet text-ink' },
    { key: 'B', rec: recB, score: scoreB, price: priceB, snap: snapB, accent: 'border-pink/60', badge: 'bg-pink text-ink' },
  ] as const;

  const winner =
    scoreA.total === scoreB.total ? 'Tie' : scoreA.total > scoreB.total ? 'Seat A' : 'Seat B';
  const winRec = winner === 'Seat B' ? recB : recA;
  const winScore = winner === 'Seat B' ? scoreB : scoreA;
  const loseScore = winner === 'Seat B' ? scoreA : scoreB;
  const winPrice = winner === 'Seat B' ? priceB : priceA;
  const losePrice = winner === 'Seat B' ? priceA : priceB;
  const priceDiff = Math.abs(priceA.demoInr - priceB.demoInr);
  const reasons: string[] = [];
  if (winScore.distanceM < loseScore.distanceM) {
    reasons.push(`${loseScore.distanceM - winScore.distanceM}m closer to pitch (est.)`);
  }
  if (winScore.angleDeg < loseScore.angleDeg) {
    reasons.push(`Better centerline angle (${winScore.angleDeg}° vs ${loseScore.angleDeg}°)`);
  }
  if (winScore.elevation > loseScore.elevation) {
    reasons.push(`Superior tier elevation score (${winScore.elevation} vs ${loseScore.elevation})`);
  }
  if (winPrice.demoInr < losePrice.demoInr) {
    reasons.push(`Saves ${formatInr(losePrice.demoInr - winPrice.demoInr)} (DEMO)`);
  }
  if (reasons.length === 0) reasons.push(`Higher overall est. score (${winScore.total} vs ${loseScore.total})`);

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-void/72 backdrop-blur-sm">
      <div className="glass-card rounded-3xl p-4 sm:p-5 w-full max-w-2xl border-cyan/45 shadow-2xl max-h-[90vh] overflow-y-auto chip-scroll">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <GitCompareArrows className="w-5 h-5 text-cyan" />
              <h2 className="font-display-tight text-2xl sm:text-3xl text-ink leading-none">
                COMPARE ANY TWO SEATS
              </h2>
              <span className="sticker-badge bg-cyan text-void text-[8px]">EST.</span>
            </div>
            <p className="text-[10px] font-mono text-muted mt-0.5">
              Seat Battle winner (est.): <span className="text-lime font-bold">{winner}</span> • Δ Price:{' '}
              <span className="text-cyan font-bold">{formatInr(priceDiff)}</span> • Simulated DEMO pricing
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            className="text-muted hover:text-ink p-1 cursor-pointer"
            aria-label="Close seat comparison"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Winner reasoning box */}
        <div className="mb-3 rounded-2xl bg-lime/10 border border-lime/35 px-3 py-2 font-mono text-[10px]">
          <div className="text-lime font-bold uppercase mb-1">
            {winner === 'Tie' ? 'Dead Heat!' : `${winner} Wins (${winRec.blockCode} • R${winRec.row} • S${winRec.number})`}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-[9px] text-ink/90">
            {reasons.map((r) => (
              <li key={r}>✓ {r}</li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cards.map((c) => (
            <div
              key={c.key}
              className={`rounded-2xl border ${c.accent} bg-white/5 overflow-hidden flex flex-col`}
            >
              <div className="relative h-32 sm:h-36 bg-void-elev">
                {c.snap ? (
                  <img
                    src={c.snap}
                    alt={`Seat ${c.key} 3D POV`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-mono text-[10px] text-muted">
                    3D snapshot ready
                  </div>
                )}
                <span className={`absolute top-2 left-2 sticker-badge text-[8px] ${c.badge}`}>
                  SEAT {c.key}
                </span>
                <span className="absolute bottom-2 right-2 sticker-badge bg-lime text-void text-[9px]">
                  {c.score.total}/100 EST.
                </span>
              </div>

              <div className="p-3 font-mono text-[10px] space-y-1.5">
                <div className="text-sm font-bold text-ink">
                  {c.rec.blockCode} • T{c.rec.tier} • R{c.rec.row} • S{c.rec.number}
                </div>
                <div className="flex justify-between text-muted">
                  <span>Price (DEMO)</span>
                  <span className="text-lime font-bold">
                    {formatInr(c.price.demoInr)}
                    {c.price.surgePct > 0 ? ` (+${c.price.surgePct}%)` : ''}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Distance (est.)</span>
                  <span className="text-ink">{c.score.distanceM}m</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Centerline angle (est.)</span>
                  <span className="text-ink">{c.score.angleDeg}°</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Sightline / Photos</span>
                  <span className="text-cyan">
                    {c.score.sightline} / {c.score.photo}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    enterPov(c.rec.globalIndex);
                  }}
                  className="mt-2 w-full rounded-xl bg-lime hover:brightness-110 text-void py-2 font-bold uppercase cursor-pointer"
                >
                  Pick Seat {c.key} POV
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
