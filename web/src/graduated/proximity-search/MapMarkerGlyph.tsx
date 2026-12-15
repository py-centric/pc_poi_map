import React from 'react';
import type { Coordinates } from './types.ts';
import type { SovereignMapPalette } from './mapTheme.ts';

/** Interactive pin rendered inside the Sovereign Interactive Map SVG layer. */
export interface SovereignMarker {
  id: string;
  position: Coordinates;
  label: string;
  color: string;
  badge?: string;
  kind?: 'store' | 'user' | 'search';
  selected?: boolean;
  dimmed?: boolean;
  favorite?: boolean;
  showLabel?: boolean;
  zIndex?: number;
}

export interface MapMarkerGlyphProps {
  marker: SovereignMarker;
  point: { x: number; y: number };
  palette: SovereignMapPalette;
  detailedZoom: boolean;
  onSelect: (marker: SovereignMarker) => void;
}

export function MapMarkerGlyph({ marker, point, palette, detailedZoom, onSelect }: MapMarkerGlyphProps): React.ReactElement {
  const { x, y } = point;
  const radius = marker.selected ? 13 : marker.favorite ? 12 : marker.kind === 'store' ? (detailedZoom ? 10 : 6) : 7;
  const interactive = !marker.dimmed;
  const select = () => {
    if (interactive) onSelect(marker);
  };
  const labelWidth = Math.min(150, marker.label.length * 6.8 + 16);
  return (
    <g
      data-pin={marker.id}
      data-testid={`map-pin-${marker.id}`}
      data-x={x.toFixed(2)}
      data-y={y.toFixed(2)}
      transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)})`}
      className="pc-sovmap-pin"
      role="button"
      tabIndex={interactive ? 0 : -1}
      aria-label={marker.dimmed ? `${marker.label} (does not match active filters)` : marker.label}
      aria-pressed={marker.selected ?? false}
      aria-disabled={marker.dimmed ?? false}
      opacity={marker.dimmed ? 0.3 : 1}
      style={{ cursor: interactive ? 'pointer' : 'not-allowed' }}
      onClick={(e) => { e.stopPropagation(); select(); }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); select(); }
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <circle className="pc-sovmap-focus" r={radius + 5} fill="none" stroke={palette.accent} strokeWidth={0} opacity={0} />
      {marker.selected && <circle r={radius + 8} fill={marker.color} opacity={0.18} />}
      {marker.selected && <circle r={radius + 8} fill="none" stroke={marker.color} strokeWidth={1.5} opacity={0.65} />}
      {marker.kind === 'user' && <circle className="pc-sovmap-pulse" r={14} fill={marker.color} opacity={0.35} />}
      <circle r={radius} fill={marker.color} stroke={palette.surface} strokeWidth={2} />
      {marker.badge && radius >= 10 && (
        <text textAnchor="middle" dy="0.35em" fontSize={10} fontWeight={800} fill={palette.accentFg} style={{ pointerEvents: 'none' }}>
          {marker.badge}
        </text>
      )}
      {marker.showLabel && (
        <g style={{ pointerEvents: 'none' }}>
          <rect x={-labelWidth / 2} y={radius + 4} width={labelWidth} height={18} rx={6} fill={palette.surface} stroke={marker.selected || marker.favorite ? marker.color : palette.border} strokeWidth={1.2} />
          <text textAnchor="middle" y={radius + 17} fontSize={10.5} fontWeight={marker.selected ? 700 : 500} fill={palette.textPrimary}>
            {marker.label.length > 22 ? `${marker.label.slice(0, 21)}..` : marker.label}
          </text>
        </g>
      )}
    </g>
  );
}
