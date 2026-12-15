import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { HeatmapLayerConfig } from '../core/analytics.js';
import { clusterPois } from '../core/clustering.js';
import type { ClusterNode, LatLng, Poi } from '../core/types.js';
import type { MapProviderPort } from '../ports/mapProvider.js';
import { mergeTokens, type PoiMapTokens } from '../tokens.js';
import { PoiCard } from './PoiCard.js';

export interface PoiMapProps {
  readonly pois: readonly Poi[];
  readonly provider: MapProviderPort;
  readonly center?: LatLng;
  readonly zoom?: number;
  readonly selectedId?: string;
  readonly heatmap?: HeatmapLayerConfig | null;
  readonly onSelectPoi?: (poi: Poi) => void;
  readonly onSelectCluster?: (node: ClusterNode) => void;
  readonly initialViewMode?: 'map' | 'list';
  readonly tokens?: Partial<PoiMapTokens>;
}

const DEFAULT_CENTER: LatLng = { lat: -26.2041, lng: 28.0473 };

export function PoiMap({
  pois,
  provider,
  center = DEFAULT_CENTER,
  zoom = 12,
  selectedId,
  heatmap = null,
  onSelectPoi,
  onSelectCluster,
  initialViewMode = 'map',
  tokens: tokenOverrides,
}: PoiMapProps): React.ReactElement {
  const [viewMode, setViewMode] = useState<'map' | 'list'>(initialViewMode);
  const [svgZoom, setSvgZoom] = useState<number>(1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const t = mergeTokens(tokenOverrides);

  const nodes = useMemo(() => clusterPois(pois, zoom), [pois, zoom]);
  const poiById = useMemo(() => new Map(pois.map((p) => [p.id, p])), [pois]);
  const projectedPois = useMemo(() => {
    if (pois.length === 0) return [];
    const lats = pois.map((p) => p.lat);
    const lngs = pois.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(0.05, maxLat - minLat);
    const lngSpan = Math.max(0.05, maxLng - minLng);
    const cx = 320;
    const cy = 170;
    return pois.map((poi) => {
      const normX = ((poi.lng - minLng) / lngSpan - 0.5) * 440 * svgZoom;
      const normY = (0.5 - (poi.lat - minLat) / latSpan) * 200 * svgZoom;
      return {
        poi,
        x: Math.max(36, Math.min(604, cx + normX)),
        y: Math.max(36, Math.min(296, cy + normY)),
      };
    });
  }, [pois, svgZoom]);

  useEffect(() => {
    if (viewMode !== 'map' || !containerRef.current) return;
    provider.mount(containerRef.current, { center, zoom });
    const unsub = provider.onSelectNode((node) => {
      if (node.isCluster) {
        onSelectCluster?.(node);
      } else {
        const poi = poiById.get(node.id);
        if (poi) onSelectPoi?.(poi);
      }
    });
    return () => {
      unsub();
      provider.unmount();
    };
  }, [provider, viewMode, center, zoom, poiById, onSelectPoi, onSelectCluster]);

  useEffect(() => {
    if (viewMode === 'map') {
      provider.setNodes(nodes, selectedId);
      provider.setHeatmap(heatmap);
    }
  }, [provider, viewMode, nodes, selectedId, heatmap]);

  return (
    <section
      aria-label="POI map explorer"
      style={{
        background: t.surface,
        border: `1px solid ${t.border}`,
        borderRadius: t.radiusMd,
        padding: '12px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span>{pois.length} locations</span>
        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'map' ? 'list' : 'map'))}
          style={{
            minHeight: '44px',
            padding: '6px 12px',
            borderRadius: t.radiusSm,
            border: `1px solid ${t.border}`,
            background: t.surfaceSubtle,
            color: t.textPrimary,
          }}
        >
          {viewMode === 'map' ? 'Switch to accessible list' : 'Switch to map'}
        </button>
      </div>

      {viewMode === 'map' ? (
        <div
          style={{
            position: 'relative',
            minHeight: '340px',
            background: t.surfaceSubtle,
            borderRadius: t.radiusSm,
            border: `1px solid ${t.border}`,
            overflow: 'hidden',
          }}
        >
          <div
            ref={containerRef}
            role="region"
            aria-label="Interactive map canvas"
            data-provider={provider.providerId}
            style={{ minHeight: '340px', width: '100%' }}
          />
          {(provider.providerId === 'fake' || provider.providerId === 'fake-map-provider') && (
            <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateRows: 'auto 1fr' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  borderBottom: `1px solid ${t.border}`,
                  background: t.surface,
                  fontSize: '0.8rem',
                  color: t.textSecondary,
                }}
              >
                <span>Offline Tactical Vector Map ({projectedPois.length} pins, {svgZoom.toFixed(1)}x)</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    aria-label="Zoom in map"
                    onClick={() => setSvgZoom((z) => Math.min(2, Number((z + 0.2).toFixed(1))))}
                    style={{ minHeight: '32px', padding: '2px 10px', borderRadius: t.radiusSm, border: `1px solid ${t.border}`, background: t.surfaceSubtle, color: t.textPrimary, cursor: 'pointer' }}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom out map"
                    onClick={() => setSvgZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(1))))}
                    style={{ minHeight: '32px', padding: '2px 10px', borderRadius: t.radiusSm, border: `1px solid ${t.border}`, background: t.surfaceSubtle, color: t.textPrimary, cursor: 'pointer' }}
                  >
                    -
                  </button>
                  <button
                    type="button"
                    aria-label="Reset map zoom"
                    onClick={() => setSvgZoom(1)}
                    style={{ minHeight: '32px', padding: '2px 10px', borderRadius: t.radiusSm, border: `1px solid ${t.border}`, background: t.surfaceSubtle, color: t.textPrimary, cursor: 'pointer' }}
                  >
                    Reset
                  </button>
                </div>
              </div>
              <svg
                viewBox="0 0 640 320"
                role="img"
                aria-label="Interactive offline POI tactical map"
                data-testid="poi-offline-svg-map"
                style={{ width: '100%', height: '100%', minHeight: '290px', display: 'block', background: t.surfaceSubtle }}
              >
                {Array.from({ length: 7 }).map((_, i) => (
                  <line key={`v-${i}`} x1={i * 100 + 20} y1={0} x2={i * 100 + 20} y2={320} stroke={t.border} strokeDasharray="4 4" />
                ))}
                {Array.from({ length: 4 }).map((_, i) => (
                  <line key={`h-${i}`} x1={0} y1={i * 80 + 40} x2={640} y2={i * 80 + 40} stroke={t.border} strokeDasharray="4 4" />
                ))}
                {projectedPois.map(({ poi, x, y }) => {
                  const isSel = poi.id === selectedId;
                  return (
                    <g
                      key={poi.id}
                      transform={`translate(${x}, ${y})`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${poi.name}`}
                      data-testid={`map-pin-${poi.id}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onSelectPoi?.(poi)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectPoi?.(poi);
                        }
                      }}
                    >
                      {isSel && <circle r={16} fill="none" stroke={t.accent} strokeWidth={2.5} opacity={0.85} />}
                      <circle r={isSel ? 9 : 7} fill={isSel ? t.accent : t.textPrimary} stroke={t.surface} strokeWidth={2} />
                      <rect x={11} y={-12} width={Math.min(180, poi.name.length * 6.5 + 16)} height={22} rx={6} fill={t.surface} stroke={isSel ? t.accent : t.border} />
                      <text x={18} y={3} fill={t.textPrimary} fontSize="11" fontWeight={isSel ? '700' : '500'}>
                        {poi.name.length > 24 ? `${poi.name.slice(0, 22)}..` : poi.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      ) : (
        <div role="list" aria-label="Accessible POI list" style={{ display: 'grid', gap: '8px' }}>
          {pois.map((poi) => (
            <div key={poi.id} role="listitem">
              <PoiCard
                poi={poi}
                selected={poi.id === selectedId}
                onSelect={onSelectPoi}
                tokens={tokenOverrides}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
