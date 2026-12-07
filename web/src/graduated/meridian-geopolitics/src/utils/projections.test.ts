import test from 'node:test';
import assert from 'node:assert/strict';
import { geoPath } from 'd3-geo';
import {
  MAP_PROJECTIONS,
  createMapProjection,
  isPointVisibleOnProjection,
  computeRotationForCoordinate,
  clampLatitude,
  wrapLongitude,
  SVG_MAP_WIDTH,
  SVG_MAP_HEIGHT,
} from './projections.ts';

test('all 6 map projections construct valid SVG sphere or graticule paths within bounds', () => {
  assert.equal(MAP_PROJECTIONS.length, 6);
  for (const meta of MAP_PROJECTIONS) {
    const proj = createMapProjection(meta.id, { lon: -15, lat: -20 });
    const path = geoPath(proj);
    const d = path({
      type: 'LineString',
      coordinates: [
        [-77.04, 38.9],
        [2.35, 48.86],
      ],
    });
    assert.ok(d && d.length > 5, `Projection ${meta.id} failed to render geodesic path`);

    const sphereBounds = path.bounds({ type: 'Sphere' });
    assert.ok(
      sphereBounds[0][0] >= 0 &&
        sphereBounds[0][1] >= 0 &&
        sphereBounds[1][0] <= SVG_MAP_WIDTH &&
        sphereBounds[1][1] <= SVG_MAP_HEIGHT,
      `Projection ${meta.id} Sphere bounds exceed viewport: ${JSON.stringify(sphereBounds)}`
    );

    // Washington DC should project inside viewport bounds on default view or rotated view
    const rot = computeRotationForCoordinate([-77.04, 38.9], meta.id);
    const centeredProj = createMapProjection(meta.id, rot);
    const pt = centeredProj([-77.04, 38.9]);
    assert.ok(pt, `Projection ${meta.id} returned null for centered point`);
    assert.ok(
      pt[0] >= 0 && pt[0] <= SVG_MAP_WIDTH && pt[1] >= 0 && pt[1] <= SVG_MAP_HEIGHT,
      `Projection ${meta.id} point out of SVG bounds: ${pt}`
    );
  }
});

test('3D Globe horizon culling hides antipodal back-hemisphere points and shows front-hemisphere points', () => {
  // Center globe on New Delhi [77.21, 28.61] => rotation [-77.21, -28.61]
  const rot = computeRotationForCoordinate([77.21, 28.61], 'globe');
  assert.equal(isPointVisibleOnProjection([77.21, 28.61], 'globe', rot), true); // New Delhi visible
  assert.equal(isPointVisibleOnProjection([103.82, 1.35], 'globe', rot), true); // Singapore visible
  assert.equal(isPointVisibleOnProjection([-77.04, 38.9], 'globe', rot), false); // Washington DC on back of globe
  assert.equal(isPointVisibleOnProjection([-58.38, -34.6], 'globe', rot), false); // Buenos Aires on back of globe
});

test('Mercator projection frames inhabited continents cleanly and culls extreme Antarctic markers', () => {
  const proj = createMapProjection('mercator');
  const london = proj([-0.13, 51.51]);
  const capeTown = proj([18.42, -33.92]);
  assert.ok(london && capeTown);
  assert.ok(london[1] > 40 && london[1] < SVG_MAP_HEIGHT - 40);
  assert.ok(capeTown[1] > london[1] && capeTown[1] < SVG_MAP_HEIGHT - 20);
  assert.equal(isPointVisibleOnProjection([0, -82], 'mercator', { lon: 0, lat: 0 }), false);
});

test('wrapLongitude and clampLatitude keep spherical drag angles stable', () => {
  assert.equal(wrapLongitude(190), -170);
  assert.equal(wrapLongitude(-195), 165);
  assert.equal(clampLatitude(95), 80);
  assert.equal(clampLatitude(-95), -80);
});
