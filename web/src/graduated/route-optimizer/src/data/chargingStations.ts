import type { LatLng } from '../types.ts';

export interface ChargingStation {
  id: string;
  name: string;
  network: 'Electrify Commercial' | 'EVgo Fleet Hub' | 'ChargePoint Express+' | 'Tesla Supercharger Fleet';
  address: string;
  cityId: string;
  location: LatLng;
  powerKw: 150 | 250 | 350;
  availableStalls: number;
  totalStalls: number;
  plugTypes: string[];
  pricePerKwhCents: bigint;
  status: 'available' | 'busy';
}

export interface ChargerPowerTierInfo {
  id: 'ultra-fast' | 'high-power' | 'fast';
  label: string;
  rangeLabel: string;
  hex: string;
  markerBoxClasses: string;
  kwBadgeClasses: string;
  labelChipClasses: string;
  cardBorderDark: string;
  cardBorderLight: string;
  accentTextDark: string;
  accentTextLight: string;
  ctaButtonClasses: string;
}

export function getChargerPowerTier(powerKw: number): ChargerPowerTierInfo {
  if (powerKw >= 300) {
    return {
      id: 'ultra-fast',
      label: 'Ultra-Fast',
      rangeLabel: '≥300 kW',
      hex: '#10b981',
      markerBoxClasses: 'bg-emerald-950/95 border-emerald-400 text-emerald-300 ring-2 ring-emerald-500/45',
      kwBadgeClasses: 'bg-emerald-400 text-slate-950',
      labelChipClasses: 'bg-slate-950/92 border-emerald-400/55 text-emerald-200',
      cardBorderDark: 'border-emerald-500/50',
      cardBorderLight: 'border-emerald-400',
      accentTextDark: 'text-emerald-400',
      accentTextLight: 'text-emerald-700',
      ctaButtonClasses: 'bg-emerald-600 hover:bg-emerald-500 text-white'
    };
  }
  if (powerKw >= 200) {
    return {
      id: 'high-power',
      label: 'High-Power',
      rangeLabel: '200-299 kW',
      hex: '#0ea5e9',
      markerBoxClasses: 'bg-sky-950/95 border-sky-400 text-sky-300 ring-2 ring-sky-500/45',
      kwBadgeClasses: 'bg-sky-400 text-slate-950',
      labelChipClasses: 'bg-slate-950/92 border-sky-400/55 text-sky-200',
      cardBorderDark: 'border-sky-500/50',
      cardBorderLight: 'border-sky-400',
      accentTextDark: 'text-sky-400',
      accentTextLight: 'text-sky-700',
      ctaButtonClasses: 'bg-sky-600 hover:bg-sky-500 text-white'
    };
  }
  return {
    id: 'fast',
    label: 'Fast DC',
    rangeLabel: '<200 kW',
    hex: '#f59e0b',
    markerBoxClasses: 'bg-amber-950/95 border-amber-400 text-amber-300 ring-2 ring-amber-500/45',
    kwBadgeClasses: 'bg-amber-400 text-slate-950',
    labelChipClasses: 'bg-slate-950/92 border-amber-400/55 text-amber-200',
    cardBorderDark: 'border-amber-500/50',
    cardBorderLight: 'border-amber-400',
    accentTextDark: 'text-amber-400',
    accentTextLight: 'text-amber-700',
    ctaButtonClasses: 'bg-amber-500 hover:bg-amber-400 text-slate-950'
  };
}

export const CHARGING_STATIONS_BY_CITY: Record<string, ChargingStation[]> = {
  'gauteng': [
    {
      id: 'chg-gp-1',
      name: 'Sandton City Fleet SuperHub',
      network: 'Electrify Commercial',
      address: '83 Rivonia Rd, Sandton, Gauteng',
      cityId: 'gauteng',
      location: { lat: -26.1070, lng: 28.0528 },
      powerKw: 350,
      availableStalls: 6,
      totalStalls: 8,
      plugTypes: ['CCS2', 'Type 2'],
      pricePerKwhCents: 28n,
      status: 'available'
    },
    {
      id: 'chg-gp-2',
      name: 'Mall of Africa Midrand EV Express',
      network: 'ChargePoint Express+',
      address: 'Magwa Cres, Waterfall City, Midrand',
      cityId: 'gauteng',
      location: { lat: -26.0155, lng: 28.1066 },
      powerKw: 250,
      availableStalls: 5,
      totalStalls: 6,
      plugTypes: ['CCS2', 'CHAdeMO'],
      pricePerKwhCents: 26n,
      status: 'available'
    },
    {
      id: 'chg-gp-3',
      name: 'Menlyn Maine Pretoria Fast Charge',
      network: 'EVgo Fleet Hub',
      address: '180 Amarand Ave, Menlyn Maine, Pretoria',
      cityId: 'gauteng',
      location: { lat: -25.7875, lng: 28.2782 },
      powerKw: 250,
      availableStalls: 4,
      totalStalls: 6,
      plugTypes: ['CCS2', 'Type 2'],
      pricePerKwhCents: 27n,
      status: 'available'
    },
    {
      id: 'chg-gp-4',
      name: 'Centurion Gateway Rapid Depot',
      network: 'Tesla Supercharger Fleet',
      address: '1269 Gordon Hood Rd, Centurion, Gauteng',
      cityId: 'gauteng',
      location: { lat: -25.8590, lng: 28.1872 },
      powerKw: 350,
      availableStalls: 5,
      totalStalls: 6,
      plugTypes: ['CCS2', 'Type 2'],
      pricePerKwhCents: 25n,
      status: 'available'
    },
    {
      id: 'chg-gp-5',
      name: 'Eastgate Bedfordview Commercial Charger',
      network: 'Electrify Commercial',
      address: '43 Bradford Rd, Bedfordview, Gauteng',
      cityId: 'gauteng',
      location: { lat: -26.1782, lng: 28.1188 },
      powerKw: 150,
      availableStalls: 3,
      totalStalls: 4,
      plugTypes: ['CCS2'],
      pricePerKwhCents: 29n,
      status: 'available'
    },
    {
      id: 'chg-gp-6',
      name: 'Fourways Crossing EV Fleet Hub',
      network: 'ChargePoint Express+',
      address: 'William Nicol Dr, Fourways, Johannesburg',
      cityId: 'gauteng',
      location: { lat: -26.0195, lng: 28.0124 },
      powerKw: 250,
      availableStalls: 4,
      totalStalls: 4,
      plugTypes: ['CCS2', 'Type 2'],
      pricePerKwhCents: 27n,
      status: 'available'
    }
  ],
  'san-francisco': [
    {
      id: 'chg-sf-1',
      name: 'SoMa Fleet SuperHub',
      network: 'Electrify Commercial',
      address: '855 Harrison St, San Francisco, CA',
      cityId: 'san-francisco',
      location: { lat: 37.7796, lng: -122.4014 },
      powerKw: 350,
      availableStalls: 5,
      totalStalls: 6,
      plugTypes: ['CCS1', 'NACS'],
      pricePerKwhCents: 34n,
      status: 'available'
    },
    {
      id: 'chg-sf-2',
      name: 'Mission Bay EV Express',
      network: 'ChargePoint Express+',
      address: '1200 4th St, San Francisco, CA',
      cityId: 'san-francisco',
      location: { lat: 37.7711, lng: -122.3912 },
      powerKw: 250,
      availableStalls: 4,
      totalStalls: 4,
      plugTypes: ['CCS1', 'NACS'],
      pricePerKwhCents: 31n,
      status: 'available'
    },
    {
      id: 'chg-sf-3',
      name: 'Pacific Heights Fast Charge',
      network: 'EVgo Fleet Hub',
      address: '2150 Lombard St, San Francisco, CA',
      cityId: 'san-francisco',
      location: { lat: 37.7998, lng: -122.4368 },
      powerKw: 250,
      availableStalls: 3,
      totalStalls: 4,
      plugTypes: ['CCS1', 'CHAdeMO'],
      pricePerKwhCents: 36n,
      status: 'available'
    },
    {
      id: 'chg-sf-4',
      name: 'Inner Sunset Commercial Plaza',
      network: 'Tesla Supercharger Fleet',
      address: '1320 9th Ave, San Francisco, CA',
      cityId: 'san-francisco',
      location: { lat: 37.7638, lng: -122.4662 },
      powerKw: 350,
      availableStalls: 6,
      totalStalls: 8,
      plugTypes: ['NACS', 'CCS1'],
      pricePerKwhCents: 29n,
      status: 'available'
    },
    {
      id: 'chg-sf-5',
      name: 'Noe Valley / Castro Rapid Charge',
      network: 'Electrify Commercial',
      address: '3850 24th St, San Francisco, CA',
      cityId: 'san-francisco',
      location: { lat: 37.7518, lng: -122.4285 },
      powerKw: 150,
      availableStalls: 2,
      totalStalls: 4,
      plugTypes: ['CCS1'],
      pricePerKwhCents: 33n,
      status: 'busy'
    }
  ],
  'new-york': [
    {
      id: 'chg-ny-1',
      name: 'Midtown West Fleet Plaza',
      network: 'Electrify Commercial',
      address: '520 W 43rd St, New York, NY',
      cityId: 'new-york',
      location: { lat: 40.7608, lng: -73.9958 },
      powerKw: 350,
      availableStalls: 5,
      totalStalls: 6,
      plugTypes: ['CCS1', 'NACS'],
      pricePerKwhCents: 38n,
      status: 'available'
    },
    {
      id: 'chg-ny-2',
      name: 'Lower East Side Fast Hub',
      network: 'ChargePoint Express+',
      address: '185 Delancey St, New York, NY',
      cityId: 'new-york',
      location: { lat: 40.7182, lng: -73.9845 },
      powerKw: 250,
      availableStalls: 4,
      totalStalls: 6,
      plugTypes: ['CCS1', 'NACS'],
      pricePerKwhCents: 35n,
      status: 'available'
    },
    {
      id: 'chg-ny-3',
      name: 'Upper West Side Rapid Depot',
      network: 'EVgo Fleet Hub',
      address: '2140 Broadway, New York, NY',
      cityId: 'new-york',
      location: { lat: 40.7812, lng: -73.9806 },
      powerKw: 250,
      availableStalls: 3,
      totalStalls: 4,
      plugTypes: ['CCS1'],
      pricePerKwhCents: 37n,
      status: 'available'
    },
    {
      id: 'chg-ny-4',
      name: 'Chelsea Logistics Supercharger',
      network: 'Tesla Supercharger Fleet',
      address: '260 11th Ave, New York, NY',
      cityId: 'new-york',
      location: { lat: 40.7514, lng: -74.0061 },
      powerKw: 350,
      availableStalls: 7,
      totalStalls: 8,
      plugTypes: ['NACS', 'CCS1'],
      pricePerKwhCents: 32n,
      status: 'available'
    }
  ]
};

export function getChargingStationsForCity(cityId: string, cityCenter: LatLng): ChargingStation[] {
  const preset = CHARGING_STATIONS_BY_CITY[cityId];
  if (preset && preset.length > 0) {
    return preset;
  }

  // Generate 4 deterministic nearby DC Fast Charging stations around cityCenter
  const offsets = [
    { dLat: 0.014, dLng: 0.012, name: 'North Metro Fleet SuperHub', kw: 350 as const, net: 'Electrify Commercial' as const },
    { dLat: -0.012, dLng: 0.016, name: 'Eastside Express+ Charger', kw: 250 as const, net: 'ChargePoint Express+' as const },
    { dLat: -0.015, dLng: -0.014, name: 'South Industrial EV Depot', kw: 350 as const, net: 'Tesla Supercharger Fleet' as const },
    { dLat: 0.011, dLng: -0.018, name: 'Westgate Commercial Fast Charge', kw: 150 as const, net: 'EVgo Fleet Hub' as const }
  ];

  return offsets.map((o, idx) => ({
    id: `chg-${cityId}-${idx + 1}`,
    name: o.name,
    network: o.net,
    address: `${200 + idx * 145} Fleet Corridor Ave`,
    cityId,
    location: {
      lat: Number((cityCenter.lat + o.dLat).toFixed(5)),
      lng: Number((cityCenter.lng + o.dLng).toFixed(5))
    },
    powerKw: o.kw,
    availableStalls: 4 + (idx % 3),
    totalStalls: 6,
    plugTypes: ['CCS1', 'NACS'],
    pricePerKwhCents: 32n,
    status: 'available'
  }));
}

export function findClosestChargingStation(
  referenceLocation: LatLng,
  stations: ChargingStation[]
): ChargingStation | null {
  if (!stations || stations.length === 0) return null;
  let bestStation = stations[0];
  let bestDistSq = Number.POSITIVE_INFINITY;

  for (const st of stations) {
    const dLat = st.location.lat - referenceLocation.lat;
    const dLng = (st.location.lng - referenceLocation.lng) * Math.cos((referenceLocation.lat * Math.PI) / 180);
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestStation = st;
    }
  }
  return bestStation;
}
