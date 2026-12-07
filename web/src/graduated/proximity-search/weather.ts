import type { Coordinates } from './types.ts';

export type WeatherIconType =
  | 'sun'
  | 'moon'
  | 'cloud-sun'
  | 'cloud'
  | 'fog'
  | 'rain'
  | 'storm'
  | 'snow';

export interface CityWeatherSummary {
  temperatureC: number;
  conditionLabel: string;
  iconType: WeatherIconType;
  fetchedAt: number;
}

interface CacheEntry {
  data: CityWeatherSummary;
  expiresAt: number;
}

const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;
const weatherCache = new Map<string, CacheEntry>();

function mapWmoCodeToWeather(
  code: number,
  isDay: boolean
): { label: string; iconType: WeatherIconType } {
  if (code === 0) {
    return { label: 'Clear sky', iconType: isDay ? 'sun' : 'moon' };
  }
  if (code === 1 || code === 2) {
    return { label: 'Partly cloudy', iconType: isDay ? 'cloud-sun' : 'cloud' };
  }
  if (code === 3) {
    return { label: 'Overcast', iconType: 'cloud' };
  }
  if (code === 45 || code === 48) {
    return { label: 'Foggy', iconType: 'fog' };
  }
  if (code >= 51 && code <= 67) {
    return { label: 'Rain', iconType: 'rain' };
  }
  if (code >= 71 && code <= 77) {
    return { label: 'Snow', iconType: 'snow' };
  }
  if (code >= 80 && code <= 82) {
    return { label: 'Rain showers', iconType: 'rain' };
  }
  if (code >= 85 && code <= 86) {
    return { label: 'Snow showers', iconType: 'snow' };
  }
  if (code >= 95) {
    return { label: 'Thunderstorm', iconType: 'storm' };
  }
  return { label: 'Partly cloudy', iconType: isDay ? 'cloud-sun' : 'cloud' };
}

/**
 * Fetches current weather conditions for the given coordinates via the public Open-Meteo API
 * (no API key required) with an in-memory 10-minute cache per area.
 */
export async function fetchWeatherForCoords(
  coords: Coordinates,
  signal?: AbortSignal
): Promise<CityWeatherSummary | null> {
  const cacheKey = `${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return cached ? cached.data : null;
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    coords.lat.toFixed(4)
  )}&longitude=${encodeURIComponent(
    coords.lng.toFixed(4)
  )}&current=temperature_2m,weather_code,is_day&timezone=auto`;

  try {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    const current = payload?.current;
    if (!current || typeof current.temperature_2m !== 'number') {
      return null;
    }

    const weatherCode = typeof current.weather_code === 'number' ? current.weather_code : 1;
    const isDay = current.is_day !== 0;
    const mapped = mapWmoCodeToWeather(weatherCode, isDay);

    const summary: CityWeatherSummary = {
      temperatureC: Math.round(current.temperature_2m),
      conditionLabel: mapped.label,
      iconType: mapped.iconType,
      fetchedAt: Date.now(),
    };

    weatherCache.set(cacheKey, {
      data: summary,
      expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
    });

    return summary;
  } catch {
    return null;
  }
}
