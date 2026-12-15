import test from 'node:test';
import assert from 'node:assert/strict';

import type { StoreBranch, StoreNewsItem } from './types.ts';
import {
  calculateDistance,
  convertDistance,
  formatDistance,
  formatPreciseDistance,
  formatTime12h,
  getDirectionsUrl,
  getNavigationUrl,
  latLngToScreenPixel,
  calculateScreenEdgeIndicator,
  KM_TO_MILES,
} from './distance.ts';
import {
  generateStoreVisitIcs,
  generateSingleDayHoursIcs,
  generateWeeklyHoursIcs,
  generateStoreNewsEventIcs,
  DEFAULT_CALENDAR_PROD_ID,
  DEFAULT_CALENDAR_UID_DOMAIN,
} from './calendarIcs.ts';
import { generateStoreVCard } from './vcard.ts';
import { buildStoresCsvContent } from './exportCsv.ts';
import {
  buildFallbackDistanceResult,
  buildBatchFallbackEtas,
  fetchRouteDistance,
  fetchRouteOverlay,
  formatMinutesLabel,
  formatStepDistance,
} from './routeDistance.ts';
import {
  configureSovereignMapsPort,
  DEFAULT_SOVEREIGN_MAPS_URL,
  getSovereignAttribution,
  OSM_ATTRIBUTION,
  resetSovereignMapsPort,
  resolveSovereignMapsUrl,
} from './sovereignMaps.ts';
import { buildDeterministicRoutePath } from './sovereignViewport.ts';

function makeSampleStore(overrides: Partial<StoreBranch> = {}): StoreBranch {
  return {
    id: 'sandton-flagship',
    title: 'Sandton City Flagship',
    category: 'Electronics',
    addressLines: ['83 Rivonia Rd', 'Sandhurst'],
    city: 'Sandton',
    state: 'Gauteng',
    postalCode: '2196',
    country: 'South Africa',
    position: { lat: -26.1076, lng: 28.0567 },
    placeId: 'ChIJ_sample_place_id',
    phone: '+27 11 555 0100',
    email: 'sandton@example.co.za',
    rating: 4.8,
    reviewCount: 142,
    reviews: [],
    images: [],
    photoUrls: [],
    hours: [
      { day: 'Monday', open: '09:00', close: '18:00' },
      { day: 'Tuesday', open: '09:00', close: '18:00' },
      { day: 'Wednesday', open: '09:00', close: '18:00' },
      { day: 'Thursday', open: '09:00', close: '18:00' },
      { day: 'Friday', open: '09:00', close: '19:00' },
      { day: 'Saturday', open: '09:00', close: '17:00' },
      { day: 'Sunday', open: '10:00', close: '15:00', isClosed: true },
    ],
    amenities: ['Free Parking', 'Wheelchair Accessible'],
    popularItems: ['Smart Display', 'USB-C Hub'],
    parkingDetails: 'Level P2 North Entrance',
    frequentlyVisited: 12,
    lastVisitedDate: null,
    busyness: {
      level: 'Moderate',
      percent: 55,
      waitEstimate: '5 min',
      hourlyTrend: [20, 40, 55, 70],
    },
    websiteUrl: 'https://example.co.za/stores/sandton',
    ...overrides,
  };
}

test('distance.ts: Haversine distance and unit conversion are accurate', () => {
  const sandton = { lat: -26.1076, lng: 28.0567 };
  const rosebank = { lat: -26.1467, lng: 28.0416 };

  assert.equal(calculateDistance(sandton, sandton), 0);

  const km = calculateDistance(sandton, rosebank, 'km');
  assert.ok(km > 4.2 && km < 5.0, `Expected ~4.6 km, got ${km}`);

  const mi = calculateDistance(sandton, rosebank, 'mi');
  assert.ok(Math.abs(mi - km * KM_TO_MILES) < 1e-6);
  assert.equal(convertDistance(10, 'km'), 10);
  assert.ok(Math.abs(convertDistance(10, 'mi') - 6.21371) < 1e-5);
});

test('distance.ts: formatting, 12h clock, and directions URLs', () => {
  assert.equal(formatDistance(0.05, 'km'), '< 0.1 km');
  assert.equal(formatDistance(2.44, 'km'), '2.4 km');
  assert.equal(formatPreciseDistance(-1, 'mi'), '0.00 mi');
  assert.equal(formatPreciseDistance(4.567, 'km'), '4.57 km');
  assert.equal(formatTime12h('00:05'), '12:05 AM');
  assert.equal(formatTime12h('14:30'), '2:30 PM');

  const store = makeSampleStore();
  const dirUrl = getDirectionsUrl(store, { lat: -26.2, lng: 28.04 }, 'transit');
  assert.ok(dirUrl.startsWith('geo:-26.1076,28.0567'));
  assert.ok(dirUrl.includes('q=-26.1076,28.0567'));
  assert.ok(dirUrl.includes(encodeURIComponent('Sandton City Flagship')));
  assert.ok(!dirUrl.includes('google'));
  const navUrl = getNavigationUrl(store);
  assert.ok(navUrl.startsWith('geo:-26.1076,28.0567'));
  assert.ok(!navUrl.includes('google'));
});

test('distance.ts: Web Mercator pixel projection and screen-edge compass ray', () => {
  const center = { lat: -26.1076, lng: 28.0567 };
  const centerPx = latLngToScreenPixel(center.lat, center.lng, center.lat, center.lng, 12, 1000, 800);
  assert.equal(centerPx.x, 500);
  assert.equal(centerPx.y, 400);

  // Target far to the north (less negative latitude in southern hemisphere -> north)
  const northTarget = { lat: -25.7479, lng: 28.0567 };
  const indicator = calculateScreenEdgeIndicator(northTarget, center, 13, 1000, 800, 24);
  assert.equal(indicator.isOffScreen, true);
  assert.equal(indicator.edge, 'top');
  assert.ok(indicator.screenAngle < 5 || indicator.screenAngle > 355);
  assert.ok(Math.abs(indicator.edgeY - 24) < 1e-6);
});

test('calendarIcs.ts: generates RFC 5545 visit, day hours, weekly RRULE, and news ICS', () => {
  const store = makeSampleStore();
  const visitIcs = generateStoreVisitIcs(store, {
    dateStr: '2026-12-15',
    startTimeStr: '10:30',
    durationMinutes: 45,
    note: 'Pick up hardware, check stock; aisle 4',
  });

  const unfoldedVisit = visitIcs.replace(/\r\n /g, '');
  assert.ok(unfoldedVisit.includes('BEGIN:VCALENDAR'));
  assert.ok(unfoldedVisit.includes(`PRODID:${DEFAULT_CALENDAR_PROD_ID}`));
  assert.ok(unfoldedVisit.includes(`@${DEFAULT_CALENDAR_UID_DOMAIN}`));
  assert.ok(unfoldedVisit.includes('BEGIN:VEVENT'));
  assert.ok(unfoldedVisit.includes('Pick up hardware\\, check stock\\; aisle 4'));

  // Sunday is marked isClosed: true (2026-12-13 is a Sunday)
  assert.equal(generateSingleDayHoursIcs(store, '2026-12-13'), null);

  // Monday is open (2026-12-14 is a Monday)
  const monIcs = generateSingleDayHoursIcs(store, '2026-12-14', undefined, {
    prodId: '-//TestOrg//Locator//EN',
    uidDomain: 'test.example.org',
  });
  assert.ok(monIcs !== null);
  assert.ok(monIcs.includes('PRODID:-//TestOrg//Locator//EN'));
  assert.ok(monIcs.includes('@test.example.org'));
  assert.ok(monIcs.includes('TZID:Africa/Johannesburg'));

  const weeklyIcs = generateWeeklyHoursIcs(store);
  assert.ok(weeklyIcs !== null);
  assert.ok(weeklyIcs.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH'));

  const newsItem: StoreNewsItem = {
    title: 'Weekend Tech Clinic',
    type: 'Community Event',
    dateLabel: 'Every Saturday',
    summary: 'Free device diagnostics.',
    highlight: 'In-Store',
  };
  const newsIcs = generateStoreNewsEventIcs(store, newsItem);
  assert.ok(newsIcs.includes('SUMMARY:Weekend Tech Clinic -- Sandton City Flagship'));
});

test('vcard.ts: generates RFC 2426 vCard 3.0 with configurable branding', () => {
  const store = makeSampleStore({ title: 'Mall, Branch; North' });
  const defaultVcard = generateStoreVCard(store);
  assert.ok(defaultVcard.includes('BEGIN:VCARD'));
  assert.ok(defaultVcard.includes('ORG:PyCentric Store -- Electronics'));
  assert.ok(defaultVcard.includes('FN:Mall\\, Branch\\; North'));
  assert.ok(defaultVcard.includes('GEO:-26.1076;28.0567'));

  const customVcard = generateStoreVCard(store, { organizationName: 'Acme Retail' });
  assert.ok(customVcard.includes('ORG:Acme Retail -- Electronics'));
});

test('exportCsv.ts: generates RFC 4180 CSV escaping commas and quotes', () => {
  const store = makeSampleStore({
    title: 'Flagship "Alpha", North',
    addressLines: ['10 Main Rd, Suite 2'],
  });
  const csv = buildStoresCsvContent([store]);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('ID,Store Name,Category,'));
  assert.ok(lines[1].includes('"Flagship ""Alpha"", North"'));
  assert.ok(lines[1].includes('"10 Main Rd, Suite 2"'));
  assert.equal(buildStoresCsvContent([]), '');
});

test('routeDistance.ts & sovereignMaps.ts: Haversine fallback and SovereignMapsConfigPort work offline', async () => {
  resetSovereignMapsPort();
  assert.equal(resolveSovereignMapsUrl(), DEFAULT_SOVEREIGN_MAPS_URL);
  assert.equal(getSovereignAttribution(), OSM_ATTRIBUTION);
  assert.ok(OSM_ATTRIBUTION.includes('ODbL'));

  configureSovereignMapsPort({
    getMapsUrl: () => 'http://127.0.0.1:9999',
    getAttribution: () => 'custom-attr-id',
  });
  assert.equal(resolveSovereignMapsUrl(), 'http://127.0.0.1:9999');
  assert.equal(getSovereignAttribution(), 'custom-attr-id');
  resetSovereignMapsPort();

  const origin = { lat: -26.1076, lng: 28.0567 };
  const dest = { lat: -26.2041, lng: 28.0473 }; // Johannesburg CBD (~10.8 km)

  const fallback = buildFallbackDistanceResult(origin, dest, 'driving');
  assert.equal(fallback.source, 'haversine_fallback');
  assert.equal(fallback.trafficCondition, 'unavailable');
  assert.ok(fallback.distanceKm > 10 && fallback.distanceKm < 12);
  assert.ok((fallback.durationMinutes ?? 0) >= 15);

  const fetchedOffline = await fetchRouteDistance(origin, dest, 'walking', true);
  assert.equal(fetchedOffline.source, 'haversine_fallback');
  assert.ok((fetchedOffline.durationMinutes ?? 0) > (fallback.durationMinutes ?? 0));

  const batch = buildBatchFallbackEtas(
    origin,
    [{ id: 'jhb-cbd', position: dest }],
    'transit',
    Date.UTC(2026, 11, 1, 10, 0, 0)
  );
  assert.equal(batch['jhb-cbd'].source, 'haversine_fallback');
  assert.ok(batch['jhb-cbd'].distanceKm > 10);

  assert.equal(formatMinutesLabel(75), '1 hr 15 min');
  assert.equal(formatStepDistance(450, 'km'), '450 m');
  assert.equal(formatStepDistance(1500, 'km'), '1.5 km');
});

test('sovereignViewport.ts & routeDistance.ts: offline route overlay is deterministic', async () => {
  const origin = { lat: -26.1076, lng: 28.0567 };
  const dest = { lat: -26.2041, lng: 28.0473 };

  const pathA = buildDeterministicRoutePath(origin, dest, 'driving');
  const pathB = buildDeterministicRoutePath(origin, dest, 'driving');
  assert.deepEqual(pathA, pathB);
  assert.ok(pathA.length >= 2);
  assert.deepEqual(pathA[0], origin);
  assert.deepEqual(pathA[pathA.length - 1], dest);

  const overlayA = await fetchRouteOverlay(origin, dest, 'driving', true);
  const overlayB = await fetchRouteOverlay(origin, dest, 'driving', true);
  assert.equal(overlayA.source, 'fallback_direct');
  assert.deepEqual(overlayA.path, overlayB.path);
  assert.deepEqual(overlayA.path, pathA);
  assert.ok(overlayA.viewport !== null);
  assert.ok(overlayA.distanceKm > 10 && overlayA.distanceKm < 12);
  assert.ok(overlayA.durationMinutes >= 15);

  const walking = await fetchRouteOverlay(origin, dest, 'walking', true);
  assert.ok(walking.durationMinutes > overlayA.durationMinutes);
});
