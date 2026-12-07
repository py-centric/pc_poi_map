export const DEFAULT_MAP_ID = 'DEMO_MAP_ID';

export interface MapsLoaderAdapter {
  setOptions(options: Record<string, unknown>): void;
  importLibrary(name: string): Promise<unknown>;
}

/**
 * Provider-agnostic configuration port for Google Maps client loading.
 * Consumers can inject credentials, Map IDs, regional defaults, optional
 * telemetry/attribution tags, or a custom SDK loader adapter.
 */
export interface MapsConfigPort {
  getApiKey(): string | Promise<string>;
  getMapId(): string | Promise<string>;
  getSolutionChannel?(): string | undefined;
  getAttributionId?(): string | undefined;
  getRegion?(): string;
  getLanguage?(): string;
  getConfigEndpoint?(): string;
  getLoaderAdapter?(): Promise<MapsLoaderAdapter> | MapsLoaderAdapter;
}

let optionsConfigured = false;
let optionsInitPromise: Promise<void> | null = null;
let mapsPromise: Promise<typeof google.maps | null> | null = null;
let serverFetchedKey: string | null = null;
let serverFetchedMapId: string | null = null;
let serverConfigPromise: Promise<{ apiKey: string | null; mapId: string | null }> | null = null;
let demoMapConfigCache: { ok: boolean; checkedAt: number } | null = null;
let demoMapConfigInFlight: Promise<boolean> | null = null;

export type ApiKeySource = 'custom' | 'env' | 'port' | 'none';

function isValidMapsApiKey(candidate: unknown): candidate is string {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim().replace(/^["']|["']$/g, '');
  return (
    trimmed.startsWith('AIza') &&
    trimmed.length >= 35 &&
    !trimmed.includes('YOUR_GOOGLE_MAPS_API_KEY') &&
    !trimmed.includes('MY_GOOGLE_MAPS_API_KEY')
  );
}

function getEnvVar(key: string): string | undefined {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  if (metaEnv && typeof metaEnv[key] === 'string') {
    return metaEnv[key];
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    return process.env[key];
  }
  return undefined;
}

const defaultMapsConfigPort: MapsConfigPort = {
  getApiKey: () => getMapsApiKeyFromStorageOrEnv(),
  getMapId: () => getMapsMapIdFromStorageOrEnv(),
  getSolutionChannel: () => undefined,
  getAttributionId: () => undefined,
  getRegion: () => 'ZA',
  getLanguage: () => 'en',
  getConfigEndpoint: () => '/api/config',
};

let activeConfigPort: MapsConfigPort = defaultMapsConfigPort;

/**
 * Registers a custom MapsConfigPort (or partial overrides) and resets loader memoization.
 */
export function configureMapsPort(port: Partial<MapsConfigPort>): void {
  activeConfigPort = {
    ...defaultMapsConfigPort,
    ...port,
  };
  optionsConfigured = false;
  optionsInitPromise = null;
  mapsPromise = null;
}

/**
 * Restores the default MapsConfigPort.
 */
export function resetMapsPort(): void {
  activeConfigPort = defaultMapsConfigPort;
  optionsConfigured = false;
  optionsInitPromise = null;
  mapsPromise = null;
}

export function getMapsConfigPort(): MapsConfigPort {
  return activeConfigPort;
}

export function getMapsSolutionChannel(): string | undefined {
  return activeConfigPort.getSolutionChannel?.();
}

export function getMapsAttributionId(): string | undefined {
  return activeConfigPort.getAttributionId?.();
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (demoMapConfigCache && !demoMapConfigCache.ok) {
      demoMapConfigCache = null;
    }
  });
}

function ensureServerConfig(): Promise<{ apiKey: string | null; mapId: string | null }> {
  if (typeof window === 'undefined') return Promise.resolve({ apiKey: null, mapId: null });
  if (serverConfigPromise) return serverConfigPromise;

  const endpoint = activeConfigPort.getConfigEndpoint?.() || '/api/config';
  serverConfigPromise = fetch(endpoint)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (isValidMapsApiKey(data?.googleMapsApiKey)) {
        serverFetchedKey = data.googleMapsApiKey.trim().replace(/^["']|["']$/g, '');
      }
      if (
        data?.googleMapsMapId &&
        typeof data.googleMapsMapId === 'string' &&
        data.googleMapsMapId.trim().length > 0
      ) {
        serverFetchedMapId = data.googleMapsMapId.trim();
      }
      return {
        apiKey: serverFetchedKey,
        mapId: serverFetchedMapId,
      };
    })
    .catch(() => ({ apiKey: null, mapId: null }));

  return serverConfigPromise;
}

function getMapsApiKeyFromStorageOrEnv(): string {
  if (typeof window !== 'undefined') {
    const localKey = localStorage.getItem('gmp_api_key');
    if (isValidMapsApiKey(localKey)) {
      return localKey.trim().replace(/^["']|["']$/g, '');
    }
  }

  const envKey = getEnvVar('VITE_GOOGLE_MAPS_API_KEY') || serverFetchedKey;
  if (isValidMapsApiKey(envKey)) {
    return envKey.trim().replace(/^["']|["']$/g, '');
  }

  return '';
}

function getMapsMapIdFromStorageOrEnv(): string {
  if (typeof window !== 'undefined') {
    const localMapId = localStorage.getItem('gmp_map_id');
    if (localMapId && localMapId.trim().length > 0) {
      return localMapId.trim().replace(/^["']|["']$/g, '');
    }
  }

  const envMapId = getEnvVar('VITE_GOOGLE_MAPS_MAP_ID') || serverFetchedMapId;
  if (
    envMapId &&
    typeof envMapId === 'string' &&
    envMapId.trim().length > 0 &&
    !envMapId.includes('YOUR_MAP_ID')
  ) {
    return envMapId.trim().replace(/^["']|["']$/g, '');
  }

  return DEFAULT_MAP_ID;
}

/**
 * Retrieves the active Google Maps API key from the configured MapsConfigPort or storage/env.
 */
export function getMapsApiKey(): string {
  if (activeConfigPort !== defaultMapsConfigPort) {
    const portKey = activeConfigPort.getApiKey();
    if (typeof portKey === 'string' && portKey.trim().length > 0) {
      return portKey.trim().replace(/^["']|["']$/g, '');
    }
  }
  return getMapsApiKeyFromStorageOrEnv();
}

/**
 * Retrieves an optional configured Google Maps Map ID (port -> localStorage -> env -> server -> DEMO_MAP_ID).
 */
export function getMapsMapId(): string {
  if (activeConfigPort !== defaultMapsConfigPort) {
    const portMapId = activeConfigPort.getMapId();
    if (typeof portMapId === 'string' && portMapId.trim().length > 0) {
      return portMapId.trim().replace(/^["']|["']$/g, '');
    }
  }
  return getMapsMapIdFromStorageOrEnv();
}

/**
 * Identifies the source of the currently active API key.
 */
export function getApiKeySource(): ApiKeySource {
  if (activeConfigPort !== defaultMapsConfigPort) {
    const portKey = activeConfigPort.getApiKey();
    if (typeof portKey === 'string' && portKey.trim().length > 0) {
      return 'port';
    }
  }

  if (typeof window !== 'undefined') {
    const localKey = localStorage.getItem('gmp_api_key');
    if (isValidMapsApiKey(localKey)) {
      return 'custom';
    }
  }

  const envKey = getEnvVar('VITE_GOOGLE_MAPS_API_KEY') || serverFetchedKey;
  if (isValidMapsApiKey(envKey)) {
    return 'env';
  }

  return 'none';
}

/**
 * Stores or clears a user-provided API key in localStorage.
 */
export function setMapsApiKey(key: string): void {
  if (typeof window !== 'undefined') {
    const trimmed = key ? key.trim().replace(/^["']|["']$/g, '') : '';
    if (isValidMapsApiKey(trimmed)) {
      localStorage.setItem('gmp_api_key', trimmed);
    } else {
      localStorage.removeItem('gmp_api_key');
    }
  }
}

async function resolveMapsApiKey(): Promise<string> {
  if (activeConfigPort !== defaultMapsConfigPort) {
    const portKey = await activeConfigPort.getApiKey();
    if (typeof portKey === 'string' && portKey.trim().length > 0) {
      return portKey.trim().replace(/^["']|["']$/g, '');
    }
  }
  const existing = getMapsApiKeyFromStorageOrEnv();
  if (existing) return existing;
  await ensureServerConfig();
  return getMapsApiKeyFromStorageOrEnv();
}

export async function resolveMapsMapId(): Promise<string> {
  if (activeConfigPort !== defaultMapsConfigPort) {
    const portMapId = await activeConfigPort.getMapId();
    if (typeof portMapId === 'string' && portMapId.trim().length > 0) {
      return portMapId.trim().replace(/^["']|["']$/g, '');
    }
  }
  await ensureServerConfig();
  return getMapsMapIdFromStorageOrEnv();
}

/**
 * Checks whether Google's mapConfigs:batchGet endpoint can resolve the requested Map ID.
 */
export async function canUseMapIdConfig(mapId: string): Promise<boolean> {
  if (typeof window === 'undefined' || !mapId) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

  if (mapId !== DEFAULT_MAP_ID) {
    return true;
  }

  if (demoMapConfigCache) {
    if (demoMapConfigCache.ok || Date.now() - demoMapConfigCache.checkedAt < 60_000) {
      return demoMapConfigCache.ok;
    }
  }

  if (demoMapConfigInFlight) {
    return demoMapConfigInFlight;
  }

  demoMapConfigInFlight = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? window.setTimeout(() => controller.abort(), 3500) : null;

    try {
      const params = new URLSearchParams({
        language: activeConfigPort.getLanguage?.() || 'en',
        region: activeConfigPort.getRegion?.() || 'ZA',
        alt: 'protojson',
        map_ids: mapId,
        map_type: '1',
      });

      const gVersion = (window as { google?: { maps?: { version?: string } } }).google?.maps?.version;
      if (typeof gVersion === 'string') {
        const [, major, minor] = gVersion.split('.');
        if (major) params.set('major_version', major);
        if (minor) params.set('minor_version', minor);
      }

      const res = await fetch(
        `https://maps.googleapis.com/maps/api/mapsjs/mapConfigs:batchGet?${params.toString()}`,
        {
          method: 'GET',
          mode: 'cors',
          signal: controller?.signal,
        }
      );

      if (!res.ok) {
        demoMapConfigCache = { ok: false, checkedAt: Date.now() };
        return false;
      }

      const parsed = await res.json();
      const firstEntry = Array.isArray(parsed) && Array.isArray(parsed[0]) ? parsed[0][0] : null;
      const isValid = Array.isArray(firstEntry) && firstEntry.length > 1;
      demoMapConfigCache = { ok: isValid, checkedAt: Date.now() };
      return isValid;
    } catch {
      demoMapConfigCache = { ok: false, checkedAt: Date.now() };
      return false;
    } finally {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      demoMapConfigInFlight = null;
    }
  })();

  return demoMapConfigInFlight;
}

async function resolveLoaderAdapter(): Promise<MapsLoaderAdapter> {
  if (activeConfigPort.getLoaderAdapter) {
    return await activeConfigPort.getLoaderAdapter();
  }
  const mod = (await import('@googlemaps/js-api-loader')) as unknown as MapsLoaderAdapter;
  return mod;
}

async function ensureLoaderOptionsConfigured(): Promise<MapsLoaderAdapter> {
  const adapter = await resolveLoaderAdapter();
  if (optionsConfigured) return adapter;
  if (optionsInitPromise) {
    await optionsInitPromise;
    return adapter;
  }

  optionsInitPromise = (async () => {
    const [apiKey, mapId] = await Promise.all([resolveMapsApiKey(), resolveMapsMapId()]);
    if (!optionsConfigured) {
      const solutionChannel = getMapsSolutionChannel();
      const options: Record<string, unknown> = {
        key: apiKey,
        v: 'weekly',
        language: activeConfigPort.getLanguage?.() || 'en',
        region: activeConfigPort.getRegion?.() || 'ZA',
        ...(solutionChannel ? { solutionChannel } : {}),
      };
      if (mapId && mapId !== DEFAULT_MAP_ID) {
        options.mapIds = [mapId];
      }
      adapter.setOptions(options);
      optionsConfigured = true;
    }
  })();

  await optionsInitPromise;
  return adapter;
}

/**
 * Dynamically loads a Google Maps JavaScript API library with configured loader options.
 */
export async function importMapsLibrary<T = unknown>(name: string): Promise<T> {
  const adapter = await ensureLoaderOptionsConfigured();
  return (await adapter.importLibrary(name)) as T;
}

/**
 * Pre-initializes core Google Maps libraries.
 */
export async function loadGoogleMaps(): Promise<typeof google.maps | null> {
  if (typeof window === 'undefined') return null;

  const win = window as { google?: { maps?: typeof google.maps } };
  if (win.google?.maps?.Map) {
    return win.google.maps;
  }

  if (mapsPromise) {
    return mapsPromise;
  }

  mapsPromise = (async () => {
    try {
      const adapter = await ensureLoaderOptionsConfigured();

      await Promise.all([
        adapter.importLibrary('core'),
        adapter.importLibrary('maps'),
        adapter.importLibrary('marker'),
        adapter.importLibrary('places'),
        adapter.importLibrary('geometry'),
      ]);

      return win.google?.maps || null;
    } catch (err) {
      console.warn('Google Maps JS load error:', err);
      return win.google?.maps || null;
    }
  })();

  return mapsPromise;
}
