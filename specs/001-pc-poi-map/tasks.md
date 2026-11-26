# Tasks: `pc_poi_map` (001-pc-poi-map)

- [x] T01: Scaffold repo skeleton (`README.md`, `LICENSE`, `agents.md`, `design.md`, `pc.toml`, `Taskfile.yml`, `.gitignore`, Speckit files).
- [x] T02: Author shared `test_vectors/poi_map_vectors.json`.
- [x] T03: Implement TypeScript core (`web/src/core/*`) and `MapProviderPort` (`web/src/ports/mapProvider.ts`).
- [x] T04: Implement React 19 components (`PoiMap`, `PoiCard`, `PoiFilterPanel`, `PoiDetailPanel`, `PopularTimesChart`, `AttributeRadar`, `HeatmapLayer`).
- [x] T05: Write Vitest tests for TS core (including shared vectors) and components (render, keyboard, a11y).
- [x] T06: Implement Dart core (`flutter/lib/src/core/*`) and `MapProviderPort`.
- [x] T07: Implement Flutter widgets (`PoiMapView`, `PoiCard`, `PoiFilterSheet`, `PopularTimesChart`).
- [x] T08: Write Flutter tests for Dart core (including shared vectors) and widgets.
- [x] T09: Verify `npx tsc --noEmit && npx vitest run` and `flutter pub get && flutter analyze && flutter test`.
