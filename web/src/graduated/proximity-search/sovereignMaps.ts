import type { Coordinates } from './types.ts';
import type { TravelModeOption } from './distance.ts';

/**
 * Sovereign Interactive Maps adapter configuration.
 *
 * Zero Google Maps SDK coupling and zero API keys. The map renders an
 * immediate deterministic offline SVG vector basemap (Web Mercator
 * EPSG:3857) and optionally overlays raster tiles / road routes from a
 * self-hosted sovereign maps service when SOVEREIGN_MAPS_URL or
 * VITE_SOVEREIGN_MAPS_URL is explicitly configured.
 */

export const DEFAULT_SOVEREIGN_MAPS_URL = 'http://127.0.0.1:8182';

/** Mandatory OpenStreetMap ODbL-1.0 attribution for any OSM-derived basemap. */
export const OSM_ATTRIBUTION = '\u00a9 OpenStreetMap contributors (ODbL)';
export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

export interface SovereignMapsConfigPort {
  /** Explicit sovereign maps service base URL (enables remote tiles/routes). */
  getMapsUrl?(): string | undefined;
  /** Slippy-map tile template, e.g. `${base}/tiles/{z}/{x}/{y}.png`. */
  getTileUrlTemplate?(): string | undefined;
  /** Attribution override (must remain ODbL-compliant for OSM data). */
  getAttribution?(): string | undefined;
}

const defaultSovereignMapsPort: SovereignMapsConfigPort = {};
let activeSovereignMapsPort: SovereignMapsConfigPort = defaultSovereignMapsPort;

/** Registers a partial sovereign maps configuration port override. */
export function configureSovereignMapsPort(port: Partial<SovereignMapsConfigPort>): void {
  activeSovereignMapsPort = { ...defaultSovereignMapsPort, ...port };
}

/** Restores the default (env-driven) sovereign maps configuration. */
export function resetSovereignMapsPort(): void {
  activeSovereignMapsPort = defaultSovereignMapsPort;
}

export function getSovereignMapsPort(): SovereignMapsConfigPort {
  return activeSovereignMapsPort;
}

function getEnvVar(key: string): string | undefined {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  if (metaEnv && typeof metaEnv[key] === 'string' && metaEnv[key] !== '') {
    return metaEnv[key];
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    const value = process.env[key];
    if (value && value.trim() !== '') return value;
  }
  return undefined;
}

function getExplicitMapsUrl(): string | undefined {
  const portUrl = activeSovereignMapsPort.getMapsUrl?.();
  if (typeof portUrl === 'string' && portUrl.trim() !== '') return portUrl.trim();
  const envUrl =
    getEnvVar('SOVEREIGN_MAPS_URL') ||
    getEnvVar('VITE_SOVEREIGN_MAPS_URL') ||
    (typeof window !== 'undefined'
      ? (window as unknown as { __SOVEREIGN_MAPS_URL__?: string }).__SOVEREIGN_MAPS_URL__
      : undefined);
  if (typeof envUrl === 'string' && envUrl.trim() !== '' && !envUrl.startsWith('%')) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return undefined;
}

/** Resolves the sovereign maps service base URL (explicit config or default). */
export function resolveSovereignMapsUrl(): string {
  return getExplicitMapsUrl() ?? DEFAULT_SOVEREIGN_MAPS_URL;
}

/** True only when an explicit sovereign service URL was configured. */
export function isSovereignRemoteConfigured(): boolean {
  return getExplicitMapsUrl() !== undefined;
}

/** Remote tiles/routes are used only when explicitly configured and online. */
export function isSovereignRemoteAvailable(): boolean {
  if (!isSovereignRemoteConfigured()) return false;
  return typeof navigator !== 'undefined' && navigator.onLine === true;
}

/** Resolves the slippy-map raster tile URL template for the sovereign service. */
export function resolveSovereignTileUrlTemplate(): string {
  const portTemplate = activeSovereignMapsPort.getTileUrlTemplate?.();
  if (typeof portTemplate === 'string' && portTemplate.includes('{z}')) return portTemplate;
  return `${resolveSovereignMapsUrl()}/tiles/{z}/{x}/{y}.png`;
}

/** Substitutes {z}/{x}/{y} placeholders in a slippy-map tile template. */
export function buildSovereignTileUrl(template: string, z: number, x: number, y: number): string {
  return template
    .replace('{z}', String(z))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
}

/** Attribution line for the active sovereign basemap (ODbL by default). */
export function getSovereignAttribution(): string {
  return activeSovereignMapsPort.getAttribution?.() ?? OSM_ATTRIBUTION;
}

export interface SovereignRoutePayload {
  distanceKm: number;
  durationMinutes: number;
  staticDurationMinutes?: number | null;
  path?: Coordinates[];
}

function isValidRoutePayload(data: unknown): data is SovereignRoutePayload {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.distanceKm === 'number' &&
    Number.isFinite(candidate.distanceKm) &&
    candidate.distanceKm >= 0 &&
    typeof candidate.durationMinutes === 'number' &&
    Number.isFinite(candidate.durationMinutes) &&
    candidate.durationMinutes > 0
  );
}

/**
 * Requests a road route from the sovereign maps service
 * (`GET ${base}/route?origin=lat,lng&destination=lat,lng&mode=...`).
 * Returns null whenever the service is unconfigured, offline, or invalid,
 * so callers always fall back to the deterministic offline route builder.
 */
export async function fetchSovereignRoute(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelModeOption,
  signal?: AbortSignal
): Promise<SovereignRoutePayload | null> {
  if (!isSovereignRemoteAvailable()) return null;
  const params = new URLSearchParams({
    origin: `${origin.lat},${origin.lng}`,
    destination: `${destination.lat},${destination.lng}`,
    mode: travelMode,
  });
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 3000)
      : null;
  try {
    const res = await fetch(`${resolveSovereignMapsUrl()}/route?${params.toString()}`, {
      signal: signal ?? controller?.signal,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return isValidRoutePayload(data) ? data : null;
  } catch {
    return null;
  } finally {
    if (timeoutId !== null && typeof window !== 'undefined') window.clearTimeout(timeoutId);
  }
}
