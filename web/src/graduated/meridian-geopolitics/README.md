# Meridian Geopolitics & Strategic Alliances Atlas (`stash/geospatial/meridian-geopolitics`)

Pure TypeScript geopolitical analytics, strategic alliance modeling, 6-projection `d3-geo` cartography, bilateral treaty `d3-force` network layout, conflict & sovereign risk scoring, historical 1914-2026 alliance timeline, accessible screen-reader/TTS map summarization, map annotation math, and PNG export metadata builders.

## Source & Graduation

- **Source Archive**: `meridian---world-politics-&-strategic-alliances-atlas.zip` (`server.ts` excluded; zero Google GenAI SDK coupling)
- **Recommended Layer**: `L2`
- **Status**: `graduated`
- **Graduated Targets**:
  - `pc_fintech_rails/web_portal/src/graduated/meridian-geopolitics` (primary)
  - `pc_talent_match/ui/src/graduated/meridian-geopolitics`
  - `pc_poi_map/web/src/graduated/meridian-geopolitics`
- **Peer Dependencies**: `d3-geo`, `d3-force`

## Component Inventory

### Data Modules (`src/data/`, 6 files)

| Path | Purpose |
|---|---|
| `src/data/alliances.ts` | 14 strategic alliances (NATO, EU, BRICS+, SCO, QUAD, AUKUS, ASEAN, AU, G7, G20, etc.) with erasable `AllianceCategory` |
| `src/data/conflicts.ts` | Active armed conflict theaters, intensity tiers, and geopolitical risk parameters |
| `src/data/countries.ts` | 177-territory / 171-sovereign country profiles with erasable `GovernanceRegime` and `StrategicAlignment` |
| `src/data/flashpoints.ts` | Strategic chokepoints and maritime/border flashpoints |
| `src/data/gazetteer.ts` | Global city and strategic hub coordinate gazetteer |
| `src/data/timeline.ts` | Historical milestones, alliance border shifts, and frontier lines (1914-2026) |

### Utility Modules (`src/utils/`, 11 files)

| Path | Purpose |
|---|---|
| `src/utils/accessibilitySummary.ts` | Accessible TTS narration, live announcements, and tabular distribution rows across all 5 map lenses and timeline mode |
| `src/utils/annotations.ts` | SVG viewBox letterboxing inverse projection, arrow geometry, and `sessionStorage` annotation persistence |
| `src/utils/briefings.ts` | Provider-agnostic briefing context builder, safe HTTP/HTTPS URL sanitizer, and grounded briefing response parser |
| `src/utils/conflicts.ts` | Composite sovereign geopolitical risk scoring (`0-100`) and global risk summary aggregation |
| `src/utils/exportMapPng.ts` | Deterministic export slug sanitization and structured map plate metadata builder |
| `src/utils/gazetteer.ts` | Multi-entity location search across countries, capitals, and major non-capital cities |
| `src/utils/geopolitics.ts` | Feature-to-country resolution, alliance stats, dual-bloc overlap, choropleth styling, bilateral comparison, and pairwise alliance matrix |
| `src/utils/mapLegend.ts` | Dynamic legend model builder across all 5 map lenses, dual-bloc overlap, and timeline eras |
| `src/utils/projections.ts` | 6 `d3-geo` map projections (3D Globe, Natural Earth, Equal Earth, Mercator, Equirectangular, Polar Arctic) and horizon culling |
| `src/utils/timeline.ts` | Timeline year clamping (1914-2026), era/milestone navigation, and historical bloc membership resolution |
| `src/utils/treatyNetwork.ts` | Bounded `d3-force` ego-centric bilateral treaty network layout engine |

### Unit Test Suites (`src/utils/*.test.ts`, 8 files, 32 tests)

- `src/utils/accessibilityAndBriefings.test.ts` (4 tests)
- `src/utils/annotations.test.ts` (4 tests)
- `src/utils/exportMapPng.test.ts` (3 tests)
- `src/utils/geopolitics.test.ts` (8 tests)
- `src/utils/legendAndCompare.test.ts` (2 tests)
- `src/utils/newFeatures.test.ts` (3 tests)
- `src/utils/projections.test.ts` (4 tests)
- `src/utils/timeline.test.ts` (4 tests)

## Constitutional Compliance

- **Typography (`[INV-TYPOGRAPHY]`)**: Zero Unicode em-dashes (`U+2014`) and zero en-dashes (`U+2013`).
- **Sovereign AI**: Zero Google GenAI SDK imports or Gemini REST endpoints (`server.ts` excluded).
- **Erasable TypeScript**: All enums (`AllianceCategory`, `GovernanceRegime`, `StrategicAlignment`) converted to `as const` objects with companion type aliases; explicit `.ts` extensions and `type` import modifiers for native Node v26 `--experimental-strip-types` execution.
- **License Posture**: `proprietary-commercial`.

## Verification

```bash
node --experimental-strip-types --test src/utils/*.test.ts
```
