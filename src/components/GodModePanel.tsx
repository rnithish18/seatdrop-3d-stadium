import {
  CloudRain,
  Crown,
  Flame,
  Navigation,
  Sparkles,
  Sun,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { getSeatDataset } from '../data/seats';
import { getCricketZoneSeatTarget, getShowZoneSeatTarget } from '../data/seatView';
import type { EventMode } from '../data/venues';
import {
  useSeatDropStore,
  type DroneMode,
  type StadiumMoodId,
} from '../store/useSeatDropStore';
import type { WeatherPreset } from '../data/atmosphere';

const MOODS: Array<{ id: StadiumMoodId; label: string; badge: string }> = [
  { id: 'tension', label: 'Match Tension', badge: 'Night' },
  { id: 'explosion', label: 'Goal Explosion', badge: 'Pyro!' },
  { id: 'rainy-derby', label: 'Rainy Derby', badge: 'Rain' },
  { id: 'festival', label: 'Festival Finale', badge: 'Fusion' },
  { id: 'sunrise', label: 'Sunrise Chill', badge: 'Mist' },
  { id: 'death-over', label: 'Death Over', badge: 'India' },
];

const WEATHERS: WeatherPreset[] = ['clear', 'rain', 'mist', 'haze'];
const DRONES: Array<{ id: DroneMode; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'free', label: 'Free Fly' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'land', label: 'Land Seat' },
];

export function GodModePanel() {
  const open = useSeatDropStore((s) => s.godModeOpen);
  const setOpen = useSeatDropStore((s) => s.setGodModeOpen);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const selectedZoneId = useSeatDropStore((s) => s.selectedZoneId);
  const activeSeatView = useSeatDropStore((s) => s.activeSeatView);
  const enterSeatViewPov = useSeatDropStore((s) => s.enterSeatViewPov);
  const selectVenue = useSeatDropStore((s) => s.selectVenue);
  const xrayMode = useSeatDropStore((s) => s.xrayMode);
  const toggleXrayMode = useSeatDropStore((s) => s.toggleXrayMode);
  const timeOfDay = useSeatDropStore((s) => s.timeOfDay);
  const setTimeOfDay = useSeatDropStore((s) => s.setTimeOfDay);
  const indiaPrideActive = useSeatDropStore((s) => s.indiaPrideActive);
  const toggleIndiaPride = useSeatDropStore((s) => s.toggleIndiaPride);
  const festivalFusionActive = useSeatDropStore((s) => s.festivalFusionActive);
  const toggleFestivalFusion = useSeatDropStore((s) => s.toggleFestivalFusion);
  const weatherPreset = useSeatDropStore((s) => s.weatherPreset);
  const setWeatherPreset = useSeatDropStore((s) => s.setWeatherPreset);
  const crowdEnergy = useSeatDropStore((s) => s.crowdEnergy);
  const setCrowdEnergy = useSeatDropStore((s) => s.setCrowdEnergy);
  const fireworksActive = useSeatDropStore((s) => s.fireworksActive);
  const toggleFireworks = useSeatDropStore((s) => s.toggleFireworks);
  const goalMode = useSeatDropStore((s) => s.goalMode);
  const toggleGoalMode = useSeatDropStore((s) => s.toggleGoalMode);
  const teamEntranceActive = useSeatDropStore((s) => s.teamEntranceActive);
  const toggleTeamEntrance = useSeatDropStore((s) => s.toggleTeamEntrance);
  const droneMode = useSeatDropStore((s) => s.droneMode);
  const setDroneMode = useSeatDropStore((s) => s.setDroneMode);
  const directorActive = useSeatDropStore((s) => s.directorActive);
  const toggleDirector = useSeatDropStore((s) => s.toggleDirector);
  const activeMood = useSeatDropStore((s) => s.activeMood);
  const applyStadiumMood = useSeatDropStore((s) => s.applyStadiumMood);
  const selectedSeatIndex = useSeatDropStore((s) => s.selectedSeatIndex);
  const teleportToSeat = useSeatDropStore((s) => s.teleportToSeat);

  if (!open) return null;

  const switchSport = (mode: EventMode) => {
    if (mode === 'football') selectVenue('pulse-arena');
    else if (mode === 'cricket') selectVenue('motera-titan-dome');
    else selectVenue('pulse-live-amphidome');
  };

  return (
    <aside
      aria-label="God Mode Unified Control Panel"
      className="pointer-events-auto fixed bottom-16 sm:bottom-auto sm:top-40 left-3 right-3 sm:right-auto z-40 glass-card rounded-2xl p-3 max-w-[388px] mx-auto sm:mx-0 max-h-[calc(100vh-225px)] overflow-y-auto chip-scroll border-amber-300/55 shadow-2xl font-mono text-[10px]"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Crown className="w-4 h-4 text-amber-300" />
          <span className="font-display-tight text-2xl text-ink leading-none">GOD MODE</span>
          <span className="sticker-badge bg-amber-300 text-void text-[8px]">ALL CONTROLS</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted hover:text-ink p-1 cursor-pointer"
          aria-label="Close God Mode panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2.5">
        {/* Sport Switcher */}
        <div>
          <div className="text-[9px] text-muted uppercase mb-1 flex items-center gap-1">
            <Trophy className="w-3 h-3 text-lime" /> Sport / Event Mode
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['football', 'cricket', 'show'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchSport(m)}
                className={`py-1.5 rounded-lg font-bold uppercase cursor-pointer ${
                  activeMode === m ? 'bg-lime text-void' : 'bg-white/5 text-ink/85 hover:bg-white/15'
                }`}
              >
                {m === 'show' ? 'Shows' : m}
              </button>
            ))}
          </div>
        </div>

        {/* Stadium Mood Engine */}
        <div>
          <div className="text-[9px] text-muted uppercase mb-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-pink" /> Stadium Mood Engine (Auto Presets)
          </div>
          <div className="grid grid-cols-2 gap-1">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => applyStadiumMood(m.id)}
                className={`px-2 py-1.5 rounded-lg border text-left cursor-pointer flex items-center justify-between ${
                  activeMood === m.id
                    ? 'bg-pink text-ink border-pink'
                    : 'bg-white/5 text-ink/85 border-white/10 hover:border-white/30'
                }`}
              >
                <span className="truncate font-bold">{m.label}</span>
                <span className="text-[8px] opacity-80">{m.badge}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Roof & Lights */}
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <div className="text-[9px] text-muted uppercase mb-1">Roof</div>
            <button
              type="button"
              onClick={toggleXrayMode}
              className={`w-full py-1.5 rounded-lg font-bold uppercase cursor-pointer ${
                xrayMode ? 'bg-cyan text-void' : 'bg-white/5 text-ink/85'
              }`}
            >
              {xrayMode ? 'X-Ray Wireframe' : 'Solid Canopy'}
            </button>
          </div>
          <div>
            <div className="text-[9px] text-muted uppercase mb-1 flex items-center gap-1">
              <Sun className="w-3 h-3 text-amber-300" /> Lights
            </div>
            <div className="grid grid-cols-3 gap-0.5">
              {(['day', 'golden', 'night'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeOfDay(t)}
                  className={`py-1.5 rounded-lg text-[8px] font-bold uppercase cursor-pointer ${
                    timeOfDay === t ? 'bg-amber-300 text-void' : 'bg-white/5 text-muted'
                  }`}
                >
                  {t === 'golden' ? 'Sun' : t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* India Pride + Festival + Screens/Goal + Fireworks */}
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={toggleIndiaPride}
            className={`py-1.5 rounded-lg font-bold uppercase cursor-pointer ${
              indiaPrideActive ? 'bg-gradient-to-r from-[#FF9933] via-white to-[#138808] text-void' : 'bg-white/5 text-ink/85'
            }`}
          >
            India Pride
          </button>
          <button
            type="button"
            onClick={toggleFestivalFusion}
            className={`py-1.5 rounded-lg font-bold uppercase cursor-pointer ${
              festivalFusionActive ? 'bg-amber-300 text-void' : 'bg-white/5 text-ink/85'
            }`}
          >
            Festival Lights
          </button>
          <button
            type="button"
            onClick={toggleGoalMode}
            className={`py-1.5 rounded-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-1 ${
              goalMode ? 'bg-pink text-ink' : 'bg-white/5 text-ink/85'
            }`}
          >
            <Zap className="w-3 h-3" /> {goalMode ? 'Screens Flashing' : 'Screen Pulse'}
          </button>
          <button
            type="button"
            onClick={toggleFireworks}
            className={`py-1.5 rounded-lg font-bold uppercase cursor-pointer flex items-center justify-center gap-1 ${
              fireworksActive ? 'bg-lime text-void' : 'bg-white/5 text-ink/85'
            }`}
          >
            <Flame className="w-3 h-3" /> {fireworksActive ? 'Pyro LIVE' : 'Fireworks'}
          </button>
        </div>

        {/* Weather */}
        <div>
          <div className="text-[9px] text-muted uppercase mb-1 flex items-center gap-1">
            <CloudRain className="w-3 h-3 text-cyan" /> Weather
          </div>
          <div className="grid grid-cols-4 gap-1">
            {WEATHERS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeatherPreset(w)}
                className={`py-1 rounded-lg font-bold uppercase cursor-pointer ${
                  weatherPreset === w ? 'bg-cyan text-void' : 'bg-white/5 text-ink/80'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Crowd Energy + Team Entrance */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-2 space-y-1.5">
          <div className="flex justify-between text-[9px]">
            <span className="text-muted uppercase">Crowd Roar Meter (Sim)</span>
            <span className="text-lime font-bold tabular-nums">{crowdEnergy}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={crowdEnergy}
            onChange={(e) => setCrowdEnergy(Number(e.target.value))}
            className="w-full accent-lime"
            aria-label="Crowd roar energy slider"
          />
          <button
            type="button"
            disabled={activeMode !== 'football'}
            onClick={toggleTeamEntrance}
            className={`w-full py-1.5 rounded-lg font-bold uppercase cursor-pointer disabled:opacity-40 ${
              teamEntranceActive ? 'bg-violet text-ink animate-pulse' : 'bg-white/10 text-ink hover:bg-violet'
            }`}
          >
            {teamEntranceActive ? 'Stop Team Entrance' : 'Launch Team Entrance Walkout'}
          </button>
        </div>

        {/* Drone Mode + Cameras + Teleport */}
        <div>
          <div className="text-[9px] text-muted uppercase mb-1 flex items-center gap-1">
            <Navigation className="w-3 h-3 text-lime" /> Drone Mode (WASD + Q/E in Free Fly)
          </div>
          <div className="grid grid-cols-4 gap-1 mb-1.5">
            {DRONES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDroneMode(d.id)}
                className={`py-1.5 rounded-lg text-[8px] font-bold uppercase cursor-pointer ${
                  droneMode === d.id ? 'bg-lime text-void' : 'bg-white/5 text-ink/85'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={toggleDirector}
              className={`py-1.5 rounded-lg font-bold uppercase cursor-pointer ${
                directorActive ? 'bg-pink text-ink' : 'bg-white/10 text-ink'
              }`}
            >
              {directorActive ? 'Stop Director' : 'Camera Director'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (activeMode === 'football') {
                  const target = selectedSeatIndex ?? getSeatDataset().sampleUpperSeatIndex;
                  teleportToSeat(target);
                } else if (activeMode === 'cricket') {
                  enterSeatViewPov(
                    activeSeatView ?? getCricketZoneSeatTarget(selectedZoneId ?? 'boundary', activeVenueId),
                    true,
                  );
                } else {
                  enterSeatViewPov(
                    activeSeatView ?? getShowZoneSeatTarget(selectedZoneId ?? 'gapit', activeVenueId),
                    true,
                  );
                }
              }}
              className="py-1.5 rounded-lg bg-violet hover:brightness-110 text-ink font-bold uppercase cursor-pointer"
            >
              ⚡ Teleport Seat
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
