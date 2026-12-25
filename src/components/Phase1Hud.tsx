import { Activity, Eye, Gauge, Sparkles, SunMedium, Zap } from 'lucide-react';
import { COPY, MATCH } from '../config/match';
import type { InspectViewId } from '../config/stadiumConfig';
import { useSeatDropStore } from '../store/useSeatDropStore';

const VIEWS: Array<{ id: InspectViewId; label: string; keyHint: string }> = [
  { id: 'above', label: 'Above', keyHint: '1' },
  { id: 'pitch', label: 'Pitch', keyHint: '2' },
  { id: 'upper', label: 'Upper Seat', keyHint: '3' },
];

export function Phase1Hud() {
  const inspectView = useSeatDropStore((s) => s.inspectView);
  const jumpToInspectView = useSeatDropStore((s) => s.jumpToInspectView);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const toggleQualityMode = useSeatDropStore((s) => s.toggleQualityMode);
  const bloomEnabled = useSeatDropStore((s) => s.bloomEnabled);
  const beamsEnabled = useSeatDropStore((s) => s.beamsEnabled);
  const setBloomEnabled = useSeatDropStore((s) => s.setBloomEnabled);
  const setBeamsEnabled = useSeatDropStore((s) => s.setBeamsEnabled);
  const showDevStats = useSeatDropStore((s) => s.showDevStats);
  const toggleDevStats = useSeatDropStore((s) => s.toggleDevStats);
  const restartBench = useSeatDropStore((s) => s.restartBench);
  const perfStats = useSeatDropStore((s) => s.perfStats);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Brand Badge */}
        <div className="pointer-events-auto glass-card rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-1 max-w-[54vw] sm:max-w-none">
          <div className="flex flex-col items-start sm:flex-row sm:items-center gap-1 sm:gap-2">
            <span className="font-display-tight text-2xl sm:text-3xl leading-none text-ink">
              {MATCH.brand}
            </span>
            <span className="sticker-badge bg-lime text-void text-[9px] sm:text-[10px] whitespace-nowrap">
              <span className="sm:hidden">P1 • INSPECT</span>
              <span className="hidden sm:inline">{COPY.phaseNote}</span>
            </span>
          </div>
          <div className="text-[10px] sm:text-xs font-mono text-muted tracking-wider">
            <span className="text-violet-bright font-semibold">{MATCH.home.name}</span>
            <span className="mx-1.5 text-pink">VS</span>
            <span className="text-cyan font-semibold">{MATCH.away.name}</span>
            <span className="hidden sm:inline"> • {MATCH.venue}</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleQualityMode}
              className={`glass-card rounded-full px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition hover:scale-[1.03] active:scale-[0.97] ${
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
              className={`glass-card rounded-full px-2.5 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition hover:scale-[1.03] ${
                showDevStats ? 'text-cyan border-cyan/40' : 'text-muted'
              }`}
              title="Toggle dev stats overlay (D)"
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stats</span>
            </button>
          </div>

          {/* Dev Stats Overlay (FPS, Draw Calls, Triangles, Seats) */}
          {showDevStats && (
            <div
              data-testid="dev-stats"
              className="glass-card rounded-2xl px-3 py-2 font-mono text-[10px] sm:text-[11px] leading-snug text-ink min-w-[168px] sm:min-w-[196px]"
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

      {/* Bottom Controls: Inspect Views + FX Toggles */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        {/* Inspect Camera Presets */}
        <div className="pointer-events-auto glass-card rounded-2xl p-1.5 flex items-center gap-1 w-fit max-w-full">
          <span className="hidden md:flex items-center gap-1 px-2 text-[10px] font-mono uppercase tracking-wider text-muted">
            <Eye className="w-3 h-3" /> View
          </span>
          {VIEWS.map((v) => {
            const active = inspectView === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => jumpToInspectView(v.id)}
                className={`px-3 py-2 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition whitespace-nowrap ${
                  active
                    ? 'bg-lime text-void shadow-[0_0_16px_rgba(198,255,0,0.45)]'
                    : 'text-ink/85 hover:bg-white/10'
                }`}
              >
                <span className="hidden sm:inline opacity-60 mr-1">{v.keyHint}</span>
                {v.label}
              </button>
            );
          })}
        </div>

        {/* FX Benchmark Toggles (Bloom + Light Beams) */}
        <div className="pointer-events-auto glass-card rounded-2xl p-1.5 flex items-center gap-1 w-fit">
          <button
            type="button"
            disabled={qualityMode === 'low'}
            onClick={() => setBloomEnabled(!bloomEnabled)}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed ${
              bloomEnabled && qualityMode === 'high'
                ? 'bg-violet text-ink shadow-[0_0_14px_rgba(139,92,246,0.5)]'
                : 'text-muted hover:bg-white/10'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Bloom {bloomEnabled && qualityMode === 'high' ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setBeamsEnabled(!beamsEnabled)}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition ${
              beamsEnabled
                ? 'bg-pink text-ink shadow-[0_0_14px_rgba(255,46,147,0.5)]'
                : 'text-muted hover:bg-white/10'
            }`}
          >
            <SunMedium className="w-3 h-3" />
            <span>Beams {beamsEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
