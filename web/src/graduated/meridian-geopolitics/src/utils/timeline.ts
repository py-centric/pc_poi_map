import { ALL_COUNTRIES, GovernanceRegime } from '../data/countries.ts';
import { getAllianceById } from './geopolitics.ts';
import {
  TIMELINE_MIN_YEAR,
  TIMELINE_MAX_YEAR,
  HISTORICAL_MILESTONES,
  type HistoricalMilestone,
  USSR_CORE_IDS,
  USSR_1940_ANNEXED_IDS,
  WWI_ENTENTE_CORE_IDS,
  WWI_CENTRAL_POWERS_IDS,
  WWII_ALLIED_IDS,
  WWII_AXIS_AND_OCCUPIED_IDS,
  NATO_ACCESSION_YEAR,
  EU_ACCESSION_RANGE,
  WARSAW_SATELLITE_END_YEAR,
  WESTERN_BILATERAL_ALLY_YEAR,
  BRICS_ACCESSION_YEAR,
  SCO_ACCESSION_YEAR,
  CSTO_RANGE,
  ASEAN_ACCESSION_YEAR,
  MERCOSUR_ACCESSION_YEAR,
  SOVEREIGN_INDEPENDENCE_YEAR,
} from '../data/timeline.ts';

export interface TimelineBlocDefinition {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
}

export interface TimelineBlocCount extends TimelineBlocDefinition {
  count: number;
}

export interface TimelineCountryStyle {
  fill: string;
  stroke: string;
  blocId: string;
  statusLabel: string;
  historicalPolity?: string;
  isHighlighted: boolean;
}

const NEUTRAL_FILL = '#F3EFE6';
const DEFAULT_BORDER = '#C5BDB0';

export function clampTimelineYear(year: number): number {
  if (!Number.isFinite(year)) return TIMELINE_MAX_YEAR;
  return Math.max(TIMELINE_MIN_YEAR, Math.min(TIMELINE_MAX_YEAR, Math.round(year)));
}

export function getActiveMilestoneForYear(year: number): HistoricalMilestone {
  const y = clampTimelineYear(year);
  let matched = HISTORICAL_MILESTONES[0];
  for (const m of HISTORICAL_MILESTONES) {
    if (y >= m.year) {
      matched = m;
    } else {
      break;
    }
  }
  return matched;
}

export function getAdjacentMilestone(
  year: number,
  direction: 'prev' | 'next'
): HistoricalMilestone {
  const y = clampTimelineYear(year);
  if (direction === 'next') {
    const next = HISTORICAL_MILESTONES.find((m) => m.year > y);
    return next ?? HISTORICAL_MILESTONES[HISTORICAL_MILESTONES.length - 1];
  }
  for (let i = HISTORICAL_MILESTONES.length - 1; i >= 0; i--) {
    if (HISTORICAL_MILESTONES[i].year < y) {
      return HISTORICAL_MILESTONES[i];
    }
  }
  return HISTORICAL_MILESTONES[0];
}

function isColonialDependencyInYear(countryId: string, year: number): boolean {
  // Antarctica / Southern Lands
  if (countryId === '010' || countryId === '260') return false;
  // Persistent territories
  if (
    countryId === '304' ||
    countryId === '540' ||
    countryId === '238' ||
    countryId === '630' ||
    countryId === '732'
  ) {
    return true;
  }
  const indYear = SOVEREIGN_INDEPENDENCE_YEAR[countryId];
  if (indYear !== undefined && year < indYear) {
    return true;
  }
  return false;
}

function isInUssrInYear(countryId: string, year: number): boolean {
  if (year < 1922 || year > 1990) return false;
  if (USSR_CORE_IDS.includes(countryId)) return true;
  if (year >= 1940 && USSR_1940_ANNEXED_IDS.includes(countryId)) return true;
  return false;
}

function isInNatoInYear(countryId: string, year: number): boolean {
  const joined = NATO_ACCESSION_YEAR[countryId];
  return joined !== undefined && year >= joined;
}

function isInEuInYear(countryId: string, year: number): boolean {
  const range = EU_ACCESSION_RANGE[countryId];
  if (!range) return false;
  return year >= range[0] && year <= range[1];
}

export function getEraBlocDefinitions(year: number): TimelineBlocDefinition[] {
  const y = clampTimelineYear(year);

  if (y <= 1918) {
    return [
      {
        id: 'entente',
        label: 'Triple Entente & Allied Powers',
        shortLabel: 'Entente & Allies',
        color: '#1E3A8A',
      },
      {
        id: 'central-powers',
        label: 'Central Powers (Quadruple Alliance)',
        shortLabel: 'Central Powers',
        color: '#991B1B',
      },
      {
        id: 'imperial-dominions',
        label: 'European Colonial Dominions',
        shortLabel: 'Colonial Empires',
        color: '#0F766E',
      },
      {
        id: 'neutral',
        label: 'Neutral Sovereign States',
        shortLabel: 'Neutral States',
        color: '#D6CEBE',
      },
    ];
  }

  if (y <= 1938) {
    return [
      {
        id: 'league-members',
        label: 'League of Nations Signatories',
        shortLabel: 'League of Nations',
        color: '#1D4ED8',
      },
      {
        id: 'ussr-comintern',
        label: 'Soviet Union (USSR) & Mongolia',
        shortLabel: 'Soviet Union',
        color: '#991B1B',
      },
      {
        id: 'revisionist-axis',
        label: 'Revisionist / Exiting Powers',
        shortLabel: 'Revisionist Powers',
        color: '#78350F',
      },
      {
        id: 'colonial-mandates',
        label: 'Colonial Empires & Mandates',
        shortLabel: 'Colonies & Mandates',
        color: '#0F766E',
      },
      {
        id: 'non-league',
        label: 'Outside League (US & Unaligned)',
        shortLabel: 'Outside League',
        color: '#B45309',
      },
    ];
  }

  if (y <= 1945) {
    return [
      {
        id: 'ww2-allies',
        label: 'Allied United Nations & Dominions',
        shortLabel: 'Allied Powers',
        color: '#1E3A8A',
      },
      {
        id: 'ww2-ussr',
        label: 'Soviet Union (Allied Eastern Front)',
        shortLabel: 'Soviet Union',
        color: '#991B1B',
      },
      {
        id: 'ww2-axis',
        label: 'Axis Powers & Occupied Zones',
        shortLabel: 'Axis & Occupied',
        color: '#44403C',
      },
      {
        id: 'neutral',
        label: 'Neutral States',
        shortLabel: 'Neutral',
        color: '#D6CEBE',
      },
    ];
  }

  if (y <= 1990) {
    return [
      {
        id: 'western-nato',
        label: y >= 1949 ? 'NATO & US Treaty Allies' : 'Western Democratic Coalition',
        shortLabel: y >= 1949 ? 'NATO & Allies' : 'Western Bloc',
        color: '#1E3A8A',
      },
      {
        id: 'eec-west',
        label: 'EEC / Western Europe (Non-NATO)',
        shortLabel: 'EEC / Neutral West',
        color: '#0369A1',
      },
      {
        id: 'soviet-warsaw',
        label: y >= 1955 ? 'USSR & Warsaw Pact' : 'USSR & Eastern Bloc',
        shortLabel: y >= 1955 ? 'USSR & Warsaw Pact' : 'Soviet Bloc',
        color: '#991B1B',
      },
      {
        id: 'socialist-independent',
        label: 'Independent Socialist / Sino-Aligned',
        shortLabel: 'Sino / Ind. Socialist',
        color: '#B45309',
      },
      {
        id: 'non-aligned',
        label: y >= 1955 ? 'Non-Aligned / Bandung & Global South' : 'Sovereign Unaligned',
        shortLabel: y >= 1955 ? 'Non-Aligned / Bandung' : 'Unaligned',
        color: '#14532D',
      },
      {
        id: 'colonial-era',
        label: 'Colonial Territories (Pre-Independence)',
        shortLabel: 'Colonial Rule',
        color: '#78716C',
      },
    ];
  }

  // 1991-2026: Post-Cold War to Multipolarity
  return [
    {
      id: 'nato-eu-dual',
      label: 'NATO + EU Dual Members',
      shortLabel: 'NATO + EU',
      color: '#1E3A8A',
    },
    {
      id: 'nato-only',
      label: 'NATO & US Indo-Pacific Allies',
      shortLabel: 'NATO / Pacific Allies',
      color: '#2563EB',
    },
    {
      id: 'eu-only',
      label: 'European Union (Non-NATO)',
      shortLabel: 'EU (Non-NATO)',
      color: '#0369A1',
    },
    {
      id: 'eurasian-brics-sco',
      label:
        y >= 2009
          ? 'BRICS+ / SCO / CSTO Blocs'
          : y === 1991
          ? 'CIS Post-Soviet Commonwealth'
          : 'CSTO / SCO Eurasian Blocs',
      shortLabel:
        y >= 2009
          ? 'BRICS+ / SCO / CSTO'
          : y === 1991
          ? 'CIS Commonwealth'
          : 'CSTO / SCO',
      color: '#B45309',
    },
    {
      id: 'regional-global-south',
      label: 'ASEAN · AU · Mercosur Regional Unions',
      shortLabel: 'ASEAN · AU · Mercosur',
      color: '#14532D',
    },
  ];
}

function classifyCountryRawForYear(
  countryId: string,
  year: number
): {
  blocId: string;
  color: string;
  seamStroke?: string;
  statusLabel: string;
  historicalPolity?: string;
} {
  const y = clampTimelineYear(year);

  // 1. World War I (1914-1918)
  if (y <= 1918) {
    if (WWI_CENTRAL_POWERS_IDS.includes(countryId)) {
      const polity =
        countryId === '040' ||
        countryId === '348' ||
        countryId === '203' ||
        countryId === '703' ||
        countryId === '191' ||
        countryId === '705' ||
        countryId === '070'
          ? 'Austro-Hungarian Empire'
          : countryId === '792' ||
            countryId === '368' ||
            countryId === '760' ||
            countryId === '400' ||
            countryId === '422' ||
            countryId === '275' ||
            countryId === '376'
          ? 'Ottoman Empire'
          : countryId === '276'
          ? 'German Empire'
          : 'Central Powers';
      return {
        blocId: 'central-powers',
        color: '#991B1B',
        seamStroke: '#881B1B',
        statusLabel: `Central Powers (${polity})`,
        historicalPolity: polity,
      };
    }

    // Russian Empire territories in 1914-1917
    if (
      USSR_CORE_IDS.includes(countryId) ||
      USSR_1940_ANNEXED_IDS.includes(countryId) ||
      countryId === '246' ||
      countryId === '616'
    ) {
      return {
        blocId: 'entente',
        color: '#1E3A8A',
        seamStroke: '#254294',
        statusLabel:
          y >= 1917
            ? 'Former Russian Empire (Revolutionary Transition)'
            : 'Triple Entente (Russian Empire)',
        historicalPolity: 'Russian Empire',
      };
    }

    if (WWI_ENTENTE_CORE_IDS.includes(countryId)) {
      // Note: US entered April 1917, Italy May 1915, Romania 1916, Brazil/China 1917
      if (countryId === '840' && y < 1917) {
        return {
          blocId: 'neutral',
          color: '#D6CEBE',
          statusLabel: 'Neutral Power (Joins Allies Apr 1917)',
        };
      }
      if (countryId === '380' && y < 1915) {
        return {
          blocId: 'neutral',
          color: '#D6CEBE',
          statusLabel: 'Neutral (Joins Entente May 1915)',
        };
      }
      return {
        blocId: 'entente',
        color: '#1E3A8A',
        statusLabel: 'Triple Entente & Allied Powers',
      };
    }

    if (isColonialDependencyInYear(countryId, y)) {
      return {
        blocId: 'imperial-dominions',
        color: '#0F766E',
        statusLabel: 'European Colonial Empire / Dominion',
        historicalPolity: 'Imperial Dependency',
      };
    }

    return {
      blocId: 'neutral',
      color: '#D6CEBE',
      statusLabel: 'Neutral Sovereign State',
    };
  }

  // 2. Interwar Era (1919-1938)
  if (y <= 1938) {
    if (isInUssrInYear(countryId, y) || (y < 1922 && countryId === '643') || countryId === '496') {
      return {
        blocId: 'ussr-comintern',
        color: '#991B1B',
        seamStroke: '#8C1D1D',
        statusLabel: y >= 1934 ? 'Soviet Union (Joined League 1934)' : 'Soviet Union (USSR)',
        historicalPolity: countryId === '496' ? 'Mongolian PR' : 'Soviet Union (USSR)',
      };
    }

    // Revisionist powers in the 1930s (Japan left League 1933, Germany 1933, Italy 1937)
    if (
      (countryId === '276' && y >= 1933) ||
      (countryId === '392' && y >= 1931) ||
      (countryId === '380' && y >= 1935) ||
      (countryId === '040' && y >= 1938)
    ) {
      return {
        blocId: 'revisionist-axis',
        color: '#78350F',
        statusLabel: 'Revisionist / Anti-Comintern Power',
      };
    }

    if (isColonialDependencyInYear(countryId, y)) {
      return {
        blocId: 'colonial-mandates',
        color: '#0F766E',
        statusLabel: 'Colonial Empire / League Mandate',
        historicalPolity: 'Colonial / Mandate Territory',
      };
    }

    // United States, Saudi Arabia, etc. outside League
    if (countryId === '840' || countryId === '682' || countryId === '887') {
      return {
        blocId: 'non-league',
        color: '#B45309',
        statusLabel:
          countryId === '840'
            ? 'United States (Senate Declined League)'
            : 'Sovereign State Outside League',
      };
    }

    return {
      blocId: 'league-members',
      color: '#1D4ED8',
      statusLabel: 'League of Nations Member State',
    };
  }

  // 3. World War II (1939-1945)
  if (y <= 1945) {
    // By 1944-1945 France, Belgium, Poland, etc. are liberated/Allied; in 1940-1943 Axis/Occupied
    if (USSR_CORE_IDS.includes(countryId)) {
      return {
        blocId: 'ww2-ussr',
        color: '#991B1B',
        seamStroke: '#8C1D1D',
        statusLabel: 'Soviet Union (Allied Big Three)',
        historicalPolity: 'Soviet Union (USSR)',
      };
    }

    if (WWII_AXIS_AND_OCCUPIED_IDS.includes(countryId)) {
      if (
        y >= 1944 &&
        ['250', '056', '528', '442', '380', '642', '100', '246', '616', '300'].includes(
          countryId
        )
      ) {
        return {
          blocId: 'ww2-allies',
          color: '#1E3A8A',
          statusLabel: 'Liberated / Co-Belligerent Allied Territory',
        };
      }
      const coreAxis = ['276', '380', '392', '348', '642', '100'].includes(countryId);
      return {
        blocId: 'ww2-axis',
        color: '#44403C',
        seamStroke: '#524D48',
        statusLabel: coreAxis
          ? 'Tripartite Axis Power'
          : 'Axis-Occupied / Collaborating Zone',
      };
    }

    if (WWII_ALLIED_IDS.includes(countryId) || isColonialDependencyInYear(countryId, y)) {
      if (countryId === '840' && y < 1941) {
        return {
          blocId: 'neutral',
          color: '#D6CEBE',
          statusLabel: 'Neutral / Lend-Lease Arsenal (Enters Dec 1941)',
        };
      }
      return {
        blocId: 'ww2-allies',
        color: '#1E3A8A',
        statusLabel: 'Allied United Nations & Dominions',
      };
    }

    // Neutral states in WWII (Sweden, Switzerland, Spain, Portugal, Ireland, Turkey until Feb 1945, Argentina)
    return {
      blocId: 'neutral',
      color: '#D6CEBE',
      statusLabel: 'Neutral State in WWII',
    };
  }

  // 4. Cold War & Decolonization Era (1946-1990)
  if (y <= 1990) {
    // USSR constituent republics (unified Eurasian superpower)
    if (isInUssrInYear(countryId, y)) {
      return {
        blocId: 'soviet-warsaw',
        color: '#991B1B',
        seamStroke: '#8B1A1A',
        statusLabel:
          y >= 1955
            ? 'Soviet Union (USSR · Warsaw Pact Anchor)'
            : 'Union of Soviet Socialist Republics (USSR)',
        historicalPolity: 'Soviet Union (USSR)',
      };
    }

    // Warsaw Pact Eastern European satellites
    const satelliteEnd = WARSAW_SATELLITE_END_YEAR[countryId];
    if (satelliteEnd !== undefined && y <= satelliteEnd) {
      return {
        blocId: 'soviet-warsaw',
        color: '#B91C1C',
        statusLabel:
          y >= 1955
            ? 'Warsaw Pact Member State'
            : 'Soviet-Aligned People’s Republic',
      };
    }

    // Cuba (post-1961), Vietnam (post-1975), Mongolia, North Korea (1948-1960), China (1949-1960)
    if (countryId === '496' || (countryId === '192' && y >= 1961)) {
      return {
        blocId: 'soviet-warsaw',
        color: '#B91C1C',
        statusLabel: 'Soviet-Aligned Socialist Ally (COMECON)',
      };
    }

    if (countryId === '156' && y >= 1949) {
      if (y <= 1960) {
        return {
          blocId: 'soviet-warsaw',
          color: '#B91C1C',
          statusLabel: 'Sino-Soviet Treaty Alliance (1950-1960)',
        };
      }
      return {
        blocId: 'socialist-independent',
        color: '#B45309',
        statusLabel:
          y >= 1972
            ? 'PRC · Independent Socialist (Tripolar Détente)'
            : 'PRC · Independent Socialist (Post-Sino-Soviet Split)',
      };
    }

    if (
      (countryId === '008' && y > 1961 && y <= 1990) ||
      (countryId === '408' && y >= 1948) ||
      (countryId === '704' && y >= 1954) ||
      (countryId === '418' && y >= 1975) ||
      (countryId === '116' && y >= 1975)
    ) {
      return {
        blocId: 'socialist-independent',
        color: '#B45309',
        statusLabel: 'Socialist State (Asian / Non-Warsaw Alignment)',
      };
    }

    // Yugoslavia (1948 Tito-Stalin split -> 1961 Non-Aligned founder)
    if (['688', '191', '705', '070', '499', '807'].includes(countryId)) {
      if (y <= 1947) {
        return {
          blocId: 'soviet-warsaw',
          color: '#B91C1C',
          seamStroke: '#A61B1B',
          statusLabel: 'Socialist Yugoslavia (Cominform 1945-1948)',
          historicalPolity: 'SFR Yugoslavia',
        };
      }
      return {
        blocId: 'non-aligned',
        color: '#14532D',
        seamStroke: '#185E34',
        statusLabel: 'SFR Yugoslavia · Non-Aligned Movement Co-Founder',
        historicalPolity: 'SFR Yugoslavia',
      };
    }

    // NATO & US Treaty Allies
    if (isInNatoInYear(countryId, y)) {
      const alsoEu = isInEuInYear(countryId, y);
      return {
        blocId: 'western-nato',
        color: '#1E3A8A',
        statusLabel: alsoEu
          ? 'NATO + EEC Dual Member State'
          : countryId === '276' && y < 1990
          ? 'NATO Member (West Germany / Divided Berlin)'
          : 'NATO Mutual Defense Ally',
      };
    }

    const bilateralYear = WESTERN_BILATERAL_ALLY_YEAR[countryId];
    if (bilateralYear !== undefined && y >= bilateralYear) {
      return {
        blocId: 'western-nato',
        color: '#2563EB',
        statusLabel: 'US Bilateral Mutual Defense Ally',
      };
    }

    // Pre-1949 Western democracies
    if (
      y < 1949 &&
      ['840', '826', '250', '124', '056', '528', '442', '578', '208', '036', '554'].includes(
        countryId
      )
    ) {
      return {
        blocId: 'western-nato',
        color: '#1E3A8A',
        statusLabel: 'Western Democratic Coalition',
      };
    }

    // EEC / Neutral Western Europe (Ireland, Sweden, Finland, Austria, Switzerland, Spain pre-1982)
    if (
      isInEuInYear(countryId, y) ||
      ['752', '246', '040', '756', '372', '724'].includes(countryId)
    ) {
      return {
        blocId: 'eec-west',
        color: '#0369A1',
        statusLabel: isInEuInYear(countryId, y)
          ? 'European Community (EEC) Member'
          : 'Western European Neutral / EFTA State',
      };
    }

    // Colonial dependencies not yet independent in year `y`
    if (isColonialDependencyInYear(countryId, y)) {
      const indYear = SOVEREIGN_INDEPENDENCE_YEAR[countryId];
      return {
        blocId: 'colonial-era',
        color: '#78716C',
        statusLabel: indYear
          ? `Colonial Administration (Independence ${indYear})`
          : 'Overseas Dependent Territory',
      };
    }

    // Sovereign Global South / Non-Aligned / Rio Treaty Latin America
    return {
      blocId: 'non-aligned',
      color: '#14532D',
      statusLabel:
        y >= 1961
          ? 'Non-Aligned / Global South Sovereign State'
          : y >= 1955
          ? 'Bandung / Sovereign Developing State'
          : 'Sovereign Unaligned State',
    };
  }

  // 5. Post-Cold War to Contemporary Multipolarity (1991-2026)
  const inNato = isInNatoInYear(countryId, y);
  const inEu = isInEuInYear(countryId, y);

  if (inNato && inEu) {
    return {
      blocId: 'nato-eu-dual',
      color: '#1E3A8A',
      statusLabel: `NATO (${NATO_ACCESSION_YEAR[countryId]}) + EU (${EU_ACCESSION_RANGE[countryId][0]}) Dual Member`,
    };
  }

  if (inNato) {
    const exitedEu = countryId === '826' && y >= 2020;
    return {
      blocId: 'nato-only',
      color: '#2563EB',
      statusLabel: exitedEu
        ? `NATO Member (Joined ${NATO_ACCESSION_YEAR[countryId]} · Exited EU 2020)`
        : `NATO Member State (Joined ${NATO_ACCESSION_YEAR[countryId]})`,
    };
  }

  // Major US Indo-Pacific Treaty Allies (Japan, ROK, Australia, NZ, Philippines)
  if (['392', '410', '036', '554', '608'].includes(countryId)) {
    const inAukus = y >= 2021 && countryId === '036';
    return {
      blocId: 'nato-only',
      color: '#2563EB',
      statusLabel: inAukus
        ? 'US Indo-Pacific Ally · QUAD & AUKUS'
        : 'US Indo-Pacific Mutual Defense Ally',
    };
  }

  if (inEu) {
    return {
      blocId: 'eu-only',
      color: '#0369A1',
      statusLabel: `European Union Member (Joined ${EU_ACCESSION_RANGE[countryId][0]} · Non-NATO)`,
    };
  }

  const bricsYear = BRICS_ACCESSION_YEAR[countryId];
  const scoYear = SCO_ACCESSION_YEAR[countryId];
  const cstoRange = CSTO_RANGE[countryId];
  const inBrics = bricsYear !== undefined && y >= bricsYear;
  const inSco = scoYear !== undefined && y >= scoYear;
  const inCsto =
    cstoRange !== undefined && y >= cstoRange[0] && y <= cstoRange[1];

  if (inBrics || inSco || inCsto) {
    const tags: string[] = [];
    if (inBrics) tags.push(y >= 2024 ? 'BRICS+' : 'BRICS');
    if (inSco) tags.push('SCO');
    if (inCsto) tags.push(y === 1991 ? 'CIS' : 'CSTO');
    return {
      blocId: 'eurasian-brics-sco',
      color: '#B45309',
      statusLabel: `${tags.join(' · ')} Member (${y})`,
    };
  }

  const aseanYear = ASEAN_ACCESSION_YEAR[countryId];
  if (aseanYear !== undefined && y >= aseanYear) {
    return {
      blocId: 'regional-global-south',
      color: '#115E59',
      statusLabel: `ASEAN Member State (Joined ${aseanYear})`,
    };
  }

  const mercosurYear = MERCOSUR_ACCESSION_YEAR[countryId];
  if (mercosurYear !== undefined && y >= mercosurYear && !(countryId === '862' && y >= 2017)) {
    return {
      blocId: 'regional-global-south',
      color: '#3F6212',
      statusLabel: `Mercosur Customs Union (Joined ${mercosurYear})`,
    };
  }

  const auAlliance = getAllianceById('au');
  if (
    auAlliance &&
    auAlliance.memberIds.includes(countryId) &&
    !isColonialDependencyInYear(countryId, y)
  ) {
    return {
      blocId: 'regional-global-south',
      color: '#14532D',
      statusLabel:
        y >= 2002 ? 'African Union Member State' : 'Organisation of African Unity (OAU)',
    };
  }

  return {
    blocId: 'unaligned',
    color: NEUTRAL_FILL,
    statusLabel: `Independent Sovereign State (${y})`,
  };
}

export function resolveTimelineCountryStyle(
  countryId: string | undefined,
  year: number,
  blocFilterId: string | null = null
): TimelineCountryStyle {
  if (!countryId || countryId === '010' || countryId === '260') {
    return {
      fill: NEUTRAL_FILL,
      stroke: DEFAULT_BORDER,
      blocId: 'unaligned',
      statusLabel: 'Non-Sovereign / Polar Territory',
      isHighlighted: false,
    };
  }

  const raw = classifyCountryRawForYear(countryId, year);

  if (blocFilterId && raw.blocId !== blocFilterId) {
    return {
      fill: NEUTRAL_FILL,
      stroke: DEFAULT_BORDER,
      blocId: raw.blocId,
      statusLabel: raw.statusLabel,
      historicalPolity: raw.historicalPolity,
      isHighlighted: false,
    };
  }

  const isColored = raw.color !== NEUTRAL_FILL;
  return {
    fill: raw.color,
    stroke: raw.seamStroke ?? (isColored ? '#FDFBF7' : DEFAULT_BORDER),
    blocId: raw.blocId,
    statusLabel: raw.statusLabel,
    historicalPolity: raw.historicalPolity,
    isHighlighted: isColored,
  };
}

export function computeTimelineBlocCounts(year: number): TimelineBlocCount[] {
  const y = clampTimelineYear(year);
  const defs = getEraBlocDefinitions(y);
  const sovereignPool = ALL_COUNTRIES.filter(
    (c) => c.regime !== GovernanceRegime.Territory
  );

  const tally = new Map<string, number>();
  for (const c of sovereignPool) {
    const raw = classifyCountryRawForYear(c.id, y);
    tally.set(raw.blocId, (tally.get(raw.blocId) ?? 0) + 1);
  }

  return defs.map((d) => ({
    ...d,
    count: tally.get(d.id) ?? 0,
  }));
}
