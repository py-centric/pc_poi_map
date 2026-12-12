# `pc_poi_map`

Layer 1 shared Point-of-Interest (POI) map, filtering, deterministic ranking, clustering,
popular-times analytics, and attribute radar library for Web (`@pycentric/poi-map`) and
Flutter (`pc_poi_map`).

- **Layer**: `layer1_core_platform`
- **License**: `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial`
- **Map Engine**: Provider-agnostic via `MapProviderPort` (MapLibre + OSM/PMTiles; zero Google Maps SDK).

## Packages

| Package | Path | Runtime |
|---|---|---|
| `@pycentric/poi-map` | `web/` | React 19, TypeScript strict |
| `pc_poi_map` | `flutter/` | Dart >=3.5.0, Flutter |
| Shared test vectors | `test_vectors/poi_map_vectors.json` | Verified by Vitest and `flutter_test` |

## Quick Start

### Web (`@pycentric/poi-map`)

```tsx
import {
  PoiMap,
  PoiFilterPanel,
  FakeMapProvider,
  filterPois,
  rankPois,
  type Poi,
  type PoiFilter,
} from '@pycentric/poi-map';

const provider = new FakeMapProvider();

export function PoiExplorer({ pois, filter, onFilter }: {
  pois: Poi[];
  filter: PoiFilter;
  onFilter: (next: PoiFilter) => void;
}) {
  const filtered = filterPois(pois, filter);
  const ranked = rankPois(filtered, { nowMs: Date.now(), maxPromoted: 2 });
  return (
    <div>
      <PoiFilterPanel value={filter} categories={['cafe', 'coworking']} onChange={onFilter} />
      <PoiMap pois={ranked.map((r) => r.poi)} provider={provider} zoom={13} />
    </div>
  );
}
```

### Flutter (`pc_poi_map`)

```dart
import 'package:flutter/material.dart';
import 'package:pc_poi_map/pc_poi_map.dart';

Widget buildPoiMap(List<Poi> pois, MapProviderPort provider) {
  final filtered = filterPois(pois, const PoiFilter(hasBackupPower: true));
  final ranked = rankPois(filtered, RankContext(nowMs: DateTime.now().millisecondsSinceEpoch));
  return PoiMapView(
    pois: ranked.map((r) => r.poi).toList(),
    provider: provider,
    zoom: 13,
  );
}
```

## Verification

```bash
cd web && npm install && npx tsc --noEmit && npx vitest run
cd flutter && flutter pub get && flutter analyze && flutter test
```

## CI

`.github/workflows/ci.yml` runs the web typecheck and Vitest suite plus Flutter analyze and test. Cordon validation is available through `task` and the Tea smoke contract.
