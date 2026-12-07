import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANNOTATION_STORAGE_KEY,
  type MapAnnotation,
  clientPointToSvgViewBox,
  computeArrowGeometry,
  deserializeAnnotations,
  loadSessionAnnotations,
  saveSessionAnnotations,
  svgViewBoxToLonLat,
} from './annotations.ts';
import { createMapProjection } from './projections.ts';

test('clientPointToSvgViewBox accounts for xMidYMid meet letterboxing accurately', () => {
  // Container is 900x710 (taller than 900x510 viewBox -> 100px top and 100px bottom letterbox)
  const ptCenter = clientPointToSvgViewBox(
    450,
    355,
    { left: 0, top: 0, width: 900, height: 710 },
    900,
    510
  );
  assert.ok(ptCenter);
  assert.equal(Math.round(ptCenter[0]), 450);
  assert.equal(Math.round(ptCenter[1]), 255);
});

test('svgViewBoxToLonLat round-trips projected coordinates across zoomed Natural Earth and 3D Globe', () => {
  const targetLonLat: [number, number] = [23.1, 54.1]; // Suwalki Corridor
  const proj = createMapProjection('natural-earth', { lon: -15, lat: -18 }, 900, 510);
  const rawPt = proj(targetLonLat);
  assert.ok(rawPt);

  const camera = { k: 2.5, x: -320, y: -180 };
  const zoomedSvgPt: [number, number] = [
    rawPt[0] * camera.k + camera.x,
    rawPt[1] * camera.k + camera.y,
  ];

  const recovered = svgViewBoxToLonLat(
    zoomedSvgPt,
    camera,
    0,
    proj,
    'natural-earth',
    { lon: -15, lat: -18 }
  );
  assert.ok(recovered);
  assert.ok(Math.abs(recovered[0] - targetLonLat[0]) < 0.25);
  assert.ok(Math.abs(recovered[1] - targetLonLat[1]) < 0.25);

  // Outside 3D globe horizon returns null cleanly
  const globeProj = createMapProjection('globe', { lon: -15, lat: -18 }, 900, 510);
  const offDisk = svgViewBoxToLonLat(
    [15, 15],
    { k: 1, x: 0, y: 0 },
    0,
    globeProj,
    'globe',
    { lon: -15, lat: -18 }
  );
  assert.equal(offDisk, null);
});

test('computeArrowGeometry calculates directional arrowhead polygon and midpoint', () => {
  const geom = computeArrowGeometry([100, 200], [200, 200], 12, 5);
  assert.equal(geom.length, 100);
  assert.deepEqual(geom.midpoint, [150, 200]);
  assert.ok(geom.shaftEnd[0] < 200 && geom.shaftEnd[0] > 185);
  assert.equal(geom.shaftEnd[1], 200);
  assert.ok(geom.headPoints.startsWith('200.00,200.00 '));
});

test('sessionStorage persistence saves, validates, and restores labels and arrows', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const sample: MapAnnotation[] = [
    {
      id: 'lbl-1',
      kind: 'label',
      coordinates: [23.15, 54.12],
      text: 'Suwałki Gap',
      color: '#991B1B',
      createdAt: 1700000000000,
    },
    {
      id: 'arr-1',
      kind: 'arrow',
      startCoordinates: [32.55, 30.0],
      endCoordinates: [43.3, 12.6],
      text: 'Red Sea Transit Corridor',
      color: '#1E3A8A',
      createdAt: 1700000001000,
    },
  ];

  saveSessionAnnotations(sample, mockStorage);
  assert.ok(store.has(ANNOTATION_STORAGE_KEY));

  const restored = loadSessionAnnotations(mockStorage);
  assert.equal(restored.length, 2);
  assert.equal(restored[0].kind, 'label');
  assert.equal(restored[0].text, 'Suwałki Gap');
  assert.equal(restored[1].kind, 'arrow');
  if (restored[1].kind === 'arrow') {
    assert.deepEqual(restored[1].endCoordinates, [43.3, 12.6]);
  }

  // Rejects malformed JSON or invalid coordinates gracefully
  assert.deepEqual(deserializeAnnotations('{broken-json'), []);
  assert.deepEqual(
    deserializeAnnotations(
      JSON.stringify([
        { id: 'bad-1', kind: 'label', coordinates: [999, 999], text: 'Out of bounds' },
        { id: 'bad-2', kind: 'label', coordinates: [10, 20], text: '   ' },
      ])
    ),
    []
  );
});
