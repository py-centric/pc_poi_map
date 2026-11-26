import React from 'react';
import type { Poi } from '../core/types.js';
import { mergeTokens, type PoiMapTokens } from '../tokens.js';

export interface PoiCardProps {
  readonly poi: Poi;
  readonly selected?: boolean;
  readonly distanceMeters?: number;
  readonly isOpen?: boolean;
  readonly onSelect?: (poi: Poi) => void;
  readonly actions?: React.ReactNode;
  readonly tokens?: Partial<PoiMapTokens>;
}

export function PoiCard({
  poi,
  selected = false,
  distanceMeters,
  isOpen,
  onSelect,
  actions,
  tokens: tokenOverrides,
}: PoiCardProps): React.ReactElement {
  const t = mergeTokens(tokenOverrides);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(poi);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${poi.name}, ${poi.category}`}
      onClick={() => onSelect?.(poi)}
      onKeyDown={handleKeyDown}
      style={{
        background: selected ? t.primaryContainer : t.surface,
        color: selected ? t.onPrimaryContainer : t.textPrimary,
        border: `1px solid ${selected ? t.accent : t.border}`,
        borderRadius: t.radiusMd,
        padding: '12px 14px',
        minHeight: '44px',
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
        <strong>{poi.name}</strong>
        {typeof poi.attributes.rating === 'number' && (
          <span aria-label={`Rating ${poi.attributes.rating.toFixed(1)}`}>
            {poi.attributes.rating.toFixed(1)}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px', color: t.textSecondary }}>
        <span>{poi.category}</span>
        {poi.attributes.hasBackupPower && <span>Backup Power</span>}
        {poi.promoted && <span style={{ color: t.gold }}>Promoted</span>}
        {isOpen !== undefined && <span>{isOpen ? 'Open' : 'Closed'}</span>}
        {distanceMeters !== undefined && <span>{(distanceMeters / 1000).toFixed(1)} km</span>}
      </div>
      {actions && <div style={{ marginTop: '8px' }}>{actions}</div>}
    </article>
  );
}
