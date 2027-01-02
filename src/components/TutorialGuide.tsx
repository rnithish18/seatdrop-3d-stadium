import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, HelpCircle, Play, X } from 'lucide-react';
import { getSeatDataset } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';

function PulseMascot({ mood = 'happy' }: { mood?: 'happy' | 'hype' | 'guide' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 sd-mascot-bob"
      aria-hidden="true"
    >
      {/* Headset arch */}
      <path d="M14 30 C14 14, 50 14, 50 30" fill="none" stroke="#22D3EE" strokeWidth="4" strokeLinecap="round" />
      <rect x="8" y="26" width="8" height="14" rx="4" fill="#FF2E93" />
      <rect x="48" y="26" width="8" height="14" rx="4" fill="#FF2E93" />
      {/* Ticket-bot head */}
      <rect x="15" y="18" width="34" height="32" rx="10" fill="#18122E" stroke="#C6FF00" strokeWidth="2.5" />
      {/* Visor */}
      <rect x="20" y="26" width="24" height="12" rx="5" fill="#07060D" />
      {/* Expressive neon eyes */}
      <circle cx="27" cy="32" r={mood === 'hype' ? 3.2 : 2.6} fill="#C6FF00" />
      <circle cx="37" cy="32" r={mood === 'hype' ? 3.2 : 2.6} fill="#C6FF00" />
      {/* Smile */}
      <path
        d={mood === 'guide' ? 'M27 43 L37 43' : 'M26 42 Q32 46 38 42'}
        fill="none"
        stroke="#22D3EE"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Antenna spark */}
      <line x1="32" y1="10" x2="32" y2="18" stroke="#C6FF00" strokeWidth="2" />
      <circle cx="32" cy="8" r="3" fill="#FF2E93" />
    </svg>
  );
}

const TOUR_STEPS: Array<{
  title: string;
  caption: string;
  tip: string;
  mood: 'happy' | 'hype' | 'guide';
}> = [
  {
    title: 'Welcome to SEATDROP!',
    caption: 'I’m PULSE. Your matchday co-pilot! Tap Mute anytime at the top-right to toggle Web Audio synth effects.',
    tip: '1/6 • Sound & Replay Intro',
    mood: 'happy',
  },
  {
    title: '3 Modes, 9 Venues',
    caption: 'Jump between Football, Cricket & Live Shows across Indian cities. All teams & artists are fictional; venues are inspired by, not official.',
    tip: '2/6 • Mode Switcher',
    mood: 'hype',
  },
  {
    title: 'Drill Down to Your Seat',
    caption: 'Pick stand → block → row → seat to see exact INR price and open/sold status (uses a fixed seed so shared links always match!).',
    tip: '3/6 • Exact Seat Picking',
    mood: 'guide',
  },
  {
    title: 'Preview the Real Seat View',
    caption: 'Step inside your seat and look around by dragging, touching, or pressing Arrow/WASD keys. In 2D Mode, it uses a live Canvas 2D perspective view.',
    tip: '4/6 • Seat POV',
    mood: 'hype',
  },
  {
    title: 'Squad Mode & Share Links',
    caption: 'Grab 2–8 side-by-side seats in one row (never crosses an aisle), split the INR fare, and copy a link that works in both 2D & 3D!',
    tip: '5/6 • Squad Drop',
    mood: 'happy',
  },
  {
    title: 'Drop Your DEMO Ticket',
    caption: 'Get a holographic DEMO ticket with your real seat snapshot, a DEMO QR code, and downloadable 1080×1920 story & poster PNGs. No real payments!',
    tip: '6/6 • Ticket & PNG Exports',
    mood: 'hype',
  },
];

interface GuideItem {
  id: string;
  group: string;
  name: string;
  desc: string;
  simulated?: boolean;
  needs3d?: boolean;
  action: () => void;
}

export function TutorialGuide() {
  const open = useSeatDropStore((s) => s.tutorialOpen);
  const tab = useSeatDropStore((s) => s.tutorialTab);
  const setOpen = useSeatDropStore((s) => s.setTutorialOpen);
  const setTab = useSeatDropStore((s) => s.setTutorialTab);
  const renderMode = useSeatDropStore((s) => s.renderMode);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const selectVenue = useSeatDropStore((s) => s.selectVenue);
  const playIntro = useSeatDropStore((s) => s.playIntro);
  const setExploreModalOpen = useSeatDropStore((s) => s.setExploreModalOpen);
  const setTimeOfDay = useSeatDropStore((s) => s.setTimeOfDay);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const setActiveDrawer = useSeatDropStore((s) => s.setActiveDrawer);
  const toggleGoalMode = useSeatDropStore((s) => s.toggleGoalMode);
  const setSmartDrawerOpen = useSeatDropStore((s) => s.setSmartDrawerOpen);
  const setFunDrawerOpen = useSeatDropStore((s) => s.setFunDrawerOpen);
  const setMatchdayDrawerOpen = useSeatDropStore((s) => s.setMatchdayDrawerOpen);
  const setGodModeOpen = useSeatDropStore((s) => s.setGodModeOpen);
  const setLabsModalOpen = useSeatDropStore((s) => s.setLabsModalOpen);
  const startTour = useSeatDropStore((s) => s.startTour);
  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const selectSeat = useSeatDropStore((s) => s.selectSeat);
  const enterPov = useSeatDropStore((s) => s.enterPov);

  const [stepIdx, setStepIdx] = useState(0);

  // Global '?' shortcut to reopen Tutorial; Esc closes, ArrowRight/Left step through Quick Tour
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '?') {
        e.preventDefault();
        setOpen(true);
        return;
      }
      if (!open) return;
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (tab === 'tour' && e.key === 'ArrowRight') {
        setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      } else if (tab === 'tour' && e.key === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, tab, setOpen]);

  if (!open) return null;

  const is2d = renderMode === '2d';
  const step = TOUR_STEPS[stepIdx];
  const progressPct = Math.round(((stepIdx + 1) / TOUR_STEPS.length) * 100);

  const runAction = (fn: () => void) => {
    stadiumAudio.playUiClick();
    setOpen(false);
    fn();
  };

  const guideItems: GuideItem[] = [
    // Intros
    {
      id: 'intro-main',
      group: 'Intros (Replayable)',
      name: 'Main Arena Intro',
      desc: 'Heartbeat, floodlights, ticket tear, word hits & mode cards.',
      action: () => playIntro('main'),
    },
    {
      id: 'intro-cricket',
      group: 'Intros (Replayable)',
      name: 'Cricket Intro',
      desc: 'Ball arc, SIX burst & bat crack SFX ("NIGHT MATCH. LOUD.").',
      action: () => playIntro('cricket'),
    },
    {
      id: 'intro-football',
      group: 'Intros (Replayable)',
      name: 'Football Intro',
      desc: 'Goal net ripple, whistle SFX & dive ("GAME ON.").',
      action: () => playIntro('football'),
    },
    {
      id: 'intro-show',
      group: 'Intros (Replayable)',
      name: 'Live Shows Intro',
      desc: 'Blackout 3-2-1 countdown, bass drop & lasers ("DROP IS LIVE.").',
      action: () => playIntro('show'),
    },
    // Core booking
    {
      id: 'modes',
      group: 'Core Booking',
      name: 'Modes & India Venues',
      desc: 'Browse Football, Cricket & Live Shows by city and language.',
      simulated: true,
      action: () => setExploreModalOpen(true),
    },
    {
      id: 'seat-pick',
      group: 'Core Booking',
      name: 'Pick Seat & View',
      desc: 'Jump to a great lower-bowl sample seat with price & status.',
      action: () => {
        const ds = getSeatDataset();
        selectSeat(ds.sampleUpperSeatIndex);
        if (!is2d && activeMode === 'football') enterPov(ds.sampleUpperSeatIndex);
      },
    },
    {
      id: 'squad',
      group: 'Core Booking',
      name: 'Squad Mode & Share Link',
      desc: 'Pick 2–8 side-by-side seats in one row with INR split & URL.',
      action: () => {
        if (activeMode !== 'football') selectVenue('pulse-arena');
        if (!is2d) setActiveDrawer('squad');
      },
    },
    {
      id: 'ticket',
      group: 'Core Booking',
      name: 'DEMO Ticket & PNG Cards',
      desc: 'Holographic stub, DEMO QR code & 1080×1920 story/poster PNGs.',
      simulated: true,
      action: () => openTicketModal('drops'),
    },
    {
      id: 'lighting',
      group: 'Core Booking',
      name: 'Day / Golden / Night',
      desc: 'Cycle stadium sky & lighting palette instantly.',
      action: () =>
        setTimeOfDay(timeOfDay === 'night' ? 'golden' : timeOfDay === 'golden' ? 'day' : 'night'),
    },
    // 3D Features
    {
      id: 'vibe',
      group: '3D Experience',
      name: 'Vibe Meter & Find My Vibe',
      desc: 'Hype, Chill, Photos & Budget ratings per block.',
      simulated: true,
      needs3d: true,
      action: () => setActiveDrawer('vibe'),
    },
    {
      id: 'goal',
      group: '3D Experience',
      name: 'Goal Mode & Light Show',
      desc: 'Flashlights, confetti, horn/roar & pitch shockwave.',
      simulated: true,
      needs3d: true,
      action: () => {
        if (activeMode !== 'football') selectVenue('pulse-arena');
        toggleGoalMode();
      },
    },
    {
      id: 'smart',
      group: '3D Experience',
      name: 'Smart Search & Heatmap',
      desc: 'Rule-based AI Bestie, voice/typed search, heatmap & compare.',
      simulated: true,
      needs3d: true,
      action: () => setSmartDrawerOpen(true),
    },
    {
      id: 'fun',
      group: '3D Experience',
      name: 'Atmosphere, Weather & Avatar',
      desc: 'Rain/mist/haze, fireworks, passport, badges & chants.',
      simulated: true,
      needs3d: true,
      action: () => setFunDrawerOpen(true),
    },
    {
      id: 'twin',
      group: '3D Experience',
      name: 'Matchday Digital Twin',
      desc: 'Gates, food, merch, parking & accessible route previews.',
      simulated: true,
      needs3d: true,
      action: () => setMatchdayDrawerOpen(true),
    },
    {
      id: 'god',
      group: '3D Experience',
      name: 'God Mode & Drone Camera',
      desc: 'One deck for mood, weather, cameras, entrance & free-flight.',
      simulated: true,
      needs3d: true,
      action: () => setGodModeOpen(true),
    },
    {
      id: 'labs',
      group: '3D Experience',
      name: 'Labs: VR, AR Portal & Fan Wall',
      desc: 'WebXR VR preview, AR portal & local preset reactions.',
      simulated: true,
      needs3d: true,
      action: () => setLabsModalOpen(true),
    },
    {
      id: 'autotour',
      group: '3D Experience',
      name: 'Auto-Tour Demo Reel',
      desc: 'Cinematic camera tour around the 3D bowl (stops anytime).',
      needs3d: true,
      action: () => startTour(),
    },
  ];

  const groups = Array.from(new Set(guideItems.map((g) => g.group)));

  return (
    <div
      role="dialog"
      aria-label="SEATDROP Tutorial and Feature Guide"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-void/90 overflow-y-auto"
    >
      <div className="glass-card rounded-3xl border-lime/45 max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Top bar */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <PulseMascot mood={tab === 'tour' ? step.mood : 'guide'} />
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="sticker-badge bg-lime text-void text-[9px]">PULSE GUIDE</span>
                {is2d && (
                  <span className="sticker-badge bg-cyan text-void text-[9px]">2D MODE</span>
                )}
              </div>
              <h2 className="font-display-tight text-2xl sm:text-3xl text-ink leading-none mt-1">
                {tab === 'tour' ? '30-SECOND TOUR' : 'FEATURE GUIDE'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close tutorial"
            className="text-muted hover:text-ink p-1.5 rounded-xl bg-white/5 hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="px-4 sm:px-5 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stadiumAudio.playUiClick();
              setTab('tour');
            }}
            className={`flex-1 rounded-xl py-2 text-[11px] font-mono font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer border transition ${
              tab === 'tour'
                ? 'bg-lime text-void border-lime'
                : 'bg-white/5 border-white/10 text-muted hover:text-ink'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Quick Tour</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stadiumAudio.playUiClick();
              setTab('guide');
            }}
            className={`flex-1 rounded-xl py-2 text-[11px] font-mono font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer border transition ${
              tab === 'guide'
                ? 'bg-cyan text-void border-cyan'
                : 'bg-white/5 border-white/10 text-muted hover:text-ink'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Feature Guide</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto chip-scroll flex-1">
          {tab === 'tour' ? (
            <div className="flex flex-col gap-4">
              {/* Progress bar */}
              <div>
                <div className="flex justify-between text-[10px] font-mono text-muted mb-1">
                  <span>{step.tip}</span>
                  <span className="text-lime font-bold tabular-nums">{progressPct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet via-cyan to-lime transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-black/50 border border-white/12 p-4 sm:p-5 flex flex-col gap-2">
                <h3 className="font-display-tight text-3xl text-ink leading-none">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-ink/90 leading-relaxed">
                  {step.caption}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-mono text-muted hover:text-pink uppercase cursor-pointer"
                >
                  Skip
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35 px-3.5 py-2 text-[11px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  {stepIdx < TOUR_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setStepIdx((i) => i + 1)}
                      className="rounded-full bg-lime text-void hover:brightness-110 px-4 py-2 text-[11px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setTab('guide')}
                      className="rounded-full bg-cyan text-void hover:brightness-110 px-4 py-2 text-[11px] font-mono font-bold uppercase cursor-pointer transition"
                    >
                      Open Feature Guide
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {groups.map((grp) => (
                <div key={grp} className="flex flex-col gap-2">
                  <h3 className="text-[10px] font-mono font-bold uppercase tracking-wider text-lime">
                    {grp}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {guideItems
                      .filter((it) => it.group === grp)
                      .map((it) => {
                        const locked = is2d && it.needs3d;
                        return (
                          <div
                            key={it.id}
                            className={`rounded-2xl border p-3 flex flex-col gap-1.5 ${
                              locked
                                ? 'bg-white/[0.02] border-white/10 opacity-75'
                                : 'bg-white/[0.04] border-white/12'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-ink leading-tight">
                                {it.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                                {it.simulated && (
                                  <span className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-300/20 text-amber-200 border border-amber-300/35">
                                    Simulated
                                  </span>
                                )}
                                {locked && (
                                  <span className="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-pink/20 text-pink border border-pink/40">
                                    Needs 3D
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-[10px] font-sans text-muted leading-snug">
                              {it.desc}
                            </p>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => runAction(it.action)}
                              className="mt-auto self-start rounded-full bg-white/10 hover:bg-lime hover:text-void disabled:opacity-40 disabled:hover:bg-white/10 disabled:hover:text-ink px-2.5 py-1 text-[9px] font-mono font-bold uppercase flex items-center gap-1 cursor-pointer transition"
                            >
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>{locked ? 'Needs 3D' : 'Show me'}</span>
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
