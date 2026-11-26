import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  asCents,
  bboxContains,
  bboxIntersects,
  buildHeatmapLayerConfig,
  clusterPois,
  computeBBox,
  computeEffectiveCrowdLevel,
  deserializePoiCollection,
  expandBBox,
  filterPois,
  getPopularTimesForDay,
  haversineMeters,
  isOpenAt,
  normalizeRadarAxes,
  rankPois,
  serializePoiCollection,
  type Poi,
  type RadarAxisSpec,
} from '../index.js';

const vectorsPath = resolve(process.cwd(), '../test_vectors/poi_map_vectors.json');
const vectors = JSON.parse(readFileSync(vectorsPath, 'utf-8'));

describe('Shared test vectors (TS parity)', () => {
  it('matches haversine distance vectors', () => {
    for (const tc of vectors.haversine) {
      const dist = haversineMeters(
        { lat: tc.lat1, lng: tc.lng1 },
        { lat: tc.lat2, lng: tc.lng2 },
      );
      expect(Math.abs(dist - tc.expectedMeters)).toBeLessThanOrEqual(tc.toleranceMeters);
    }
  });

  it('matches Africa/Johannesburg opening hours including midnight wrap', () => {
    for (const tc of vectors.openingHoursSast) {
      const open = isOpenAt(tc.windows, Date.parse(tc.utcIso));
      expect(open, tc.name).toBe(tc.expectedOpen);
    }
  });

  it('matches filter engine vector', () => {
    const fc = vectors.filterCase;
    const result = filterPois(vectors.pois as Poi[], {
      categories: fc.categories,
      minRating: fc.minRating,
      openNowAtMs: Date.parse(fc.openNowAtIso),
      hasBackupPower: fc.hasBackupPower,
      origin: fc.origin,
      radiusMeters: fc.radiusMeters,
    });
    expect(result.map((p) => p.id)).toEqual(fc.expectedIds);
  });

  it('matches ranking engine and promoted cap vector', () => {
    const rc = vectors.rankingCase;
    const ranked = rankPois(vectors.pois as Poi[], {
      nowMs: Date.parse(rc.nowIso),
      origin: rc.origin,
      maxPromoted: rc.maxPromoted,
    });
    expect(ranked).toHaveLength(vectors.pois.length);
    const capped = ranked.filter((r) => r.promotedCapped).map((r) => r.poi.id).sort();
    expect(capped).toEqual([...rc.expectedPromotedCappedIds].sort());
    const topPromoted = ranked.filter((r) => r.poi.promoted && !r.promotedCapped);
    expect(topPromoted).toHaveLength(rc.expectedTopPromotedCount);
  });

  it('matches deterministic grid clustering vector', () => {
    const cc = vectors.clusteringCase;
    const nodes = clusterPois(vectors.pois as Poi[], cc.zoom, cc.cellSizePx);
    const clusters = nodes.filter((n) => n.isCluster);
    const leaves = nodes.filter((n) => !n.isCluster);
    expect(clusters).toHaveLength(cc.expectedClusterCount);
    expect(leaves).toHaveLength(cc.expectedLeafCount);
    expect(nodes.reduce((sum, n) => sum + n.count, 0)).toBe(vectors.pois.length);
  });

  it('matches crowd freshness decay vector', () => {
    const cd = vectors.crowdDecayCase;
    const nowMs = 1_700_000_000_000;
    const effective = computeEffectiveCrowdLevel(
      cd.baselinePercent,
      { levelPercent: cd.reportLevelPercent, reportedAtMs: nowMs - cd.ageMinutes * 60_000 },
      nowMs,
      cd.halfLifeMinutes,
    );
    expect(Math.abs(effective - cd.expectedEffectivePercent)).toBeLessThanOrEqual(cd.tolerance);
  });

  it('matches attribute radar normalization vector', () => {
    const rn = vectors.radarNormalizationCase;
    const axes = normalizeRadarAxes(rn.attributes, rn.specs as RadarAxisSpec[]);
    axes.forEach((axis, i) => {
      expect(Math.abs(axis.normalized - rn.expectedValues[i])).toBeLessThanOrEqual(rn.tolerance);
    });
  });
});

describe('Core utilities and codec', () => {
  it('computes, expands, and tests bounding boxes', () => {
    const bbox = computeBBox(vectors.pois as Poi[]);
    expect(bbox).not.toBeNull();
    expect(bboxContains(bbox!, vectors.pois[0])).toBe(true);
    const expanded = expandBBox(bbox!, 0.01);
    expect(bboxIntersects(bbox!, expanded)).toBe(true);
    expect(computeBBox([])).toBeNull();
  });

  it('round-trips POI collections with schemaVersion and integer cents', () => {
    expect(asCents(25000)).toBe(25000);
    expect(() => asCents(12.5)).toThrow();
    const raw = serializePoiCollection(vectors.pois as Poi[]);
    const decoded = deserializePoiCollection(raw);
    expect(decoded).toHaveLength(vectors.pois.length);
    expect(() => deserializePoiCollection('{"schemaVersion":99,"pois":[]}')).toThrow();
  });

  it('builds MapLibre heatmap layer config and handles popular times safely', () => {
    const hm = buildHeatmapLayerConfig(vectors.pois as Poi[]);
    expect(hm.type).toBe('heatmap');
    expect(hm.data.features).toHaveLength(vectors.pois.length);
    expect(getPopularTimesForDay(undefined, 1)).toHaveLength(24);
  });
});
