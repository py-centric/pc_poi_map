# Implementation Plan: `pc_poi_map` (001-pc-poi-map)

## Architecture Phases

1. **Shared Test Vectors**: Author `test_vectors/poi_map_vectors.json` covering haversine, bbox, SAST opening hours (normal + midnight wrap + 24h), filtering, ranking with promoted cap, zoom grid clustering, crowd freshness decay, and radar normalization.
2. **Core Pure Modules (TS + Dart parity)**:
   - `types` / `models`: `Poi`, `OpeningHoursWindow`, `PoiFilter`, `RankContext`, `ClusterNode`, `BBox`, `CrowdReport`, `RadarAxis`, `HeatmapLayerConfig`, `Cents`, JSON codec (`schemaVersion: 1`).
   - `geo`: Haversine meters, bbox compute/contains/expand/intersects.
   - `hours`: Fixed UTC+2 (`Africa/Johannesburg`) evaluator with midnight spillover.
   - `filter`: Composable predicate pipeline.
   - `ranking`: Pluggable `PoiScorer` + default deterministic scorer + `maxPromoted` cap.
   - `clustering`: Web Mercator grid-cell clustering sorted deterministically.
   - `analytics`: 24x7 histogram, exponential half-life crowd decay, radar normalization, MapLibre heatmap layer builder.
3. **Ports & Web UI (`@pycentric/poi-map`)**:
   - `MapProviderPort` + `FakeMapProvider` + MapLibre config types.
   - Components: `PoiMap`, `PoiCard`, `PoiFilterPanel`, `PoiDetailPanel`, `PopularTimesChart`, `AttributeRadar`, `HeatmapLayer`.
   - Token map bound strictly to `@pycentric/m3e-web-kit` CSS variables.
4. **Ports & Flutter UI (`pc_poi_map`)**:
   - `MapProviderPort` + `FakeMapProvider`.
   - Widgets: `PoiMapView`, `PoiCard`, `PoiFilterSheet`, `PopularTimesChart` (`CustomPainter`).
5. **Verification**: Run `tsc`, `vitest`, `flutter analyze`, `flutter test`, and em-dash audit.
