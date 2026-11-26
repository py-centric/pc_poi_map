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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const t = mergeTokens(tokenOverrides);

  const nodes = useMemo(() => clusterPois(pois, zoom), [pois, zoom]);
  const poiById = useMemo(() => new Map(pois.map((p) => [p.id, p])), [pois]);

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
          ref={containerRef}
          role="region"
          aria-label="Interactive map canvas"
          data-provider={provider.providerId}
          style={{ minHeight: '320px', background: t.surfaceSubtle, borderRadius: t.radiusSm }}
        />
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
