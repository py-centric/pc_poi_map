import type { CandidateHome, SolarPotentialProfile } from '../types.ts';

/**
 * Computes a deterministic Solar Potential profile for a CandidateHome.
 * [INV-ZAR-CENTS] Annual savings are represented in bigint minor units (cents).
 */
export function computeSolarPotential(home: CandidateHome): SolarPotentialProfile {
  const seedRaw = `${home.id}-${home.lat.toFixed(4)}-${home.lng.toFixed(4)}`;
  let hash = 0;
  for (let i = 0; i < seedRaw.length; i++) {
    hash = (hash * 31 + seedRaw.charCodeAt(i)) | 0;
  }
  const unit = (offset: number) => {
    const x = Math.sin((Math.abs(hash) + offset * 97) * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  const absLat = Math.abs(home.lat || 37.77);
  const cityKey = `${home.cityId || ''} ${home.cityName || ''} ${home.address || ''}`.toLowerCase();
  const isSouthAfrica =
    home.formattedPrice.trim().startsWith('R ') ||
    /^R\d/.test(home.formattedPrice.trim()) ||
    /(cape town|johannesburg|sandton|pretoria|durban|umhlanga|south africa|za)/i.test(cityKey);

  let basePeakSunHours = 5.4 - Math.max(0, absLat - 25) * 0.052;
  if (
    /(austin|phoenix|san diego|los angeles|miami|denver|san jose|san francisco|sf|bay area|sydney|cape town|johannesburg|durban|pretoria)/i.test(
      cityKey
    )
  ) {
    basePeakSunHours += 0.55;
  } else if (/(seattle|london|portland|vancouver|dublin|amsterdam|berlin)/i.test(cityKey)) {
    basePeakSunHours -= 0.72;
  } else if (/(new york|boston|chicago|toronto|tokyo|paris)/i.test(cityKey)) {
    basePeakSunHours -= 0.15;
  }

  const regionalPeakSunHours = Number(
    Math.max(3.1, Math.min(6.4, basePeakSunHours + (unit(1) - 0.5) * 0.45)).toFixed(1)
  );
  const annualSunshineHours = Math.round(regionalPeakSunHours * 515 + unit(2) * 140);

  const isSouthernHemisphere = home.lat < 0;
  const isFlatStyle = home.propertyType === 'Modern Loft' || home.propertyType === 'Condominium';

  const orientations: Array<{
    label: SolarPotentialProfile['roofOrientation'];
    azimuthNorth: number;
    efficiency: number;
    pitch: number;
  }> = isFlatStyle
    ? [
        { label: 'Flat Roof Array', azimuthNorth: 180, efficiency: 0.94, pitch: 12 },
        { label: 'South-Facing', azimuthNorth: 182, efficiency: 0.98, pitch: 18 },
        { label: 'Southwest-Facing', azimuthNorth: 214, efficiency: 0.93, pitch: 16 },
        { label: 'Southeast-Facing', azimuthNorth: 148, efficiency: 0.91, pitch: 16 },
      ]
    : [
        { label: 'South-Facing', azimuthNorth: 180, efficiency: 1.0, pitch: 26 },
        { label: 'Southwest-Facing', azimuthNorth: 216, efficiency: 0.94, pitch: 24 },
        { label: 'Southeast-Facing', azimuthNorth: 146, efficiency: 0.92, pitch: 25 },
        { label: 'East-West Split', azimuthNorth: 262, efficiency: 0.84, pitch: 28 },
      ];

  const pickedIdx = Math.floor(unit(3) * orientations.length);
  const picked = orientations[pickedIdx];
  const roofAzimuthDeg = isSouthernHemisphere
    ? (picked.azimuthNorth + 180) % 360
    : picked.azimuthNorth;
  const roofPitchDeg = Math.round(picked.pitch + (unit(4) - 0.5) * 6);

  let shadingMultiplier = 0.95;
  let shadingFactor: SolarPotentialProfile['shadingFactor'] = 'Minimal Shade';

  if (home.vibe === 'leafy-suburban' || home.vibe === 'quiet-scenic') {
    shadingMultiplier = 0.89;
    shadingFactor = 'Light Tree Canopy';
  } else if (
    (home.vibe === 'urban-vibrant' ||
      home.vibe === 'vibrant-urban' ||
      home.vibe === 'transit-connected') &&
    (home.propertyType === 'Condominium' || home.propertyType === 'Modern Loft')
  ) {
    shadingMultiplier = 0.86;
    shadingFactor = 'Partial Urban Shade';
  } else if (unit(5) > 0.68) {
    shadingMultiplier = 0.91;
    shadingFactor = 'Light Tree Canopy';
  }

  const sunIndex = Math.min(1, Math.max(0.45, (regionalPeakSunHours - 2.6) / 3.6));
  const rawScore = (sunIndex * 0.54 + picked.efficiency * 0.32 + shadingMultiplier * 0.14) * 100;
  const score = Math.max(46, Math.min(98, Math.round(rawScore)));

  const tier: SolarPotentialProfile['tier'] =
    score >= 86
      ? 'Peak Solar'
      : score >= 74
      ? 'High Solar'
      : score >= 62
      ? 'Moderate Solar'
      : 'Filtered Sun';

  const usableSystemKw =
    home.propertyType === 'Single Family' || home.propertyType === 'Victorian'
      ? Math.max(4.5, Math.min(9.5, (home.sqft / 320) * 0.85))
      : Math.max(3.0, Math.min(6.2, (home.sqft / 360) * 0.72));

  const performanceRatio = 0.8 * picked.efficiency * shadingMultiplier;
  const estimatedAnnualKwh = Math.round(usableSystemKw * regionalPeakSunHours * 365 * performanceRatio);

  // Tariff in integer minor units (cents per kWh): 320 ZAR cents/kWh vs 21 USD cents/kWh
  const tariffCentsPerKwh = isSouthAfrica ? 320n : 21n;
  const estimatedAnnualSavingsCents = BigInt(estimatedAnnualKwh) * tariffCentsPerKwh;
  const currencyCode = isSouthAfrica ? 'ZAR' : 'USD';
  const co2OffsetKgPerYear = Math.round(estimatedAnnualKwh * 0.39);

  const summary =
    tier === 'Peak Solar'
      ? `${picked.label} roof (${roofPitchDeg} deg pitch) captures ${regionalPeakSunHours} peak sun hrs/day with ${shadingFactor.toLowerCase()} - ideal for high-yield rooftop solar.`
      : tier === 'High Solar'
      ? `Strong ${regionalPeakSunHours} peak sun hrs/day exposure paired with ${picked.label.toLowerCase()} orientation delivers dependable year-round generation.`
      : `${picked.label} exposure with ${shadingFactor.toLowerCase()} yields steady daytime solar output (~${estimatedAnnualKwh.toLocaleString()} kWh/yr).`;

  return {
    score,
    tier,
    roofOrientation: picked.label,
    roofAzimuthDeg,
    roofPitchDeg,
    regionalPeakSunHours,
    annualSunshineHours,
    estimatedAnnualKwh,
    estimatedAnnualSavingsCents,
    currencyCode,
    co2OffsetKgPerYear,
    shadingFactor,
    summary,
  };
}
