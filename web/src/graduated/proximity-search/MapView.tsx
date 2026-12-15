import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { StoreBranch, Coordinates, DistanceUnit, MapStyleOption, StoreCategory } from './types.ts';
import {
  buildGeoUri,
  calculateDistance,
  calculateScreenEdgeIndicator,
  type TravelModeOption,
} from './distance.ts';
import { fetchWeatherForCoords, type CityWeatherSummary } from './weather.ts';
import { useRouteOverlay } from './useRouteOverlay.ts';
import {
  boundsContains,
  boundsOfPoints,
  fitViewport,
  screenPixelToLatLng,
  type MapViewport,
} from './sovereignViewport.ts';
import {
  getSovereignAttribution,
  isSovereignRemoteAvailable,
  resolveSovereignTileUrlTemplate,
} from './sovereignMaps.ts';
import { ROUTE_MODE_COLORS, sovereignPalette } from './mapTheme.ts';
import { SovereignMapCanvas } from './SovereignMapCanvas.tsx';
import type { SovereignMarker } from './MapMarkerGlyph.tsx';
import { buildMapViewMarkers } from './mapMarkers.ts';
import { StorePopup } from './StorePopup.tsx';
import { useContainerSize } from './useContainerSize.ts';
import { CompassButton, FitControls, RouteHud, SelectedStoreBar, WeatherPill, formatCompassDistance } from './MapViewHud.tsx';

/**
 * Sovereign Interactive Map for proximity search. Renders store pins, route
 * polylines, an InfoWindow-style popup, weather pill, and off-screen compass
 * arrows on a deterministic offline SVG basemap (Web Mercator). Optionally
 * overlays tiles/routes from a self-hosted sovereign maps service configured
 * via SOVEREIGN_MAPS_URL / VITE_SOVEREIGN_MAPS_URL. Zero Google SDK symbols,
 * zero API keys, mandatory OSM ODbL attribution.
 */

export interface MapViewProps {
  stores: StoreBranch[];
  matchingStoreIds?: Set<string>;
  selectedStoreId: string | null;
  onSelectStore: (store: StoreBranch) => void;
  onDeselectStore?: () => void;
  centerCoords: Coordinates;
  zoomLevel: number;
  userCoords: Coordinates | null;
  searchCoords: Coordinates | null;
  searchLabel?: string;
  fitAllTrigger?: number;
  onOpenStoreDetails: (store: StoreBranch) => void;
  isDarkMode?: boolean;
  isOffline?: boolean;
  routeStore?: StoreBranch | null;
  routeTravelMode?: TravelModeOption;
  onChangeRouteTravelMode?: (mode: TravelModeOption) => void;
  onShowRouteOnMap?: (store: StoreBranch, mode?: TravelModeOption) => void;
  onClearRoute?: () => void;
  isLocating?: boolean;
  distanceUnit?: DistanceUnit;
  mapStyle?: MapStyleOption;
  focusTarget?: { position: Coordinates; zoom: number; key: number } | null;
  favoriteStoreIds?: Set<string>;
  showFavoritesMapOverlay?: boolean;
  selectedCategories?: StoreCategory[];
}

export const MapView: React.FC<MapViewProps> = ({
  stores,
  matchingStoreIds,
  selectedStoreId,
  onSelectStore,
  onDeselectStore,
  centerCoords,
  zoomLevel,
  userCoords,
  searchCoords,
  searchLabel = '',
  fitAllTrigger = 0,
  onOpenStoreDetails,
  isDarkMode = false,
  isOffline = false,
  routeStore = null,
  routeTravelMode = 'driving',
  onChangeRouteTravelMode,
  onShowRouteOnMap,
  onClearRoute,
  isLocating = false,
  distanceUnit = 'km',
  mapStyle = 'roadmap',
  focusTarget = null,
  favoriteStoreIds,
  showFavoritesMapOverlay = false,
  selectedCategories = [],
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<MapViewport>({ center: centerCoords, zoom: zoomLevel });
  const size = useContainerSize(wrapperRef);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const [cityWeather, setCityWeather] = useState<CityWeatherSummary | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const prevHadUserCoordsRef = useRef(false);

  const palette = sovereignPalette(mapStyle);
  const routeOrigin = searchCoords || userCoords;
  const originCoords = searchCoords || userCoords || viewport.center;
  const { routeData, isLoadingRoute, liveRouteProgress, liveRouteUserCoords } = useRouteOverlay(
    routeStore, routeOrigin, routeTravelMode, isOffline, userCoords, sizeRef, setViewport
  );

  const selectedStoreObj = useMemo(
    () => (selectedStoreId ? stores.find((s) => s.id === selectedStoreId) ?? null : null),
    [stores, selectedStoreId]
  );
  const favoriteStoresList = useMemo(
    () => (favoriteStoreIds ? stores.filter((s) => favoriteStoreIds.has(s.id)) : []),
    [stores, favoriteStoreIds]
  );

  const fitToAllStores = () => {
    const points = stores.map((s) => s.position);
    if (userCoords) points.push(userCoords);
    if (searchCoords) points.push(searchCoords);
    const next = fitViewport(points, sizeRef.current.width, sizeRef.current.height, 60);
    if (next) setViewport(next);
  };

  const fitToFavoriteStores = () => {
    if (favoriteStoresList.length === 0) return;
    if (favoriteStoresList.length === 1) {
      setViewport({ center: favoriteStoresList[0]!.position, zoom: 13 });
      return;
    }
    const next = fitViewport(favoriteStoresList.map((s) => s.position), sizeRef.current.width, sizeRef.current.height, 72);
    if (next) setViewport(next);
  };

  useEffect(() => {
    if (fitAllTrigger > 0) fitToAllStores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitAllTrigger]);

  useEffect(() => {
    if (searchCoords) setViewport({ center: searchCoords, zoom: 11.5 });
  }, [searchCoords]);

  useEffect(() => {
    const hasUser = Boolean(userCoords);
    const wasActive = prevHadUserCoordsRef.current;
    prevHadUserCoordsRef.current = hasUser;
    if (userCoords && !wasActive && !searchCoords && !selectedStoreId) {
      setViewport({ center: userCoords, zoom: 11.5 });
    }
  }, [userCoords, searchCoords, selectedStoreId]);

  useEffect(() => {
    if (focusTarget) setViewport({ center: focusTarget.position, zoom: focusTarget.zoom });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget?.key]);

  useEffect(() => {
    if (showFavoritesMapOverlay && favoriteStoresList.length > 0) fitToFavoriteStores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFavoritesMapOverlay, favoriteStoresList.length]);

  const viewportBounds = useMemo(() => {
    const topLeft = screenPixelToLatLng(0, 0, viewport, size.width, size.height);
    const bottomRight = screenPixelToLatLng(size.width, size.height, viewport, size.width, size.height);
    return boundsOfPoints([topLeft, bottomRight]);
  }, [viewport, size]);

  useEffect(() => {
    if (!selectedStoreObj || routeStore || !viewportBounds) return;
    if (!boundsContains(viewportBounds, selectedStoreObj.position)) {
      setViewport((prev) => ({ ...prev, center: selectedStoreObj.position }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStoreObj?.id, routeStore]);

  // Current weather for the selected store's coordinates (keyless Open-Meteo).
  useEffect(() => {
    if (!selectedStoreObj || isOffline) {
      setCityWeather(null);
      setIsLoadingWeather(false);
      return;
    }
    const controller = new AbortController();
    setIsLoadingWeather(true);
    fetchWeatherForCoords(selectedStoreObj.position, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCityWeather(result);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingWeather(false);
      });
    return () => controller.abort();
  }, [selectedStoreObj?.id, selectedStoreObj?.position.lat, selectedStoreObj?.position.lng, isOffline]);

  const markers = useMemo<SovereignMarker[]>(
    () => buildMapViewMarkers({
      stores, matchingStoreIds, selectedStoreId, favoriteStoreIds, showFavoritesMapOverlay,
      selectedCategories, zoom: viewport.zoom, userCoords, liveRouteUserCoords,
      searchCoords, searchLabel, palette,
    }),
    [stores, matchingStoreIds, selectedStoreId, favoriteStoreIds, showFavoritesMapOverlay, selectedCategories, viewport.zoom, userCoords, liveRouteUserCoords, searchCoords, searchLabel, palette]
  );

  const handleMarkerSelect = (marker: SovereignMarker) => {
    if (marker.kind !== 'store') return;
    const store = stores.find((s) => s.id === marker.id);
    if (store) onSelectStore(store);
  };

  const userScreenIndicator = useMemo(
    () => (userCoords ? calculateScreenEdgeIndicator(userCoords, viewport.center, viewport.zoom, size.width, size.height, 28) : null),
    [userCoords, viewport, size]
  );
  const searchScreenIndicator = useMemo(
    () => (searchCoords ? calculateScreenEdgeIndicator(searchCoords, viewport.center, viewport.zoom, size.width, size.height, 28) : null),
    [searchCoords, viewport, size]
  );
  const isUserVisible = !userCoords || !viewportBounds || boundsContains(viewportBounds, userCoords);
  const isSearchVisible = !searchCoords || !viewportBounds || boundsContains(viewportBounds, searchCoords);

  const popup = selectedStoreObj
    ? {
        markerId: selectedStoreObj.id,
        content: (
          <StorePopup
            store={selectedStoreObj}
            originCoords={originCoords}
            distanceUnit={distanceUnit}
            routeTravelMode={routeTravelMode}
            palette={palette}
            onOpenStoreDetails={onOpenStoreDetails}
            onShowRouteOnMap={onShowRouteOnMap}
            onDeselectStore={onDeselectStore}
          />
        ),
      }
    : null;

  const remoteTilesEnabled = !isOffline && isSovereignRemoteAvailable();

  return (
    <div
      ref={wrapperRef}
      data-testid="map-view"
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: 320, background: palette.basemapBg }}
    >
      <SovereignMapCanvas
        viewport={viewport}
        onViewportChange={setViewport}
        markers={markers}
        routes={routeData ? [{
          id: `route-${routeStore?.id ?? 'none'}`,
          path: routeData.path,
          color: ROUTE_MODE_COLORS[routeTravelMode],
          casingColor: palette.routeCasing,
          width: 5,
        }] : []}
        isDarkMode={isDarkMode}
        mapStyle={mapStyle}
        remoteTilesEnabled={remoteTilesEnabled}
        tileUrlTemplate={resolveSovereignTileUrlTemplate()}
        attribution={getSovereignAttribution()}
        onMarkerSelect={handleMarkerSelect}
        onBackgroundClick={() => onDeselectStore?.()}
        popup={popup}
        offlineChip={isOffline ? 'Offline mode: sovereign vector basemap' : null}
        ariaLabel="Store proximity sovereign map"
      >
        {stores.length > 0 && (
          <FitControls
            onFitAll={fitToAllStores}
            favorites={showFavoritesMapOverlay ? { count: favoriteStoresList.length, onFit: fitToFavoriteStores } : null}
            palette={palette}
          />
        )}
        {selectedStoreObj && !isOffline && (isLoadingWeather || cityWeather) && (
          <WeatherPill city={selectedStoreObj.city} weather={cityWeather} isLoading={isLoadingWeather} palette={palette} />
        )}
        {routeStore && (
          <RouteHud
            routeStore={routeStore}
            searchLabel={searchLabel}
            routeTravelMode={routeTravelMode}
            onChangeRouteTravelMode={onChangeRouteTravelMode}
            onClearRoute={onClearRoute}
            onOpenStoreDetails={onOpenStoreDetails}
            isLoading={isLoadingRoute}
            error={null}
            routeData={routeData}
            liveProgress={liveRouteProgress}
            distanceUnit={distanceUnit}
            geoHref={buildGeoUri(routeStore.position, routeStore.title)}
            palette={palette}
          />
        )}
        {!routeStore && selectedStoreObj && onShowRouteOnMap && (
          <SelectedStoreBar
            store={selectedStoreObj}
            isLocating={isLocating}
            routeTravelMode={routeTravelMode}
            onShowRouteOnMap={onShowRouteOnMap}
            onOpenStoreDetails={onOpenStoreDetails}
            onDeselectStore={onDeselectStore}
            palette={palette}
          />
        )}
        {userCoords && userScreenIndicator && (!isUserVisible || userScreenIndicator.isOffScreen) && (
          <CompassButton
            indicator={userScreenIndicator}
            distanceLabel={formatCompassDistance(calculateDistance(viewport.center, userCoords), distanceUnit)}
            targetLabel="Your Location"
            ariaLabel="Center on user location"
            onClick={() => setViewport({ center: userCoords, zoom: 12 })}
            palette={palette}
          />
        )}
        {searchCoords && searchScreenIndicator && (!isSearchVisible || searchScreenIndicator.isOffScreen) && (
          <CompassButton
            indicator={searchScreenIndicator}
            distanceLabel={formatCompassDistance(calculateDistance(viewport.center, searchCoords), distanceUnit)}
            targetLabel={searchLabel ? `Searched: ${searchLabel}` : 'Searched Location'}
            ariaLabel="Center on searched location"
            onClick={() => setViewport({ center: searchCoords, zoom: 13 })}
            palette={palette}
          />
        )}
      </SovereignMapCanvas>
    </div>
  );
};
