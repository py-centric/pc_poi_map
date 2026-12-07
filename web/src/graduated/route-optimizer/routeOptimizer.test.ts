import test from 'node:test';
import assert from 'node:assert/strict';

import { formatMinorUnits, parseMinorUnits, stringifyBigIntMoney, type PetStop } from './src/types.ts';
import {
  calculateHaversineDistance,
  estimateDrivingDistance,
  estimateDrivingDuration,
  decodePolyline,
  computeConvexHull,
  densifyPolyline,
} from './src/utils/geoUtils.ts';
import {
  buildDistanceMatrix,
  calculateRouteResult,
  clusterStopsGeographically,
  calculateFleetRouteResult,
  validateTimeWindows,
  validateFleet,
} from './src/utils/tspSolver.ts';
import {
  computeRouteElevationProfile,
  computeVanBatteryDepletionSeries,
  evaluateSevereStopWeather,
  computePointElevationMeters,
} from './src/utils/elevationUtils.ts';
import { scanScheduleForIdleGaps } from './src/utils/routeGapsFinder.ts';
import {
  classifyStopServiceCategory,
  matchesServiceTypeFilter,
  getServiceTypeFilterOptions,
} from './src/utils/serviceTypeFilter.ts';
import {
  buildShareableRouteUrl,
  computeClientShortCode,
  hydrateStopsFromSharedConfig,
  type SharedRouteConfig,
} from './src/utils/shareRouteLink.ts';
import { buildExportSections, buildItineraryCsvContent } from './src/utils/itineraryExporter.ts';
import { GAUTENG_STOPS } from './src/data/gautengStops.ts';
import {
  getChargingStationsForCity,
  findClosestChargingStation,
} from './src/data/chargingStations.ts';

function makeGautengDepot(): PetStop {
  return {
    id: 'depot',
    order: 0,
    name: 'Gauteng Fleet Dispatch HQ',
    ownerName: 'Fleet Control',
    breed: 'Base Camp Depot',
    species: 'dog',
    avatar: 'HQ',
    address: 'Sandton Central, Gauteng',
    location: { lat: -26.1076, lng: 28.0567, altitude: 1620 },
    serviceType: 'HQ Base Depot',
    serviceCostCents: 0n,
    personality: 'Base Camp',
    urgency: 'standard',
    mudLevel: 0,
    fluffFactor: 0,
    timeWindow: { start: '08:00', end: '20:00' },
    durationMin: 0,
    specialInstructions: 'Starting & Ending base camp',
    status: 'pending',
    funnyQuote: 'Base',
  };
}

test('geoUtils.ts: Haversine, polyline decoding, densification, and convex hull', () => {
  const sandton = GAUTENG_STOPS[0].location;
  const rosebank = GAUTENG_STOPS[1].location;

  const meters = calculateHaversineDistance(sandton, rosebank);
  assert.ok(meters > 4000 && meters < 5200, `Expected ~4.6km, got ${meters}m`);

  const driving = estimateDrivingDistance(sandton, rosebank);
  assert.ok(driving > meters);
  assert.ok(estimateDrivingDuration(driving) >= 90);

  // Standard Google Encoded Polyline sample "_p~iF~ps|U_ulLnnqC_mqNvxq`@"
  const decoded = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
  assert.equal(decoded.length, 3);
  assert.ok(Math.abs(decoded[0].lat - 38.5) < 0.001);

  const densified = densifyPolyline([sandton, rosebank], 250, 20);
  assert.ok(densified.length >= 20);

  const hull = computeConvexHull(GAUTENG_STOPS.map((s) => s.location));
  assert.ok(hull.length >= 3 && hull.length <= GAUTENG_STOPS.length);
});

test('tspSolver.ts: distance matrix, fleet clustering, bigint revenueCents, and time windows', () => {
  const depot = makeGautengDepot();
  const subset = [depot, ...GAUTENG_STOPS.slice(0, 6)];

  const matrix = buildDistanceMatrix(subset);
  assert.equal(matrix.length, subset.length);
  assert.equal(matrix[0][0].distanceMeters, 0);

  const singleResult = calculateRouteResult(subset, matrix);
  assert.equal(singleResult.legs.length, subset.length); // Includes return-to-depot leg
  assert.ok(singleResult.totalDistanceMeters > 0);

  const clusters = clusterStopsGeographically(GAUTENG_STOPS.slice(0, 6), 2);
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].length + clusters[1].length, 6);

  const fleetResult = calculateFleetRouteResult(subset, 2, matrix);
  assert.equal(fleetResult.vehicleRoutes?.length, 2);

  let expectedTotalRevenueCents = 0n;
  for (const s of GAUTENG_STOPS.slice(0, 6)) {
    assert.equal(typeof s.serviceCostCents, 'bigint');
    expectedTotalRevenueCents += s.serviceCostCents;
  }

  const actualTotalRevenueCents = (fleetResult.vehicleRoutes ?? []).reduce(
    (sum, vr) => sum + vr.revenueCents,
    0n
  );
  assert.equal(actualTotalRevenueCents, expectedTotalRevenueCents);

  const fleetVal = validateFleet(fleetResult.vehicleRoutes ?? [], 480);
  assert.ok(fleetVal.maxShiftMinutes > 0);

  const singleVal = validateTimeWindows(subset, singleResult.legs, 480);
  assert.equal(singleVal.arrivalTimes.length, subset.length);
  assert.ok(singleVal.timelineLegs.length >= subset.length - 1);
});

test('elevationUtils.ts: Witwatersrand terrain profile, EV battery depletion, and severe weather', () => {
  const depot = makeGautengDepot();
  const subset = [depot, ...GAUTENG_STOPS.slice(0, 4)];
  const routeResult = calculateRouteResult(subset);

  // Johannesburg / Witwatersrand elevation should reflect Highveld altitude (~1340m - 1750m)
  const jhbElev = computePointElevationMeters(subset[1].location.lat, subset[1].location.lng);
  assert.ok(jhbElev >= 1300 && jhbElev <= 1900, `Unexpected Highveld elevation: ${jhbElev}m`);

  const profile = computeRouteElevationProfile(subset, routeResult.legs);
  assert.ok(profile.samples.length > 0);
  assert.ok(profile.maxElevationMeters >= profile.minElevationMeters);

  const fleet = calculateFleetRouteResult([depot, ...GAUTENG_STOPS.slice(0, 6)], 2);
  const depletion = computeVanBatteryDepletionSeries(
    fleet.vehicleRoutes ?? [],
    {
      'van-1': { traveledMeters: 4500, totalMeters: 18000, levelPercent: 94, progressRatio: 0.25 },
      'van-2': { traveledMeters: 3000, totalMeters: 15000, levelPercent: 96, progressRatio: 0.2 },
    },
    280_000,
    'battery'
  );
  assert.equal(depletion.length, 2);
  assert.ok(depletion[0].projectedEndLevelPercent < depletion[0].currentLevelPercent);

  const severe = evaluateSevereStopWeather({
    stopId: 'gp-1',
    condition: 'storm',
    icon: 'storm',
    label: 'Thunderstorm',
    tempF: 75,
    tempC: 24,
    windMph: 28,
    precipChance: 85,
    precipMm: 14.2,
  });
  assert.equal(severe.isSevere, true);
  assert.equal(severe.severityLevel, 'critical');
  assert.ok(!severe.dispatcherAdvice.includes('\u2014'));
});

test('routeGapsFinder.ts & serviceTypeFilter.ts: idle gap detection with bigint serviceCostCents & category filters', () => {
  const depot = makeGautengDepot();
  const stops = [depot, ...GAUTENG_STOPS.slice(0, 6)];
  const fleet = calculateFleetRouteResult(stops, 2);

  const gaps = scanScheduleForIdleGaps(
    stops,
    fleet.vehicleRoutes ?? [],
    2,
    480,
    depot.location
  );
  assert.ok(gaps.length >= 1);
  for (const gap of gaps) {
    assert.equal(typeof gap.candidateStop.serviceCostCents, 'bigint');
    assert.ok(gap.candidateStop.serviceCostCents > 0n);
  }

  const options = getServiceTypeFilterOptions(stops);
  assert.ok(options.some((o) => o.value === 'all'));
  const cat = classifyStopServiceCategory(GAUTENG_STOPS[0]);
  assert.equal(matchesServiceTypeFilter(GAUTENG_STOPS[0], cat), true);
  assert.equal(matchesServiceTypeFilter(depot, cat), true);
});

test('shareRouteLink.ts, itineraryExporter.ts & chargingStations.ts: bigint wire serialization and EV pricing', () => {
  const depot = makeGautengDepot();
  const stops = [depot, ...GAUTENG_STOPS.slice(0, 4)];
  const shareUrl = buildShareableRouteUrl({
    cityId: 'gauteng',
    businessId: 'pet-grooming',
    fleetSize: 2,
    departureMinutes: 480,
    stops,
  });
  const encoded = new URLSearchParams(shareUrl.split('?')[1]).get('share')!;
  const decoded = JSON.parse(
    Buffer.from(encoded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
  ) as SharedRouteConfig;
  const hydrated = hydrateStopsFromSharedConfig(decoded, depot);
  assert.equal(hydrated.length, stops.length);
  assert.equal(hydrated[1].serviceCostCents, GAUTENG_STOPS[0].serviceCostCents);

  const shortCode = computeClientShortCode(shareUrl);
  assert.ok(shortCode.startsWith('BR-'));

  const routeResult = calculateFleetRouteResult(stops, 2);
  const sections = buildExportSections({
    cityName: 'Johannesburg, Gauteng',
    stops,
    routeResult,
    departureMinutes: 480,
    hasOptimized: true,
    currencySymbol: 'R',
  });
  assert.equal(sections.length, 2);
  const totalSectionRevCents = sections.reduce((sum, s) => sum + s.totalRevenueCents, 0n);
  assert.equal(
    totalSectionRevCents,
    GAUTENG_STOPS.slice(0, 4).reduce((sum, s) => sum + s.serviceCostCents, 0n)
  );

  const csv = buildItineraryCsvContent({
    cityName: 'Johannesburg, Gauteng',
    stops,
    routeResult,
    departureMinutes: 480,
    hasOptimized: true,
    currencySymbol: 'R',
  });
  assert.ok(csv.includes('(Cents)'));
  assert.ok(csv.includes('R 135.00'));

  const stations = getChargingStationsForCity('gauteng', depot.location);
  assert.ok(stations.length >= 4);
  for (const st of stations) {
    assert.equal(typeof st.pricePerKwhCents, 'bigint');
    assert.ok(st.pricePerKwhCents > 0n);
  }
  const closest = findClosestChargingStation(depot.location, stations);
  assert.equal(closest?.id, 'chg-gp-1');

  const json = stringifyBigIntMoney({ cents: 13500n });
  assert.equal(parseMinorUnits(JSON.parse(json).cents), 13500n);
  assert.equal(formatMinorUnits(13500n, 'R'), 'R 135.00');
});
