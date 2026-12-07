import {
  ALL_COUNTRIES,
  type CountryProfile,
  GovernanceRegime,
} from '../data/countries.ts';
import {
  ACTIVE_CONFLICTS,
  type ActiveConflict,
  COUNTRY_RISK_OVERRIDES,
} from '../data/conflicts.ts';

export type RiskTier =
  | 'Severe / Active War'
  | 'High Risk'
  | 'Elevated Watch'
  | 'Moderate Exposure'
  | 'Low Risk / Stable';

export interface RiskTierDefinition {
  tier: RiskTier;
  shortLabel: string;
  rangeLabel: string;
  minScore: number;
  maxScore: number;
  color: string;
}

export const RISK_TIER_DEFINITIONS: RiskTierDefinition[] = [
  {
    tier: 'Severe / Active War',
    shortLabel: 'Severe / War (75-100)',
    rangeLabel: '75-100',
    minScore: 75,
    maxScore: 100,
    color: '#7F1D1D',
  },
  {
    tier: 'High Risk',
    shortLabel: 'High Risk (55-74)',
    rangeLabel: '55-74',
    minScore: 55,
    maxScore: 74,
    color: '#B91C1C',
  },
  {
    tier: 'Elevated Watch',
    shortLabel: 'Elevated (38-54)',
    rangeLabel: '38-54',
    minScore: 38,
    maxScore: 54,
    color: '#D97706',
  },
  {
    tier: 'Moderate Exposure',
    shortLabel: 'Moderate (22-37)',
    rangeLabel: '22-37',
    minScore: 22,
    maxScore: 37,
    color: '#3B82F6',
  },
  {
    tier: 'Low Risk / Stable',
    shortLabel: 'Low Risk (0-21)',
    rangeLabel: '0-21',
    minScore: 0,
    maxScore: 21,
    color: '#15803D',
  },
];

export const RISK_TIER_COLORS: Record<RiskTier, string> = {
  'Severe / Active War': '#7F1D1D',
  'High Risk': '#B91C1C',
  'Elevated Watch': '#D97706',
  'Moderate Exposure': '#3B82F6',
  'Low Risk / Stable': '#15803D',
};

export interface CountryRiskProfile {
  countryId: string;
  score: number; // 0..100
  tier: RiskTier;
  color: string;
  conflictExposure: number; // 0..100 sub-component
  militaryPressure: number; // 0..100 sub-component
  institutionalFragility: number; // 0..100 sub-component
  directConflicts: ActiveConflict[];
  spilloverConflicts: ActiveConflict[];
  summaryNote: string;
}

export function resolveRiskTierFromScore(score: number): RiskTierDefinition {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  for (const def of RISK_TIER_DEFINITIONS) {
    if (clamped >= def.minScore) {
      return def;
    }
  }
  return RISK_TIER_DEFINITIONS[RISK_TIER_DEFINITIONS.length - 1];
}

export function getActiveConflictById(
  conflictId: string | null | undefined
): ActiveConflict | undefined {
  if (!conflictId) return undefined;
  return ACTIVE_CONFLICTS.find((c) => c.id === conflictId);
}

export function getCountryActiveConflicts(countryId: string): {
  direct: ActiveConflict[];
  spillover: ActiveConflict[];
} {
  const direct = ACTIVE_CONFLICTS.filter((c) =>
    c.involvedCountryIds.includes(countryId)
  );
  const spillover = ACTIVE_CONFLICTS.filter(
    (c) =>
      !c.involvedCountryIds.includes(countryId) &&
      c.spilloverCountryIds.includes(countryId)
  );
  return { direct, spillover };
}

function computeRawSubMetrics(country: CountryProfile): {
  conflictExposure: number;
  militaryPressure: number;
  institutionalFragility: number;
  direct: ActiveConflict[];
  spillover: ActiveConflict[];
} {
  const { direct, spillover } = getCountryActiveConflicts(country.id);

  const rivalryCount = country.bilateralTies.filter(
    (t) => t.type === 'Rivalry / Flashpoint'
  ).length;

  let conflictExposure = 10;
  if (direct.length > 0) {
    const maxDirect = Math.max(...direct.map((d) => d.riskSeverityScore));
    conflictExposure = Math.min(98, maxDirect + (direct.length - 1) * 4);
  } else if (spillover.length > 0) {
    const maxSpill = Math.max(...spillover.map((s) => s.riskSeverityScore));
    conflictExposure = Math.min(72, Math.round(maxSpill * 0.56) + spillover.length * 4);
  } else if (rivalryCount > 0) {
    conflictExposure = Math.min(58, 28 + rivalryCount * 11);
  }

  const militaryPressure = Math.min(
    96,
    Math.round(
      country.defenseSpendPctGdp * 14 +
        (country.nuclearStatus === 'Declared Nuclear State' ||
        country.nuclearStatus === 'Undeclared Nuclear Capable'
          ? 14
          : country.nuclearStatus === 'NATO Nuclear Sharing'
          ? 7
          : 0)
    )
  );

  const institutionalFragility =
    country.regime === GovernanceRegime.FullDemocracy
      ? 12
      : country.regime === GovernanceRegime.FlawedDemocracy
      ? 28
      : country.regime === GovernanceRegime.HybridRegime
      ? 48
      : country.regime === GovernanceRegime.Authoritarian
      ? 64
      : 20;

  return {
    conflictExposure,
    militaryPressure,
    institutionalFragility,
    direct,
    spillover,
  };
}

const RISK_CACHE = new Map<string, CountryRiskProfile>();

export function computeCountryRiskProfile(
  countryId: string | undefined | null
): CountryRiskProfile | null {
  if (!countryId) return null;
  const cached = RISK_CACHE.get(countryId);
  if (cached) return cached;

  const country = ALL_COUNTRIES.find((c) => c.id === countryId);
  if (!country) return null;

  if (country.id === '010' || country.id === '260') {
    const polar: CountryRiskProfile = {
      countryId: country.id,
      score: 5,
      tier: 'Low Risk / Stable',
      color: '#A8A29E',
      conflictExposure: 4,
      militaryPressure: 0,
      institutionalFragility: 10,
      directConflicts: [],
      spilloverConflicts: [],
      summaryNote: 'Demilitarized international treaty territory.',
    };
    RISK_CACHE.set(countryId, polar);
    return polar;
  }

  const sub = computeRawSubMetrics(country);
  const formulaScore = Math.round(
    sub.conflictExposure * 0.5 +
      sub.militaryPressure * 0.22 +
      sub.institutionalFragility * 0.28
  );

  const override = COUNTRY_RISK_OVERRIDES[country.id];
  const score = Math.max(
    4,
    Math.min(99, override !== undefined ? override : formulaScore)
  );
  const tierDef = resolveRiskTierFromScore(score);

  let summaryNote = '';
  if (sub.direct.length > 0) {
    summaryNote = `Directly involved in ${sub.direct
      .map((d) => d.name)
      .join(' & ')}.`;
  } else if (sub.spillover.length > 0) {
    summaryNote = `Exposed to regional security spillover from ${sub.spillover[0].name}.`;
  } else if (score >= 40) {
    summaryNote = `Elevated strategic deterrence, defense mobilization (${country.defenseSpendPctGdp.toFixed(1)}% GDP), or governance risk.`;
  } else {
    summaryNote = `Stable domestic governance with low direct armed-conflict exposure.`;
  }

  const profile: CountryRiskProfile = {
    countryId: country.id,
    score,
    tier: tierDef.tier,
    color: tierDef.color,
    conflictExposure: sub.conflictExposure,
    militaryPressure: sub.militaryPressure,
    institutionalFragility: sub.institutionalFragility,
    directConflicts: sub.direct,
    spilloverConflicts: sub.spillover,
    summaryNote,
  };

  RISK_CACHE.set(countryId, profile);
  return profile;
}

export interface GlobalRiskSummary {
  activeConflictCount: number;
  highIntensityWarCount: number;
  severeOrHighRiskCountriesCount: number;
  globalWeightedRiskAvg: number;
  tierCounts: Array<RiskTierDefinition & { count: number }>;
  topRiskCountries: Array<{ country: CountryProfile; risk: CountryRiskProfile }>;
}

export function computeGlobalRiskSummary(): GlobalRiskSummary {
  const sovereigns = ALL_COUNTRIES.filter(
    (c) => c.regime !== GovernanceRegime.Territory
  );
  const entries = sovereigns
    .map((country) => ({
      country,
      risk: computeCountryRiskProfile(country.id)!,
    }))
    .filter((item) => Boolean(item.risk));

  const tally = new Map<RiskTier, number>();
  let scoreSum = 0;
  for (const { risk } of entries) {
    tally.set(risk.tier, (tally.get(risk.tier) ?? 0) + 1);
    scoreSum += risk.score;
  }

  const severeOrHigh = entries.filter((e) => e.risk.score >= 55).length;
  const highIntensityWars = ACTIVE_CONFLICTS.filter(
    (c) => c.intensity === 'High-Intensity War'
  ).length;

  const topRiskCountries = [...entries]
    .sort((a, b) => b.risk.score - a.risk.score || b.country.gdpBillions - a.country.gdpBillions)
    .slice(0, 18);

  return {
    activeConflictCount: ACTIVE_CONFLICTS.length,
    highIntensityWarCount: highIntensityWars,
    severeOrHighRiskCountriesCount: severeOrHigh,
    globalWeightedRiskAvg:
      entries.length > 0 ? Number((scoreSum / entries.length).toFixed(1)) : 0,
    tierCounts: RISK_TIER_DEFINITIONS.map((def) => ({
      ...def,
      count: tally.get(def.tier) ?? 0,
    })),
    topRiskCountries,
  };
}
