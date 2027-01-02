import { useMemo } from 'react';
import { Eye, Sparkles, Ticket } from 'lucide-react';
import { COPY } from '../config/match';
import { STANDS } from '../config/stadiumConfig';
import {
  STATUS_SOLD,
  formatInr,
  getSeatDataset,
  getSeatRecord,
} from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { captureViewSnapshot } from '../utils/capture';

export function SelectionHud() {
  const ds = useMemo(() => getSeatDataset(), []);

  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const activeRow = useSeatDropStore((s) => s.activeRow);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const hoveredStand = useSeatDropStore((s) => s.hoveredStand);
  const hoveredSectionKey = useSeatDropStore((s) => s.hoveredSectionKey);
  const hoveredRow = useSeatDropStore((s) => s.hoveredRow);
  const hoveredSeatIndex = useSeatDropStore((s) => s.hoveredSeatIndex);

  const selectStand = useSeatDropStore((s) => s.selectStand);
  const selectRow = useSeatDropStore((s) => s.selectRow);
  const selectSeat = useSeatDropStore((s) => s.selectSeat);
  const enterPov = useSeatDropStore((s) => s.enterPov);
  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const setVipUpgraded = useSeatDropStore((s) => s.setVipUpgraded);
  const minimapOpen = useSeatDropStore((s) => s.minimapOpen);
  const activeDrawer = useSeatDropStore((s) => s.activeDrawer);
  const smartDrawerOpen = useSeatDropStore((s) => s.smartDrawerOpen);
  const funDrawerOpen = useSeatDropStore((s) => s.funDrawerOpen);
  const matchdayDrawerOpen = useSeatDropStore((s) => s.matchdayDrawerOpen);
  const godModeOpen = useSeatDropStore((s) => s.godModeOpen);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);

  if (drillLevel === 'intro' || drillLevel === 'pov' || activeIntro !== 'none') return null;

  // On small phones, let the opened Mini-Map or Vibe/Squad/Smart/Fun/Twin/God drawer take center stage without overlap
  const mobileHiddenCls =
    minimapOpen || activeDrawer !== 'none' || smartDrawerOpen || funDrawerOpen || matchdayDrawerOpen || godModeOpen
      ? 'hidden sm:flex'
      : 'flex';

  // Bowl level: quick stand selector pills + live hover readout
  if (drillLevel === 'bowl') {
    const hStand = hoveredStand ? ds.standSummaries[hoveredStand] : null;
    return (
      <div className={`pointer-events-auto fixed bottom-3 left-3 z-20 flex-col gap-2 max-w-[calc(100vw-104px)] sm:max-w-md ${mobileHiddenCls}`}>
        {hStand ? (
          <div className="glass-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-4 border-lime/40">
            <div>
              <div className="font-display-tight text-xl text-lime leading-none">
                {hStand.name}
              </div>
              <div className="text-[11px] font-mono text-muted mt-0.5">
                {formatInr(hStand.minPrice)} – {formatInr(hStand.maxPrice)}
              </div>
            </div>
            <div className="text-right font-mono">
              <div key={hStand.available} className="sd-flip-in text-sm font-bold text-ink tabular-nums">
                {hStand.available.toLocaleString('en-IN')}
              </div>
              <div className="text-[9px] uppercase text-lime">seats left</div>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-2xl px-3.5 py-2 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-lime shrink-0" />
            <span className="font-display-tight text-lg text-ink tracking-wide">
              {COPY.pickPrompt}
            </span>
            <span className="text-[10px] font-mono text-muted hidden sm:inline">
              • Tap any stand
            </span>
          </div>
        )}

        <div className="glass-card rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto chip-scroll">
          {STANDS.map((st) => {
            const sum = ds.standSummaries[st.id];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => selectStand(st.id)}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink/90 hover:bg-lime hover:text-void transition cursor-pointer whitespace-nowrap flex flex-col items-start"
              >
                <span>{st.short}</span>
                <span className="text-[8px] font-normal opacity-75 tabular-nums">
                  {formatInr(sum.minPrice)}+
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Stand level: hovered section info or instruction
  if (drillLevel === 'stand' && activeStand) {
    const hSec = hoveredSectionKey ? ds.sectionMap.get(hoveredSectionKey) : null;
    const st = ds.standSummaries[activeStand];
    return (
      <div className={`pointer-events-auto fixed bottom-3 left-3 z-20 flex-col gap-2 max-w-[calc(100vw-104px)] sm:max-w-sm ${mobileHiddenCls}`}>
        <div className="glass-card rounded-2xl px-3.5 py-2.5 border-lime/35">
          {hSec ? (
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display-tight text-xl text-lime leading-none">
                    {hSec.blockCode}
                  </span>
                  <span className="sticker-badge bg-violet text-ink text-[8px]">
                    {hSec.tierName}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-muted mt-1">
                  {formatInr(hSec.minPrice)} – {formatInr(hSec.maxPrice)} • {hSec.rows} rows
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-sm font-bold text-ink tabular-nums">{hSec.available}</div>
                <div className="text-[9px] uppercase text-lime">left</div>
              </div>
            </div>
          ) : (
            <div>
              <div className="font-display-tight text-xl text-ink leading-none">
                {st.name} • PICK A BLOCK
              </div>
              <div className="text-[10px] font-mono text-muted mt-1">
                {st.available.toLocaleString('en-IN')} seats open • Tap a 3D section or mini-map
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Block level: pick a row (direct 3D click OR touch-friendly row chips!)
  if (drillLevel === 'block' && activeSectionKey) {
    const sec = ds.sectionMap.get(activeSectionKey)!;
    const rows = ds.sectionRows.get(activeSectionKey) ?? [];
    const hRow = hoveredRow !== null ? rows.find((r) => r.row === hoveredRow) : null;

    return (
      <div className={`pointer-events-auto fixed bottom-3 left-3 z-20 flex-col gap-2 max-w-[calc(100vw-104px)] sm:max-w-md ${mobileHiddenCls}`}>
        <div className="glass-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display-tight text-xl text-lime leading-none">
                {sec.blockCode}
              </span>
              <span className="sticker-badge bg-violet text-ink text-[8px]">
                {sec.tierName}
              </span>
            </div>
            <div className="text-[11px] font-mono text-muted mt-1">
              {hRow
                ? `Row ${hRow.row} • ${formatInr(hRow.priceInr)} • ${hRow.available} left`
                : `${sec.available} seats left • ${formatInr(sec.minPrice)}–${formatInr(sec.maxPrice)}`}
            </div>
          </div>
          <span className="text-[10px] font-mono text-cyan uppercase font-bold shrink-0">
            Pick row
          </span>
        </div>

        <div className="glass-card rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto max-w-full chip-scroll">
          {rows.map((r) => (
            <button
              key={r.key}
              type="button"
              disabled={r.available === 0}
              onClick={() => selectRow(r.row)}
              className="px-2.5 py-1.5 rounded-xl font-mono text-[10px] font-bold uppercase cursor-pointer transition whitespace-nowrap bg-white/5 hover:bg-cyan hover:text-void text-ink disabled:opacity-30 disabled:cursor-not-allowed"
            >
              R{r.row}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Row / Seat level: seat chips + hovered/selected card + Enter 360° POV CTA!
  if ((drillLevel === 'row' || drillLevel === 'seat') && activeSectionKey && activeRow !== null) {
    const rows = ds.sectionRows.get(activeSectionKey) ?? [];
    const rSum = rows.find((r) => r.row === activeRow);
    const activeIdx =
      hoveredSeatIndex !== null ? hoveredSeatIndex : selectedSeatIndex;
    const seatRec = activeIdx !== null ? getSeatRecord(activeIdx) : null;
    const isSold = seatRec?.status === STATUS_SOLD;

    return (
      <div className={`pointer-events-auto fixed bottom-3 left-3 z-20 flex-col gap-2 max-w-[calc(100vw-104px)] sm:max-w-md ${mobileHiddenCls}`}>
        <div
          className={`glass-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 ${
            seatRec && !isSold ? 'border-pink/55' : ''
          }`}
        >
          <div className="min-w-0">
            {seatRec ? (
              <>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-display-tight text-xl leading-none ${
                      isSold ? 'text-muted' : 'text-pink'
                    }`}
                  >
                    ROW {seatRec.row} • SEAT {seatRec.number}
                  </span>
                  <span
                    className={`sticker-badge text-[8px] ${
                      isSold ? 'bg-zinc-600 text-zinc-100' : 'bg-lime text-void'
                    }`}
                  >
                    {isSold ? 'SOLD' : 'OPEN'}
                  </span>
                </div>
                <div className="text-[11px] font-mono mt-1 flex items-center gap-2">
                  <span className="text-ink font-bold">{formatInr(seatRec.priceInr)}</span>
                  <span className={isSold ? 'text-pink' : 'text-muted'}>
                    {isSold ? COPY.sold : seatRec.id}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="font-display-tight text-xl text-cyan leading-none">
                  {activeSectionKey} • ROW {activeRow}
                </div>
                <div className="text-[11px] font-mono text-muted mt-0.5">
                  {rSum
                    ? `${rSum.available} of ${rSum.total} seats open • ${formatInr(rSum.priceInr)}`
                    : 'Tap any seat'}
                </div>
              </>
            )}
          </div>

          {selectedSeatIndex !== null && (
            <div className="flex items-center gap-1.5 shrink-0">
              {!isSold && (
                <button
                  type="button"
                  onClick={() => {
                    const rec = getSeatRecord(selectedSeatIndex);
                    setVipUpgraded(false);
                    const snap = captureViewSnapshot({
                      position: [rec.x, rec.y + 1.18, rec.z],
                      lookAt: [0, 2.0, 0],
                      fov: 62,
                    });
                    openTicketModal('ticket', snap, 'single');
                  }}
                  className="rounded-xl bg-pink text-ink font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-2.5 py-2 flex items-center gap-1 cursor-pointer hover:brightness-110 transition"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Drop</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => enterPov(selectedSeatIndex)}
                className="rounded-xl bg-lime text-void font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-2 flex items-center gap-1.5 cursor-pointer hover:scale-[1.03] active:scale-[0.97] transition shadow-[0_0_18px_rgba(198,255,0,0.4)]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>POV</span>
              </button>
            </div>
          )}
        </div>

        {/* Touch-friendly seat number bar for the active row */}
        {rSum && (
          <div className="glass-card rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto max-w-full chip-scroll">
            {Array.from({ length: rSum.count }, (_, k) => {
              const gi = rSum.start + k;
              const sold = ds.status[gi] === STATUS_SOLD;
              const selected = selectedSeatIndex === gi;
              return (
                <button
                  key={gi}
                  type="button"
                  onClick={() => selectSeat(gi)}
                  className={`min-w-[30px] h-8 px-1.5 rounded-lg font-mono text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    selected
                      ? 'bg-pink text-ink shadow-[0_0_12px_rgba(255,46,147,0.65)]'
                      : sold
                        ? 'bg-white/5 text-white/30 line-through'
                        : 'bg-violet/35 hover:bg-lime hover:text-void text-ink'
                  }`}
                  title={sold ? `${COPY.sold} (Seat ${k + 1})` : `Seat ${k + 1}`}
                >
                  {k + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return null;
}
