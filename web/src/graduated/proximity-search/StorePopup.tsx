import React from 'react';
import type { DistanceUnit, StoreBranch, Coordinates } from './types.ts';
import { buildGeoUri, calculateDistance, formatDistance, type TravelModeOption } from './distance.ts';
import type { SovereignMapPalette } from './mapTheme.ts';
import { MapIcon } from './mapIcons.tsx';

export interface StorePopupProps {
  store: StoreBranch;
  originCoords: Coordinates;
  distanceUnit: DistanceUnit;
  routeTravelMode: TravelModeOption;
  palette: SovereignMapPalette;
  onOpenStoreDetails: (store: StoreBranch) => void;
  onShowRouteOnMap?: (store: StoreBranch, mode?: TravelModeOption) => void;
  onDeselectStore?: () => void;
}

/**
 * InfoWindow-style popup content for the selected store pin. Uses a
 * provider-agnostic `geo:` URI instead of any vendor map deep link.
 */
export function StorePopup({
  store,
  originCoords,
  distanceUnit,
  routeTravelMode,
  palette: p,
  onOpenStoreDetails,
  onShowRouteOnMap,
  onDeselectStore,
}: StorePopupProps): React.ReactElement {
  const actionStyle = (primary: boolean): React.CSSProperties => ({
    minHeight: 44,
    display: 'inline-flex',
    alignItems: 'center',
    padding: '6px 12px',
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 'var(--m3e-shape-sm, 10px)',
    border: primary ? 'none' : `1px solid ${p.border}`,
    background: primary ? p.accent : 'transparent',
    color: primary ? p.accentFg : p.textPrimary,
    cursor: 'pointer',
    textDecoration: 'none',
  });
  return (
    <div style={{ display: 'grid', gap: 6, fontSize: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
        <strong style={{ fontSize: 13 }}>{store.title}</strong>
        {onDeselectStore && (
          <button
            type="button"
            aria-label="Close location details"
            onClick={onDeselectStore}
            style={{ background: 'transparent', border: 'none', color: p.textSecondary, cursor: 'pointer', padding: 4, minHeight: 24 }}
          >
            <MapIcon name="x" size={14} />
          </button>
        )}
      </div>
      <span style={{ color: p.textSecondary }}>
        {store.category} · {store.city}, {store.state}
      </span>
      <span style={{ color: p.textSecondary }}>{store.addressLines[0]}</span>
      <span>
        <strong>{store.rating.toFixed(1)}</strong> ({store.reviewCount} reviews) ·{' '}
        {formatDistance(calculateDistance(originCoords, store.position), distanceUnit)} away
      </span>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
        <button type="button" onClick={() => onOpenStoreDetails(store)} style={actionStyle(false)}>
          Details
        </button>
        {onShowRouteOnMap && (
          <button type="button" onClick={() => onShowRouteOnMap(store, routeTravelMode)} style={actionStyle(true)}>
            Directions
          </button>
        )}
        <a
          href={buildGeoUri(store.position, store.title)}
          title="Open in your default map app (geo: URI)"
          style={actionStyle(false)}
        >
          geo:
        </a>
      </div>
    </div>
  );
}
