# Deck.gl 3D Neighborhood Relocation (`stash/geospatial/deckgl-3d-relocation`)

3D neighborhood matching, dual-workplace commute and rush-hour impact modeling, 15-minute pedestrian walkability GeoJSON boundaries, Deck.gl `HeatmapLayer` hex-grid datasets, TerraDraw polygon editing, rooftop solar estimation, South African enclave data, and `bigint` minor-unit mortgage and price trend calculators.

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
| `src/utils/maps3dLoader.ts` | `Maps3DConfigPort` dynamic loader for Google Maps 3D / Places / Marker libraries | Browser |
| `src/services/curatedSouthAfricaData.ts` | Curated Cape Town, Johannesburg, and Durban residential enclaves (`priceCents: bigint`) | Universal |
| `src/services/priceTrendService.ts` | 6-month neighborhood median price trend synthesis (`bigint` cents) | Universal |
| `src/components/SwipeCommuteMapOverlay.tsx` | Deck.gl `GoogleMapsOverlay` + `HeatmapLayer` + TerraDraw interactive boundary overlay | React Browser |
| `src/components/StreetViewOverlay.tsx` | Interactive Street View panorama facing property entrance bearing | React Browser |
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
- **Sovereign AI**: Zero Google GenAI SDK imports or Gemini REST endpoints (`RelocationAdvisorPort`).
- **Money (`[INV-ZAR-CENTS]`)**: Enforced `bigint` minor units (`zar_cents = "enforced-bigint"`).
- **License Posture**: `proprietary-commercial`.

## Verification

```bash
node --test stash/geospatial/deckgl-3d-relocation/relocation.test.ts
```
