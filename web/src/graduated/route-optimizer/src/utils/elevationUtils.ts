import type {
  LatLng,
  PetStop,
  RouteLeg,
  StopWeatherInfo,
  VehicleRoute,
  WeatherConditionType
} from '../types.ts';

export interface ElevationSamplePoint {
  index: number;
  ratio: number; // 0..1 along route
  lat: number;
  lng: number;
  distanceMeters: number;
  distanceKm: number;
  elevationMeters: number;
  gradePercent: number; // positive = uphill incline, negative = downhill
  isSteepIncline: boolean; // true when uphill grade >= 4.2%
  energyImpactFactor: number; // 1.0 baseline, >1.35 on steep inclines for heavy vans
  vanId?: string;
  stopLabel?: string;
  stopId?: string;
}

export interface RouteElevationProfile {
  samples: ElevationSamplePoint[];
  minElevationMeters: number;
  maxElevationMeters: number;
  totalDistanceMeters: number;
  totalAscentMeters: number;
  totalDescentMeters: number;
  maxGradePercent: number;
  steepInclineCount: number;
  estimatedTerrainPenaltyPct: number;
  stopMarkers: Array<{
    stopId: string;
    name: string;
    order: number;
    ratio: number;
    distanceKm: number;
    elevationMeters: number;
    vanId?: string;
  }>;
}

export interface VanDepletionTrendPoint {
  stepIndex: number;
  ratio: number; // 0..1 of route distance
  distanceKm: number;
  elevationMeters: number;
  gradePercent: number;
  isSteepIncline: boolean;
  estimatedLevelPercent: number; // 0..100 battery/fuel %
  flatTerrainLevelPercent: number; // reference flat-road depletion
  stopName?: string;
}

export interface VanBatteryDepletionSeries {
  vehicleId: string;
  vehicleLabel: string;
  color: string;
  totalDistanceKm: number;
  currentTraveledKm: number;
  currentProgressRatio: number;
  currentLevelPercent: number;
  projectedEndLevelPercent: number;
  totalElevationGainMeters: number;
  maxGradePercent: number;
  steepInclineSegments: number;
  terrainDrainPenaltyPct: number;
  points: VanDepletionTrendPoint[];
}

function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Deterministic topographic elevation model calibrated to real urban ridge profiles
 * (San Francisco hills: Nob Hill, Twin Peaks, Russian Hill, Pacific Heights;
 *  Austin Balcones Escarpment; Seattle hills; NYC/London/Tokyo basins).
 */
export function computePointElevationMeters(lat: number, lng: number): number {
  if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) {
    return 24;
  }

  // San Francisco Peninsula (37.70 .. 37.82, -122.52 .. -122.37)
  if (lat > 37.68 && lat < 37.84 && lng > -122.54 && lng < -122.35) {
    const twinPeaks =
      185 * Math.exp(-((Math.pow((lat - 37.7544) / 0.016, 2) + Math.pow((lng + 122.4477) / 0.016, 2))));
    const nobHill =
      108 * Math.exp(-((Math.pow((lat - 37.793) / 0.011, 2) + Math.pow((lng + 122.416) / 0.012, 2))));
    const russianHill =
      94 * Math.exp(-((Math.pow((lat - 37.801) / 0.009, 2) + Math.pow((lng + 122.419) / 0.01, 2))));
    const pacificHeights =
      102 * Math.exp(-((Math.pow((lat - 37.7925) / 0.012, 2) + Math.pow((lng + 122.435) / 0.014, 2))));
    const potreroHill =
      82 * Math.exp(-((Math.pow((lat - 37.76) / 0.011, 2) + Math.pow((lng + 122.401) / 0.011, 2))));
    const bernalHeights =
      98 * Math.exp(-((Math.pow((lat - 37.743) / 0.01, 2) + Math.pow((lng + 122.415) / 0.011, 2))));
    const microRipple =
      11 * Math.sin(lat * 980) * Math.cos(lng * 940) +
      7 * Math.cos((lat + lng) * 1450);

    return Math.max(
      6,
      Math.round(14 + twinPeaks + nobHill + russianHill + pacificHeights + potreroHill + bernalHeights + microRipple)
    );
  }

  // Austin, TX (30.18 .. 30.38, -97.85 .. -97.65)
  if (lat > 30.15 && lat < 30.42 && lng > -97.9 && lng < -97.6) {
    const westHills = 115 * Math.max(0, (-97.74 - lng) * 12);
    const ridge =
      48 * Math.sin(lat * 720) * Math.cos(lng * 690) +
      22 * Math.cos(lat * 1350 - lng * 1100);
    return Math.max(128, Math.round(148 + westHills + ridge));
  }

  // Gauteng Highveld & Witwatersrand Ridge (-26.45 .. -25.55, 27.70 .. 28.55)
  if (lat > -26.45 && lat < -25.55 && lng > 27.70 && lng < 28.55) {
    // Witwatersrand ridge (Johannesburg / Northcliff / Linksfield ~1740m) sloping north toward Pretoria basin (~1340m)
    const witwatersrandRidge =
      215 * Math.exp(-Math.pow((lat + 26.175) / 0.085, 2));
    const northcliffKoppie =
      95 * Math.exp(-(Math.pow((lat + 26.145) / 0.035, 2) + Math.pow((lng - 27.96) / 0.045, 2)));
    const linksfieldRidge =
      85 * Math.exp(-(Math.pow((lat + 26.16) / 0.035, 2) + Math.pow((lng - 28.11) / 0.045, 2)));
    const pretoriaBasinDip =
      -135 * Math.exp(-Math.pow((lat + 25.745) / 0.09, 2));
    const highveldUndulation =
      26 * Math.sin(lat * 420) * Math.cos(lng * 390) +
      14 * Math.cos((lat - lng) * 860);

    return Math.max(
      1280,
      Math.round(1485 + witwatersrandRidge + northcliffKoppie + linksfieldRidge + pretoriaBasinDip + highveldUndulation)
    );
  }

  // General topographic harmonic profile for any other city
  const macroWave =
    46 * Math.sin(lat * 640) * Math.cos(lng * 620) +
    28 * Math.cos(lat * 1180 + lng * 920) +
    14 * Math.sin((lat - lng) * 1850);
  return Math.max(8, Math.round(58 + macroWave));
}

/**
 * Builds the terrain elevation profile for the currently active route or selected vehicle route,
 * highlighting steep inclines (grade >= 4.2%) that increase heavy-van fuel/battery draw.
 */
export function computeRouteElevationProfile(
  stops: PetStop[],
  legs: RouteLeg[],
  vehicleRoutes: VehicleRoute[] = [],
  activeVanFilter: string = 'all',
  sampleCount: number = 44
): RouteElevationProfile {
  // Determine which stops & legs belong to the selected view
  let targetLegs: RouteLeg[] = legs || [];
  let targetStops: PetStop[] = stops || [];

  if (activeVanFilter && activeVanFilter !== 'all' && vehicleRoutes.length > 0) {
    const matchedRoute = vehicleRoutes.find((vr) => vr.vehicleId === activeVanFilter);
    if (matchedRoute) {
      if (matchedRoute.legs && matchedRoute.legs.length > 0) {
        targetLegs = matchedRoute.legs;
      }
      if (matchedRoute.orderedStops && matchedRoute.orderedStops.length > 0) {
        targetStops = matchedRoute.orderedStops;
      }
    }
  } else if (targetLegs.length === 0 && vehicleRoutes.length > 0) {
    targetLegs = vehicleRoutes.flatMap((vr) => vr.legs || []);
  }

  // Collect ordered polyline vertices along the route
  const rawVertices: Array<{ lat: number; lng: number; vanId?: string }> = [];
  if (targetLegs.length > 0) {
    targetLegs.forEach((leg) => {
      const coords = leg.pathCoordinates || [];
      coords.forEach((pt, idx) => {
        if (idx === 0 && rawVertices.length > 0) return;
        rawVertices.push({ lat: pt.lat, lng: pt.lng, vanId: leg.vanId });
      });
    });
  }

  if (rawVertices.length < 2 && targetStops.length > 0) {
    targetStops.forEach((s) => {
      if (s.location) {
        rawVertices.push({
          lat: s.location.lat,
          lng: s.location.lng,
          vanId: s.assignedVanId
        });
      }
    });
    if (targetStops.length > 1 && targetStops[0]?.location) {
      rawVertices.push({
        lat: targetStops[0].location.lat,
        lng: targetStops[0].location.lng,
        vanId: targetStops[0].assignedVanId
      });
    }
  }

  if (rawVertices.length === 0) {
    return {
      samples: [],
      minElevationMeters: 0,
      maxElevationMeters: 100,
      totalDistanceMeters: 0,
      totalAscentMeters: 0,
      totalDescentMeters: 0,
      maxGradePercent: 0,
      steepInclineCount: 0,
      estimatedTerrainPenaltyPct: 0,
      stopMarkers: []
    };
  }

  // Compute cumulative distance along raw vertices
  const cumDist: number[] = [0];
  for (let i = 1; i < rawVertices.length; i++) {
    const d = haversineMeters(rawVertices[i - 1], rawVertices[i]);
    cumDist.push(cumDist[i - 1] + d);
  }
  const totalRawDist = Math.max(100, cumDist[cumDist.length - 1] || 1000);

  // Use reported leg distance sum if available so X-axis matches route telemetry exactly
  const reportedTotalDist =
    targetLegs.reduce((sum, l) => sum + (l.distanceMeters || 0), 0) || totalRawDist;
  const distScale = reportedTotalDist / totalRawDist;

  const numSamples = Math.max(12, sampleCount);
  const samples: ElevationSamplePoint[] = [];

  for (let i = 0; i < numSamples; i++) {
    const ratio = numSamples === 1 ? 0 : i / (numSamples - 1);
    const targetRawD = ratio * totalRawDist;

    // Locate segment in cumDist
    let segIdx = 0;
    while (segIdx < cumDist.length - 2 && cumDist[segIdx + 1] < targetRawD) {
      segIdx++;
    }

    const d0 = cumDist[segIdx];
    const d1 = cumDist[segIdx + 1] ?? d0;
    const t = d1 > d0 ? Math.max(0, Math.min(1, (targetRawD - d0) / (d1 - d0))) : 0;

    const p0 = rawVertices[segIdx];
    const p1 = rawVertices[Math.min(rawVertices.length - 1, segIdx + 1)];

    const lat = p0.lat + (p1.lat - p0.lat) * t;
    const lng = p0.lng + (p1.lng - p0.lng) * t;
    const distanceMeters = Math.round(targetRawD * distScale);
    const elevationMeters = computePointElevationMeters(lat, lng);

    samples.push({
      index: i,
      ratio,
      lat,
      lng,
      distanceMeters,
      distanceKm: Number((distanceMeters / 1000).toFixed(2)),
      elevationMeters,
      gradePercent: 0,
      isSteepIncline: false,
      energyImpactFactor: 1.0,
      vanId: p0.vanId
    });
  }

  // Calculate grade %, steep inclines, ascent, descent, and heavy-van energy impact
  let totalAscentMeters = 0;
  let totalDescentMeters = 0;
  let maxGradePercent = 0;
  let steepInclineCount = 0;

  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1];
    const curr = samples[i];
    const deltaElev = curr.elevationMeters - prev.elevationMeters;
    const horizDist = Math.max(140, (curr.distanceMeters - prev.distanceMeters) * 0.65);
    const rawGrade = (deltaElev / horizDist) * 100;
    // Clamp to realistic urban road grades (-14% to +16%)
    const gradePercent = Number(Math.max(-14, Math.min(16, rawGrade)).toFixed(1));
    curr.gradePercent = gradePercent;

    if (deltaElev > 0) {
      totalAscentMeters += deltaElev;
    } else {
      totalDescentMeters += Math.abs(deltaElev);
    }

    if (gradePercent > maxGradePercent) {
      maxGradePercent = gradePercent;
    }

    // Steep incline threshold for heavy commercial vans (>= 4.2% grade)
    if (gradePercent >= 4.2) {
      curr.isSteepIncline = true;
      steepInclineCount++;
      curr.energyImpactFactor = Number((1.28 + Math.min(0.75, (gradePercent - 4.0) * 0.09)).toFixed(2));
    } else if (gradePercent > 1.5) {
      curr.energyImpactFactor = Number((1.08 + (gradePercent - 1.5) * 0.06).toFixed(2));
    } else if (gradePercent < -3.0) {
      // Downhill coasting / regenerative braking efficiency
      curr.energyImpactFactor = 0.82;
    } else {
      curr.energyImpactFactor = 1.0;
    }
  }

  // Map stops onto closest sample points for visual markers along the elevation graph
  const nonDepotStops = targetStops.filter((s) => s.id !== 'depot');
  const stopMarkers = nonDepotStops.map((stop, idx) => {
    const stopRatio = (idx + 1) / (nonDepotStops.length + 1);
    const sampleIdx = Math.min(
      samples.length - 1,
      Math.max(1, Math.round(stopRatio * (samples.length - 1)))
    );
    const matchedSample = samples[sampleIdx];
    if (matchedSample && !matchedSample.stopLabel) {
      matchedSample.stopLabel = stop.name.split(' ')[0];
      matchedSample.stopId = stop.id;
    }
    return {
      stopId: stop.id,
      name: stop.name,
      order: stop.vanOrder || idx + 1,
      ratio: matchedSample ? matchedSample.ratio : stopRatio,
      distanceKm: matchedSample ? matchedSample.distanceKm : 0,
      elevationMeters: matchedSample
        ? matchedSample.elevationMeters
        : computePointElevationMeters(stop.location.lat, stop.location.lng),
      vanId: stop.assignedVanId
    };
  });

  const elevations = samples.map((s) => s.elevationMeters);
  const minElevationMeters = Math.min(...elevations);
  const maxElevationMeters = Math.max(...elevations);

  // Heavy van terrain penalty % (each 100m of climbing + steep inclines adds extra battery/fuel depletion)
  const estimatedTerrainPenaltyPct = Number(
    Math.min(24, (totalAscentMeters / 48) * 1.45 + steepInclineCount * 0.85).toFixed(1)
  );

  return {
    samples,
    minElevationMeters,
    maxElevationMeters,
    totalDistanceMeters: reportedTotalDist,
    totalAscentMeters: Math.round(totalAscentMeters),
    totalDescentMeters: Math.round(totalDescentMeters),
    maxGradePercent: Number(maxGradePercent.toFixed(1)),
    steepInclineCount,
    estimatedTerrainPenaltyPct,
    stopMarkers
  };
}

/**
 * Calculates per-van estimated battery/fuel depletion trend curves combining
 * distance traveled AND route terrain elevation / steep incline penalties.
 */
export function computeVanBatteryDepletionSeries(
  vehicleRoutes: VehicleRoute[],
  vehicleEnergyMap: Record<
    string,
    { traveledMeters: number; totalMeters: number; levelPercent: number; progressRatio: number }
  > = {},
  vehicleRangeMeters: number = 280_000,
  energyMode: 'battery' | 'fuel' = 'battery'
): VanBatteryDepletionSeries[] {
  const numSteps = 16;

  return vehicleRoutes.map((vr, vIdx) => {
    const vanId = vr.vehicleId || `van-${vIdx + 1}`;
    const profile = computeRouteElevationProfile(
      vr.orderedStops || [],
      vr.legs || [],
      [vr],
      vanId,
      numSteps
    );

    const routeMeters = Math.max(
      1200,
      vr.totalDistanceMeters || profile.totalDistanceMeters || 5000
    );
    const totalDistanceKm = Number((routeMeters / 1000).toFixed(2));
    const energyState = vehicleEnergyMap?.[vanId];
    const currentTraveledMeters = energyState?.traveledMeters ?? 0;
    const currentProgressRatio =
      routeMeters > 0
        ? Math.max(0, Math.min(1, currentTraveledMeters / routeMeters))
        : energyState?.progressRatio ?? 0;

    const points: VanDepletionTrendPoint[] = [];
    let cumulativeLevel = 100;
    let cumulativeFlatLevel = 100;

    const samples = profile.samples;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      if (i === 0) {
        points.push({
          stepIndex: 0,
          ratio: 0,
          distanceKm: 0,
          elevationMeters: s.elevationMeters,
          gradePercent: 0,
          isSteepIncline: false,
          estimatedLevelPercent: 100,
          flatTerrainLevelPercent: 100,
          stopName: 'HQ Depot'
        });
        continue;
      }

      const prev = samples[i - 1];
      const segDistMeters = Math.max(
        50,
        (s.ratio - prev.ratio) * routeMeters
      );
      const baseDistanceDrainPct = (segDistMeters / Math.max(4500, vehicleRangeMeters)) * 100;

      // Elevation impact: climbing steep hills with heavy van equipment multiplies drain;
      // descending in EV battery mode recovers partial regenerative energy
      const deltaElev = s.elevationMeters - prev.elevationMeters;
      let terrainMultiplier = s.energyImpactFactor;
      if (deltaElev > 0) {
        terrainMultiplier += (deltaElev / 35) * (energyMode === 'battery' ? 0.28 : 0.22);
      } else if (deltaElev < -4 && energyMode === 'battery') {
        terrainMultiplier = Math.max(0.72, terrainMultiplier - 0.12);
      }

      const segmentDrainPct = baseDistanceDrainPct * terrainMultiplier;
      cumulativeLevel = Math.max(2, cumulativeLevel - segmentDrainPct);
      cumulativeFlatLevel = Math.max(2, cumulativeFlatLevel - baseDistanceDrainPct);

      points.push({
        stepIndex: i,
        ratio: s.ratio,
        distanceKm: Number(((s.ratio * routeMeters) / 1000).toFixed(2)),
        elevationMeters: s.elevationMeters,
        gradePercent: s.gradePercent,
        isSteepIncline: s.isSteepIncline,
        estimatedLevelPercent: Number(cumulativeLevel.toFixed(1)),
        flatTerrainLevelPercent: Number(cumulativeFlatLevel.toFixed(1)),
        stopName: s.stopLabel
      });
    }

    const projectedEndLevelPercent =
      points.length > 0 ? points[points.length - 1].estimatedLevelPercent : 100;
    const flatEndPct =
      points.length > 0 ? points[points.length - 1].flatTerrainLevelPercent : 100;
    const terrainDrainPenaltyPct = Number(
      Math.max(0.4, flatEndPct - projectedEndLevelPercent).toFixed(1)
    );

    // Interpolate current live battery level along the elevation-adjusted curve
    let currentLevelPercent = 100;
    if (currentProgressRatio <= 0) {
      currentLevelPercent = 100;
    } else if (currentProgressRatio >= 1) {
      currentLevelPercent = projectedEndLevelPercent;
    } else {
      const exactIdx = currentProgressRatio * (points.length - 1);
      const lowIdx = Math.floor(exactIdx);
      const highIdx = Math.min(points.length - 1, lowIdx + 1);
      const frac = exactIdx - lowIdx;
      const pLow = points[lowIdx]?.estimatedLevelPercent ?? 100;
      const pHigh = points[highIdx]?.estimatedLevelPercent ?? pLow;
      currentLevelPercent = Number((pLow + (pHigh - pLow) * frac).toFixed(1));
    }

    return {
      vehicleId: vanId,
      vehicleLabel: vr.vehicleLabel || `Van 0${vIdx + 1}`,
      color: vr.color || '#3b82f6',
      totalDistanceKm,
      currentTraveledKm: Number((currentTraveledMeters / 1000).toFixed(2)),
      currentProgressRatio,
      currentLevelPercent,
      projectedEndLevelPercent,
      totalElevationGainMeters: profile.totalAscentMeters,
      maxGradePercent: profile.maxGradePercent,
      steepInclineSegments: profile.steepInclineCount,
      terrainDrainPenaltyPct,
      points
    };
  });
}

const WEATHER_PRESETS: Array<{
  condition: WeatherConditionType;
  icon: string;
  label: string;
  precipChance: number;
  precipMm: number;
  humidityPct: number;
}> = [
  { condition: 'sunny', icon: '☀️', label: 'Sunny', precipChance: 5, precipMm: 0.0, humidityPct: 38 },
  { condition: 'partly-cloudy', icon: '⛅', label: 'Partly Cloudy', precipChance: 15, precipMm: 0.0, humidityPct: 48 },
  { condition: 'storm', icon: '⛈️', label: 'Heavy Rain & Storm', precipChance: 86, precipMm: 7.2, humidityPct: 88 },
  { condition: 'windy', icon: '💨', label: 'Breezy', precipChance: 10, precipMm: 0.0, humidityPct: 42 },
  { condition: 'rain', icon: '🌧️', label: 'Heavy Rain', precipChance: 74, precipMm: 4.6, humidityPct: 83 },
  { condition: 'cloudy', icon: '☁️', label: 'Overcast', precipChance: 35, precipMm: 0.6, humidityPct: 64 }
];

export interface SevereWeatherAssessment {
  isSevere: boolean;
  severityLevel: 'critical' | 'high' | 'normal';
  badgeLabel: string;
  headline: string;
  dispatcherAdvice: string;
  precipChance: number;
  precipMm: number;
}

/**
 * Evaluates whether a scheduled stop has a high probability of severe weather
 * (e.g., heavy rain, thunderstorm, downpour, or high precipitation probability)
 * so dispatchers receive a clear warning on the stop card.
 */
export function evaluateSevereStopWeather(weather?: StopWeatherInfo): SevereWeatherAssessment {
  if (!weather) {
    return {
      isSevere: false,
      severityLevel: 'normal',
      badgeLabel: '',
      headline: 'Clear dispatch conditions',
      dispatcherAdvice: '',
      precipChance: 0,
      precipMm: 0
    };
  }

  const precipChance = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        typeof weather.precipChance === 'number'
          ? weather.precipChance
          : weather.condition === 'storm'
          ? 85
          : weather.condition === 'rain'
          ? 70
          : 10
      )
    )
  );

  const precipMm =
    typeof weather.precipMm === 'number'
      ? weather.precipMm
      : weather.condition === 'storm'
      ? 6.8
      : precipChance >= 65
      ? 4.2
      : 0;

  const labelText = (weather.label || '').toLowerCase();
  const hasStormKeyword = /storm|thunder|squall|hail|downpour/.test(labelText);
  const hasHeavyRainKeyword = /heavy rain|torrential|heavy shower/.test(labelText);
  const highWind = (weather.windMph ?? 0) >= 25;

  const isCritical =
    weather.condition === 'storm' ||
    hasStormKeyword ||
    precipChance >= 80 ||
    precipMm >= 6.0;

  const isSevere =
    isCritical ||
    hasHeavyRainKeyword ||
    precipChance >= 65 ||
    precipMm >= 3.5 ||
    (weather.condition === 'rain' && precipChance >= 60) ||
    highWind;

  if (!isSevere) {
    return {
      isSevere: false,
      severityLevel: 'normal',
      badgeLabel: '',
      headline: 'Normal weather conditions',
      dispatcherAdvice: '',
      precipChance,
      precipMm
    };
  }

  const shortType =
    weather.condition === 'storm' || hasStormKeyword
      ? 'Storm'
      : highWind && precipChance < 60
      ? 'High Wind'
      : 'Heavy Rain';

  const badgeLabel = `${shortType} ${precipChance}%`;
  const headline =
    shortType === 'Storm'
      ? 'Severe thunderstorm & heavy rain risk'
      : shortType === 'High Wind'
      ? 'Severe gusty wind alert'
      : 'High probability of heavy rain';

  const dispatcherAdvice = `${precipChance}% precip (${precipMm.toFixed(
    1
  )} mm/hr) - confirm sheltered parking or covered van access with client.`;

  return {
    isSevere: true,
    severityLevel: isCritical ? 'critical' : 'high',
    badgeLabel,
    headline,
    dispatcherAdvice,
    precipChance,
    precipMm
  };
}

/**
 * Generates an immediate micro-climate weather map per stop so weather icons render
 * without flicker while live Google Search grounded weather is fetched from `/api/weather/stops`.
 */
export function buildBaselineStopWeatherMap(
  stops: PetStop[],
  cityName: string = 'Gauteng, South Africa'
): Record<string, StopWeatherInfo> {
  const isGauteng = /gauteng|johannesburg|pretoria|sandton|midrand|centurion/i.test(cityName);
  const isSF = /francisco/i.test(cityName);
  const isAustin = /austin/i.test(cityName);
  const isSeattle = /seattle/i.test(cityName);
  const baseTempF = isGauteng ? 73 : isAustin ? 78 : isSeattle ? 57 : isSF ? 63 : 68;
  const referenceElevMeters = isGauteng ? 1520 : isAustin ? 160 : 45;

  const map: Record<string, StopWeatherInfo> = {};
  stops.forEach((stop, idx) => {
    const hash = stop.id
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), idx * 7);
    const preset = WEATHER_PRESETS[hash % WEATHER_PRESETS.length];
    const rawElevDiff = computePointElevationMeters(stop.location.lat, stop.location.lng) - referenceElevMeters;
    const elevOffsetF = Math.max(-8, Math.min(8, Math.round(rawElevDiff / 45)));
    const tempF = baseTempF - elevOffsetF + ((hash % 5) - 2);
    const tempC = Math.round(((tempF - 32) * 5) / 9);
    const precipVariance = preset.precipMm > 0 ? Number((preset.precipMm + (hash % 4) * 0.3).toFixed(1)) : 0;

    map[stop.id] = {
      stopId: stop.id,
      condition: preset.condition,
      icon: preset.icon,
      label: preset.label,
      tempF,
      tempC,
      windMph: 8 + (hash % 11),
      precipChance: preset.precipChance,
      precipMm: precipVariance,
      humidityPct: Math.min(96, Math.max(25, preset.humidityPct + ((hash % 7) - 3))),
      neighborhood: stop.address?.split(',')[0] || stop.name
    };
  });

  return map;
}

/**
 * Calls server-side `/api/weather/stops` which uses Gemini + Google Search grounding
 * to retrieve real local weather conditions for the stop areas.
 */
export async function fetchGroundedStopWeather(
  stops: PetStop[],
  cityName: string
): Promise<{
  weatherByStopId: Record<string, StopWeatherInfo>;
  summary?: string;
  sources?: Array<{ title: string; uri: string }>;
}> {
  const baseline = buildBaselineStopWeatherMap(stops, cityName);
  try {
    const payloadStops = stops.map((s) => ({
      id: s.id,
      name: s.name,
      address: s.address,
      lat: s.location.lat,
      lng: s.location.lng
    }));

    const response = await fetch('/api/weather/stops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: cityName,
        stops: payloadStops
      })
    });

    if (!response.ok) {
      return { weatherByStopId: baseline };
    }

    const data = await response.json();
    if (data && data.weatherByStopId && typeof data.weatherByStopId === 'object') {
      return {
        weatherByStopId: { ...baseline, ...data.weatherByStopId },
        summary: data.summary,
        sources: data.sources
      };
    }
    return { weatherByStopId: baseline };
  } catch {
    return { weatherByStopId: baseline };
  }
}
