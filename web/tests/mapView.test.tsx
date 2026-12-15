import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MapView } from '../src/graduated/proximity-search/MapView.tsx';
import type { MapViewProps } from '../src/graduated/proximity-search/MapView.tsx';
import type { StoreBranch } from '../src/graduated/proximity-search/types.ts';
import {
  configureSovereignMapsPort,
  OSM_ATTRIBUTION,
  resetSovereignMapsPort,
} from '../src/graduated/proximity-search/sovereignMaps.ts';

/**
 * Sovereign Interactive Map component tests: rendering, marker selection,
 * route polyline, and theme switching with zero Google SDK globals, zero
 * googleapis requests, and zero API keys. All map geometry is deterministic
 * and fully offline.
 */

function makeStore(overrides: Partial<StoreBranch> & { id: string }): StoreBranch {
  return {
    title: overrides.id === 'sandton' ? 'Sandton City Flagship' : 'Rosebank Mall Branch',
    category: 'Electronics',
    addressLines: ['83 Rivonia Rd'],
    city: overrides.id === 'sandton' ? 'Sandton' : 'Rosebank',
    state: 'Gauteng',
    postalCode: '2196',
    country: 'South Africa',
    position: overrides.id === 'sandton' ? { lat: -26.1076, lng: 28.0567 } : { lat: -26.1467, lng: 28.0416 },
    placeId: `local-${overrides.id}`,
    phone: '+27 11 555 0100',
    email: 'store@example.co.za',
    rating: 4.6,
    reviewCount: 120,
    reviews: [],
    images: [],
    photoUrls: [],
    hours: [{ day: 'Monday', open: '09:00', close: '18:00' }],
    amenities: [],
    popularItems: [],
    parkingDetails: 'Level P2',
    frequentlyVisited: 3,
    lastVisitedDate: null,
    busyness: { level: 'Moderate', percent: 50, waitEstimate: '5 min', hourlyTrend: [20, 50] },
    websiteUrl: 'https://example.co.za',
    ...overrides,
  };
}

const sandton = makeStore({ id: 'sandton' });
const rosebank = makeStore({ id: 'rosebank' });
const stores = [sandton, rosebank];

const fetchMock = vi.fn(async (..._args: unknown[]) => {
  throw new Error('network disabled in sovereign map tests');
});

function baseProps(overrides: Partial<MapViewProps> = {}): MapViewProps {
  return {
    stores,
    selectedStoreId: null,
    onSelectStore: vi.fn(),
    onOpenStoreDetails: vi.fn(),
    centerCoords: { lat: -26.1076, lng: 28.0567 },
    zoomLevel: 12,
    userCoords: null,
    searchCoords: null,
    isOffline: true,
    ...overrides,
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Sovereign MapView', () => {
  it('renders the offline SVG canvas, store pins, and mandatory OSM ODbL attribution', () => {
    render(<MapView {...baseProps()} />);
    expect(screen.getByTestId('sovereign-map-canvas')).toBeInTheDocument();
    expect(screen.getByTestId('map-pin-sandton')).toBeInTheDocument();
    expect(screen.getByTestId('map-pin-rosebank')).toBeInTheDocument();
    expect(screen.getByTestId('map-attribution').textContent).toContain(OSM_ATTRIBUTION);
    expect(OSM_ATTRIBUTION).toBe('\u00a9 OpenStreetMap contributors (ODbL)');
    expect(screen.getByText(/Offline mode: sovereign vector basemap/i)).toBeInTheDocument();
  });

  it('never touches Google SDK globals, googleapis scripts, or Google endpoints', async () => {
    render(<MapView {...baseProps({ isOffline: false, selectedStoreId: 'sandton' })} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect((window as unknown as { google?: unknown }).google).toBeUndefined();
    expect(document.querySelector('script[src*="googleapis"]')).toBeNull();
    expect(document.querySelector('script[src*="google"]')).toBeNull();
    for (const call of fetchMock.mock.calls) {
      expect(String(call[0])).not.toMatch(/google/i);
    }
    // The only permitted remote call is the keyless Open-Meteo weather summary.
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('open-meteo.com');
  });

  it('selects a store via click and keyboard and shows the InfoWindow popup with a geo: link', () => {
    const onSelectStore = vi.fn();
    const onOpenStoreDetails = vi.fn();
    const onShowRouteOnMap = vi.fn();
    const props = baseProps({ onSelectStore, onOpenStoreDetails, onShowRouteOnMap });
    const { rerender } = render(<MapView {...props} />);

    fireEvent.click(screen.getByTestId('map-pin-sandton'));
    expect(onSelectStore).toHaveBeenCalledWith(sandton);

    fireEvent.keyDown(screen.getByTestId('map-pin-rosebank'), { key: 'Enter' });
    expect(onSelectStore).toHaveBeenCalledWith(rosebank);

    rerender(<MapView {...props} selectedStoreId="sandton" />);
    const popup = screen.getByTestId('map-popup');
    expect(popup.textContent).toContain('Sandton City Flagship');
    const geoLink = popup.querySelector('a[href^="geo:"]') as HTMLAnchorElement;
    expect(geoLink).not.toBeNull();
    expect(geoLink.href).toContain('geo:-26.1076,28.0567');

    fireEvent.click(within(popup).getByRole('button', { name: 'Details' }));
    expect(onOpenStoreDetails).toHaveBeenCalledWith(sandton);
    fireEvent.click(within(popup).getByRole('button', { name: 'Directions' }));
    expect(onShowRouteOnMap).toHaveBeenCalledWith(sandton, 'driving');
    expect(screen.queryByText(/Google Maps/i)).toBeNull();
  });

  it('dims non-matching pins when filters are active', () => {
    render(<MapView {...baseProps({ matchingStoreIds: new Set(['sandton']) })} />);
    expect(screen.getByTestId('map-pin-rosebank').getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByTestId('map-pin-sandton').getAttribute('aria-disabled')).toBe('false');
  });

  it('draws a deterministic offline route polyline with an in-app summary and geo: link', async () => {
    const onChangeRouteTravelMode = vi.fn();
    const onClearRoute = vi.fn();
    const props = baseProps({
      userCoords: { lat: -26.1076, lng: 28.0567 },
      routeStore: rosebank,
      onChangeRouteTravelMode,
      onClearRoute,
    });
    const first = render(<MapView {...props} />);
    await waitFor(() => expect(screen.getByTestId('route-polyline')).toBeInTheDocument());
    const pointsA = screen.getByTestId('route-polyline').getAttribute('points') ?? '';
    expect(pointsA.split(' ').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId('route-hud').textContent).toContain('Directions to Rosebank Mall Branch');
    expect(screen.getByTestId('route-hud').textContent).toMatch(/\d+ min/);
    expect(screen.getByTestId('route-hud').textContent).toMatch(/km/);
    first.unmount();

    render(<MapView {...props} />);
    await waitFor(() => expect(screen.getByTestId('route-polyline')).toBeInTheDocument());
    expect(screen.getByTestId('route-polyline').getAttribute('points')).toBe(pointsA);

    const geoLink = screen.getByRole('link', { name: /Geo Link/i });
    expect(geoLink.getAttribute('href')).toContain('geo:-26.1467,28.0416');
    expect(screen.queryByText(/Google Maps/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Walk' }));
    expect(onChangeRouteTravelMode).toHaveBeenCalledWith('walking');
    fireEvent.click(screen.getByRole('button', { name: 'Clear route overlay' }));
    expect(onClearRoute).toHaveBeenCalledTimes(1);
  });

  it('switches light and dark themes deterministically via tokens', () => {
    const props = baseProps();
    const { rerender } = render(<MapView {...props} isDarkMode={false} />);
    const canvas = screen.getByTestId('sovereign-map-canvas');
    expect(canvas.getAttribute('data-theme')).toBe('light');
    expect(canvas.style.colorScheme).toBe('light');

    rerender(<MapView {...props} isDarkMode={true} />);
    expect(canvas.getAttribute('data-theme')).toBe('dark');
    expect(canvas.style.colorScheme).toBe('dark');

    const pinCircle = screen.getByTestId('map-pin-sandton').querySelector('circle[fill^="var("]') as SVGCircleElement;
    expect(pinCircle.getAttribute('fill')).toContain('var(--pc-');
    expect(canvas.innerHTML).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it('supports interactive zoom buttons and pointer panning', () => {
    render(<MapView {...baseProps()} />);
    const canvas = screen.getByTestId('sovereign-map-canvas');
    expect(canvas.getAttribute('data-zoom')).toBe('12');

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(canvas.getAttribute('data-zoom')).toBe('13');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(canvas.getAttribute('data-zoom')).toBe('12');

    const centerBefore = canvas.getAttribute('data-center');
    const svg = canvas.querySelector('svg') as SVGSVGElement;
    // jsdom lacks PointerEvent; MouseEvent with pointer types carries clientX/Y.
    fireEvent(svg, new MouseEvent('pointerdown', { bubbles: true, clientX: 400, clientY: 300 }));
    fireEvent(svg, new MouseEvent('pointermove', { bubbles: true, clientX: 460, clientY: 330 }));
    fireEvent(svg, new MouseEvent('pointerup', { bubbles: true }));
    expect(canvas.getAttribute('data-center')).not.toBe(centerBefore);
    expect(canvas.getAttribute('data-center')).not.toContain('NaN');
  });

  it('renders identical pin geometry across repeated offline renders (determinism)', () => {
    const first = render(<MapView {...baseProps()} />);
    const coordsA = screen.getByTestId('map-pin-sandton').getAttribute('transform');
    first.unmount();
    render(<MapView {...baseProps()} />);
    expect(screen.getByTestId('map-pin-sandton').getAttribute('transform')).toBe(coordsA);
  });

  it('optionally overlays sovereign service tiles when SOVEREIGN_MAPS_URL is configured', () => {
    configureSovereignMapsPort({ getMapsUrl: () => 'http://127.0.0.1:8182' });
    try {
      render(<MapView {...baseProps({ isOffline: false })} />);
      const canvas = screen.getByTestId('sovereign-map-canvas');
      const tiles = canvas.querySelectorAll('image[href^="http://127.0.0.1:8182/tiles/"]');
      expect(tiles.length).toBeGreaterThan(0);
      expect(screen.getByTestId('map-attribution').textContent).toContain(OSM_ATTRIBUTION);
      expect(screen.getByText('Sovereign tiles')).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      resetSovereignMapsPort();
    }
  });

  it('shows the favorites overlay fit control and handles empty store lists', () => {
    const props = baseProps({ showFavoritesMapOverlay: true, favoriteStoreIds: new Set(['sandton']) });
    const { rerender } = render(<MapView {...props} />);
    expect(screen.getByRole('button', { name: /Favorites overlay active: 1 favorite pins/i })).toBeInTheDocument();
    expect(screen.getByText('1 Favorite Pinned')).toBeInTheDocument();
    rerender(<MapView {...baseProps({ stores: [] })} />);
    expect(screen.getByTestId('sovereign-map-canvas')).toBeInTheDocument();
    expect(screen.queryByTestId('map-pin-sandton')).toBeNull();
  });
});
