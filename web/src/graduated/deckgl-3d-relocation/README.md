# Deck.gl 3D Neighborhood Relocation (`stash/geospatial/deckgl-3d-relocation`)

3D neighborhood matching, dual-workplace commute and rush-hour impact modeling, 15-minute pedestrian walkability GeoJSON boundaries, heatmap hex-grid datasets, sovereign offline SVG commute overlays with polygon vertex editing, rooftop solar estimation, South African enclave data, and `bigint` minor-unit mortgage and price trend calculators.

## Component Inventory

| Path | Purpose | Runtime Scope |
|---|---|---|
| `src/types.ts` | Erasable TypeScript domain contracts with `[INV-ZAR-CENTS]` `bigint` money fields and `stringifyBigIntMoney` / `parseMinorUnits` helpers | Universal |
| `src/ports/relocationAdvisorPort.ts` | Provider-agnostic `RelocationAdvisorPort` replacing vendor-coupled AI backend routes | Universal |
| `src/utils/geoUtils.ts` | Haversine distance (`EPSG:4326`), organic 15-min walkability circle, multi-modal commute & rush-hour surge modeling | Universal |
| `src/utils/matchingEngine.ts` | Dual-commute, school, vibe slider, and walkability candidate scoring (`recalculateCandidateMatch`, `scoreAndSortCandidates`) | Universal |
| `src/utils/mortgageCalculator.ts` | Fixed-rate amortization, ZA municipal rates, sectional-title levies, and PMI using `bigint` cents & integer basis points (`bps`) | Universal |
| `src/utils/solarPotential.ts` | Regional irradiance, southern/northern hemisphere azimuth orientation, and `bigint` cents annual electricity savings | Universal |
| `src/utils/walkabilityBoundary.ts` | 24-vertex POI-modulated 15-minute pedestrian GeoJSON `Polygon` isochrone builder | Universal |
| `src/utils/walkabilityHeatmap.ts` | Concentric 5/10/15-min rings, hexagonal grid intensity cells, GeoJSON `FeatureCollection`, and Deck.gl `HeatmapLayer` points | Universal |
| `src/utils/amenities.ts` | Deterministic property amenity derivation and must-have filtering | Universal |
| `src/utils/baselineProfiles.ts` | Offline climate resiliency & vibe radar baseline calculators | Universal |
| `src/utils/sovereignMapsLoader.ts` | `SovereignMaps3DConfigPort`: zero-key sovereign maps service config (`SOVEREIGN_MAPS_URL` / `VITE_SOVEREIGN_MAPS_URL`, default `http://127.0.0.1:8182`), OSM ODbL attribution, optional slippy tile templates | Browser |
| `src/utils/sovereignPalette.ts` | `[INV-TOKENS-ONLY]` CSS custom property palette with system-color fallbacks for the map shells | Browser |
| `src/utils/sovereignIcons.tsx` | Zero-dependency inline SVG icon set for the map shells | Browser |
| `src/utils/commuteProjection.ts` | Deterministic Web Mercator fit projection (project/unproject) for the offline commute schematic | Universal |
| `src/utils/commuteTraffic.ts` | Seeded commuter-corridor traffic density model (`buildTrafficDensityPoints`) | Universal |
| `src/utils/useCommuteNarration.ts` | Provider-agnostic commute audio briefing lifecycle hook (`RelocationAdvisorPort` or app endpoint) | React Browser |
| `src/services/curatedSouthAfricaData.ts` | Curated Cape Town, Johannesburg, and Durban residential enclaves (`priceCents: bigint`) | Universal |
| `src/services/priceTrendService.ts` | 6-month neighborhood median price trend synthesis (`bigint` cents) | Universal |
| `src/components/SwipeCommuteMapOverlay.tsx` | Sovereign offline SVG commute schematic: traffic density corridors, hub focus, 15-min walkability polygon with vertex editing, audio briefing | React Browser |
| `src/components/StreetViewOverlay.tsx` | Sovereign deterministic ground-level entrance preview facing property entrance bearing (drag/keyboard look-around, zero external imagery) | React Browser |
| `src/components/Tour3DNavigationOverlay.tsx` | 3D camera compass, glide, tilt, and zoom controls | React Browser |
| `relocation.test.ts` | Native Node v26 unit test suite covering geo, matching, walkability, solar, mortgage, and SA price trends | Node Test |

## Usage Example

```ts
import { calculateMortgageEstimate } from './src/utils/mortgageCalculator.ts';
import { buildWalkabilityRadiusBoundary } from './src/utils/walkabilityBoundary.ts';
import { computeSolarPotential } from './src/utils/solarPotential.ts';
import { buildMedianPriceTrends } from './src/services/priceTrendService.ts';
import { CAPE_TOWN_ENCLAVES } from './src/services/curatedSouthAfricaData.ts';

const enclave = CAPE_TOWN_ENCLAVES[0]; // Camps Bay (priceCents: 1185000000n = R 11,850,000.00)
console.log(enclave.name, enclave.priceCents);
```

## Integration & Graduation Plan

- **Target Layer**: `L2` (Real-estate / Urban Spatial Intelligence domain).
- **AI Port**: Implement `RelocationAdvisorPort` with sovereign LLM/TTS adapters (e.g., Qwen2.5 + Kokoro ONNX) and pass `advisorPort` to `SwipeCommuteMapOverlay`.
- **Financial Precision (`[INV-ZAR-CENTS]`)**: All property prices, down payments, loan principals, monthly levies, taxes, solar savings, and median price trends are stored and computed in `bigint` cents with integer basis points (`bps`) for rates.

## Constitutional Compliance

- **Typography (`[INV-TYPOGRAPHY]`)**: Zero `U+2014` em-dashes and zero `U+2013` en-dashes.
- **Map Sovereignty (`[INV-MAP-SOVEREIGN]`)**: Zero Google Maps SDK imports, zero vendor map JS API symbols, zero API keys; deterministic offline SVG rendering with OSM ODbL attribution.
- **Sovereign AI**: Zero Google GenAI SDK imports or Gemini REST endpoints (`RelocationAdvisorPort`).
- **Money (`[INV-ZAR-CENTS]`)**: Enforced `bigint` minor units (`zar_cents = "enforced-bigint"`).
- **License Posture**: `proprietary-commercial`.

## Verification

```bash
node --test stash/geospatial/deckgl-3d-relocation/relocation.test.ts
```
