/**
 * Types for Route Optimizer - Multi-Industry Fleet & Route Planner
 * [INV-ZAR-CENTS] All monetary fields strictly use bigint integer minor units (cents).
 */

export interface LatLng {
  lat: number;
  lng: number;
  altitude?: number;
}

export type Species = 'dog' | 'cat' | 'bunny' | 'alpaca' | 'capybara';

export type UrgencyLevel = 'critical' | 'high' | 'standard';

export type StopPriority = 'High' | 'Medium' | 'Low';

export type ServiceTypeColorConfig = Record<string, string>;

export type RouteViewMode = 'optimized' | 'original';

export type BusinessTypeId =
  | 'plumbing'
  | 'scholar-transport'
  | 'courier'
  | 'pet-grooming'
  | 'field-service';

export interface CompanyProfileInfo {
  id: string;
  companyName: string;
  industryType: BusinessTypeId;
  tier: 'Enterprise' | 'Regional' | 'Boutique';
  logoEmoji: string;
  headquarters: string;
  dispatchPhone: string;
  slaGuarantee: string;
  operatingHours: string;
  defaultVehicleType: string;
  complianceBadge: string;
  specialties: string[];
}

export interface BusinessProfile {
  id: BusinessTypeId;
  name: string;
  shortLabel: string;
  tagline: string;
  depotName: string;
  depotAddress: string;
  vehicleSingular: string;
  vehiclePlural: string;
  vehiclePrefix: string;
  stopSingular: string;
  stopPlural: string;
  clientLabel: string;
  clientPlaceholder: string;
  contactLabel: string;
  contactPlaceholder: string;
  categoryLabel: string;
  categoryPlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  metric1Label: string;
  metric2Label: string;
  urgentLabel: string;
  statusActiveLabel: string;
  statusDoneLabel: string;
  revenueLabel: string;
  currencyCode?: string;
  currencySymbol?: string;
  defaultDepartureMinutes: number;
  maxStopsPerVehicle: number;
  avgStopAndTransitMin: number;
  durationOptions: { value: number; label: string }[];
  serviceOptions: { name: string; costCents: bigint; durationMin: number }[];
  categoryOptions: { value: string; label: string; avatar: string }[];
  newsTopic: string;
  newsPlaceholderLabel: string;
  companyProfiles?: CompanyProfileInfo[];
}

export interface LocalNewsArticle {
  id: string;
  title: string;
  category: 'News' | 'Trend' | 'Event' | 'Alert';
  summary: string;
  impactNote?: string;
  dateHint?: string;
}

export interface LocalNewsSource {
  title: string;
  uri: string;
}

export interface LocalNewsResponse {
  city: string;
  industryName: string;
  topicFocus: string;
  fetchedAt: string;
  headlineSummary: string;
  articles: LocalNewsArticle[];
  sources: LocalNewsSource[];
  searchQueries: string[];
}

export interface PetStop {
  id: string;
  order: number;
  name: string;
  ownerName: string;
  breed: string;
  species: Species;
  avatar: string;
  address: string;
  location: LatLng;
  serviceType: string;
  serviceCostCents: bigint;
  personality: string;
  urgency: UrgencyLevel;
  priority?: StopPriority;
  mudLevel: number;
  fluffFactor: number;
  timeWindow: {
    start: string;
    end: string;
  };
  durationMin: number;
  specialInstructions: string;
  notes?: string;
  funnyQuote: string;
  status: 'pending' | 'in-grooming' | 'completed';
  isPinned?: boolean;
  assignedVanId?: string;
  vanOrder?: number;
  actualArrival?: string;
  actualDeparture?: string;
  waitTimeMinutes?: number;
  timeWindowStatus?: 'on-time' | 'late' | 'early';
}

export interface RouteStepInstruction {
  instruction: string;
  maneuver?: string;
  distanceMeters: number;
  distanceFormatted: string;
  durationSeconds: number;
  durationFormatted: string;
}

export interface RouteLeg {
  fromStopId: string;
  toStopId: string;
  fromName: string;
  toName: string;
  distanceMeters: number;
  distanceFormatted: string;
  durationSeconds: number;
  staticDurationSeconds?: number;
  durationFormatted: string;
  pathCoordinates: LatLng[];
  encodedPolyline?: string;
  color: string;
  funnyHazard?: string;
  vanId?: string;
  vanLabel?: string;
  steps?: RouteStepInstruction[];
}

export interface VehicleRoute {
  vehicleId: string;
  vehicleLabel: string;
  color: string;
  orderedStops: PetStop[];
  stops?: PetStop[];
  legs: RouteLeg[];
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  totalDurationMin: number;
  formattedTotalDistance: string;
  formattedTotalDuration: string;
  shiftDurationMinutes: number;
  formattedShiftDuration: string;
  revenueCents: bigint;
  appointmentCount: number;
}

export interface OptimizedRouteResult {
  orderedStops: PetStop[];
  legs: RouteLeg[];
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  totalDurationMin: number;
  formattedTotalDistance: string;
  formattedTotalDuration: string;
  initialDistanceMeters: number;
  initialDurationSeconds: number;
  distanceSavedMeters: number;
  timeSavedMinutes: number;
  percentOptimized: number;
  fleetSize?: number;
  fleetAllocationMode?: 'auto' | 'manual';
  maxShiftHours?: number;
  vehicleRoutes?: VehicleRoute[];
  maxShiftDurationMinutes?: number;
  formattedMaxShiftDuration?: string;
  matrix?: MatrixCell[][];
}

export interface ScenarioComparison {
  id: string;
  name: string;
  formattedDistance: string;
  formattedDuration: string;
  distanceSavedFormatted: string;
  timeSavedFormatted: string;
  percentOptimized: number;
  timestamp: string;
  violationsCount?: number;
  formattedShiftDuration?: string;
  totalShiftMinutes?: number;
  cumulativeShiftMinutes?: number;
  formattedCumulativeShift?: string;
  maxSingleShiftMinutes?: number;
  formattedMaxSingleShift?: string;
  totalWaitMinutes?: number;
  totalDistanceMeters?: number;
  fleetSize?: number;
  maxShiftHours?: number;
  vehicleRoutes?: VehicleRoute[];
  stops?: PetStop[];
  legs?: RouteLeg[];
}

export interface MatrixCell {
  fromId: string;
  toId: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface FleetVanTelemetry {
  id: string;
  vanId?: string;
  label: string;
  color?: string;
  isDriving: boolean;
  isServicing?: boolean;
  servicingStopId?: string;
  currentStopIndex?: number;
  progressPercent?: number;
  speedKmh?: number;
  currentVanLocation?: LatLng;
  currentLocation?: LatLng;
  completedStopsCount?: number;
  totalStopsCount?: number;
  activePetName?: string;
  distanceTraveledMeters?: number;
  totalRouteDistanceMeters?: number;
}

export interface VanTelemetry {
  isDriving: boolean;
  isServicing?: boolean;
  servicingStopId?: string;
  currentStopIndex: number;
  progressPercent: number;
  speedKmh: number;
  shampooGallons: number;
  squeakyToys: number;
  treatCount: number;
  bubbleBlowerActive: boolean;
  currentVanLocation: LatLng;
  cameraFollowVan: boolean;
  distanceTraveledMeters?: number;
  totalRouteDistanceMeters?: number;
  fleetVans?: FleetVanTelemetry[];
}

export interface CityPreset {
  id: string;
  name: string;
  tagline: string;
  country: string;
  center: LatLng;
  zoom: number;
  camera3D: {
    heading: number;
    tilt: number;
    range: number;
    altitude: number;
  };
  stops: PetStop[];
}

export type TrafficAlertSeverity = 'severe' | 'moderate' | 'minor';

export type TrafficAlertCategory =
  | 'arterial-congestion'
  | 'lane-closure'
  | 'bottleneck'
  | 'highway-slowdown';

export interface TrafficAlert {
  id: string;
  vehicleId: string;
  vehicleLabel: string;
  vehicleColor: string;
  fromName: string;
  toName: string;
  baselineDurationSec: number;
  liveDurationSec: number;
  percentIncrease: number;
  source: 'google-traffic' | 'live-simulation';
  timestamp: string;
  severity?: TrafficAlertSeverity;
  category?: TrafficAlertCategory;
  cause?: string;
  delayMinutes?: number;
  detectedAtMs?: number;
}

export interface RouteDelayAlert {
  id: string;
  vehicleId: string;
  vehicleLabel: string;
  vehicleColor: string;
  stopId: string;
  stopName: string;
  stopAddress?: string;
  scheduledWindowStart: string;
  scheduledWindowEnd: string;
  estimatedArrivalTime: string;
  deviationMinutes: number;
  deviationType: 'late' | 'early';
  timestamp: string;
}

export type WeatherConditionType =
  | 'sunny'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'storm'
  | 'windy'
  | 'fog';

export interface StopWeatherInfo {
  stopId: string;
  condition: WeatherConditionType;
  icon: string;
  label: string;
  tempF: number;
  tempC: number;
  windMph?: number;
  precipChance?: number;
  precipMm?: number;
  humidityPct?: number;
  neighborhood?: string;
  groundedSourceTitle?: string;
  groundedSourceUri?: string;
}

/**
 * Formats integer minor units (cents) as a fixed 2-decimal currency string.
 */
export function formatMinorUnits(cents: bigint, currencySymbol = 'R'): string {
  const negative = cents < 0n;
  const abs = negative ? -cents : cents;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = currencySymbol === 'R' ? 'R ' : currencySymbol;
  return `${negative ? '-' : ''}${prefix}${grouped}.${frac}`;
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

/**
 * Serializes objects containing bigint money values into JSON without Number coercion.
 */
export function stringifyBigIntMoney<T>(value: T): string {
  return JSON.stringify(value, (_key, v) => (typeof v === 'bigint' ? v.toString() : v));
}
