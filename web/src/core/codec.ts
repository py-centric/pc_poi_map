import { SCHEMA_VERSION, type Poi, type PoiCollectionEnvelope } from './types.js';

export function serializePoiCollection(pois: readonly Poi[]): string {
  const envelope: PoiCollectionEnvelope = {
    schemaVersion: SCHEMA_VERSION,
    pois,
  };
  return JSON.stringify(envelope);
}

export function deserializePoiCollection(raw: string): Poi[] {
  const parsed = JSON.parse(raw) as Partial<PoiCollectionEnvelope>;
  if (parsed.schemaVersion !== SCHEMA_VERSION || !Array.isArray(parsed.pois)) {
    throw new Error(`Unsupported POI collection schemaVersion: ${String(parsed.schemaVersion)}`);
  }
  return parsed.pois.map((item) => {
    if (typeof item.id !== 'string' || typeof item.lat !== 'number' || typeof item.lng !== 'number') {
      throw new Error('Malformed POI record in collection');
    }
    return item;
  });
}
