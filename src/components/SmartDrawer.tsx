import { useMemo, useState } from 'react';
import {
  Bot,
  Eye,
  Flame,
  Mic,
  MicOff,
  Search,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { formatInr, getSeatDataset, getSeatRecord } from '../data/seats';
import {
  HEATMAP_META,
  answerAssistantQuery,
  recommendSeats,
  searchSeats,
  type AssistantMessage,
  type HeatmapMode,
  type ProfileVibe,
  type RankedSeat,
} from '../data/smart';
import { useSeatDropStore, type SmartTab } from '../store/useSeatDropStore';

const TABS: Array<{ id: SmartTab; label: string; Icon: typeof Search }> = [
  { id: 'search', label: 'Search', Icon: Search },
  { id: 'rec', label: 'For You', Icon: Sparkles },
  { id: 'heatmap', label: 'Heatmap', Icon: Flame },
  { id: 'chat', label: 'Ask', Icon: Bot },
  { id: 'profile', label: 'Profile', Icon: User },
];

const HEATMAP_MODES: HeatmapMode[] = ['price', 'popularity', 'availability', 'quality'];
const PROFILE_VIBES: ProfileVibe[] = ['balanced', 'hype', 'chill', 'photos', 'budget'];

const QUICK_PROMPTS = [
  'Best under 2000',
  'Compare T1 vs T2',
  'Explain surge pricing',
  'How do Squad seats work?',
];

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function SeatResultRow({ item }: { item: RankedSeat }) {
  const selectSeat = useSeatDropStore((s) => s.selectSeat);
  const enterPov = useSeatDropStore((s) => s.enterPov);
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-2 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => selectSeat(item.seat.globalIndex)}
        className="text-left min-w-0 flex-1 cursor-pointer"
      >
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] font-bold text-ink truncate">
            {item.seat.blockCode} • R{item.seat.row} • S{item.seat.number}
          </span>
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-lime/15 text-lime font-bold shrink-0">
            {item.viewScore.total}/100 est.
          </span>
        </div>
        <div className="text-[10px] font-mono text-muted flex items-center gap-1.5 flex-wrap">
          <span className="text-cyan font-bold">{formatInr(item.pricing.demoInr)}</span>
          {item.pricing.surgePct > 0 && (
            <span className="text-pink text-[9px]">+{item.pricing.surgePct}% DEMO</span>
          )}
          <span>• {item.reason}</span>
        </div>
      </button>
      <button
        type="button"
        onClick={() => enterPov(item.seat.globalIndex)}
        className="rounded-lg bg-lime/15 hover:bg-lime text-lime hover:text-void p-2 cursor-pointer transition shrink-0"
        title="Jump to 360° POV"
        aria-label="View seat POV"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function SmartDrawer() {
  const open = useSeatDropStore((s) => s.smartDrawerOpen);
  const setOpen = useSeatDropStore((s) => s.setSmartDrawerOpen);
  const tab = useSeatDropStore((s) => s.smartTab);
  const setTab = useSeatDropStore((s) => s.setSmartTab);
  const heatmapMode = useSeatDropStore((s) => s.heatmapMode);
  const setHeatmapMode = useSeatDropStore((s) => s.setHeatmapMode);
  const demandPricingEnabled = useSeatDropStore((s) => s.demandPricingEnabled);
  const setDemandPricingEnabled = useSeatDropStore((s) => s.setDemandPricingEnabled);
  const fanProfile = useSeatDropStore((s) => s.fanProfile);
  const updateFanProfile = useSeatDropStore((s) => s.updateFanProfile);
  const selectSeat = useSeatDropStore((s) => s.selectSeat);
  const xrayMode = useSeatDropStore((s) => s.xrayMode);
  const toggleXrayMode = useSeatDropStore((s) => s.toggleXrayMode);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);

  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am your local rule-based stadium assistant (zero paid AI APIs). Ask me for seats, prices, squad splits, or heatmaps.',
    },
  ]);
  const [savedNotice, setSavedNotice] = useState(false);
  const [rouletteMsg, setRouletteMsg] = useState<string | null>(null);

  const spinSeatRoulette = () => {
    const ds = getSeatDataset();
    const matches: number[] = [];
    for (let gi = 0; gi < ds.totalSeats; gi += 7) {
      if (ds.status[gi] === 0 && ds.priceInr[gi] <= fanProfile.maxBudgetInr) {
        matches.push(gi);
      }
    }
    if (matches.length === 0) {
      setRouletteMsg('No open seats under your budget — raise max budget in Profile.');
      return;
    }
    const pick = matches[Math.floor(Math.random() * matches.length)];
    const rec = getSeatRecord(pick);
    setRouletteMsg(`Surprise pick: ${rec.blockCode} • R${rec.row} • S${rec.number} (${formatInr(rec.priceInr)}) — free finder, no gambling!`);
    selectSeat(pick);
  };

  const searchResults = useMemo(
    () => searchSeats(query, fanProfile, demandPricingEnabled, 6),
    [query, fanProfile, demandPricingEnabled],
  );
  const recs = useMemo(
    () => recommendSeats(fanProfile, demandPricingEnabled, 5),
    [fanProfile, demandPricingEnabled],
  );

  if (!open) return null;

  const hasBreadcrumb = drillLevel !== 'bowl' && drillLevel !== 'intro';

  const startVoiceSearch = () => {
    const win = window as Window & {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setVoiceNotice('Voice search unavailable in this browser — type a query instead.');
      return;
    }
    try {
      const rec = new Rec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      setVoiceNotice('Listening... try "south club under 4500"');
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript ?? '';
        const low = text.toLowerCase();
        const st = useSeatDropStore.getState();
        if (low.includes('rain')) { st.setWeatherPreset('rain'); setVoiceNotice(`Command: "${text}" → Rain ON`); return; }
        if (low.includes('night')) { st.setTimeOfDay('night'); setVoiceNotice(`Command: "${text}" → Night lighting`); return; }
        if (low.includes('firework') || low.includes('pyro')) { st.toggleFireworks(); setVoiceNotice(`Command: "${text}" → Fireworks toggled`); return; }
        if (low.includes('x-ray') || low.includes('xray')) { st.toggleXrayMode(); setVoiceNotice(`Command: "${text}" → X-Ray toggled`); return; }
        if (low.includes('drone')) { st.setDroneMode('orbit'); setVoiceNotice(`Command: "${text}" → Drone Orbit`); return; }
        if (low.includes('god mode')) { st.toggleGodMode(); setVoiceNotice(`Command: "${text}" → God Mode`); return; }
        if (low.includes('entrance') || low.includes('walkout')) { st.toggleTeamEntrance(); setVoiceNotice(`Command: "${text}" → Team Entrance`); return; }
        setQuery(text);
        setVoiceNotice(`Heard: "${text}"`);
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceNotice('Could not capture voice — please type instead.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNotice('Voice search blocked — type a query instead.');
    }
  };

  const sendChat = (textArg?: string) => {
    const text = (textArg ?? chatInput).trim();
    if (!text) return;
    const reply = answerAssistantQuery(text, fanProfile, demandPricingEnabled);
    setMessages((prev) => [
      ...prev.slice(-10),
      { id: `u-${Date.now()}`, role: 'user', text },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply.text, seats: reply.seats },
    ]);
    setChatInput('');
  };

  return (
    <aside
      aria-label="Smart Booking Tools"
      className={`pointer-events-auto fixed bottom-16 sm:bottom-auto ${
        hasBreadcrumb ? 'sm:top-40' : 'sm:top-32'
      } left-3 right-3 sm:right-auto z-30 glass-card rounded-2xl p-3 max-w-[368px] mx-auto sm:mx-0 max-h-[calc(100vh-195px)] overflow-y-auto chip-scroll border-lime/40 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-lime" />
          <span className="font-display-tight text-xl text-ink leading-none">
            SMART TOOLS
          </span>
          <span className="sticker-badge bg-lime text-void text-[8px]">DEMO</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted hover:text-ink p-1 cursor-pointer"
          aria-label="Close smart tools"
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
              tab === id ? 'bg-lime text-void' : 'text-muted hover:text-ink'
            }`}
          >
            <Icon className="w-3 h-3" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* SEARCH (Typed + Voice) */}
      {tab === 'search' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <div className="flex-1 flex items-center bg-void-elev border border-white/15 rounded-xl px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-muted mr-1.5 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Try "south club under 4500"'
                className="w-full bg-transparent text-[11px] font-mono text-ink outline-none placeholder:text-muted/70"
                aria-label="Search seats"
              />
            </div>
            <button
              type="button"
              onClick={startVoiceSearch}
              className={`p-2 rounded-xl border cursor-pointer transition shrink-0 ${
                listening
                  ? 'bg-pink text-ink border-pink animate-pulse'
                  : 'bg-white/5 text-cyan border-white/15 hover:bg-white/15'
              }`}
              title="Voice search (Web Speech API, optional)"
              aria-label="Voice search"
            >
              {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          </div>
          {voiceNotice && (
            <div className="text-[9px] font-mono text-amber-200">{voiceNotice}</div>
          )}
          <div className="flex flex-wrap gap-1">
            {['under 2000', 'south t2', 'north row 5', 'budget'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuery(chip)}
                className="px-2 py-0.5 rounded-full bg-white/5 hover:bg-white/15 text-[9px] font-mono text-ink/80 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5 pt-1">
            {searchResults.length === 0 ? (
              <div className="text-[10px] font-mono text-muted text-center py-4">
                No open seats matched — broaden budget or tier.
              </div>
            ) : (
              searchResults.map((item) => <SeatResultRow key={item.seat.id} item={item} />)
            )}
          </div>
        </div>
      )}

      {/* RECOMMENDER + FREE SEAT ROULETTE */}
      {tab === 'rec' && (
        <div className="flex flex-col gap-2">
          <div className="text-[10px] font-mono text-muted">
            Ranked for <span className="text-lime font-bold">{fanProfile.name}</span> • max{' '}
            {formatInr(fanProfile.maxBudgetInr)} • vibe{' '}
            <span className="text-cyan uppercase">{fanProfile.vibe}</span>
          </div>
          <button
            type="button"
            onClick={spinSeatRoulette}
            className="w-full rounded-xl bg-gradient-to-r from-violet via-pink to-lime text-void font-mono text-[10px] font-bold uppercase tracking-wider py-2 cursor-pointer hover:brightness-110 transition"
          >
            🎲 Seat Roulette (Free • Under {formatInr(fanProfile.maxBudgetInr)})
          </button>
          {rouletteMsg && (
            <div className="text-[9px] font-mono text-lime bg-lime/10 border border-lime/25 rounded-lg px-2 py-1">
              {rouletteMsg}
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            {recs.map((item) => (
              <SeatResultRow key={item.seat.id} item={item} />
            ))}
          </div>
        </div>
      )}

      {/* HEATMAP + DEMAND PRICING */}
      {tab === 'heatmap' && (
        <div className="flex flex-col gap-2.5">
          <div className="text-[10px] font-mono text-muted">
            3D bowl color overlay (0 extra draw calls)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setHeatmapMode(null)}
              className={`py-2 px-2 rounded-xl text-[10px] font-mono font-bold uppercase cursor-pointer col-span-2 ${
                heatmapMode === null ? 'bg-ink text-void' : 'bg-white/5 text-muted hover:text-ink'
              }`}
            >
              Heatmap Off (Default Colors)
            </button>
            {HEATMAP_MODES.map((m) => {
              const meta = HEATMAP_META[m];
              const active = heatmapMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setHeatmapMode(active ? null : m)}
                  className={`py-2 px-2.5 rounded-xl text-left border cursor-pointer transition ${
                    active
                      ? 'bg-pink text-ink border-pink'
                      : 'bg-white/5 text-ink/85 border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold uppercase">{meta.label}</div>
                  <div className="text-[9px] font-mono opacity-80">{meta.low} → {meta.high}</div>
                </button>
              );
            })}
          </div>
          {heatmapMode && (
            <div className="rounded-xl bg-void-elev/85 border border-white/15 p-2.5 font-mono text-[10px]">
              <div className="flex justify-between text-ink/90 mb-1">
                <span>{HEATMAP_META[heatmapMode].low}</span>
                <span className="text-lime font-bold">{HEATMAP_META[heatmapMode].label}</span>
                <span>{HEATMAP_META[heatmapMode].high}</span>
              </div>
              <div
                className="h-2.5 rounded-full"
                style={{
                  background:
                    heatmapMode === 'availability'
                      ? 'linear-gradient(90deg,#F97316,#C6FF00)'
                      : heatmapMode === 'quality'
                        ? 'linear-gradient(90deg,#6366F1,#C6FF00)'
                        : heatmapMode === 'popularity'
                          ? 'linear-gradient(90deg,#3B82F6,#FF2E93)'
                          : 'linear-gradient(90deg,#22D3EE,#FF2E93)',
                }}
              />
              <div className="text-[9px] text-amber-200 mt-1">
                {HEATMAP_META[heatmapMode].note}
              </div>
            </div>
          )}

          {/* Demand-based DEMO pricing switch */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono font-bold text-ink">
                Demand Pricing <span className="text-amber-300">(SIMULATED)</span>
              </div>
              <div className="text-[9px] font-mono text-muted">
                +0% to +28% demo surge curve by occupancy
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDemandPricingEnabled(!demandPricingEnabled)}
              className={`px-2.5 py-1 rounded-full text-[9px] font-mono font-bold uppercase cursor-pointer shrink-0 ${
                demandPricingEnabled ? 'bg-pink text-ink' : 'bg-white/10 text-muted'
              }`}
            >
              {demandPricingEnabled ? 'ON' : 'BASE'}
            </button>
          </div>
        </div>
      )}

      {/* LOCAL RULE-BASED STADIUM ASSISTANT (AI BESTIE) */}
      {tab === 'chat' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[9px] font-mono text-amber-200/90 bg-amber-300/10 border border-amber-300/20 rounded-lg px-2 py-1">
            <span>SeatDrop AI Bestie • Rule-based local bot (no paid LLM API)</span>
            <button
              type="button"
              onClick={toggleXrayMode}
              className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase cursor-pointer shrink-0 ${
                xrayMode ? 'bg-cyan text-void' : 'bg-white/10 text-ink'
              }`}
            >
              {xrayMode ? 'X-Ray ON' : 'X-Ray'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendChat(p)}
                className="px-2 py-0.5 rounded-full bg-white/5 hover:bg-violet/40 text-[9px] font-mono text-ink/85 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto chip-scroll pr-0.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-2 text-[10px] font-mono leading-snug ${
                  m.role === 'user'
                    ? 'bg-cyan/18 text-ink self-end max-w-[88%]'
                    : 'bg-white/5 text-ink/90 self-start w-full border border-white/10'
                }`}
              >
                <div>{m.text}</div>
                {m.seats && m.seats.length > 0 && (
                  <div className="flex flex-col gap-1 mt-1.5">
                    {m.seats.map((s) => (
                      <SeatResultRow key={s.seat.id} item={s} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChat();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about seats, views, holds..."
              className="flex-1 bg-void-elev border border-white/15 rounded-xl px-2.5 py-1.5 text-[10px] font-mono text-ink outline-none"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-lime text-void cursor-pointer hover:brightness-110"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* FAN PROFILE (localStorage) */}
      {tab === 'profile' && (
        <div className="flex flex-col gap-2.5 text-[10px] font-mono">
          <div className="text-[9px] text-muted">
            Saved locally (`localStorage`). Tunes your &ldquo;For You&rdquo; picks.
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-muted uppercase">Display name</span>
            <input
              type="text"
              maxLength={24}
              value={fanProfile.name}
              onChange={(e) => updateFanProfile({ name: e.target.value })}
              className="bg-void-elev border border-white/15 rounded-xl px-2.5 py-1.5 text-ink outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-muted uppercase">
              Max Budget: <span className="text-lime">{formatInr(fanProfile.maxBudgetInr)}</span>
            </span>
            <input
              type="range"
              min={1500}
              max={6500}
              step={250}
              value={fanProfile.maxBudgetInr}
              onChange={(e) => updateFanProfile({ maxBudgetInr: Number(e.target.value) })}
              className="accent-lime"
            />
          </label>
          <div>
            <div className="text-muted uppercase mb-1">Preferred vibe</div>
            <div className="flex flex-wrap gap-1">
              {PROFILE_VIBES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateFanProfile({ vibe: v })}
                  className={`px-2 py-1 rounded-lg uppercase cursor-pointer ${
                    fanProfile.vibe === v ? 'bg-cyan text-void font-bold' : 'bg-white/5 text-ink/80'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-muted uppercase mb-1">Favorite tier</div>
            <div className="grid grid-cols-4 gap-1">
              {([0, 1, 2, 3] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateFanProfile({ preferredTier: t })}
                  className={`py-1 rounded-lg uppercase cursor-pointer ${
                    fanProfile.preferredTier === t ? 'bg-lime text-void font-bold' : 'bg-white/5 text-ink/80'
                  }`}
                >
                  {t === 0 ? 'Any' : `T${t}`}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSavedNotice(true);
              window.setTimeout(() => setSavedNotice(false), 1800);
            }}
            className="w-full rounded-xl bg-violet hover:brightness-110 text-ink font-bold uppercase py-2 cursor-pointer"
          >
            {savedNotice ? 'Profile saved!' : 'Save & Refresh Picks'}
          </button>

          {fanProfile.exploredSeats.length > 0 && (
            <div className="pt-1 border-t border-white/10">
              <div className="text-[9px] text-muted uppercase mb-1">Recently viewed seats</div>
              <div className="flex flex-wrap gap-1">
                {fanProfile.exploredSeats.slice(0, 5).map((gi) => {
                  const r = getSeatRecord(gi);
                  return (
                    <button
                      key={gi}
                      type="button"
                      onClick={() => selectSeat(gi)}
                      className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[9px] text-cyan cursor-pointer"
                    >
                      {r.blockCode} R{r.row} S{r.number}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
