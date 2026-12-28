import { useState } from 'react';
import { Eye, Sparkles, X } from 'lucide-react';
import { formatInr, getSeatDataset } from '../data/seats';
import {
  VIBE_META,
  findMyVibeSeats,
  getFanPersonality,
  getSectionVibe,
  type QuizAnswers,
  type VibeMetric,
  type VibeRecommendation,
} from '../data/vibes';
import { useSeatDropStore } from '../store/useSeatDropStore';

const METRICS: VibeMetric[] = ['hype', 'chill', 'photos', 'budget'];

export function VibePanel() {
  const activeDrawer = useSeatDropStore((s) => s.activeDrawer);
  const setActiveDrawer = useSeatDropStore((s) => s.setActiveDrawer);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const hoveredSectionKey = useSeatDropStore((s) => s.hoveredSectionKey);
  const vibeTint = useSeatDropStore((s) => s.vibeTint);
  const setVibeTint = useSeatDropStore((s) => s.setVibeTint);
  const selectSeat = useSeatDropStore((s) => s.selectSeat);
  const enterPov = useSeatDropStore((s) => s.enterPov);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const hasBreadcrumb = drillLevel !== 'bowl' && drillLevel !== 'intro';

  const [tab, setTab] = useState<'meter' | 'quiz'>('meter');
  const [answers, setAnswers] = useState<QuizAnswers>({
    energy: 'balanced',
    priority: 'photos',
    height: 'mid',
  });
  const [recs, setRecs] = useState<VibeRecommendation[] | null>(null);
  const personality = getFanPersonality(answers);
  const updateFanProfile = useSeatDropStore((s) => s.updateFanProfile);

  if (activeDrawer !== 'vibe') return null;

  const focusKey = hoveredSectionKey ?? activeSectionKey ?? 'S04-T2';
  const focusSec = getSeatDataset().sectionMap.get(focusKey);
  const vibe = getSectionVibe(focusKey);

  const runQuiz = () => {
    setRecs(findMyVibeSeats(answers));
    updateFanProfile({ vibe: personality.profileVibe });
  };

  return (
    <aside
      aria-label="Vibe Meter and Find my vibe"
      className={`pointer-events-auto fixed bottom-16 sm:bottom-auto ${
        hasBreadcrumb ? 'sm:top-40' : 'sm:top-32'
      } left-3 right-3 sm:right-auto z-30 glass-card rounded-2xl p-3.5 max-w-[360px] mx-auto sm:mx-0 max-h-[60vh] overflow-y-auto chip-scroll border-violet/45 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-lime" />
          <span className="font-display-tight text-xl text-ink leading-none">
            VIBE CHECK
          </span>
        </div>
        <button
          type="button"
          onClick={() => setActiveDrawer('none')}
          className="text-muted hover:text-ink p-1 cursor-pointer"
          aria-label="Close Vibe panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode tabs */}
      <div className="grid grid-cols-2 gap-1 bg-white/5 rounded-xl p-1 mb-3">
        <button
          type="button"
          onClick={() => setTab('meter')}
          className={`rounded-lg py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
            tab === 'meter' ? 'bg-violet text-ink' : 'text-muted hover:text-ink'
          }`}
        >
          Vibe Meter
        </button>
        <button
          type="button"
          onClick={() => setTab('quiz')}
          className={`rounded-lg py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
            tab === 'quiz' ? 'bg-lime text-void' : 'text-muted hover:text-ink'
          }`}
        >
          Find My Vibe
        </button>
      </div>

      {tab === 'meter' ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-display-tight text-lg text-ink leading-none">
                {focusKey} {focusSec ? `• ${focusSec.tierName}` : ''}
              </div>
              <div className="text-[10px] font-mono text-muted mt-0.5">
                {focusSec ? `${focusSec.available} open • ${formatInr(focusSec.minPrice)}+` : ''}
              </div>
            </div>
            <span
              className="sticker-badge text-[9px] text-void"
              style={{ backgroundColor: vibe.tagColor }}
            >
              {vibe.tag}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {METRICS.map((m) => {
              const meta = VIBE_META[m];
              const score = vibe[m];
              return (
                <div key={m} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[10px] font-mono uppercase">
                    <span className="text-ink/90">{meta.label}</span>
                    <span className="font-bold tabular-nums" style={{ color: meta.color }}>
                      {score}/100
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${score}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-white/10 pt-2.5">
            <div className="text-[9px] font-mono uppercase tracking-wider text-muted mb-1.5">
              3D Bowl Vibe Tint (estimated zone scores)
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setVibeTint(null)}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  vibeTint === null ? 'bg-ink text-void' : 'bg-white/5 text-muted hover:text-ink'
                }`}
              >
                Off
              </button>
              {METRICS.map((m) => {
                const active = vibeTint === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setVibeTint(active ? null : m)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                      active ? 'text-void' : 'bg-white/5 text-ink/80 hover:bg-white/15'
                    }`}
                    style={active ? { backgroundColor: VIBE_META[m].color } : undefined}
                  >
                    {VIBE_META[m].short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase text-muted">1. Crowd energy?</span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['feral', 'Loud'],
                  ['balanced', 'Balanced'],
                  ['chill', 'Chill'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, energy: val }))}
                  className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                    answers.energy === val
                      ? 'bg-pink text-ink'
                      : 'bg-white/5 text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase text-muted">2. Main priority?</span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['view', 'Sightline'],
                  ['photos', 'Photos'],
                  ['budget', 'Budget'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, priority: val }))}
                  className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                    answers.priority === val
                      ? 'bg-lime text-void'
                      : 'bg-white/5 text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase text-muted">3. Elevation?</span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['low', 'Lower'],
                  ['mid', 'Club T2'],
                  ['high', 'Upper'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, height: val }))}
                  className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                    answers.height === val
                      ? 'bg-cyan text-void'
                      : 'bg-white/5 text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={runQuiz}
            className="w-full rounded-xl bg-gradient-to-r from-violet via-pink to-lime text-void font-mono text-[11px] font-bold uppercase tracking-wider py-2 cursor-pointer hover:brightness-110 transition"
          >
            Suggest 3 seats
          </button>

          {recs && (
            <div className="flex flex-col gap-1.5 pt-1 border-t border-white/10">
              <div
                className="rounded-xl px-2.5 py-2 border border-white/15 bg-white/5 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[8px] font-mono uppercase text-muted">Fan Personality</div>
                  <div className="font-display-tight text-lg leading-none" style={{ color: personality.color }}>
                    {personality.title}
                  </div>
                  <div className="text-[9px] font-mono text-ink/80">{personality.tagline}</div>
                </div>
                <span className="sticker-badge text-void text-[8px] shrink-0" style={{ backgroundColor: personality.color }}>
                  SAVED
                </span>
              </div>
              {recs.map((rec, i) => (
                <div
                  key={rec.seat.id}
                  className="rounded-xl bg-white/5 border border-white/10 p-2 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => selectSeat(rec.seat.globalIndex)}
                    className="text-left min-w-0 cursor-pointer flex-1"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-lime">
                        #{i + 1}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-ink truncate">
                        {rec.seat.blockCode} • R{rec.seat.row} • S{rec.seat.number}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-muted">
                      {formatInr(rec.seat.priceInr)} • {rec.matchScore}% match • {rec.blurb}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => enterPov(rec.seat.globalIndex)}
                    className="rounded-lg bg-lime/15 hover:bg-lime text-lime hover:text-void p-2 cursor-pointer transition shrink-0"
                    title="Jump to 360° Seat POV"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
