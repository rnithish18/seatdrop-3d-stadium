import { useEffect, useState } from 'react';
import {
  Award,
  CloudRain,
  Flame,
  Palette,
  Play,
  Rocket,
  Sparkles,
  Square,
  Trophy,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  BADGE_DEFS,
  CHANTS_BY_MODE,
  DEMO_LEADERBOARD_PEERS,
  LINEUPS_BY_MODE,
  PASSPORT_VENUES,
  SIMULATED_EVENTS_BY_MODE,
  THEME_PALETTES,
  type ThemePresetId,
  type WeatherPreset,
} from '../data/atmosphere';
import { useSeatDropStore, type FunTab } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';

const TABS: Array<{ id: FunTab; label: string; Icon: typeof Sparkles }> = [
  { id: 'fx', label: 'FX', Icon: Flame },
  { id: 'passport', label: 'XP', Icon: Award },
  { id: 'lineup', label: 'Lineup', Icon: Users },
  { id: 'director', label: 'Cam', Icon: Video },
  { id: 'theme', label: 'Theme', Icon: Palette },
];

const WEATHERS: Array<{ id: WeatherPreset; label: string }> = [
  { id: 'clear', label: 'Clear' },
  { id: 'rain', label: 'Rain' },
  { id: 'mist', label: 'Mist' },
  { id: 'haze', label: 'Haze' },
];

const JERSEY_COLORS = ['#8B5CF6', '#FF2E93', '#22D3EE', '#C6FF00', '#F59E0B', '#EF4444'];
const THEME_IDS: ThemePresetId[] = ['cyber', 'solar', 'ice', 'sunset'];

function AvatarPreview({
  jersey,
  accent,
  headwear,
  accessory,
}: {
  jersey: string;
  accent: string;
  headwear: 'none' | 'cap' | 'crown' | 'bandana';
  accessory: 'none' | 'shades' | 'mic';
}) {
  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16 rounded-2xl bg-void-elev border border-white/15 shrink-0">
      {/* Shoulders / Jersey */}
      <path d="M14 78 Q40 48 66 78 Z" fill={jersey} />
      <path d="M30 62 L40 72 L50 62" fill="none" stroke={accent} strokeWidth="3.5" />
      {/* Head */}
      <circle cx="40" cy="36" r="15" fill="#F1C27D" />
      {/* Headwear */}
      {headwear === 'cap' && (
        <>
          <path d="M24 31 A16 14 0 0 1 56 31 Z" fill={jersey} />
          <rect x="24" y="29" width="38" height="4.5" rx="2" fill={accent} />
        </>
      )}
      {headwear === 'crown' && (
        <path d="M26 24 L30 13 L40 21 L50 13 L54 24 Z" fill="#FACC15" stroke="#07060D" strokeWidth="1.5" />
      )}
      {headwear === 'bandana' && (
        <rect x="25" y="24" width="30" height="6" rx="2" fill={accent} />
      )}
      {/* Eyes / Shades */}
      {accessory === 'shades' ? (
        <>
          <rect x="29" y="33" width="9.5" height="6" rx="1.5" fill="#07060D" />
          <rect x="41.5" y="33" width="9.5" height="6" rx="1.5" fill="#07060D" />
          <line x1="38.5" y1="35.5" x2="41.5" y2="35.5" stroke={accent} strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="34" cy="36" r="2" fill="#07060D" />
          <circle cx="46" cy="36" r="2" fill="#07060D" />
        </>
      )}
      {accessory === 'mic' && (
        <path d="M51 39 Q48 45 41 45" fill="none" stroke={accent} strokeWidth="2.2" />
      )}
    </svg>
  );
}

export function FunDrawer() {
  const open = useSeatDropStore((s) => s.funDrawerOpen);
  const setOpen = useSeatDropStore((s) => s.setFunDrawerOpen);
  const tab = useSeatDropStore((s) => s.funTab);
  const setTab = useSeatDropStore((s) => s.setFunTab);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const weatherPreset = useSeatDropStore((s) => s.weatherPreset);
  const setWeatherPreset = useSeatDropStore((s) => s.setWeatherPreset);
  const fireworksActive = useSeatDropStore((s) => s.fireworksActive);
  const toggleFireworks = useSeatDropStore((s) => s.toggleFireworks);
  const playerHologramsActive = useSeatDropStore((s) => s.playerHologramsActive);
  const togglePlayerHolograms = useSeatDropStore((s) => s.togglePlayerHolograms);
  const crowdEnergy = useSeatDropStore((s) => s.crowdEnergy);
  const activeChantLabel = useSeatDropStore((s) => s.activeChantLabel);
  const triggerChant = useSeatDropStore((s) => s.triggerChant);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const startSpaceDive = useSeatDropStore((s) => s.startSpaceDive);
  const directorActive = useSeatDropStore((s) => s.directorActive);
  const directorShotLabel = useSeatDropStore((s) => s.directorShotLabel);
  const toggleDirector = useSeatDropStore((s) => s.toggleDirector);
  const funProgress = useSeatDropStore((s) => s.funProgress);
  const setThemePreset = useSeatDropStore((s) => s.setThemePreset);
  const updateAvatar = useSeatDropStore((s) => s.updateAvatar);
  const indiaPrideActive = useSeatDropStore((s) => s.indiaPrideActive);
  const toggleIndiaPride = useSeatDropStore((s) => s.toggleIndiaPride);
  const festivalFusionActive = useSeatDropStore((s) => s.festivalFusionActive);
  const toggleFestivalFusion = useSeatDropStore((s) => s.toggleFestivalFusion);
  const xrayMode = useSeatDropStore((s) => s.xrayMode);
  const toggleXrayMode = useSeatDropStore((s) => s.toggleXrayMode);
  const dreamArenaName = useSeatDropStore((s) => s.dreamArenaName);
  const setDreamArenaName = useSeatDropStore((s) => s.setDreamArenaName);
  const fanName = useSeatDropStore((s) => s.fanProfile.name);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);

  const [feedIdx, setFeedIdx] = useState(0);
  const events = SIMULATED_EVENTS_BY_MODE[activeMode];

  useEffect(() => {
    if (!open || tab !== 'fx') return;
    const id = window.setInterval(() => {
      setFeedIdx((i) => (i + 1) % events.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [open, tab, events.length]);

  if (!open) return null;

  const hasBreadcrumb = drillLevel !== 'bowl' && drillLevel !== 'intro';
  const chants = CHANTS_BY_MODE[activeMode];
  const lineup = LINEUPS_BY_MODE[activeMode];

  const leaderboard = [
    ...DEMO_LEADERBOARD_PEERS.map((p) => ({ name: p.name, xp: p.xp, isYou: false })),
    { name: `${fanName} (You)`, xp: funProgress.xp, isYou: true },
  ].sort((a, b) => b.xp - a.xp);

  return (
    <aside
      aria-label="Fun, Atmosphere and Rewards"
      className={`pointer-events-auto fixed bottom-16 sm:bottom-auto ${
        hasBreadcrumb ? 'sm:top-40' : 'sm:top-32'
      } left-3 right-3 sm:right-auto z-30 glass-card rounded-2xl p-3 max-w-[372px] mx-auto sm:mx-0 max-h-[calc(100vh-195px)] overflow-y-auto chip-scroll border-pink/45 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-pink" />
          <span className="font-display-tight text-xl text-ink leading-none">
            ATMOSPHERE & XP
          </span>
          <span className="sticker-badge bg-pink text-ink text-[8px]">DEMO</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted hover:text-ink p-1 cursor-pointer"
          aria-label="Close Fun drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-5 gap-1 bg-white/5 rounded-xl p-1 mb-2.5">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg py-1.5 flex flex-col items-center gap-0.5 text-[9px] font-mono font-bold uppercase cursor-pointer transition ${
              tab === id ? 'bg-pink text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            <Icon className="w-3 h-3" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* FX TAB */}
      {tab === 'fx' && (
        <div className="flex flex-col gap-2.5">
          {/* Crowd Energy Meter */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
            <div className="flex justify-between items-center text-[10px] font-mono mb-1">
              <span className="text-muted uppercase">Crowd Energy Meter</span>
              <span className="text-lime font-bold tabular-nums">{crowdEnergy}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet via-pink to-lime transition-all duration-300"
                style={{ width: `${crowdEnergy}%` }}
              />
            </div>
            {activeChantLabel && (
              <div className="text-[9px] font-mono text-cyan mt-1">Chant live: {activeChantLabel}</div>
            )}
          </div>

          {/* Space-to-Stadium Dive */}
          <button
            type="button"
            onClick={startSpaceDive}
            className="w-full rounded-xl bg-gradient-to-r from-violet via-pink to-cyan text-void font-mono text-[10px] font-bold uppercase tracking-wider py-2 flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Launch Space-to-Stadium Dive</span>
          </button>

          {/* Weather Presets */}
          <div>
            <div className="text-[9px] font-mono uppercase text-muted mb-1 flex items-center gap-1">
              <CloudRain className="w-3 h-3 text-cyan" /> Weather Preset
            </div>
            <div className="grid grid-cols-4 gap-1">
              {WEATHERS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWeatherPreset(w.id)}
                  className={`py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer ${
                    weatherPreset === w.id ? 'bg-cyan text-void' : 'bg-white/5 text-ink/80 hover:bg-white/15'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* Fireworks & Lasers + Player Holograms */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={toggleFireworks}
              className={`py-2 px-2 rounded-xl text-[10px] font-mono font-bold uppercase cursor-pointer border ${
                fireworksActive
                  ? 'bg-pink text-ink border-pink'
                  : 'bg-white/5 text-ink/85 border-white/10 hover:border-pink/50'
              }`}
            >
              {fireworksActive ? 'Pyro ON' : 'Fireworks & Lasers'}
            </button>
            <button
              type="button"
              onClick={togglePlayerHolograms}
              disabled={activeMode !== 'football'}
              className={`py-2 px-2 rounded-xl text-[10px] font-mono font-bold uppercase cursor-pointer border disabled:opacity-40 ${
                playerHologramsActive
                  ? 'bg-violet text-ink border-violet-bright'
                  : 'bg-white/5 text-ink/85 border-white/10 hover:border-violet/50'
              }`}
            >
              {playerHologramsActive ? 'Holograms ON' : 'Player Holograms'}
            </button>
          </div>

          {/* Interactive Crowd Chants */}
          <div>
            <div className="text-[9px] font-mono uppercase text-muted mb-1">
              Crowd Chants (sound {goalSoundEnabled ? 'ON' : 'OFF by default'})
            </div>
            <div className="flex flex-wrap gap-1">
              {chants.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    triggerChant(c.label, c.boost);
                    if (goalSoundEnabled) stadiumAudio.triggerCricketChant(2.6);
                  }}
                  className="px-2 py-1 rounded-full bg-white/10 hover:bg-lime hover:text-void text-[9px] font-mono font-bold cursor-pointer transition"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Simulated Live Events Feed */}
          <div className="rounded-xl bg-void-elev/90 border border-white/10 p-2.5 font-mono">
            <div className="flex items-center justify-between text-[8px] uppercase text-amber-300 mb-1">
              <span>● Simulated Live Feed</span>
              <span>DEMO</span>
            </div>
            <div className="text-[10px] text-ink/95">{events[feedIdx % events.length]}</div>
          </div>
        </div>
      )}

      {/* PASSPORT, BADGES, LEADERBOARD & AVATAR TAB */}
      {tab === 'passport' && (
        <div className="flex flex-col gap-2.5 font-mono text-[10px]">
          {/* Avatar Builder */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center gap-3">
            <AvatarPreview {...funProgress.avatar} />
            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="text-[11px] font-bold text-ink">
                {fanName} • <span className="text-lime">{funProgress.xp} XP</span>
              </div>
              <div className="flex gap-1 flex-wrap">
                {JERSEY_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => updateAvatar({ jersey: col })}
                    className={`w-4 h-4 rounded-full cursor-pointer border ${
                      funProgress.avatar.jersey === col ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: col }}
                    aria-label={`Jersey color ${col}`}
                  />
                ))}
              </div>
              <div className="flex gap-1 flex-wrap">
                {(['none', 'cap', 'crown', 'bandana'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => updateAvatar({ headwear: h })}
                    className={`px-1.5 py-0.5 rounded text-[8px] uppercase cursor-pointer ${
                      funProgress.avatar.headwear === h ? 'bg-lime text-void font-bold' : 'bg-white/10 text-muted'
                    }`}
                  >
                    {h}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateAvatar({ accessory: funProgress.avatar.accessory === 'shades' ? 'mic' : 'shades' })
                  }
                  className="px-1.5 py-0.5 rounded text-[8px] uppercase bg-cyan/20 text-cyan cursor-pointer"
                >
                  {funProgress.avatar.accessory}
                </button>
              </div>
            </div>
          </div>

          {/* Free Stadium Battle Pass (Zero Payments) */}
          <div className="rounded-xl bg-white/5 border border-lime/30 p-2.5">
            <div className="flex items-center justify-between text-[9px] mb-1">
              <span className="font-bold text-lime uppercase">Stadium Battle Pass (Free • No Payments)</span>
              <span className="text-cyan font-bold">
                Lvl {Math.min(5, Math.floor(funProgress.xp / 200) + 1)}/5
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-1">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan via-violet to-lime transition-all"
                style={{ width: `${Math.min(100, (funProgress.xp / 1000) * 100)}%` }}
              />
            </div>
            <div className="text-[8px] text-muted">
              {funProgress.xp}/1000 XP • Earn free rewards by exploring venues, chants, weather & POVs.
            </div>
          </div>

          {/* Fan Passport Stamps */}
          <div>
            <div className="text-[9px] text-muted uppercase mb-1">
              Fan Passport ({funProgress.stamps.length}/{PASSPORT_VENUES.length} local stamps)
            </div>
            <div className="grid grid-cols-2 gap-1">
              {PASSPORT_VENUES.map((v) => {
                const got = funProgress.stamps.includes(v.id);
                return (
                  <div
                    key={v.id}
                    className={`rounded-lg px-2 py-1.5 border text-[9px] ${
                      got
                        ? 'bg-lime/15 border-lime/45 text-lime'
                        : 'bg-white/[0.03] border-white/10 text-muted'
                    }`}
                  >
                    <div className="font-bold truncate">{got ? '✓ ' : ''}{v.label}</div>
                    <div className="text-[8px] opacity-80">{v.city} • {v.mode}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Badges */}
          <div>
            <div className="text-[9px] text-muted uppercase mb-1">
              Achievement Badges ({funProgress.badges.length}/{BADGE_DEFS.length})
            </div>
            <div className="flex flex-wrap gap-1">
              {BADGE_DEFS.map((b) => {
                const got = funProgress.badges.includes(b.id);
                return (
                  <span
                    key={b.id}
                    title={b.desc}
                    className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                      got ? 'text-void' : 'bg-white/5 text-muted/60'
                    }`}
                    style={got ? { backgroundColor: b.color } : undefined}
                  >
                    {b.label}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Local Demo Leaderboard */}
          <div className="rounded-xl bg-void-elev/90 border border-white/10 p-2">
            <div className="flex items-center justify-between text-[9px] text-amber-300 mb-1">
              <span className="flex items-center gap-1 uppercase"><Trophy className="w-3 h-3" /> Local Leaderboard</span>
              <span>DEMO</span>
            </div>
            {leaderboard.map((row, idx) => (
              <div
                key={row.name}
                className={`flex justify-between py-0.5 text-[9px] ${
                  row.isYou ? 'text-lime font-bold' : 'text-ink/80'
                }`}
              >
                <span>#{idx + 1} {row.name}</span>
                <span className="tabular-nums">{row.xp} XP</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LINEUPS / SETLIST TAB */}
      {tab === 'lineup' && (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
          <div className="text-[9px] text-amber-200">{lineup.heading}</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/5 border border-violet/30 p-2">
              <div className="text-[9px] font-bold text-violet-bright mb-1">{lineup.leftTitle}</div>
              <ul className="space-y-0.5 text-[9px] text-ink/90">
                {lineup.left.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-white/5 border border-pink/30 p-2">
              <div className="text-[9px] font-bold text-pink mb-1">{lineup.rightTitle}</div>
              <ul className="space-y-0.5 text-[9px] text-ink/90">
                {lineup.right.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* AI-STYLE CAMERA DIRECTOR TAB */}
      {tab === 'director' && (
        <div className="flex flex-col gap-2.5 font-mono text-[10px]">
          <div className="text-muted">
            Rule-based cinematic shot sequencer (no external AI API). Cycles hero orbits, touchline sweeps, VIP views, and corner drama.
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between">
            <span className="text-muted">Current cue:</span>
            <span className="text-lime font-bold">{directorShotLabel}</span>
          </div>
          <button
            type="button"
            onClick={toggleDirector}
            className={`w-full rounded-xl py-2.5 font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
              directorActive ? 'bg-pink text-ink' : 'bg-lime text-void'
            }`}
          >
            {directorActive ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{directorActive ? 'Stop Camera Director' : 'Start Camera Director'}</span>
          </button>
        </div>
      )}

      {/* THEME CUSTOMIZER TAB */}
      {tab === 'theme' && (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
          <div className="text-muted">Instant accent palette swap (saved locally).</div>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_IDS.map((id) => {
              const p = THEME_PALETTES[id];
              const active = funProgress.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemePreset(id)}
                  className={`rounded-xl p-2.5 border text-left cursor-pointer transition ${
                    active ? 'bg-white/12 border-white' : 'bg-white/5 border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="font-bold text-ink mb-1.5">{p.label}</div>
                  <div className="flex gap-1">
                    {[p.lime, p.pink, p.cyan, p.violet].map((sw) => (
                      <span key={sw} className="w-4 h-4 rounded-full" style={{ backgroundColor: sw }} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
          {/* Theme Customizer + India Pride + Festival Fusion + X-Ray + Dream Stadium */}
          <div className="grid grid-cols-3 gap-1 pt-1 border-t border-white/10">
            <button
              type="button"
              onClick={toggleIndiaPride}
              className={`py-1.5 rounded-lg text-[8px] font-bold uppercase cursor-pointer ${
                indiaPrideActive ? 'bg-gradient-to-r from-[#FF9933] via-white to-[#138808] text-void' : 'bg-white/5 text-ink/85'
              }`}
            >
              India Pride
            </button>
            <button
              type="button"
              onClick={toggleFestivalFusion}
              className={`py-1.5 rounded-lg text-[8px] font-bold uppercase cursor-pointer ${
                festivalFusionActive ? 'bg-amber-300 text-void' : 'bg-white/5 text-ink/85'
              }`}
            >
              Festival
            </button>
            <button
              type="button"
              onClick={toggleXrayMode}
              className={`py-1.5 rounded-lg text-[8px] font-bold uppercase cursor-pointer ${
                xrayMode ? 'bg-cyan text-void' : 'bg-white/5 text-ink/85'
              }`}
            >
              X-Ray Bowl
            </button>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2 space-y-1.5">
            <div className="text-[9px] text-lime uppercase font-bold">Regional Fan Culture (Fictional)</div>
            <div className="grid grid-cols-2 gap-1 text-[8px]">
              <div className="rounded bg-void-elev/80 p-1.5"><span className="text-amber-300 font-bold">Tamil:</span> Marina Whistle Roar</div>
              <div className="rounded bg-void-elev/80 p-1.5"><span className="text-cyan font-bold">Telugu:</span> Deccan Dappu Beat</div>
              <div className="rounded bg-void-elev/80 p-1.5"><span className="text-pink font-bold">Hindi:</span> Dhol & Encore Wave</div>
              <div className="rounded bg-void-elev/80 p-1.5"><span className="text-lime font-bold">Kannada:</span> Namma Blaze Chant</div>
            </div>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2 space-y-1.5">
            <div className="text-[9px] text-cyan uppercase font-bold">Dream Stadium Generator (Local)</div>
            <input
              type="text"
              maxLength={26}
              value={dreamArenaName ?? ''}
              onChange={(e) => setDreamArenaName(e.target.value || null)}
              placeholder="Name your dream arena..."
              className="w-full bg-void-elev border border-white/15 rounded-lg px-2 py-1 text-[10px] text-ink outline-none"
            />
            {dreamArenaName && (
              <div className="text-[8px] text-lime">Custom arena preview active: {dreamArenaName.toUpperCase()}</div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
