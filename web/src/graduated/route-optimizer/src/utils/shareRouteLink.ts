import { parseMinorUnits, type BusinessTypeId, type PetStop } from '../types.ts';

export interface SharedStopCompact {
  id: string;
  n: string;
  o: string;
  b: string;
  av: string;
  a: string;
  lat: number;
  lng: number;
  st: string;
  scCents: string;
  u: 'critical' | 'high' | 'standard';
  m1: number;
  m2: number;
  tw: [string, string];
  d: number;
  p?: 1;
}

export interface SharedRouteConfig {
  v: 1;
  cityId: string;
  businessId: BusinessTypeId;
  fleetSize: number;
  departureMinutes: number;
  clientStopCount: number;
  stops: SharedStopCompact[];
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildShareableRouteUrl(params: {
  cityId: string;
  businessId: BusinessTypeId;
  fleetSize: number;
  departureMinutes: number;
  stops: PetStop[];
}): string {
  const clientStops = params.stops.filter((s) => s.id !== 'depot');
  const compactStops: SharedStopCompact[] = clientStops.map((s) => ({
    id: s.id,
    n: s.name,
    o: s.ownerName,
    b: s.breed,
    av: s.avatar,
    a: s.address,
    lat: Number(s.location.lat.toFixed(5)),
    lng: Number(s.location.lng.toFixed(5)),
    st: s.serviceType,
    scCents: (s.serviceCostCents ?? 0n).toString(),
    u: s.urgency,
    m1: s.mudLevel,
    m2: s.fluffFactor,
    tw: [s.timeWindow.start, s.timeWindow.end],
    d: s.durationMin,
    ...(s.isPinned ? { p: 1 } : {})
  }));

  const payload: SharedRouteConfig = {
    v: 1,
    cityId: params.cityId,
    businessId: params.businessId,
    fleetSize: params.fleetSize,
    departureMinutes: params.departureMinutes,
    clientStopCount: clientStops.length,
    stops: compactStops
  };

  const encoded = toBase64Url(JSON.stringify(payload));
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  return `${origin}${pathname}?share=${encoded}`;
}

export function parseSharedRouteFromUrl(): SharedRouteConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const raw = urlParams.get('share');
    if (!raw) return null;
    const parsed = JSON.parse(fromBase64Url(raw));
    if (
      !parsed ||
      typeof parsed.cityId !== 'string' ||
      !Array.isArray(parsed.stops) ||
      parsed.stops.length === 0
    ) {
      return null;
    }
    return parsed as SharedRouteConfig;
  } catch (err) {
    console.warn('Could not parse shared route link:', err);
    return null;
  }
}

export function hydrateStopsFromSharedConfig(
  config: SharedRouteConfig,
  depotStop: PetStop
): PetStop[] {
  const clientStops: PetStop[] = config.stops.map((c, idx) => ({
    id: c.id || `shared-${idx + 1}`,
    order: idx + 1,
    name: c.n || `Stop ${idx + 1}`,
    ownerName: c.o || 'Client',
    breed: c.b || 'Standard',
    species: 'dog',
    avatar: c.av || '📍',
    address: c.a || `${c.lat}, ${c.lng}`,
    location: { lat: Number(c.lat), lng: Number(c.lng), altitude: 40 },
    serviceType: c.st || 'Scheduled Service',
    serviceCostCents: c.scCents ? parseMinorUnits(c.scCents) : 12000n,
    personality: 'Shared route stop',
    urgency: c.u || 'standard',
    mudLevel: Number(c.m1) || 50,
    fluffFactor: Number(c.m2) || 50,
    timeWindow: {
      start: c.tw?.[0] || '09:00',
      end: c.tw?.[1] || '12:00'
    },
    durationMin: Number(c.d) || 45,
    specialInstructions: 'Imported from shared route configuration',
    funnyQuote: '',
    status: 'pending',
    isPinned: c.p === 1
  }));

  return [depotStop, ...clientStops];
}

export function computeClientShortCode(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let unsigned = hash >>> 0;
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += alphabet[unsigned % alphabet.length];
    unsigned = Math.floor(unsigned / alphabet.length);
  }
  return `BR-${code}`;
}

export async function generateShortDriverRouteUrl(params: {
  fullShareUrl: string;
  cityId?: string;
  vehicleId?: string;
  vehicleLabel?: string;
}): Promise<{ shortUrl: string; shortCode: string }> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const fallbackCode = computeClientShortCode(`${params.fullShareUrl}:${params.vehicleId || 'all'}`);
  const fallbackShortUrl = `${origin}/r/${fallbackCode}`;

  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(`short_route_${fallbackCode}`, params.fullShareUrl);
    }
    const response = await fetch('/api/routes/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shareUrl: params.fullShareUrl,
        cityId: params.cityId,
        vehicleId: params.vehicleId,
        vehicleLabel: params.vehicleLabel
      })
    });
    if (response.ok) {
      const data = await response.json();
      if (data?.code) {
        const shortUrl = `${origin}/r/${data.code}`;
        if (typeof window !== 'undefined') {
          localStorage.setItem(`short_route_${data.code}`, params.fullShareUrl);
        }
        return { shortUrl, shortCode: data.code };
      }
    }
  } catch {
    // Use client-side deterministic short code fallback
  }

  return { shortUrl: fallbackShortUrl, shortCode: fallbackCode };
}

export function buildDriverSmsHref(phoneNumber: string, messageBody: string): string {
  const cleanedPhone = phoneNumber.replace(/[^\d+]/g, '');
  const encodedBody = encodeURIComponent(messageBody);
  return `sms:${cleanedPhone}?&body=${encodedBody}`;
}

