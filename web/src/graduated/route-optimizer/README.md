# Geospatial Route Optimizer (`stash/geospatial/route-optimizer`)

Multi-vehicle VRP/TSP route optimization, geographic fleet clustering, time-window shift validation, terrain elevation & EV battery depletion modeling, idle-gap recovery, shareable route links, and CSV/PDF driver manifest exports with South African Gauteng operational fixtures.

## Component Inventory

| Path | Purpose | Runtime Scope |
|---|---|---|
| `src/types.ts` | Erasable TypeScript fleet & VRP contracts with `[INV-ZAR-CENTS]` `bigint` minor-unit fields and `formatMinorUnits` / `parseMinorUnits` helpers | Universal |
| `src/ports/routeNarrativePort.ts` | Provider-agnostic `RouteNarrativePort` replacing vendor-coupled AI dispatch/news calls | Universal |
| `src/utils/tspSolver.ts` | Distance matrix builder, polar/NS/EW fleet clustering (`clusterStopsGeographically`), `calculateFleetRouteResult` (`revenueCents: bigint`), and `validateTimeWindows` / `validateFleet` | Universal |
| `src/utils/geoUtils.ts` | Haversine distance, road winding multiplier, Google encoded polyline decoder, Bezier curve interpolation, densifier, and 2D convex hull | Universal |
| `src/utils/elevationUtils.ts` | Terrain elevation modeling (including Gauteng Witwatersrand ridge), steep incline grade penalty, EV battery depletion curves, and severe weather hazard evaluator | Universal |
| `src/utils/routeGapsFinder.ts` | Detects >= 20m fleet idle windows and synthesizes corridor-adjacent on-demand stops (`serviceCostCents: bigint`) | Universal |
| `src/utils/serviceTypeFilter.ts` | Multi-industry stop service category classifier and filter count builder | Universal |
| `src/utils/indexedDbCache.ts` | Offline IndexedDB route snapshot persistence | Browser |
| `src/utils/shareRouteLink.ts` | Compact Base64Url route serializer (`scCents` string wire format) and deterministic short-code generator | Universal / Browser |
| `src/utils/itineraryExporter.ts` | Multi-vehicle itinerary section builder (`buildExportSections`), RFC 4180 CSV builder (`buildItineraryCsvContent`), and lazy-loaded PDF manifest exporter | Universal / Browser |
| `src/data/gautengStops.ts` | South African Gauteng field-service stops with Highveld altitudes and `serviceCostCents: bigint` | Universal |
| `src/data/chargingStations.ts` | DC fast-charging hubs (including Gauteng Sandton/Midrand/Pretoria/Centurion) with `pricePerKwhCents: bigint` | Universal |
| `routeOptimizer.test.ts` | Native Node v26 unit test suite covering VRP clustering, time windows, elevation/EV depletion, idle gaps, sharing, and CSV export | Node Test |

## Usage Example

```ts
import { calculateFleetRouteResult, validateFleet } from './src/utils/tspSolver.ts';
import { buildItineraryCsvContent } from './src/utils/itineraryExporter.ts';
import { GAUTENG_STOPS } from './src/data/gautengStops.ts';

const depot = {
  ...GAUTENG_STOPS[0],
  id: 'depot',
  order: 0,
  name: 'Gauteng Fleet Dispatch HQ',
  serviceCostCents: 0n,
  durationMin: 0,
  timeWindow: { start: '08:00', end: '20:00' },
};

const fleet = calculateFleetRouteResult([depot, ...GAUTENG_STOPS.slice(0, 6)], 2);
const validation = validateFleet(fleet.vehicleRoutes ?? [], 480);
console.log({
  vehicles: fleet.vehicleRoutes?.length,
  maxShift: validation.formattedMaxShift,
  totalRevenueCents: fleet.vehicleRoutes?.reduce((acc, v) => acc + v.revenueCents, 0n),
});
```

## Integration & Graduation Plan

- **Target Layer**: `L2` (Logistics & Field Fleet Optimization domain).
- **AI Port**: Implement `RouteNarrativePort` using sovereign LLM / SearXNG adapters for localized traffic/operations briefings.
- **Financial Precision (`[INV-ZAR-CENTS]`)**: All stop fees (`serviceCostCents`), vehicle totals (`revenueCents`), service option tariffs (`costCents`), and EV charging rates (`pricePerKwhCents`) are stored and aggregated as `bigint` cents.

## Constitutional Compliance

- **Typography (`[INV-TYPOGRAPHY]`)**: Zero `U+2014` em-dashes and zero `U+2013` en-dashes.
- **Sovereign AI**: Zero Google GenAI SDK imports or Gemini REST URLs (`RouteNarrativePort`).
- **Money (`[INV-ZAR-CENTS]`)**: Enforced `bigint` minor units (`zar_cents = "enforced-bigint"`).
- **License Posture**: `proprietary-commercial`.

## Verification

```bash
node --test stash/geospatial/route-optimizer/routeOptimizer.test.ts
```
