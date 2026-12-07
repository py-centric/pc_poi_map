import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseMinorUnits,
  stringifyBigIntMoney,
  type BuyerPreferences,
  type CandidateHome,
} from './src/types.ts';
import {
  getHaversineDistanceKm,
  generateWalkabilityCircle,
  estimateCommuteDuration,
  predictRushHourCommuteImpact,
  buildPeakCommuteBreakdown,
} from './src/utils/geoUtils.ts';
import {
  calculateMortgageEstimate,
  detectCurrencyMetadata,
  formatMinorUnitsMajor,
} from './src/utils/mortgageCalculator.ts';
import { computeSolarPotential } from './src/utils/solarPotential.ts';
import { buildWalkabilityRadiusBoundary } from './src/utils/walkabilityBoundary.ts';
import { buildWalkabilityHeatmapDataset } from './src/utils/walkabilityHeatmap.ts';
import {
  computeVibeSearchFitScore,
  recalculateCandidateMatch,
  scoreAndSortCandidates,
} from './src/utils/matchingEngine.ts';
import {
  CAPE_TOWN_ENCLAVES,
  JOHANNESBURG_ENCLAVES,
  DURBAN_ENCLAVES,
} from './src/services/curatedSouthAfricaData.ts';
import {
  buildMedianPriceTrends,
  formatCompactMedianPrice,
} from './src/services/priceTrendService.ts';

function makeCandidateFromEnclave(
  enclave: (typeof CAPE_TOWN_ENCLAVES)[number],
  cityId: string,
  cityName: string,
  overrides: Partial<CandidateHome> = {}
): CandidateHome {
  return {
    id: `${cityId}-${enclave.name.toLowerCase().replace(/\s+/g, '-')}`,
    title: enclave.title,
    address: enclave.street,
    neighborhood: enclave.name,
    cityId,
    cityName,
    priceCents: enclave.priceCents,
    formattedPrice: formatMinorUnitsMajor(enclave.priceCents, 'R'),
    beds: enclave.beds,
    baths: enclave.baths,
    sqft: enclave.sqft,
    propertyType: enclave.type,
    yearBuilt: 2019,
    heroImage: enclave.hero,
    galleryImages: enclave.gallery,
    lat: enclave.exactLat,
    lng: enclave.exactLng,
    altitude: 30,
    camRange: 900,
    camTilt: 55,
    camHeading: 25,
    matchScore: 80,
    vibe: enclave.vibe,
    vibeLabel: enclave.vibeLabel,
    vibeTags: enclave.vibeTags,
    vibeDescription: enclave.vibeDesc,
    schoolScore: enclave.school.rating,
    schoolSummary: enclave.school.name,
    schools: [
      {
        name: enclave.school.name,
        type: enclave.school.type,
        rating: enclave.school.rating,
        distanceWalkMins: enclave.school.distanceWalkMins,
        district: enclave.school.district,
        highlights: enclave.school.highlights,
      },
    ],
    dualCommute: {
      partner1: {
        destinationName: 'Sandton CBD',
        workplaceLabel: 'Partner 1',
        durationMins: 20,
        distanceKm: 8.5,
        mode: 'transit',
        routeSummary: 'Gautrain',
        rushHourEstimateMins: 24,
      },
      partner2: {
        destinationName: 'Rosebank',
        workplaceLabel: 'Partner 2',
        durationMins: 15,
        distanceKm: 4.2,
        mode: 'drive',
        routeSummary: 'Oxford Rd',
        rushHourEstimateMins: 20,
      },
      combinedAverageMins: 18,
      comparisonVsCurrentMins: -10,
      savingsSummary: 'Saves 10 mins',
    },
    walkScore: 84,
    fifteenMinRadiusMeters: 1200,
    walkabilityHighlights: ['Parks', 'Cafes'],
    walkabilityPois: enclave.pois.map((p, idx) => ({
      id: `poi-${idx}`,
      name: p.name,
      category: p.category,
      lat: p.lat,
      lng: p.lng,
      walkMinutes: p.walkMinutes,
      distanceMeters: p.distanceMeters,
      description: p.description,
      rating: p.rating,
    })),
    realtor: {
      name: enclave.realtor.name,
      title: 'Principal Agent',
      agency: enclave.realtor.agency,
      avatar: '',
      quote: enclave.realtor.quote,
      tourHeadline: 'Tour',
      tourStops: [],
    },
    ...overrides,
  };
}

test('geoUtils.ts: Haversine distance, walkability circle, commute, and rush-hour impact', () => {
  const rosebank = JOHANNESBURG_ENCLAVES[0];
  const sandtonLat = -26.1076;
  const sandtonLng = 28.0567;

  const distKm = getHaversineDistanceKm(rosebank.exactLat, rosebank.exactLng, sandtonLat, sandtonLng);
  assert.ok(distKm > 3.5 && distKm < 6.0, `Expected ~4.5 km, got ${distKm}`);

  const circle = generateWalkabilityCircle(rosebank.exactLat, rosebank.exactLng, 1200, 24, 5);
  assert.equal(circle.length, 25);
  assert.equal(circle[0].altitude, 5);

  const drive = estimateCommuteDuration(rosebank.exactLat, rosebank.exactLng, sandtonLat, sandtonLng, 'drive');
  const walk = estimateCommuteDuration(rosebank.exactLat, rosebank.exactLng, sandtonLat, sandtonLng, 'walk');
  assert.ok(walk.durationMins > drive.durationMins);

  const rush = predictRushHourCommuteImpact(
    rosebank.exactLat,
    rosebank.exactLng,
    sandtonLat,
    sandtonLng,
    'drive',
    'urban-vibrant'
  );
  assert.ok(rush.peakMins > rush.baseMins);
  assert.ok(!rush.peakWindow.includes('\u2013'));

  const breakdown = buildPeakCommuteBreakdown(
    rosebank.exactLat,
    rosebank.exactLng,
    sandtonLat,
    sandtonLng,
    'Sandton CBD'
  );
  assert.equal(breakdown.driving.label, 'Driving');
  assert.equal(breakdown.publicTransit.label, 'Public Transit');
  assert.equal(breakdown.biking.label, 'Biking');
});

test('mortgageCalculator.ts: strict bigint minor units (ZAR cents) and basis points math', () => {
  const campsBay = makeCandidateFromEnclave(CAPE_TOWN_ENCLAVES[0], 'cape-town', 'Cape Town');
  assert.equal(typeof campsBay.priceCents, 'bigint');
  assert.equal(campsBay.priceCents, 1_185_000_000n); // R 11,850,000.00

  const meta = detectCurrencyMetadata(campsBay.formattedPrice);
  assert.equal(meta.currencyCode, 'ZAR');
  assert.equal(meta.currencySymbol, 'R');

  const estimate = calculateMortgageEstimate(campsBay);
  assert.equal(estimate.currencyCode, 'ZAR');
  assert.equal(estimate.interestRateBps, 1100); // 11.00% ZA default
  assert.equal(estimate.downPaymentBps, 1000); // 10.00% ZA default
  assert.equal(typeof estimate.propertyPriceCents, 'bigint');
  assert.equal(typeof estimate.downPaymentAmountCents, 'bigint');
  assert.equal(typeof estimate.loanAmountCents, 'bigint');
  assert.equal(typeof estimate.totalMonthlyPaymentCents, 'bigint');
  assert.equal(estimate.downPaymentAmountCents, 118_500_000n);
  assert.equal(estimate.loanAmountCents, 1_066_500_000n);
  assert.equal(estimate.monthlyPmiCents, 0n); // ZA mortgage path has zero PMI
  assert.equal(
    estimate.totalMonthlyPaymentCents,
    estimate.monthlyPrincipalAndInterestCents +
      estimate.monthlyPropertyTaxCents +
      estimate.monthlyHomeInsuranceCents +
      estimate.monthlyHoaCents +
      estimate.monthlyPmiCents
  );

  // Verify JSON wire serialization round-trip without precision loss
  const json = stringifyBigIntMoney({ total: estimate.totalMonthlyPaymentCents });
  const parsed = JSON.parse(json) as { total: string };
  assert.equal(parseMinorUnits(parsed.total), estimate.totalMonthlyPaymentCents);
});

test('solarPotential.ts & priceTrendService.ts: bigint cents savings & 6-month trends', () => {
  const sandhurst = makeCandidateFromEnclave(JOHANNESBURG_ENCLAVES[2], 'johannesburg', 'Johannesburg');
  const solar = computeSolarPotential(sandhurst);
  assert.ok(solar.score >= 46 && solar.score <= 98);
  assert.equal(solar.currencyCode, 'ZAR');
  assert.equal(typeof solar.estimatedAnnualSavingsCents, 'bigint');
  assert.ok(solar.estimatedAnnualSavingsCents > 0n);
  // Southern hemisphere azimuth flips 180 deg relative to northern convention
  assert.ok(solar.roofAzimuthDeg >= 0 && solar.roofAzimuthDeg < 360);

  const trends = buildMedianPriceTrends(sandhurst, 14);
  assert.equal(trends.currencyCode, 'ZAR');
  assert.equal(trends.points.length, 6);
  assert.equal(typeof trends.currentMedianPriceCents, 'bigint');
  for (const pt of trends.points) {
    assert.equal(typeof pt.medianPriceCents, 'bigint');
    assert.ok(pt.medianPriceCents > 0n);
  }
  assert.equal(formatCompactMedianPrice(745_000_000n, 'R'), 'R7.45M');
});

test('walkabilityBoundary.ts & walkabilityHeatmap.ts: GeoJSON polygon and hex grid generation', () => {
  const umhlanga = makeCandidateFromEnclave(DURBAN_ENCLAVES[0], 'durban', 'Durban');
  const boundary = buildWalkabilityRadiusBoundary(umhlanga);
  assert.equal(boundary.walkMinutes, 15);
  assert.equal(boundary.polygonCoordinates.length, 24);
  const ring = boundary.geoJson.geometry.coordinates[0];
  assert.equal(ring.length, 25);
  assert.deepEqual(ring[0], ring[ring.length - 1]); // Closed GeoJSON polygon ring

  const heatmap = buildWalkabilityHeatmapDataset(
    umhlanga,
    umhlanga.walkabilityPois.map((p) => ({
      lat: p.lat,
      lng: p.lng,
      categoryType: p.category,
      rating: p.rating,
    }))
  );
  assert.equal(heatmap.isoRings.length, 3);
  assert.ok(heatmap.hexCells.length > 20);
  assert.ok(heatmap.deckHeatmapPoints.length >= umhlanga.walkabilityPois.length);
  assert.equal(heatmap.geoJson.type, 'FeatureCollection');
});

test('matchingEngine.ts: scores and sorts candidate homes deterministically', () => {
  const rosebank = makeCandidateFromEnclave(JOHANNESBURG_ENCLAVES[0], 'johannesburg', 'Johannesburg', {
    walkScore: 92,
  });
  const parkhurst = makeCandidateFromEnclave(JOHANNESBURG_ENCLAVES[1], 'johannesburg', 'Johannesburg', {
    walkScore: 78,
  });

  const prefs: BuyerPreferences = {
    currentHome: {
      address: 'Pretoria East',
      neighborhood: 'Menlyn',
      lat: -25.7824,
      lng: 28.2753,
      cityId: 'johannesburg',
    },
    partner1Work: {
      name: 'Sandton CBD',
      address: 'Rivonia Rd, Sandton',
      lat: -26.1076,
      lng: 28.0567,
      preferredMode: 'transit',
    },
    partner2Work: {
      name: 'Rosebank Mall',
      address: 'Cradock Ave, Rosebank',
      lat: -26.1467,
      lng: 28.0416,
      preferredMode: 'walk',
    },
    targetVibes: ['urban-vibrant', 'artisan-trendy'],
    minSchoolScore: 8.0,
    maxCommuteMinutes: 35,
    minBeds: 2,
    maxBudgetCents: 600_000_000n, // R 6,000,000.00
    priorityWeights: {
      vibe: 30,
      schools: 20,
      commute: 30,
      walkability: 20,
    },
  };

  const fit = computeVibeSearchFitScore(rosebank, {
    nightlifeVsQuiet: 40,
    parksAndNature: 60,
    familyFriendly: 50,
    cafesAndDining: 85,
    transitAccess: 90,
  });
  assert.ok(fit >= 35 && fit <= 99);

  const enriched = recalculateCandidateMatch(rosebank, prefs);
  assert.ok(enriched.mortgageEstimate !== undefined);
  assert.ok(enriched.solarPotential !== undefined);
  assert.ok(enriched['walkability-radius'] !== undefined);

  const sorted = scoreAndSortCandidates([parkhurst, rosebank], prefs);
  assert.equal(sorted.length, 2);
  assert.ok(sorted[0].matchScore >= sorted[1].matchScore);
});
