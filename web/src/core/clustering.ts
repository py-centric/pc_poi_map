import { clamp } from './analytics.js';
import { computeBBox } from './geo.js';
import type { ClusterNode, Poi } from './types.js';

const MAX_MERCATOR_LAT = 85.05112878;

function projectToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = 256 * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const clampedLat = clamp(lat, -MAX_MERCATOR_LAT, MAX_MERCATOR_LAT);
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function buildCellNode(key: string, members: Poi[]): ClusterNode {
  members.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const bbox = computeBBox(members)!;
  if (members.length === 1) {
    const sole = members[0]!;
    return {
      id: sole.id,
      isCluster: false,
      lat: sole.lat,
      lng: sole.lng,
      count: 1,
      memberIds: [sole.id],
      bbox,
    };
  }
  const lat = members.reduce((acc, m) => acc + m.lat, 0) / members.length;
  const lng = members.reduce((acc, m) => acc + m.lng, 0) / members.length;
  return {
    id: `cluster:${key}`,
    isCluster: true,
    lat,
    lng,
    count: members.length,
    memberIds: members.map((m) => m.id),
    bbox,
  };
}

export function clusterPois(
  pois: readonly Poi[],
  zoom: number,
  cellSizePx = 64,
): ClusterNode[] {
  if (cellSizePx <= 0) {
    throw new RangeError('cellSizePx must be positive');
  }
  const z = Math.max(0, Math.floor(zoom));
  const buckets = new Map<string, Poi[]>();

  for (const poi of pois) {
    const { x, y } = projectToWorldPx(poi.lat, poi.lng, z);
    const gx = Math.floor(x / cellSizePx);
    const gy = Math.floor(y / cellSizePx);
    const key = `${z}:${gx}:${gy}`;
    const list = buckets.get(key);
    if (list) {
      list.push(poi);
    } else {
      buckets.set(key, [poi]);
    }
  }

  const nodes: ClusterNode[] = [];
  for (const [key, members] of buckets.entries()) {
    nodes.push(buildCellNode(key, members));
  }
  nodes.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return nodes;
}
