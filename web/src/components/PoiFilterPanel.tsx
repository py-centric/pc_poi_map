import React from 'react';
import type { PoiFilter } from '../core/types.js';
import { mergeTokens, type PoiMapTokens } from '../tokens.js';

export interface PoiFilterPanelProps {
  readonly value: PoiFilter;
  readonly categories: readonly string[];
  readonly nowMs?: number;
  readonly onChange: (next: PoiFilter) => void;
  readonly tokens?: Partial<PoiMapTokens>;
}

export function PoiFilterPanel({
  value,
  categories,
  nowMs,
  onChange,
  tokens: tokenOverrides,
}: PoiFilterPanelProps): React.ReactElement {
  const t = mergeTokens(tokenOverrides);
  const activeCategories = new Set(value.categories ?? []);

  const toggleCategory = (cat: string) => {
    const next = new Set(activeCategories);
    if (next.has(cat)) {
      next.delete(cat);
    } else {
      next.add(cat);
    }
    onChange({ ...value, categories: Array.from(next) });
  };

  return (
    <section
      aria-label="POI Filters"
      style={{
        background: t.surface,
        color: t.textPrimary,
        border: `1px solid ${t.border}`,
        borderRadius: t.radiusMd,
        padding: '12px',
        display: 'grid',
        gap: '12px',
      }}
    >
      <div role="group" aria-label="Categories" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {categories.map((cat) => {
          const pressed = activeCategories.has(cat);
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggleCategory(cat)}
              style={{
                minHeight: '44px',
                padding: '6px 12px',
                borderRadius: t.radiusSm,
                border: `1px solid ${pressed ? t.accent : t.border}`,
                background: pressed ? t.accent : t.surfaceSubtle,
                color: pressed ? t.accentFg : t.textPrimary,
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: '44px' }}>
        <input
          type="checkbox"
          checked={Boolean(value.hasBackupPower)}
          onChange={(e) => onChange({ ...value, hasBackupPower: e.target.checked })}
        />
        <span>Backup power</span>
      </label>

      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: '44px' }}>
        <input
          type="checkbox"
          checked={value.openNowAtMs !== undefined}
          onChange={(e) =>
            onChange({
              ...value,
              openNowAtMs: e.target.checked ? (nowMs ?? Date.now()) : undefined,
            })
          }
        />
        <span>Open now (SAST)</span>
      </label>

      <label style={{ display: 'grid', gap: '4px' }}>
        <span>Minimum rating: {(value.minRating ?? 0).toFixed(1)}</span>
        <input
          type="range"
          aria-label="Minimum rating"
          min={0}
          max={5}
          step={0.5}
          value={value.minRating ?? 0}
          onChange={(e) => onChange({ ...value, minRating: Number(e.target.value) })}
        />
      </label>

      <button
        type="button"
        onClick={() => onChange({})}
        style={{
          minHeight: '44px',
          borderRadius: t.radiusSm,
          border: `1px solid ${t.borderStrong}`,
          background: t.surfaceSubtle,
          color: t.textPrimary,
        }}
      >
        Reset filters
      </button>
    </section>
  );
}
