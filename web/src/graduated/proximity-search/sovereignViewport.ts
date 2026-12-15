import type { Coordinates } from './types.ts';
import { latLngToScreenPixel, calculateDistance, type TravelModeOption } from './distance.ts';

/**
 * Deterministic Web Mercator (EPSG:3857) viewport math for the Sovereign
 * Interactive Map. Pure functions only: identical inputs always produce
 * identical pixel geometry, so the offline SVG basemap is fully reproducible
 * without any network access or API key.
 */

export interface MapViewport {
  center: Coordinates;
  zoom: number;
}

export interface LatLngBoundsLiteral {
  south: number;
  west: number;
  north: number;
  east: number;
}

export const MIN_MAP_ZOOM = 3;
export const MAX_MAP_ZOOM = 21;
const MAX_MERCATOR_LAT = 85.05112878;
const TILE_SIZE = 256;

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_MAP_ZOOM;
  return Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, zoom));
}

export function clampLat(lat: number): number {
  return Math.min(MAX_MERCATOR_LAT, Math.max(-MAX_MERCATOR_LAT, lat));
}

/** Projects lat/lng to absolute Web Mercator world pixels at zoom 0. */
export function latLngToWorld(lat: number, lng: number): { x: number; y: number } {
  const latRad = (clampLat(lat) * Math.PI) / 180;
  const siny = Math.sin(latRad);
  return {
    x: TILE_SIZE * (0.5 + lng / 360),
    y: TILE_SIZE * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)),
  };
}

/** Inverse Web Mercator: absolute world pixels at zoom 0 back to lat/lng. */
export function worldToLatLng(x: number, y: number): Coordinates {
  const lng = (x / TILE_SIZE - 0.5) * 360;
  const n = Math.PI - (2 * Math.PI * y) / TILE_SIZE;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return { lat: clampLat(lat), lng };
}

/** Converts a container-relative screen pixel back to geographic coordinates. */
export function screenPixelToLatLng(
  px: number,
  py: number,
  viewport: MapViewport,
  width: number,
  height: number
): Coordinates {
  const scale = Math.pow(2, viewport.zoom);
  const centerWorld = latLngToWorld(viewport.center.lat, viewport.center.lng);
  return worldToLatLng(
    centerWorld.x + (px - width / 2) / scale,
    centerWorld.y + (py - height / 2) / scale
  );
}

/** Pans the viewport by a screen-pixel drag delta (drag right moves center west). */
export function panViewport(
  viewport: MapViewport,
  dxPx: number,
  dyPx: number,
  width: number,
  height: number
): MapViewport {
  const center = screenPixelToLatLng(
    width / 2 - dxPx,
    height / 2 - dyPx,
    viewport,
    width,
    height
  );
  return { center, zoom: viewport.zoom };
}

/** Zooms while keeping the geographic point under `anchorPx` visually fixed. */
export function zoomViewport(
  viewport: MapViewport,
  nextZoom: number,
  width: number,
  height: number,
  anchorPx?: { x: number; y: number }
): MapViewport {
  const zoom = clampZoom(nextZoom);
  const anchor = anchorPx ?? { x: width / 2, y: height / 2 };
  const anchorCoords = screenPixelToLatLng(anchor.x, anchor.y, viewport, width, height);
  const anchorWorld = latLngToWorld(anchorCoords.lat, anchorCoords.lng);
  const scale = Math.pow(2, zoom);
  const centerWorld = {
    x: anchorWorld.x - (anchor.x - width / 2) / scale,
    y: anchorWorld.y - (anchor.y - height / 2) / scale,
  };
  return { center: worldToLatLng(centerWorld.x, centerWorld.y), zoom };
}

export function boundsOfPoints(points: Coordinates[]): LatLngBoundsLiteral | null {
  if (points.length === 0) return null;
  let south = 90;
  let north = -90;
  let west = 180;
  let east = -180;
  for (const pt of points) {
    south = Math.min(south, pt.lat);
    north = Math.max(north, pt.lat);
    west = Math.min(west, pt.lng);
    east = Math.max(east, pt.lng);
  }
  return { south, west, north, east };
}

export function boundsContains(bounds: LatLngBoundsLiteral, coords: Coordinates): boolean {
  return (
    coords.lat >= bounds.south &&
    coords.lat <= bounds.north &&
    coords.lng >= bounds.west &&
    coords.lng <= bounds.east
  );
}

function fitZoomForSpan(
  lngSpanDeg: number,
  ySpanFrac: number,
  width: number,
  height: number,
  padding: number
): number {
  const usableW = Math.max(64, width - padding * 2);
  const usableH = Math.max(64, height - padding * 2);
  const zoomX = Math.log2((usableW / TILE_SIZE) * (360 / Math.max(lngSpanDeg, 1e-9)));
  const zoomY = Math.log2(usableH / TILE_SIZE / Math.max(ySpanFrac, 1e-9));
  return clampZoom(Math.floor(Math.min(zoomX, zoomY)));
}

/** Computes a viewport that frames all points with padding (single point -> zoom 13). */
export function fitViewport(
  points: Coordinates[],
  width: number,
  height: number,
  padding = 60
): MapViewport | null {
  const bounds = boundsOfPoints(points);
  if (!bounds) return null;
  const centerLat = (bounds.south + bounds.north) / 2;
  const centerLng = (bounds.west + bounds.east) / 2;
  if (bounds.south === bounds.north && bounds.west === bounds.east) {
    return { center: { lat: centerLat, lng: centerLng }, zoom: 13 };
  }
  const southWorld = latLngToWorld(bounds.south, centerLng);
  const northWorld = latLngToWorld(bounds.north, centerLng);
  const ySpanFrac = Math.abs(southWorld.y - northWorld.y) / TILE_SIZE;
  const zoom = fitZoomForSpan(bounds.east - bounds.west, ySpanFrac, width, height, padding);
  return { center: { lat: centerLat, lng: centerLng }, zoom };
}

export interface SlippyTile {
  x: number;
  y: number;
  left: number;
  top: number;
  size: number;
}

/** Visible slippy-map tiles for the viewport, capped to keep the DOM light. */
export function visibleTiles(viewport: MapViewport, width: number, height: number): {
  z: number;
  tiles: SlippyTile[];
} {
  const z = Math.max(0, Math.min(18, Math.floor(viewport.zoom)));
  const scale = Math.pow(2, viewport.zoom);
  const tileSize = TILE_SIZE * Math.pow(2, viewport.zoom - z);
  const centerWorld = latLngToWorld(viewport.center.lat, viewport.center.lng);
  const originX = centerWorld.x * scale - width / 2;
  const originY = centerWorld.y * scale - height / 2;
  const tileCount = Math.pow(2, z);
  const startX = Math.floor(originX / tileSize);
  const startY = Math.floor(originY / tileSize);
  const endX = Math.floor((originX + width) / tileSize);
  const endY = Math.floor((originY + height) / tileSize);
  const tiles: SlippyTile[] = [];
  for (let ty = startY; ty <= endY && tiles.length < 80; ty++) {
    for (let tx = startX; tx <= endX && tiles.length < 80; tx++) {
      const wrappedX = ((tx % tileCount) + tileCount) % tileCount;
      if (ty < 0 || ty >= tileCount) continue;
      tiles.push({
        x: wrappedX,
        y: ty,
        left: tx * tileSize - originX,
        top: ty * tileSize - originY,
        size: tileSize,
      });
    }
  }
  return { z, tiles };
}

export interface GraticuleLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  labelX: number;
  labelY: number;
}

function graticuleStep(zoom: number): number {
  if (zoom >= 13) return 0.02;
  if (zoom >= 11) return 0.05;
  if (zoom >= 9) return 0.25;
  if (zoom >= 7) return 0.5;
  if (zoom >= 5) return 2;
  if (zoom >= 4) return 5;
  return 10;
}

/** Deterministic lat/lng graticule lines + edge labels for the offline basemap. */
export function graticuleLines(
  viewport: MapViewport,
  width: number,
  height: number
): GraticuleLine[] {
  const step = graticuleStep(viewport.zoom);
  const topLeft = screenPixelToLatLng(0, 0, viewport, width, height);
  const bottomRight = screenPixelToLatLng(width, height, viewport, width, height);
  const lines: GraticuleLine[] = [];
  const startLng = Math.ceil(topLeft.lng / step) * step;
  for (let lng = startLng; lng <= bottomRight.lng && lines.length < 48; lng += step) {
    const x = latLngToScreenPixel(viewport.center.lat, lng, viewport.center.lat, viewport.center.lng, viewport.zoom, width, height).x;
    lines.push({
      x1: x, y1: 0, x2: x, y2: height,
      label: `${Math.abs(lng).toFixed(step < 1 ? 2 : 0)}\u00b0${lng >= 0 ? 'E' : 'W'}`,
      labelX: x + 3, labelY: 12,
    });
  }
  const startLat = Math.ceil(bottomRight.lat / step) * step;
  for (let lat = startLat; lat <= topLeft.lat && lines.length < 96; lat += step) {
    const y = latLngToScreenPixel(lat, viewport.center.lng, viewport.center.lat, viewport.center.lng, viewport.zoom, width, height).y;
    lines.push({
      x1: 0, y1: y, x2: width, y2: y,
      label: `${Math.abs(lat).toFixed(step < 1 ? 2 : 0)}\u00b0${lat >= 0 ? 'N' : 'S'}`,
      labelX: 4, labelY: y - 3,
    });
  }
  return lines;
}

function routeSeed(origin: Coordinates, destination: Coordinates): number {
  return (
    Math.round(origin.lat * 1000) * 31 +
    Math.round(origin.lng * 1000) * 17 +
    Math.round(destination.lat * 1000) * 13 +
    Math.round(destination.lng * 1000) * 7
  );
}

/**
 * Builds a deterministic, offline road-like route path between two points.
 * The lateral curve is seeded purely by the endpoint coordinates and travel
 * mode, so repeated renders produce byte-identical polyline geometry.
 */
export function buildDeterministicRoutePath(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  segments = 14
): Coordinates[] {
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;
  const span = Math.hypot(dLat, dLng);
  if (span < 1e-9) return [{ ...origin }, { ...destination }];
  const seed = routeSeed(origin, destination);
  const modeFactor = travelMode === 'walking' ? 0.35 : travelMode === 'transit' ? 0.7 : 1;
  const amplitude = Math.min(0.06, span * 0.12) * modeFactor;
  const perpLat = -dLng / span;
  const perpLng = dLat / span;
  const path: Coordinates[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const bow = Math.sin(t * Math.PI) * amplitude;
    const wiggle = Math.sin(t * 6.5 + seed) * amplitude * 0.22 * Math.sin(t * Math.PI);
    const offset = bow + wiggle;
    path.push({
      lat: origin.lat + dLat * t + perpLat * offset,
      lng: origin.lng + dLng * t + perpLng * offset,
    });
  }
  path[0] = { ...origin };
  path[path.length - 1] = { ...destination };
  return path;
}

export interface ScaleBar {
  label: string;
  widthPx: number;
}

/** Deterministic metric scale bar sized to at most 120 screen pixels. */
export function scaleBar(viewport: MapViewport, distanceUnit: 'km' | 'mi' = 'km'): ScaleBar {
  const metersPerPixel =
    (156543.03392 * Math.cos((viewport.center.lat * Math.PI) / 180)) /
    Math.pow(2, viewport.zoom);
  const maxMeters = metersPerPixel * 120;
  const steps = [1, 2, 5];
  let chosen = 1;
  for (let magnitude = 0.01; magnitude <= 1e7; magnitude *= 10) {
    for (const step of steps) {
      const candidate = step * magnitude;
      if (candidate <= maxMeters) chosen = candidate;
    }
  }
  const widthPx = Math.max(24, Math.min(120, chosen / metersPerPixel));
  if (distanceUnit === 'mi') {
    const miles = chosen / 1609.344;
    return { label: miles >= 1 ? `${miles.toFixed(miles >= 10 ? 0 : 1)} mi` : `${Math.round(chosen * 3.28084)} ft`, widthPx };
  }
  return {
    label: chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`,
    widthPx,
  };
}

/** Straight-line distance helper re-exported for route summary consumers. */
export function routeDistanceKm(origin: Coordinates, destination: Coordinates): number {
  return calculateDistance(origin, destination);
}
