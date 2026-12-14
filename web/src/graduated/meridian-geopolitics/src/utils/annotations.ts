import { type GeoProjection } from 'd3-geo';
import {
  type GlobeRotation,
  type MapProjectionId,
  SVG_MAP_HEIGHT,
  SVG_MAP_WIDTH,
  wrapLongitude,
} from './projections.ts';

export const ANNOTATION_STORAGE_KEY = 'meridian_atlas_annotations_v1';

export type AnnotationColor = '#181614' | '#991B1B' | '#1E3A8A' | '#14532D';

export type DrawingToolMode = 'pan' | 'label' | 'arrow';

export const ANNOTATION_COLOR_OPTIONS: Array<{
  value: AnnotationColor;
  label: string;
}> = [
  { value: '#181614', label: 'Archival Ink' },
  { value: '#991B1B', label: 'Crimson Border' },
  { value: '#1E3A8A', label: 'Lapis Maritime' },
  { value: '#14532D', label: 'Forest Terrain' },
];

export interface MapTextAnnotation {
  id: string;
  kind: 'label';
  coordinates: [number, number]; // [lon, lat]
  text: string;
  color: AnnotationColor;
  createdAt: number;
}

export interface MapArrowAnnotation {
  id: string;
  kind: 'arrow';
  startCoordinates: [number, number]; // [lon, lat]
  endCoordinates: [number, number]; // [lon, lat]
  text: string;
  color: AnnotationColor;
  createdAt: number;
}

export type MapAnnotation = MapTextAnnotation | MapArrowAnnotation;

export interface SvgRectBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MapCameraState {
  k: number;
  x: number;
  y: number;
}

const VALID_COLORS = new Set<string>(
  ANNOTATION_COLOR_OPTIONS.map((opt) => opt.value)
);

export function isValidAnnotationColor(value: unknown): value is AnnotationColor {
  return typeof value === 'string' && VALID_COLORS.has(value);
}

export function isValidLonLat(value: unknown): value is [number, number] {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [lon, lat] = value;
  return (
    typeof lon === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -180 &&
    lon <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

/**
 * Converts client pointer coordinates (clientX, clientY) into SVG viewBox coordinates,
 * accounting for `preserveAspectRatio="xMidYMid meet"` letterboxing.
 */
export function clientPointToSvgViewBox(
  clientX: number,
  clientY: number,
  rect: SvgRectBounds,
  viewBoxWidth: number = SVG_MAP_WIDTH,
  viewBoxHeight: number = SVG_MAP_HEIGHT
): [number, number] | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const scale = Math.min(rect.width / viewBoxWidth, rect.height / viewBoxHeight);
  if (scale <= 0) return null;

  const renderedWidth = viewBoxWidth * scale;
  const renderedHeight = viewBoxHeight * scale;
  const offsetX = rect.left + (rect.width - renderedWidth) / 2;
  const offsetY = rect.top + (rect.height - renderedHeight) / 2;

  const svgX = (clientX - offsetX) / scale;
  const svgY = (clientY - offsetY) / scale;
  return [svgX, svgY];
}

/**
 * Unprojects SVG viewBox coordinates through the active camera transform and D3 projection
 * back to geographic `[lon, lat]` coordinates. Returns `null` if outside the projection horizon.
 */
export function svgViewBoxToLonLat(
  svgPoint: [number, number],
  camera: MapCameraState,
  baseYShift: number,
  projection: GeoProjection,
  projectionId: MapProjectionId,
  _rotation: GlobeRotation,
  viewBoxWidth: number = SVG_MAP_WIDTH,
  viewBoxHeight: number = SVG_MAP_HEIGHT
): [number, number] | null {
  if (camera.k <= 0) return null;
  const mapX = (svgPoint[0] - camera.x) / camera.k;
  const mapY = (svgPoint[1] - (camera.y + baseYShift)) / camera.k;

  if (projectionId === 'globe') {
    const padX = 16;
    const padY = 16;
    const radius = Math.min(viewBoxWidth - padX * 2, viewBoxHeight - padY * 2) / 2;
    const cx = viewBoxWidth / 2;
    const cy = viewBoxHeight / 2 + 2;
    const dist = Math.hypot(mapX - cx, mapY - cy);
    if (dist > radius * 0.995) {
      return null;
    }
  }

  if (!projection.invert) return null;
  const inverted = projection.invert([mapX, mapY]);
  if (!inverted) return null;

  const [rawLon, rawLat] = inverted;
  if (!Number.isFinite(rawLon) || !Number.isFinite(rawLat)) return null;
  if (rawLat < -89.5 || rawLat > 89.5) return null;

  return [
    Number(wrapLongitude(rawLon).toFixed(4)),
    Number(Math.max(-89, Math.min(89, rawLat)).toFixed(4)),
  ];
}

/**
 * Computes SVG polygon points (`"x1,y1 x2,y2 x3,y3"`) and shortened shaft endpoint
 * for a crisp directional arrowhead oriented along `start -> end`.
 */
export function computeArrowGeometry(
  start: [number, number],
  end: [number, number],
  headLength: number,
  headHalfWidth: number
): {
  shaftEnd: [number, number];
  headPoints: string;
  midpoint: [number, number];
  length: number;
} {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);

  if (length < 0.001) {
    return {
      shaftEnd: end,
      headPoints: `${end[0]},${end[1]} ${end[0]},${end[1]} ${end[0]},${end[1]}`,
      midpoint: [start[0], start[1]],
      length: 0,
    };
  }

  const ux = dx / length;
  const uy = dy / length;
  const px = -uy;
  const py = ux;

  const effectiveHeadLen = Math.min(headLength, length * 0.65);
  const effectiveHalfWidth = Math.min(headHalfWidth, effectiveHeadLen * 0.72);

  const baseX = end[0] - ux * effectiveHeadLen;
  const baseY = end[1] - uy * effectiveHeadLen;

  const leftX = baseX + px * effectiveHalfWidth;
  const leftY = baseY + py * effectiveHalfWidth;
  const rightX = baseX - px * effectiveHalfWidth;
  const rightY = baseY - py * effectiveHalfWidth;

  // Slightly tuck shaft end inside the arrowhead base so there is no gap
  const shaftEnd: [number, number] = [
    end[0] - ux * (effectiveHeadLen * 0.75),
    end[1] - uy * (effectiveHeadLen * 0.75),
  ];

  return {
    shaftEnd,
    headPoints: `${end[0].toFixed(2)},${end[1].toFixed(2)} ${leftX.toFixed(
      2
    )},${leftY.toFixed(2)} ${rightX.toFixed(2)},${rightY.toFixed(2)}`,
    midpoint: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2],
    length,
  };
}

export function createAnnotationId(prefix: 'lbl' | 'arr'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function serializeAnnotations(annotations: MapAnnotation[]): string {
  return JSON.stringify(annotations);
}

export function deserializeAnnotations(raw: string | null): MapAnnotation[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid: MapAnnotation[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.id !== 'string' || !rec.id) continue;
      const color: AnnotationColor = isValidAnnotationColor(rec.color)
        ? rec.color
        : '#181614';
      const createdAt =
        typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt)
          ? rec.createdAt
          : 0;

      if (rec.kind === 'label') {
        if (!isValidLonLat(rec.coordinates)) continue;
        if (typeof rec.text !== 'string' || !rec.text.trim()) continue;
        valid.push({
          id: rec.id,
          kind: 'label',
          coordinates: [rec.coordinates[0], rec.coordinates[1]],
          text: rec.text.trim().slice(0, 80),
          color,
          createdAt,
        });
      } else if (rec.kind === 'arrow') {
        if (
          !isValidLonLat(rec.startCoordinates) ||
          !isValidLonLat(rec.endCoordinates)
        ) {
          continue;
        }
        const text =
          typeof rec.text === 'string' ? rec.text.trim().slice(0, 80) : '';
        valid.push({
          id: rec.id,
          kind: 'arrow',
          startCoordinates: [rec.startCoordinates[0], rec.startCoordinates[1]],
          endCoordinates: [rec.endCoordinates[0], rec.endCoordinates[1]],
          text,
          color,
          createdAt,
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function loadSessionAnnotations(
  storage?: Pick<Storage, 'getItem'> | null
): MapAnnotation[] {
  try {
    const targetStorage =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
    if (!targetStorage) return [];
    return deserializeAnnotations(
      targetStorage.getItem(ANNOTATION_STORAGE_KEY)
    );
  } catch {
    return [];
  }
}

export function saveSessionAnnotations(
  annotations: MapAnnotation[],
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const targetStorage =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;
    if (!targetStorage) return;
    targetStorage.setItem(
      ANNOTATION_STORAGE_KEY,
      serializeAnnotations(annotations)
    );
  } catch {
    // Ignore storage quota or sandbox restrictions gracefully
  }
}
