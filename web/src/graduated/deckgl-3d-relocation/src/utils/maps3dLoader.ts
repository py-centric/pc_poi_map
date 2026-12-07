export interface Maps3DConfigPort {
  getApiKey(): string | Promise<string>;
  getAttributionId?(): string | undefined;
  getConfigEndpoint?(): string;
}

const defaultConfigPort: Maps3DConfigPort = {
  getApiKey: () => getGoogleMapsApiKey(),
  getAttributionId: () => undefined,
  getConfigEndpoint: () => '/api/config',
};

let activeConfigPort: Maps3DConfigPort = defaultConfigPort;
let mapsLoadingPromise: Promise<unknown> | null = null;
let activeLoadedKey: string | null = null;

export function configureMaps3DPort(port: Partial<Maps3DConfigPort>): void {
  activeConfigPort = { ...defaultConfigPort, ...port };
  mapsLoadingPromise = null;
}

export function getGoogleMapsApiKey(): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  const viteKey = metaEnv?.VITE_GOOGLE_MAPS_API_KEY;
  if (viteKey && viteKey.trim() !== '' && !viteKey.startsWith('%')) {
    return viteKey.trim();
  }
  if (typeof window !== 'undefined') {
    const winKey = (window as unknown as { __GOOGLE_MAPS_API_KEY__?: string }).__GOOGLE_MAPS_API_KEY__;
    if (winKey && typeof winKey === 'string' && winKey.trim() !== '' && !winKey.startsWith('%')) {
      return winKey.trim();
    }
  }
  if (typeof process !== 'undefined' && process.env?.VITE_GOOGLE_MAPS_API_KEY) {
    const procKey = process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (procKey.trim() !== '') {
      return procKey.trim();
    }
  }
  return '';
}

/**
 * Dynamically loads the Google Maps JavaScript API with maps3d library enabled.
 */
export async function loadGoogleMapsScript(apiKey?: string): Promise<any> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  let effectiveKey =
    apiKey && apiKey.trim() !== '' ? apiKey.trim() : await activeConfigPort.getApiKey();

  if (!effectiveKey) {
    try {
      const endpoint = activeConfigPort.getConfigEndpoint?.() || '/api/config';
      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        if (
          data?.googleMapsApiKey &&
          typeof data.googleMapsApiKey === 'string' &&
          data.googleMapsApiKey.trim() !== ''
        ) {
          effectiveKey = data.googleMapsApiKey.trim();
          (window as unknown as { __GOOGLE_MAPS_API_KEY__?: string }).__GOOGLE_MAPS_API_KEY__ =
            effectiveKey;
        }
      }
    } catch {
      // Config endpoint unavailable
    }
  }

  if (!effectiveKey) {
    return Promise.reject(
      new Error('Maps API key is not configured via Maps3DConfigPort or environment.')
    );
  }

  const win = window as unknown as { google?: { maps?: any }; __googleMaps3DLoaded?: () => void };
  if (win.google?.maps && activeLoadedKey === effectiveKey) {
    return Promise.resolve(win.google);
  }

  if (mapsLoadingPromise && activeLoadedKey === effectiveKey) {
    return mapsLoadingPromise;
  }

  const existingScript = document.getElementById('google-maps-3d-script') as HTMLScriptElement | null;
  if (existingScript && activeLoadedKey !== effectiveKey) {
    existingScript.remove();
    mapsLoadingPromise = null;
  }

  activeLoadedKey = effectiveKey;

  mapsLoadingPromise = new Promise((resolve, reject) => {
    let isResolved = false;
    const finishLoading = async () => {
      if (isResolved) return;
      isResolved = true;
      try {
        const g = win.google;
        if (g?.maps?.importLibrary) {
          await Promise.all([
            g.maps.importLibrary('maps3d'),
            g.maps.importLibrary('marker'),
            g.maps.importLibrary('places'),
            g.maps.importLibrary('maps'),
          ]).catch(() => undefined);
        }
        if (typeof customElements !== 'undefined' && customElements.whenDefined) {
          await customElements.whenDefined('gmp-map-3d').catch(() => undefined);
        }
        resolve(win.google);
      } catch {
        resolve(win.google);
      }
    };

    win.__googleMaps3DLoaded = finishLoading;

    const script = document.createElement('script');
    script.id = 'google-maps-3d-script';
    const attributionId = activeConfigPort.getAttributionId?.();
    const attrParam = attributionId
      ? `&internal_usage_attribution_ids=${encodeURIComponent(attributionId)}`
      : '';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      effectiveKey
    )}&v=beta&libraries=maps3d,places,marker,maps&loading=async${attrParam}&callback=__googleMaps3DLoaded`;
    script.async = true;
    script.defer = true;
    script.onload = finishLoading;
    script.onerror = (err) => {
      mapsLoadingPromise = null;
      reject(err);
    };
    document.head.appendChild(script);
  });

  return mapsLoadingPromise;
}
