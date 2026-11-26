export const SCHEMA_VERSION = 1 as const;

export type Cents = number & { readonly __brand: 'Cents' };

export function asCents(value: number): Cents {
  if (!Number.isInteger(value)) {
    throw new RangeError(`Expected integer ZAR cents, got ${value}`);
  }
  return value as Cents;
}

export interface LatLng {
  readonly lat: number;
  readonly lng: number;
}

export interface BBox {
  readonly minLat: number;
  readonly minLng: number;
  readonly maxLat: number;
  readonly maxLng: number;
}

export interface OpeningHoursWindow {
  /** 0 = Sunday .. 6 = Saturday in Africa/Johannesburg (SAST, UTC+2). */
  readonly day: number;
  /** 24h HH:MM format, e.g. "08:00". */
  readonly open: string;
  /** 24h HH:MM format, e.g. "17:00" or "02:00" (midnight wrap). */
  readonly close: string;
}

export interface PoiAttributes {
  readonly rating?: number;
  readonly hasBackupPower?: boolean;
  readonly wifiMbps?: number;
  readonly noiseDb?: number;
  readonly outlets?: number;
  readonly dayPassCents?: Cents;
  readonly [key: string]: number | string | boolean | undefined;
}

export interface Poi {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly lat: number;
  readonly lng: number;
  readonly attributes: PoiAttributes;
  readonly h3?: string;
  readonly promoted?: boolean;
  readonly updatedAt: string;
  readonly openingHours?: readonly OpeningHoursWindow[];
  readonly popularTimes?: readonly (readonly number[])[];
}

export interface PoiCollectionEnvelope {
  readonly schemaVersion: typeof SCHEMA_VERSION;
  readonly pois: readonly Poi[];
}

export interface PoiFilter {
  readonly categories?: readonly string[];
  readonly minRating?: number;
  readonly openNowAtMs?: number;
  readonly hasBackupPower?: boolean;
  readonly origin?: LatLng;
  readonly radiusMeters?: number;
}

export interface RankContext {
  readonly nowMs?: number;
  readonly origin?: LatLng;
  readonly maxPromoted?: number;
}

export type PoiScorer = (poi: Poi, ctx: RankContext) => number;

export interface RankedPoi {
  readonly poi: Poi;
  readonly score: number;
  readonly promotedCapped: boolean;
}

export interface ClusterNode {
  readonly id: string;
  readonly isCluster: boolean;
  readonly lat: number;
  readonly lng: number;
  readonly count: number;
  readonly memberIds: readonly string[];
  readonly bbox: BBox;
}

export interface CrowdReport {
  readonly levelPercent: number;
  readonly reportedAtMs: number;
}

export interface RadarAxisSpec {
  readonly key: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly invert?: boolean;
}

export interface NormalizedRadarAxis {
  readonly key: string;
  readonly label: string;
  readonly rawValue: number;
  readonly normalized: number;
}
