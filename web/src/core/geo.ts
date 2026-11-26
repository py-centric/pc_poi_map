import type { BBox, LatLng } from './types.js';

const EARTH_RADIUS_METERS = 6_371_000;
const DEG_TO_RAD = Math.PI / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLng = (b.lng - a.lng) * DEG_TO_RAD;
  const lat1 = a.lat * DEG_TO_RAD;
  const lat2 = b.lat * DEG_TO_RAD;

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);
  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;
  const clamped = Math.min(1, Math.max(0, h));
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));
}

export function computeBBox(points: readonly LatLng[]): BBox | null {
  if (points.length === 0) return null;
  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;
  for (const pt of points) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }
  return { minLat, minLng, maxLat, maxLng };
}

export function bboxContains(bbox: BBox, point: LatLng): boolean {
  return (
    point.lat >= bbox.minLat &&
    point.lat <= bbox.maxLat &&
    point.lng >= bbox.minLng &&
    point.lng <= bbox.maxLng
  );
}

export function expandBBox(bbox: BBox, padDegrees: number): BBox {
  const pad = Math.max(0, padDegrees);
  return {
    minLat: Math.max(-90, bbox.minLat - pad),
    minLng: Math.max(-180, bbox.minLng - pad),
    maxLat: Math.min(90, bbox.maxLat + pad),
    maxLng: Math.min(180, bbox.maxLng + pad),
  };
}

export function bboxIntersects(a: BBox, b: BBox): boolean {
  return (
    a.minLat <= b.maxLat &&
    a.maxLat >= b.minLat &&
    a.minLng <= b.maxLng &&
    a.maxLng >= b.minLng
  );
}
