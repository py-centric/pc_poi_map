import type { Coordinates, StoreBranch, DayHours, StoreOpenStatus, DistanceUnit } from './types.ts';

export const KM_TO_MILES = 0.621371;

/**
 * Converts a distance in kilometers to the requested distance unit ('km' or 'mi').
 */
export function convertDistance(distanceKm: number, unit: DistanceUnit = 'km'): number {
  return unit === 'mi' ? distanceKm * KM_TO_MILES : distanceKm;
}

/**
 * Calculates the great-circle distance between two geographic points
 * using the Haversine formula.
 *
 * @param coord1 First coordinate pair (latitude/longitude)
 * @param coord2 Second coordinate pair (latitude/longitude)
 * @param unit Optional distance unit ('km' by default, or 'mi')
 * @returns Distance in kilometers (or miles when unit === 'mi')
 */
export function calculateDistance(
  coord1: Coordinates,
  coord2: Coordinates,
  unit: DistanceUnit = 'km'
): number {
  const EARTH_RADIUS_KM = 6371;
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distKm = EARTH_RADIUS_KM * c;
  return unit === 'mi' ? distKm * KM_TO_MILES : distKm;
}

/**
 * Formats a distance value (passed in kilometers) into either Kilometers ('km') or Miles ('mi').
 *
 * @param distanceKm Distance in kilometers
 * @param unit Target display unit ('km' or 'mi')
 * @returns Human-readable string (e.g. '2.4 km', '1.5 mi', '< 0.1 km', or '< 0.1 mi')
 */
export function formatDistance(distanceKm: number, unit: DistanceUnit = 'km'): string {
  const converted = convertDistance(distanceKm, unit);
  const suffix = unit === 'mi' ? 'mi' : 'km';
  if (converted < 0.1) {
    return `< 0.1 ${suffix}`;
  }
  return `${converted.toFixed(1)} ${suffix}`;
}

/**
 * Formats a high-precision route distance (passed in kilometers) into Kilometers or Miles.
 */
export function formatPreciseDistance(distanceKm: number, unit: DistanceUnit = 'km'): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return unit === 'mi' ? '0.00 mi' : '0.00 km';
  }
  const converted = convertDistance(distanceKm, unit);
  const suffix = unit === 'mi' ? 'mi' : 'km';
  if (converted < 10) {
    return `${converted.toFixed(2)} ${suffix}`;
  }
  return `${converted.toFixed(1)} ${suffix}`;
}

/**
 * Evaluates whether a store is currently open based on local day of week and operating hours.
 *
 * @param hours Weekly schedule array
 * @returns StoreOpenStatus object with isOpen boolean, status text, and color badge code
 */
export function getStoreOpenStatus(hours: DayHours[]): StoreOpenStatus {
  const now = new Date();
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDayName = days[now.getDay()] ?? 'Sunday';

  const todayHours = hours.find((h) => h.day.toLowerCase() === currentDayName.toLowerCase());
  if (!todayHours || todayHours.isClosed) {
    return {
      isOpen: false,
      statusText: 'Closed Today',
      statusColor: 'red',
    };
  }

  if (todayHours.is24Hours) {
    return {
      isOpen: true,
      statusText: 'Open 24 Hours',
      statusColor: 'green',
    };
  }

  const [openHour = 0, openMin = 0] = todayHours.open.split(':').map(Number);
  const [closeHour = 0, closeMin = 0] = todayHours.close.split(':').map(Number);

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = openHour * 60 + openMin;
  const closeMinutes = closeHour * 60 + closeMin;

  if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
    const minutesUntilClose = closeMinutes - currentMinutes;
    if (minutesUntilClose <= 60) {
      return {
        isOpen: true,
        statusText: `Closing Soon (${formatTime12h(todayHours.close)})`,
        statusColor: 'orange',
        closingTime: todayHours.close,
      };
    }
    return {
      isOpen: true,
      statusText: `Open Now • Closes ${formatTime12h(todayHours.close)}`,
      statusColor: 'green',
      closingTime: todayHours.close,
    };
  }

  if (currentMinutes < openMinutes) {
    return {
      isOpen: false,
      statusText: `Opens at ${formatTime12h(todayHours.open)}`,
      statusColor: 'orange',
      openingTime: todayHours.open,
    };
  }

  return {
    isOpen: false,
    statusText: 'Closed • Opens tomorrow',
    statusColor: 'red',
  };
}

/**
 * Converts a 24-hour time string ("14:30") to standard 12-hour AM/PM format ("2:30 PM").
 */
export function formatTime12h(time24: string): string {
  const [hStr = '0', mStr = '00'] = time24.split(':');
  const h = parseInt(hStr, 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${period}`;
}

export type TravelModeOption = 'driving' | 'walking' | 'transit';

/**
 * Builds a provider-agnostic `geo:` URI (RFC 5870) for a coordinate pair,
 * optionally labeled with a place name. Opens in the device's default
 * sovereign map handler; no vendor deep links or API keys are involved.
 */
export function buildGeoUri(position: Coordinates, label?: string): string {
  const lat = Number(position.lat.toFixed(6));
  const lng = Number(position.lng.toFixed(6));
  const base = `geo:${lat},${lng}`;
  if (!label || !label.trim()) return base;
  return `${base}?q=${lat},${lng}(${encodeURIComponent(label.trim())})`;
}

/**
 * Generates a sovereign `geo:` directions link to the store destination.
 * Origin and travel mode are handled by the in-app route summary; the URI
 * itself only carries the destination coordinates and label.
 */
export function getDirectionsUrl(
  store: StoreBranch,
  _userCoords?: Coordinates | null,
  _travelMode: TravelModeOption = 'driving'
): string {
  return buildGeoUri(store.position, store.title);
}

/**
 * Generates a sovereign `geo:` navigation deep link for the store's exact coordinates.
 */
export function getNavigationUrl(store: StoreBranch, _userCoords?: Coordinates | null): string {
  return buildGeoUri(store.position, store.title);
}

/**
 * Builds the canonical deep link URL for opening a specific store branch directly in the app.
 */
export function getStoreDeepLink(storeId: string): string {
  if (typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)) {
    return `${window.location.origin}${window.location.pathname}?store=${encodeURIComponent(storeId)}`;
  }
  return `?store=${encodeURIComponent(storeId)}`;
}

/**
 * Converts Geographic LatLng to 2D Screen Pixel relative to map container center
 * using Web Mercator (EPSG:3857) projection (standard slippy-map pixel convention).
 */
export function latLngToScreenPixel(
  targetLat: number,
  targetLng: number,
  centerLat: number,
  centerLng: number,
  zoom: number,
  containerWidth: number,
  containerHeight: number
): { x: number; y: number } {
  const clampLat = (l: number) => Math.min(Math.max(l, -85.05112878), 85.05112878);

  const toWorldPoint = (lat: number, lng: number) => {
    const latRad = (clampLat(lat) * Math.PI) / 180;
    const siny = Math.sin(latRad);
    return {
      x: 256 * (0.5 + lng / 360),
      y: 256 * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)),
    };
  };

  // Normalize longitude delta to handle antimeridian wrapping (-180° / +180°)
  let deltaLng = targetLng - centerLng;
  while (deltaLng > 180) deltaLng -= 360;
  while (deltaLng < -180) deltaLng += 360;

  const centerWorld = toWorldPoint(centerLat, centerLng);
  const targetWorld = toWorldPoint(targetLat, centerLng + deltaLng);

  const scale = Math.pow(2, zoom);
  const x = containerWidth / 2 + (targetWorld.x - centerWorld.x) * scale;
  const y = containerHeight / 2 + (targetWorld.y - centerWorld.y) * scale;

  return { x, y };
}

export interface ScreenEdgeIndicator {
  screenX: number;
  screenY: number;
  edgeX: number;
  edgeY: number;
  screenAngle: number;
  isOffScreen: boolean;
  edge: 'top' | 'bottom' | 'left' | 'right';
}

/**
 * Calculates the exact 2D screen direction and perimeter intersection
 * for an off-screen target location, ensuring the compass arrow
 * points directly along the viewport ray toward the target coordinates.
 */
export function calculateScreenEdgeIndicator(
  targetCoords: Coordinates,
  mapCenter: Coordinates,
  zoom: number,
  containerWidth: number,
  containerHeight: number,
  padding = 24
): ScreenEdgeIndicator {
  const pixel = latLngToScreenPixel(
    targetCoords.lat,
    targetCoords.lng,
    mapCenter.lat,
    mapCenter.lng,
    zoom,
    containerWidth,
    containerHeight
  );

  const isOffScreen =
    pixel.x < 0 || pixel.x > containerWidth || pixel.y < 0 || pixel.y > containerHeight;

  const dx = pixel.x - containerWidth / 2;
  const dy = pixel.y - containerHeight / 2;

  // Screen angle in degrees: 0° = UP (-Y), 90° = RIGHT (+X), 180° = DOWN (+Y), 270° = LEFT (-X)
  const rad = Math.atan2(dx, -dy);
  const deg = (rad * 180) / Math.PI;
  const screenAngle = (deg + 360) % 360;

  const halfW = Math.max(10, containerWidth / 2 - padding);
  const halfH = Math.max(10, containerHeight / 2 - padding);

  const tx = Math.abs(dx) > 0.00001 ? halfW / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 0.00001 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);

  const edgeX = containerWidth / 2 + t * dx;
  const edgeY = containerHeight / 2 + t * dy;

  let edge: 'top' | 'bottom' | 'left' | 'right' = 'top';
  if (t === ty) {
    edge = dy < 0 ? 'top' : 'bottom';
  } else {
    edge = dx < 0 ? 'left' : 'right';
  }

  return {
    screenX: pixel.x,
    screenY: pixel.y,
    edgeX,
    edgeY,
    screenAngle,
    isOffScreen,
    edge,
  };
}


