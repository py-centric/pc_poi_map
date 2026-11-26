import type {
  CrowdReport,
  NormalizedRadarAxis,
  Poi,
  PoiAttributes,
  RadarAxisSpec,
} from './types.js';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeFreshnessWeight(
  ageMinutes: number,
  halfLifeMinutes = 45,
): number {
  if (halfLifeMinutes <= 0) {
    throw new RangeError('halfLifeMinutes must be positive');
  }
  if (ageMinutes <= 0) return 1;
  return Math.pow(0.5, ageMinutes / halfLifeMinutes);
}

export function computeEffectiveCrowdLevel(
  baselinePercent: number,
  report: CrowdReport | null | undefined,
  nowMs: number,
  halfLifeMinutes = 45,
): number {
  const base = clamp(baselinePercent, 0, 100);
  if (!report) return base;
  const ageMinutes = Math.max(0, (nowMs - report.reportedAtMs) / 60_000);
  const weight = computeFreshnessWeight(ageMinutes, halfLifeMinutes);
  const live = clamp(report.levelPercent, 0, 100);
  return weight * live + (1 - weight) * base;
}

export function getPopularTimesForDay(
  matrix: readonly (readonly number[])[] | undefined,
  dayOfWeek: number,
): number[] {
  const row = matrix?.[((dayOfWeek % 7) + 7) % 7];
  return Array.from({ length: 24 }, (_, hour) => clamp(row?.[hour] ?? 0, 0, 100));
}

export function normalizeRadarAxes(
  attributes: PoiAttributes,
  specs: readonly RadarAxisSpec[],
): NormalizedRadarAxis[] {
  return specs.map((spec) => {
    const raw = typeof attributes[spec.key] === 'number'
      ? (attributes[spec.key] as number)
      : spec.min;
    const span = spec.max - spec.min;
    const ratio = span === 0 ? 0 : clamp((raw - spec.min) / span, 0, 1);
    const normalized = spec.invert ? 1 - ratio : ratio;
    return {
      key: spec.key,
      label: spec.label,
      rawValue: raw,
      normalized,
    };
  });
}

export interface HeatmapFeature {
  readonly type: 'Feature';
  readonly geometry: {
    readonly type: 'Point';
    readonly coordinates: readonly [number, number];
  };
  readonly properties: {
    readonly id: string;
    readonly weight: number;
  };
}

export interface HeatmapLayerConfig {
  readonly id: string;
  readonly sourceId: string;
  readonly type: 'heatmap';
  readonly maxzoom: number;
  readonly paint: {
    readonly 'heatmap-weight': readonly unknown[];
    readonly 'heatmap-intensity': number;
    readonly 'heatmap-radius': number;
    readonly 'heatmap-opacity': number;
  };
  readonly data: {
    readonly type: 'FeatureCollection';
    readonly features: readonly HeatmapFeature[];
  };
}

export interface HeatmapOptions {
  readonly id?: string;
  readonly sourceId?: string;
  readonly weightKey?: string;
  readonly maxWeight?: number;
  readonly intensity?: number;
  readonly radiusPx?: number;
  readonly opacity?: number;
  readonly maxzoom?: number;
}

export function buildHeatmapLayerConfig(
  pois: readonly Poi[],
  options: HeatmapOptions = {},
): HeatmapLayerConfig {
  const weightKey = options.weightKey ?? 'rating';
  const maxWeight = options.maxWeight ?? 5;
  const features: HeatmapFeature[] = pois.map((poi) => {
    const raw = poi.attributes[weightKey];
    const numeric = typeof raw === 'number' ? raw : 1;
    const weight = maxWeight > 0 ? clamp(numeric / maxWeight, 0, 1) : 1;
    return {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [poi.lng, poi.lat] },
      properties: { id: poi.id, weight },
    };
  });

  return {
    id: options.id ?? 'pc-poi-heatmap',
    sourceId: options.sourceId ?? 'pc-poi-heatmap-source',
    type: 'heatmap',
    maxzoom: options.maxzoom ?? 16,
    paint: {
      'heatmap-weight': ['get', 'weight'],
      'heatmap-intensity': options.intensity ?? 1.0,
      'heatmap-radius': options.radiusPx ?? 24,
      'heatmap-opacity': options.opacity ?? 0.75,
    },
    data: { type: 'FeatureCollection', features },
  };
}
