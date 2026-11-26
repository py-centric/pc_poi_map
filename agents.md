# agents.md - `pc_poi_map`

AI agent governance contract for `pc_poi_map` (`layer1_core_platform`).

## Constitutional Invariants

- `[INV-NO-EMDASH]`: Zero Unicode em-dash (U+2014) or en-dash (U+2013) in all tracked files.
- `[INV-MAP-SOVEREIGN]`: All map rendering goes through `MapProviderPort` (MapLibre + OSM/PMTiles). Zero Google Maps SDK imports.
- `[INV-NO-BROWSER-AI]`: Zero `@google/genai`, OpenAI, or LLM SDK imports. Zero API keys.
- `[INV-TOKENS-ONLY]`: Web components use `@pycentric/m3e-web-kit` CSS custom properties (`var(--pc-*)`, `var(--md-sys-color-*)`, `var(--m3e-shape-*)`); Flutter widgets use `Theme.of(context).colorScheme`. No raw hex color literals in UI components.
- `[INV-MONEY-CENTS]`: Any monetary fields (such as promoted listing budgets or day-pass fees) use integer ZAR cents (`Cents` in TS, `int` in Dart).
- `[INV-LICENSE-OSI]`: Dual-licensed `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial`; only OSI-permissive dependencies (MIT/BSD/Apache-2.0/ISC).
- `[INV-PARITY-VECTORS]`: Core TS and Dart engines must pass identical assertions against `test_vectors/poi_map_vectors.json`.
- `[INV-SIZE-LIMIT]`: Keep source files at or below 400 lines and cyclomatic complexity at or below 10 per function.
- `[INV-A11Y-AA]`: WCAG 2.2 AA minimum (keyboard operable, ARIA roles/labels, accessible table fallbacks for SVG charts, accessible list view alternative for map, 44px touch targets).

## Ownership & Scope

- Owns POI domain models, filter engine, ranking hook, grid clustering, bbox utilities, 24x7 popular-times & crowd decay, radar normalization, heatmap layer builder, and MapProviderPort UI shells.
- Does NOT own generic MapLibre corridor tokens (`pc_geo_maps_react`) or econometric/Huff spatial math (`pc_quant_spatial_web`).

## Canonical Commands

```bash
task audit
task lint
task test
cd web && npx tsc --noEmit && npx vitest run
cd flutter && flutter pub get && flutter analyze && flutter test
```
