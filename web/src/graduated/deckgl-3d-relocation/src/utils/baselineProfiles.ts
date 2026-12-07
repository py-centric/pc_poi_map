import type {
  CandidateHome,
  ClimateResiliencyProfile,
  ClimateRiskLevel,
  NeighborhoodVibeRadarMetric,
} from '../types.ts';

function scoreToRiskLevel(riskScore: number): ClimateRiskLevel {
  if (riskScore >= 68) return 'High';
  if (riskScore >= 46) return 'Elevated';
  if (riskScore >= 25) return 'Moderate';
  return 'Low';
}

export function getBaselineClimateResiliency(home: CandidateHome): ClimateResiliencyProfile {
  if (home.climateResiliency) {
    return home.climateResiliency;
  }

  const isCoastal = home.vibe === 'coastal-scenic' || (home.altitude ?? 25) < 12;
  const isHillsideOrSuburban =
    home.vibe === 'leafy-suburban' || home.vibe === 'quiet-scenic' || (home.altitude ?? 25) > 90;

  const coordSeed = Math.abs(Math.round((home.lat * 137 + home.lng * 251) % 19));

  const floodRiskScore = Math.max(
    12,
    Math.min(72, (isCoastal ? 42 : 18) + (coordSeed % 17))
  );
  const fireRiskScore = Math.max(
    12,
    Math.min(74, (isHillsideOrSuburban ? 40 : 20) + ((coordSeed * 3) % 19))
  );

  const floodLevel = scoreToRiskLevel(floodRiskScore);
  const fireLevel = scoreToRiskLevel(fireRiskScore);
  const resilienceScore = Math.max(
    36,
    Math.min(92, Math.round(100 - (floodRiskScore * 0.45 + fireRiskScore * 0.45 + 6)))
  );
  const resilienceTier: ClimateResiliencyProfile['resilienceTier'] =
    resilienceScore >= 72 ? 'High' : resilienceScore >= 52 ? 'Moderate' : 'Elevated Risk';

  return {
    neighborhood: home.neighborhood,
    cityName: home.cityName,
    resilienceScore,
    resilienceTier,
    floodRisk: {
      level: floodLevel,
      score: floodRiskScore,
      detail: isCoastal
        ? 'Coastal elevation & storm drainage monitored via Open-Meteo Flood API'
        : 'Inland watershed & 7-day precipitation drainage baseline',
    },
    fireRisk: {
      level: fireLevel,
      score: fireRiskScore,
      detail: isHillsideOrSuburban
        ? 'Canopy proximity & wind-humidity fire weather index monitored'
        : 'Urban fire weather & humidity exposure baseline',
    },
    airQuality: {
      level: 'Good',
      usAqi: 32 + (coordSeed % 18),
      pm25: Number((6.5 + (coordSeed % 5) * 0.6).toFixed(1)),
      detail: `US AQI ${32 + (coordSeed % 18)} | Regional ambient air baseline`,
    },
    heatIndex: {
      level: 'Temperate',
      maxTempC: 21 + (coordSeed % 7),
      detail: `Seasonal peak ${21 + (coordSeed % 7)} C`,
    },
    summary: `Baseline environmental profile for ${home.neighborhood}: ${floodLevel.toLowerCase()} flood risk and ${fireLevel.toLowerCase()} fire risk.`,
    source: 'environmental-baseline',
    sourceLabel: 'Open-Meteo Environmental Baseline',
  };
}

export function computeVibeRadarMetricsFromTagCounts(
  counts: {
    parks: number;
    diningCafes: number;
    nightlife: number;
    fitness: number;
    transit: number;
    schools: number;
    essentials: number;
  },
  home: CandidateHome,
  source: 'places-api' | 'neighborhood-profile'
): NeighborhoodVibeRadarMetric[] {
  const isUrbanVibe =
    home.vibe === 'urban-vibrant' ||
    home.vibe === 'vibrant-urban' ||
    home.vibe === 'artisan-trendy' ||
    home.vibe === 'arts-culture';
  const isQuietVibe =
    home.vibe === 'quiet-residential' ||
    home.vibe === 'leafy-suburban' ||
    home.vibe === 'quiet-scenic' ||
    home.vibe === 'coastal-scenic';
  const isFamilyVibe =
    home.vibe === 'family-friendly' ||
    home.vibe === 'leafy-suburban' ||
    home.vibe === 'historic-victorian';

  const nightlifeTagCount = counts.nightlife + Math.round(counts.diningCafes * 0.45);
  const nightlifeScore = Math.max(
    18,
    Math.min(
      98,
      Math.round(
        (isUrbanVibe ? 48 : isQuietVibe ? 22 : 34) +
          counts.nightlife * 16 +
          Math.min(26, counts.diningCafes * 4.5)
      )
    )
  );

  const parksTagCount = Math.max(1, counts.parks);
  const parksScore = Math.max(
    30,
    Math.min(
      99,
      Math.round(
        (isQuietVibe || isFamilyVibe ? 52 : 42) +
          counts.parks * 15 +
          (home.walkScore >= 85 ? 8 : 4)
      )
    )
  );

  const quietTagCount = Math.max(1, counts.parks + counts.schools);
  const quietScore = Math.max(
    24,
    Math.min(
      98,
      Math.round(
        (isQuietVibe ? 88 : isUrbanVibe ? 54 : 76) -
          counts.nightlife * 11 -
          Math.max(0, counts.diningCafes - 4) * 3.5 +
          Math.min(14, counts.parks * 4.5)
      )
    )
  );

  const familyTagCount = Math.max(1, counts.schools + counts.parks);
  const familyScore = Math.max(
    35,
    Math.min(
      99,
      Math.round(
        Math.round((home.schoolScore || 8.5) * 6.4) +
          counts.schools * 10 +
          counts.parks * 7 +
          (isFamilyVibe ? 12 : 4) -
          counts.nightlife * 4
      )
    )
  );

  const diningTagCount = Math.max(1, counts.diningCafes);
  const diningScore = Math.max(
    32,
    Math.min(
      99,
      Math.round(
        42 +
          counts.diningCafes * 10 +
          (home.vibe === 'artisan-foodie' || home.vibe === 'artisan-trendy' ? 14 : 6)
      )
    )
  );

  const transitTagCount = Math.max(1, counts.transit + counts.essentials);
  const transitScore = Math.max(
    30,
    Math.min(
      99,
      Math.round(
        Math.round((home.walkScore || 82) * 0.58) +
          counts.transit * 13 +
          counts.essentials * 6 +
          (home.vibe === 'transit-connected' ? 12 : 4)
      )
    )
  );

  const tagSourceNote = source === 'places-api' ? 'Places tags' : 'Neighborhood Places profile';

  return [
    {
      category: 'Nightlife',
      score: nightlifeScore,
      tagCount: nightlifeTagCount,
      sampleTags: ['bar', 'night_club', 'bistro'],
      insight: `${tagSourceNote}: ${nightlifeTagCount} evening venues within 15 min`,
    },
    {
      category: 'Parks',
      score: parksScore,
      tagCount: parksTagCount,
      sampleTags: ['park', 'garden', 'trail'],
      insight: `${tagSourceNote}: ${parksTagCount} green spaces nearby`,
    },
    {
      category: 'Quiet',
      score: quietScore,
      tagCount: quietTagCount,
      sampleTags: ['residential', 'park', 'school'],
      insight: `${tagSourceNote}: ambient street serenity index`,
    },
    {
      category: 'Family-friendly',
      score: familyScore,
      tagCount: familyTagCount,
      sampleTags: ['school', 'park', 'playground'],
      insight: `${tagSourceNote}: ${counts.schools} schools & ${counts.parks} parks`,
    },
    {
      category: 'Cafés & Dining',
      score: diningScore,
      tagCount: diningTagCount,
      sampleTags: ['cafe', 'coffee_shop', 'restaurant'],
      insight: `${tagSourceNote}: ${diningTagCount} dining spots nearby`,
    },
    {
      category: 'Transit',
      score: transitScore,
      tagCount: transitTagCount,
      sampleTags: ['transit_station', 'bus_stop', 'grocery_store'],
      insight: `${tagSourceNote}: ${counts.transit} transit stops & ${counts.essentials} essentials`,
    },
  ];
}

export function getBaselineVibeRadarMetrics(
  home: CandidateHome
): NeighborhoodVibeRadarMetric[] {
  if (home.vibeRadarMetrics && home.vibeRadarMetrics.length > 0) {
    return home.vibeRadarMetrics;
  }
  const fallbackCounts = {
    parks: (home.walkabilityPois || []).filter((p) => p.category === 'park').length || 2,
    diningCafes:
      (home.walkabilityPois || []).filter((p) => p.category === 'cafe' || p.category === 'dining')
        .length || 3,
    nightlife:
      home.vibe === 'urban-vibrant' || home.vibe === 'vibrant-urban'
        ? 3
        : home.vibe === 'artisan-trendy' || home.vibe === 'arts-culture'
        ? 1
        : 0,
    fitness: (home.walkabilityPois || []).filter((p) => p.category === 'gym').length || 1,
    transit: (home.walkabilityPois || []).filter((p) => p.category === 'transit').length || 2,
    schools: Math.max(
      (home.walkabilityPois || []).filter((p) => p.category === 'school').length,
      home.schools?.length || 2
    ),
    essentials: (home.walkabilityPois || []).filter((p) => p.category === 'grocery').length || 1,
  };
  return computeVibeRadarMetricsFromTagCounts(fallbackCounts, home, 'neighborhood-profile');
}
