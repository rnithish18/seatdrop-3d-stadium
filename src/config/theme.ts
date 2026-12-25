export type TimeOfDay = 'day' | 'golden' | 'night';

export const PALETTE = {
  void: '#07060D',
  voidElev: '#100E1B',
  ink: '#F6F4FF',
  muted: '#9E97B8',
  violet: '#8B5CF6',
  violetBright: '#A78BFA',
  lime: '#C6FF00',
  pink: '#FF2E93',
  cyan: '#22D3EE',
  sold: '#2E2B3D',
  vipGold: '#F5B942',
} as const;

export interface LightingPreset {
  id: TimeOfDay;
  label: string;
  bg: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  ambientIntensity: number;
  ambientColor: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  fillPos: [number, number, number];
  beamOpacity: number;
  floodEmissive: number;
  ringEmissive: number;
  parkLightIntensity: number;
  pitchBoost: number;
}

export const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  night: {
    id: 'night',
    label: 'Night',
    bg: '#06050C',
    fogColor: '#0A0718',
    fogNear: 680,
    fogFar: 1380,
    skyTop: '#04030A',
    skyMid: '#0F0924',
    skyHorizon: '#2B1145',
    ambientIntensity: 0.56,
    ambientColor: '#9888E0',
    hemiSky: '#4B3696',
    hemiGround: '#1E192D',
    hemiIntensity: 0.96,
    keyColor: '#F0F5FF',
    keyIntensity: 2.35,
    keyPos: [35, 130, 50],
    fillColor: '#A855F7',
    fillIntensity: 0.88,
    fillPos: [-95, 75, -85],
    beamOpacity: 0.055,
    floodEmissive: 4.0,
    ringEmissive: 2.4,
    parkLightIntensity: 1.0,
    pitchBoost: 1.25,
  },
  golden: {
    id: 'golden',
    label: 'Golden Hour',
    bg: '#241328',
    fogColor: '#5B2B3F',
    fogNear: 500,
    fogFar: 1160,
    skyTop: '#241C4F',
    skyMid: '#A63D5E',
    skyHorizon: '#FF9A56',
    ambientIntensity: 0.6,
    ambientColor: '#FFB899',
    hemiSky: '#FF9F6E',
    hemiGround: '#2A1D35',
    hemiIntensity: 1.05,
    keyColor: '#FFD19A',
    keyIntensity: 2.6,
    keyPos: [190, 58, 70],
    fillColor: '#8B5CF6',
    fillIntensity: 0.7,
    fillPos: [-110, 60, -80],
    beamOpacity: 0.06,
    floodEmissive: 2.2,
    ringEmissive: 1.8,
    parkLightIntensity: 0.6,
    pitchBoost: 1.0,
  },
  day: {
    id: 'day',
    label: 'Day',
    bg: '#8FBBE8',
    fogColor: '#B8D4F2',
    fogNear: 540,
    fogFar: 1220,
    skyTop: '#2D6CC4',
    skyMid: '#77B2EE',
    skyHorizon: '#DFEEFF',
    ambientIntensity: 0.78,
    ambientColor: '#FFFFFF',
    hemiSky: '#DDF0FF',
    hemiGround: '#3E5540',
    hemiIntensity: 1.15,
    keyColor: '#FFF7E8',
    keyIntensity: 2.8,
    keyPos: [110, 170, 90],
    fillColor: '#B6D4FF',
    fillIntensity: 0.85,
    fillPos: [-110, 80, -80],
    beamOpacity: 0.0,
    floodEmissive: 0.5,
    ringEmissive: 1.0,
    parkLightIntensity: 0.15,
    pitchBoost: 0.95,
  },
};
