import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  Poi,
  PoiFilter,
  LatLng,
  filterPois,
  rankPois,
  clusterPois,
  haversineMeters,
  computeBBox,
  bboxContains,
  PoiCard,
  PoiMap,
  FakeMapProvider,
  mergeTokens,
} from '../src/index.js';

const jhb: LatLng = { lat: -26.2041, lng: 28.0473 };
const cpt: LatLng = { lat: -33.9249, lng: 18.4241 };

const pois: Poi[] = [
  {
    id: 'jhb-cafe-power',
    name: 'JHB Cafe Power',
    category: 'cafe',
    lat: -26.1929,
    lng: 28.0305,
    attributes: { rating: 4.7, hasBackupPower: true, wifiMbps: 150 },
    promoted: true,
    updatedAt: '2026-11-23T08:00:00Z',
  },
  {
    id: 'jhb-cafe-nopower',
    name: 'JHB Cafe NoPower',
    category: 'cafe',
    lat: -26.1950,
    lng: 28.0320,
    attributes: { rating: 4.8, hasBackupPower: false, wifiMbps: 120 },
    updatedAt: '2026-11-23T07:00:00Z',
  },
  {
    id: 'jhb-cowork-power',
    name: 'JHB Coworking Power',
    category: 'coworking',
    lat: -26.2044,
    lng: 28.0598,
    attributes: { rating: 4.4, hasBackupPower: true, wifiMbps: 200 },
    updatedAt: '2026-11-23T09:00:00Z',
  },
  {
    id: 'cpt-cafe-power',
    name: 'CPT Cafe Power',
    category: 'cafe',
    lat: -33.9249,
    lng: 18.4241,
    attributes: { rating: 4.6, hasBackupPower: true, wifiMbps: 100 },
    updatedAt: '2026-11-23T08:00:00Z',
  },
  {
    id: 'cpt-cowork-nopower',
    name: 'CPT Coworking NoPower',
    category: 'coworking',
    lat: -33.9250,
    lng: 18.4260,
    attributes: { rating: 4.3, hasBackupPower: false, wifiMbps: 80 },
    updatedAt: '2026-11-23T08:00:00Z',
  },
];

const cardElement = (poi: Poi, selected?: boolean, tokens?: Record<string, string>) =>
  React.createElement(PoiCard, { poi, selected, onSelect: vi.fn(), tokens });

describe('Use case scenarios', () => {
  it('AC1: load-shedding backup-power plus category multi-filter deterministic ranking', () => {
    const filter: PoiFilter = {
      categories: ['cafe', 'coworking'],
      hasBackupPower: true,
    };
    const filtered = filterPois(pois, filter);
    expect(filtered.map((p) => p.id).sort()).toEqual(
      ['jhb-cafe-power', 'jhb-cowork-power', 'cpt-cafe-power'].sort(),
    );

    const ranked = rankPois(filtered, { nowMs: Date.parse('2026-11-23T08:00:00Z'), origin: jhb });
    const again = rankPois(filtered, { nowMs: Date.parse('2026-11-23T08:00:00Z'), origin: jhb });
    expect(ranked.map((r) => r.poi.id)).toEqual(again.map((r) => r.poi.id));
    expect(ranked.every((r) => r.poi.attributes.hasBackupPower === true)).toBe(true);
    expect(ranked[0]!.poi.id).toBe('jhb-cafe-power');
  });

  it('AC2: spatial clustering aggregation for JHB and CPT POIs', () => {
    const jhbNodes = clusterPois(pois.filter((p) => p.lat > -30), 14, 64);
    const cptNodes = clusterPois(pois.filter((p) => p.lat < -30), 14, 64);
    const allNodes = clusterPois(pois, 10, 64);

    expect(jhbNodes.reduce((s, n) => s + n.count, 0)).toBe(3);
    expect(cptNodes.reduce((s, n) => s + n.count, 0)).toBe(2);
    expect(allNodes.reduce((s, n) => s + n.count, 0)).toBe(5);
    const clusters = allNodes.filter((n) => n.isCluster);
    expect(clusters.length).toBeGreaterThan(0);
    clusters.forEach((c) => {
      expect(c.count).toBeGreaterThan(1);
      expect(c.memberIds.length).toBe(c.count);
    });
  });

  it('AC3: distance sorting and bounding-box filtering', () => {
    const byDistance = [...pois].sort(
      (a, b) => haversineMeters(jhb, a) - haversineMeters(jhb, b),
    );
    const distances = byDistance.map((p) => haversineMeters(jhb, p));
    for (let i = 1; i < distances.length; i += 1) {
      expect(distances[i - 1]).toBeLessThanOrEqual(distances[i]);
    }

    const bbox = computeBBox(pois)!;
    const inside = pois.filter((p) => bboxContains(bbox, p));
    expect(inside.length).toBe(pois.length);

    const tight = {
      minLat: -26.21,
      minLng: 28.04,
      maxLat: -26.19,
      maxLng: 28.06,
    };
    const jhbInside = pois.filter((p) => bboxContains(tight, p));
    expect(jhbInside.every((p) => p.lat > -30)).toBe(true);
  });

  it('AC4: Modern Web Guidance accessibility ARIA keyboard and theme semantics', () => {
    const { rerender } = render(cardElement(pois[0]!, false, { accent: '#ff0000' }));
    const card = screen.getByRole('button', { name: /JHB Cafe Power, cafe/i });
    expect(card).toHaveAttribute('aria-pressed', 'false');
    expect(card).toHaveAttribute('tabIndex', '0');

    fireEvent.keyDown(card, { key: 'Enter' });
    expect(screen.getByRole('button', { name: /JHB Cafe Power, cafe/i })).toBeInTheDocument();

    rerender(cardElement(pois[0]!, true, { accent: '#00ff00' }));
    expect(screen.getByRole('button', { name: /JHB Cafe Power, cafe/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('AC5: empty dataset and invalid coordinates graceful edge-case handling', () => {
    expect(filterPois([], { categories: ['cafe'] })).toEqual([]);
    expect(rankPois([], { origin: jhb })).toEqual([]);
    expect(clusterPois([], 14, 64)).toEqual([]);

    expect(computeBBox([])).toBeNull();
    expect(() => clusterPois(pois, 14, 0)).toThrow(RangeError);

    const invalid: LatLng = { lat: NaN, lng: NaN };
    const dist = haversineMeters(jhb, invalid);
    expect(Number.isNaN(dist)).toBe(true);

    const provider = new FakeMapProvider();
    render(React.createElement(PoiMap, { pois: [], provider, zoom: 13 }));
    expect(provider.nodes.length).toBe(0);
  });
});
