import React, { useState } from 'react';
import { normalizeRadarAxes } from '../core/analytics.js';
import type { PoiAttributes, RadarAxisSpec } from '../core/types.js';
import { mergeTokens, type PoiMapTokens } from '../tokens.js';

export interface AttributeRadarProps {
  readonly attributes: PoiAttributes;
  readonly specs: readonly RadarAxisSpec[];
  readonly title?: string;
  readonly tokens?: Partial<PoiMapTokens>;
}

export function AttributeRadar({
  attributes,
  specs,
  title = 'Venue attribute radar',
  tokens: tokenOverrides,
}: AttributeRadarProps): React.ReactElement {
  const [showTable, setShowTable] = useState(false);
  const t = mergeTokens(tokenOverrides);
  const axes = normalizeRadarAxes(attributes, specs);
  const count = Math.max(axes.length, 1);
  const cx = 100;
  const cy = 100;
  const radius = 72;

  const polygonPoints = axes
    .map((axis, idx) => {
      const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
      const r = axis.normalized * radius;
      return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
    })
    .join(' ');

  return (
    <section aria-label={title} style={{ background: t.surface, color: t.textPrimary }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <button
          type="button"
          aria-expanded={showTable}
          onClick={() => setShowTable((prev) => !prev)}
          style={{
            minHeight: '44px',
            padding: '4px 10px',
            borderRadius: t.radiusSm,
            border: `1px solid ${t.border}`,
            background: t.surfaceSubtle,
            color: t.textPrimary,
          }}
        >
          {showTable ? 'Hide table' : 'View data table'}
        </button>
      </div>

      <svg
        role="img"
        aria-label={`${title} radar chart`}
        viewBox="0 0 200 200"
        style={{ width: '200px', height: '200px', display: 'block' }}
      >
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke={t.border} />
        <circle cx={cx} cy={cy} r={radius * 0.5} fill="none" stroke={t.border} />
        {axes.length >= 3 && (
          <polygon
            points={polygonPoints}
            fill={t.primaryContainer}
            fillOpacity={0.55}
            stroke={t.accent}
            strokeWidth={2}
          />
        )}
      </svg>

      {showTable && (
        <table aria-label={`${title} data`} style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>Attribute</th>
              <th>Normalized (%)</th>
            </tr>
          </thead>
          <tbody>
            {axes.map((axis) => (
              <tr key={axis.key}>
                <td>{axis.label}</td>
                <td>{Math.round(axis.normalized * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
