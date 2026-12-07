import type { PeakCommuteBreakdown, PeakModeCommuteItem, WalkabilityPoi } from '../types.ts';

/**
 * Computes geodesic distance in kilometers between two lat/lng coordinates (EPSG:4326).
 */
export function getHaversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Generates an array of LatLng coordinates forming a 15-minute walk boundary circle.
 * Average walking speed: 4.8 km/h = 80 m/min -> 15 min = 1,200 meters.
 */
export function generateWalkabilityCircle(
  centerLat: number,
  centerLng: number,
  radiusMeters: number = 1200,
  pointsCount: number = 48,
  altitude: number = 5
): Array<{ lat: number; lng: number; altitude: number }> {
  const coordinates: Array<{ lat: number; lng: number; altitude: number }> = [];
  const earthRadius = 6378137;

  for (let i = 0; i <= pointsCount; i++) {
    const angle = (i * 2 * Math.PI) / pointsCount;
    const organicRadius =
      radiusMeters * (1 + 0.04 * Math.sin(angle * 3) + 0.02 * Math.cos(angle * 5));
    const dLat = (organicRadius * Math.cos(angle)) / earthRadius;
    const dLng =
      (organicRadius * Math.sin(angle)) /
      (earthRadius * Math.cos((centerLat * Math.PI) / 180));

    const lat = centerLat + (dLat * 180) / Math.PI;
    const lng = centerLng + (dLng * 180) / Math.PI;

    coordinates.push({ lat, lng, altitude });
  }

  return coordinates;
}

/**
 * Calculates realistic commute travel time in minutes based on distance and mode.
 */
export function estimateCommuteDuration(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  mode: 'transit' | 'drive' | 'bike' | 'walk' = 'transit'
): { durationMins: number; distanceKm: number; routeSummary: string } {
  const directDistanceKm = getHaversineDistanceKm(originLat, originLng, destLat, destLng);
  const urbanDistanceKm = directDistanceKm * 1.32;

  let speedKmH = 28;
  let baseWaitTransferMins = 3;
  let summary = 'Direct City Transit Route';

  switch (mode) {
    case 'transit':
      speedKmH = 26;
      baseWaitTransferMins = directDistanceKm > 4 ? 6 : 3;
      summary = directDistanceKm > 6 ? 'Metro Express + Short Walk' : 'Rapid Bus / Light Rail';
      break;
    case 'drive':
      speedKmH = directDistanceKm > 8 ? 42 : 24;
      baseWaitTransferMins = 2;
      summary = directDistanceKm > 8 ? 'Arterial Highway / Expressway' : 'City Boulevards';
      break;
    case 'bike':
      speedKmH = 16;
      baseWaitTransferMins = 1;
      summary = 'Designated Bike Corridors & Greenways';
      break;
    case 'walk':
      speedKmH = 4.8;
      baseWaitTransferMins = 0;
      summary = 'Pedestrian Sidewalks';
      break;
  }

  const travelMins = Math.round((urbanDistanceKm / speedKmH) * 60 + baseWaitTransferMins);

  return {
    durationMins: Math.max(4, travelMins),
    distanceKm: parseFloat(urbanDistanceKm.toFixed(1)),
    routeSummary: summary,
  };
}

export interface RushHourPrediction {
  baseMins: number;
  peakMins: number;
  increaseMins: number;
  increasePct: number;
  severity: 'low' | 'moderate' | 'high';
  peakWindow: string;
  mode: 'transit' | 'drive' | 'bike' | 'walk';
  tip: string;
}

/**
 * Predicts expected commute time increase during weekday peak rush hours
 * (7:45-9:15 AM & 5:00-6:30 PM) based on corridor distance, travel mode,
 * and neighborhood density/vibe.
 */
export function predictRushHourCommuteImpact(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  mode: 'transit' | 'drive' | 'bike' | 'walk' = 'transit',
  vibe?: string
): RushHourPrediction {
  const base = estimateCommuteDuration(originLat, originLng, destLat, destLng, mode);
  const directKm = getHaversineDistanceKm(originLat, originLng, destLat, destLng);

  const isDenseCore = vibe === 'urban-vibrant' || vibe === 'vibrant-urban' || vibe === 'tech-modern';
  const isCalmSuburban =
    vibe === 'quiet-residential' ||
    vibe === 'leafy-suburban' ||
    vibe === 'quiet-scenic' ||
    vibe === 'coastal-scenic';
  const densityAdj = isDenseCore ? 0.06 : isCalmSuburban ? -0.03 : 0.02;

  let surgeRatio = 0.15;
  switch (mode) {
    case 'drive': {
      const distanceFactor = Math.min(0.24, directKm * 0.018);
      surgeRatio = 0.28 + distanceFactor + densityAdj;
      break;
    }
    case 'transit': {
      const distanceFactor = Math.min(0.08, directKm * 0.006);
      surgeRatio = 0.14 + distanceFactor + Math.max(0, densityAdj * 0.5);
      break;
    }
    case 'bike': {
      surgeRatio = 0.06 + Math.max(0, densityAdj * 0.3);
      break;
    }
    case 'walk': {
      surgeRatio = 0.04;
      break;
    }
  }

  const rawIncrease = Math.round(base.durationMins * surgeRatio);
  const increaseMins = mode === 'walk' ? Math.max(0, rawIncrease) : Math.max(1, rawIncrease);
  const peakMins = base.durationMins + increaseMins;
  const increasePct = Math.round((increaseMins / Math.max(1, base.durationMins)) * 100);

  const severity: RushHourPrediction['severity'] =
    increaseMins >= 10 || increasePct >= 38
      ? 'high'
      : increaseMins >= 5 || increasePct >= 20
      ? 'moderate'
      : 'low';

  let tip = 'Consistent travel time even during weekday peak hours.';
  if (mode === 'drive' && severity !== 'low') {
    const transitPeak = estimateCommuteDuration(originLat, originLng, destLat, destLng, 'transit');
    const transitPeakTotal =
      transitPeak.durationMins + Math.max(1, Math.round(transitPeak.durationMins * 0.18));
    if (transitPeakTotal < peakMins - 2) {
      tip = `Peak transit (~${transitPeakTotal}m) saves ~${peakMins - transitPeakTotal}m over rush-hour driving.`;
    } else {
      tip = 'Departing before 7:30 AM or after 9:15 AM avoids the heaviest arterial bottlenecks.';
    }
  } else if (mode === 'transit' && severity === 'moderate') {
    tip = 'Allow a small buffer for peak platform crowding and transfer headways.';
  } else if (mode === 'transit' && severity === 'high') {
    tip = 'Express lines or an earlier departure help bypass peak-hour transfer delays.';
  } else if (mode === 'bike') {
    tip = 'Cycling stays largely insulated from rush-hour road congestion.';
  }

  return {
    baseMins: base.durationMins,
    peakMins,
    increaseMins,
    increasePct,
    severity,
    peakWindow: '7:45-9:15 AM | 5:00-6:30 PM',
    mode,
    tip,
  };
}

/**
 * Computes a complete Peak-Hours multi-modal commute breakdown (Driving, Public Transit, Biking).
 */
export function buildPeakCommuteBreakdown(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  destinationLabel: string,
  vibe?: string,
  currentHomeLat?: number,
  currentHomeLng?: number
): PeakCommuteBreakdown {
  const buildModeItem = (
    mode: 'drive' | 'transit' | 'bike',
    label: 'Driving' | 'Public Transit' | 'Biking'
  ): PeakModeCommuteItem => {
    const baseEst = estimateCommuteDuration(originLat, originLng, destLat, destLng, mode);
    const peakEst = predictRushHourCommuteImpact(originLat, originLng, destLat, destLng, mode, vibe);

    let currentHomePeakMins: number | undefined;
    if (
      typeof currentHomeLat === 'number' &&
      typeof currentHomeLng === 'number' &&
      (currentHomeLat !== 0 || currentHomeLng !== 0)
    ) {
      const currentPeakEst = predictRushHourCommuteImpact(
        currentHomeLat,
        currentHomeLng,
        destLat,
        destLng,
        mode,
        vibe
      );
      currentHomePeakMins = currentPeakEst.peakMins;
    }

    return {
      mode,
      label,
      offPeakMins: peakEst.baseMins,
      peakHoursMins: peakEst.peakMins,
      peakSurgeMins: peakEst.increaseMins,
      currentHomePeakMins,
      distanceKm: baseEst.distanceKm,
      routeSummary: baseEst.routeSummary,
    };
  };

  return {
    destinationLabel,
    peakWindow: '7:45-9:15 AM | 5:00-6:30 PM',
    driving: buildModeItem('drive', 'Driving'),
    publicTransit: buildModeItem('transit', 'Public Transit'),
    biking: buildModeItem('bike', 'Biking'),
  };
}

export function formatWalkTime(mins: number): string {
  if (mins <= 1) return '1 min walk';
  return `${mins} min walk`;
}

export function getCategoryStyle(category: WalkabilityPoi['category']): {
  bg: string;
  text: string;
  border: string;
  pinColor: string;
  icon: string;
} {
  switch (category) {
    case 'cafe':
      return {
        bg: 'bg-amber-500/15',
        text: 'text-amber-300',
        border: 'border-amber-500/30',
        pinColor: '#F59E0B',
        icon: 'cafe',
      };
    case 'school':
      return {
        bg: 'bg-blue-500/15',
        text: 'text-blue-300',
        border: 'border-blue-500/30',
        pinColor: '#3B82F6',
        icon: 'school',
      };
    case 'park':
      return {
        bg: 'bg-emerald-500/15',
        text: 'text-emerald-300',
        border: 'border-emerald-500/30',
        pinColor: '#10B981',
        icon: 'park',
      };
    case 'transit':
      return {
        bg: 'bg-purple-500/15',
        text: 'text-purple-300',
        border: 'border-purple-500/30',
        pinColor: '#A855F7',
        icon: 'transit',
      };
    case 'grocery':
      return {
        bg: 'bg-rose-500/15',
        text: 'text-rose-300',
        border: 'border-rose-500/30',
        pinColor: '#F43F5E',
        icon: 'grocery',
      };
    case 'dining':
      return {
        bg: 'bg-orange-500/15',
        text: 'text-orange-300',
        border: 'border-orange-500/30',
        pinColor: '#FB923C',
        icon: 'dining',
      };
    default:
      return {
        bg: 'bg-slate-500/15',
        text: 'text-slate-300',
        border: 'border-slate-500/30',
        pinColor: '#94A3B8',
        icon: 'pin',
      };
  }
}
