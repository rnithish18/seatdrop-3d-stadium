import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Compass,
  Glasses,
  Navigation,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { getClosestGate } from '../data/matchday';
import { getSeatRecord } from '../data/seats';
import { useSeatDropStore, type LabsTab } from '../store/useSeatDropStore';

const SIM_BOTS = [
  { id: 'b1', name: 'AaravX', color: '#C6FF00', x: 22, y: 36, mood: 'That view from Club T2 goes hard!' },
  { id: 'b2', name: 'KavyaWaves', color: '#FF2E93', x: 64, y: 30, mood: 'Ready for the Midnight Cup kickoff 🔥' },
  { id: 'b3', name: 'RohanUltras', color: '#22D3EE', x: 78, y: 58, mood: 'North stand chant starts in 5!' },
  { id: 'b4', name: 'MeeraSixes', color: '#FACC15', x: 35, y: 66, mood: 'Grabbing masala fries at F1 Bites' },
  { id: 'b5', name: 'DevSynth', color: '#A78BFA', x: 50, y: 18, mood: 'Kairox encore later tonight?' },
];

const EMOTES = ['Wave 👋', 'Cheer 🔥', 'Goal!! ⚽', 'Six!! 🏏'];

export function LabsModal() {
  const open = useSeatDropStore((s) => s.labsModalOpen);
  const setOpen = useSeatDropStore((s) => s.setLabsModalOpen);
  const tab = useSeatDropStore((s) => s.labsTab);
  const setTab = useSeatDropStore((s) => s.setLabsTab);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const fanName = useSeatDropStore((s) => s.fanProfile.name);
  const avatar = useSeatDropStore((s) => s.funProgress.avatar);
  const povSnap = useSeatDropStore((s) => s.seatPovSnapshot);

  // WebXR feature check
  const [xrStatus, setXrStatus] = useState<'checking' | 'supported' | 'unsupported'>('checking');
  const [stereoPreview, setStereoPreview] = useState(false);
  const [xrMsg, setXrMsg] = useState<string | null>(null);

  // AR-style corridor preview (optional live camera only if user clicks)
  const [arCameraOn, setArCameraOn] = useState(false);
  const [arError, setArError] = useState<string | null>(null);
  const [arStep, setArStep] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Simulated Fan Lounge chat & emote
  const [userLine, setUserLine] = useState('Hyped for the drop! 🎉');
  const [chatFeed, setChatFeed] = useState<Array<{ who: string; text: string; col: string }>>([
    { who: 'AaravX (bot)', text: 'Welcome to the Virtual Fan Lounge!', col: '#C6FF00' },
    { who: 'KavyaWaves (bot)', text: 'Drop your favourite stand 👇', col: '#FF2E93' },
  ]);

  // Real WebXR AR support check
  const [arSupported, setArSupported] = useState(false);

  // Local Demo Fan Wall (preset reactions only — zero uploads, zero backend)
  const [wallPosts, setWallPosts] = useState<Array<{ id: string; who: string; reaction: string; col: string }>>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem('seatdrop_fan_wall_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      { id: 'w1', who: 'AaravX', reaction: '🔥 Fire View from Club T2!', col: '#C6FF00' },
      { id: 'w2', who: 'MeeraSixes', reaction: '🏆 Ready for the Six Hunter arc!', col: '#22D3EE' },
      { id: 'w3', who: 'KavyaWaves', reaction: '📸 Frame It — roof glow goes hard', col: '#FF2E93' },
    ];
  });

  const postReaction = (reaction: string) => {
    const next = [{ id: `w-${Date.now()}`, who: `${fanName} (You)`, reaction, col: avatar.accent }, ...wallPosts].slice(0, 10);
    setWallPosts(next);
    try {
      window.localStorage.setItem('seatdrop_fan_wall_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    useSeatDropStore.getState().unlockBadge('explorer', 15);
  };

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const nav = navigator as Navigator & {
      xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
    };
    if (!nav.xr?.isSessionSupported) {
      setXrStatus('unsupported');
      return;
    }
    nav.xr
      .isSessionSupported('immersive-vr')
      .then((ok) => {
        if (alive) setXrStatus(ok ? 'supported' : 'unsupported');
      })
      .catch(() => {
        if (alive) setXrStatus('unsupported');
      });
    nav.xr
      .isSessionSupported('immersive-ar')
      .then((ok) => {
        if (alive) setArSupported(Boolean(ok));
      })
      .catch(() => {
        if (alive) setArSupported(false);
      });
    return () => {
      alive = false;
    };
  }, [open]);

  // Clean up camera stream if toggled off or modal closed
  useEffect(() => {
    if ((!open || tab !== 'ar' || !arCameraOn) && streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    }
  }, [open, tab, arCameraOn]);

  if (!open) return null;

  const gate = getClosestGate(activeStand);
  const seatRec = selectedSeatIndex !== null ? getSeatRecord(selectedSeatIndex) : null;
  const arWaypoints = [
    { label: gate.label, dist: '120m', hint: 'Walk straight toward glowing entry arch (est.)' },
    { label: 'Main Concourse & Lift', dist: '55m', hint: 'Turn right after ticket scan (step-free option)' },
    {
      label: seatRec ? `${seatRec.blockCode} • R${seatRec.row} • S${seatRec.number}` : 'South Bowl Entry',
      dist: '18m',
      hint: 'Enter vomitory tunnel — pitch straight ahead!',
    },
  ];
  const curWp = arWaypoints[arStep % arWaypoints.length];

  const toggleRealCamera = async () => {
    setArError(null);
    if (arCameraOn) {
      setArCameraOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setArError('Camera API unavailable — showing simulated corridor preview.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setArCameraOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play();
      }
    } catch {
      setArError('Camera permission denied/unavailable — staying on simulated AR corridor.');
    }
  };

  const launchXr = async () => {
    if (xrStatus !== 'supported') {
      setStereoPreview(true);
      setXrMsg('No WebXR VR headset detected — switched to side-by-side stereo fallback preview.');
      return;
    }
    try {
      const nav = navigator as Navigator & {
        xr?: { requestSession: (mode: string) => Promise<unknown> };
      };
      await nav.xr?.requestSession('immersive-vr');
      setXrMsg('WebXR session requested!');
    } catch {
      setStereoPreview(true);
      setXrMsg('Could not start headset session — showing stereo preview fallback.');
    }
  };

  const sendLoungeEmote = (text: string) => {
    setUserLine(text);
    setChatFeed((prev) => [
      ...prev.slice(-6),
      { who: `${fanName} (You)`, text, col: avatar.accent },
    ]);
  };

  const tabs: Array<{ id: LabsTab; label: string; Icon: typeof Glasses }> = [
    { id: 'vr', label: 'WebXR VR', Icon: Glasses },
    { id: 'ar', label: 'AR Portal', Icon: Navigation },
    { id: 'lounge', label: 'Fan Lounge', Icon: Users },
    { id: 'wall', label: 'Fan Wall', Icon: Sparkles },
  ];

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-void/80 backdrop-blur-md"
      role="dialog"
      aria-label="SEATDROP Experimental Labs"
    >
      <div className="glass-card rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto chip-scroll border-violet/45 p-4 sm:p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-5 h-5 text-violet-bright" />
              <h2 className="font-display-tight text-2xl sm:text-3xl text-ink leading-none">
                EXPERIMENTAL LABS
              </h2>
              <span className="sticker-badge bg-amber-300 text-void text-[8px]">
                BATCH 7 • SIMULATED
              </span>
            </div>
            <p className="text-[10px] font-mono text-muted mt-1">
              Graceful browser fallbacks • No backend multiplayer server • Clearly labeled demos
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-muted hover:text-ink p-1.5 rounded-xl bg-white/5 cursor-pointer"
            aria-label="Close Experimental Labs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-white/5 rounded-xl p-1 mb-3">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg py-2 text-[10px] font-mono font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer transition ${
                tab === id ? 'bg-violet text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* 33. WebXR VR */}
        {tab === 'vr' && (
          <div className="flex flex-col gap-3 font-mono text-[10px]">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-ink">Headset Check (navigator.xr)</div>
                <div className="text-muted mt-0.5">
                  {xrStatus === 'checking'
                    ? 'Checking WebXR support...'
                    : xrStatus === 'supported'
                      ? 'WebXR immersive-vr supported on this device!'
                      : 'WebXR headset not detected — graceful stereo fallback ready.'}
                </div>
              </div>
              <span
                className={`sticker-badge text-[8px] shrink-0 ${
                  xrStatus === 'supported' ? 'bg-lime text-void' : 'bg-amber-300 text-void'
                }`}
              >
                {xrStatus === 'supported' ? 'VR READY' : 'FALLBACK'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={launchXr}
                className="rounded-xl bg-lime hover:brightness-110 text-void font-bold uppercase px-4 py-2.5 cursor-pointer"
              >
                {xrStatus === 'supported' ? 'Enter WebXR VR' : 'Open Stereo Fallback Preview'}
              </button>
              <button
                type="button"
                onClick={() => setStereoPreview((v) => !v)}
                className="rounded-xl bg-white/10 hover:bg-white/20 text-ink font-bold uppercase px-4 py-2.5 cursor-pointer"
              >
                {stereoPreview ? 'Hide Split-Eye View' : 'Toggle Split-Eye View'}
              </button>
            </div>

            {xrMsg && <div className="text-amber-200">{xrMsg}</div>}

            {stereoPreview && (
              <div className="grid grid-cols-2 gap-1 p-2 rounded-2xl bg-black border border-violet/45">
                {['LEFT EYE (EST.)', 'RIGHT EYE (EST.)'].map((eye) => (
                  <div
                    key={eye}
                    className="relative h-32 rounded-xl overflow-hidden bg-gradient-to-b from-[#191038] via-[#0F2420] to-[#0A1D12] border border-white/15 flex items-center justify-center"
                  >
                    {povSnap ? (
                      <img src={povSnap} alt={eye} className="w-full h-full object-cover opacity-90" />
                    ) : (
                      <div className="text-center px-2">
                        <div className="text-lime font-bold text-[10px]">PULSE ARENA</div>
                        <div className="text-[8px] text-muted mt-0.5">Select a seat POV to mirror live view</div>
                      </div>
                    )}
                    <span className="absolute bottom-1.5 left-1.5 text-[8px] px-1.5 py-0.5 rounded bg-black/70 text-cyan">
                      {eye}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 34. AR-style navigation preview */}
        {tab === 'ar' && (
          <div className="flex flex-col gap-3 font-mono text-[10px]">
            <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-cyan/45 bg-gradient-to-b from-[#0E1328] via-[#121631] to-[#09120E]">
              {arCameraOn && (
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover opacity-65"
                />
              )}
              {/* Perspective corridor floor grid */}
              <div
                className="absolute inset-x-0 bottom-0 h-28 opacity-40"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(34,211,238,0.35) 1px, transparent 1px), linear-gradient(rgba(198,255,0,0.28) 1px, transparent 1px)',
                  backgroundSize: '36px 22px',
                  transform: 'perspective(260px) rotateX(62deg)',
                  transformOrigin: 'bottom',
                }}
              />
              {/* Floating AR compass + waypoint chip */}
              <div className="relative z-10 h-full flex flex-col justify-between p-3">
                <div className="flex items-center justify-between">
                  <span className="sticker-badge bg-cyan text-void text-[8px] flex items-center gap-1">
                    <Compass className="w-3 h-3" /> NW 312° • AR-STYLE DEMO
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-black/60 text-lime font-bold">
                    {curWp.dist} est.
                  </span>
                </div>

                <div className="self-center flex flex-col items-center gap-1">
                  <div className="w-12 h-12 rounded-full bg-lime/20 border-2 border-lime flex items-center justify-center text-lime text-2xl font-bold animate-bounce">
                    ↑
                  </div>
                  <div className="glass-card rounded-xl px-3 py-1.5 text-center border-lime/50">
                    <div className="text-[11px] font-bold text-ink">{curWp.label}</div>
                    <div className="text-[9px] text-muted">{curWp.hint}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setArStep((s) => (s + 1) % arWaypoints.length)}
                    className="rounded-xl bg-lime text-void font-bold uppercase px-3 py-1.5 cursor-pointer"
                  >
                    Next Waypoint ({(arStep % arWaypoints.length) + 1}/{arWaypoints.length})
                  </button>
                  <button
                    type="button"
                    onClick={toggleRealCamera}
                    className="rounded-xl bg-white/15 hover:bg-white/25 text-ink font-bold uppercase px-3 py-1.5 flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{arCameraOn ? 'Stop Cam' : 'Try Camera'}</span>
                  </button>
                </div>
              </div>
            </div>
            {arError && <div className="text-[9px] text-amber-200">{arError}</div>}
            <div className="text-[9px] text-muted">
              {arSupported
                ? 'WebXR AR supported on this device — camera preview ready.'
                : 'WebXR AR not detected — showing simulated corridor fallback preview (no real GPS/VPS backend).'}
            </div>
          </div>
        )}

        {/* Local Demo Fan Wall (Preset reactions only, NO uploads) */}
        {tab === 'wall' && (
          <div className="flex flex-col gap-2.5 font-mono text-[10px]">
            <div className="text-[9px] text-amber-200 bg-amber-300/10 border border-amber-300/20 rounded-lg px-2.5 py-1">
              LOCAL DEMO FAN WALL • Preset reactions only — zero file uploads, zero backend
            </div>
            <div className="flex flex-wrap gap-1">
              {[
                '🔥 Fire View',
                '👏 Chant Loud',
                '📸 Frame It',
                '⚡ Drop Ready',
                '🏆 Six / Goal Hype',
              ].map((rx) => (
                <button
                  key={rx}
                  type="button"
                  onClick={() => postReaction(rx)}
                  className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-lime hover:text-void text-[9px] font-bold cursor-pointer transition"
                >
                  {rx}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto chip-scroll">
              {wallPosts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="font-bold shrink-0" style={{ color: post.col }}>{post.who}</span>
                  <span className="text-ink/90 text-right truncate">{post.reaction}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 35. Virtual Fan Lounge (simulated avatars) */}
        {tab === 'lounge' && (
          <div className="flex flex-col gap-2.5 font-mono text-[10px]">
            <div className="text-[9px] text-amber-200 bg-amber-300/10 border border-amber-300/20 rounded-lg px-2.5 py-1">
              SIMULATED AVATARS • Local bot crowd — no live multiplayer server
            </div>
            <div className="relative h-52 rounded-2xl overflow-hidden border border-pink/40 bg-[radial-gradient(circle_at_50%_40%,#2D185E_0%,#0B0816_75%)]">
              {/* Central neon pitch holo-table */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-16 rounded-full border-2 border-lime/65 bg-emerald-900/45 flex items-center justify-center text-[8px] text-lime font-bold">
                LIVE HOLO PITCH
              </div>
              {/* Simulated bots */}
              {SIM_BOTS.map((bot) => (
                <div
                  key={bot.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
                  style={{ left: `${bot.x}%`, top: `${bot.y}%` }}
                >
                  <div
                    className="w-7 h-7 rounded-full border-2 border-black flex items-center justify-center text-[9px] font-bold text-void shadow-lg"
                    style={{ backgroundColor: bot.color }}
                  >
                    {bot.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-[8px] bg-black/70 px-1.5 rounded text-ink/90 whitespace-nowrap">
                    {bot.name}
                  </span>
                </div>
              ))}
              {/* User's custom avatar */}
              <div className="absolute left-1/2 bottom-3 -translate-x-1/2 flex flex-col items-center gap-0.5">
                <div className="text-[8px] bg-lime text-void px-2 py-0.5 rounded-full font-bold max-w-[160px] truncate">
                  {userLine}
                </div>
                <div
                  className="w-8 h-8 rounded-full border-2 border-lime flex items-center justify-center text-[9px] font-bold text-void shadow-[0_0_14px_rgba(198,255,0,0.65)]"
                  style={{ backgroundColor: avatar.jersey }}
                >
                  YOU
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {EMOTES.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => sendLoungeEmote(e)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-lime hover:text-void text-[9px] font-bold cursor-pointer"
                >
                  {e}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-void-elev/90 border border-white/10 p-2 space-y-1 max-h-24 overflow-y-auto chip-scroll">
              {chatFeed.map((c, idx) => (
                <div key={idx} className="text-[9px]">
                  <span className="font-bold" style={{ color: c.col }}>{c.who}: </span>
                  <span className="text-ink/90">{c.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
