import {
  type MapLens,
  GOVERNANCE_COLORS,
  ALIGNMENT_COLORS,
  getAllianceById,
} from './geopolitics.ts';
import { GovernanceRegime, StrategicAlignment } from '../data/countries.ts';
import { RISK_TIER_DEFINITIONS } from './conflicts.ts';
import {
  clampTimelineYear,
  computeTimelineBlocCounts,
  getActiveMilestoneForYear,
} from './timeline.ts';

export interface LegendColorEntry {
  id: string;
  label: string;
  meaning: string;
  color: string;
  secondaryHatchColor?: string;
  bordered?: boolean;
  interactiveBlocId?: string;
  isFilteredActive?: boolean;
}

export type LegendSymbolKind =
  | 'conflict-ring'
  | 'flashpoint-diamond'
  | 'treaty-arc-ally'
  | 'treaty-arc-partner'
  | 'treaty-arc-rival'
  | 'city-pin'
  | 'microstate-dot'
  | 'timeline-event'
  | 'timeline-frontier'
  | 'user-annotation';

export interface LegendSymbolEntry {
  id: string;
  kind: LegendSymbolKind;
  label: string;
  meaning: string;
}

export interface DynamicMapLegendModel {
  lensKey: string;
  title: string;
  subtitle: string;
  colorEntries: LegendColorEntry[];
  symbolEntries: LegendSymbolEntry[];
}

export interface BuildMapLegendInput {
  lens: MapLens;
  primaryAllianceId: string | null;
  secondaryAllianceId: string | null;
  isTimelineMode: boolean;
  timelineYear: number;
  timelineBlocFilter: string | null;
  showActiveConflicts: boolean;
  showChokepoints: boolean;
  showBilateralArcs: boolean;
  hasSelectedCountryWithArcs: boolean;
  hasFocusedCity: boolean;
  annotationCount?: number;
}

const GOVERNANCE_MEANINGS: Record<GovernanceRegime, string> = {
  [GovernanceRegime.FullDemocracy]:
    'Pluralist multiparty elections, civil liberties & independent judiciary',
  [GovernanceRegime.FlawedDemocracy]:
    'Competitive elections with polarization or institutional friction',
  [GovernanceRegime.HybridRegime]:
    'Uneven electoral competition & concentrated executive authority',
  [GovernanceRegime.Authoritarian]:
    'Single-party, military, or non-competitive executive rule',
  [GovernanceRegime.Territory]:
    'Non-sovereign, international treaty, or autonomous territory',
};

const ALIGNMENT_MEANINGS: Record<StrategicAlignment, string> = {
  [StrategicAlignment.EuroAtlantic]:
    'NATO, EU, or US bilateral mutual-defense treaty architecture',
  [StrategicAlignment.EurasianStrategic]:
    'SCO, CSTO, or Sino-Russian strategic coordination',
  [StrategicAlignment.MultiAligned]:
    'Autonomous swing diplomacy across both Western & Eurasian forums',
  [StrategicAlignment.RegionalInstitutional]:
    'Diplomacy anchored in regional blocs (AU, ASEAN, OAS) or neutrality',
};

const RISK_MEANINGS: Record<string, string> = {
  'Severe / Active War': 'Active interstate or high-casualty civil war on territory',
  'High Risk': 'Armed insurgency, direct cross-border strikes, or severe crisis',
  'Elevated Watch': 'Fortified deterrence zone, border standoff, or spillover',
  'Moderate Exposure': 'Manageable strategic rivalry or elevated defense posture',
  'Low Risk / Stable': 'High institutional stability & low conflict exposure',
};

export function buildDynamicMapLegend(
  input: BuildMapLegendInput
): DynamicMapLegendModel {
  if (input.isTimelineMode) {
    const year = clampTimelineYear(input.timelineYear);
    const milestone = getActiveMilestoneForYear(year);
    const blocCounts = computeTimelineBlocCounts(year);

    const colorEntries: LegendColorEntry[] = blocCounts.map((bloc) => ({
      id: bloc.id,
      label: `${bloc.shortLabel} (${bloc.count})`,
      meaning: bloc.label,
      color: bloc.color,
      interactiveBlocId: bloc.id,
      isFilteredActive: input.timelineBlocFilter === bloc.id,
    }));

    const symbolEntries: LegendSymbolEntry[] = [
      {
        id: 'timeline-event',
        kind: 'timeline-event',
        label: 'Numbered Event Pin',
        meaning: `Key ${year} treaty, crisis, or border turning point`,
      },
    ];

    if (milestone.frontierLines.length > 0) {
      symbolEntries.push({
        id: 'timeline-frontier',
        kind: 'timeline-frontier',
        label: 'Historical Frontier Line',
        meaning: milestone.frontierLines.map((f) => f.label).join(' · '),
      });
    }

    if ((input.annotationCount ?? 0) > 0) {
      symbolEntries.push({
        id: 'user-annotation',
        kind: 'user-annotation',
        label: `Custom Annotation (${input.annotationCount})`,
        meaning: 'User-placed geographic label or directional arrow',
      });
    }

    return {
      lensKey: `timeline-${year}`,
      title: `${year} Historical Alignments`,
      subtitle: `${milestone.eraLabel} · Click any bloc to isolate`,
      colorEntries,
      symbolEntries,
    };
  }

  const symbolEntries: LegendSymbolEntry[] = [];

  if (input.showActiveConflicts) {
    symbolEntries.push({
      id: 'conflict-ring',
      kind: 'conflict-ring',
      label: 'Active Conflict Ring',
      meaning: 'Ongoing war, insurgency, or armed naval/strait escalation',
    });
  }

  if (input.showChokepoints) {
    symbolEntries.push({
      id: 'flashpoint-diamond',
      kind: 'flashpoint-diamond',
      label: 'Strategic Flashpoint',
      meaning: 'Critical maritime chokepoint or contested frontier',
    });
  }

  if (input.showBilateralArcs && input.hasSelectedCountryWithArcs) {
    symbolEntries.push(
      {
        id: 'treaty-arc-ally',
        kind: 'treaty-arc-ally',
        label: 'Treaty Ally Arc',
        meaning: 'Formal mutual-defense treaty commitment',
      },
      {
        id: 'treaty-arc-partner',
        kind: 'treaty-arc-partner',
        label: 'Strategic Partner Arc',
        meaning: 'Defense, energy, or diplomatic alignment pact',
      },
      {
        id: 'treaty-arc-rival',
        kind: 'treaty-arc-rival',
        label: 'Rivalry / Flashpoint Arc',
        meaning: 'Systemic competition, sanctions, or territorial dispute',
      }
    );
  }

  if (input.hasFocusedCity) {
    symbolEntries.push({
      id: 'city-pin',
      kind: 'city-pin',
      label: 'Focused City Pin',
      meaning: 'Searched capital, financial center, or diplomatic hub',
    });
  }

  if ((input.annotationCount ?? 0) > 0) {
    symbolEntries.push({
      id: 'user-annotation',
      kind: 'user-annotation',
      label: `Custom Annotation (${input.annotationCount})`,
      meaning: 'User-placed geographic label or directional arrow',
    });
  }

  symbolEntries.push({
    id: 'microstate-dot',
    kind: 'microstate-dot',
    label: 'Sovereign Microstate',
    meaning: 'Point-scale sovereign state (Singapore, Malta, Bahrain)',
  });

  if (input.lens === 'governance') {
    return {
      lensKey: 'governance',
      title: 'Regime & Governance Lens',
      subtitle: 'Constitutional authority & electoral pluralism',
      colorEntries: (Object.keys(GOVERNANCE_COLORS) as GovernanceRegime[]).map(
        (regime) => ({
          id: regime,
          label: regime,
          meaning: GOVERNANCE_MEANINGS[regime],
          color: GOVERNANCE_COLORS[regime],
        })
      ),
      symbolEntries,
    };
  }

  if (input.lens === 'alignment') {
    return {
      lensKey: 'alignment',
      title: 'Strategic Alignment Lens',
      subtitle: 'Grand-strategic diplomatic & security orientation',
      colorEntries: (Object.keys(ALIGNMENT_COLORS) as StrategicAlignment[]).map(
        (align) => ({
          id: align,
          label: align,
          meaning: ALIGNMENT_MEANINGS[align],
          color: ALIGNMENT_COLORS[align],
        })
      ),
      symbolEntries,
    };
  }

  if (input.lens === 'defense') {
    return {
      lensKey: 'defense',
      title: 'Defense Burden (% of GDP)',
      subtitle: 'Annual military expenditure share of national output',
      colorEntries: [
        {
          id: 'def-high',
          label: '≥ 3.5% GDP · High Mobilization',
          meaning: 'Wartime footing or frontline deterrence posture',
          color: '#7F1D1D',
        },
        {
          id: 'def-target',
          label: '2.0%-3.4% GDP · Treaty Target',
          meaning: 'Meets or exceeds NATO / major-power readiness benchmark',
          color: '#B45309',
        },
        {
          id: 'def-mod',
          label: '1.2%-1.9% GDP · Moderate',
          meaning: 'Peacetime territorial & maritime defense',
          color: '#1D4ED8',
        },
        {
          id: 'def-low',
          label: '< 1.2% GDP · Low / Neutral',
          meaning: 'Non-aligned, constitutional restraint, or demilitarized',
          color: '#94A3B8',
        },
      ],
      symbolEntries,
    };
  }

  if (input.lens === 'risk') {
    return {
      lensKey: 'risk',
      title: 'Geopolitical Risk Index (0-100)',
      subtitle: 'Conflict exposure (50%), military load (22%) & fragility (28%)',
      colorEntries: RISK_TIER_DEFINITIONS.map((def) => ({
        id: def.tier,
        label: def.shortLabel,
        meaning: RISK_MEANINGS[def.tier] ?? def.tier,
        color: def.color,
      })),
      symbolEntries,
    };
  }

  // Default: lens === 'alliances'
  const primary = getAllianceById(input.primaryAllianceId);
  const secondary =
    input.secondaryAllianceId &&
    input.secondaryAllianceId !== input.primaryAllianceId
      ? getAllianceById(input.secondaryAllianceId)
      : undefined;

  if (primary && secondary) {
    return {
      lensKey: `alliances-${primary.id}-${secondary.id}`,
      title: `${primary.code} + ${secondary.code} Overlap`,
      subtitle: 'Dual-membership treaty comparison',
      colorEntries: [
        {
          id: 'dual-overlap',
          label: `Dual Member (${primary.code} ∩ ${secondary.code})`,
          meaning: `Belongs simultaneously to ${primary.code} and ${secondary.code}`,
          color: primary.color,
          secondaryHatchColor: secondary.color,
        },
        {
          id: `only-${primary.id}`,
          label: `${primary.code} Only`,
          meaning: `${primary.name} (${primary.memberIds.length} total states)`,
          color: primary.color,
        },
        {
          id: `only-${secondary.id}`,
          label: `${secondary.code} Only`,
          meaning: `${secondary.name} (${secondary.memberIds.length} total states)`,
          color: secondary.color,
        },
        {
          id: 'non-member',
          label: 'Outside Both Blocs',
          meaning: 'Neither treaty applies to territory',
          color: '#F3EFE6',
          bordered: true,
        },
      ],
      symbolEntries,
    };
  }

  if (primary) {
    return {
      lensKey: `alliances-${primary.id}`,
      title: `${primary.code} Treaty Scope`,
      subtitle: `${primary.name} · Est. ${primary.founded}`,
      colorEntries: [
        {
          id: `member-${primary.id}`,
          label: `${primary.code} Member (${primary.memberIds.length})`,
          meaning: primary.bindingLevel,
          color: primary.color,
        },
        {
          id: 'non-member',
          label: 'Non-Member State',
          meaning: `Outside ${primary.code} treaty jurisdiction`,
          color: '#F3EFE6',
          bordered: true,
        },
      ],
      symbolEntries,
    };
  }

  return {
    lensKey: 'alliances-multipolar',
    title: 'Multipolar Alliances Lens',
    subtitle: 'Dominant security & regional bloc memberships',
    colorEntries: [
      {
        id: 'nato-eu',
        label: 'NATO + EU Dual Member',
        meaning: '23 European states bound by both Article 5 & EU single market',
        color: '#1E3A8A',
      },
      {
        id: 'nato-only',
        label: 'NATO (Non-EU)',
        meaning: 'Transatlantic collective defense (US, UK, Canada, Turkey, Norway)',
        color: '#2563EB',
      },
      {
        id: 'eu-only',
        label: 'European Union (Non-NATO)',
        meaning: 'Supranational union outside NATO (Austria, Ireland, Cyprus, Malta)',
        color: '#0369A1',
      },
      {
        id: 'brics',
        label: 'BRICS+ Coalition',
        meaning: 'Major emerging-market & Eurasian multipolar bloc (10 members)',
        color: '#B45309',
      },
      {
        id: 'asean',
        label: 'ASEAN Community',
        meaning: 'Southeast Asian economic & diplomatic integration (10 members)',
        color: '#115E59',
      },
      {
        id: 'au',
        label: 'African Union',
        meaning: 'Continental African sovereignty & peace architecture',
        color: '#14532D',
      },
      {
        id: 'other-unaligned',
        label: 'Other Regional / Non-Aligned',
        meaning: 'OAS, Arab League, Pacific, or bilateral treaty diplomacy',
        color: '#F3EFE6',
        bordered: true,
      },
    ],
    symbolEntries,
  };
}
