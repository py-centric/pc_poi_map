# Geospatial Proximity Search (`stash/geospatial/proximity-search`)

Reusable geospatial proximity search, route ETA fallback, Web Mercator viewport compass projection, and branch export utilities (RFC 5545 `.ics`, RFC 2426 `.vcf`, RFC 4180 `.csv`).

## Component Inventory

| File | Purpose | Runtime Scope |
|---|---|---|
| `types.ts` | Standalone erasable TypeScript domain DTOs (`Coordinates`, `StoreBranch`, `DayHours`, `StoreNewsItem`) | Universal |
| `custom-elements.d.ts` | JSX custom element declarations (`gmp-place-*`) for React/Vite consumers | Browser UI |
| `distance.ts` | Haversine great-circle distance, unit conversion, operating hours status, Web Mercator (`EPSG:3857`) pixel & off-screen compass ray projection | Universal |
| `mapsLoader.ts` | `MapsConfigPort` interface and lazy Google Maps JS API loader adapter | Browser / Configurable |
| `routeDistance.ts` | `RouteMatrix` / `Route.computeRoutes` integration with deterministic Haversine fallback (`buildFallbackDistanceResult`, `buildBatchFallbackEtas`) | Universal / Browser |
| `calendarIcs.ts` | RFC 5545 `.ics` generator with `Africa/Johannesburg` (`SAST +0200`) timezone and configurable `CalendarBrandingOptions` | Universal |
| `vcard.ts` | RFC 2426/6350 vCard 3.0 generator with configurable `VCardOptions` | Universal |
| `exportCsv.ts` | RFC 4180 CSV builder (`buildStoresCsvContent`) and UTF-8 BOM browser downloader | Universal / Browser |
| `indexedDb.ts` | Promise-based IndexedDB wrapper (`openStoreLocatorDb`, `getAllRecords`, `putRecord`, `deleteRecord`, `replaceAllRecords`) | Browser |
| `weather.ts` | Public Open-Meteo current weather fetcher with 10-minute coordinate cache | Universal |
| `useFavoriteProximityWatcher.ts` | Geolocation `watchPosition` hook with 500m entry radius, 650m exit hysteresis, and 15-minute cooldown | React Browser |
| `MapView.tsx` | Interactive Google Maps canvas with Places UI Kit, weather pill, route polyline, and off-screen compass arrows | React Browser |
| `proximitySearch.test.ts` | Native Node v26 unit test suite covering pure geospatial, calendar, vCard, CSV, and fallback routing logic | Node Test |

## Usage Example

```ts
import { calculateDistance, calculateScreenEdgeIndicator } from './distance.ts';
import { buildFallbackDistanceResult } from './routeDistance.ts';
import { generateStoreVisitIcs } from './calendarIcs.ts';
import { configureMapsPort } from './mapsLoader.ts';

// 1. Configure maps loader without hardcoded prototype credentials
configureMapsPort({
  getApiKey: () => process.env.MAPS_API_KEY ?? '',
  getMapId: () => 'YOUR_MAP_ID',
  getRegion: () => 'ZA',
});

// 2. Calculate Haversine distance & offline ETA fallback (Sandton -> Rosebank)
const origin = { lat: -26.1076, lng: 28.0567 };
const dest = { lat: -26.1467, lng: 28.0416 };
const distKm = calculateDistance(origin, dest, 'km');
const fallbackEta = buildFallbackDistanceResult(origin, dest, 'driving');

// 3. Calculate off-screen compass indicator in Web Mercator (EPSG:3857)
const compass = calculateScreenEdgeIndicator(dest, origin, 13, 1280, 800);
console.log({ distKm, fallbackEta, compass });
```

## Integration & Graduation Plan

- **Target Layer**: `L2` (`@pycentric/geospatial-proximity` or app-level domain module).
- **Port Integration**: Inject `MapsConfigPort` via `configureMapsPort()` at application startup to supply API keys, Map IDs, and optional telemetry tags from sovereign vault/env configuration.
- **UI Integration**: `MapView.tsx` can be decomposed into sub-components (`<= 400` lines per module) when graduating to a production React 19 + M3E app (`ADR-L1-UI-01`).

## Constitutional Compliance

- **Typography (`[INV-TYPOGRAPHY]`)**: Zero `U+2014` em-dashes and zero `U+2013` en-dashes.
- **Sovereign AI**: Zero Google GenAI SDK runtime imports and zero hardcoded AI Studio attribution constants (`MapsConfigPort` injection).
- **Money (`[INV-ZAR-CENTS]`)**: No financial/currency fields in this module (`N/A`).
- **License Posture**: `proprietary-commercial`.

## Verification

Run the pure-logic unit tests using Node v26 native TypeScript support:

```bash
node --test stash/geospatial/proximity-search/proximitySearch.test.ts
```
