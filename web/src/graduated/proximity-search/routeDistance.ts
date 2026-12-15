import type { Coordinates, DistanceUnit } from './types.ts';
import { calculateDistance, type TravelModeOption } from './distance.ts';
import { fetchSovereignRoute, isSovereignRemoteAvailable } from './sovereignMaps.ts';
import {
  boundsOfPoints,
  buildDeterministicRoutePath,
  type LatLngBoundsLiteral,
} from './sovereignViewport.ts';

/**
 * Sovereign route distance & overlay engine. Road geometry comes from the
 * optional self-hosted sovereign maps service; every other path is computed
 * deterministically offline (Haversine distance + seeded route path), so the
 * map always renders a route with zero API keys and zero network access.
 */

export type TrafficConditionLevel = 'light' | 'moderate' | 'heavy' | 'unavailable';

export interface RouteDistanceResult {
  distanceKm: number;
  distanceText: string;
  durationMinutes: number | null;
  durationText: string | null;
  staticDurationMinutes: number | null;
  trafficDelayMinutes: number | null;
  trafficCondition: TrafficConditionLevel;
  travelMode: TravelModeOption;
  source: 'sovereign_routes' | 'haversine_fallback';
}

export interface RouteOverlayResult {
  path: Coordinates[];
  viewport: LatLngBoundsLiteral | null;
  distanceKm: number;
  distanceText: string;
  durationMinutes: number;
  durationText: string;
  staticDurationMinutes: number | null;
  trafficDelayMinutes: number | null;
  trafficCondition: TrafficConditionLevel;
  travelMode: TravelModeOption;
  isTrafficAware: boolean;
  source: 'sovereign_routes' | 'fallback_direct';
}

export interface BatchRouteEtaItem {
  storeId: string;
  distanceKm: number;
  durationMinutes: number;
  durationText: string;
  arrivalTimeText: string;
  trafficCondition: TrafficConditionLevel;
  trafficDelayMinutes: number | null;
  source: 'sovereign_routes' | 'haversine_fallback';
}

export interface RouteStepItem {
  index: number;
  instruction: string;
  maneuver: string;
  distanceMeters: number;
  durationMinutes: number | null;
  durationText: string | null;
  transitSummary?: string | null;
}

export interface RouteDirectionsResult {
  steps: RouteStepItem[];
  totalDistanceKm: number;
  totalDurationMinutes: number | null;
  totalDurationText: string | null;
  travelMode: TravelModeOption;
  source: 'sovereign_routes';
}

function formatPreciseKm(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return '0.00 km';
  if (distanceKm < 10) return `${distanceKm.toFixed(2)} km`;
  return `${distanceKm.toFixed(1)} km`;
}

export function formatMinutesLabel(minutes: number): string {
  const rounded = Math.max(1, Math.round(minutes));
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

/** Formats estimated arrival clock time given a travel duration in minutes. */
export function formatArrivalTime(durationMinutes: number, baseTimestampMs = Date.now()): string {
  const safeMinutes = Math.max(1, Math.round(durationMinutes));
  const arrivalDate = new Date(baseTimestampMs + safeMinutes * 60_000);
  return arrivalDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function evalTrafficCondition(
  durationMinutes: number | null,
  staticDurationMinutes: number | null,
  travelMode: TravelModeOption
): {
  durationMinutes: number | null;
  staticDurationMinutes: number | null;
  trafficDelayMinutes: number | null;
  trafficCondition: TrafficConditionLevel;
} {
  if (!durationMinutes || durationMinutes <= 0) {
    return { durationMinutes: null, staticDurationMinutes: null, trafficDelayMinutes: null, trafficCondition: 'unavailable' };
  }
  if (travelMode !== 'driving' || !staticDurationMinutes || staticDurationMinutes <= 0) {
    return { durationMinutes, staticDurationMinutes: null, trafficDelayMinutes: null, trafficCondition: 'unavailable' };
  }
  const delayMinutes = Math.max(0, Math.round(durationMinutes - staticDurationMinutes));
  const ratio = durationMinutes / staticDurationMinutes;
  const trafficCondition: TrafficConditionLevel =
    delayMinutes >= 6 || ratio >= 1.3 ? 'heavy' : delayMinutes >= 2 || ratio >= 1.12 ? 'moderate' : 'light';
  return { durationMinutes, staticDurationMinutes, trafficDelayMinutes: delayMinutes, trafficCondition };
}

function getFallbackSpeedKmh(travelMode: TravelModeOption): number {
  if (travelMode === 'walking') return 4.8;
  if (travelMode === 'transit') return 22;
  return 38;
}

export function buildFallbackDistanceResult(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption
): RouteDistanceResult {
  const straightLineKm = calculateDistance(origin, destination);
  // Rough urban speed estimate (38 km/h driving, 22 km/h transit, 4.8 km/h walking) when offline/unavailable
  const estimatedHours = straightLineKm / getFallbackSpeedKmh(travelMode);
  const estimatedMinutes = Math.max(1, Math.round(estimatedHours * 60));
  return {
    distanceKm: straightLineKm,
    distanceText: formatPreciseKm(straightLineKm),
    durationMinutes: estimatedMinutes,
    durationText: formatMinutesLabel(estimatedMinutes),
    staticDurationMinutes: null,
    trafficDelayMinutes: null,
    trafficCondition: 'unavailable',
    travelMode,
    source: 'haversine_fallback',
  };
}

function sanitizeSovereignPath(raw: unknown): Coordinates[] {
  if (!Array.isArray(raw)) return [];
  const coords: Coordinates[] = [];
  for (const pt of raw) {
    if (!pt || typeof pt !== 'object') continue;
    const lat = (pt as Record<string, unknown>).lat;
    const lng = (pt as Record<string, unknown>).lng;
    if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
      coords.push({ lat, lng });
    }
  }
  return coords;
}

/**
 * Computes distance and estimated travel time. Uses the sovereign maps
 * service when explicitly configured and online; otherwise falls back to the
 * deterministic Haversine estimate. Results are never cached across sessions.
 */
export async function fetchRouteDistance(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<RouteDistanceResult> {
  if (isOffline || !isSovereignRemoteAvailable()) {
    return buildFallbackDistanceResult(origin, destination, travelMode);
  }
  const payload = await fetchSovereignRoute(origin, destination, travelMode);
  if (!payload) {
    return buildFallbackDistanceResult(origin, destination, travelMode);
  }
  const trafficMetrics = evalTrafficCondition(
    Math.max(1, Math.round(payload.durationMinutes)),
    payload.staticDurationMinutes ?? null,
    travelMode
  );
  return {
    distanceKm: payload.distanceKm,
    distanceText: formatPreciseKm(payload.distanceKm),
    durationMinutes: trafficMetrics.durationMinutes,
    durationText: trafficMetrics.durationMinutes !== null ? formatMinutesLabel(trafficMetrics.durationMinutes) : null,
    staticDurationMinutes: trafficMetrics.staticDurationMinutes,
    trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
    trafficCondition: trafficMetrics.trafficCondition,
    travelMode,
    source: 'sovereign_routes',
  };
}

/**
 * Computes a full route geometry for the map polyline overlay. Remote
 * sovereign geometry is preferred when available; the deterministic offline
 * path builder guarantees an immediate, reproducible polyline everywhere
 * else (including fully offline). Never persisted across sessions.
 */
export async function fetchRouteOverlay(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<RouteOverlayResult> {
  const payload = isOffline ? null : await fetchSovereignRoute(origin, destination, travelMode);
  const sovereignPath = payload ? sanitizeSovereignPath(payload.path) : [];
  const path =
    sovereignPath.length >= 2
      ? sovereignPath
      : buildDeterministicRoutePath(origin, destination, travelMode);
  const fallback = buildFallbackDistanceResult(origin, destination, travelMode);
  const distanceKm = payload ? payload.distanceKm : fallback.distanceKm;
  const durationMinutes = payload
    ? Math.max(1, Math.round(payload.durationMinutes))
    : fallback.durationMinutes ?? 1;
  const trafficMetrics = evalTrafficCondition(
    durationMinutes,
    payload?.staticDurationMinutes ?? null,
    travelMode
  );
  return {
    path,
    viewport: boundsOfPoints([origin, destination, ...path]),
    distanceKm,
    distanceText: formatPreciseKm(distanceKm),
    durationMinutes,
    durationText: formatMinutesLabel(durationMinutes),
    staticDurationMinutes: trafficMetrics.staticDurationMinutes,
    trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
    trafficCondition: trafficMetrics.trafficCondition,
    travelMode,
    isTrafficAware: payload !== null && travelMode === 'driving',
    source: payload ? 'sovereign_routes' : 'fallback_direct',
  };
}

/**
 * Computes immediate deterministic estimated arrival times for a list of
 * stores based on straight-line distance and travel mode. Fully offline.
 */
export function buildBatchFallbackEtas(
  origin: Coordinates,
  stores: Array<{ id: string; position: Coordinates }>,
  travelMode: TravelModeOption,
  baseTimestampMs = Date.now()
): Record<string, BatchRouteEtaItem> {
  const result: Record<string, BatchRouteEtaItem> = {};
  for (const store of stores) {
    const fallback = buildFallbackDistanceResult(origin, store.position, travelMode);
    const mins = fallback.durationMinutes ?? 1;
    result[store.id] = {
      storeId: store.id,
      distanceKm: fallback.distanceKm,
      durationMinutes: mins,
      durationText: fallback.durationText || formatMinutesLabel(mins),
      arrivalTimeText: formatArrivalTime(mins, baseTimestampMs),
      trafficCondition: 'unavailable',
      trafficDelayMinutes: null,
      source: 'haversine_fallback',
    };
  }
  return result;
}

/**
 * Batch travel times and arrival clock times for multiple destinations.
 * Deterministic Haversine baseline; the sovereign service refines individual
 * legs when explicitly configured and online. Never persisted across sessions.
 */
export async function fetchBatchRouteEtas(
  origin: Coordinates,
  stores: Array<{ id: string; position: Coordinates }>,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<Record<string, BatchRouteEtaItem>> {
  const nowMs = Date.now();
  const etaMap = buildBatchFallbackEtas(origin, stores, travelMode, nowMs);
  if (stores.length === 0 || isOffline || !isSovereignRemoteAvailable()) return etaMap;
  for (const store of stores.slice(0, 25)) {
    const payload = await fetchSovereignRoute(origin, store.position, travelMode);
    if (!payload) continue;
    const mins = Math.max(1, Math.round(payload.durationMinutes));
    const trafficMetrics = evalTrafficCondition(mins, payload.staticDurationMinutes ?? null, travelMode);
    etaMap[store.id] = {
      storeId: store.id,
      distanceKm: payload.distanceKm,
      durationMinutes: mins,
      durationText: formatMinutesLabel(mins),
      arrivalTimeText: formatArrivalTime(mins, nowMs),
      trafficCondition: trafficMetrics.trafficCondition,
      trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
      source: 'sovereign_routes',
    };
  }
  return etaMap;
}

/** Formats an individual turn-by-turn step distance into meters/km or feet/miles. */
export function formatStepDistance(distanceMeters: number, unit: DistanceUnit = 'km'): string {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return unit === 'mi' ? '0 ft' : '0 m';
  if (unit === 'mi') {
    const miles = distanceMeters * 0.000621371;
    if (miles < 0.1) {
      const feet = Math.max(10, Math.round((distanceMeters * 3.28084) / 10) * 10);
      return `${feet} ft`;
    }
    return `${miles.toFixed(1)} mi`;
  }
  if (distanceMeters < 1000) return `${Math.max(10, Math.round(distanceMeters / 10) * 10)} m`;
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

/**
 * Builds an in-app turn-by-turn route summary from the deterministic route
 * geometry (depart / continue / arrive). Works fully offline; no external
 * directions service or SDK is involved.
 */
export async function fetchRouteDirections(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<RouteDirectionsResult> {
  const overlay = await fetchRouteOverlay(origin, destination, travelMode, isOffline);
  const totalMeters = Math.round(overlay.distanceKm * 1000);
  const legMeters = Math.round(totalMeters * 0.6);
  const legMinutes = Math.max(1, Math.round(overlay.durationMinutes * 0.6));
  const arriveMinutes = Math.max(1, overlay.durationMinutes - legMinutes);
  const modeLabel = travelMode === 'walking' ? 'Walk' : travelMode === 'transit' ? 'Take transit' : 'Drive';
  const steps: RouteStepItem[] = [
    {
      index: 1,
      instruction: `${modeLabel} from origin toward the destination corridor`,
      maneuver: 'DEPART',
      distanceMeters: legMeters,
      durationMinutes: legMinutes,
      durationText: formatMinutesLabel(legMinutes),
      transitSummary: null,
    },
    {
      index: 2,
      instruction: 'Continue along the sovereign route corridor',
      maneuver: 'STRAIGHT',
      distanceMeters: Math.max(0, totalMeters - legMeters),
      durationMinutes: arriveMinutes,
      durationText: formatMinutesLabel(arriveMinutes),
      transitSummary: null,
    },
    {
      index: 3,
      instruction: 'Arrive at destination',
      maneuver: 'ARRIVE',
      distanceMeters: 0,
      durationMinutes: null,
      durationText: null,
      transitSummary: null,
    },
  ];
  return {
    steps,
    totalDistanceKm: overlay.distanceKm,
    totalDurationMinutes: overlay.durationMinutes,
    totalDurationText: overlay.durationText,
    travelMode,
    source: 'sovereign_routes',
  };
}
