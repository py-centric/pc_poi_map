import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  asCents,
  FakeMapProvider,
  filterPois,
  PoiDetailPanel,
  PoiFilterPanel,
  PoiMap,
  type Poi,
  type PoiFilter,
  type PoiMapTokens,
} from '../src/index.js';

const SAMPLE_POIS: Poi[] = [
  {
    id: 'poi-jhb-1',
    name: 'Rosebank Solar Workhub',
    category: 'coworking',
    lat: -26.1467,
    lng: 28.0416,
    attributes: { rating: 4.8, hasBackupPower: true, wifiMbps: 240, noiseDb: 42, outlets: 32, dayPassCents: asCents(18500) },
    updatedAt: '2026-12-10T09:00:00Z',
  },
  {
    id: 'poi-cpt-1',
    name: 'Kloof Fiber Espresso Lounge',
    category: 'cafe',
    lat: -33.9296,
    lng: 18.4126,
    attributes: { rating: 4.6, hasBackupPower: true, wifiMbps: 120, noiseDb: 54, outlets: 18, dayPassCents: asCents(6500) },
    updatedAt: '2026-12-11T10:30:00Z',
  },
  {
    id: 'poi-pta-1',
    name: 'Hatfield Engineering Library',
    category: 'library',
    lat: -25.7545,
    lng: 28.2314,
    attributes: { rating: 4.9, hasBackupPower: true, wifiMbps: 400, noiseDb: 31, outlets: 64, dayPassCents: asCents(0) },
    updatedAt: '2026-12-12T08:15:00Z',
  },
];

function DemoApp() {
  const [filter, setFilter] = useState<PoiFilter>({});
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_POIS[0].id);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [calm, setCalm] = useState<boolean>(() => {
    try { return window.localStorage.getItem('pycentric_calm_mode') === 'true'; } catch { return false; }
  });
  const provider = useMemo(() => new FakeMapProvider(), []);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.calm = calm ? 'true' : 'false';
    try { window.localStorage.setItem('pycentric_calm_mode', String(calm)); } catch {}
  }, [calm]);

  const tokens: Partial<PoiMapTokens> = theme === 'dark'
    ? { surface: '#111827', surfaceSubtle: '#1e293b', textPrimary: '#f8fafc', textSecondary: '#94a3b8', border: 'rgba(148,163,184,0.22)', accent: '#38bdf8' }
    : { surface: '#ffffff', surfaceSubtle: '#f1f5f9', textPrimary: '#0f172a', textSecondary: '#475569', border: '#cbd5e1', accent: '#0284c7' };

  const visible = useMemo(() => filterPois(SAMPLE_POIS, filter), [filter]);
  const selected = visible.find((p) => p.id === selectedId) ?? visible[0] ?? SAMPLE_POIS[0];

  return (
    <>
      <header className="demo-bar">
        <div>
          <strong style={{ fontSize: '1.1rem' }}>@pycentric/poi-map</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Provider-Agnostic Spatial Ranking, Load-Shedding Filter &amp; Accessible POI Kit
          </div>
        </div>
        <div className="demo-controls">
          <button type="button" className="demo-btn" onClick={() => setCalm((c) => !c)} aria-pressed={calm}>
            {calm ? 'Calm: On' : 'Calm'}
          </button>
          <button type="button" className="demo-btn" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? 'Light Mode' : 'Obsidian Dark'}
          </button>
        </div>
      </header>
      <main>
        <PoiFilterPanel
          categories={['coworking', 'cafe', 'library']}
          value={filter}
          onChange={setFilter}
          tokens={tokens}
        />
        <PoiMap
          pois={visible}
          provider={provider}
          selectedId={selected?.id}
          onSelectPoi={(poi) => setSelectedId(poi.id)}
          initialViewMode="list"
          tokens={tokens}
        />
        <PoiDetailPanel
          poi={selected}
          onClose={() => setSelectedId(visible[0]?.id ?? SAMPLE_POIS[0].id)}
          tokens={tokens}
        />
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<DemoApp />);
