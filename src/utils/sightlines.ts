import { PITCH } from '../config/stadiumConfig';
import { LIGHTING_PRESETS, type TimeOfDay } from '../config/theme';
import type { SeatRecord } from '../data/seats';

export type SightlineGoalSide = 'left' | 'right';

export interface SightlineEstimates {
  distanceMetersEst: number;
  elevationDegEst: number;
  offCenterDegEst: number;
  sunGlareLabel: string;
  sunGlareLevel: 'none' | 'low' | 'mid' | 'high';
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function computeSightlineEstimates(
  seat: SeatRecord,
  goalSide: SightlineGoalSide,
  timeOfDay: TimeOfDay,
): SightlineEstimates {
  const gx = goalSide === 'right' ? PITCH.length * 0.5 : -PITCH.length * 0.5;
  const eyeY = seat.y + 1.18;
  const dx = gx - seat.x;
  const dy = 1.2 - eyeY;
  const dz = -seat.z;

  const horiz = Math.hypot(dx, dz);
  const dist3d = Math.hypot(dx, dy, dz);
  const elev = Math.abs((Math.atan2(dy, horiz) * 180) / Math.PI);

  const toCenterLen = Math.hypot(-seat.x, -seat.z) || 1;
  const dotGoal = (dx * -seat.x + dz * -seat.z) / ((horiz || 1) * toCenterLen);
  const offCenter = Math.round((Math.acos(clamp(dotGoal, -1, 1)) * 180) / Math.PI);

  if (timeOfDay === 'night') {
    return {
      distanceMetersEst: Math.round(dist3d),
      elevationDegEst: Math.round(elev),
      offCenterDegEst: offCenter,
      sunGlareLabel: 'None (Night, est.)',
      sunGlareLevel: 'none',
    };
  }

  const sunPos = LIGHTING_PRESETS[timeOfDay].keyPos;
  const sunLen = Math.hypot(sunPos[0], sunPos[1], sunPos[2]) || 1;
  const sunX = sunPos[0] / sunLen;
  const sunY = sunPos[1] / sunLen;
  const sunZ = sunPos[2] / sunLen;
  const sunHoriz = Math.hypot(sunX, sunZ) || 1;
  const viewHoriz = Math.hypot(dx, dz) || 1;
  const align = (dx / viewHoriz) * (sunX / sunHoriz) + (dz / viewHoriz) * (sunZ / sunHoriz);
  const lowSunFactor = 1 - Math.min(1, sunY / 0.85);
  const glareScore = Math.max(0, align) * (0.45 + 0.55 * lowSunFactor);

  if (glareScore > 0.62) {
    return {
      distanceMetersEst: Math.round(dist3d),
      elevationDegEst: Math.round(elev),
      offCenterDegEst: offCenter,
      sunGlareLabel: 'High — sun ahead (est.)',
      sunGlareLevel: 'high',
    };
  }
  if (glareScore > 0.32) {
    return {
      distanceMetersEst: Math.round(dist3d),
      elevationDegEst: Math.round(elev),
      offCenterDegEst: offCenter,
      sunGlareLabel: 'Moderate side glare (est.)',
      sunGlareLevel: 'mid',
    };
  }
  return {
    distanceMetersEst: Math.round(dist3d),
    elevationDegEst: Math.round(elev),
    offCenterDegEst: offCenter,
    sunGlareLabel: 'Low (est.)',
    sunGlareLevel: 'low',
  };
}
