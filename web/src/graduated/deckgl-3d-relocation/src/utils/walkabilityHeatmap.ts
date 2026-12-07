import type { CandidateHome } from '../types.ts';
import { generateWalkabilityCircle, getHaversineDistanceKm } from './geoUtils.ts';

export interface WalkabilityPoiPoint {
  lat: number;
  lng: number;
  categoryType?: string;
  rating?: number;
  walkMinutes?: number;
  title?: string;
}

export interface WalkabilityIsoRing {
  id: string;
  minutes: 5 | 10 | 15;
  radiusMeters: number;
  label: string;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  coordinates3D: Array<{ lat: number; lng: number; altitude: number }>;
}

export interface WalkabilityHeatCell {
  id: string;
  center: { lat: number; lng: number };
  walkMinutes: number;
  walkIntensity: number;
  zoneTier: 'peak' | 'high' | 'moderate' | 'outer';
  nearbyPoiCount: number;
  fillColor3D: string;
  fillColor2D: string;
  fillOpacity2D: number;
  strokeColor: string;
  coordinates3D: Array<{ lat: number; lng: number; altitude: number }>;
  coordinates2D: Array<[number, number]>;
}

export interface DeckHeatmapPoint {
  position: [number, number];
  weight: number;
}

export interface WalkabilityHeatmapDataset {
  radiusMeters: number;
  isoRings: WalkabilityIsoRing[];
  hexCells: WalkabilityHeatCell[];
  geoJson: {
    type: 'FeatureCollection';
    features: Array<{
      type: 'Feature';
      properties: Record<string, unknown>;
      geometry: {
        type: 'Polygon';
        coordinates: Array<Array<[number, number]>>;
      };
    }>;
  };
  deckHeatmapPoints: DeckHeatmapPoint[];
  summary: {
    walkablePoiCount: number;
    peakHotspotCount: number;
    avgIntensity: number;
    radiusMeters: number;
  };
}

const EARTH_RADIUS_M = 6378137;

function offsetLatLng(
  originLat: number,
  originLng: number,
  northMeters: number,
  eastMeters: number
): { lat: number; lng: number } {
  const dLat = (northMeters / EARTH_RADIUS_M) * (180 / Math.PI);
  const cosLat = Math.max(0.15, Math.cos((originLat * Math.PI) / 180));
  const dLng = (eastMeters / (EARTH_RADIUS_M * cosLat)) * (180 / Math.PI);
  return {
    lat: originLat + dLat,
    lng: originLng + dLng,
  };
}

function getPoiWeight(categoryType?: string, rating?: number): number {
  const ratingBoost = rating ? Math.max(0.85, Math.min(1.25, rating / 4.2)) : 1.0;
  switch (categoryType) {
    case 'transit':
      return 1.35 * ratingBoost;
    case 'cafe':
    case 'dining':
      return 1.2 * ratingBoost;
    case 'grocery':
      return 1.25 * ratingBoost;
    case 'park':
      return 1.15 * ratingBoost;
    case 'school':
      return 1.1 * ratingBoost;
    case 'home':
      return 1.5;
    default:
      return 1.0 * ratingBoost;
  }
}

export function getWalkabilityHeatStyle(intensity: number): {
  zoneTier: 'peak' | 'high' | 'moderate' | 'outer';
  fillColor3D: string;
  fillColor2D: string;
  fillOpacity2D: number;
  strokeColor: string;
} {
  if (intensity >= 78) {
    return {
      zoneTier: 'peak',
      fillColor3D: 'rgba(249, 115, 22, 0.42)',
      fillColor2D: '#f97316',
      fillOpacity2D: 0.44,
      strokeColor: 'rgba(255, 237, 213, 0.72)',
    };
  }
  if (intensity >= 58) {
    return {
      zoneTier: 'high',
      fillColor3D: 'rgba(245, 158, 11, 0.34)',
      fillColor2D: '#f59e0b',
      fillOpacity2D: 0.34,
      strokeColor: 'rgba(254, 243, 199, 0.62)',
    };
  }
  if (intensity >= 38) {
    return {
      zoneTier: 'moderate',
      fillColor3D: 'rgba(16, 185, 129, 0.28)',
      fillColor2D: '#10b981',
      fillOpacity2D: 0.26,
      strokeColor: 'rgba(209, 250, 229, 0.55)',
    };
  }
  return {
    zoneTier: 'outer',
    fillColor3D: 'rgba(6, 182, 212, 0.20)',
    fillColor2D: '#06b6d4',
    fillOpacity2D: 0.18,
    strokeColor: 'rgba(207, 250, 254, 0.48)',
  };
}

/**
 * Builds a complete 15-minute (1,200m) walkability heatmap dataset for 3D isochrones,
 * GeoJSON Data Layer styling, and @deck.gl/aggregation-layers HeatmapLayer.
 */
export function buildWalkabilityHeatmapDataset(
  home: CandidateHome,
  pois: WalkabilityPoiPoint[]
): WalkabilityHeatmapDataset {
  const radiusMeters = home.fifteenMinRadiusMeters || 1200;
  const centerLat = home.lat;
  const centerLng = home.lng;
  const baseWalkFactor = Math.max(0.45, Math.min(1.0, (home.walkScore || 82) / 100));

  const relevantPois = pois.filter((p) => {
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return false;
    const distKm = getHaversineDistanceKm(centerLat, centerLng, p.lat, p.lng);
    return distKm <= (radiusMeters * 1.25) / 1000;
  });

  const walkablePoiCount = relevantPois.filter((p) => {
    if (p.categoryType === 'home') return false;
    return getHaversineDistanceKm(centerLat, centerLng, p.lat, p.lng) <= radiusMeters / 1000;
  }).length;

  const isoRings: WalkabilityIsoRing[] = [
    {
      id: 'walk-iso-15m',
      minutes: 15,
      radiusMeters,
      label: '15-min Walk Boundary (1.2 km)',
      fillColor: 'rgba(6, 182, 212, 0.12)',
      strokeColor: 'rgba(34, 211, 238, 0.92)',
      strokeWidth: 4,
      coordinates3D: generateWalkabilityCircle(centerLat, centerLng, radiusMeters, 54, 2),
    },
    {
      id: 'walk-iso-10m',
      minutes: 10,
      radiusMeters: Math.round(radiusMeters * 0.67),
      label: '10-min Core Walk Zone (800 m)',
      fillColor: 'rgba(16, 185, 129, 0.15)',
      strokeColor: 'rgba(52, 211, 153, 0.90)',
      strokeWidth: 3.5,
      coordinates3D: generateWalkabilityCircle(
        centerLat,
        centerLng,
        Math.round(radiusMeters * 0.67),
        48,
        4
      ),
    },
    {
      id: 'walk-iso-5m',
      minutes: 5,
      radiusMeters: Math.round(radiusMeters * 0.34),
      label: '5-min Immediate Walk Core (400 m)',
      fillColor: 'rgba(245, 158, 11, 0.22)',
      strokeColor: 'rgba(251, 191, 36, 0.95)',
      strokeWidth: 3.5,
      coordinates3D: generateWalkabilityCircle(
        centerLat,
        centerLng,
        Math.round(radiusMeters * 0.34),
        40,
        6
      ),
    },
  ];

  const hexRadiusM = Math.max(135, Math.round(radiusMeters * 0.135));
  const horizStepM = hexRadiusM * 1.5;
  const vertStepM = hexRadiusM * Math.sqrt(3);
  const gridRange = Math.ceil(radiusMeters / horizStepM) + 1;

  const hexCells: WalkabilityHeatCell[] = [];
  let cellIdx = 0;

  for (let col = -gridRange; col <= gridRange; col++) {
    for (let row = -gridRange; row <= gridRange; row++) {
      const eastM = col * horizStepM;
      const northM = row * vertStepM + (Math.abs(col) % 2 === 1 ? vertStepM / 2 : 0);
      const distFromHomeM = Math.hypot(eastM, northM);

      if (distFromHomeM > radiusMeters - hexRadiusM * 0.32) continue;

      const cellCenter = offsetLatLng(centerLat, centerLng, northM, eastM);
      const walkMinutes = Math.max(1, Math.min(15, Math.round(distFromHomeM / 80)));
      const homeProximityScore = Math.exp(-Math.pow(distFromHomeM / (radiusMeters * 0.72), 1.65));

      let poiInfluence = 0;
      let nearbyPoiCount = 0;
      for (const poi of relevantPois) {
        const dKm = getHaversineDistanceKm(cellCenter.lat, cellCenter.lng, poi.lat, poi.lng);
        const dM = dKm * 1000;
        if (dM <= 360 && poi.categoryType !== 'home') {
          nearbyPoiCount += 1;
        }
        if (dM <= 580) {
          const weight = getPoiWeight(poi.categoryType, poi.rating);
          poiInfluence += weight * Math.exp(-Math.pow(dM / 285, 2));
        }
      }

      const normalizedPoiBoost = Math.min(1, poiInfluence / 2.6);
      const rawIntensity =
        (homeProximityScore * 52 + normalizedPoiBoost * 48) * (0.68 + 0.32 * baseWalkFactor);
      const walkIntensity = Math.max(18, Math.min(99, Math.round(rawIntensity)));
      const heatStyle = getWalkabilityHeatStyle(walkIntensity);

      const visualHexR = hexRadiusM * 0.94;
      const coordinates3D: Array<{ lat: number; lng: number; altitude: number }> = [];
      const coordinates2D: Array<[number, number]> = [];
      const cellAlt = 3 + Math.round((walkIntensity / 100) * 6);

      for (let v = 0; v < 6; v++) {
        const angleRad = (Math.PI / 180) * (60 * v);
        const vx = eastM + visualHexR * Math.cos(angleRad);
        const vy = northM + visualHexR * Math.sin(angleRad);
        const pt = offsetLatLng(centerLat, centerLng, vy, vx);
        coordinates3D.push({ lat: pt.lat, lng: pt.lng, altitude: cellAlt });
        coordinates2D.push([pt.lng, pt.lat]);
      }
      coordinates3D.push({ ...coordinates3D[0] });
      coordinates2D.push([...coordinates2D[0]]);

      hexCells.push({
        id: `walk-hex-${cellIdx++}`,
        center: cellCenter,
        walkMinutes,
        walkIntensity,
        zoneTier: heatStyle.zoneTier,
        nearbyPoiCount,
        fillColor3D: heatStyle.fillColor3D,
        fillColor2D: heatStyle.fillColor2D,
        fillOpacity2D: heatStyle.fillOpacity2D,
        strokeColor: heatStyle.strokeColor,
        coordinates3D,
        coordinates2D,
      });
    }
  }

  const isoBoundary2D: Array<[number, number]> = isoRings[0].coordinates3D.map((c) => [c.lng, c.lat]);
  const geoJsonFeatures: WalkabilityHeatmapDataset['geoJson']['features'] = [
    {
      type: 'Feature',
      properties: {
        featureRole: 'walkability-boundary',
        walkMinutes: 15,
        radiusMeters,
        walkIntensity: 15,
        zoneTier: 'outer',
        label: '15-Minute Walkability Boundary',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [isoBoundary2D],
      },
    },
    ...hexCells.map((cell) => ({
      type: 'Feature' as const,
      properties: {
        featureRole: 'walkability-heat-cell',
        id: cell.id,
        walkMinutes: cell.walkMinutes,
        walkIntensity: cell.walkIntensity,
        zoneTier: cell.zoneTier,
        nearbyPoiCount: cell.nearbyPoiCount,
        fillColor2D: cell.fillColor2D,
        fillOpacity2D: cell.fillOpacity2D,
        strokeColor: cell.strokeColor,
      },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [cell.coordinates2D],
      },
    })),
  ];

  const deckHeatmapPoints: DeckHeatmapPoint[] = [
    { position: [centerLng, centerLat], weight: 4.5 },
    ...relevantPois.map((poi) => ({
      position: [poi.lng, poi.lat] as [number, number],
      weight: getPoiWeight(poi.categoryType, poi.rating) * 2.4,
    })),
    ...hexCells
      .filter((c) => c.walkIntensity >= 35)
      .map((cell) => ({
        position: [cell.center.lng, cell.center.lat] as [number, number],
        weight: (cell.walkIntensity / 100) * 1.9,
      })),
  ];

  const peakHotspotCount = hexCells.filter(
    (c) => c.zoneTier === 'peak' || c.zoneTier === 'high'
  ).length;
  const avgIntensity =
    hexCells.length > 0
      ? Math.round(hexCells.reduce((acc, c) => acc + c.walkIntensity, 0) / hexCells.length)
      : Math.round(home.walkScore || 80);

  return {
    radiusMeters,
    isoRings,
    hexCells,
    geoJson: {
      type: 'FeatureCollection',
      features: geoJsonFeatures,
    },
    deckHeatmapPoints,
    summary: {
      walkablePoiCount,
      peakHotspotCount,
      avgIntensity,
      radiusMeters,
    },
  };
}
