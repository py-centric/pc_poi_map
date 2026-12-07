import { ALLIANCES, type Alliance } from '../data/alliances.ts';
import {
  ALL_COUNTRIES,
  type CountryProfile,
  GovernanceRegime,
  StrategicAlignment,
  type BilateralTie,
} from '../data/countries.ts';

import { computeCountryRiskProfile } from './conflicts.ts';

export type MapLens =
  | 'alliances'
  | 'governance'
  | 'alignment'
  | 'defense'
  | 'risk';

const COUNTRY_BY_ID = new Map<string, CountryProfile>(
  ALL_COUNTRIES.map((c) => [c.id, c])
);

const COUNTRY_BY_LOWER_NAME = new Map<string, CountryProfile>(
  ALL_COUNTRIES.map((c) => [c.name.toLowerCase(), c])
);

const WORLD_TOTAL_GDP_BILLIONS = ALL_COUNTRIES.reduce(
  (acc, c) => acc + c.gdpBillions,
  0
);

const WORLD_TOTAL_POP_MILLIONS = ALL_COUNTRIES.reduce(
  (acc, c) => acc + c.populationMillions,
  0
);

export const GOVERNANCE_COLORS: Record<GovernanceRegime, string> = {
  [GovernanceRegime.FullDemocracy]: '#1E40AF',
  [GovernanceRegime.FlawedDemocracy]: '#2563EB',
  [GovernanceRegime.HybridRegime]: '#D97706',
  [GovernanceRegime.Authoritarian]: '#991B1B',
  [GovernanceRegime.Territory]: '#A8A29E',
};

export const ALIGNMENT_COLORS: Record<StrategicAlignment, string> = {
  [StrategicAlignment.EuroAtlantic]: '#1E3A8A',
  [StrategicAlignment.EurasianStrategic]: '#991B1B',
  [StrategicAlignment.MultiAligned]: '#B45309',
  [StrategicAlignment.RegionalInstitutional]: '#115E59',
};

export function getCountryById(id: string | undefined | null): CountryProfile | undefined {
  if (!id) return undefined;
  return COUNTRY_BY_ID.get(id) ?? COUNTRY_BY_LOWER_NAME.get(id.toLowerCase());
}

export function resolveFeatureCountry(
  featureId?: string | number,
  featureName?: string
): CountryProfile | undefined {
  if (featureId !== undefined && featureId !== null) {
    const padded = String(featureId).padStart(3, '0');
    const match = COUNTRY_BY_ID.get(padded) ?? COUNTRY_BY_ID.get(String(featureId));
    if (match) return match;
  }
  if (featureName) {
    const direct = COUNTRY_BY_ID.get(featureName) ?? COUNTRY_BY_LOWER_NAME.get(featureName.toLowerCase());
    if (direct) return direct;
  }
  return undefined;
}

export function getAllianceById(allianceId: string | null | undefined): Alliance | undefined {
  if (!allianceId) return undefined;
  return ALLIANCES.find((a) => a.id === allianceId);
}

export function getCountryAlliances(countryId: string): Alliance[] {
  return ALLIANCES.filter((alliance) => alliance.memberIds.includes(countryId));
}

export interface AllianceAggregateStats {
  alliance: Alliance;
  memberCount: number;
  totalGdpBillions: number;
  worldGdpSharePct: number;
  totalPopMillions: number;
  worldPopSharePct: number;
  avgDefensePctGdp: number;
  nuclearMembersCount: number;
  p5MembersCount: number;
  members: CountryProfile[];
}

export function computeAllianceStats(allianceId: string): AllianceAggregateStats | null {
  const alliance = getAllianceById(allianceId);
  if (!alliance) return null;

  const members = alliance.memberIds
    .map((id) => getCountryById(id))
    .filter((c): c is CountryProfile => Boolean(c))
    .sort((a, b) => b.gdpBillions - a.gdpBillions);

  const totalGdpBillions = members.reduce((sum, m) => sum + m.gdpBillions, 0);
  const totalPopMillions = members.reduce((sum, m) => sum + m.populationMillions, 0);
  const avgDefensePctGdp =
    members.length > 0
      ? members.reduce((sum, m) => sum + m.defenseSpendPctGdp, 0) / members.length
      : 0;

  const nuclearMembersCount = members.filter(
    (m) =>
      m.nuclearStatus === 'Declared Nuclear State' ||
      m.nuclearStatus === 'Undeclared Nuclear Capable'
  ).length;

  const p5MembersCount = members.filter(
    (m) => m.unscStatus === 'Permanent Veto (P5)'
  ).length;

  return {
    alliance,
    memberCount: members.length,
    totalGdpBillions,
    worldGdpSharePct: (totalGdpBillions / WORLD_TOTAL_GDP_BILLIONS) * 100,
    totalPopMillions,
    worldPopSharePct: (totalPopMillions / WORLD_TOTAL_POP_MILLIONS) * 100,
    avgDefensePctGdp,
    nuclearMembersCount,
    p5MembersCount,
    members,
  };
}

export interface BlocOverlapResult {
  primaryAlliance: Alliance;
  secondaryAlliance: Alliance;
  overlap: CountryProfile[];
  onlyPrimary: CountryProfile[];
  onlySecondary: CountryProfile[];
  unionCount: number;
}

export function computeBlocOverlap(
  primaryAllianceId: string,
  secondaryAllianceId: string
): BlocOverlapResult | null {
  const primaryAlliance = getAllianceById(primaryAllianceId);
  const secondaryAlliance = getAllianceById(secondaryAllianceId);
  if (!primaryAlliance || !secondaryAlliance) return null;

  const primarySet = new Set(primaryAlliance.memberIds);
  const secondarySet = new Set(secondaryAlliance.memberIds);

  const overlapIds = [...primarySet].filter((id) => secondarySet.has(id));
  const onlyPrimaryIds = [...primarySet].filter((id) => !secondarySet.has(id));
  const onlySecondaryIds = [...secondarySet].filter((id) => !primarySet.has(id));

  const mapProfiles = (ids: string[]) =>
    ids
      .map((id) => getCountryById(id))
      .filter((c): c is CountryProfile => Boolean(c))
      .sort((a, b) => b.gdpBillions - a.gdpBillions);

  const unionSet = new Set([...primarySet, ...secondarySet]);

  return {
    primaryAlliance,
    secondaryAlliance,
    overlap: mapProfiles(overlapIds),
    onlyPrimary: mapProfiles(onlyPrimaryIds),
    onlySecondary: mapProfiles(onlySecondaryIds),
    unionCount: unionSet.size,
  };
}

export interface ChoroplethStyle {
  fill: string;
  isDualMemberOverlap: boolean;
  secondaryColor?: string;
  statusLabel: string;
  isHighlighted: boolean;
}

export function resolveDefenseTier(pct: number): { color: string; label: string } {
  if (pct >= 3.5) return { color: '#7F1D1D', label: 'High Mobilization (≥3.5% GDP)' };
  if (pct >= 2.0) return { color: '#B45309', label: 'Treaty Baseline (2.0%-3.4% GDP)' };
  if (pct >= 1.2) return { color: '#1D4ED8', label: 'Moderate Posture (1.2%-1.9% GDP)' };
  return { color: '#94A3B8', label: 'Low / Neutral Spend (<1.2% GDP)' };
}

export function resolveCountryChoropleth(
  countryId: string | undefined,
  options: {
    lens: MapLens;
    primaryAllianceId: string | null;
    secondaryAllianceId: string | null;
  }
): ChoroplethStyle {
  const neutral: ChoroplethStyle = {
    fill: '#F3EFE6',
    isDualMemberOverlap: false,
    statusLabel: 'Unaligned / Outside Selected Filter',
    isHighlighted: false,
  };

  if (!countryId) return neutral;
  const country = getCountryById(countryId);
  if (!country) return neutral;

  if (options.lens === 'governance') {
    return {
      fill: GOVERNANCE_COLORS[country.regime],
      isDualMemberOverlap: false,
      statusLabel: country.regime,
      isHighlighted: true,
    };
  }

  if (options.lens === 'alignment') {
    return {
      fill: ALIGNMENT_COLORS[country.alignment],
      isDualMemberOverlap: false,
      statusLabel: country.alignment,
      isHighlighted: true,
    };
  }

  if (options.lens === 'defense') {
    const tier = resolveDefenseTier(country.defenseSpendPctGdp);
    return {
      fill: tier.color,
      isDualMemberOverlap: false,
      statusLabel: `${tier.label} · ${country.defenseSpendPctGdp.toFixed(1)}%`,
      isHighlighted: true,
    };
  }

  if (options.lens === 'risk') {
    const risk = computeCountryRiskProfile(country.id);
    if (!risk) return neutral;
    return {
      fill: risk.color,
      isDualMemberOverlap: false,
      statusLabel: `Risk Index ${risk.score}/100 · ${risk.tier}`,
      isHighlighted: true,
    };
  }

  // Lens === 'alliances'
  const primary = getAllianceById(options.primaryAllianceId);
  const secondary =
    options.secondaryAllianceId && options.secondaryAllianceId !== options.primaryAllianceId
      ? getAllianceById(options.secondaryAllianceId)
      : undefined;

  if (!primary) {
    // Global overview mode when no single alliance is locked: color by most prominent security/economic bloc density
    const memberships = getCountryAlliances(country.id);
    if (memberships.some((m) => m.id === 'nato') && memberships.some((m) => m.id === 'eu')) {
      return {
        fill: '#1E3A8A',
        isDualMemberOverlap: false,
        statusLabel: 'NATO & EU Dual Member',
        isHighlighted: true,
      };
    }
    if (memberships.some((m) => m.id === 'nato')) {
      return {
        fill: '#2563EB',
        isDualMemberOverlap: false,
        statusLabel: 'NATO Member State',
        isHighlighted: true,
      };
    }
    if (memberships.some((m) => m.id === 'brics')) {
      return {
        fill: '#B45309',
        isDualMemberOverlap: false,
        statusLabel: 'BRICS+ Member State',
        isHighlighted: true,
      };
    }
    if (memberships.some((m) => m.id === 'eu')) {
      return {
        fill: '#0369A1',
        isDualMemberOverlap: false,
        statusLabel: 'European Union Member',
        isHighlighted: true,
      };
    }
    if (memberships.some((m) => m.id === 'asean')) {
      return {
        fill: '#115E59',
        isDualMemberOverlap: false,
        statusLabel: 'ASEAN Member State',
        isHighlighted: true,
      };
    }
    if (memberships.some((m) => m.id === 'au')) {
      return {
        fill: '#14532D',
        isDualMemberOverlap: false,
        statusLabel: 'African Union Member',
        isHighlighted: true,
      };
    }
    if (memberships.length > 0) {
      return {
        fill: memberships[0].color,
        isDualMemberOverlap: false,
        statusLabel: `${memberships[0].code} Member`,
        isHighlighted: true,
      };
    }
    return neutral;
  }

  const inPrimary = primary.memberIds.includes(country.id);
  const inSecondary = secondary ? secondary.memberIds.includes(country.id) : false;

  if (inPrimary && inSecondary && secondary) {
    return {
      fill: primary.color,
      isDualMemberOverlap: true,
      secondaryColor: secondary.color,
      statusLabel: `Dual Member: ${primary.code} + ${secondary.code}`,
      isHighlighted: true,
    };
  }
  if (inPrimary) {
    return {
      fill: primary.color,
      isDualMemberOverlap: false,
      statusLabel: `${primary.code} Member`,
      isHighlighted: true,
    };
  }
  if (inSecondary && secondary) {
    return {
      fill: secondary.color,
      isDualMemberOverlap: false,
      statusLabel: `${secondary.code} Member`,
      isHighlighted: true,
    };
  }

  return neutral;
}

export interface ResolvedBilateralTreaty {
  partnerId: string;
  partnerName: string;
  partnerIso3: string;
  type: BilateralTie['type'];
  label: string;
}

export function getEffectiveBilateralTreaties(
  countryId: string
): ResolvedBilateralTreaty[] {
  const country = getCountryById(countryId);
  if (!country) return [];

  const map = new Map<string, ResolvedBilateralTreaty>();

  // 1. Outgoing documented bilateral ties
  for (const tie of country.bilateralTies) {
    const partner = getCountryById(tie.targetId);
    if (!partner) continue;
    map.set(partner.id, {
      partnerId: partner.id,
      partnerName: partner.name,
      partnerIso3: partner.iso3,
      type: tie.type,
      label: tie.label,
    });
  }

  // 2. Incoming documented bilateral ties from other states
  for (const other of ALL_COUNTRIES) {
    if (other.id === country.id) continue;
    for (const tie of other.bilateralTies) {
      if (tie.targetId === country.id && !map.has(other.id)) {
        map.set(other.id, {
          partnerId: other.id,
          partnerName: other.name,
          partnerIso3: other.iso3,
          type: tie.type,
          label: tie.label,
        });
      }
    }
  }

  // 3. Fallback key multilateral treaty anchors if fewer than 3 bilateral records exist
  if (map.size < 3) {
    const memberships = getCountryAlliances(country.id);
    for (const bloc of memberships) {
      const peers = bloc.memberIds
        .filter((id) => id !== country.id && !map.has(id))
        .map((id) => getCountryById(id))
        .filter((c): c is CountryProfile => Boolean(c))
        .sort((a, b) => b.gdpBillions - a.gdpBillions)
        .slice(0, 2);

      for (const peer of peers) {
        if (map.size >= 5) break;
        map.set(peer.id, {
          partnerId: peer.id,
          partnerName: peer.name,
          partnerIso3: peer.iso3,
          type: bloc.category === 'Security & Defense' ? 'Treaty Ally' : 'Strategic Partner',
          label: `Co-signatory in ${bloc.code} (${bloc.name})`,
        });
      }
      if (map.size >= 5) break;
    }
  }

  return Array.from(map.values());
}

export interface BilateralComparison {
  countryA: CountryProfile;
  countryB: CountryProfile;
  sharedAlliances: Alliance[];
  onlyAAlliances: Alliance[];
  onlyBAlliances: Alliance[];
  directTie: BilateralTie | null;
  treatiesA: ResolvedBilateralTreaty[];
  treatiesB: ResolvedBilateralTreaty[];
  defenseBudgetBillionsA: number;
  defenseBudgetBillionsB: number;
  gdpPerCapitaUsdA: number;
  gdpPerCapitaUsdB: number;
  worldGdpSharePctA: number;
  worldGdpSharePctB: number;
  worldPopSharePctA: number;
  worldPopSharePctB: number;
  riskScoreA: number;
  riskTierA: string;
  riskColorA: string;
  riskScoreB: number;
  riskTierB: string;
  riskColorB: string;
  gdpRatioAtoB: number;
  popRatioAtoB: number;
  postureSummary: string;
}

export function compareCountries(
  countryAId: string,
  countryBId: string
): BilateralComparison | null {
  const countryA = getCountryById(countryAId);
  const countryB = getCountryById(countryBId);
  if (!countryA || !countryB) return null;

  const alliancesA = getCountryAlliances(countryA.id);
  const alliancesB = getCountryAlliances(countryB.id);

  const sharedAlliances = alliancesA.filter((a) =>
    alliancesB.some((b) => b.id === a.id)
  );
  const onlyAAlliances = alliancesA.filter(
    (a) => !alliancesB.some((b) => b.id === a.id)
  );
  const onlyBAlliances = alliancesB.filter(
    (b) => !alliancesA.some((a) => a.id === b.id)
  );

  const directTie =
    countryA.bilateralTies.find((t) => t.targetId === countryB.id) ??
    countryB.bilateralTies.find((t) => t.targetId === countryA.id) ??
    null;

  const treatiesA = getEffectiveBilateralTreaties(countryA.id);
  const treatiesB = getEffectiveBilateralTreaties(countryB.id);

  const defenseBudgetBillionsA =
    (countryA.gdpBillions * countryA.defenseSpendPctGdp) / 100;
  const defenseBudgetBillionsB =
    (countryB.gdpBillions * countryB.defenseSpendPctGdp) / 100;

  const gdpPerCapitaUsdA =
    countryA.populationMillions > 0
      ? Math.round((countryA.gdpBillions * 1000) / countryA.populationMillions)
      : 0;
  const gdpPerCapitaUsdB =
    countryB.populationMillions > 0
      ? Math.round((countryB.gdpBillions * 1000) / countryB.populationMillions)
      : 0;

  const worldGdpSharePctA =
    (countryA.gdpBillions / WORLD_TOTAL_GDP_BILLIONS) * 100;
  const worldGdpSharePctB =
    (countryB.gdpBillions / WORLD_TOTAL_GDP_BILLIONS) * 100;

  const worldPopSharePctA =
    (countryA.populationMillions / WORLD_TOTAL_POP_MILLIONS) * 100;
  const worldPopSharePctB =
    (countryB.populationMillions / WORLD_TOTAL_POP_MILLIONS) * 100;

  const riskA = computeCountryRiskProfile(countryA.id);
  const riskB = computeCountryRiskProfile(countryB.id);

  const gdpRatioAtoB =
    countryB.gdpBillions > 0 ? countryA.gdpBillions / countryB.gdpBillions : 0;
  const popRatioAtoB =
    countryB.populationMillions > 0
      ? countryA.populationMillions / countryB.populationMillions
      : 0;

  let postureSummary = '';
  if (countryA.id === countryB.id) {
    postureSummary = `Both comparison slots are set to ${countryA.name}; select a distinct counterpart sovereign state to evaluate bilateral divergences.`;
  } else if (directTie) {
    postureSummary = `${countryA.name} and ${countryB.name} maintain a documented ${directTie.type.toLowerCase()} relationship (${directTie.label}).`;
  } else if (sharedAlliances.length > 0) {
    postureSummary = `${countryA.name} and ${countryB.name} co-participate in ${sharedAlliances
      .map((a) => a.code)
      .join(', ')}, aligning across multilateral diplomatic forums.`;
  } else {
    postureSummary = `${countryA.name} (${countryA.alignment}) and ${countryB.name} (${countryB.alignment}) hold no shared major treaty memberships in this atlas, engaging primarily via UN and bilateral trade channels.`;
  }

  return {
    countryA,
    countryB,
    sharedAlliances,
    onlyAAlliances,
    onlyBAlliances,
    directTie,
    treatiesA,
    treatiesB,
    defenseBudgetBillionsA,
    defenseBudgetBillionsB,
    gdpPerCapitaUsdA,
    gdpPerCapitaUsdB,
    worldGdpSharePctA,
    worldGdpSharePctB,
    worldPopSharePctA,
    worldPopSharePctB,
    riskScoreA: riskA?.score ?? 20,
    riskTierA: riskA?.tier ?? 'Moderate Exposure',
    riskColorA: riskA?.color ?? '#3B82F6',
    riskScoreB: riskB?.score ?? 20,
    riskTierB: riskB?.tier ?? 'Moderate Exposure',
    riskColorB: riskB?.color ?? '#3B82F6',
    gdpRatioAtoB,
    popRatioAtoB,
    postureSummary,
  };
}

export function searchCountries(
  query: string,
  regionFilter: string = 'All',
  allianceFilter: string = 'all'
): CountryProfile[] {
  const q = query.trim().toLowerCase();
  const targetAlliance =
    allianceFilter !== 'all' ? getAllianceById(allianceFilter) : undefined;

  return ALL_COUNTRIES.filter((c) => {
    if (c.regime === GovernanceRegime.Territory && !q) {
      // Keep sovereign states prominent unless searched
      if (c.id === '010' || c.id === '260') return false;
    }
    if (regionFilter !== 'All' && !c.region.toLowerCase().includes(regionFilter.toLowerCase())) {
      return false;
    }
    if (targetAlliance && !targetAlliance.memberIds.includes(c.id)) {
      return false;
    }
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.iso3.toLowerCase().includes(q) ||
      c.capital.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q)
    );
  }).sort((a, b) => b.gdpBillions - a.gdpBillions);
}

export interface MatrixCell {
  rowId: string;
  colId: string;
  count: number;
  countryNames: string[];
}

export function computePairwiseAllianceMatrix(): {
  alliances: Alliance[];
  cells: Record<string, MatrixCell>;
} {
  const cells: Record<string, MatrixCell> = {};
  for (const row of ALLIANCES) {
    const rowSet = new Set(row.memberIds);
    for (const col of ALLIANCES) {
      const intersectionIds = col.memberIds.filter((id) => rowSet.has(id));
      const countryNames = intersectionIds
        .map((id) => getCountryById(id)?.name ?? id)
        .sort();
      cells[`${row.id}:${col.id}`] = {
        rowId: row.id,
        colId: col.id,
        count: intersectionIds.length,
        countryNames,
      };
    }
  }
  return { alliances: ALLIANCES, cells };
}

export function formatCompactUsdBillions(billions: number): string {
  if (billions >= 1000) {
    return `$${(billions / 1000).toFixed(2)}T`;
  }
  if (billions >= 10) {
    return `$${Math.round(billions)}B`;
  }
  return `$${billions.toFixed(1)}B`;
}

export function formatPopulationMillions(millions: number): string {
  if (millions >= 1000) {
    return `${(millions / 1000).toFixed(2)}B`;
  }
  if (millions >= 1) {
    return `${millions.toFixed(1)}M`;
  }
  return `${Math.round(millions * 1000)}K`;
}
