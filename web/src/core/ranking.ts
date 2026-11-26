import { clamp, computeFreshnessWeight } from './analytics.js';
import { haversineMeters } from './geo.js';
import type { Poi, PoiScorer, RankContext, RankedPoi } from './types.js';

const SEVEN_DAYS_MINUTES = 7 * 24 * 60;

export const defaultPoiScorer: PoiScorer = (poi, ctx) => {
  const rating = typeof poi.attributes.rating === 'number' ? poi.attributes.rating : 3.0;
  const ratingScore = clamp(rating / 5.0, 0, 1);

  const distanceScore = ctx.origin
    ? 1 / (1 + haversineMeters(ctx.origin, poi) / 2000)
    : 0.5;

  const powerScore = poi.attributes.hasBackupPower ? 1.0 : 0.0;

  let freshnessScore = 0.5;
  if (ctx.nowMs !== undefined) {
    const updatedMs = Date.parse(poi.updatedAt);
    if (!Number.isNaN(updatedMs)) {
      const ageMin = Math.max(0, (ctx.nowMs - updatedMs) / 60_000);
      freshnessScore = computeFreshnessWeight(ageMin, SEVEN_DAYS_MINUTES);
    }
  }

  const base =
    ratingScore * 0.5 +
    distanceScore * 0.3 +
    powerScore * 0.1 +
    freshnessScore * 0.1;

  return poi.promoted ? Math.min(1.0, base + 0.05) : base;
};

function compareScored(a: { poi: Poi; score: number }, b: { poi: Poi; score: number }): number {
  if (b.score !== a.score) return b.score - a.score;
  return a.poi.id < b.poi.id ? -1 : a.poi.id > b.poi.id ? 1 : 0;
}

export function rankPois(
  pois: readonly Poi[],
  ctx: RankContext = {},
  scorer: PoiScorer = defaultPoiScorer,
): RankedPoi[] {
  const maxPromoted = Math.max(0, ctx.maxPromoted ?? 2);
  const scored = pois.map((poi) => ({ poi, score: scorer(poi, ctx) }));
  scored.sort(compareScored);

  const primary: RankedPoi[] = [];
  const demoted: RankedPoi[] = [];
  let promotedUsed = 0;

  for (const item of scored) {
    if (item.poi.promoted) {
      if (promotedUsed < maxPromoted) {
        promotedUsed += 1;
        primary.push({ poi: item.poi, score: item.score, promotedCapped: false });
      } else {
        demoted.push({ poi: item.poi, score: item.score, promotedCapped: true });
      }
    } else {
      primary.push({ poi: item.poi, score: item.score, promotedCapped: false });
    }
  }

  return [...primary, ...demoted];
}
