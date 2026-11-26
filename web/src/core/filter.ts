import { haversineMeters } from './geo.js';
import { isOpenAt } from './hours.js';
import type { Poi, PoiFilter } from './types.js';

function matchesRating(poi: Poi, minRating: number | undefined): boolean {
  if (minRating === undefined) return true;
  const rating = poi.attributes.rating;
  return typeof rating === 'number' && rating >= minRating;
}

function matchesRadius(poi: Poi, filter: PoiFilter): boolean {
  if (!filter.origin || filter.radiusMeters === undefined) return true;
  return haversineMeters(filter.origin, poi) <= filter.radiusMeters;
}

export function filterPois(pois: readonly Poi[], filter: PoiFilter): Poi[] {
  const categorySet =
    filter.categories && filter.categories.length > 0
      ? new Set(filter.categories)
      : null;

  return pois.filter((poi) => {
    if (categorySet && !categorySet.has(poi.category)) return false;
    if (!matchesRating(poi, filter.minRating)) return false;
    if (filter.hasBackupPower && poi.attributes.hasBackupPower !== true) return false;
    if (filter.openNowAtMs !== undefined && !isOpenAt(poi.openingHours, filter.openNowAtMs)) {
      return false;
    }
    return matchesRadius(poi, filter);
  });
}
