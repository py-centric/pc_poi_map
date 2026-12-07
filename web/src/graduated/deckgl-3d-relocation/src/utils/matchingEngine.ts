import type {
  CandidateHome,
  BuyerPreferences,
  DualCommute,
  VibeSearchWeights,
} from '../types.ts';
import { estimateCommuteDuration } from './geoUtils.ts';
import { getCandidateAmenities } from './amenities.ts';
import {
  getBaselineClimateResiliency,
  getBaselineVibeRadarMetrics,
} from './baselineProfiles.ts';
import { buildWalkabilityRadiusBoundary } from './walkabilityBoundary.ts';
import { computeSolarPotential } from './solarPotential.ts';
import { calculateMortgageEstimate } from './mortgageCalculator.ts';

export const DEFAULT_VIBE_SEARCH_WEIGHTS: VibeSearchWeights = {
  nightlifeVsQuiet: 0,
  parksAndNature: 50,
  familyFriendly: 50,
  cafesAndDining: 50,
  transitAccess: 50,
};

export function isCustomVibeSearchActive(weights?: VibeSearchWeights): boolean {
  if (!weights) return false;
  return (
    weights.nightlifeVsQuiet !== 0 ||
    weights.parksAndNature !== 50 ||
    weights.familyFriendly !== 50 ||
    weights.cafesAndDining !== 50 ||
    weights.transitAccess !== 50
  );
}

/**
 * Evaluates how well a CandidateHome matches Vibe Search slider weights.
 */
export function computeVibeSearchFitScore(
  home: CandidateHome,
  weights: VibeSearchWeights
): number {
  const radar =
    home.vibeRadarMetrics && home.vibeRadarMetrics.length > 0
      ? home.vibeRadarMetrics
      : getBaselineVibeRadarMetrics(home);

  const getScore = (category: string, fallback = 65): number => {
    const found = radar.find((m) => m.category === category);
    return found ? found.score : fallback;
  };

  const nightlife = getScore('Nightlife', 60);
  const quiet = getScore('Quiet', 65);
  const parks = getScore('Parks', 70);
  const family = getScore('Family-friendly', 70);
  const cafes = getScore('Cafés & Dining', 70);
  const transit = getScore('Transit', 70);

  const spectrum = Math.max(-100, Math.min(100, weights.nightlifeVsQuiet));
  const spectrumStrength = Math.abs(spectrum) / 100;
  const spectrumTargetScore =
    spectrum < 0
      ? quiet * 0.78 + (100 - nightlife) * 0.22
      : spectrum > 0
      ? nightlife * 0.78 + (100 - quiet) * 0.22
      : (quiet + nightlife) / 2;

  const spectrumWeight = 0.25 + spectrumStrength * 1.45;
  const parksWeight = Math.max(0.05, weights.parksAndNature / 100);
  const familyWeight = Math.max(0.05, weights.familyFriendly / 100);
  const cafesWeight = Math.max(0.05, weights.cafesAndDining / 100);
  const transitWeight = Math.max(0.05, weights.transitAccess / 100);

  const totalWeight =
    spectrumWeight + parksWeight + familyWeight + cafesWeight + transitWeight;

  const weightedSum =
    spectrumTargetScore * spectrumWeight +
    parks * parksWeight +
    family * familyWeight +
    cafes * cafesWeight +
    transit * transitWeight;

  return Math.max(35, Math.min(99, Math.round(weightedSum / totalWeight)));
}

/**
 * Calculates dynamically adjusted match score, walkability-radius geo-boundary,
 * climate resiliency baseline, solar potential, mortgage estimate (bigint cents),
 * and dual commute based on buyer preferences & Vibe Search weights.
 */
export function recalculateCandidateMatch(
  home: CandidateHome,
  preferences: BuyerPreferences,
  vibeWeights?: VibeSearchWeights
): CandidateHome {
  const effectiveVibeWeights =
    vibeWeights || preferences.vibeSearchWeights || DEFAULT_VIBE_SEARCH_WEIGHTS;

  const p1Commute = estimateCommuteDuration(
    home.lat,
    home.lng,
    preferences.partner1Work.lat,
    preferences.partner1Work.lng,
    preferences.partner1Work.preferredMode
  );

  const p2Commute = estimateCommuteDuration(
    home.lat,
    home.lng,
    preferences.partner2Work.lat,
    preferences.partner2Work.lng,
    preferences.partner2Work.preferredMode
  );

  const currentP1 = estimateCommuteDuration(
    preferences.currentHome.lat,
    preferences.currentHome.lng,
    preferences.partner1Work.lat,
    preferences.partner1Work.lng,
    preferences.partner1Work.preferredMode
  );
  const currentP2 = estimateCommuteDuration(
    preferences.currentHome.lat,
    preferences.currentHome.lng,
    preferences.partner2Work.lat,
    preferences.partner2Work.lng,
    preferences.partner2Work.preferredMode
  );

  const newCombinedAvg = Math.round((p1Commute.durationMins + p2Commute.durationMins) / 2);
  const currentCombinedAvg = Math.round((currentP1.durationMins + currentP2.durationMins) / 2);
  const deltaVsCurrent = (newCombinedAvg - currentCombinedAvg) * 2;

  const savingsSummary =
    deltaVsCurrent <= 0
      ? `Saves ${Math.abs(deltaVsCurrent)} mins round-trip daily vs current ${preferences.currentHome.neighborhood} home`
      : `+${deltaVsCurrent} mins daily commute vs current home`;

  const updatedDualCommute: DualCommute = {
    partner1: {
      destinationName: preferences.partner1Work.name,
      workplaceLabel: `Partner 1 (${preferences.partner1Work.name})`,
      durationMins: p1Commute.durationMins,
      distanceKm: p1Commute.distanceKm,
      mode: preferences.partner1Work.preferredMode,
      routeSummary: p1Commute.routeSummary,
      rushHourEstimateMins: Math.round(p1Commute.durationMins * 1.2),
    },
    partner2: {
      destinationName: preferences.partner2Work.name,
      workplaceLabel: `Partner 2 (${preferences.partner2Work.name})`,
      durationMins: p2Commute.durationMins,
      distanceKm: p2Commute.distanceKm,
      mode: preferences.partner2Work.preferredMode,
      routeSummary: p2Commute.routeSummary,
      rushHourEstimateMins: Math.round(p2Commute.durationMins * 1.2),
    },
    combinedAverageMins: newCombinedAvg,
    comparisonVsCurrentMins: deltaVsCurrent,
    savingsSummary,
  };

  let commuteScore = 100;
  if (newCombinedAvg > 20) {
    const penalty =
      ((newCombinedAvg - 20) / Math.max(15, preferences.maxCommuteMinutes - 20)) * 40;
    commuteScore = Math.max(30, 100 - penalty);
  }
  if (deltaVsCurrent < 0) {
    commuteScore = Math.min(100, commuteScore + Math.abs(deltaVsCurrent) * 1.2);
  }

  let schoolSubScore = (home.schoolScore / 10) * 100;
  if (home.schoolScore < preferences.minSchoolScore) {
    schoolSubScore = Math.max(40, schoolSubScore - 25);
  }

  const isVibeMatched = preferences.targetVibes.includes(home.vibe);
  const baseVibeScore = isVibeMatched ? 96 : 74;
  const vibeSearchFit = computeVibeSearchFitScore(home, effectiveVibeWeights);
  const customVibeActive = isCustomVibeSearchActive(effectiveVibeWeights);
  const vibeScore = customVibeActive
    ? Math.round(vibeSearchFit * 0.82 + baseVibeScore * 0.18)
    : Math.round(baseVibeScore * 0.72 + vibeSearchFit * 0.28);

  const walkScore = home.walkScore;

  // Weighted Total - amplify Vibe weight dynamically when Vibe Search sliders are customized
  const weights = preferences.priorityWeights;
  const effectiveVibePriority = customVibeActive ? Math.max(weights.vibe, 55) : weights.vibe;
  const totalWeight =
    effectiveVibePriority + weights.schools + weights.commute + weights.walkability;
  const rawWeightedScore =
    totalWeight > 0
      ? (vibeScore * effectiveVibePriority +
          schoolSubScore * weights.schools +
          commuteScore * weights.commute +
          walkScore * weights.walkability) /
        totalWeight
      : 80;

  const finalMatchScore = Math.min(99, Math.max(52, Math.round(rawWeightedScore)));
  const radarMetrics =
    home.vibeRadarMetrics && home.vibeRadarMetrics.length > 0
      ? home.vibeRadarMetrics
      : getBaselineVibeRadarMetrics(home);

  return {
    ...home,
    vibeRadarMetrics: radarMetrics,
    'walkability-radius': home['walkability-radius'] ?? buildWalkabilityRadiusBoundary(home),
    amenities: getCandidateAmenities(home),
    climateResiliency: home.climateResiliency ?? getBaselineClimateResiliency(home),
    solarPotential: home.solarPotential ?? computeSolarPotential(home),
    mortgageEstimate: home.mortgageEstimate ?? calculateMortgageEstimate(home),
    dualCommute: updatedDualCommute,
    matchScore: finalMatchScore,
  };
}

/**
 * Re-scores and sorts candidate homes from highest to lowest match score.
 */
export function scoreAndSortCandidates(
  homes: CandidateHome[],
  preferences: BuyerPreferences,
  vibeWeights?: VibeSearchWeights
): CandidateHome[] {
  const effectiveVibeWeights =
    vibeWeights || preferences.vibeSearchWeights || DEFAULT_VIBE_SEARCH_WEIGHTS;
  const customVibeActive = isCustomVibeSearchActive(effectiveVibeWeights);

  return homes
    .map((home) => recalculateCandidateMatch(home, preferences, effectiveVibeWeights))
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      if (customVibeActive) {
        return (
          computeVibeSearchFitScore(b, effectiveVibeWeights) -
          computeVibeSearchFitScore(a, effectiveVibeWeights)
        );
      }
      return b.walkScore - a.walkScore;
    });
}
