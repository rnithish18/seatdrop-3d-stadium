import { useEffect, useState } from 'react';
import { FastForward, Music, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { stadiumAudio } from '../utils/audio';

const MAIN_WORDS = ['YOUR SEAT.', 'YOUR VIEW.', 'YOUR MOMENT.'];

export function EntryGateAndIntros() {
  const gateDismissed = useSeatDropStore((s) => s.gateDismissed);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);
  const introSeq = useSeatDropStore((s) => s.introSeq);
  const renderMode = useSeatDropStore((s) => s.renderMode);
  const introPhaseLabel = useSeatDropStore((s) => s.introPhaseLabel);
  const mainIntroPortalsReady = useSeatDropStore((s) => s.mainIntroPortalsReady);
  const selectIntroPortal = useSeatDropStore((s) => s.selectIntroPortal);
  const goalSoundEnabled = useSeatDropStore((s) => s.goalSoundEnabled);
  const setGoalSoundEnabled = useSeatDropStore((s) => s.setGoalSoundEnabled);
  const dismissGate = useSeatDropStore((s) => s.dismissGate);
  const skipActiveIntro = useSeatDropStore((s) => s.skipActiveIntro);
  const finishIntro = useSeatDropStore((s) => s.finishIntro);
  const selectVenue = useSeatDropStore((s) => s.selectVenue);
  const reducedMotion = useReducedMotion();

  const [mainPhase, setMainPhase] = useState<'heartbeat' | 'lights' | 'ticket' | 'words' | 'modes'>('heartbeat');
  const [litTowers, setLitTowers] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [modeStep, setModeStep] = useState(0);

  // Schedule Main Intro (2D CSS/SVG fallback only — 3D uses CinematicIntros3D!)
  useEffect(() => {
    if (!gateDismissed || activeIntro !== 'main' || renderMode === '3d') return;
    stadiumAudio.stopAll();
    if (reducedMotion) {
      setMainPhase('modes');
      setLitTowers(4);
      setWordCount(3);
      return;
    }

    setMainPhase('heartbeat');
    setLitTowers(0);
    setWordCount(0);

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // 0.0 - 1.6s: Heartbeat
    stadiumAudio.playHeartbeat(1);
    at(880, () => stadiumAudio.playHeartbeat(1.12));

    // 1.6 - 2.8s: Floodlight thuds (4 towers turning ON one by one)
    at(1600, () => {
      setMainPhase('lights');
      setLitTowers(1);
      stadiumAudio.playFloodlightThud(0);
    });
    at(1860, () => {
      setLitTowers(2);
      stadiumAudio.playFloodlightThud(1);
    });
    at(2120, () => {
      setLitTowers(3);
      stadiumAudio.playFloodlightThud(2);
    });
    at(2380, () => {
      setLitTowers(4);
      stadiumAudio.playFloodlightThud(3);
    });

    // 2.8 - 4.1s: Ticket tears open into the stadium
    at(2820, () => {
      setMainPhase('ticket');
      stadiumAudio.playTicketRip();
    });

    // 4.1 - 5.6s: Word-by-word hits
    at(4080, () => {
      setMainPhase('words');
      setWordCount(1);
      stadiumAudio.playWordHit(0);
    });
    at(4580, () => {
      setWordCount(2);
      stadiumAudio.playWordHit(1);
    });
    at(5080, () => {
      setWordCount(3);
      stadiumAudio.playWordHit(2);
    });

    // 5.8s: Crowd roar swell + 3 interactive mode cards (total animation < 8s)
    at(5850, () => {
      setMainPhase('modes');
      stadiumAudio.playCrowdRoar(2.4, 0.45);
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [gateDismissed, activeIntro, introSeq, reducedMotion]);

  // Schedule Mode Intros (2D CSS/SVG fallback only — 3D uses CinematicIntros3D!)
  useEffect(() => {
    if (!gateDismissed || renderMode === '3d') return;
    if (activeIntro !== 'cricket' && activeIntro !== 'football' && activeIntro !== 'show') return;
    stadiumAudio.stopAll();
    setModeStep(0);

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    if (reducedMotion) {
      setModeStep(3);
      at(1800, () => finishIntro());
      return () => timers.forEach((id) => window.clearTimeout(id));
    }

    if (activeIntro === 'cricket') {
      // Cricket (< 5s): ball flies in -> SIX burst -> "NIGHT MATCH. LOUD."
      at(120, () => setModeStep(1));
      at(1050, () => {
        setModeStep(2);
        stadiumAudio.playBatCrack();
      });
      at(1260, () => {
        setModeStep(3);
        stadiumAudio.playCrowdRoar(2.6, 0.55);
      });
      at(4200, () => finishIntro());
    } else if (activeIntro === 'football') {
      // Football (< 5s): ball hits net -> drone dive -> "GAME ON."
      at(120, () => setModeStep(1));
      at(780, () => {
        setModeStep(2);
        stadiumAudio.playGoalNetAndWhistle();
      });
      at(1200, () => {
        setModeStep(3);
        stadiumAudio.playCrowdRoar(2.6, 0.55);
      });
      at(4200, () => finishIntro());
    } else if (activeIntro === 'show') {
      // Live Shows (< 5s): blackout -> 3-2-1 -> lights & lasers -> "DROP IS LIVE."
      setModeStep(3); // 3
      stadiumAudio.playCountdownBeat(3);
      at(800, () => {
        setModeStep(2); // 2
        stadiumAudio.playCountdownBeat(2);
      });
      at(1600, () => {
        setModeStep(1); // 1
        stadiumAudio.playCountdownBeat(1);
      });
      at(2400, () => {
        setModeStep(4); // DROP!
        stadiumAudio.playBassDrop(1.7);
      });
      at(4600, () => finishIntro());
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [gateDismissed, activeIntro, introSeq, reducedMotion, finishIntro]);

  // Esc key skips active intro cleanly with audio fade-out
  useEffect(() => {
    if (!gateDismissed || activeIntro === 'none') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        skipActiveIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gateDismissed, activeIntro, skipActiveIntro]);

  // First screen: TAP TO ENTER ("Sound on" shown by default) + "Enter muted"
  if (!gateDismissed) {
    return (
      <div
        role="dialog"
        aria-label="Enter SEATDROP"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5 bg-void overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 40%, rgba(139,92,246,0.28) 0%, rgba(7,6,13,0) 64%)',
        }}
      >
        <div className="relative flex flex-col items-center gap-4 text-center max-w-md w-full">
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <span className="sticker-badge bg-lime text-void text-[10px]">
              NIGHT MATCH • DEMO
            </span>
            <span className="sticker-badge bg-cyan text-void text-[10px] flex items-center gap-1">
              {goalSoundEnabled ? (
                <>
                  <Volume2 className="w-3 h-3" /> Sound on
                </>
              ) : (
                <>
                  <VolumeX className="w-3 h-3" /> Sound muted
                </>
              )}
            </span>
          </div>

          <h1 className="font-display-tight text-6xl sm:text-8xl text-ink tracking-wide leading-none drop-shadow-[0_0_30px_rgba(139,92,246,0.55)]">
            SEATDROP
          </h1>

          <p className="font-mono text-xs sm:text-sm text-muted tracking-wide max-w-xs">
            Pick your exact seat. Hear the bowl wake up. Drop your ticket.
          </p>

          <button
            type="button"
            onClick={() => dismissGate(true)}
            className="btn-neon-primary mt-2 w-full max-w-xs rounded-full bg-lime text-void hover:brightness-110 py-3.5 px-6 font-display-tight text-2xl sm:text-3xl tracking-wider cursor-pointer transition shadow-[0_0_32px_rgba(198,255,0,0.42)]"
          >
            TAP TO ENTER
          </button>

          <button
            type="button"
            onClick={() => dismissGate(false)}
            className="rounded-full border border-white/20 bg-white/5 hover:bg-white/15 text-ink/85 px-4 py-2 text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition"
          >
            <VolumeX className="w-3.5 h-3.5 text-muted" />
            <span>Enter muted</span>
          </button>

          <p className="text-[10px] font-mono text-muted/80 mt-2">
            Sound is ON by default using Web Audio synth (no copyrighted music). Mute anytime.
          </p>
        </div>
      </div>
    );
  }

  if (activeIntro === 'none') return null;

  const MuteAndSkip = (
    <div className="pointer-events-auto relative z-20 flex items-center gap-2">
      <button
        type="button"
        onClick={() => setGoalSoundEnabled(!goalSoundEnabled)}
        aria-label={goalSoundEnabled ? 'Mute sound' : 'Unmute sound'}
        className="rounded-full border border-white/20 bg-black/70 hover:bg-white/15 text-ink px-3 py-2 text-[10px] font-mono font-bold uppercase flex items-center gap-1.5 cursor-pointer transition"
      >
        {goalSoundEnabled ? (
          <>
            <Volume2 className="w-3.5 h-3.5 text-lime" />
            <span>Mute</span>
          </>
        ) : (
          <>
            <VolumeX className="w-3.5 h-3.5 text-pink" />
            <span>Muted</span>
          </>
        )}
      </button>
      <button
        type="button"
        onClick={skipActiveIntro}
        className="rounded-full border border-lime/50 bg-lime text-void hover:brightness-110 px-4 py-2 text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition"
      >
        <span>Skip</span>
        <FastForward className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  // 3D Mode: keep viewport transparent so live CinematicIntros3D plays unobstructed!
  if (renderMode === '3d') {
    return (
      <div
        role="dialog"
        aria-label={`SEATDROP 3D ${activeIntro} intro`}
        className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-between p-4 sm:p-6"
      >
        <div className="flex items-center justify-between w-full max-w-5xl">
          <span className="sticker-badge bg-pink text-ink text-[9px] sm:text-[10px]">
            {introPhaseLabel || (activeIntro === 'main' ? 'THE DROP' : activeIntro.toUpperCase())}
          </span>
          {MuteAndSkip}
        </div>

        {activeIntro === 'main' && mainIntroPortalsReady ? (
          <div className="pointer-events-auto flex flex-col items-center gap-3 w-full max-w-2xl mb-3">
            <div className="font-mono text-[10px] sm:text-xs text-lime uppercase tracking-[0.2em]">
              Pick a portal to fly in
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full">
              {[
                { id: 'motera-titan-dome' as const, label: 'Cricket', color: '#C6FF00', Icon: Trophy },
                { id: 'pulse-arena' as const, label: 'Football', color: '#8B5CF6', Icon: Sparkles },
                { id: 'pulse-live-amphidome' as const, label: 'Shows', color: '#FF2E93', Icon: Music },
              ].map(({ id, label, color, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    stadiumAudio.playUiClick();
                    selectIntroPortal(id);
                  }}
                  className="rounded-2xl bg-black/75 border hover:brightness-125 px-3 py-2.5 sm:py-3 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition"
                  style={{ borderColor: color }}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                  <span className="font-display-tight text-lg sm:text-2xl text-ink leading-none">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-[10px] font-mono text-ink/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            Press Esc or Skip anytime
          </div>
        )}
      </div>
    );
  }

  // MAIN INTRO (2D Fallback: Heartbeat -> Floodlights -> Ticket tears open -> Word hits -> 3 Mode Cards)
  if (activeIntro === 'main') {
    return (
      <div
        role="dialog"
        aria-label="SEATDROP intro"
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-5 sm:p-8 bg-void overflow-hidden"
        style={{
          backgroundImage:
            mainPhase === 'modes' || mainPhase === 'words'
              ? 'radial-gradient(circle at 50% 42%, rgba(198,255,0,0.18) 0%, rgba(139,92,246,0.2) 38%, rgba(7,6,13,0) 72%)'
              : 'radial-gradient(circle at 50% 50%, rgba(139,92,246,0.18) 0%, rgba(7,6,13,0) 64%)',
        }}
      >
        {/* SVG Floodlight beams turning on sequentially */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 450"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover"
          preserveAspectRatio="none"
        >
          {[
            { d: 'M 40 0 L 290 450 L 90 450 Z', color: '#C6FF00', idx: 1 },
            { d: 'M 250 0 L 420 450 L 220 450 Z', color: '#8B5CF6', idx: 2 },
            { d: 'M 550 0 L 580 450 L 380 450 Z', color: '#22D3EE', idx: 3 },
            { d: 'M 760 0 L 710 450 L 510 450 Z', color: '#FF2E93', idx: 4 },
          ].map((beam) => (
            <path
              key={beam.idx}
              d={beam.d}
              fill={beam.color}
              opacity={litTowers >= beam.idx ? 0.14 : 0}
              style={{ transition: reducedMotion ? 'none' : 'opacity 0.25s ease-out' }}
            />
          ))}
        </svg>

        <div className="relative z-10 flex items-center justify-between w-full max-w-5xl">
          <span className="sticker-badge bg-pink text-ink text-[9px]">
            {mainPhase === 'heartbeat'
              ? 'PULSE RISING'
              : mainPhase === 'lights'
                ? `LIGHTS ${litTowers}/4`
                : mainPhase === 'ticket'
                  ? 'TICKET OPENED'
                  : mainPhase === 'words'
                    ? 'LIVE ARENA'
                    : 'CHOOSE YOUR MODE'}
          </span>
          {MuteAndSkip}
        </div>

        {/* Center Stage */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center max-w-4xl w-full flex-1 px-2">
          {mainPhase === 'heartbeat' && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-pink/80 flex items-center justify-center sd-heartbeat-ring">
                <span className="font-display-tight text-3xl sm:text-4xl text-ink">
                  PULSE
                </span>
              </div>
              <p className="font-mono text-xs text-muted uppercase tracking-[0.22em]">
                Lights coming online…
              </p>
            </div>
          )}

          {mainPhase === 'lights' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className={`w-10 h-10 sm:w-14 sm:h-14 rounded-2xl border-2 flex items-center justify-center font-mono font-bold text-sm transition-opacity ${
                      litTowers >= n
                        ? 'border-lime bg-lime/25 text-lime opacity-100'
                        : 'border-white/15 bg-white/5 text-muted opacity-40'
                    }`}
                  >
                    L{n}
                  </div>
                ))}
              </div>
              <h2 className="font-display-tight text-4xl sm:text-6xl text-ink">
                STADIUM POWER ON
              </h2>
            </div>
          )}

          {mainPhase === 'ticket' && (
            <div className="relative w-72 sm:w-96 h-36 sm:h-44 flex items-center justify-center overflow-visible">
              <div className="sd-ticket-half-l absolute left-0 top-0 bottom-0 w-1/2 rounded-l-2xl border-2 border-r-0 border-lime bg-gradient-to-br from-violet to-void flex items-center justify-center pl-4">
                <span className="font-display-tight text-3xl sm:text-4xl text-ink">SEAT</span>
              </div>
              <div className="sd-ticket-half-r absolute right-0 top-0 bottom-0 w-1/2 rounded-r-2xl border-2 border-l-0 border-dashed border-lime bg-gradient-to-bl from-pink to-void flex items-center justify-center pr-4">
                <span className="font-display-tight text-3xl sm:text-4xl text-lime">DROP</span>
              </div>
            </div>
          )}

          {mainPhase === 'words' && (
            <div className="flex flex-col items-center gap-2 sm:gap-3">
              {MAIN_WORDS.map((line, i) => (
                <div
                  key={line}
                  className={`font-display-tight text-4xl sm:text-7xl leading-none ${
                    i === 2 ? 'text-lime' : i === 1 ? 'text-cyan' : 'text-ink'
                  } ${wordCount > i ? 'sd-word-reveal' : 'opacity-0'}`}
                >
                  {line}
                </div>
              ))}
            </div>
          )}

          {mainPhase === 'modes' && (
            <div className="flex flex-col items-center gap-5 w-full">
              <div>
                <h2 className="font-display-tight text-3xl sm:text-6xl text-ink leading-none">
                  YOUR SEAT. <span className="text-cyan">YOUR VIEW.</span>{' '}
                  <span className="text-lime">YOUR MOMENT.</span>
                </h2>
                <p className="font-mono text-[11px] sm:text-xs text-muted mt-2">
                  Pick a mode to launch its intro & enter the venue
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-3xl">
                {[
                  {
                    id: 'motera-titan-dome' as const,
                    label: 'Cricket',
                    sub: 'Giant oval • Sixes • Chants',
                    accent: '#C6FF00',
                    Icon: Trophy,
                  },
                  {
                    id: 'pulse-arena' as const,
                    label: 'Football',
                    sub: '60,304 seats • Derby • Goal Cam',
                    accent: '#8B5CF6',
                    Icon: Sparkles,
                  },
                  {
                    id: 'pulse-live-amphidome' as const,
                    label: 'Live Shows',
                    sub: 'Stage • Lasers • GA Pit',
                    accent: '#FF2E93',
                    Icon: Music,
                  },
                ].map(({ id, label, sub, accent, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      stadiumAudio.playUiClick();
                      finishIntro();
                      selectVenue(id);
                    }}
                    className="rounded-2xl bg-void-elev border border-white/15 hover:border-lime p-4 sm:p-5 text-left flex sm:flex-col items-center sm:items-start gap-3 cursor-pointer transition"
                  >
                    <span
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-void shrink-0"
                      style={{ backgroundColor: accent }}
                    >
                      <Icon className="w-6 h-6" />
                    </span>
                    <div>
                      <div className="font-display-tight text-2xl sm:text-3xl text-ink leading-none">
                        {label}
                      </div>
                      <div className="text-[10px] font-mono text-muted mt-1">{sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative z-10 text-[10px] font-mono text-muted">
          Fictional venues & teams • Press Esc anytime to skip
        </div>
      </div>
    );
  }

  // CRICKET INTRO (< 5s): ball flies in -> SIX burst -> "NIGHT MATCH. LOUD."
  if (activeIntro === 'cricket') {
    return (
      <div
        role="dialog"
        aria-label="Cricket mode intro"
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-5 sm:p-8 bg-void overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 60%, rgba(198,255,0,0.22) 0%, rgba(7,6,13,0) 65%)',
        }}
      >
        <div className="flex items-center justify-between w-full max-w-4xl">
          <span className="sticker-badge bg-lime text-void text-[9px]">CRICKET • DEMO</span>
          {MuteAndSkip}
        </div>

        <div className="relative flex flex-col items-center justify-center flex-1 text-center w-full">
          {/* SVG Pitch & flying ball */}
          <svg viewBox="0 0 360 180" className="w-64 sm:w-80 h-auto mb-2" aria-hidden="true">
            <ellipse cx="180" cy="145" rx="150" ry="26" fill="#156035" stroke="#C6FF00" strokeOpacity="0.6" strokeWidth="2" />
            <rect x="170" y="128" width="20" height="34" rx="2" fill="#D4B98A" />
            <line x1="176" y1="120" x2="176" y2="132" stroke="#FDE68A" strokeWidth="2" />
            <line x1="180" y1="119" x2="180" y2="132" stroke="#FDE68A" strokeWidth="2" />
            <line x1="184" y1="120" x2="184" y2="132" stroke="#FDE68A" strokeWidth="2" />
          </svg>
          {modeStep >= 1 && !reducedMotion && (
            <div className="sd-cricket-ball absolute w-7 h-7 rounded-full bg-pink border-2 border-white shadow-[0_0_20px_rgba(255,46,147,0.85)]" />
          )}
          {modeStep >= 2 && (
            <div className="sd-six-burst font-display-tight text-7xl sm:text-9xl text-lime leading-none drop-shadow-[0_0_24px_rgba(198,255,0,0.65)]">
              SIX!
            </div>
          )}
          {modeStep >= 3 && (
            <h2 className="sd-intro-title font-display-tight text-3xl sm:text-6xl text-ink mt-2 tracking-wide">
              NIGHT MATCH. <span className="text-lime">LOUD.</span>
            </h2>
          )}
        </div>

        <div className="text-[10px] font-mono text-muted">
          Inspired by major Indian cricket stadiums, not official
        </div>
      </div>
    );
  }

  // FOOTBALL INTRO (< 5s): ball hits net -> drone dive -> "GAME ON."
  if (activeIntro === 'football') {
    return (
      <div
        role="dialog"
        aria-label="Football mode intro"
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-5 sm:p-8 bg-void overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 50%, rgba(139,92,246,0.28) 0%, rgba(7,6,13,0) 65%)',
        }}
      >
        <div className="flex items-center justify-between w-full max-w-4xl">
          <span className="sticker-badge bg-violet text-ink text-[9px]">FOOTBALL • DEMO</span>
          {MuteAndSkip}
        </div>

        <div className="relative flex flex-col items-center justify-center flex-1 text-center w-full">
          <div className="relative">
            <svg viewBox="0 0 320 150" className="w-64 sm:w-80 h-auto" aria-hidden="true">
              <rect x="30" y="20" width="260" height="110" fill="none" stroke="#F8FAFC" strokeWidth="5" />
              {[60, 90, 120, 150, 180, 210, 240, 270].map((x) => (
                <line key={x} x1={x} y1="20" x2={x} y2="130" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
              ))}
              {[45, 70, 95, 115].map((y) => (
                <line key={y} x1="30" y1={y} x2="290" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
              ))}
            </svg>
            {modeStep >= 1 && !reducedMotion && (
              <div className="sd-football-dive absolute left-1/2 top-1/2 -ml-4 -mt-4 w-8 h-8 rounded-full bg-white border-2 border-void" />
            )}
            {modeStep >= 2 && !reducedMotion && (
              <div className="sd-net-ripple absolute left-1/2 top-1/2 -ml-10 -mt-10 w-20 h-20 rounded-full border-4 border-lime" />
            )}
          </div>

          {modeStep >= 3 && (
            <h2 className="sd-intro-title font-display-tight text-5xl sm:text-8xl text-lime mt-3 leading-none drop-shadow-[0_0_24px_rgba(198,255,0,0.5)]">
              GAME ON.
            </h2>
          )}
        </div>

        <div className="text-[10px] font-mono text-muted">
          60,304 seats • Drag or tap to explore
        </div>
      </div>
    );
  }

  // LIVE SHOWS INTRO (< 5s): blackout -> 3-2-1 -> lights & lasers -> "DROP IS LIVE."
  return (
    <div
      role="dialog"
      aria-label="Live Shows mode intro"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-5 sm:p-8 bg-void overflow-hidden"
      style={{
        backgroundImage:
          modeStep === 4
            ? 'radial-gradient(circle at 50% 65%, rgba(255,46,147,0.34) 0%, rgba(34,211,238,0.16) 40%, rgba(7,6,13,0) 74%)'
            : undefined,
      }}
    >
      {/* Sweeping SVG laser cones when DROP hits */}
      {modeStep === 4 && !reducedMotion && (
        <svg
          aria-hidden="true"
          viewBox="0 0 800 450"
          className="pointer-events-none absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
        >
          {[
            { x: 180, color: '#FF2E93' },
            { x: 400, color: '#22D3EE' },
            { x: 620, color: '#C6FF00' },
          ].map((l) => (
            <polygon
              key={l.x}
              points={`${l.x},450 ${l.x - 105},0 ${l.x + 105},0`}
              fill={l.color}
              opacity="0.22"
              className="sd-laser-sweep"
            />
          ))}
        </svg>
      )}

      <div className="relative z-10 flex items-center justify-between w-full max-w-4xl">
        <span className="sticker-badge bg-pink text-ink text-[9px]">LIVE SHOW • DEMO</span>
        {MuteAndSkip}
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center flex-1 text-center">
        {modeStep >= 1 && modeStep <= 3 && (
          <div className="font-display-tight text-[120px] sm:text-[180px] text-cyan leading-none">
            {modeStep}
          </div>
        )}
        {modeStep === 4 && (
          <>
            <span className="sticker-badge bg-lime text-void text-xs mb-3">
              STAGE LIT
            </span>
            <h2 className="sd-intro-title font-display-tight text-5xl sm:text-8xl text-ink leading-none">
              DROP IS <span className="text-pink">LIVE.</span>
            </h2>
          </>
        )}
      </div>

      <div className="relative z-10 text-[10px] font-mono text-muted">
        Fictional tour & lineup • No verified acoustic rating
      </div>
    </div>
  );
}
