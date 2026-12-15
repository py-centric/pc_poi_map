import type { StoreBranch, StoreCategory, Coordinates } from './types.ts';
import type { SovereignMapPalette } from './mapTheme.ts';
import { CATEGORY_BADGES, CATEGORY_PIN_COLORS, SEARCH_PIN_COLOR, USER_PIN_COLOR } from './mapTheme.ts';
import type { SovereignMarker } from './MapMarkerGlyph.tsx';

export interface BuildMarkersArgs {
  stores: StoreBranch[];
  matchingStoreIds?: Set<string>;
  selectedStoreId: string | null;
  favoriteStoreIds?: Set<string>;
  showFavoritesMapOverlay: boolean;
  selectedCategories: StoreCategory[];
  zoom: number;
  userCoords: Coordinates | null;
  liveRouteUserCoords: Coordinates | null;
  searchCoords: Coordinates | null;
  searchLabel: string;
  palette: SovereignMapPalette;
}

/**
 * Builds the sovereign map pin set: category-coded store pins (dimmed when
 * filtered out), favorite overlay pins, the live user GPS pin, and the
 * searched-location pin. Pure and deterministic.
 */
export function buildMapViewMarkers(args: BuildMarkersArgs): SovereignMarker[] {
  const {
    stores, matchingStoreIds, selectedStoreId, favoriteStoreIds,
    showFavoritesMapOverlay, selectedCategories, zoom, palette,
  } = args;
  const hasCategoryFilter = selectedCategories.length > 0;
  const markers: SovereignMarker[] = stores.map((store) => {
    const isFavoriteOverlayPin = Boolean(showFavoritesMapOverlay && favoriteStoreIds?.has(store.id));
    const isMatching = isFavoriteOverlayPin || !matchingStoreIds || matchingStoreIds.has(store.id);
    const isSelected = store.id === selectedStoreId;
    return {
      id: store.id,
      position: store.position,
      label: store.title,
      color: isFavoriteOverlayPin
        ? palette.favorite
        : hasCategoryFilter
        ? CATEGORY_PIN_COLORS[store.category]
        : palette.accent,
      badge: hasCategoryFilter ? CATEGORY_BADGES[store.category] : 'A',
      kind: 'store',
      selected: isSelected,
      dimmed: !isMatching,
      favorite: isFavoriteOverlayPin,
      showLabel: zoom >= 11 || isFavoriteOverlayPin,
      zIndex: !isMatching ? 1 : isSelected ? 999 : isFavoriteOverlayPin ? 500 : 20,
    };
  });
  const activeUserCoords = args.liveRouteUserCoords || args.userCoords;
  if (activeUserCoords) {
    markers.push({
      id: '__user__',
      position: activeUserCoords,
      label: 'Your Location',
      color: USER_PIN_COLOR,
      kind: 'user',
      zIndex: 1000,
    });
  }
  if (args.searchCoords) {
    markers.push({
      id: '__search__',
      position: args.searchCoords,
      label: args.searchLabel || 'Searched Location',
      color: SEARCH_PIN_COLOR,
      kind: 'search',
      zIndex: 1001,
    });
  }
  return markers;
}
