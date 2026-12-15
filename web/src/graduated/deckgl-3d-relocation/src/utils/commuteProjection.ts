/**
 * Deterministic Web Mercator (EPSG:3857) fit projection for the sovereign
 * commute schematic. Pure math: identical inputs produce identical pixels,
 * fully offline, zero SDK coupling.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface FitProjection {
  project(point: GeoPoint): { x: number; y: number };
  unproject(x: number, y: number): GeoPoint;
}

const TILE_SIZE = 256;
const MAX_LAT = 85.05112878;

function clampLat(lat: number): number {
  return Math.min(MAX_LAT, Math.max(-MAX_LAT, lat));
}

function toWorld(lat: number, lng: number): { x: number; y: number } {
  const latRad = (clampLat(lat) * Math.PI) / 180;
  const siny = Math.sin(latRad);
  return {
    x: TILE_SIZE * (0.5 + lng / 360),
    y: TILE_SIZE * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)),
  };
}

function fromWorld(x: number, y: number): GeoPoint {
  const lng = (x / TILE_SIZE - 0.5) * 360;
  const n = Math.PI - (2 * Math.PI * y) / TILE_SIZE;
  return { lat: clampLat((180 / Math.PI) * Math.atan(Math.sinh(n))), lng };
}

/**
 * Builds a projection that frames all points inside width x height with
 * padding. A single point (or empty set) falls back to a centered zoom 13 view.
 */
export function fitProjection(
  points: GeoPoint[],
  width: number,
  height: number,
  padding = 28
): FitProjection {
  const valid = points.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  const center =
    valid.length > 0
      ? {
          lat: valid.reduce((sum, p) => sum + p.lat, 0) / valid.length,
          lng: valid.reduce((sum, p) => sum + p.lng, 0) / valid.length,
        }
      : { lat: 0, lng: 0 };
  let zoom = 13;
  if (valid.length > 1) {
    const lats = valid.map((p) => p.lat);
    const lngs = valid.map((p) => p.lng);
    const lngSpan = Math.max(...lngs) - Math.min(...lngs);
    const ySpan =
      Math.abs(toWorld(Math.max(...lats), center.lng).y - toWorld(Math.min(...lats), center.lng).y) /
      TILE_SIZE;
    const usableW = Math.max(48, width - padding * 2);
    const usableH = Math.max(48, height - padding * 2);
    const zoomX = Math.log2((usableW / TILE_SIZE) * (360 / Math.max(lngSpan, 1e-9)));
    const zoomY = Math.log2(usableH / TILE_SIZE / Math.max(ySpan, 1e-9));
    zoom = Math.min(18, Math.max(2, Math.floor(Math.min(zoomX, zoomY))));
  }
  const scale = Math.pow(2, zoom);
  const centerWorld = toWorld(center.lat, center.lng);
  return {
    project(point: GeoPoint) {
      const world = toWorld(point.lat, point.lng);
      return {
        x: width / 2 + (world.x - centerWorld.x) * scale,
        y: height / 2 + (world.y - centerWorld.y) * scale,
      };
    },
    unproject(x: number, y: number) {
      return fromWorld(
        centerWorld.x + (x - width / 2) / scale,
        centerWorld.y + (y - height / 2) / scale
      );
    },
  };
}
