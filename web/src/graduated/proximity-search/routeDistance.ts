import type { Coordinates, DistanceUnit } from './types.ts';
import { calculateDistance, type TravelModeOption } from './distance.ts';
import {
  importMapsLibrary,
  getMapsApiKey,
  getMapsAttributionId,
} from './mapsLoader.ts';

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
  source: 'route_matrix' | 'google_routes' | 'haversine_fallback';
}

export interface RouteOverlayResult {
  routeObject: any | null;
  path: Coordinates[];
  viewport: any | null;
  distanceKm: number;
  distanceText: string;
  durationMinutes: number;
  durationText: string;
  staticDurationMinutes: number | null;
  trafficDelayMinutes: number | null;
  trafficCondition: TrafficConditionLevel;
  travelMode: TravelModeOption;
  isTrafficAware: boolean;
  source: 'google_routes' | 'fallback_direct';
}

export interface BatchRouteEtaItem {
  storeId: string;
  distanceKm: number;
  durationMinutes: number;
  durationText: string;
  arrivalTimeText: string;
  trafficCondition: TrafficConditionLevel;
  trafficDelayMinutes: number | null;
  source: 'route_matrix' | 'haversine_fallback';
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
  source: 'google_routes';
}

function formatPreciseKm(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return '0.00 km';
  }
  if (distanceKm < 10) {
    return `${distanceKm.toFixed(2)} km`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function formatMinutesLabel(minutes: number): string {
  const rounded = Math.max(1, Math.round(minutes));
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

/**
 * Formats estimated arrival clock time given a travel duration in minutes.
 */
export function formatArrivalTime(durationMinutes: number, baseTimestampMs = Date.now()): string {
  const safeMinutes = Math.max(1, Math.round(durationMinutes));
  const arrivalDate = new Date(baseTimestampMs + safeMinutes * 60_000);
  return arrivalDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function evalTrafficCondition(
  durationMillis?: number | null,
  staticDurationMillis?: number | null,
  travelMode?: TravelModeOption
): {
  durationMinutes: number | null;
  staticDurationMinutes: number | null;
  trafficDelayMinutes: number | null;
  trafficCondition: TrafficConditionLevel;
} {
  if (!durationMillis || !Number.isFinite(durationMillis) || durationMillis <= 0) {
    return {
      durationMinutes: null,
      staticDurationMinutes: null,
      trafficDelayMinutes: null,
      trafficCondition: 'unavailable',
    };
  }

  const durationMinutes = Math.max(1, Math.round(durationMillis / 60000));

  if (
    travelMode !== 'driving' ||
    !staticDurationMillis ||
    !Number.isFinite(staticDurationMillis) ||
    staticDurationMillis <= 0
  ) {
    return {
      durationMinutes,
      staticDurationMinutes: null,
      trafficDelayMinutes: null,
      trafficCondition: 'unavailable',
    };
  }

  const staticDurationMinutes = Math.max(1, Math.round(staticDurationMillis / 60000));
  const delayMinutes = Math.max(0, Math.round((durationMillis - staticDurationMillis) / 60000));
  const ratio = durationMillis / staticDurationMillis;

  let trafficCondition: TrafficConditionLevel = 'light';
  if (delayMinutes >= 6 || ratio >= 1.3) {
    trafficCondition = 'heavy';
  } else if (delayMinutes >= 2 || ratio >= 1.12) {
    trafficCondition = 'moderate';
  }

  return {
    durationMinutes,
    staticDurationMinutes,
    trafficDelayMinutes: delayMinutes,
    trafficCondition,
  };
}

function isQuotaError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  const status = String((err as any)?.status || (err as any)?.code || '').toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('over_query_limit') ||
    msg.includes('quota') ||
    msg.includes('429') ||
    status.includes('resource_exhausted') ||
    status.includes('over_query_limit') ||
    status === '429'
  );
}

function toGoogleTravelMode(travelMode: TravelModeOption): 'DRIVING' | 'WALKING' | 'TRANSIT' {
  if (travelMode === 'walking') return 'WALKING';
  if (travelMode === 'transit') return 'TRANSIT';
  return 'DRIVING';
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

/**
 * Computes precise distance (in km) and traffic-aware estimated travel time (in minutes)
 * using the modern Google Maps Platform Routes API `RouteMatrix.computeRouteMatrix`
 * (modern replacement for Legacy Distance Matrix API) with `routingPreference: 'TRAFFIC_AWARE'`.
 * Falls back to `Route.computeRoutes` and then Haversine estimation when offline or unavailable.
 * Results are never cached across sessions.
 */
export async function fetchRouteDistance(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<RouteDistanceResult> {
  if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return buildFallbackDistanceResult(origin, destination, travelMode);
  }

  try {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      return buildFallbackDistanceResult(origin, destination, travelMode);
    }

    // Modern Routes API library (replaces deprecated DistanceMatrixService / DirectionsService)
    const routesLib = await importMapsLibrary<any>('routes');
    const RouteMatrixClass = routesLib?.RouteMatrix;
    const RouteClass = routesLib?.Route;
    const unitsValue = (window as any).google?.maps?.UnitSystem?.METRIC ?? 'METRIC';
    const attributionId = getMapsAttributionId();

    // 1. Prefer RouteMatrix.computeRouteMatrix for traffic-aware travel time matrix
    if (RouteMatrixClass && typeof RouteMatrixClass.computeRouteMatrix === 'function') {
      try {
        const matrixRequest: Record<string, any> = {
          origins: [{ lat: origin.lat, lng: origin.lng }],
          destinations: [{ lat: destination.lat, lng: destination.lng }],
          travelMode: toGoogleTravelMode(travelMode),
          ...(travelMode === 'driving'
            ? { routingPreference: 'TRAFFIC_AWARE', departureTime: new Date(Date.now() + 60_000) }
            : travelMode === 'transit'
            ? { departureTime: new Date(Date.now() + 60_000) }
            : {}),
          units: unitsValue,
          fields: [
            'condition',
            'distanceMeters',
            'durationMillis',
            'staticDurationMillis',
            'localizedValues',
          ],
          ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
        };

        const { matrix } = await RouteMatrixClass.computeRouteMatrix(matrixRequest);
        const item = matrix?.rows?.[0]?.items?.[0];

        if (
          item &&
          !item.error &&
          typeof item.distanceMeters === 'number' &&
          Number.isFinite(item.distanceMeters)
        ) {
          const distanceKm = item.distanceMeters / 1000;
          const trafficMetrics = evalTrafficCondition(
            item.durationMillis,
            item.staticDurationMillis,
            travelMode
          );
          const durationText =
            typeof item.localizedValues?.duration === 'string' && item.localizedValues.duration.trim()
              ? item.localizedValues.duration.trim()
              : trafficMetrics.durationMinutes !== null
              ? formatMinutesLabel(trafficMetrics.durationMinutes)
              : null;

          return {
            distanceKm,
            distanceText: formatPreciseKm(distanceKm),
            durationMinutes: trafficMetrics.durationMinutes,
            durationText,
            staticDurationMinutes: trafficMetrics.staticDurationMinutes,
            trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
            trafficCondition: trafficMetrics.trafficCondition,
            travelMode,
            source: 'route_matrix',
          };
        }
      } catch (matrixErr) {
        if (isQuotaError(matrixErr) && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return buildFallbackDistanceResult(origin, destination, travelMode);
        }
        // Continue to Route.computeRoutes fallback below
      }
    }

    // 2. Fallback to Route.computeRoutes (still traffic-aware for driving)
    if (RouteClass && typeof RouteClass.computeRoutes === 'function') {
      const routeRequest: Record<string, any> = {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        travelMode: toGoogleTravelMode(travelMode),
        ...(travelMode === 'driving'
          ? { routingPreference: 'TRAFFIC_AWARE' }
          : travelMode === 'transit'
          ? { departureTime: new Date(Date.now() + 60_000) }
          : {}),
        units: unitsValue,
        fields: ['distanceMeters', 'durationMillis', 'staticDurationMillis', 'localizedValues'],
        ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
      };

      const response = await RouteClass.computeRoutes(routeRequest);
      const route = response?.routes?.[0];

      if (route && typeof route.distanceMeters === 'number' && Number.isFinite(route.distanceMeters)) {
        const distanceKm = route.distanceMeters / 1000;
        const trafficMetrics = evalTrafficCondition(
          route.durationMillis,
          route.staticDurationMillis,
          travelMode
        );
        const durationText =
          typeof route.localizedValues?.duration === 'string' && route.localizedValues.duration.trim()
            ? route.localizedValues.duration.trim()
            : trafficMetrics.durationMinutes !== null
            ? formatMinutesLabel(trafficMetrics.durationMinutes)
            : null;

        return {
          distanceKm,
          distanceText: formatPreciseKm(distanceKm),
          durationMinutes: trafficMetrics.durationMinutes,
          durationText,
          staticDurationMinutes: trafficMetrics.staticDurationMinutes,
          trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
          trafficCondition: trafficMetrics.trafficCondition,
          travelMode,
          source: 'google_routes',
        };
      }
    }

    return buildFallbackDistanceResult(origin, destination, travelMode);
  } catch (err) {
    if (isQuotaError(err) && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return buildFallbackDistanceResult(origin, destination, travelMode);
  }
}

function extractCoordinatesFromPath(rawPath: any[]): Coordinates[] {
  if (!Array.isArray(rawPath)) return [];
  const coords: Coordinates[] = [];
  for (const pt of rawPath) {
    if (!pt) continue;
    const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
    const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
    if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
      coords.push({ lat, lng });
    }
  }
  return coords;
}

/**
 * Computes a full route geometry and traffic-aware polyline overlay using the modern
 * Google Maps Platform Routes API (`Route.computeRoutes`, replacing Legacy Directions API).
 * Returns the live `Route` object so callers can render with `route.createPolylines()`,
 * plus extracted `path` coordinates and `viewport` bounds. Never persisted across sessions.
 */
export async function fetchRouteOverlay(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<RouteOverlayResult | null> {
  if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return null;
  }

  try {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      return null;
    }

    // Modern Routes API (replaces deprecated DirectionsService & DirectionsRenderer)
    const routesLib = await importMapsLibrary<any>('routes');
    const RouteClass = routesLib?.Route;
    if (!RouteClass || typeof RouteClass.computeRoutes !== 'function') {
      return null;
    }

    const unitsValue = (window as any).google?.maps?.UnitSystem?.METRIC ?? 'METRIC';
    const attributionId = getMapsAttributionId();
    let route: any = null;
    let isTrafficAware = false;

    // For driving, request live traffic-on-polyline speed paths first; gracefully retry standard route if unsupported
    if (travelMode === 'driving') {
      try {
        const trafficReq: Record<string, any> = {
          origin: { lat: origin.lat, lng: origin.lng },
          destination: { lat: destination.lat, lng: destination.lng },
          travelMode: 'DRIVING',
          routingPreference: 'TRAFFIC_AWARE',
          extraComputations: ['TRAFFIC_ON_POLYLINE'],
          units: unitsValue,
          fields: [
            'path',
            'speedPaths',
            'viewport',
            'distanceMeters',
            'durationMillis',
            'staticDurationMillis',
            'localizedValues',
          ],
          ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
        };
        const res = await RouteClass.computeRoutes(trafficReq);
        if (res?.routes?.[0]) {
          route = res.routes[0];
          isTrafficAware = true;
        }
      } catch (trafficErr) {
        if (isQuotaError(trafficErr) && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return null;
        }
        // Fall through to standard Route.computeRoutes request
      }
    }

    if (!route) {
      const standardReq: Record<string, any> = {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        travelMode: toGoogleTravelMode(travelMode),
        ...(travelMode === 'driving'
          ? { routingPreference: 'TRAFFIC_AWARE' }
          : travelMode === 'transit'
          ? { departureTime: new Date(Date.now() + 60_000) }
          : {}),
        units: unitsValue,
        fields: [
          'path',
          'viewport',
          'distanceMeters',
          'durationMillis',
          'staticDurationMillis',
          'localizedValues',
        ],
        ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
      };
      const res = await RouteClass.computeRoutes(standardReq);
      route = res?.routes?.[0] || null;
      isTrafficAware = travelMode === 'driving';
    }

    if (!route) {
      return null;
    }

    const distanceKm =
      typeof route.distanceMeters === 'number' && Number.isFinite(route.distanceMeters)
        ? route.distanceMeters / 1000
        : calculateDistance(origin, destination);

    const trafficMetrics = evalTrafficCondition(
      route.durationMillis,
      route.staticDurationMillis,
      travelMode
    );
    const durationMinutes =
      trafficMetrics.durationMinutes ??
      Math.max(1, Math.round((distanceKm / getFallbackSpeedKmh(travelMode)) * 60));

    const durationText =
      typeof route.localizedValues?.duration === 'string' && route.localizedValues.duration.trim()
        ? route.localizedValues.duration.trim()
        : formatMinutesLabel(durationMinutes);

    return {
      routeObject: route,
      path: extractCoordinatesFromPath(route.path),
      viewport: route.viewport || null,
      distanceKm,
      distanceText: formatPreciseKm(distanceKm),
      durationMinutes,
      durationText,
      staticDurationMinutes: trafficMetrics.staticDurationMinutes,
      trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
      trafficCondition: trafficMetrics.trafficCondition,
      travelMode,
      isTrafficAware,
      source: 'google_routes',
    };
  } catch (err) {
    if (isQuotaError(err) && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return null;
  }
}

/**
 * Computes immediate fallback estimated arrival times for a list of stores based on
 * straight-line distance and travel mode (driving / walking / transit).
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
 * Batch-computes traffic-aware travel times and estimated arrival clock times
 * for multiple store destinations in minimal RouteMatrix API calls (chunks of 25).
 * Never persists results across sessions.
 */
export async function fetchBatchRouteEtas(
  origin: Coordinates,
  stores: Array<{ id: string; position: Coordinates }>,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<Record<string, BatchRouteEtaItem>> {
  const nowMs = Date.now();
  const etaMap = buildBatchFallbackEtas(origin, stores, travelMode, nowMs);

  if (stores.length === 0 || isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return etaMap;
  }

  try {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      return etaMap;
    }

    const routesLib = await importMapsLibrary<any>('routes');
    const RouteMatrixClass = routesLib?.RouteMatrix;
    if (!RouteMatrixClass || typeof RouteMatrixClass.computeRouteMatrix !== 'function') {
      return etaMap;
    }

    const unitsValue = (window as any).google?.maps?.UnitSystem?.METRIC ?? 'METRIC';
    const attributionId = getMapsAttributionId();
    const chunkSize = 25;

    for (let start = 0; start < stores.length; start += chunkSize) {
      const chunk = stores.slice(start, start + chunkSize);
      const matrixRequest: Record<string, any> = {
        origins: [{ lat: origin.lat, lng: origin.lng }],
        destinations: chunk.map((s) => ({ lat: s.position.lat, lng: s.position.lng })),
        travelMode: toGoogleTravelMode(travelMode),
        ...(travelMode === 'driving'
          ? { routingPreference: 'TRAFFIC_AWARE', departureTime: new Date(Date.now() + 60_000) }
          : travelMode === 'transit'
          ? { departureTime: new Date(Date.now() + 60_000) }
          : {}),
        units: unitsValue,
        fields: [
          'condition',
          'distanceMeters',
          'durationMillis',
          'staticDurationMillis',
          'localizedValues',
        ],
        ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
      };

      const { matrix } = await RouteMatrixClass.computeRouteMatrix(matrixRequest);
      const items: any[] = matrix?.rows?.[0]?.items || [];

      chunk.forEach((store, idx) => {
        const item = items[idx];
        if (!item || item.error) return;

        const trafficMetrics = evalTrafficCondition(
          item.durationMillis,
          item.staticDurationMillis,
          travelMode
        );

        if (trafficMetrics.durationMinutes === null) return;

        const distanceKm =
          typeof item.distanceMeters === 'number' && Number.isFinite(item.distanceMeters)
            ? item.distanceMeters / 1000
            : etaMap[store.id].distanceKm;

        const durationText =
          typeof item.localizedValues?.duration === 'string' && item.localizedValues.duration.trim()
            ? item.localizedValues.duration.trim()
            : formatMinutesLabel(trafficMetrics.durationMinutes);

        etaMap[store.id] = {
          storeId: store.id,
          distanceKm,
          durationMinutes: trafficMetrics.durationMinutes,
          durationText,
          arrivalTimeText: formatArrivalTime(trafficMetrics.durationMinutes),
          trafficCondition: trafficMetrics.trafficCondition,
          trafficDelayMinutes: trafficMetrics.trafficDelayMinutes,
          source: 'route_matrix',
        };
      });
    }

    return etaMap;
  } catch (err) {
    if (isQuotaError(err) && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return etaMap;
  }
}

/**
 * Formats an individual turn-by-turn step distance into meters/km or feet/miles.
 */
export function formatStepDistance(distanceMeters: number, unit: DistanceUnit = 'km'): string {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) {
    return unit === 'mi' ? '0 ft' : '0 m';
  }
  if (unit === 'mi') {
    const miles = distanceMeters * 0.000621371;
    if (miles < 0.1) {
      const feet = Math.max(10, Math.round((distanceMeters * 3.28084) / 10) * 10);
      return `${feet} ft`;
    }
    return `${miles.toFixed(1)} mi`;
  }
  if (distanceMeters < 1000) {
    const roundedMeters = Math.max(10, Math.round(distanceMeters / 10) * 10);
    return `${roundedMeters} m`;
  }
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

function sanitizeStepInstruction(raw: unknown, maneuver?: string | null): string {
  if (typeof raw === 'string' && raw.trim()) {
    const plain = raw
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim();
    if (plain) return plain;
  }
  if (typeof maneuver === 'string' && maneuver.trim()) {
    return maneuver
      .toLowerCase()
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  return 'Continue along route';
}

/**
 * Fetches turn-by-turn step-by-step route instructions using the modern Google Maps Platform
 * Routes API (`Route.computeRoutes` with `'legs'` field mask, replacing Legacy `DirectionsService`).
 * Results are kept ephemeral in memory and never persisted across sessions.
 */
export async function fetchRouteDirections(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  isOffline = false
): Promise<RouteDirectionsResult | null> {
  if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return null;
  }

  try {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      return null;
    }

    // Modern Google Maps Routes API (`Route.computeRoutes` with `legs`)
    const routesLib = await importMapsLibrary<any>('routes');
    const RouteClass = routesLib?.Route;
    if (!RouteClass || typeof RouteClass.computeRoutes !== 'function') {
      return null;
    }

    const unitsValue = (window as any).google?.maps?.UnitSystem?.METRIC ?? 'METRIC';
    const attributionId = getMapsAttributionId();
    const request: Record<string, any> = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: toGoogleTravelMode(travelMode),
      ...(travelMode === 'driving'
        ? { routingPreference: 'TRAFFIC_AWARE' }
        : travelMode === 'transit'
        ? { departureTime: new Date(Date.now() + 60_000) }
        : {}),
      units: unitsValue,
      language: 'en',
      fields: ['legs', 'distanceMeters', 'durationMillis', 'staticDurationMillis', 'localizedValues'],
      ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
    };

    const response = await RouteClass.computeRoutes(request);
    const route = response?.routes?.[0];
    if (!route) {
      return null;
    }

    const rawLegs: any[] = Array.isArray(route.legs) ? route.legs : [];
    const steps: RouteStepItem[] = [];

    rawLegs.forEach((leg) => {
      const legSteps: any[] = Array.isArray(leg?.steps) ? leg.steps : [];
      legSteps.forEach((step) => {
        const distanceMeters =
          typeof step?.distanceMeters === 'number' && Number.isFinite(step.distanceMeters)
            ? step.distanceMeters
            : 0;
        const durationMillis =
          typeof step?.staticDurationMillis === 'number' && Number.isFinite(step.staticDurationMillis)
            ? step.staticDurationMillis
            : null;
        const durationMinutes =
          durationMillis !== null && durationMillis > 0
            ? Math.max(1, Math.round(durationMillis / 60000))
            : null;
        const durationText =
          typeof step?.localizedValues?.staticDuration === 'string' &&
          step.localizedValues.staticDuration.trim()
            ? step.localizedValues.staticDuration.trim()
            : durationMinutes !== null
            ? formatMinutesLabel(durationMinutes)
            : null;

        const maneuver =
          typeof step?.maneuver === 'string' && step.maneuver.trim()
            ? step.maneuver.trim()
            : step?.transitDetails
            ? 'TRANSIT'
            : 'STRAIGHT';

        let transitSummary: string | null = null;
        if (step?.transitDetails) {
          const td = step.transitDetails;
          const lineLabel = td.transitLine?.shortName || td.transitLine?.name || '';
          const depStop = td.departureStop?.name || '';
          const arrStop = td.arrivalStop?.name || '';
          const stopCountLabel =
            typeof td.stopCount === 'number' && td.stopCount > 0
              ? `${td.stopCount} stop${td.stopCount === 1 ? '' : 's'}`
              : '';
          const summaryParts = [
            lineLabel ? `Line ${lineLabel}` : '',
            depStop && arrStop ? `${depStop} → ${arrStop}` : depStop || arrStop,
            stopCountLabel,
          ].filter(Boolean);
          if (summaryParts.length > 0) {
            transitSummary = summaryParts.join(' · ');
          }
        }

        steps.push({
          index: steps.length + 1,
          instruction: sanitizeStepInstruction(step?.instructions, maneuver),
          maneuver,
          distanceMeters,
          durationMinutes,
          durationText,
          transitSummary,
        });
      });
    });

    const totalDistanceKm =
      typeof route.distanceMeters === 'number' && Number.isFinite(route.distanceMeters)
        ? route.distanceMeters / 1000
        : calculateDistance(origin, destination);

    const totalDurationMillis =
      typeof route.durationMillis === 'number' && Number.isFinite(route.durationMillis)
        ? route.durationMillis
        : typeof route.staticDurationMillis === 'number' && Number.isFinite(route.staticDurationMillis)
        ? route.staticDurationMillis
        : null;

    const totalDurationMinutes =
      totalDurationMillis !== null && totalDurationMillis > 0
        ? Math.max(1, Math.round(totalDurationMillis / 60000))
        : null;

    const totalDurationText =
      typeof route.localizedValues?.duration === 'string' && route.localizedValues.duration.trim()
        ? route.localizedValues.duration.trim()
        : totalDurationMinutes !== null
        ? formatMinutesLabel(totalDurationMinutes)
        : null;

    return {
      steps,
      totalDistanceKm,
      totalDurationMinutes,
      totalDurationText,
      travelMode,
      source: 'google_routes',
    };
  } catch (err) {
    if (isQuotaError(err) && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return null;
  }
}


