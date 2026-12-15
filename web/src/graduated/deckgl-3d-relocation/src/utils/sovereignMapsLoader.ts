/**
 * Sovereign maps configuration for the relocation map shells.
 *
 * Replaces the former vendor JS API script loader. Zero Google SDK symbols,
 * zero API keys, zero script injection. Map shells render a deterministic
 * offline SVG vector basemap; a self-hosted sovereign maps service (default
 * http://127.0.0.1:8182) can optionally supply OSM ODbL raster tiles when
 * SOVEREIGN_MAPS_URL / VITE_SOVEREIGN_MAPS_URL is explicitly configured.
 */

export const DEFAULT_SOVEREIGN_MAPS_URL = 'http://127.0.0.1:8182';
export const SOVEREIGN_MAPS_ATTRIBUTION = '\u00a9 OpenStreetMap contributors (ODbL)';
export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

export interface SovereignMaps3DConfigPort {
  getMapsUrl?(): string | undefined;
  getTileUrlTemplate?(): string | undefined;
  getAttribution?(): string | undefined;
}

const defaultConfigPort: SovereignMaps3DConfigPort = {};
let activeConfigPort: SovereignMaps3DConfigPort = defaultConfigPort;

export function configureSovereignMaps3DPort(port: Partial<SovereignMaps3DConfigPort>): void {
  activeConfigPort = { ...defaultConfigPort, ...port };
}

export function resetSovereignMaps3DPort(): void {
  activeConfigPort = defaultConfigPort;
}

function getEnvVar(key: string): string | undefined {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  if (metaEnv && typeof metaEnv[key] === 'string' && metaEnv[key] !== '') return metaEnv[key];
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    const value = process.env[key];
    if (value && value.trim() !== '') return value;
  }
  return undefined;
}

function getExplicitMapsUrl(): string | undefined {
  const portUrl = activeConfigPort.getMapsUrl?.();
  if (typeof portUrl === 'string' && portUrl.trim() !== '') return portUrl.trim();
  const envUrl = getEnvVar('SOVEREIGN_MAPS_URL') || getEnvVar('VITE_SOVEREIGN_MAPS_URL');
  if (typeof envUrl === 'string' && envUrl.trim() !== '' && !envUrl.startsWith('%')) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return undefined;
}

/** Resolves the sovereign maps service base URL (explicit config or default). */
export function resolveSovereignMaps3DUrl(): string {
  return getExplicitMapsUrl() ?? DEFAULT_SOVEREIGN_MAPS_URL;
}

/** True only when an explicit sovereign service URL was configured. */
export function isSovereignRemoteConfigured(): boolean {
  return getExplicitMapsUrl() !== undefined;
}

/** Remote tiles are used only when explicitly configured and online. */
export function isSovereignRemoteAvailable(): boolean {
  if (!isSovereignRemoteConfigured()) return false;
  return typeof navigator !== 'undefined' && navigator.onLine === true;
}

/** Slippy-map raster tile URL template for the sovereign service. */
export function resolveSovereignTileUrlTemplate(): string {
  const portTemplate = activeConfigPort.getTileUrlTemplate?.();
  if (typeof portTemplate === 'string' && portTemplate.includes('{z}')) return portTemplate;
  return `${resolveSovereignMaps3DUrl()}/tiles/{z}/{x}/{y}.png`;
}

/** Substitutes {z}/{x}/{y} placeholders in a slippy-map tile template. */
export function buildSovereignTileUrl(template: string, z: number, x: number, y: number): string {
  return template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
}

/** Attribution line for the sovereign basemap (ODbL by default). */
export function getSovereignMapsAttribution(): string {
  return activeConfigPort.getAttribution?.() ?? SOVEREIGN_MAPS_ATTRIBUTION;
}
