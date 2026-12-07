export type VibeType =
  | 'artisan-trendy'
  | 'quiet-residential'
  | 'family-friendly'
  | 'tech-modern'
  | 'historic-victorian'
  | 'coastal-scenic'
  | 'urban-vibrant'
  | 'vibrant-urban'
  | 'arts-culture'
  | 'leafy-suburban'
  | 'artisan-foodie'
  | 'transit-connected'
  | 'quiet-scenic'
  | 'historic-charming';

export type NeighborhoodVibe = VibeType;
export type CommuteMode = 'transit' | 'drive' | 'bike' | 'walk';

export interface WalkabilityPoi {
  id: string;
  name: string;
  category: 'cafe' | 'school' | 'park' | 'transit' | 'grocery' | 'dining' | 'gym';
  lat: number;
  lng: number;
  altitude?: number;
  walkMinutes: number;
  distanceMeters: number;
  description: string;
  placeId?: string;
  rating?: number;
  iconName?: string;
}

export interface NearbySchool {
  name: string;
  type: 'Elementary' | 'Middle' | 'High' | 'Private' | 'K-8';
  rating: number;
  distanceWalkMins: number;
  district: string;
  highlights: string[];
  placeId?: string;
}

export interface CommuteLeg {
  destinationName: string;
  workplaceLabel: string;
  durationMins: number;
  distanceKm: number;
  mode: CommuteMode;
  routeSummary: string;
  rushHourEstimateMins: number;
}

export interface DualCommute {
  partner1: CommuteLeg;
  partner2: CommuteLeg;
  combinedAverageMins: number;
  comparisonVsCurrentMins: number;
  savingsSummary: string;
}

export interface RealtorTourStop {
  id: string;
  title: string;
  subtitle: string;
  category: 'Home Base' | 'Top School' | 'Artisan Hub' | 'Transit Link' | 'Nature & Park' | 'Dining & Vibe';
  lat: number;
  lng: number;
  altitude: number;
  camRange: number;
  camTilt: number;
  camHeading: number;
  camAltitude?: number;
  walkMinutesFromHome: number;
  realtorPitch: string;
  highlights: string[];
  placeId?: string;
  icon: string;
}

export interface RealtorProfile {
  name: string;
  title: string;
  agency: string;
  avatar: string;
  quote: string;
  tourHeadline: string;
  tourStops: RealtorTourStop[];
}

export interface NeighborhoodVibeRadarMetric {
  category: 'Nightlife' | 'Parks' | 'Quiet' | 'Family-friendly' | 'Cafés & Dining' | 'Transit';
  score: number;
  tagCount: number;
  sampleTags: string[];
  insight: string;
}

export interface PeakModeCommuteItem {
  mode: 'drive' | 'transit' | 'bike';
  label: 'Driving' | 'Public Transit' | 'Biking';
  offPeakMins: number;
  peakHoursMins: number;
  peakSurgeMins: number;
  currentHomePeakMins?: number;
  distanceKm: number;
  routeSummary: string;
}

export interface PeakCommuteBreakdown {
  destinationLabel: string;
  peakWindow: string;
  driving: PeakModeCommuteItem;
  publicTransit: PeakModeCommuteItem;
  biking: PeakModeCommuteItem;
}

/**
 * [INV-ZAR-CENTS] All monetary fields strictly use bigint integer minor units (cents).
 */
export interface MedianPriceTrendPoint {
  month: string;
  medianPriceCents: bigint;
  formattedPrice: string;
  changePctVsStart: number;
}

export type ClimateRiskLevel = 'Low' | 'Moderate' | 'Elevated' | 'High';

export interface ClimateRiskDimension {
  level: string;
  score?: number;
  detail: string;
}

export interface ClimateResiliencyProfile {
  neighborhood: string;
  cityName: string;
  resilienceScore: number;
  resilienceTier: 'High' | 'Moderate' | 'Elevated Risk';
  floodRisk: {
    level: ClimateRiskLevel;
    score: number;
    detail: string;
    riverDischargeM3s?: number;
  };
  fireRisk: {
    level: ClimateRiskLevel;
    score: number;
    detail: string;
    fireWeatherIndex?: number;
  };
  airQuality: {
    level: string;
    usAqi?: number;
    pm25?: number;
    detail: string;
  };
  heatIndex: {
    level: string;
    maxTempC?: number;
    detail: string;
  };
  summary: string;
  source: 'open-meteo-environmental-api' | 'environmental-baseline';
  sourceLabel: string;
  sources?: Array<{ title: string; uri: string }>;
  fetchedAt?: string;
}

export interface SolarPotentialProfile {
  score: number;
  tier: 'Peak Solar' | 'High Solar' | 'Moderate Solar' | 'Filtered Sun';
  roofOrientation:
    | 'South-Facing'
    | 'Southwest-Facing'
    | 'Southeast-Facing'
    | 'East-West Split'
    | 'Flat Roof Array';
  roofAzimuthDeg: number;
  roofPitchDeg: number;
  regionalPeakSunHours: number;
  annualSunshineHours: number;
  estimatedAnnualKwh: number;
  estimatedAnnualSavingsCents: bigint;
  currencyCode: string;
  co2OffsetKgPerYear: number;
  shadingFactor: 'Minimal Shade' | 'Light Tree Canopy' | 'Partial Urban Shade';
  summary: string;
}

/**
 * [INV-ZAR-CENTS] Mortgage calculations strictly use bigint minor units (cents)
 * and integer basis points (bps) for rates/down-payment percentages.
 */
export interface MortgageEstimateProfile {
  propertyPriceCents: bigint;
  currencyCode: string;
  currencySymbol: string;
  downPaymentBps: number;
  downPaymentAmountCents: bigint;
  loanAmountCents: bigint;
  interestRateBps: number;
  loanTermYears: 15 | 30;
  monthlyPrincipalAndInterestCents: bigint;
  monthlyPropertyTaxCents: bigint;
  monthlyHomeInsuranceCents: bigint;
  monthlyHoaCents: bigint;
  monthlyPmiCents: bigint;
  totalMonthlyPaymentCents: bigint;
}

export interface WalkabilityGeoCoordinate {
  lat: number;
  lng: number;
}

export interface WalkabilityRadiusGeoBoundary {
  id: string;
  radiusMeters: number;
  walkMinutes: number;
  areaSqKm: number;
  center: WalkabilityGeoCoordinate;
  polygonCoordinates: WalkabilityGeoCoordinate[];
  geoJson: {
    type: 'Feature';
    properties: {
      mode: 'polygon';
      walkMinutes: number;
      radiusMeters: number;
      neighborhood: string;
    };
    geometry: {
      type: 'Polygon';
      coordinates: [number, number][][];
    };
  };
}

export interface VibeSearchWeights {
  nightlifeVsQuiet: number;
  parksAndNature: number;
  familyFriendly: number;
  cafesAndDining: number;
  transitAccess: number;
}

export interface PropertyPriceTrend {
  sixMonthChangePct: number;
  direction: 'up' | 'down' | 'flat';
  currencyCode: string;
  currencySymbol: string;
  currentMedianPriceCents: bigint;
  formattedCurrentMedian: string;
  points: MedianPriceTrendPoint[];
  source: 'places-market-service' | 'neighborhood-market-index';
}

export interface CandidateHome {
  id: string;
  title: string;
  address: string;
  neighborhood: string;
  cityId: string;
  cityName: string;
  priceCents: bigint;
  formattedPrice: string;
  beds: number;
  baths: number;
  sqft: number;
  propertyType: 'Single Family' | 'Townhome' | 'Condominium' | 'Victorian' | 'Modern Loft';
  yearBuilt: number;
  heroImage: string;
  galleryImages: string[];

  lat: number;
  lng: number;
  altitude: number;
  camRange: number;
  camTilt: number;
  camHeading: number;

  matchScore: number;
  vibe: VibeType;
  vibeLabel: string;
  vibeTags: string[];
  vibeDescription: string;
  vibeRadarMetrics?: NeighborhoodVibeRadarMetric[];

  medianPriceTrends?: PropertyPriceTrend;

  schoolScore: number;
  schoolSummary: string;
  schools: NearbySchool[];

  dualCommute: DualCommute;
  peakCommuteBreakdown?: PeakCommuteBreakdown;

  walkScore: number;
  fifteenMinRadiusMeters: number;
  'walkability-radius'?: WalkabilityRadiusGeoBoundary;
  walkabilityHighlights: string[];
  walkabilityPois: WalkabilityPoi[];

  climateResiliency?: ClimateResiliencyProfile;
  solarPotential?: SolarPotentialProfile;
  mortgageEstimate?: MortgageEstimateProfile;

  amenities?: string[];
  safetyScore?: number;
  realtor: RealtorProfile;
}

export interface CurrentHomeLocation {
  address: string;
  neighborhood: string;
  lat: number;
  lng: number;
  cityId: string;
}

export interface WorkplaceLocation {
  name: string;
  address: string;
  lat: number;
  lng: number;
  preferredMode: CommuteMode;
}

export interface BuyerPreferences {
  currentHome: CurrentHomeLocation;
  partner1Work: WorkplaceLocation;
  partner2Work: WorkplaceLocation;
  schoolDestination?: WorkplaceLocation;
  mustHaveAmenities?: string[];
  maxCoffeeWalkMinutes?: 5 | 10 | 15;
  minSafetyScore?: number;
  targetVibes: VibeType[];
  minSchoolScore: number;
  maxCommuteMinutes: number;
  minBeds: number;
  maxBudgetCents: bigint;
  priorityWeights: {
    vibe: number;
    schools: number;
    commute: number;
    walkability: number;
  };
  vibeSearchWeights?: VibeSearchWeights;
}

export interface CityMetro {
  id: string;
  name: string;
  stateCountry: string;
  flag: string;
  tagline: string;
  center: { lat: number; lng: number; altitude: number };
  defaultRange: number;
  defaultTilt: number;
  defaultHeading: number;
  defaultWorkplaces: {
    partner1: WorkplaceLocation;
    partner2: WorkplaceLocation;
  };
  defaultCurrentHome: CurrentHomeLocation;
}

export interface EnclaveConfig {
  name: string;
  subLoc: string;
  exactLat: number;
  exactLng: number;
  street: string;
  title: string;
  priceCents: bigint;
  beds: number;
  baths: number;
  sqft: number;
  type: 'Condominium' | 'Single Family' | 'Townhome' | 'Victorian' | 'Modern Loft';
  vibe: VibeType;
  vibeLabel: string;
  vibeTags: string[];
  vibeDesc: string;
  school: {
    name: string;
    type: 'Elementary' | 'Middle' | 'High' | 'Private' | 'K-8';
    rating: number;
    distanceWalkMins: number;
    district: string;
    highlights: string[];
    lat: number;
    lng: number;
    address: string;
  };
  transit: {
    name: string;
    lat: number;
    lng: number;
    walkMins: number;
    address: string;
  };
  pois: {
    name: string;
    category: 'transit' | 'school' | 'cafe' | 'park' | 'grocery';
    lat: number;
    lng: number;
    walkMinutes: number;
    distanceMeters: number;
    description: string;
    rating: number;
  }[];
  realtor: {
    name: string;
    agency: string;
    quote: string;
  };
  hero: string;
  gallery: string[];
}

/**
 * Serializes bigint minor-unit values safely as decimal strings without precision loss.
 */
export function stringifyBigIntMoney<T>(value: T): string {
  return JSON.stringify(value, (_key, v) => (typeof v === 'bigint' ? v.toString() : v));
}

/**
 * Parses a decimal string or integer into bigint minor units (cents).
 */
export function parseMinorUnits(raw: string | bigint | number): bigint {
  if (typeof raw === 'bigint') return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.trim();
    if (!/^-?\d+$/.test(cleaned)) {
      throw new Error(`Invalid minor-unit integer string: "${raw}"`);
    }
    return BigInt(cleaned);
  }
  if (!Number.isInteger(raw)) {
    throw new Error(`Expected integer minor-unit number, received non-integer: ${raw}`);
  }
  return BigInt(raw);
}
