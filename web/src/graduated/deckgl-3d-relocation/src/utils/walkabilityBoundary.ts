import type {
  CandidateHome,
  WalkabilityGeoCoordinate,
  WalkabilityRadiusGeoBoundary,
} from '../types.ts';

const EARTH_RADIUS_METERS = 6371000;

function offsetLatLng(
  lat: number,
  lng: number,
  bearingRad: number,
  distanceMeters: number
): WalkabilityGeoCoordinate {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  const angularDist = distanceMeters / EARTH_RADIUS_METERS;

  const destLat = Math.asin(
    Math.sin(latRad) * Math.cos(angularDist) +
      Math.cos(latRad) * Math.sin(angularDist) * Math.cos(bearingRad)
  );
  const destLng =
    lngRad +
    Math.atan2(
      Math.sin(bearingRad) * Math.sin(angularDist) * Math.cos(latRad),
      Math.cos(angularDist) - Math.sin(latRad) * Math.sin(destLat)
    );

  return {
    lat: Number(((destLat * 180) / Math.PI).toFixed(6)),
    lng: Number(((destLng * 180) / Math.PI).toFixed(6)),
  };
}

/**
 * Builds a realistic 15-minute pedestrian walkability geo-boundary polygon around the property.
 */
export function buildWalkabilityRadiusBoundary(
  home: CandidateHome
): WalkabilityRadiusGeoBoundary {
  if (home['walkability-radius'] && home['walkability-radius'].polygonCoordinates.length >= 4) {
    return home['walkability-radius'];
  }

  const baseRadius = Math.max(850, Math.min(1500, home.fifteenMinRadiusMeters || 1200));
  const gridEfficiency = 0.84 + Math.max(0, Math.min(100, home.walkScore || 75)) * 0.0024;
  const effectiveRadius = Math.round(baseRadius * gridEfficiency);

  const poiBearings = (home.walkabilityPois || [])
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
    .map((p) => Math.atan2(p.lng - home.lng, p.lat - home.lat));

  const vertexCount = 24;
  const seed = Math.abs(Math.round((home.lat * 1000 + home.lng * 1000) * 13));
  const polygonCoordinates: WalkabilityGeoCoordinate[] = [];

  for (let i = 0; i < vertexCount; i++) {
    const angle = (i / vertexCount) * Math.PI * 2;
    const gridFactor = 0.92 + 0.08 * Math.abs(Math.cos(angle * 2));
    const organicWave =
      1 + 0.06 * Math.sin(angle * 3 + seed) + 0.04 * Math.cos(angle * 5 - seed);

    let poiBoost = 1;
    for (const b of poiBearings) {
      const diff = Math.abs(Math.atan2(Math.sin(angle - b), Math.cos(angle - b)));
      if (diff < 0.35) {
        poiBoost = Math.max(poiBoost, 1.07);
      }
    }

    const vertexDist = effectiveRadius * gridFactor * organicWave * poiBoost;
    polygonCoordinates.push(offsetLatLng(home.lat, home.lng, angle, vertexDist));
  }

  const firstVertex = polygonCoordinates[0] ?? { lat: home.lat, lng: home.lng };
  const closedRing: [number, number][] = [
    ...polygonCoordinates.map((pt) => [pt.lng, pt.lat] as [number, number]),
    [firstVertex.lng, firstVertex.lat],
  ];

  const areaSqKm = Number(
    (Math.PI * Math.pow(effectiveRadius / 1000, 2) * 0.94).toFixed(2)
  );

  return {
    id: `walkability-zone-${home.id}`,
    radiusMeters: effectiveRadius,
    walkMinutes: 15,
    areaSqKm,
    center: { lat: home.lat, lng: home.lng },
    polygonCoordinates,
    geoJson: {
      type: 'Feature',
      properties: {
        mode: 'polygon',
        walkMinutes: 15,
        radiusMeters: effectiveRadius,
        neighborhood: home.neighborhood,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [closedRing],
      },
    },
  };
}
