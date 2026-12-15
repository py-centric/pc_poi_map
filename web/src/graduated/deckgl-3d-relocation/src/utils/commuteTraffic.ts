import type { CandidateHome, BuyerPreferences } from '../types.ts';

/**
 * Deterministic commuter-corridor traffic density model. Seeded purely by
 * coordinates so heat geometry stays visually stable for a given candidate
 * home and work hub pair. Pure offline math, zero SDK coupling.
 */

export type HubFocus = 'both' | 'p1' | 'p2';

export interface TrafficPoint {
  lng: number;
  lat: number;
  weight: number;
}

export type TrafficLevel = 'Light' | 'Moderate' | 'Heavy';

/** Deterministic pseudo-random generator seeded by coordinates. */
export function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface Corridor {
  targetLat: number;
  targetLng: number;
  congestionFactor: number;
  seedBase: number;
}

function computeCongestion(durationMins: number, rushHourMins: number, mode: string): number {
  const rushRatio = rushHourMins / Math.max(1, durationMins);
  const modeBoost = mode === 'drive' ? 1.15 : mode === 'transit' ? 0.95 : 0.72;
  const durationBoost = Math.min(1.4, 0.75 + durationMins / 40);
  return Math.min(2.2, Math.max(0.55, rushRatio * modeBoost * durationBoost));
}

function isValidHub(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
}

function collectCorridors(home: CandidateHome, preferences: BuyerPreferences, hubFocus: HubFocus): Corridor[] {
  const corridors: Corridor[] = [];
  if ((hubFocus === 'both' || hubFocus === 'p1') && isValidHub(preferences.partner1Work.lat, preferences.partner1Work.lng)) {
    corridors.push({
      targetLat: preferences.partner1Work.lat,
      targetLng: preferences.partner1Work.lng,
      congestionFactor: computeCongestion(
        home.dualCommute.partner1.durationMins,
        home.dualCommute.partner1.rushHourEstimateMins,
        home.dualCommute.partner1.mode
      ),
      seedBase: 101,
    });
  }
  if ((hubFocus === 'both' || hubFocus === 'p2') && isValidHub(preferences.partner2Work.lat, preferences.partner2Work.lng)) {
    corridors.push({
      targetLat: preferences.partner2Work.lat,
      targetLng: preferences.partner2Work.lng,
      congestionFactor: computeCongestion(
        home.dualCommute.partner2.durationMins,
        home.dualCommute.partner2.rushHourEstimateMins,
        home.dualCommute.partner2.mode
      ),
      seedBase: 307,
    });
  }
  return corridors;
}

function corridorPoints(home: CandidateHome, corridor: Corridor): TrafficPoint[] {
  const points: TrafficPoint[] = [];
  const dLat = corridor.targetLat - home.lat;
  const dLng = corridor.targetLng - home.lng;
  const span = Math.hypot(dLat, dLng);
  if (span < 0.0002) return points;

  // Unit perpendicular vector to model arterial corridor width and parallel feeder streets
  const perpLat = -dLng / span;
  const perpLng = dLat / span;
  const lateralScale = Math.min(0.006, Math.max(0.0014, span * 0.09));
  const steps = 28;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const curveOffset = Math.sin(t * Math.PI) * lateralScale * (corridor.seedBase === 101 ? 0.55 : -0.45);
    const baseLat = home.lat + dLat * t + perpLat * curveOffset;
    const baseLng = home.lng + dLng * t + perpLng * curveOffset;

    // Peak traffic density at mid-corridor interchanges (t ~ 0.48) and work hub approach (t ~ 0.88)
    const midCorridorPeak = Math.exp(-Math.pow((t - 0.48) / 0.22, 2));
    const hubApproachPeak = Math.exp(-Math.pow((t - 0.88) / 0.14, 2));
    const baseWeight = (0.35 + 0.85 * midCorridorPeak + 1.05 * hubApproachPeak) * corridor.congestionFactor;

    points.push({ lat: baseLat, lng: baseLng, weight: baseWeight });

    for (let j = 0; j < 3; j++) {
      const s = corridor.seedBase + i * 17 + j * 31 + Math.round(home.lat * 100);
      const jitterAlong = (seededUnit(s) - 0.5) * (span / steps) * 1.4;
      const jitterAcross = (seededUnit(s + 9) - 0.5) * lateralScale * 1.9;
      const weightFactor = 0.45 + seededUnit(s + 19) * 0.65;
      points.push({
        lat: baseLat + (dLat / span) * jitterAlong + perpLat * jitterAcross,
        lng: baseLng + (dLng / span) * jitterAlong + perpLng * jitterAcross,
        weight: baseWeight * weightFactor,
      });
    }
  }
  return points;
}

/**
 * Computes traffic density points along commuter corridor(s) between the
 * candidate home and the user's defined work hub(s), weighted by rush-hour
 * congestion and travel distance.
 */
export function buildTrafficDensityPoints(
  home: CandidateHome,
  preferences: BuyerPreferences,
  hubFocus: HubFocus
): { points: TrafficPoint[]; trafficLevel: TrafficLevel } {
  const corridors = collectCorridors(home, preferences, hubFocus);
  const points: TrafficPoint[] = [];
  let maxFactor = 0.8;
  for (const corridor of corridors) {
    maxFactor = Math.max(maxFactor, corridor.congestionFactor);
    points.push(...corridorPoints(home, corridor));
  }
  const trafficLevel: TrafficLevel = maxFactor >= 1.5 ? 'Heavy' : maxFactor >= 1.1 ? 'Moderate' : 'Light';
  return { points, trafficLevel };
}
