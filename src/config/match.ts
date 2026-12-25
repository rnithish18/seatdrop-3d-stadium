export const MATCH = {
  brand: 'SEATDROP',
  venue: 'PULSE ARENA',
  city: 'BENGALURU',
  home: {
    name: 'VORTEX FC',
    short: 'VTX',
    color: '#8B5CF6',
    accent: '#C6FF00',
  },
  away: {
    name: 'NEON UNITED',
    short: 'NEU',
    color: '#FF2E93',
    accent: '#22D3EE',
  },
  dateLabel: 'SAT • 26 DEC • 8:00 PM IST',
  competition: 'MIDNIGHT CUP • SEMI-FINAL',
  mockClock: '74:12',
  mockScore: { home: 2, away: 1 },
} as const;

export const COPY = {
  pickPrompt: 'Pick your spot',
  goodView: 'This view goes hard',
  locked: 'Locked in',
  sold: 'Gone. Too slow.',
  dropCta: 'Drop your ticket',
  phaseNote: 'PHASE 1 • BOWL INSPECT',
} as const;
