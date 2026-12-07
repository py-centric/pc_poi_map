import { ALL_COUNTRIES, type CountryProfile, GovernanceRegime, StrategicAlignment } from '../data/countries.ts';
import { ACTIVE_CONFLICTS } from '../data/conflicts.ts';
import { STRATEGIC_FLASHPOINTS } from '../data/flashpoints.ts';
import {
  type MapLens,
  computeAllianceStats,
  computeBlocOverlap,
  formatCompactUsdBillions,
  formatPopulationMillions,
  getAllianceById,
  getCountryAlliances,
  getCountryById,
} from './geopolitics.ts';
import { computeCountryRiskProfile, computeGlobalRiskSummary, getActiveConflictById } from './conflicts.ts';
import { type MapProjectionId, getProjectionMeta } from './projections.ts';
import { computeTimelineBlocCounts, getActiveMilestoneForYear } from './timeline.ts';

export interface AccessibleMetricItem {
  label: string;
  value: string;
}

export interface AccessibleDistributionRow {
  category: string;
  count: number;
  shareLabel: string;
  detail: string;
}

export interface AccessibleMapSummary {
  lensKey: string;
  headline: string;
  projectionLabel: string;
  narrationText: string;
  liveAnnouncement: string;
  keyMetrics: AccessibleMetricItem[];
  distributionCaption: string;
  distributionRows: AccessibleDistributionRow[];
}

export interface BuildAccessibleSummaryInput {
  lens: MapLens;
  projectionId: MapProjectionId;
  primaryAllianceId: string | null;
  secondaryAllianceId: string | null;
  selectedCountryId: string | null;
  selectedConflictId: string | null;
  selectedFlashpointId: string | null;
  isTimelineMode: boolean;
  timelineYear: number;
  annotationCount?: number;
}

function getSovereignStates(): CountryProfile[] {
  return ALL_COUNTRIES.filter((c) => c.regime !== GovernanceRegime.Territory);
}

function buildSelectedContextSentence(input: BuildAccessibleSummaryInput): string {
  const conflict = !input.isTimelineMode
    ? getActiveConflictById(input.selectedConflictId)
    : undefined;
  if (conflict) {
    return `Currently focused on active conflict ${conflict.name} in ${conflict.region}, classified as ${conflict.intensity} with theater severity ${conflict.riskSeverityScore} out of 100.`;
  }

  const flashpoint = !input.isTimelineMode && input.selectedFlashpointId
    ? STRATEGIC_FLASHPOINTS.find((f) => f.id === input.selectedFlashpointId)
    : undefined;
  if (flashpoint) {
    return `Currently focused on strategic flashpoint ${flashpoint.name} in ${flashpoint.region} (${flashpoint.category}, ${flashpoint.severity} watch).`;
  }

  const country = getCountryById(input.selectedCountryId);
  if (country) {
    const blocs = getCountryAlliances(country.id);
    const risk = computeCountryRiskProfile(country.id);
    return `Currently inspecting ${country.name} (capital ${country.capital}), a ${country.regime} with ${country.alignment} alignment, nominal GDP of ${formatCompactUsdBillions(country.gdpBillions)}, ${blocs.length} major bloc memberships, and geopolitical risk score ${risk ? `${risk.score} out of 100` : 'unavailable'}.`;
  }

  return '';
}

export function buildAccessibleMapSummary(
  input: BuildAccessibleSummaryInput
): AccessibleMapSummary {
  const sovereigns = getSovereignStates();
  const totalSovereigns = sovereigns.length;
  const worldGdpB = sovereigns.reduce((sum, c) => sum + c.gdpBillions, 0);
  const worldPopM = sovereigns.reduce((sum, c) => sum + c.populationMillions, 0);
  const projMeta = getProjectionMeta(input.projectionId);
  const projectionLabel = `${projMeta.label} (${projMeta.classification})`;
  const focusSentence = buildSelectedContextSentence(input);
  const annotationClause =
    input.annotationCount && input.annotationCount > 0
      ? ` ${input.annotationCount} custom user ${
          input.annotationCount === 1 ? 'annotation is' : 'annotations are'
        } pinned on the canvas.`
      : '';

  // 1. Historical Timeline Mode
  if (input.isTimelineMode) {
    const milestone = getActiveMilestoneForYear(input.timelineYear);
    const blocCounts = computeTimelineBlocCounts(input.timelineYear);
    const totalMapped = blocCounts.reduce((s, b) => s + b.count, 0) || 1;
    const topBlocs = blocCounts
      .slice(0, 3)
      .map((b) => `${b.label} (${b.count} territories)`)
      .join(', ');

    const headline = `Historical Timeline (${input.timelineYear}) -- ${milestone.title}`;
    const narrationText = [
      `Meridian Atlas audio summary: Historical Timeline mode set to ${input.timelineYear}, during ${milestone.eraLabel} (${milestone.title}), displayed on a ${projMeta.label} projection.`,
      milestone.summary,
      `Across mapped territories in ${input.timelineYear}, the largest alignments are ${topBlocs}.`,
      `${milestone.events.length} historical event markers are plotted for this era.`,
      focusSentence,
    ]
      .filter(Boolean)
      .join(' ') + annotationClause;

    return {
      lensKey: `timeline-${input.timelineYear}-${input.selectedCountryId ?? 'none'}`,
      headline,
      projectionLabel,
      narrationText,
      liveAnnouncement: `Timeline ${input.timelineYear}: ${milestone.title}. Leading blocs: ${topBlocs}.`,
      keyMetrics: [
        { label: 'Chronology Year', value: String(input.timelineYear) },
        { label: 'Historical Era', value: milestone.eraLabel },
        { label: 'Milestone Anchor', value: `${milestone.year} (${milestone.title})` },
        { label: 'Plotted Era Events', value: `${milestone.events.length} Events` },
      ],
      distributionCaption: `Sovereign and territorial bloc distribution in ${input.timelineYear}`,
      distributionRows: blocCounts.map((b) => ({
        category: b.label,
        count: b.count,
        shareLabel: `${((b.count / totalMapped) * 100).toFixed(1)}%`,
        detail: `Territories aligned with ${b.label} in ${input.timelineYear}`,
      })),
    };
  }

  // 2. Alliances Lens (All Blocs, Single Bloc, or Dual-Bloc Overlap)
  if (input.lens === 'alliances') {
    if (
      input.primaryAllianceId &&
      input.secondaryAllianceId &&
      input.primaryAllianceId !== input.secondaryAllianceId
    ) {
      const overlap = computeBlocOverlap(
        input.primaryAllianceId,
        input.secondaryAllianceId
      );
      if (overlap) {
        const unionCount =
          overlap.overlap.length +
          overlap.onlyPrimary.length +
          overlap.onlySecondary.length;
        const overlapGdp = overlap.overlap.reduce((s, c) => s + c.gdpBillions, 0);
        const sampleDual = overlap.overlap
          .slice(0, 4)
          .map((c) => c.name)
          .join(', ');

        const headline = `Dual-Bloc Overlap: ${overlap.primaryAlliance.code} and ${overlap.secondaryAlliance.code}`;
        const narrationText = [
          `Meridian Atlas audio summary: Dual-Alliance Overlap comparing ${overlap.primaryAlliance.name} (${overlap.primaryAlliance.code}) and ${overlap.secondaryAlliance.name} (${overlap.secondaryAlliance.code}) on a ${projMeta.label} projection.`,
          `${overlap.overlap.length} sovereign states hold simultaneous membership in both blocs${
            sampleDual ? `, including ${sampleDual}` : ''
          }, representing ${formatCompactUsdBillions(overlapGdp)} in combined nominal GDP.`,
          `${overlap.onlyPrimary.length} states belong exclusively to ${overlap.primaryAlliance.code}, while ${overlap.onlySecondary.length} belong exclusively to ${overlap.secondaryAlliance.code}, leaving ${
            totalSovereigns - unionCount
          } sovereign states outside both blocs.`,
          focusSentence,
        ]
          .filter(Boolean)
          .join(' ') + annotationClause;

        return {
          lensKey: `alliances-overlap-${overlap.primaryAlliance.id}-${overlap.secondaryAlliance.id}-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
          headline,
          projectionLabel,
          narrationText,
          liveAnnouncement: `${headline}: ${overlap.overlap.length} dual-member states, ${overlap.onlyPrimary.length} ${overlap.primaryAlliance.code}-only, and ${overlap.onlySecondary.length} ${overlap.secondaryAlliance.code}-only.`,
          keyMetrics: [
            { label: 'Dual Members', value: `${overlap.overlap.length} States` },
            {
              label: `${overlap.primaryAlliance.code} Only`,
              value: `${overlap.onlyPrimary.length} States`,
            },
            {
              label: `${overlap.secondaryAlliance.code} Only`,
              value: `${overlap.onlySecondary.length} States`,
            },
            {
              label: 'Dual-Member GDP',
              value: formatCompactUsdBillions(overlapGdp),
            },
          ],
          distributionCaption: `Membership overlap distribution between ${overlap.primaryAlliance.code} and ${overlap.secondaryAlliance.code}`,
          distributionRows: [
            {
              category: `Dual Member (${overlap.primaryAlliance.code} + ${overlap.secondaryAlliance.code})`,
              count: overlap.overlap.length,
              shareLabel: `${((overlap.overlap.length / totalSovereigns) * 100).toFixed(1)}%`,
              detail: overlap.overlap.slice(0, 5).map((c) => c.name).join(', ') || 'None',
            },
            {
              category: `${overlap.primaryAlliance.code} Exclusive`,
              count: overlap.onlyPrimary.length,
              shareLabel: `${((overlap.onlyPrimary.length / totalSovereigns) * 100).toFixed(1)}%`,
              detail: overlap.onlyPrimary.slice(0, 5).map((c) => c.name).join(', ') || 'None',
            },
            {
              category: `${overlap.secondaryAlliance.code} Exclusive`,
              count: overlap.onlySecondary.length,
              shareLabel: `${((overlap.onlySecondary.length / totalSovereigns) * 100).toFixed(1)}%`,
              detail: overlap.onlySecondary.slice(0, 5).map((c) => c.name).join(', ') || 'None',
            },
            {
              category: 'Outside Both Blocs',
              count: totalSovereigns - unionCount,
              shareLabel: `${(((totalSovereigns - unionCount) / totalSovereigns) * 100).toFixed(1)}%`,
              detail: 'Sovereign states in neither selected treaty organization',
            },
          ],
        };
      }
    }

    if (input.primaryAllianceId) {
      const stats = computeAllianceStats(input.primaryAllianceId);
      if (stats) {
        const topEconomies = stats.members
          .slice(0, 3)
          .map((m) => `${m.name} (${formatCompactUsdBillions(m.gdpBillions)})`)
          .join(', ');
        const nonMemberCount = totalSovereigns - stats.memberCount;
        const headline = `${stats.alliance.code} -- ${stats.alliance.name} Lens`;
        const narrationText = [
          `Meridian Atlas audio summary: ${stats.alliance.name} (${stats.alliance.code}), founded in ${stats.alliance.founded}, displayed on a ${projMeta.label} projection.`,
          `${stats.alliance.code} comprises ${stats.memberCount} sovereign member states accounting for ${formatCompactUsdBillions(
            stats.totalGdpBillions
          )} (${stats.worldGdpSharePct.toFixed(1)} percent of world GDP) and ${formatPopulationMillions(
            stats.totalPopMillions
          )} people (${stats.worldPopSharePct.toFixed(1)} percent of world population).`,
          `Average defense expenditure across members is ${stats.avgDefensePctGdp.toFixed(
            1
          )} percent of GDP, with ${stats.nuclearMembersCount} nuclear-armed member states. Largest member economies are ${topEconomies}.`,
          focusSentence,
        ]
          .filter(Boolean)
          .join(' ') + annotationClause;

        return {
          lensKey: `alliances-single-${stats.alliance.id}-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
          headline,
          projectionLabel,
          narrationText,
          liveAnnouncement: `${stats.alliance.code} selected: ${stats.memberCount} member states, ${stats.worldGdpSharePct.toFixed(1)}% of world GDP.`,
          keyMetrics: [
            { label: 'Member States', value: `${stats.memberCount} Sovereign States` },
            {
              label: 'Combined Nominal GDP',
              value: `${formatCompactUsdBillions(stats.totalGdpBillions)} (${stats.worldGdpSharePct.toFixed(1)}%)`,
            },
            {
              label: 'Combined Population',
              value: `${formatPopulationMillions(stats.totalPopMillions)} (${stats.worldPopSharePct.toFixed(1)}%)`,
            },
            {
              label: 'Avg. Defense / Nuclear',
              value: `${stats.avgDefensePctGdp.toFixed(1)}% GDP · ${stats.nuclearMembersCount} Nuclear`,
            },
          ],
          distributionCaption: `${stats.alliance.code} membership share across ${totalSovereigns} sovereign states`,
          distributionRows: [
            {
              category: `${stats.alliance.code} Member States`,
              count: stats.memberCount,
              shareLabel: `${((stats.memberCount / totalSovereigns) * 100).toFixed(1)}%`,
              detail: `Top economies: ${topEconomies}`,
            },
            {
              category: `Non-${stats.alliance.code} Sovereign States`,
              count: nonMemberCount,
              shareLabel: `${((nonMemberCount / totalSovereigns) * 100).toFixed(1)}%`,
              detail: `${(100 - stats.worldGdpSharePct).toFixed(1)}% of world nominal GDP`,
            },
          ],
        };
      }
    }

    // Default Multipolar Alliances Overview
    const natoIds = new Set(getAllianceById('nato')?.memberIds ?? []);
    const euIds = new Set(getAllianceById('eu')?.memberIds ?? []);
    const bricsIds = new Set(getAllianceById('brics')?.memberIds ?? []);
    const aseanIds = new Set(getAllianceById('asean')?.memberIds ?? []);
    const auIds = new Set(getAllianceById('au')?.memberIds ?? []);

    let natoEuDual = 0;
    let natoOnly = 0;
    let euOnly = 0;
    let bricsGroup = 0;
    let aseanGroup = 0;
    let auGroup = 0;
    let otherRegional = 0;

    for (const c of sovereigns) {
      const inNato = natoIds.has(c.id);
      const inEu = euIds.has(c.id);
      if (inNato && inEu) natoEuDual++;
      else if (inNato) natoOnly++;
      else if (inEu) euOnly++;
      else if (bricsIds.has(c.id)) bricsGroup++;
      else if (aseanIds.has(c.id)) aseanGroup++;
      else if (auIds.has(c.id)) auGroup++;
      else otherRegional++;
    }

    const headline = 'Multipolar Alliances Overview (14 Blocs)';
    const narrationText = [
      `Meridian Atlas audio summary: Multipolar Alliances lens across ${totalSovereigns} sovereign states on a ${projMeta.label} projection, covering ${formatCompactUsdBillions(
        worldGdpB
      )} in global nominal GDP and ${formatPopulationMillions(worldPopM)} people.`,
      `Choropleth groupings show ${natoEuDual} dual NATO and European Union member states, ${natoOnly} non-EU NATO allies, ${euOnly} non-NATO EU states, ${bricsGroup} BRICS-plus members outside Euro-Atlantic blocs, ${aseanGroup} ASEAN states, ${auGroup} African Union states, and ${otherRegional} additional regional or bilateral states.`,
      `${ACTIVE_CONFLICTS.length} active armed conflict theaters and ${STRATEGIC_FLASHPOINTS.length} maritime or territorial flashpoints are tracked.`,
      focusSentence,
    ]
      .filter(Boolean)
      .join(' ') + annotationClause;

    return {
      lensKey: `alliances-all-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
      headline,
      projectionLabel,
      narrationText,
      liveAnnouncement: `Multipolar Alliances lens active across ${totalSovereigns} sovereign states and 14 blocs.`,
      keyMetrics: [
        { label: 'Sovereign Coverage', value: `${totalSovereigns} States · 14 Blocs` },
        { label: 'World Nominal GDP', value: formatCompactUsdBillions(worldGdpB) },
        { label: 'World Population', value: formatPopulationMillions(worldPopM) },
        { label: 'Tracked Conflicts', value: `${ACTIVE_CONFLICTS.length} Active Theaters` },
      ],
      distributionCaption: 'Primary alliance choropleth classification across 171 sovereign states',
      distributionRows: [
        {
          category: 'NATO + EU Dual Member',
          count: natoEuDual,
          shareLabel: `${((natoEuDual / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'Bound by both NATO Article 5 and EU single market',
        },
        {
          category: 'NATO (Non-EU)',
          count: natoOnly,
          shareLabel: `${((natoOnly / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'United States, United Kingdom, Canada, Turkey, Norway, and peers',
        },
        {
          category: 'European Union (Non-NATO)',
          count: euOnly,
          shareLabel: `${((euOnly / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'Austria, Ireland, Cyprus, and Malta',
        },
        {
          category: 'BRICS+ Coalition',
          count: bricsGroup,
          shareLabel: `${((bricsGroup / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'China, India, Russia, Brazil, South Africa, Iran, UAE, Saudi Arabia, Egypt, Ethiopia',
        },
        {
          category: 'ASEAN Community',
          count: aseanGroup,
          shareLabel: `${((aseanGroup / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'Southeast Asian diplomatic and economic bloc',
        },
        {
          category: 'African Union',
          count: auGroup,
          shareLabel: `${((auGroup / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'Continental African sovereignty and peace architecture',
        },
        {
          category: 'Other Regional / Bilateral',
          count: otherRegional,
          shareLabel: `${((otherRegional / totalSovereigns) * 100).toFixed(1)}%`,
          detail: 'Latin American, Pacific, Central Asian, or non-bloc states',
        },
      ],
    };
  }

  // 3. Regimes Lens
  if (input.lens === 'regimes') {
    const regimesOrder: GovernanceRegime[] = [
      GovernanceRegime.FullDemocracy,
      GovernanceRegime.FlawedDemocracy,
      GovernanceRegime.HybridRegime,
      GovernanceRegime.Authoritarian,
      GovernanceRegime.Territory,
    ];

    const rows = regimesOrder.map((reg) => {
      const group = sovereigns.filter((c) => c.regime === reg);
      const gdp = group.reduce((s, c) => s + c.gdpBillions, 0);
      const pop = group.reduce((s, c) => s + c.populationMillions, 0);
      return {
        regime: reg,
        count: group.length,
        gdp,
        pop,
      };
    });

    const democraticStates =
      (rows[0]?.count ?? 0) + (rows[1]?.count ?? 0);
    const democraticGdpShare =
      (((rows[0]?.gdp ?? 0) + (rows[1]?.gdp ?? 0)) / (worldGdpB || 1)) * 100;

    const headline = 'Governance & Constitutional Regimes Lens';
    const narrationText = [
      `Meridian Atlas audio summary: Governance Regimes lens across ${totalSovereigns} sovereign states on a ${projMeta.label} projection.`,
      `Liberal and Electoral Democracies together encompass ${democraticStates} sovereign states (${((democraticStates / totalSovereigns) * 100).toFixed(1)} percent of nations) and generate ${democraticGdpShare.toFixed(1)} percent of world nominal GDP.`,
      `Specifically, the atlas records ${rows[0].count} Liberal Democracies, ${rows[1].count} Electoral Democracies, ${rows[2].count} Hybrid or Illiberal Regimes, ${rows[3].count} One-Party or Executive Systems, and ${rows[4].count} Absolute Monarchies or Transitional Military Juntas.`,
      focusSentence,
    ]
      .filter(Boolean)
      .join(' ') + annotationClause;

    return {
      lensKey: `regimes-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
      headline,
      projectionLabel,
      narrationText,
      liveAnnouncement: `Governance Regimes lens active: ${democraticStates} democracies (${democraticGdpShare.toFixed(1)}% of world GDP) across ${totalSovereigns} states.`,
      keyMetrics: [
        { label: 'Liberal Democracies', value: `${rows[0].count} States` },
        { label: 'Electoral Democracies', value: `${rows[1].count} States` },
        { label: 'Hybrid / Illiberal', value: `${rows[2].count} States` },
        {
          label: 'Executive / Monarchy / Junta',
          value: `${rows[3].count + rows[4].count} States`,
        },
      ],
      distributionCaption: 'Constitutional governance regime breakdown across sovereign states',
      distributionRows: rows.map((r) => ({
        category: r.regime,
        count: r.count,
        shareLabel: `${((r.count / totalSovereigns) * 100).toFixed(1)}%`,
        detail: `GDP ${formatCompactUsdBillions(r.gdp)} · Pop ${formatPopulationMillions(r.pop)}`,
      })),
    };
  }

  // 4. Strategic Alignment Lens
  if (input.lens === 'alignment') {
    const alignmentsOrder: StrategicAlignment[] = [
      StrategicAlignment.EuroAtlantic,
      StrategicAlignment.EurasianStrategic,
      StrategicAlignment.MultiAligned,
      StrategicAlignment.RegionalInstitutional,
    ];

    const rows = alignmentsOrder.map((align) => {
      const group = sovereigns
        .filter((c) => c.alignment === align)
        .sort((a, b) => b.gdpBillions - a.gdpBillions);
      const gdp = group.reduce((s, c) => s + c.gdpBillions, 0);
      const pop = group.reduce((s, c) => s + c.populationMillions, 0);
      return {
        alignment: align,
        count: group.length,
        gdp,
        pop,
        leaders: group.slice(0, 3).map((c) => c.name).join(', '),
      };
    });

    const headline = 'Geopolitical Alignment & Multi-Alignment Lens';
    const narrationText = [
      `Meridian Atlas audio summary: Geopolitical Alignment lens across ${totalSovereigns} sovereign states on a ${projMeta.label} projection.`,
      `Euro-Atlantic Treaty allies include ${rows[0].count} states generating ${formatCompactUsdBillions(rows[0].gdp)}.`,
      `Eurasian Strategic states include ${rows[1].count} nations (${formatCompactUsdBillions(rows[1].gdp)}), while ${rows[2].count} Multi-Aligned Swing Powers--led by ${rows[2].leaders}--account for ${formatCompactUsdBillions(rows[2].gdp)} and ${formatPopulationMillions(rows[2].pop)} people, alongside ${rows[3].count} Non-Aligned or Regional states.`,
      focusSentence,
    ]
      .filter(Boolean)
      .join(' ') + annotationClause;

    return {
      lensKey: `alignment-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
      headline,
      projectionLabel,
      narrationText,
      liveAnnouncement: `Geopolitical Alignment lens active: ${rows[0].count} Euro-Atlantic, ${rows[2].count} Multi-Aligned Swing Powers, ${rows[1].count} Eurasian Strategic, ${rows[3].count} Non-Aligned.`,
      keyMetrics: rows.map((r) => ({
        label: r.alignment,
        value: `${r.count} States (${formatCompactUsdBillions(r.gdp)})`,
      })),
      distributionCaption: 'Foreign policy alignment distribution across sovereign states',
      distributionRows: rows.map((r) => ({
        category: r.alignment,
        count: r.count,
        shareLabel: `${((r.count / totalSovereigns) * 100).toFixed(1)}%`,
        detail: `GDP ${formatCompactUsdBillions(r.gdp)} · Key states: ${r.leaders}`,
      })),
    };
  }

  // 5. Defense Expenditure Lens
  if (input.lens === 'defense') {
    const tiers = [
      {
        label: '4.0%+ of GDP (Wartime / High Mobilization)',
        filter: (c: CountryProfile) => c.defenseSpendPctGdp >= 4.0,
      },
      {
        label: '2.5% - 3.9% of GDP (Elevated Deterrence)',
        filter: (c: CountryProfile) =>
          c.defenseSpendPctGdp >= 2.5 && c.defenseSpendPctGdp < 4.0,
      },
      {
        label: '2.0% - 2.4% of GDP (NATO Benchmark)',
        filter: (c: CountryProfile) =>
          c.defenseSpendPctGdp >= 2.0 && c.defenseSpendPctGdp < 2.5,
      },
      {
        label: '1.2% - 1.9% of GDP (Moderate)',
        filter: (c: CountryProfile) =>
          c.defenseSpendPctGdp >= 1.2 && c.defenseSpendPctGdp < 2.0,
      },
      {
        label: 'Under 1.2% of GDP (Low Military Spend)',
        filter: (c: CountryProfile) => c.defenseSpendPctGdp < 1.2,
      },
    ];

    const totalDefenseUsdB = sovereigns.reduce(
      (sum, c) => sum + (c.gdpBillions * c.defenseSpendPctGdp) / 100,
      0
    );
    const aboveTwoPctCount = sovereigns.filter(
      (c) => c.defenseSpendPctGdp >= 2.0
    ).length;
    const topSpenders = [...sovereigns]
      .sort(
        (a, b) =>
          b.gdpBillions * b.defenseSpendPctGdp -
          a.gdpBillions * a.defenseSpendPctGdp
      )
      .slice(0, 3)
      .map(
        (c) =>
          `${c.name} (${formatCompactUsdBillions(
            (c.gdpBillions * c.defenseSpendPctGdp) / 100
          )}, ${c.defenseSpendPctGdp.toFixed(1)}%)`
      )
      .join(', ');

    const rows = tiers.map((t) => {
      const matching = sovereigns
        .filter(t.filter)
        .sort((a, b) => b.defenseSpendPctGdp - a.defenseSpendPctGdp);
      return {
        category: t.label,
        count: matching.length,
        shareLabel: `${((matching.length / totalSovereigns) * 100).toFixed(1)}%`,
        detail:
          matching
            .slice(0, 4)
            .map((c) => `${c.name} (${c.defenseSpendPctGdp.toFixed(1)}%)`)
            .join(', ') || 'None',
      };
    });

    const headline = 'Military Expenditure (% of GDP) Lens';
    const narrationText = [
      `Meridian Atlas audio summary: Military Expenditure lens across ${totalSovereigns} sovereign states on a ${projMeta.label} projection.`,
      `Estimated global defense outlays total ${formatCompactUsdBillions(
        totalDefenseUsdB
      )} annually, with ${aboveTwoPctCount} sovereign states spending 2.0 percent of GDP or higher, including ${rows[0].count} states above 4.0 percent wartime or high-mobilization thresholds.`,
      `Largest absolute military budgets belong to ${topSpenders}.`,
      focusSentence,
    ]
      .filter(Boolean)
      .join(' ') + annotationClause;

    return {
      lensKey: `defense-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
      headline,
      projectionLabel,
      narrationText,
      liveAnnouncement: `Military Expenditure lens active: ${formatCompactUsdBillions(totalDefenseUsdB)} global outlays; ${aboveTwoPctCount} states at or above 2.0% of GDP.`,
      keyMetrics: [
        { label: 'Global Defense Outlays', value: formatCompactUsdBillions(totalDefenseUsdB) },
        { label: 'States >= 2.0% GDP', value: `${aboveTwoPctCount} Sovereign States` },
        { label: 'High Mobilization (4%+)', value: `${rows[0].count} States` },
        { label: 'Under 1.2% GDP', value: `${rows[4].count} States` },
      ],
      distributionCaption: 'Military expenditure as share of GDP across sovereign states',
      distributionRows: rows,
    };
  }

  // 6. Geopolitical Risk Index Lens ('risk')
  const riskSummary = computeGlobalRiskSummary();
  const tierBuckets = [
    { label: 'Severe Risk (75-100)', min: 75, max: 101 },
    { label: 'High Risk (55-74)', min: 55, max: 75 },
    { label: 'Elevated Risk (38-54)', min: 38, max: 55 },
    { label: 'Moderate Risk (22-37)', min: 22, max: 38 },
    { label: 'Low Risk (0-21)', min: 0, max: 22 },
  ];

  const scored = sovereigns.map((c) => ({
    country: c,
    risk: computeCountryRiskProfile(c.id),
  }));

  const riskRows: AccessibleDistributionRow[] = tierBuckets.map((bucket) => {
    const group = scored
      .filter(
        (item) =>
          item.risk &&
          item.risk.score >= bucket.min &&
          item.risk.score < bucket.max
      )
      .sort((a, b) => (b.risk?.score ?? 0) - (a.risk?.score ?? 0));

    return {
      category: bucket.label,
      count: group.length,
      shareLabel: `${((group.length / totalSovereigns) * 100).toFixed(1)}%`,
      detail:
        group
          .slice(0, 4)
          .map((g) => `${g.country.name} (${g.risk?.score})`)
          .join(', ') || 'None',
    };
  });

  const topRiskNames = riskSummary.topRiskCountries
    .slice(0, 3)
    .map(({ country, risk }) => `${country.name} (${risk.score} out of 100)`)
    .join(', ');

  const headline = 'Geopolitical Risk Index & Active Conflicts Lens';
  const narrationText = [
    `Meridian Atlas audio summary: Composite Geopolitical Risk Index lens across ${totalSovereigns} sovereign states on a ${projMeta.label} projection.`,
    `The atlas tracks ${riskSummary.activeConflictCount} active armed conflict theaters, including ${riskSummary.highIntensityWarCount} high-intensity wars, with a global mean sovereign risk score of ${riskSummary.globalWeightedRiskAvg.toFixed(
      1
    )} out of 100.`,
    `${riskSummary.severeOrHighRiskCountriesCount} sovereign states fall in Severe or High Risk tiers, led by ${topRiskNames}.`,
    focusSentence,
  ]
    .filter(Boolean)
    .join(' ') + annotationClause;

  return {
    lensKey: `risk-${input.selectedCountryId ?? 'none'}-${input.selectedConflictId ?? 'none'}`,
    headline,
    projectionLabel,
    narrationText,
    liveAnnouncement: `Geopolitical Risk Index lens active: ${riskSummary.activeConflictCount} active conflicts, ${riskSummary.severeOrHighRiskCountriesCount} high or severe risk states.`,
    keyMetrics: [
      {
        label: 'Active Conflict Theaters',
        value: `${riskSummary.activeConflictCount} (${riskSummary.highIntensityWarCount} Wars)`,
      },
      {
        label: 'Severe / High Risk States',
        value: `${riskSummary.severeOrHighRiskCountriesCount} States`,
      },
      {
        label: 'Mean Global Risk',
        value: `${riskSummary.globalWeightedRiskAvg.toFixed(1)} / 100`,
      },
      {
        label: 'Low Risk States (<22)',
        value: `${riskRows[4].count} States`,
      },
    ],
    distributionCaption: 'Composite geopolitical risk tier distribution (0-100 scale)',
    distributionRows: riskRows,
  };
}
