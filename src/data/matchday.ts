import type { StandId } from '../config/stadiumConfig';
import type { TimeOfDay } from '../config/theme';

export type TwinCategory =
  | 'gate'
  | 'food'
  | 'merch'
  | 'restroom'
  | 'medical'
  | 'exit'
  | 'parking'
  | 'accessible';

export type MatchdayPhase = 'arrival' | 'gates' | 'kickoff' | 'halftime' | 'exit';

export interface TwinPoi {
  id: string;
  label: string;
  short: string;
  category: TwinCategory;
  /** World coords on exterior concourse / Tier 1 edge */
  x: number;
  y: number;
  z: number;
  color: string;
  note: string;
  standHint?: StandId;
}

export const CATEGORY_COLOR: Record<TwinCategory, string> = {
  gate: '#C6FF00',
  food: '#F59E0B',
  merch: '#A78BFA',
  restroom: '#38BDF8',
  medical: '#EF4444',
  exit: '#10B981',
  parking: '#22D3EE',
  accessible: '#06B6D4',
};

export const TWIN_POIS: TwinPoi[] = [
  // 4 Primary Gates
  { id: 'gate-a', label: 'Gate A — North Entry', short: 'GA', category: 'gate', x: 0, y: 8, z: -116, color: '#C6FF00', note: 'Fastest for North Stand (est. 4m walk)', standHint: 'N' },
  { id: 'gate-b', label: 'Gate B — East Entry', short: 'GB', category: 'gate', x: 138, y: 8, z: 0, color: '#C6FF00', note: 'Fastest for East End (est. 3m walk)', standHint: 'E' },
  { id: 'gate-c', label: 'Gate C — South Entry', short: 'GC', category: 'gate', x: 0, y: 8, z: 116, color: '#C6FF00', note: 'Fastest for South & VIP (est. 4m walk)', standHint: 'S' },
  { id: 'gate-d', label: 'Gate D — West Entry', short: 'GD', category: 'gate', x: -138, y: 8, z: 0, color: '#C6FF00', note: 'Fastest for West End (est. 3m walk)', standHint: 'W' },
  // Food stalls
  { id: 'food-1', label: 'Pulse Street Bites (NE)', short: 'F1', category: 'food', x: 96, y: 8, z: -88, color: '#F59E0B', note: 'Masala fries, nachos & cold coffee' },
  { id: 'food-2', label: 'Neon Cantina (SW)', short: 'F2', category: 'food', x: -96, y: 8, z: 88, color: '#F59E0B', note: 'Loaded wraps & chilled sodas' },
  // Merch booths
  { id: 'merch-1', label: 'Official Drop Booth (SE)', short: 'M1', category: 'merch', x: 102, y: 8, z: 86, color: '#A78BFA', note: 'Fictional jerseys, caps & scarves' },
  // Restrooms, Medical & Emergency Exits
  { id: 'wc-1', label: 'Restrooms North Plaza', short: 'WC', category: 'restroom', x: -48, y: 7, z: -112, color: '#38BDF8', note: 'Step-free stalls available' },
  { id: 'wc-2', label: 'Restrooms South Plaza', short: 'WC', category: 'restroom', x: 48, y: 7, z: 112, color: '#38BDF8', note: 'Family washroom included' },
  { id: 'med-1', label: 'First Aid & Medical Bay', short: 'MED', category: 'medical', x: -102, y: 8, z: -84, color: '#EF4444', note: 'Staffed medical kiosk (demo map)' },
  { id: 'exit-1', label: 'Emergency Exit SE-1', short: 'EX', category: 'exit', x: 126, y: 7, z: 54, color: '#10B981', note: 'Wide illuminated egress lane' },
  { id: 'exit-2', label: 'Emergency Exit NW-2', short: 'EX', category: 'exit', x: -126, y: 7, z: -54, color: '#10B981', note: 'Wide illuminated egress lane' },
  // Parking lots
  { id: 'park-1', label: 'P1 North EV Lot', short: 'P1', category: 'parking', x: -35, y: 6, z: -162, color: '#22D3EE', note: 'EV chargers • ₹299 DEMO' },
  { id: 'park-2', label: 'P2 East Covered', short: 'P2', category: 'parking', x: 178, y: 6, z: -38, color: '#22D3EE', note: 'Shaded deck • ₹399 DEMO' },
  { id: 'park-3', label: 'P3 South Open', short: 'P3', category: 'parking', x: 35, y: 6, z: 162, color: '#22D3EE', note: 'Closest to VIP gate • ₹249 DEMO' },
  { id: 'park-4', label: 'P4 Accessible Priority', short: 'P4', category: 'parking', x: -176, y: 6, z: 32, color: '#06B6D4', note: 'Step-free ramp • ₹0 DEMO' },
  // Accessible wheelchair bays (Tier 1 edge)
  { id: 'acc-1', label: 'Wheelchair Bay — South T1', short: '♿', category: 'accessible', x: 0, y: 12, z: 68, color: '#06B6D4', note: 'Lift C access • Companion seat' },
  { id: 'acc-2', label: 'Wheelchair Bay — North T1', short: '♿', category: 'accessible', x: 0, y: 12, z: -68, color: '#06B6D4', note: 'Lift A access • Companion seat' },
];

export interface ParkingSlot {
  id: string;
  poiId: string;
  gateId: string;
  name: string;
  priceInr: number;
  spotsLeft: number;
  note: string;
}

export const PARKING_SLOTS: ParkingSlot[] = [
  { id: 'park-1', poiId: 'park-1', gateId: 'gate-a', name: 'P1 North EV Lot', priceInr: 299, spotsLeft: 18, note: 'Fast chargers • 6m walk to Gate A (est.)' },
  { id: 'park-2', poiId: 'park-2', gateId: 'gate-b', name: 'P2 East Covered', priceInr: 399, spotsLeft: 11, note: 'Covered deck • 5m walk to Gate B (est.)' },
  { id: 'park-3', poiId: 'park-3', gateId: 'gate-c', name: 'P3 South Open', priceInr: 249, spotsLeft: 29, note: 'Best for VIP & South • 5m walk (est.)' },
  { id: 'park-4', poiId: 'park-4', gateId: 'gate-d', name: 'P4 Accessible Priority', priceInr: 0, spotsLeft: 8, note: 'Step-free curb drop to Gate D & Lift' },
];

export interface ShopItem {
  id: string;
  kind: 'food' | 'merch';
  name: string;
  priceInr: number;
  pickupPoi: string;
  tag: string;
}

export const FOOD_MENU: ShopItem[] = [
  { id: 'fd-vada', kind: 'food', name: 'Mumbai Vada Pav Duo', priceInr: 149, pickupPoi: 'F2 SW Cantina', tag: 'STREET' },
  { id: 'fd-bajji', kind: 'food', name: 'Mirchi Bajji Basket (Telugu Classic)', priceInr: 179, pickupPoi: 'F1 NE Bites', tag: 'SPICY' },
  { id: 'fd-roll', kind: 'food', name: 'Kolkata Paneer Kathi Roll', priceInr: 249, pickupPoi: 'F1 NE Bites', tag: 'ROLL' },
  { id: 'fd-dabeli', kind: 'food', name: 'Kutchi Dabeli Crunch', priceInr: 159, pickupPoi: 'F2 SW Cantina', tag: 'LOCAL' },
  { id: 'fd-coffee', kind: 'food', name: 'Madras Filter Cold Coffee', priceInr: 199, pickupPoi: 'F2 SW Cantina', tag: 'CHILL' },
];

export const MERCH_ITEMS: ShopItem[] = [
  { id: 'mr-jersey', kind: 'merch', name: 'VORTEX FC Away Jersey (Fictional)', priceInr: 1799, pickupPoi: 'M1 SE Booth', tag: 'DROP' },
  { id: 'mr-scarf', kind: 'merch', name: 'NEON UNITED Derby Scarf', priceInr: 699, pickupPoi: 'M1 SE Booth', tag: 'LIMITED' },
  { id: 'mr-cap', kind: 'merch', name: 'PULSE ARENA Dad Cap', priceInr: 549, pickupPoi: 'M1 SE Booth', tag: 'NEW' },
  { id: 'mr-poster', kind: 'merch', name: 'Midnight Cup Foil Poster', priceInr: 399, pickupPoi: 'M1 SE Booth', tag: 'COLLECT' },
];

export const ALL_SHOP_ITEMS: ShopItem[] = [...FOOD_MENU, ...MERCH_ITEMS];

export function getClosestGate(stand: StandId | null): TwinPoi {
  const hint = stand ?? 'S';
  return TWIN_POIS.find((p) => p.category === 'gate' && p.standHint === hint) ?? TWIN_POIS[2];
}

export function getSmartGateQueues(): Array<{ id: string; label: string; waitMin: number; status: string }> {
  return [
    { id: 'gate-a', label: 'Gate A (North)', waitMin: 4, status: 'FAST' },
    { id: 'gate-b', label: 'Gate B (East)', waitMin: 2, status: 'CLEAR' },
    { id: 'gate-c', label: 'Gate C (South)', waitMin: 7, status: 'BUSY' },
    { id: 'gate-d', label: 'Gate D (West)', waitMin: 3, status: 'FAST' },
  ];
}

export interface MatchdayPhaseInfo {
  id: MatchdayPhase;
  label: string;
  time: string;
  timeOfDay: TimeOfDay;
  energy: number;
  gateQueue: string;
  summary: string;
}

export const MATCHDAY_PHASES: MatchdayPhaseInfo[] = [
  {
    id: 'arrival',
    label: 'Arrival',
    time: '5:30 PM',
    timeOfDay: 'golden',
    energy: 32,
    gateQueue: '2 min est.',
    summary: 'Parking lots open; merch booths & photo plaza warming up.',
  },
  {
    id: 'gates',
    label: 'Gates Open',
    time: '6:15 PM',
    timeOfDay: 'golden',
    energy: 54,
    gateQueue: '7 min est.',
    summary: 'Peak entry flow across Gates A–D; food stalls active.',
  },
  {
    id: 'kickoff',
    label: 'Kickoff',
    time: '8:00 PM',
    timeOfDay: 'night',
    energy: 86,
    gateQueue: '1 min est.',
    summary: 'Full bowl floodlights, chants loud, aisles clearing.',
  },
  {
    id: 'halftime',
    label: 'Halftime',
    time: '8:47 PM',
    timeOfDay: 'night',
    energy: 68,
    gateQueue: 'Concourse busy',
    summary: 'Snack stalls & restrooms spike; pre-order pickup recommended.',
  },
  {
    id: 'exit',
    label: 'Full Time / Exit',
    time: '9:55 PM',
    timeOfDay: 'night',
    energy: 44,
    gateQueue: '12 min egress est.',
    summary: 'Follow green emergency exit lanes & step-free lifts to parking.',
  },
];
