export type EventMode = 'football' | 'cricket' | 'show';

export type VenueId =
  | 'pulse-arena'
  | 'eastern-colossus'
  | 'motera-titan-dome'
  | 'marine-bay-oval'
  | 'coromandel-bowl'
  | 'garden-city-pavilion'
  | 'hooghly-gardens'
  | 'pulse-live-amphidome'
  | 'marina-nights-arena';

export type ShowTheme = 'edm' | 'bollywood' | 'regional';
export type IndianCity = 'Bengaluru' | 'Ahmedabad' | 'Mumbai' | 'Chennai' | 'Kolkata';
export type LanguageCategory =
  | 'English'
  | 'Hindi'
  | 'Tamil'
  | 'Telugu'
  | 'Bengali'
  | 'Kannada'
  | 'Gujarati'
  | 'Multi-lingual';

export interface VenueZoneOption {
  id: string;
  label: string;
  category: string;
  priceInr: number;
  seatsLeft: number;
  badge?: string;
  blurb: string;
}

export interface VenueRecord {
  id: VenueId;
  mode: EventMode;
  name: string;
  city: IndianCity;
  languages: LanguageCategory[];
  /** Explicit non-official inspiration notice required for India edition */
  inspiredBy: string;
  capacityLabel: string;
  seatRenderCount: string;
  startingPriceInr: number;
  dateLabel: string;
  gatesOpen: string;
  accentPrimary: string;
  accentSecondary: string;
  accentTertiary: string;
  /** Event title & fictional matchup or artist lineup */
  eventTitle: string;
  eventSubtitle: string;
  competitionOrTour: string;
  homeOrHeadliner: string;
  awayOrSupport: string;
  /** Optional cricket live demo stats */
  cricketStats?: {
    battingTeam: string;
    score: string;
    overs: string;
    runRate: string;
    target: string;
    lastSixBalls: string[];
    striker: string;
    bowler: string;
    chantLabel: string;
  };
  /** Optional concert / artist details */
  showDetails?: {
    defaultTheme: ShowTheme;
    headliner: string;
    supportActs: string[];
    setTime: string;
    duration: string;
    vibeNote: string;
    acousticNote: string;
  };
  /** Optional football details */
  footballDetails?: {
    homeShort: string;
    awayShort: string;
    scoreHome: number;
    scoreAway: number;
    clock: string;
    isDerby: boolean;
  };
  zones: VenueZoneOption[];
  isFlagship: boolean;
  tag: string;
}

export const MODE_META: Record<
  EventMode,
  {
    id: EventMode;
    label: string;
    tagline: string;
    accent: string;
    bowlShape: string;
  }
> = {
  football: {
    id: 'football',
    label: 'Football',
    tagline: 'Rectangular pitch • Ultras • Derby nights',
    accent: '#8B5CF6',
    bowlShape: 'Superellipse bowl (60,304 seats)',
  },
  cricket: {
    id: 'cricket',
    label: 'Cricket',
    tagline: 'Giant oval • Boundary hunts • Sixes & chants',
    accent: '#C6FF00',
    bowlShape: 'Oversized circular/oval dome',
  },
  show: {
    id: 'show',
    label: 'Live Shows',
    tagline: 'Main stage • Lasers • GA pit & wristbands',
    accent: '#FF2E93',
    bowlShape: 'Concert amphidome with thrust stage',
  },
};

export const SHOW_THEME_META: Record<
  ShowTheme,
  {
    id: ShowTheme;
    label: string;
    primary: string;
    secondary: string;
    accent: string;
    laser: string;
    banner: string;
  }
> = {
  edm: {
    id: 'edm',
    label: 'EDM',
    primary: '#22D3EE',
    secondary: '#8B5CF6',
    accent: '#C6FF00',
    laser: '#22D3EE',
    banner: 'NEON FREQUENCY • DROP LIVE',
  },
  bollywood: {
    id: 'bollywood',
    label: 'Bollywood',
    primary: '#FF2E93',
    secondary: '#F59E0B',
    accent: '#FDE047',
    laser: '#FF2E93',
    banner: 'DESI ELECTRIC • ENCORE NIGHT',
  },
  regional: {
    id: 'regional',
    label: 'Regional',
    primary: '#10B981',
    secondary: '#F97316',
    accent: '#FDE047',
    laser: '#10B981',
    banner: 'ROOTS X BASS • LIVE SESSION',
  },
};

export const CITIES: Array<'All' | IndianCity> = [
  'All',
  'Ahmedabad',
  'Mumbai',
  'Chennai',
  'Bengaluru',
  'Kolkata',
];

export const LANGUAGES: Array<'All' | LanguageCategory> = [
  'All',
  'English',
  'Hindi',
  'Tamil',
  'Telugu',
  'Bengali',
  'Kannada',
  'Gujarati',
  'Multi-lingual',
];

export const VENUES: VenueRecord[] = [
  // 1. Original flagship football demo (UNCHANGED)
  {
    id: 'pulse-arena',
    mode: 'football',
    name: 'PULSE ARENA',
    city: 'Bengaluru',
    languages: ['English', 'Kannada'],
    inspiredBy: 'Original fictional arena (default demo)',
    capacityLabel: '60,304',
    seatRenderCount: '60,304 instanced seats',
    startingPriceInr: 1299,
    dateLabel: 'SAT • 26 DEC • 8:00 PM IST',
    gatesOpen: '6:00 PM IST',
    accentPrimary: '#8B5CF6',
    accentSecondary: '#FF2E93',
    accentTertiary: '#C6FF00',
    eventTitle: 'VORTEX FC vs NEON UNITED',
    eventSubtitle: 'Midnight Cup • Semi-Final',
    competitionOrTour: 'MIDNIGHT CUP • SEMI-FINAL',
    homeOrHeadliner: 'VORTEX FC',
    awayOrSupport: 'NEON UNITED',
    footballDetails: {
      homeShort: 'VTX',
      awayShort: 'NEU',
      scoreHome: 2,
      scoreAway: 1,
      clock: '74:12',
      isDerby: false,
    },
    zones: [
      { id: 't1', label: 'Lower Bowl', category: 'Seated', priceInr: 2499, seatsLeft: 14200, blurb: 'Pitch-side noise & tunnel energy' },
      { id: 't2', label: 'Club Tier', category: 'Seated', priceInr: 3999, seatsLeft: 13100, blurb: 'Prime tactical midline angle' },
      { id: 't3', label: 'Upper Deck', category: 'Seated', priceInr: 1299, seatsLeft: 14804, blurb: 'Budget panorama of the full bowl' },
    ],
    isFlagship: true,
    tag: 'DEFAULT DEMO',
  },

  // 2. Salt Lake-inspired football derby
  {
    id: 'eastern-colossus',
    mode: 'football',
    name: 'EASTERN COLOSSUS',
    city: 'Kolkata',
    languages: ['Bengali', 'Hindi', 'English'],
    inspiredBy: 'Inspired by Salt Lake Stadium, not official',
    capacityLabel: '68,000',
    seatRenderCount: '60,304 instanced bowl (re-skinned derby)',
    startingPriceInr: 899,
    dateLabel: 'SUN • 10 JAN • 7:30 PM IST',
    gatesOpen: '5:15 PM IST',
    accentPrimary: '#EF4444',
    accentSecondary: '#FDE047',
    accentTertiary: '#22D3EE',
    eventTitle: 'EASTERN TIGERS FC vs METRO UNITED',
    eventSubtitle: 'Kolkata Floodlight Derby (Fictional)',
    competitionOrTour: 'CITY DERBY CUP • FINAL',
    homeOrHeadliner: 'EASTERN TIGERS FC',
    awayOrSupport: 'METRO UNITED',
    footballDetails: {
      homeShort: 'ETF',
      awayShort: 'MTU',
      scoreHome: 1,
      scoreAway: 1,
      clock: '82:40',
      isDerby: true,
    },
    zones: [
      { id: 't1', label: 'Supporter End', category: 'Ultras', priceInr: 899, seatsLeft: 8900, badge: 'DERBY', blurb: 'Split-bowl tifo & flags' },
      { id: 't2', label: 'Derby Club', category: 'Seated', priceInr: 2199, seatsLeft: 6200, blurb: 'Halfway line sightline' },
      { id: 't3', label: 'Top Gallery', category: 'Budget', priceInr: 599, seatsLeft: 9100, blurb: 'Classic Kolkata roaring canopy' },
    ],
    isFlagship: false,
    tag: 'DERBY EDITION',
  },

  // 3. Flagship Cricket Venue #1 — Narendra Modi Stadium inspired
  {
    id: 'motera-titan-dome',
    mode: 'cricket',
    name: 'MOTERA TITAN DOME',
    city: 'Ahmedabad',
    languages: ['Gujarati', 'Hindi', 'Telugu', 'English'],
    inspiredBy: 'Inspired by Narendra Modi Stadium, not official',
    capacityLabel: '1,32,000',
    seatRenderCount: 'Oversized 3-tier circular instanced bowl (12,632 low-poly seat markers)',
    startingPriceInr: 999,
    dateLabel: 'SAT • 16 JAN • 7:00 PM IST',
    gatesOpen: '4:30 PM IST',
    accentPrimary: '#C6FF00',
    accentSecondary: '#38BDF8',
    accentTertiary: '#FF2E93',
    eventTitle: 'GUJARAT COMETS vs DECCAN ROYALS',
    eventSubtitle: 'T20 Prime Night Clash (Fictional)',
    competitionOrTour: 'INDIGO T20 LEAGUE • MATCH 24',
    homeOrHeadliner: 'GUJARAT COMETS',
    awayOrSupport: 'DECCAN ROYALS',
    cricketStats: {
      battingTeam: 'GCM',
      score: '186/4',
      overs: '18.2',
      runRate: '10.15',
      target: '204 (18 needed off 10)',
      lastSixBalls: ['6', '4', '1', '0', '6', '2'],
      striker: 'A. Patel 68* (34)',
      bowler: 'R. Verma 2/34',
      chantLabel: 'CO-METS! • 👏👏 • SIX!',
    },
    zones: [
      { id: 'boundary', label: 'Boundary Rope Lower', category: 'Catch Zone', priceInr: 2499, seatsLeft: 4810, badge: 'EST. CATCH', blurb: 'Front-row deep mid-wicket & long-on boundary seats' },
      { id: 'sixzone', label: 'Six-Hit Upper Deck', category: 'Upper Tier', priceInr: 999, seatsLeft: 9640, badge: 'SIX ZONE', blurb: 'Behind sight screen & deep cow corner landing zone' },
      { id: 'pavilion', label: 'Pavilion Club Box', category: 'Hospitality', priceInr: 6499, seatsLeft: 420, badge: 'VIP', blurb: 'Straight-down-the-pitch glass pavilion view' },
      { id: 'fanzone', label: 'Fan Zone Terrace', category: 'Social', priceInr: 1499, seatsLeft: 2150, blurb: 'Drumline bay, jersey stalls & giant replay wall' },
    ],
    isFlagship: true,
    tag: 'FLAGSHIP CRICKET',
  },

  // 4. Wankhede-inspired cricket venue
  {
    id: 'marine-bay-oval',
    mode: 'cricket',
    name: 'MARINE BAY OVAL',
    city: 'Mumbai',
    languages: ['Hindi', 'English', 'Multi-lingual'],
    inspiredBy: 'Inspired by Wankhede Stadium, not official',
    capacityLabel: '33,100',
    seatRenderCount: 'Shared oversized cricket 3D bowl (Mumbai theme)',
    startingPriceInr: 1499,
    dateLabel: 'TUE • 19 JAN • 7:30 PM IST',
    gatesOpen: '5:30 PM IST',
    accentPrimary: '#38BDF8',
    accentSecondary: '#F59E0B',
    accentTertiary: '#C6FF00',
    eventTitle: 'BAY SHARKS vs CAPITAL BOLTS',
    eventSubtitle: 'Sea-Breeze Night Fixture (Fictional)',
    competitionOrTour: 'INDIGO T20 LEAGUE • MATCH 29',
    homeOrHeadliner: 'BAY SHARKS',
    awayOrSupport: 'CAPITAL BOLTS',
    cricketStats: {
      battingTeam: 'BYS',
      score: '154/2',
      overs: '14.4',
      runRate: '10.50',
      target: '198 (44 needed off 32)',
      lastSixBalls: ['4', '1', '6', '1', '4', '0'],
      striker: 'S. Kulkarni 74* (41)',
      bowler: 'K. Nair 1/28',
      chantLabel: 'SHARKS! • MUM-BAI!',
    },
    zones: [
      { id: 'boundary', label: 'Sea Stand Lower', category: 'Catch Zone', priceInr: 2899, seatsLeft: 1840, badge: 'EST. CATCH', blurb: 'Iconic loud deep square-leg stand' },
      { id: 'sixzone', label: 'Upper Deck North', category: 'Upper Tier', priceInr: 1499, seatsLeft: 2920, badge: 'SIX ZONE', blurb: 'High arc over straight boundary' },
      { id: 'pavilion', label: 'Club Pavilion Lounge', category: 'Hospitality', priceInr: 7299, seatsLeft: 180, badge: 'VIP', blurb: 'Classic coastal club box' },
      { id: 'fanzone', label: 'Harbour Fan Zone', category: 'Social', priceInr: 1799, seatsLeft: 760, blurb: 'Chant deck & street-food lane' },
    ],
    isFlagship: false,
    tag: 'MUMBAI NIGHTS',
  },

  // 5. Chepauk-inspired cricket venue
  {
    id: 'coromandel-bowl',
    mode: 'cricket',
    name: 'COROMANDEL BOWL',
    city: 'Chennai',
    languages: ['Tamil', 'English'],
    inspiredBy: 'Inspired by Chepauk (MA Chidambaram), not official',
    capacityLabel: '38,200',
    seatRenderCount: 'Shared oversized cricket 3D bowl (Chennai theme)',
    startingPriceInr: 1199,
    dateLabel: 'FRI • 22 JAN • 7:00 PM IST',
    gatesOpen: '4:45 PM IST',
    accentPrimary: '#FACC15',
    accentSecondary: '#F97316',
    accentTertiary: '#C6FF00',
    eventTitle: 'MARINA KINGS vs GARDENBLAZE XI',
    eventSubtitle: 'Yellow Sea Whistle Night (Fictional)',
    competitionOrTour: 'INDIGO T20 LEAGUE • MATCH 33',
    homeOrHeadliner: 'MARINA KINGS',
    awayOrSupport: 'GARDENBLAZE XI',
    cricketStats: {
      battingTeam: 'MNK',
      score: '172/5',
      overs: '17.1',
      runRate: '10.02',
      target: '189 (17 needed off 17)',
      lastSixBalls: ['2', '6', '1', 'W', '4', '1'],
      striker: 'V. Subramanian 52* (29)',
      bowler: 'D. Rao 2/29',
      chantLabel: 'WHISTLE! • MA-RI-NA!',
    },
    zones: [
      { id: 'boundary', label: 'Whistle Lower Ring', category: 'Catch Zone', priceInr: 2299, seatsLeft: 2100, badge: 'EST. CATCH', blurb: 'Wall of yellow whistles at the rope' },
      { id: 'sixzone', label: 'Beach End Upper', category: 'Upper Tier', priceInr: 1199, seatsLeft: 3400, badge: 'SIX ZONE', blurb: 'Deep spin-tracker six landing deck' },
      { id: 'pavilion', label: 'Marina Pavilion Box', category: 'Hospitality', priceInr: 5999, seatsLeft: 240, badge: 'VIP', blurb: 'Shaded breeze suite behind bowler arm' },
      { id: 'fanzone', label: 'Chepauk Vibe Zone', category: 'Social', priceInr: 1599, seatsLeft: 890, blurb: 'Percussion circle & filter-coffee lounge' },
    ],
    isFlagship: false,
    tag: 'TAMIL EDITION',
  },

  // 6. Chinnaswamy-inspired cricket venue
  {
    id: 'garden-city-pavilion',
    mode: 'cricket',
    name: 'GARDEN CITY PAVILION',
    city: 'Bengaluru',
    languages: ['Kannada', 'English', 'Hindi'],
    inspiredBy: 'Inspired by Chinnaswamy Stadium, not official',
    capacityLabel: '40,000',
    seatRenderCount: 'Shared oversized cricket 3D bowl (Bengaluru theme)',
    startingPriceInr: 1399,
    dateLabel: 'SUN • 24 JAN • 7:30 PM IST',
    gatesOpen: '5:30 PM IST',
    accentPrimary: '#EF4444',
    accentSecondary: '#A78BFA',
    accentTertiary: '#C6FF00',
    eventTitle: 'GARDENBLAZE XI vs WESTERN HURRICANES',
    eventSubtitle: 'Short-Boundary Six Fest (Fictional)',
    competitionOrTour: 'INDIGO T20 LEAGUE • MATCH 36',
    homeOrHeadliner: 'GARDENBLAZE XI',
    awayOrSupport: 'WESTERN HURRICANES',
    cricketStats: {
      battingTeam: 'GBX',
      score: '211/3',
      overs: '19.0',
      runRate: '11.11',
      target: '1st Innings (Final Over)',
      lastSixBalls: ['6', '6', '2', '4', '1', '6'],
      striker: 'N. Gowda 91* (43)',
      bowler: 'M. Singh 1/49',
      chantLabel: 'BLAZE! • EE SALA!',
    },
    zones: [
      { id: 'boundary', label: 'Roofline Lower Bow', category: 'Catch Zone', priceInr: 2999, seatsLeft: 1420, badge: 'EST. CATCH', blurb: 'Short fences mean frequent six action' },
      { id: 'sixzone', label: 'Solar Roof Terrace', category: 'Upper Tier', priceInr: 1399, seatsLeft: 2610, badge: 'SIX ZONE', blurb: 'Prime trajectory deck above deep square' },
      { id: 'pavilion', label: 'Silicon Club Suite', category: 'Hospitality', priceInr: 6899, seatsLeft: 165, badge: 'VIP', blurb: 'Elevated glass suite facing straight drive' },
      { id: 'fanzone', label: 'Namma Fan Terrace', category: 'Social', priceInr: 1899, seatsLeft: 620, blurb: 'Live DJ breaks & chant banners' },
    ],
    isFlagship: false,
    tag: 'KANNADA EDITION',
  },

  // 7. Eden Gardens-inspired cricket venue
  {
    id: 'hooghly-gardens',
    mode: 'cricket',
    name: 'HOOGHLY GARDENS',
    city: 'Kolkata',
    languages: ['Bengali', 'Hindi', 'English'],
    inspiredBy: 'Inspired by Eden Gardens, not official',
    capacityLabel: '66,000',
    seatRenderCount: 'Shared oversized cricket 3D bowl (Kolkata theme)',
    startingPriceInr: 899,
    dateLabel: 'WED • 27 JAN • 7:00 PM IST',
    gatesOpen: '4:30 PM IST',
    accentPrimary: '#A855F7',
    accentSecondary: '#FACC15',
    accentTertiary: '#C6FF00',
    eventTitle: 'HOWRAH KNIGHTS vs MARINA KINGS',
    eventSubtitle: 'Classic Floodlight Roar (Fictional)',
    competitionOrTour: 'INDIGO T20 LEAGUE • MATCH 41',
    homeOrHeadliner: 'HOWRAH KNIGHTS',
    awayOrSupport: 'MARINA KINGS',
    cricketStats: {
      battingTeam: 'HWK',
      score: '164/4',
      overs: '16.3',
      runRate: '9.94',
      target: '180 (16 needed off 21)',
      lastSixBalls: ['1', '4', '0', '6', '2', '4'],
      striker: 'R. Banerjee 61* (38)',
      bowler: 'P. Iyer 2/27',
      chantLabel: 'KNIGHTS! • CHOLO!',
    },
    zones: [
      { id: 'boundary', label: 'Garden Lower Ring', category: 'Catch Zone', priceInr: 1999, seatsLeft: 3250, badge: 'EST. CATCH', blurb: 'Electric deep cover & long-off arc' },
      { id: 'sixzone', label: 'High Court Upper', category: 'Upper Tier', priceInr: 899, seatsLeft: 5900, badge: 'SIX ZONE', blurb: 'Towering upper tier packed with chants' },
      { id: 'pavilion', label: 'Heritage Pavilion', category: 'Hospitality', priceInr: 5499, seatsLeft: 290, badge: 'VIP', blurb: 'Classic straight sightline box' },
      { id: 'fanzone', label: 'Riverfront Fan Zone', category: 'Social', priceInr: 1299, seatsLeft: 1380, blurb: 'Chant banners, kathi rolls & hype screens' },
    ],
    isFlagship: false,
    tag: 'BENGALI EDITION',
  },

  // 8. Flagship Live Show Venue #1
  {
    id: 'pulse-live-amphidome',
    mode: 'show',
    name: 'PULSE LIVE AMPHIDOME',
    city: 'Mumbai',
    languages: ['English', 'Hindi', 'Multi-lingual'],
    inspiredBy: 'Inspired by major Indian stadium concert tours, not official',
    capacityLabel: '48,000',
    seatRenderCount: 'Main stage + GA pit + instanced stands',
    startingPriceInr: 1999,
    dateLabel: 'SAT • 30 JAN • 7:00 PM IST',
    gatesOpen: '4:30 PM IST',
    accentPrimary: '#FF2E93',
    accentSecondary: '#22D3EE',
    accentTertiary: '#C6FF00',
    eventTitle: 'KAIROX × DJ AANYA',
    eventSubtitle: 'Afterglow India Dome Tour (Fictional)',
    competitionOrTour: 'AFTERGLOW TOUR 2027',
    homeOrHeadliner: 'KAIROX',
    awayOrSupport: 'DJ AANYA • ZER0WAVE',
    showDetails: {
      defaultTheme: 'edm',
      headliner: 'KAIROX (Fictional Electronic Duo)',
      supportActs: ['DJ AANYA (Bollywood × Bass)', 'ZER0WAVE (Synth Opener)'],
      setTime: '7:00 PM – 11:00 PM IST',
      duration: '4 hrs • 3 live sets',
      vibeNote: 'Synced LED wristbands, laser sweep & confetti finale',
      acousticNote: 'No acoustic rating shown (no verified measurement data)',
    },
    zones: [
      { id: 'frontrow', label: 'Front-Row Barrier', category: 'Standing', priceInr: 6999, seatsLeft: 214, badge: 'FRONT ROW', blurb: 'Directly against the thrust stage rail' },
      { id: 'gapit', label: 'GA Standing Pit', category: 'General Admission', priceInr: 2499, seatsLeft: 3420, badge: 'GA PIT', blurb: 'Main floor energy under lasers & wristbands' },
      { id: 'vipdeck', label: 'VIP Elevated Deck', category: 'Hospitality', priceInr: 9499, seatsLeft: 185, badge: 'VIP DECK', blurb: 'Raised lounge terrace with straight LED view' },
      { id: 'backstage', label: 'Backstage Lounge Pass', category: 'All-Access Demo', priceInr: 14999, seatsLeft: 18, badge: 'BACKSTAGE', blurb: 'Side-stage compound preview (DEMO)' },
      { id: 'balcony', label: 'Seated Bowl Balcony', category: 'Seated', priceInr: 1999, seatsLeft: 8910, blurb: 'Full panoramic view of LED walls & crowd wave' },
    ],
    isFlagship: true,
    tag: 'FLAGSHIP SHOW',
  },

  // 9. Regional / Bollywood live show showcase
  {
    id: 'marina-nights-arena',
    mode: 'show',
    name: 'MARINA NIGHTS ARENA',
    city: 'Chennai',
    languages: ['Tamil', 'Hindi', 'Multi-lingual'],
    inspiredBy: 'Inspired by South India mega concert nights, not official',
    capacityLabel: '42,000',
    seatRenderCount: 'Shared concert 3D amphidome (Regional theme)',
    startingPriceInr: 1499,
    dateLabel: 'FRI • 05 FEB • 6:30 PM IST',
    gatesOpen: '4:00 PM IST',
    accentPrimary: '#10B981',
    accentSecondary: '#F97316',
    accentTertiary: '#FDE047',
    eventTitle: 'THE KAVERI SOUND',
    eventSubtitle: 'Roots × Bass Live Homecoming (Fictional)',
    competitionOrTour: 'SOUTH ECHOES LIVE 2027',
    homeOrHeadliner: 'THE KAVERI SOUND',
    awayOrSupport: 'MEERA & THE DRUMLINE',
    showDetails: {
      defaultTheme: 'regional',
      headliner: 'THE KAVERI SOUND (Fictional Collective)',
      supportActs: ['Meera & The Drumline', 'Nakshatra Collective'],
      setTime: '6:30 PM – 10:30 PM IST',
      duration: '4 hrs • Live brass & synth',
      vibeNote: 'Regional percussion meets stadium flashlight wave',
      acousticNote: 'No acoustic rating shown (no verified measurement data)',
    },
    zones: [
      { id: 'frontrow', label: 'Front-Row Stage Rail', category: 'Standing', priceInr: 5499, seatsLeft: 180, badge: 'FRONT ROW', blurb: 'Closest possible view of live drums & visuals' },
      { id: 'gapit', label: 'GA Floor Pit', category: 'General Admission', priceInr: 1999, seatsLeft: 4120, badge: 'GA PIT', blurb: 'Open dance floor with wristband wave' },
      { id: 'vipdeck', label: 'VIP Sky Deck', category: 'Hospitality', priceInr: 7999, seatsLeft: 142, badge: 'VIP DECK', blurb: 'Reserved lounge platform facing main wall' },
      { id: 'backstage', label: 'Backstage Green Pass', category: 'All-Access Demo', priceInr: 12499, seatsLeft: 12, badge: 'BACKSTAGE', blurb: 'Backstage compound side preview (DEMO)' },
      { id: 'balcony', label: 'Upper Seated Circle', category: 'Seated', priceInr: 1499, seatsLeft: 7640, blurb: 'Relaxed full-arena light show view' },
    ],
    isFlagship: false,
    tag: 'REGIONAL LIVE',
  },
];

export const DEFAULT_VENUE_ID: VenueId = 'pulse-arena';

export function getVenueById(id: VenueId): VenueRecord {
  return VENUES.find((v) => v.id === id) ?? VENUES[0];
}
