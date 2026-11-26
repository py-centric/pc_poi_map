import React, { useEffect } from 'react';
import type { CrowdReport, Poi, RadarAxisSpec } from '../core/types.js';
import { mergeTokens, type PoiMapTokens } from '../tokens.js';
import { AttributeRadar } from './AttributeRadar.js';
import { PopularTimesChart } from './PopularTimesChart.js';

export interface PoiDetailPanelProps {
  readonly poi: Poi;
  readonly dayOfWeek?: number;
  readonly activeHour?: number;
  readonly liveReport?: CrowdReport | null;
  readonly nowMs?: number;
  readonly radarSpecs?: readonly RadarAxisSpec[];
  readonly onClose: () => void;
  readonly tokens?: Partial<PoiMapTokens>;
}

export function PoiDetailPanel({
  poi,
  dayOfWeek = 1,
  activeHour,
  liveReport,
  nowMs,
  radarSpecs = [],
  onClose,
  tokens: tokenOverrides,
}: PoiDetailPanelProps): React.ReactElement {
  const t = mergeTokens(tokenOverrides);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <aside
      role="dialog"
      aria-label={`${poi.name} details`}
      style={{
        background: t.surface,
        color: t.textPrimary,
        border: `1px solid ${t.border}`,
        borderRadius: t.radiusMd,
        padding: '16px',
        display: 'grid',
        gap: '16px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>{poi.name}</h2>
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          style={{
            minHeight: '44px',
            minWidth: '44px',
            borderRadius: t.radiusSm,
            border: `1px solid ${t.border}`,
            background: t.surfaceSubtle,
            color: t.textPrimary,
          }}
        >
          Close
        </button>
      </div>

      <p style={{ margin: 0, color: t.textSecondary }}>
        Category: {poi.category}
        {poi.attributes.hasBackupPower ? ' | Backup power available' : ''}
      </p>

      {poi.popularTimes && (
        <PopularTimesChart
          matrix={poi.popularTimes}
          dayOfWeek={dayOfWeek}
          activeHour={activeHour}
          liveReport={liveReport}
          nowMs={nowMs}
          tokens={tokenOverrides}
        />
      )}

      {radarSpecs.length > 0 && (
        <AttributeRadar
          attributes={poi.attributes}
          specs={radarSpecs}
          tokens={tokenOverrides}
        />
      )}
    </aside>
  );
}
