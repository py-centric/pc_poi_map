import React, { useState } from 'react';
import { computeEffectiveCrowdLevel, getPopularTimesForDay } from '../core/analytics.js';
import type { CrowdReport } from '../core/types.js';
import { mergeTokens, type PoiMapTokens } from '../tokens.js';

export interface PopularTimesChartProps {
  readonly matrix?: readonly (readonly number[])[];
  readonly dayOfWeek: number;
  readonly activeHour?: number;
  readonly liveReport?: CrowdReport | null;
  readonly nowMs?: number;
  readonly title?: string;
  readonly tokens?: Partial<PoiMapTokens>;
}

export function PopularTimesChart({
  matrix,
  dayOfWeek,
  activeHour,
  liveReport,
  nowMs,
  title = 'Popular times (24h)',
  tokens: tokenOverrides,
}: PopularTimesChartProps): React.ReactElement {
  const [showTable, setShowTable] = useState(false);
  const t = mergeTokens(tokenOverrides);
  const hours = getPopularTimesForDay(matrix, dayOfWeek);
  const effectiveLive =
    activeHour !== undefined && liveReport && nowMs !== undefined
      ? computeEffectiveCrowdLevel(hours[activeHour] ?? 0, liveReport, nowMs)
      : null;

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
        aria-label={`${title} bar chart`}
        viewBox="0 0 240 100"
        style={{ width: '100%', height: '120px', display: 'block', marginTop: '8px' }}
      >
        {hours.map((val, hour) => {
          const isCurrent = hour === activeHour;
          const height = Math.max(2, (val / 100) * 80);
          return (
            <rect
              key={hour}
              x={hour * 10 + 1}
              y={90 - height}
              width={8}
              height={height}
              rx={2}
              fill={isCurrent ? t.accent : t.secondaryContainer}
            />
          );
        })}
        {effectiveLive !== null && activeHour !== undefined && (
          <circle
            cx={activeHour * 10 + 5}
            cy={90 - (effectiveLive / 100) * 80}
            r={3.5}
            fill={t.gold}
          />
        )}
      </svg>

      {showTable && (
        <table aria-label={`${title} data`} style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>Hour</th>
              <th>Busyness (%)</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((val, hour) => (
              <tr key={hour}>
                <td>{String(hour).padStart(2, '0')}:00</td>
                <td>{Math.round(val)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
