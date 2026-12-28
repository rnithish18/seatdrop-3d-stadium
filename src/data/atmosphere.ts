import type { EventMode } from './venues';

export type WeatherPreset = 'clear' | 'rain' | 'mist' | 'haze';
export type ThemePresetId = 'cyber' | 'solar' | 'ice' | 'sunset';

export interface ThemePalette {
  id: ThemePresetId;
  label: string;
  lime: string;
  pink: string;
  cyan: string;
  violet: string;
  violetBright: string;
}

export const THEME_PALETTES: Record<ThemePresetId, ThemePalette> = {
  cyber: {
    id: 'cyber',
    label: 'Cyber Neon',
    lime: '#c6ff00',
    pink: '#ff2e93',
    cyan: '#22d3ee',
    violet: '#8b5cf6',
    violetBright: '#a78bfa',
  },
  solar: {
    id: 'solar',
    label: 'Solar Gold',
    lime: '#facc15',
    pink: '#fb7185',
    cyan: '#fb923c',
    violet: '#d97706',
    violetBright: '#fcd34d',
  },
  ice: {
    id: 'ice',
    label: 'Ice Matrix',
    lime: '#5eead4',
    pink: '#38bdf8',
    cyan: '#a5f3fc',
    violet: '#3b82f6',
    violetBright: '#93c5fd',
  },
  sunset: {
    id: 'sunset',
    label: 'Desi Sunset',
    lime: '#fde047',
    pink: '#f43f5e',
    cyan: '#f97316',
    violet: '#c026d3',
    violetBright: '#e879f9',
  },
};

export interface FanAvatarConfig {
  jersey: string;
  accent: string;
  headwear: 'none' | 'cap' | 'crown' | 'bandana';
  accessory: 'none' | 'shades' | 'mic';
}

export interface BadgeDef {
  id: string;
  label: string;
  desc: string;
  color: string;
}

export const BADGE_DEFS: BadgeDef[] = [
  { id: 'explorer', label: 'Bowl Scout', desc: 'Opened Fun & Atmosphere Hub', color: '#22D3EE' },
  { id: 'space', label: 'Space Diver', desc: 'Launched Space-to-Stadium dive', color: '#A78BFA' },
  { id: 'pyro', label: 'Pyro Crew', desc: 'Fired fireworks & festival lasers', color: '#FF2E93' },
  { id: 'weather', label: 'Sky Master', desc: 'Switched live stadium weather', color: '#38BDF8' },
  { id: 'chant', label: 'Chant Leader', desc: 'Started a stadium chant wave', color: '#C6FF00' },
  { id: 'holo', label: 'Tactician', desc: 'Activated 3D player holograms', color: '#FACC15' },
  { id: 'director', label: 'Reel Maker', desc: 'Ran AI-style Camera Director', color: '#F472B6' },
  { id: 'theme', label: 'Stylist', desc: 'Customized accent theme palette', color: '#5EEAD4' },
];

export const PASSPORT_VENUES = [
  { id: 'pulse-arena', label: 'Pulse Arena', city: 'Bengaluru', mode: 'Football' },
  { id: 'motera-titan-dome', label: 'Motera Titan Dome', city: 'Ahmedabad', mode: 'Cricket' },
  { id: 'pulse-live-amphidome', label: 'Pulse Live Amphidome', city: 'Mumbai', mode: 'Live Show' },
  { id: 'eastern-colossus', label: 'Eastern Colossus', city: 'Kolkata', mode: 'Derby' },
  { id: 'coromandel-bowl', label: 'Coromandel Bowl', city: 'Chennai', mode: 'Cricket' },
] as const;

export interface FunProgress {
  xp: number;
  stamps: string[];
  badges: string[];
  avatar: FanAvatarConfig;
  theme: ThemePresetId;
}

export const DEFAULT_FUN_PROGRESS: FunProgress = {
  xp: 120,
  stamps: ['pulse-arena'],
  badges: ['explorer'],
  avatar: {
    jersey: '#8B5CF6',
    accent: '#C6FF00',
    headwear: 'cap',
    accessory: 'shades',
  },
  theme: 'cyber',
};

const STORAGE_KEY = 'seatdrop_fun_progress_v1';

export function loadFunProgress(): FunProgress {
  if (typeof window === 'undefined') return DEFAULT_FUN_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FUN_PROGRESS;
    const p = JSON.parse(raw);
    return {
      xp: Number.isFinite(Number(p.xp)) ? Math.max(0, Number(p.xp)) : DEFAULT_FUN_PROGRESS.xp,
      stamps: Array.isArray(p.stamps) ? p.stamps.map(String) : DEFAULT_FUN_PROGRESS.stamps,
      badges: Array.isArray(p.badges) ? p.badges.map(String) : DEFAULT_FUN_PROGRESS.badges,
      avatar: p.avatar && typeof p.avatar === 'object' ? { ...DEFAULT_FUN_PROGRESS.avatar, ...p.avatar } : DEFAULT_FUN_PROGRESS.avatar,
      theme: ['cyber', 'solar', 'ice', 'sunset'].includes(p.theme) ? p.theme : 'cyber',
    };
  } catch {
    return DEFAULT_FUN_PROGRESS;
  }
}

export function saveFunProgress(progress: FunProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export const DEMO_LEADERBOARD_PEERS = [
  { name: 'AaravX', xp: 940, city: 'Mumbai' },
  { name: 'KavyaWaves', xp: 780, city: 'Chennai' },
  { name: 'RohanUltras', xp: 610, city: 'Kolkata' },
  { name: 'MeeraSixes', xp: 450, city: 'Ahmedabad' },
] as const;

export const CHANTS_BY_MODE: Record<EventMode, Array<{ id: string; label: string; boost: number }>> = {
  football: [
    { id: 'vtx', label: 'VORTEX! • 👏👏', boost: 12 },
    { id: 'ole', label: 'OLÉ! OLÉ! OLÉ!', boost: 10 },
    { id: 'neu', label: 'NEON RISE! • ROAR', boost: 11 },
  ],
  cricket: [
    { id: 'six', label: 'SIX! SIX! • DHOL', boost: 14 },
    { id: 'whistle', label: 'WHISTLE • CHENNAI', boost: 12 },
    { id: 'comets', label: 'CO-METS! • 👏👏', boost: 11 },
  ],
  show: [
    { id: 'drop', label: 'DROP IT! • JUMP', boost: 14 },
    { id: 'encore', label: 'EN-CORE! • LIGHTS', boost: 12 },
    { id: 'wave', label: 'WRISTBAND WAVE!', boost: 10 },
  ],
};

export const LINEUPS_BY_MODE: Record<
  EventMode,
  { heading: string; leftTitle: string; left: string[]; rightTitle: string; right: string[] }
> = {
  football: {
    heading: 'Fictional Starting XIs • Midnight Cup',
    leftTitle: 'VORTEX FC (4-3-3)',
    left: ['1. R. Iyer (GK)', '2. A. Verma', '4. D. Nair', '5. K. Menon', '3. S. Joshi', '8. N. Rao (C)', '6. V. Shetty', '10. A. Das', '7. P. Kulkarni', '9. T. Malhotra', '11. Z. Khan'],
    rightTitle: 'NEON UNITED (4-2-3-1)',
    right: ['13. H. Gill (GK)', '2. M. Bose', '4. S. Roy', '5. J. Patel', '3. L. Pillai', '6. A. Bhat', '8. R. Sharma', '14. K. Sen', '10. Y. Gupta (C)', '11. N. Jain', '9. D. Deshmukh'],
  },
  cricket: {
    heading: 'Fictional Match Squads • Indigo T20',
    leftTitle: 'GUJARAT COMETS',
    left: ['A. Patel (C/Bat)', 'V. Shah (WK)', 'R. Desai', 'K. Trivedi', 'S. Rana', 'P. Chauhan', 'M. Jadeja (AR)', 'H. Solanki', 'D. Mehta (Bowl)', 'T. Gohil', 'N. Vaghela'],
    rightTitle: 'DECCAN ROYALS',
    right: ['R. Verma (C/Bowl)', 'S. Reddy (Bat)', 'A. Krishnan', 'K. Naidu', 'V. Rao (WK)', 'M. Tiwari', 'P. Chavan (AR)', 'J. Yadav', 'B. Srinivas', 'L. Kumar', 'H. Sheikh'],
  },
  show: {
    heading: 'Fictional Concert Setlist • Afterglow Tour',
    leftTitle: 'KAIROX (Main Set)',
    left: ['01. Midnight Signal (Intro)', '02. Pulse Horizon', '03. Neon Monsoon', '04. Skyline Drift', '05. Velvet Overdrive', '06. Afterglow Drop (Encore)'],
    rightTitle: 'DJ AANYA & ZER0WAVE',
    right: ['01. Synthwave Overpass', '02. Mumbai Rain Bass', '03. Desi Electric Edit', '04. Laser Pulse 128', '05. Flashlight Finale'],
  },
};

export const SIMULATED_EVENTS_BY_MODE: Record<EventMode, string[]> = {
  football: [
    '74\' • R. Kapoor curls one inches wide of the far post!',
    '75\' • North Stand wave hits peak decibel hype (est.)!',
    '76\' • Counter-attack sparked by VORTEX #10 on the wing!',
    '77\' • Crowd flashlights twinkling across Club Tier T2!',
    '78\' • Neon United wins a dramatic corner kick!',
  ],
  cricket: [
    '18.3 • Lofted straight drive races to the long-on rope!',
    '18.4 • Dhol section sparks a full-bowl chant wave!',
    '18.5 • Short ball pulled high into the Six-Hit Upper Deck (est.)!',
    '19.0 • Over complete — 18 needed off the final 6 balls (DEMO)!',
  ],
  show: [
    '21:14 • Laser sweep synced across all 3 LED wing walls!',
    '21:16 • GA Standing Pit hits max bounce energy!',
    '21:18 • Wristband wave switches to electric encore hue!',
    '21:21 • Final synth drop queued in 30 seconds (DEMO)!',
  ],
};

export const DIRECTOR_SHOTS: Array<{
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}> = [
  { label: 'Hero Orbit', position: [195, 145, 200], target: [0, 8, 0], fov: 46 },
  { label: 'Touchline Sweep', position: [-42, 4.5, 28], target: [34, 8, -10], fov: 56 },
  { label: 'VIP Glass Suite', position: [0, 14, 62], target: [0, 2, -16], fov: 58 },
  { label: 'Corner Drama', position: [60, 5.2, 41], target: [0, 1.5, 0], fov: 60 },
  { label: 'Reverse Aerial', position: [-165, 95, -140], target: [0, 10, 0], fov: 48 },
];
