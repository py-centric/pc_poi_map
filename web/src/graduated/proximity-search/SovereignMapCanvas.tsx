import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Coordinates, MapStyleOption } from './types.ts';
import { latLngToScreenPixel } from './distance.ts';
import {
  clampZoom, graticuleLines, MAX_MAP_ZOOM, MIN_MAP_ZOOM, panViewport, scaleBar,
  screenPixelToLatLng, visibleTiles, zoomViewport, type MapViewport,
} from './sovereignViewport.ts';
import { buildSovereignTileUrl, OSM_COPYRIGHT_URL } from './sovereignMaps.ts';
import { sovereignPalette } from './mapTheme.ts';
import { MapIcon } from './mapIcons.tsx';
import { MapMarkerGlyph, type SovereignMarker } from './MapMarkerGlyph.tsx';
import { useContainerSize } from './useContainerSize.ts';

/**
 * Sovereign Interactive Map canvas: a deterministic offline SVG viewport with
 * pan/zoom, interactive pins, route polylines, polygon overlays, an HTML
 * InfoWindow popup, and the mandatory OSM ODbL attribution footer. When a
 * sovereign tile service is explicitly configured and online, raster tiles
 * render beneath the vector overlay; any tile failure silently keeps the
 * offline basemap. Zero Google SDK symbols, zero API keys.
 */

export type { SovereignMarker } from './MapMarkerGlyph.tsx';

export interface SovereignRouteOverlay {
  id: string;
  path: Coordinates[];
  color: string;
  casingColor?: string;
  width?: number;
  dash?: string;
}

export interface SovereignPolygonOverlay {
  id: string;
  points: Coordinates[];
  stroke: string;
  fill: string;
  fillOpacity?: number;
  dash?: string;
  editable?: boolean;
}

export interface SovereignHeatPoint {
  position: Coordinates;
  weight: number;
}

export interface SovereignMapCanvasProps {
  viewport: MapViewport;
  onViewportChange: (next: MapViewport) => void;
  markers?: SovereignMarker[];
  routes?: SovereignRouteOverlay[];
  polygons?: SovereignPolygonOverlay[];
  heatPoints?: SovereignHeatPoint[];
  heatColor?: string;
  isDarkMode?: boolean;
  mapStyle?: MapStyleOption;
  remoteTilesEnabled?: boolean;
  tileUrlTemplate?: string;
  attribution: string;
  onMarkerSelect?: (marker: SovereignMarker) => void;
  onBackgroundClick?: () => void;
  onPolygonVertexDrag?: (polygonId: string, vertexIndex: number, position: Coordinates) => void;
  popup?: { markerId: string; content: React.ReactNode } | null;
  offlineChip?: string | null;
  ariaLabel?: string;
  children?: React.ReactNode;
}

const CANVAS_CSS = `
.pc-sovmap-pin { cursor: pointer; outline: none; }
.pc-sovmap-pin:focus-visible circle.pc-sovmap-focus { stroke-width: 3; opacity: 1; }
.pc-sovmap-pulse { animation: pc-sovmap-pulse 1.6s cubic-bezier(0, 0, 0.2, 1) infinite; transform-origin: center; transform-box: fill-box; }
.pc-sovmap-spin { animation: pc-sovmap-spin 1s linear infinite; }
@keyframes pc-sovmap-pulse { 0% { opacity: 0.7; transform: scale(0.6); } 80%, 100% { opacity: 0; transform: scale(1.8); } }
@keyframes pc-sovmap-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .pc-sovmap-pulse, .pc-sovmap-spin { animation: none; } }
`;

export function SovereignMapCanvas({
  viewport, onViewportChange, markers = [], routes = [], polygons = [], heatPoints = [],
  heatColor, isDarkMode = false, mapStyle = 'roadmap', remoteTilesEnabled = false,
  tileUrlTemplate, attribution, onMarkerSelect, onBackgroundClick, onPolygonVertexDrag,
  popup = null, offlineChip = null, ariaLabel = 'Interactive sovereign map', children,
}: SovereignMapCanvasProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const size = useContainerSize(containerRef);
  const palette = sovereignPalette(mapStyle);
  const dragRef = useRef<{ x: number; y: number; viewport: MapViewport; moved: boolean } | null>(null);
  const vertexDragRef = useRef<{ polygonId: string; index: number } | null>(null);
  const [failedTiles, setFailedTiles] = useState<ReadonlySet<string>>(new Set());
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const project = (coords: Coordinates) =>
    latLngToScreenPixel(coords.lat, coords.lng, viewport.center.lat, viewport.center.lng, viewport.zoom, size.width, size.height);
  const toPointsAttr = (path: Coordinates[]) =>
    path.map((pt) => { const p = project(pt); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ');

  // Native non-passive wheel zoom anchored at the cursor position.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const { width, height } = sizeRef.current;
      const anchor = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const delta = e.deltaY < 0 ? 0.5 : -0.5;
      onViewportChange(zoomViewport(viewportRef.current, viewportRef.current.zoom + delta, width, height, anchor));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onViewportChange]);

  const tiles = useMemo(
    () => (remoteTilesEnabled && tileUrlTemplate ? visibleTiles(viewport, size.width, size.height) : null),
    [remoteTilesEnabled, tileUrlTemplate, viewport, size]
  );
  const graticule = useMemo(() => graticuleLines(viewport, size.width, size.height), [viewport, size]);
  const sortedMarkers = useMemo(() => [...markers].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)), [markers]);
  const popupMarker = popup ? markers.find((m) => m.id === popup.markerId) : undefined;
  const popupPoint = popupMarker ? project(popupMarker.position) : null;
  const bar = scaleBar(viewport);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    const target = e.target as Element;
    if (target.closest('[data-pin]') || target.closest('[data-vertex]')) return;
    dragRef.current = { x: e.clientX, y: e.clientY, viewport, moved: false };
    if (typeof e.currentTarget.setPointerCapture === 'function') e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    if (vertexDragRef.current && onPolygonVertexDrag) {
      const rect = containerRef.current?.getBoundingClientRect();
      const coords = screenPixelToLatLng(e.clientX - (rect?.left ?? 0), e.clientY - (rect?.top ?? 0), viewport, size.width, size.height);
      onPolygonVertexDrag(vertexDragRef.current.polygonId, vertexDragRef.current.index, coords);
      return;
    }
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    onViewportChange(panViewport(drag.viewport, dx, dy, size.width, size.height));
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    vertexDragRef.current = null;
    if (drag && !drag.moved) onBackgroundClick?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = 48;
    const { width, height } = size;
    const actions: Record<string, () => MapViewport> = {
      ArrowLeft: () => panViewport(viewport, step, 0, width, height),
      ArrowRight: () => panViewport(viewport, -step, 0, width, height),
      ArrowUp: () => panViewport(viewport, 0, step, width, height),
      ArrowDown: () => panViewport(viewport, 0, -step, width, height),
      '+': () => zoomViewport(viewport, Math.floor(viewport.zoom) + 1, width, height),
      '=': () => zoomViewport(viewport, Math.floor(viewport.zoom) + 1, width, height),
      '-': () => zoomViewport(viewport, Math.ceil(viewport.zoom) - 1, width, height),
    };
    const action = actions[e.key];
    if (action) {
      e.preventDefault();
      onViewportChange(action());
    } else if (e.key === 'Escape') {
      onBackgroundClick?.();
    }
  };

  const zoomButton = (direction: 'in' | 'out') => (
    <button
      type="button"
      aria-label={direction === 'in' ? 'Zoom in' : 'Zoom out'}
      disabled={direction === 'in' ? viewport.zoom >= MAX_MAP_ZOOM : viewport.zoom <= MIN_MAP_ZOOM}
      onClick={() => onViewportChange(zoomViewport(viewport, direction === 'in' ? Math.floor(viewport.zoom) + 1 : Math.ceil(viewport.zoom) - 1, size.width, size.height))}
      style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', color: palette.textPrimary, cursor: 'pointer', borderRadius: 8 }}
    >
      <MapIcon name={direction === 'in' ? 'plus' : 'minus'} size={18} />
    </button>
  );

  return (
    <div
      ref={containerRef}
      data-testid="sovereign-map-canvas"
      data-theme={isDarkMode ? 'dark' : 'light'}
      data-zoom={viewport.zoom}
      data-center={`${viewport.center.lat.toFixed(6)},${viewport.center.lng.toFixed(6)}`}
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: 280, overflow: 'hidden', background: palette.basemapBg, color: palette.textPrimary, colorScheme: isDarkMode ? 'dark' : 'light', touchAction: 'none', userSelect: 'none' }}
    >
      <style>{CANVAS_CSS}</style>
      <svg
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        role="group"
        aria-label={ariaLabel}
        tabIndex={0}
        style={{ display: 'block', width: '100%', height: '100%', outline: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        {tiles && tiles.tiles.map((tile) => {
          const key = `${tiles.z}/${tile.x}/${tile.y}`;
          if (failedTiles.has(key)) return null;
          return (
            <image
              key={key}
              href={buildSovereignTileUrl(tileUrlTemplate ?? '', tiles.z, tile.x, tile.y)}
              x={tile.left} y={tile.top} width={tile.size} height={tile.size}
              preserveAspectRatio="none"
              onError={() => setFailedTiles((prev) => new Set(prev).add(key))}
            />
          );
        })}
        {graticule.map((line, i) => (
          <g key={`graticule-${i}`}>
            <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke={palette.gridLine} strokeWidth={1} />
            <text x={line.labelX} y={line.labelY} fontSize={9} fill={palette.textMuted} opacity={0.8}>{line.label}</text>
          </g>
        ))}
        {heatPoints.map((pt, i) => {
          const { x, y } = project(pt.position);
          return <circle key={`heat-${i}`} cx={x} cy={y} r={5 + pt.weight * 9} fill={heatColor ?? palette.danger} fillOpacity={0.1 + Math.min(0.4, pt.weight * 0.14)} />;
        })}
        {polygons.map((poly) => (
          <g key={poly.id}>
            <polygon
              data-testid={`map-polygon-${poly.id}`}
              points={toPointsAttr(poly.points)}
              fill={poly.fill} fillOpacity={poly.fillOpacity ?? 0.2}
              stroke={poly.stroke} strokeWidth={2} strokeDasharray={poly.dash}
            />
            {poly.editable && poly.points.map((pt, idx) => {
              const p = project(pt);
              return (
                <circle
                  key={`vertex-${idx}`}
                  data-vertex={`${poly.id}:${idx}`}
                  cx={p.x} cy={p.y} r={6}
                  fill={palette.surface} stroke={poly.stroke} strokeWidth={2}
                  style={{ cursor: 'grab' }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    vertexDragRef.current = { polygonId: poly.id, index: idx };
                  }}
                />
              );
            })}
          </g>
        ))}
        {routes.map((route) => (
          <g key={route.id}>
            {route.casingColor && (
              <polyline points={toPointsAttr(route.path)} fill="none" stroke={route.casingColor} strokeWidth={(route.width ?? 5) + 4} strokeOpacity={0.85} strokeLinecap="round" strokeLinejoin="round" />
            )}
            <polyline
              data-testid="route-polyline"
              points={toPointsAttr(route.path)}
              fill="none" stroke={route.color} strokeWidth={route.width ?? 5}
              strokeOpacity={0.95} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={route.dash}
            />
          </g>
        ))}
        {sortedMarkers.map((marker) => (
          <MapMarkerGlyph
            key={marker.id}
            marker={marker}
            point={project(marker.position)}
            palette={palette}
            detailedZoom={viewport.zoom >= 11}
            onSelect={(m) => onMarkerSelect?.(m)}
          />
        ))}
      </svg>

      {popup && popupPoint && (
        <div
          role="dialog"
          aria-label="Location details"
          data-testid="map-popup"
          style={{ position: 'absolute', left: Math.max(150, Math.min(size.width - 150, popupPoint.x)), top: Math.max(120, popupPoint.y - 18), transform: 'translate(-50%, -100%)', maxWidth: 290, minWidth: 220, background: palette.surface, color: palette.textPrimary, border: `1px solid ${palette.border}`, borderRadius: 'var(--m3e-shape-md, 12px)', boxShadow: `0 8px 24px color-mix(in srgb, ${palette.textPrimary} 28%, transparent)`, padding: 12, zIndex: 30 }}
        >
          {popup.content}
        </div>
      )}

      {offlineChip && (
        <div role="status" style={{ position: 'absolute', top: 10, left: 10, zIndex: 20, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', fontSize: 11, fontWeight: 600, background: palette.surface, color: palette.textSecondary, border: `1px solid ${palette.border}`, borderRadius: 'var(--m3e-shape-full, 999px)' }}>
          <MapIcon name="wifiOff" size={13} />
          <span>{offlineChip}</span>
        </div>
      )}

      <div role="group" aria-label="Map zoom controls" style={{ position: 'absolute', right: 10, bottom: 44, zIndex: 20, display: 'flex', flexDirection: 'column', gap: 4, padding: 4, background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 'var(--m3e-shape-md, 12px)' }}>
        {zoomButton('in')}
        {zoomButton('out')}
      </div>

      <div aria-hidden="true" style={{ position: 'absolute', left: 10, bottom: 26, zIndex: 20, fontSize: 10, color: palette.textSecondary }}>
        <div style={{ width: bar.widthPx, height: 4, border: `1px solid ${palette.textSecondary}`, borderTop: 'none' }} />
        <span>{bar.label}</span>
      </div>

      <div data-testid="map-attribution" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 20, display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '3px 8px', fontSize: 10, background: `color-mix(in srgb, ${palette.surface} 82%, transparent)`, color: palette.textSecondary }}>
        <span>{remoteTilesEnabled ? 'Sovereign tiles' : 'Offline vector basemap'}</span>
        <a href={OSM_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
          {attribution}
        </a>
      </div>

      <span aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        Map zoom level {Math.round(clampZoom(viewport.zoom))}
      </span>
      {children}
    </div>
  );
}
