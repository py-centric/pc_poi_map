import { ALL_COUNTRIES, GovernanceRegime } from '../data/countries.ts';
import { MAJOR_WORLD_CITIES } from '../data/gazetteer.ts';

export interface LocationSearchResult {
  key: string;
  kind: 'country' | 'city';
  name: string;
  countryId: string;
  countryName: string;
  iso3: string;
  subtitle: string;
  coordinates: [number, number]; // [lon, lat]
  flatZoomScale: number;
  globeZoomScale: number;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface IndexedLocation extends LocationSearchResult {
  normName: string;
  normAlt: string;
  weight: number;
}

const INDEXED_LOCATIONS: IndexedLocation[] = (() => {
  const entries: IndexedLocation[] = [];
  const seenCityKeys = new Set<string>();

  // 1. Index all countries & territories
  for (const c of ALL_COUNTRIES) {
    if (c.id === '010' || c.id === '260') continue;
    entries.push({
      key: `country-${c.id}`,
      kind: 'country',
      name: c.name,
      countryId: c.id,
      countryName: c.name,
      iso3: c.iso3,
      subtitle: `${c.iso3} · Capital: ${c.capital}`,
      coordinates: c.coordinates,
      flatZoomScale: c.isMicrostatePin ? 4.4 : 2.5,
      globeZoomScale: c.isMicrostatePin ? 2.0 : 1.55,
      normName: normalizeSearchText(c.name),
      normAlt: `${normalizeSearchText(c.iso3)} ${normalizeSearchText(c.region)}`,
      weight: 100 + Math.min(80, Math.log10(Math.max(1, c.gdpBillions)) * 18),
    });

    // Also index national capitals as distinct addressable city pins
    if (c.regime !== GovernanceRegime.Territory && c.capital) {
      const primaryCapName = c.capital.split('/')[0].trim();
      const dedupeKey = `${c.id}:${normalizeSearchText(primaryCapName)}`;
      if (!seenCityKeys.has(dedupeKey) && normalizeSearchText(primaryCapName) !== normalizeSearchText(c.name)) {
        seenCityKeys.add(dedupeKey);
        entries.push({
          key: `capital-${c.id}`,
          kind: 'city',
          name: primaryCapName,
          countryId: c.id,
          countryName: c.name,
          iso3: c.iso3,
          subtitle: `Capital · ${c.name} (${c.iso3})`,
          coordinates: c.coordinates,
          flatZoomScale: 3.8,
          globeZoomScale: 1.85,
          normName: normalizeSearchText(primaryCapName),
          normAlt: `${normalizeSearchText(c.capital)} ${normalizeSearchText(c.name)}`,
          weight: 85 + Math.min(50, Math.log10(Math.max(1, c.gdpBillions)) * 10),
        });
      }
    }
  }

  // 2. Index major global cities, diplomatic hubs, and strategic ports
  for (const city of MAJOR_WORLD_CITIES) {
    const dedupeKey = `${city.countryId}:${normalizeSearchText(city.name)}`;
    if (seenCityKeys.has(dedupeKey)) continue;
    seenCityKeys.add(dedupeKey);
    entries.push({
      key: `city-${city.id}`,
      kind: 'city',
      name: city.name,
      countryId: city.countryId,
      countryName: city.countryName,
      iso3: city.iso3,
      subtitle: `${city.role} · ${city.countryName} (${city.iso3})`,
      coordinates: city.coordinates,
      flatZoomScale: 4.0,
      globeZoomScale: 1.9,
      normName: normalizeSearchText(city.name),
      normAlt: `${normalizeSearchText(city.countryName)} ${normalizeSearchText(city.iso3)} ${normalizeSearchText(city.role)}`,
      weight: 78 + (city.populationMillions ?? 1) * 1.4,
    });
  }

  return entries;
})();

/**
 * Searches both sovereign countries and global cities/capitals/ports, ranking
 * exact matches first, then word-prefix matches, then substring matches.
 */
export function searchLocations(
  query: string,
  limit: number = 8
): LocationSearchResult[] {
  const q = normalizeSearchText(query);
  if (!q) return [];

  const scored: Array<{ entry: IndexedLocation; score: number }> = [];

  for (const entry of INDEXED_LOCATIONS) {
    let matchScore = 0;
    if (entry.normName === q) {
      matchScore = 1000;
    } else if (entry.kind === 'country' && normalizeSearchText(entry.iso3) === q) {
      matchScore = 960;
    } else if (entry.normName.startsWith(q)) {
      matchScore = 750;
    } else if (
      entry.normName.split(/[\s\-.,()]+/).some((token) => token.startsWith(q))
    ) {
      matchScore = 580;
    } else if (entry.normName.includes(q)) {
      matchScore = 420;
    } else if (entry.normAlt.split(/[\s\-.,()]+/).some((token) => token.startsWith(q))) {
      matchScore = 260;
    } else if (entry.normAlt.includes(q)) {
      matchScore = 160;
    }

    if (matchScore > 0) {
      scored.push({
        entry,
        score: matchScore + entry.weight,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ entry }) => ({
    key: entry.key,
    kind: entry.kind,
    name: entry.name,
    countryId: entry.countryId,
    countryName: entry.countryName,
    iso3: entry.iso3,
    subtitle: entry.subtitle,
    coordinates: entry.coordinates,
    flatZoomScale: entry.flatZoomScale,
    globeZoomScale: entry.globeZoomScale,
  }));
}
