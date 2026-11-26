import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  AttributeRadar,
  FakeMapProvider,
  PoiCard,
  PoiDetailPanel,
  PoiFilterPanel,
  PoiMap,
  PopularTimesChart,
  type Poi,
  type PoiFilter,
} from '../index.js';

const samplePois: Poi[] = [
  {
    id: 'p1',
    name: 'Braamfontein Espresso',
    category: 'cafe',
    lat: -26.1929,
    lng: 28.0305,
    attributes: { rating: 4.7, hasBackupPower: true, wifiMbps: 150, noiseDb: 42 },
    promoted: true,
    updatedAt: '2026-11-23T08:00:00Z',
    popularTimes: Array.from({ length: 7 }, () => Array.from({ length: 24 }, (_, h) => h * 4)),
  },
  {
    id: 'p2',
    name: 'Maboneng Studio',
    category: 'coworking',
    lat: -26.2044,
    lng: 28.0598,
    attributes: { rating: 4.4, hasBackupPower: false, wifiMbps: 90, noiseDb: 50 },
    updatedAt: '2026-11-23T08:00:00Z',
  },
];

describe('Web components', () => {
  it('mounts PoiMap via MapProviderPort and toggles accessible list view', () => {
    const provider = new FakeMapProvider();
    const onSelect = vi.fn();
    render(<PoiMap pois={samplePois} provider={provider} zoom={14} onSelectPoi={onSelect} />);

    expect(provider.mountedContainer).not.toBeNull();
    expect(provider.nodes.length).toBeGreaterThan(0);

    const leaf = provider.nodes.find((n) => !n.isCluster)!;
    provider.simulateSelect(leaf);
    expect(onSelect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Switch to accessible list/i }));
    expect(screen.getByRole('list', { name: /Accessible POI list/i })).toBeInTheDocument();
  });

  it('supports keyboard selection on PoiCard', () => {
    const onSelect = vi.fn();
    render(<PoiCard poi={samplePois[0]!} onSelect={onSelect} isOpen={true} distanceMeters={1200} />);
    const card = screen.getByRole('button', { name: /Braamfontein Espresso/i });
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(samplePois[0]);
  });

  it('updates filter state via PoiFilterPanel', () => {
    const onChange = vi.fn();
    const initial: PoiFilter = {};
    render(
      <PoiFilterPanel
        value={initial}
        categories={['cafe', 'coworking']}
        nowMs={1_700_000_000_000}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'cafe' }));
    expect(onChange).toHaveBeenCalledWith({ categories: ['cafe'] });
    fireEvent.click(screen.getByLabelText(/Backup power/i));
    expect(onChange).toHaveBeenCalledWith({ hasBackupPower: true });
  });

  it('renders PopularTimesChart and AttributeRadar as SVG with accessible table fallbacks', () => {
    render(
      <div>
        <PopularTimesChart matrix={samplePois[0]!.popularTimes} dayOfWeek={1} activeHour={10} />
        <AttributeRadar
          attributes={samplePois[0]!.attributes}
          specs={[
            { key: 'wifiMbps', label: 'Wi-Fi', min: 0, max: 200 },
            { key: 'noiseDb', label: 'Quietness', min: 30, max: 80, invert: true },
            { key: 'rating', label: 'Rating', min: 0, max: 5 },
          ]}
        />
      </div>,
    );

    const buttons = screen.getAllByRole('button', { name: /View data table/i });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]!);
    fireEvent.click(buttons[1]!);
    expect(screen.getAllByRole('table')).toHaveLength(2);
  });

  it('closes PoiDetailPanel on Escape key', () => {
    const onClose = vi.fn();
    render(<PoiDetailPanel poi={samplePois[0]!} onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
