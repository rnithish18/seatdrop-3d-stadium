import { Activity, ChevronLeft, ChevronRight, Gauge, Zap } from 'lucide-react';
import { MATCH } from '../config/match';
import { getSeatRecord } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';

export function TopBar() {
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const activeRow = useSeatDropStore((s) => s.activeRow);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const stepBack = useSeatDropStore((s) => s.stepBack);
  const goToBowl = useSeatDropStore((s) => s.goToBowl);
  const selectStand = useSeatDropStore((s) => s.selectStand);
  const selectSection = useSeatDropStore((s) => s.selectSection);
  const selectRow = useSeatDropStore((s) => s.selectRow);

  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const toggleQualityMode = useSeatDropStore((s) => s.toggleQualityMode);
  const showDevStats = useSeatDropStore((s) => s.showDevStats);
  const toggleDevStats = useSeatDropStore((s) => s.toggleDevStats);
  const restartBench = useSeatDropStore((s) => s.restartBench);
  const perfStats = useSeatDropStore((s) => s.perfStats);

  if (drillLevel === 'intro') return null;

  const seatRec = selectedSeatIndex !== null ? getSeatRecord(selectedSeatIndex) : null;
  const canGoBack = drillLevel !== 'bowl';

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
      {/* Left: Brand + Back + Breadcrumb */}
      <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[66vw] sm:max-w-[58vw]">
        <div className="glass-card rounded-2xl px-3 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-2 sm:gap-2.5 w-fit">
          {canGoBack && (
            <button
              type="button"
              onClick={stepBack}
              className="rounded-xl bg-white/10 hover:bg-lime hover:text-void text-ink px-2 py-1.5 sm:px-2.5 flex items-center gap-1 text-[10px] sm:text-[11px] font-mono font-bold uppercase cursor-pointer transition shrink-0"
              aria-label="Go back one level"
              title="Back (Esc)"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToBowl}
                className="font-display-tight text-xl sm:text-2xl leading-none text-ink hover:text-lime transition cursor-pointer"
              >
                {MATCH.brand}
              </button>
              <span className="sticker-badge bg-lime text-void text-[8px] sm:text-[9px] whitespace-nowrap">
                {drillLevel === 'pov' ? '360° POV' : 'P2 • PICK'}
              </span>
            </div>
            <div className="hidden sm:block text-[10px] font-mono text-muted tracking-wider mt-0.5">
              <span className="text-violet-bright">{MATCH.home.name}</span>
              <span className="mx-1 text-pink">VS</span>
              <span className="text-cyan">{MATCH.away.name}</span>
              <span className="ml-1">• {MATCH.venue}</span>
            </div>
          </div>
        </div>

        {/* Clickable Drill-down Breadcrumb */}
        {canGoBack && (
          <nav
            aria-label="Seat breadcrumb"
            className="glass-card rounded-full px-2.5 py-1 flex items-center gap-0.5 text-[10px] font-mono font-bold uppercase tracking-wider overflow-x-auto max-w-full"
          >
            <button
              type="button"
              onClick={goToBowl}
              className="text-muted hover:text-lime px-1 cursor-pointer whitespace-nowrap"
            >
              Bowl
            </button>
            {activeStand && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectStand(activeStand)}
                  className={`px-1 cursor-pointer whitespace-nowrap ${
                    drillLevel === 'stand' ? 'text-lime' : 'text-muted hover:text-ink'
                  }`}
                >
                  {activeStand === 'N'
                    ? 'North'
                    : activeStand === 'S'
                      ? 'South'
                      : activeStand === 'E'
                        ? 'East'
                        : 'West'}
                </button>
              </>
            )}
            {activeSectionKey && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectSection(activeSectionKey)}
                  className={`px-1 cursor-pointer whitespace-nowrap ${
                    drillLevel === 'block' ? 'text-lime' : 'text-muted hover:text-ink'
                  }`}
                >
                  {activeSectionKey}
                </button>
              </>
            )}
            {activeRow !== null && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectRow(activeRow)}
                  className={`px-1 cursor-pointer whitespace-nowrap ${
                    drillLevel === 'row' ? 'text-lime' : 'text-muted hover:text-ink'
                  }`}
                >
                  R{activeRow}
                </button>
              </>
            )}
            {seatRec && (
              <>
                <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
                <span className="text-pink px-1 whitespace-nowrap">S{seatRec.number}</span>
              </>
            )}
          </nav>
        )}
      </div>

      {/* Right: HQ/LOW + Stats toggle + collapsible DEV overlay */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleQualityMode}
            className={`glass-card rounded-full px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition hover:scale-[1.03] ${
              qualityMode === 'high' ? 'text-lime border-lime/40' : 'text-pink border-pink/40'
            }`}
            title="Toggle High / Low quality mode (Q)"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{qualityMode === 'high' ? 'HQ' : 'LOW'}</span>
          </button>

          <button
            type="button"
            onClick={toggleDevStats}
            className={`glass-card rounded-full px-2.5 py-1.5 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition hover:scale-[1.03] ${
              showDevStats ? 'text-cyan border-cyan/40' : 'text-muted'
            }`}
            title="Toggle dev stats overlay (D)"
            aria-label="Toggle dev stats"
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Stats</span>
          </button>
        </div>

        {showDevStats && (
          <div
            data-testid="dev-stats"
            className="glass-card rounded-2xl px-3 py-2 font-mono text-[10px] sm:text-[11px] leading-snug text-ink min-w-[172px] sm:min-w-[198px]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1">
              <span className="text-muted flex items-center gap-1">
                <Gauge className="w-3 h-3 text-lime" /> DEV
              </span>
              <span
                className={`font-bold tabular-nums ${
                  perfStats.fps >= 50
                    ? 'text-lime'
                    : perfStats.fps >= 28
                      ? 'text-amber-300'
                      : 'text-pink'
                }`}
              >
                {perfStats.fps} FPS
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">
                10s avg {perfStats.avgDone ? '✓' : `(${perfStats.avgWindowSec.toFixed(1)}s)`}
              </span>
              <span
                className={`tabular-nums font-bold ${
                  perfStats.avgDone ? 'text-cyan' : 'text-ink/80'
                }`}
              >
                {perfStats.avgFps10s.toFixed(1)} FPS
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Draw calls</span>
              <span className="tabular-nums font-semibold">{perfStats.drawCalls}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Triangles</span>
              <span className="tabular-nums font-semibold">
                {perfStats.triangles.toLocaleString('en-US')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Seats</span>
              <span className="tabular-nums text-violet-bright font-semibold">
                {perfStats.totalSeats.toLocaleString('en-US')}
              </span>
            </div>
            <div className="flex justify-between text-[9px] text-muted pt-0.5 border-t border-white/10 mt-1">
              <span>Avail: {perfStats.availableSeats.toLocaleString('en-US')}</span>
              <span>Sold: {perfStats.soldSeats.toLocaleString('en-US')}</span>
            </div>
            <button
              type="button"
              onClick={restartBench}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 py-1 text-[9px] font-mono font-bold uppercase tracking-wider text-lime cursor-pointer transition"
            >
              Re-measure 10s
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
