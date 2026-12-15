# Geospatial Proximity Search (`stash/geospatial/proximity-search`)

Reusable geospatial proximity search, sovereign route ETA fallback, Web Mercator viewport compass projection, and branch export utilities (RFC 5545 `.ics`, RFC 2426 `.vcf`, RFC 4180 `.csv`).

## Component Inventory

| File | Purpose | Runtime Scope |
|---|---|---|
| `types.ts` | Standalone erasable TypeScript domain DTOs (`Coordinates`, `StoreBranch`, `DayHours`, `StoreNewsItem`) | Universal |
| `distance.ts` | Haversine great-circle distance, unit conversion, operating hours status, `geo:` URI builder, Web Mercator (`EPSG:3857`) pixel & off-screen compass ray projection | Universal |
| `sovereignMaps.ts` | `SovereignMapsConfigPort`, `SOVEREIGN_MAPS_URL` / `VITE_SOVEREIGN_MAPS_URL` resolution (default `http://127.0.0.1:8182`), optional sovereign tile/route adapter, OSM ODbL attribution | Browser / Configurable |
| `sovereignViewport.ts` | Deterministic Web Mercator viewport math: pan/zoom, fit-bounds, graticule, slippy tiles, scale bar, seeded offline route path builder | Universal |
| `routeDistance.ts` | Sovereign route engine: optional self-hosted road geometry with deterministic Haversine + seeded polyline fallback (`buildFallbackDistanceResult`, `buildBatchFallbackEtas`, `fetchRouteOverlay`) | Universal / Browser |
| `routeProgress.ts` | Pure live-route remaining distance / ETA / progress projection onto the route polyline | Universal |
| `calendarIcs.ts` | RFC 5545 `.ics` generator with `Africa/Johannesburg` (`SAST +0200`) timezone and configurable `CalendarBrandingOptions` | Universal |
| `vcard.ts` | RFC 2426/6350 vCard 3.0 generator with configurable `VCardOptions` | Universal |
| `exportCsv.ts` | RFC 4180 CSV builder (`buildStoresCsvContent`) and UTF-8 BOM browser downloader | Universal / Browser |
| `indexedDb.ts` | Promise-based IndexedDB wrapper (`openStoreLocatorDb`, `getAllRecords`, `putRecord`, `deleteRecord`, `replaceAllRecords`) | Browser |
| `weather.ts` | Public Open-Meteo current weather fetcher (no API key) with 10-minute coordinate cache | Universal |
| `useFavoriteProximityWatcher.ts` | Geolocation `watchPosition` hook with 500m entry radius, 650m exit hysteresis, and 15-minute cooldown | React Browser |
| `useRouteOverlay.ts` | Route overlay lifecycle hook: geometry fetch, viewport framing, live GPS watch, progress derivation | React Browser |
| `useContainerSize.ts` | ResizeObserver container sizing hook with deterministic 800x600 fallback | React Browser |
| `mapTheme.ts` | `[INV-TOKENS-ONLY]` CSS custom property palette (`--pc-*`, `--md-sys-color-*`, `--m3e-shape-*`) with system-color fallbacks; category/route pin colors | React Browser |
| `mapIcons.tsx` | Zero-dependency inline SVG icon set (no external icon package) | React Browser |
| `MapMarkerGlyph.tsx` | Accessible interactive SVG pin glyph (keyboard operable, ARIA button semantics) | React Browser |
| `mapMarkers.ts` | Pure store/user/search/favorite pin set builder with category coding and filter dimming | React Browser |
| `SovereignMapCanvas.tsx` | Sovereign Interactive Map canvas: offline SVG pan/zoom viewport, optional sovereign raster tiles, polylines, polygons, heat points, InfoWindow popup, OSM ODbL attribution footer | React Browser |
| `StorePopup.tsx` | Selected-store InfoWindow content with Details / Directions / `geo:` actions | React Browser |
| `MapViewHud.tsx` | Route summary HUD, selected-store bar, weather pill, fit controls, off-screen compass buttons | React Browser |
| `MapView.tsx` | Sovereign Interactive Map composition: store pins, route polyline, weather pill, favorites overlay, compass arrows; zero Google SDK symbols, zero API keys | React Browser |
| `proximitySearch.test.ts` | Native Node v26 unit test suite covering pure geospatial, calendar, vCard, CSV, sovereign config, and deterministic offline routing | Node Test |

Component-level rendering tests (marker selection, route polyline, theme switching, zero Google globals) live in `web/tests/mapView.test.tsx` (Vitest + Testing Library).

## Sovereign Maps Service Contract

The map is 100% functional offline with zero configuration. When a self-hosted
sovereign maps service is explicitly configured, it is used opportunistically:

- `SOVEREIGN_MAPS_URL` or `VITE_SOVEREIGN_MAPS_URL` (default `http://127.0.0.1:8182`).
- Raster tiles: `GET ${base}/tiles/{z}/{x}/{y}.png` (OSM slippy-map convention, ODbL data).
- Road routes: `GET ${base}/route?origin=lat,lng&destination=lat,lng&mode=driving|walking|transit`
  returning `{ distanceKm, durationMinutes, staticDurationMinutes?, path?: [{lat,lng}] }`.

Any failure, timeout, or offline state silently falls back to the deterministic
offline SVG basemap and seeded route geometry. No API key is ever required.

## Usage Example

```ts
import { calculateDistance, calculateScreenEdgeIndicator } from './distance.ts';
import { buildFallbackDistanceResult } from './routeDistance.ts';
import { generateStoreVisitIcs } from './calendarIcs.ts';
import { configureSovereignMapsPort } from './sovereignMaps.ts';

// 1. Optionally point the map at a self-hosted sovereign maps service
configureSovereignMapsPort({
  getMapsUrl: () => process.env.SOVEREIGN_MAPS_URL ?? 'http://127.0.0.1:8182',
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
- **Port Integration**: Inject `SovereignMapsConfigPort` via `configureSovereignMapsPort()` at application startup to supply the sovereign service URL and attribution from sovereign vault/env configuration.
- **UI Integration**: `MapView.tsx` is decomposed into sub-components (`<= 400` lines per module) for graduation to a production React 19 + M3E app (`ADR-L1-UI-01`).

## Constitutional Compliance

- **Typography (`[INV-NO-EMDASH]`)**: Zero `U+2014` em-dashes and zero `U+2013` en-dashes.
- **Map Sovereignty (`[INV-MAP-SOVEREIGN]`)**: Zero Google Maps SDK imports, zero vendor map JS API symbols, zero API keys. All rendering is sovereign SVG (OSM ODbL attribution) with optional self-hosted tiles.
- **Tokens (`[INV-TOKENS-ONLY]`)**: All colors resolve through `--pc-*` / `--md-sys-color-*` / `--m3e-shape-*` custom properties with CSS system-color fallbacks; zero raw hex literals.
- **Sovereign AI**: Zero Google GenAI SDK runtime imports and zero hardcoded attribution constants (`SovereignMapsConfigPort` injection).
- **Money (`[INV-MONEY-CENTS]`)**: No financial/currency fields in this module (`N/A`).
- **License Posture**: `proprietary-commercial`.

## Verification

Run the pure-logic unit tests using Node v26 native TypeScript support:

```bash
node --test web/src/graduated/proximity-search/proximitySearch.test.ts
```

Run the component tests (Vitest) from `web/`:

```bash
bun run test
```
