# Specification: `pc_poi_map` (001-pc-poi-map)

- **Status**: Approved for Implementation
- **Layer**: `layer1_core_platform`
- **Platform Spec**: `docs/subsystems/layer1_core_platform/pc_poi_map.md` (`PYC-SPEC-L1-POIMAP-01`)

## User Stories

- **US-01 (Filter POIs)**: As a mobile or web user, I want to filter POIs by category, minimum rating, open-now status in `Africa/Johannesburg` (including midnight-wrapping venues), backup power availability, and distance radius so I only see usable venues during load shedding or late hours.
- **US-02 (Rank POIs with Promoted Cap)**: As a product owner, I want pluggable deterministic POI ranking with a strict promoted-listing cap so sponsored venues never crowd out organic high-relevance results.
- **US-03 (Deterministic Clustering & BBox)**: As a map consumer, I want deterministic zoom-level grid clustering and bounding-box utilities so map pins remain stable across re-renders and match between web and Flutter.
- **US-04 (Crowd & Attribute Analytics)**: As a user evaluating a venue, I want a 24x7 popular-times chart with live crowd freshness decay and a normalized attribute radar chart with accessible table fallbacks.
- **US-05 (Provider-Agnostic Map Shell)**: As a platform engineer, I want map rendering isolated behind `MapProviderPort` so MapLibre/PMTiles can be swapped or faked in tests with zero Google Maps SDK dependencies.

## Acceptance Criteria

- **AC1**: `test_vectors/poi_map_vectors.json` passes identically in both TypeScript (Vitest) and Dart (`flutter test`).
- **AC2**: `isOpenAt` accurately evaluates `Africa/Johannesburg` (UTC+2) windows including midnight wrap (e.g., `22:00` to `02:00` evaluated at `01:15` SAST next day).
- **AC3**: `rankPois` supports custom scorer hooks, deterministic tie-breaking by `id`, and enforces `maxPromoted` without dropping POIs.
- **AC4**: `PopularTimesChart` and `AttributeRadar` render pure SVG (zero `recharts`) with accessible `<table>` fallbacks; Flutter `PopularTimesChart` uses `CustomPainter`.
- **AC5**: `PoiMap` and `PoiMapView` operate strictly through `MapProviderPort` and provide an accessible list-view alternative.
- **AC6**: Zero Unicode em/en-dashes, zero raw hex color literals in UI components, zero `@google/genai`, zero Google Maps SDK.

## Invariants

- `[INV-NO-EMDASH]`, `[INV-MAP-SOVEREIGN]`, `[INV-NO-BROWSER-AI]`, `[INV-TOKENS-ONLY]`, `[INV-MONEY-CENTS]`, `[INV-PARITY-VECTORS]`, `[INV-A11Y-AA]`, `[INV-SIZE-LIMIT]`.

## Out of Scope

- Tile server hosting and PMTiles generation pipelines (owned by infrastructure / `pc_geo_maps_react`).
- Huff gravity / econometric spatial demand modeling (owned by `pc_quant_spatial_web`).
- App-specific venue copy, reviews persistence, or AI vibe summaries (owned by Layer 3 apps such as `tsumbora`).

## Tea Test Sketch (`tests/tea/smoke.tea`)

```yaml
name: pc_poi_map_smoke
steps:
  - name: web_typecheck_and_unit_tests
    cli: "cd web && npx tsc --noEmit && npx vitest run"
    expect_exit_code: 0
  - name: flutter_analyze_and_unit_tests
    cli: "cd flutter && flutter analyze && flutter test"
    expect_exit_code: 0
```
