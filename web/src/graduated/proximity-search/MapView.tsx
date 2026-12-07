import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import type { StoreBranch, Coordinates, DistanceUnit, MapStyleOption, StoreCategory } from './types.ts';
import {
  importMapsLibrary,
  resolveMapsMapId,
  canUseMapIdConfig,
  getMapsAttributionId,
} from './mapsLoader.ts';
import {
  ArrowUp,
  AlertTriangle,
  Key,
  ExternalLink,
  WifiOff,
  Route,
  Car,
  Footprints,
  TrainFront,
  X,
  Navigation,
  Activity,
  Info,
  Sun,
  Moon,
  CloudSun,
  Cloud,
  CloudFog,
  CloudRain,
  CloudLightning,
  CloudSnow,
  Maximize2,
  Clock,
  CheckCircle2,
  Heart,
  Plus,
  Minus,
} from 'lucide-react';

import {
  calculateDistance,
  formatDistance,
  formatPreciseDistance,
  calculateScreenEdgeIndicator,
  getDirectionsUrl,
  type TravelModeOption,
} from './distance.ts';
import { fetchRouteOverlay, formatArrivalTime, type RouteOverlayResult } from './routeDistance.ts';
import { fetchWeatherForCoords, type CityWeatherSummary, type WeatherIconType } from './weather.ts';

interface LiveRouteProgress {
  remainingDistanceKm: number;
  remainingMinutes: number;
  progressPercent: number;
  hasArrived: boolean;
  isLiveTracking: boolean;
}

/**
 * Computes remaining distance, estimated travel time, and completion progress (0-100%)
 * by projecting the user's current position onto the computed route polyline.
 */
function computeLiveRouteProgress(
  currentPos: Coordinates,
  destination: Coordinates,
  path: Coordinates[],
  baselineTotalKm: number,
  baselineTotalMinutes: number,
  isLiveTracking: boolean
): LiveRouteProgress {
  const directToDestKm = calculateDistance(currentPos, destination);
  if (directToDestKm <= 0.075) {
    return {
      remainingDistanceKm: 0,
      remainingMinutes: 0,
      progressPercent: 100,
      hasArrived: true,
      isLiveTracking,
    };
  }

  let remainingRatio = 1;

  if (path.length >= 2) {
    let closestIdx = 0;
    let minPointDist = Infinity;
    for (let i = 0; i < path.length; i++) {
      const d = calculateDistance(currentPos, path[i]);
      if (d < minPointDist) {
        minPointDist = d;
        closestIdx = i;
      }
    }

    let totalPathKm = 0;
    let remainingPathKm = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const segKm = calculateDistance(path[i], path[i + 1]);
      totalPathKm += segKm;
      if (i >= closestIdx) {
        remainingPathKm += segKm;
      }
    }

    if (totalPathKm > 0.05) {
      const offRoutePenaltyKm = minPointDist > 0.15 ? minPointDist : 0;
      const effectiveRemaining = remainingPathKm + offRoutePenaltyKm;
      remainingRatio = Math.max(0, Math.min(1, effectiveRemaining / totalPathKm));
    }
  } else if (baselineTotalKm > 0.05) {
    remainingRatio = Math.max(0, Math.min(1, directToDestKm / baselineTotalKm));
  }

  const safeTotalKm = Math.max(baselineTotalKm, 0.1);
  const safeTotalMinutes = Math.max(baselineTotalMinutes, 1);
  const remainingDistanceKm = Math.max(0.05, safeTotalKm * remainingRatio);
  const remainingMinutes = Math.max(1, Math.round(safeTotalMinutes * remainingRatio));
  const progressPercent = Math.max(0, Math.min(99, Math.round((1 - remainingRatio) * 100)));

  return {
    remainingDistanceKm,
    remainingMinutes,
    progressPercent,
    hasArrived: false,
    isLiveTracking,
  };
}

// Retain camera position across map instance recreation on theme toggle
let globalLastCamera: { center: Coordinates; zoom: number } | null = null;

interface MapViewProps {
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
  onOpenKeySettings?: () => void;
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

const CATEGORY_MARKER_THEME: Record<
  StoreCategory,
  { color: string; darkColor: string; ring: string; badge: string }
> = {
  Groceries: { color: '#059669', darkColor: '#10b981', ring: 'rgba(16, 185, 129, 0.28)', badge: 'G' },
  Electronics: { color: '#2563eb', darkColor: '#3b82f6', ring: 'rgba(59, 130, 246, 0.28)', badge: 'E' },
  Pharmacy: { color: '#0d9488', darkColor: '#14b8a6', ring: 'rgba(20, 184, 166, 0.28)', badge: '+' },
  Clothing: { color: '#7c3aed', darkColor: '#8b5cf6', ring: 'rgba(139, 92, 246, 0.28)', badge: 'C' },
  'Home & Living': { color: '#d97706', darkColor: '#f59e0b', ring: 'rgba(245, 158, 11, 0.28)', badge: 'H' },
  'Health & Beauty': { color: '#db2777', darkColor: '#ec4899', ring: 'rgba(236, 72, 153, 0.28)', badge: 'B' },
};

/**
 * Creates the official Google Maps Places UI Kit Place Details Compact widget
 * from the clicked placeId.
 */
async function createPlaceDetailsCompactWidget({
  placeId,
  isDarkMode,
}: {
  placeId: string;
  isDarkMode: boolean;
}): Promise<HTMLElement> {
  const placesLib = await importMapsLibrary<any>('places');
  const PlaceDetailsCompactElement =
    placesLib?.PlaceDetailsCompactElement ||
    (window as any).google?.maps?.places?.PlaceDetailsCompactElement;
  const PlaceDetailsPlaceRequestElement =
    placesLib?.PlaceDetailsPlaceRequestElement ||
    (window as any).google?.maps?.places?.PlaceDetailsPlaceRequestElement;
  const PlaceAllContentElement =
    placesLib?.PlaceAllContentElement ||
    (window as any).google?.maps?.places?.PlaceAllContentElement;

  // 1. Create the <gmp-place-details-compact> element
  const compactEl: HTMLElement = PlaceDetailsCompactElement
    ? new PlaceDetailsCompactElement()
    : document.createElement('gmp-place-details-compact');

  // Always keep the compact horizontal layout across laptop, tablet, and mobile
  compactEl.setAttribute('orientation', 'horizontal');
  compactEl.setAttribute('truncation-preferred', '');
  compactEl.setAttribute('color-scheme', isDarkMode ? 'dark' : 'light');

  // Compact responsive sizing: perfectly proportioned on mobile, tablet, and laptop
  const screenW = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const compactWidth = screenW < 640 ? Math.min(290, screenW - 32) : screenW < 1024 ? 320 : 350;

  compactEl.style.width = `${compactWidth}px`;
  compactEl.style.maxWidth = `${compactWidth}px`;
  compactEl.style.minWidth = '240px';
  compactEl.style.boxSizing = 'border-box';
  compactEl.style.display = 'block';

  // Apply theme styling directly to custom element
  if (isDarkMode) {
    compactEl.style.setProperty('--gmp-place-color-background', '#0f172a');
    compactEl.style.setProperty('--gmp-place-color-on-background', '#f8fafc');
    compactEl.style.setProperty('--gmp-place-color-surface-container', '#1e293b');
    compactEl.style.setProperty('--gmp-place-color-on-surface-variant', '#94a3b8');
  } else {
    compactEl.style.setProperty('--gmp-place-color-background', '#ffffff');
    compactEl.style.setProperty('--gmp-place-color-on-background', '#0f172a');
    compactEl.style.setProperty('--gmp-place-color-surface-container', '#f1f5f9');
    compactEl.style.setProperty('--gmp-place-color-on-surface-variant', '#64748b');
  }
  compactEl.style.setProperty('--gmp-place-font-family', 'inherit');
  compactEl.style.setProperty('--gmp-place-border-radius', '12px');

  // 2. Child request element specifying placeId from the click event
  const placeRequestEl: HTMLElement = PlaceDetailsPlaceRequestElement
    ? new PlaceDetailsPlaceRequestElement()
    : document.createElement('gmp-place-details-place-request');

  try {
    (placeRequestEl as any).place = placeId;
  } catch {
    // Property setter might be attribute-only in certain SDK builds
  }
  placeRequestEl.setAttribute('place', placeId);
  compactEl.appendChild(placeRequestEl);

  // 3. Child all content element displaying place info
  const contentEl: HTMLElement = PlaceAllContentElement
    ? new PlaceAllContentElement()
    : document.createElement('gmp-place-all-content');
  compactEl.appendChild(contentEl);

  return compactEl;
}

/**
 * Safely detaches either an AdvancedMarkerElement or a custom OverlayView marker from its map.
 */
function clearMapMarker(marker: any): void {
  if (!marker) return;
  try {
    if (typeof marker.setMap === 'function') {
      marker.setMap(null);
    } else {
      marker.map = null;
    }
  } catch {
    // ignore cleanup errors
  }
}

/**
 * Creates a non-deprecated google.maps.OverlayView-based interactive HTML marker
 * as a seamless fallback when Cloud Map ID / Advanced Markers are unavailable.
 */
function createDomOverlayMarker(
  gMaps: any,
  opts: {
    map: google.maps.Map | null;
    position: Coordinates;
    content: HTMLElement;
    zIndex?: number;
    title?: string;
    anchor?: 'pin' | 'center';
  }
): any {
  if (!gMaps?.OverlayView) return null;

  class DomOverlayMarker extends gMaps.OverlayView {
    private positionCoords: Coordinates;
    private wrapper: HTMLDivElement;

    constructor() {
      super();
      this.positionCoords = opts.position;
      this.wrapper = document.createElement('div');
      this.wrapper.style.position = 'absolute';
      this.wrapper.style.transform =
        opts.anchor === 'center' ? 'translate(-50%, -50%)' : 'translate(-50%, -14px)';
      this.wrapper.style.zIndex = String(opts.zIndex ?? 1);
      this.wrapper.style.pointerEvents = 'none';
      if (opts.title) {
        this.wrapper.title = opts.title;
      }
      this.wrapper.appendChild(opts.content);
      if (opts.map) {
        this.setMap(opts.map);
      }
    }

    onAdd() {
      const panes = this.getPanes?.();
      if (panes?.overlayMouseTarget) {
        panes.overlayMouseTarget.appendChild(this.wrapper);
      }
    }

    draw() {
      const projection = this.getProjection?.();
      if (!projection || !gMaps?.LatLng) return;
      const point = projection.fromLatLngToDivPixel(
        new gMaps.LatLng(this.positionCoords.lat, this.positionCoords.lng)
      );
      if (point) {
        this.wrapper.style.left = `${point.x}px`;
        this.wrapper.style.top = `${point.y}px`;
      }
    }

    onRemove() {
      if (this.wrapper.parentNode) {
        this.wrapper.parentNode.removeChild(this.wrapper);
      }
    }
  }

  return new DomOverlayMarker();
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
  onOpenKeySettings,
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
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersMapRef = useRef<Map<string, any>>(new Map());
  const userMarkerRef = useRef<any | null>(null);
  const searchMarkerRef = useRef<any | null>(null);
  const routePolylinesRef = useRef<google.maps.Polyline[]>([]);
  const poiInfoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const renderMarkersRef = useRef<((targetMap: google.maps.Map | null) => Promise<void>) | null>(null);
  const capabilitiesSettledRef = useRef<boolean>(false);
  const canUseAdvancedMarkersRef = useRef<boolean>(false);
  const isOfflineRef = useRef<boolean>(isOffline);
  isOfflineRef.current = isOffline;

  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isOverQuota, setIsOverQuota] = useState(false);
  const [isQuotaBannerDismissed, setIsQuotaBannerDismissed] = useState(false);
  const [loadingPoi, setLoadingPoi] = useState(false);
  const [activeRouteData, setActiveRouteData] = useState<RouteOverlayResult | null>(null);
  const [isLoadingRouteOverlay, setIsLoadingRouteOverlay] = useState(false);
  const [routeOverlayError, setRouteOverlayError] = useState<string | null>(null);
  const [liveRouteUserCoords, setLiveRouteUserCoords] = useState<Coordinates | null>(null);
  const [isLiveTrackingMovement, setIsLiveTrackingMovement] = useState(false);
  const routeBaselineRef = useRef<{
    routeKey: string;
    totalDistanceKm: number;
    totalDurationMinutes: number;
  } | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(globalLastCamera?.zoom ?? zoomLevel);
  const [currentMapCenter, setCurrentMapCenter] = useState<Coordinates>(globalLastCamera?.center ?? centerCoords);
  const [currentBounds, setCurrentBounds] = useState<google.maps.LatLngBounds | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const [cityWeather, setCityWeather] = useState<CityWeatherSummary | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);

  // Listen for Google Maps quota events dispatched by global Tier 1 listener
  useEffect(() => {
    const handleQuotaEvent = () => {
      setIsOverQuota(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaEvent);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaEvent);
    };
  }, []);

  const originCoords = searchCoords || userCoords || currentMapCenter;

  // Track map container size changes with ResizeObserver
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const updateSize = () => {
      if (mapContainerRef.current) {
        setContainerSize({
          width: mapContainerRef.current.clientWidth || 800,
          height: mapContainerRef.current.clientHeight || 600,
        });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(mapContainerRef.current);
    return () => ro.disconnect();
  }, []);

  // Fit map viewport to encompass all stores in list
  const fitToAllStores = () => {
    if (isOfflineRef.current || !mapInstanceRef.current || stores.length === 0) return;
    try {
      const gMaps = (window as any).google?.maps;
      if (!gMaps) return;

      const bounds = new gMaps.LatLngBounds();
      stores.forEach((store) => {
        bounds.extend(store.position);
      });

      if (userCoords) {
        bounds.extend(userCoords);
      }
      if (searchCoords) {
        bounds.extend(searchCoords);
      }

      mapInstanceRef.current.fitBounds(bounds, {
        top: 60,
        right: 60,
        bottom: 60,
        left: 60,
      });
    } catch (err) {
      console.warn('fitToAllStores bounds error:', err);
    }
  };

  const favoriteStoresList = useMemo(
    () => (favoriteStoreIds ? stores.filter((s) => favoriteStoreIds.has(s.id)) : []),
    [stores, favoriteStoreIds]
  );

  // Fit map viewport to encompass all saved favorite store pins when Map Overlay is active
  const fitToFavoriteStores = useCallback(() => {
    if (isOfflineRef.current || !mapInstanceRef.current || favoriteStoresList.length === 0) return;
    try {
      const gMaps = (window as any).google?.maps;
      if (!gMaps) return;
      if (favoriteStoresList.length === 1) {
        mapInstanceRef.current.panTo(favoriteStoresList[0].position);
        mapInstanceRef.current.setZoom(13);
        return;
      }
      const bounds = new gMaps.LatLngBounds();
      favoriteStoresList.forEach((store) => bounds.extend(store.position));
      mapInstanceRef.current.fitBounds(bounds, {
        top: 72,
        right: 64,
        bottom: 84,
        left: 64,
      });
    } catch (err) {
      console.warn('fitToFavoriteStores bounds error:', err);
    }
  }, [favoriteStoresList]);

  // Smoothly frame all saved favorite pins whenever the user enables the Favorites Map Overlay
  useEffect(() => {
    if (showFavoritesMapOverlay && mapLoaded && !isOffline && favoriteStoresList.length > 0) {
      fitToFavoriteStores();
    }
  }, [showFavoritesMapOverlay, mapLoaded, isOffline, fitToFavoriteStores, favoriteStoresList.length]);

  // User GPS off-screen distance, visibility & edge indicator
  const isUserVisible = useMemo(() => {
    if (!userCoords || !currentBounds) return true;
    try {
      const gMaps = (window as any).google?.maps;
      if (!gMaps) return true;
      const latLng = new gMaps.LatLng(userCoords.lat, userCoords.lng);
      return currentBounds.contains(latLng);
    } catch {
      return true;
    }
  }, [userCoords, currentBounds]);

  const distanceToUser = useMemo(() => {
    if (!userCoords) return null;
    return calculateDistance(currentMapCenter, userCoords);
  }, [userCoords, currentMapCenter]);

  const userScreenIndicator = useMemo(() => {
    if (!userCoords) return null;
    return calculateScreenEdgeIndicator(
      userCoords,
      currentMapCenter,
      currentZoom,
      containerSize.width,
      containerSize.height,
      28
    );
  }, [userCoords, currentMapCenter, currentZoom, containerSize]);

  // Search autocomplete off-screen distance, visibility & edge indicator
  const isSearchVisible = useMemo(() => {
    if (!searchCoords || !currentBounds) return true;
    try {
      const gMaps = (window as any).google?.maps;
      if (!gMaps) return true;
      const latLng = new gMaps.LatLng(searchCoords.lat, searchCoords.lng);
      return currentBounds.contains(latLng);
    } catch {
      return true;
    }
  }, [searchCoords, currentBounds]);

  const distanceToSearch = useMemo(() => {
    if (!searchCoords) return null;
    return calculateDistance(currentMapCenter, searchCoords);
  }, [searchCoords, currentMapCenter]);

  const searchScreenIndicator = useMemo(() => {
    if (!searchCoords) return null;
    return calculateScreenEdgeIndicator(
      searchCoords,
      currentMapCenter,
      currentZoom,
      containerSize.width,
      containerSize.height,
      28
    );
  }, [searchCoords, currentMapCenter, currentZoom, containerSize]);

  // 1. Initialize Google Map Instance
  const [onlineRetryTick, setOnlineRetryTick] = useState(0);

  // Trigger map initialization when reconnecting if map was never loaded while offline
  useEffect(() => {
    if (!isOffline && !mapInstanceRef.current) {
      setOnlineRetryTick((prev) => prev + 1);
    }
  }, [isOffline]);

  // Lock/unlock map gestures when toggling offline/online so panning/zooming does not request tiles offline
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    try {
      map.setOptions({
        gestureHandling: isOffline ? 'none' : 'greedy',
        draggable: !isOffline,
        zoomControl: false,
        keyboardShortcuts: !isOffline,
      });
    } catch {
      // ignore map option errors
    }
    if (isOffline && poiInfoWindowRef.current) {
      poiInfoWindowRef.current.close();
      setLoadingPoi(false);
    }
  }, [isOffline, mapLoaded]);

  useEffect(() => {
    if (isOfflineRef.current) return;
    let isMounted = true;
    let capabilitiesTimerId: number | null = null;
    let capabilitiesListener: google.maps.MapsEventListener | null = null;

    capabilitiesSettledRef.current = false;
    canUseAdvancedMarkersRef.current = false;

    async function initMap() {
      if (!mapContainerRef.current || isOfflineRef.current) return;

      try {
        const [mapsLib, , , coreLib, configuredMapId] = await Promise.all([
          importMapsLibrary<google.maps.MapsLibrary>('maps'),
          importMapsLibrary<any>('marker').catch(() => null),
          importMapsLibrary<any>('places').catch(() => null),
          importMapsLibrary<any>('core').catch(() => null),
          resolveMapsMapId(),
        ]);

        const mapIdUsable = configuredMapId ? await canUseMapIdConfig(configuredMapId) : false;

        const MapClass = mapsLib?.Map || (window as any).google?.maps?.Map;
        const InfoWindowClass = mapsLib?.InfoWindow || (window as any).google?.maps?.InfoWindow;
        const ColorScheme = coreLib?.ColorScheme || (window as any).google?.maps?.ColorScheme;

        if (!isMounted || !mapContainerRef.current) return;

        if (MapClass && !mapInstanceRef.current) {
          const attributionId = getMapsAttributionId();
          if (mapContainerRef.current && attributionId) {
            mapContainerRef.current.setAttribute('internalusageattributionids', attributionId);
          }

          const activeColorScheme = ColorScheme
            ? (isDarkMode ? ColorScheme.DARK : ColorScheme.LIGHT)
            : (isDarkMode ? 'DARK' : 'LIGHT');

          const initialCenter = globalLastCamera ? globalLastCamera.center : centerCoords;
          const initialZoom = globalLastCamera ? globalLastCamera.zoom : zoomLevel;

          const mapOptions: google.maps.MapOptions & { internalUsageAttributionIds?: string[]; colorScheme?: any } = {
            center: initialCenter,
            zoom: initialZoom,
            ...(mapIdUsable ? { mapId: configuredMapId } : {}),
            mapTypeId: mapStyle,
            ...(attributionId ? { internalUsageAttributionIds: [attributionId] } : {}),
            disableDefaultUI: false,
            zoomControl: false,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            rotateControl: false,
            scaleControl: true,
            gestureHandling: 'greedy',
            heading: 0,
            tilt: 0,
            colorScheme: activeColorScheme,
          };

          const map: google.maps.Map = new MapClass(mapContainerRef.current, mapOptions);

          const settleMarkerCapabilities = (useAdvanced: boolean) => {
            if (!isMounted) return;
            if (capabilitiesTimerId !== null) {
              window.clearTimeout(capabilitiesTimerId);
              capabilitiesTimerId = null;
            }
            const changed =
              !capabilitiesSettledRef.current ||
              canUseAdvancedMarkersRef.current !== useAdvanced;
            capabilitiesSettledRef.current = true;
            canUseAdvancedMarkersRef.current = useAdvanced;
            if (changed && mapInstanceRef.current === map && renderMarkersRef.current) {
              renderMarkersRef.current(map);
            }
          };

          if (mapIdUsable) {
            capabilitiesListener = map.addListener('mapcapabilities_changed', () => {
              const caps = (map as any).getMapCapabilities?.();
              settleMarkerCapabilities(Boolean(caps?.isAdvancedMarkersAvailable));
            });
            // Safety fallback if mapcapabilities_changed does not fire promptly
            capabilitiesTimerId = window.setTimeout(() => {
              const caps = (map as any).getMapCapabilities?.();
              settleMarkerCapabilities(Boolean(caps?.isAdvancedMarkersAvailable));
            }, 1200);
          } else {
            capabilitiesSettledRef.current = true;
            canUseAdvancedMarkersRef.current = false;
          }

          const updateViewportState = () => {
            const center = map.getCenter();
            const z = map.getZoom();
            if (center) {
              const coords = { lat: center.lat(), lng: center.lng() };
              setCurrentMapCenter(coords);
              if (z !== undefined) {
                globalLastCamera = { center: coords, zoom: z };
              }
            }
            const bounds = map.getBounds();
            if (bounds) {
              setCurrentBounds(bounds);
            }
            if (z !== undefined) {
              setCurrentZoom(z);
            }
          };

          map.addListener('center_changed', updateViewportState);
          map.addListener('bounds_changed', updateViewportState);
          map.addListener('zoom_changed', updateViewportState);
          map.addListener('idle', updateViewportState);

          // Ensure places custom elements are registered
          if (typeof window !== 'undefined' && window.customElements) {
            try {
              await Promise.race([
                window.customElements.whenDefined('gmp-place-details-compact'),
                new Promise((resolve) => setTimeout(resolve, 1500)),
              ]);
            } catch (e) {
              // Non-blocking fallback
            }
          }

          // Set up InfoWindow for basemap POI clicks with compact bounds
          const poiInfoWindow = new InfoWindowClass({
            maxWidth: 360,
          });
          poiInfoWindowRef.current = poiInfoWindow;

          let activeFetchId = 0;

          poiInfoWindow.addListener('closeclick', () => {
            activeFetchId++;
            setLoadingPoi(false);
          });

          // Type guard helper to safely check for placeId on the event
          function isIconMouseEvent(e: any): boolean {
            return Boolean(e && 'placeId' in e && e.placeId);
          }

          // Handle basemap POI clicks: use official Places UI Kit with placeId from the click
          map.addListener('click', async (event: any) => {
            if (isOfflineRef.current || (typeof navigator !== 'undefined' && !navigator.onLine)) {
              setLoadingPoi(false);
              poiInfoWindow.close();
              return;
            }
            if (isIconMouseEvent(event) && event.placeId) {
              if (typeof event.stop === 'function') {
                event.stop();
              }

              const placeId = event.placeId;
              const clickPos = event.latLng;

              setLoadingPoi(true);

              try {
                // Create the official Places UI Kit widget using the click event's placeId
                const widget = await createPlaceDetailsCompactWidget({
                  placeId,
                  isDarkMode,
                });

                setLoadingPoi(false);
                poiInfoWindow.setContent(widget);
                poiInfoWindow.setPosition(clickPos);
                poiInfoWindow.open({ map });
              } catch (err) {
                console.error('Failed to create Places UI Kit widget:', err);
                setLoadingPoi(false);
              }
            } else {
              setLoadingPoi(false);
              poiInfoWindow.close();
            }
          });

          mapInstanceRef.current = map;
          setMapLoaded(true);

          // Auto-fit all South Africa stores on initial load when at default South Africa center
          setTimeout(() => {
            if (map && (window as any).google?.maps?.event) {
              (window as any).google.maps.event.trigger(map, 'resize');
              if (!globalLastCamera && centerCoords.lat === -28.4793 && centerCoords.lng === 24.6727) {
                fitToAllStores();
              }
            }
          }, 250);
        }
      } catch (err) {
        console.warn('Map init error:', err);
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (capabilitiesTimerId !== null) {
        window.clearTimeout(capabilitiesTimerId);
        capabilitiesTimerId = null;
      }
      if (capabilitiesListener) {
        capabilitiesListener.remove();
        capabilitiesListener = null;
      }
      capabilitiesSettledRef.current = false;
      canUseAdvancedMarkersRef.current = false;
      if (mapInstanceRef.current) {
        const c = mapInstanceRef.current.getCenter();
        const z = mapInstanceRef.current.getZoom();
        if (c && z !== undefined) {
          globalLastCamera = { center: { lat: c.lat(), lng: c.lng() }, zoom: z };
        }
      }
      markersMapRef.current.forEach((m) => clearMapMarker(m));
      markersMapRef.current.clear();
      clearMapMarker(userMarkerRef.current);
      userMarkerRef.current = null;
      clearMapMarker(searchMarkerRef.current);
      searchMarkerRef.current = null;
      routePolylinesRef.current.forEach((polyline) => {
        try {
          polyline.setMap(null);
        } catch {
          // ignore cleanup errors
        }
      });
      routePolylinesRef.current = [];
      if (poiInfoWindowRef.current) {
        poiInfoWindowRef.current.close();
        poiInfoWindowRef.current = null;
      }
      mapInstanceRef.current = null;
      setMapLoaded(false);
    };
  }, [isDarkMode, onlineRetryTick]);

  const prevCenterRef = useRef<Coordinates | null>(null);
  const prevZoomRef = useRef<number | null>(null);

  // Fit bounds when fitAllTrigger is incremented (paused while offline)
  useEffect(() => {
    if (isOffline) return;
    if (fitAllTrigger > 0 && mapLoaded) {
      fitToAllStores();
    }
  }, [fitAllTrigger, isOffline]);

  // Pan and zoom directly when a search location or suggested city is selected (paused while offline)
  useEffect(() => {
    if (isOffline || !mapInstanceRef.current || !searchCoords || !mapLoaded) return;
    mapInstanceRef.current.panTo(searchCoords);
    mapInstanceRef.current.setZoom(11.5);
  }, [searchCoords, mapLoaded, isOffline]);

  const prevHadUserCoordsRef = useRef<boolean>(false);

  // Pan and zoom once when user location first activates (avoid hijacking camera on continuous GPS movement)
  useEffect(() => {
    const hasUser = Boolean(userCoords);
    const wasActive = prevHadUserCoordsRef.current;
    prevHadUserCoordsRef.current = hasUser;

    if (isOffline || !mapInstanceRef.current || !userCoords || !mapLoaded) return;
    if (!wasActive && !searchCoords && !selectedStoreId) {
      mapInstanceRef.current.panTo(userCoords);
      mapInstanceRef.current.setZoom(11.5);
    }
  }, [userCoords, searchCoords, selectedStoreId, mapLoaded, isOffline]);

  // Pan and zoom directly to a focused target (e.g., closest store)
  useEffect(() => {
    if (isOffline || !mapInstanceRef.current || !focusTarget || !mapLoaded) return;
    mapInstanceRef.current.panTo(focusTarget.position);
    mapInstanceRef.current.setZoom(focusTarget.zoom);
  }, [focusTarget?.key, mapLoaded, isOffline]);

  // Synchronize Google Map basemap view style (roadmap, satellite, terrain)
  useEffect(() => {
    if (isOffline || !mapInstanceRef.current || !mapLoaded) return;
    try {
      mapInstanceRef.current.setMapTypeId(mapStyle);
    } catch (err) {
      console.warn('Map style update note:', err);
    }
  }, [mapStyle, mapLoaded, isOffline]);

  // Zoom threshold for rendering detailed vs minimalist marker pins
  const isDetailedZoom = currentZoom >= 11;

  // Render Advanced Markers (or OverlayView fallback if Map ID capabilities are unavailable) on the map
  const renderMarkersOnMap = useCallback(
    async (targetMap: google.maps.Map | null) => {
      if (!targetMap || isOfflineRef.current || !capabilitiesSettledRef.current) return;

      try {
        const gMaps = (window as any).google?.maps;
        const mapCaps = (targetMap as any).getMapCapabilities?.();
        const advancedMarkersAvailable =
          canUseAdvancedMarkersRef.current &&
          (mapCaps ? Boolean(mapCaps.isAdvancedMarkersAvailable) : true);

        let AdvancedMarkerElement: any = null;
        if (advancedMarkersAvailable) {
          const markerLib = await importMapsLibrary<google.maps.MarkerLibrary>('marker').catch(() => null);
          AdvancedMarkerElement =
            markerLib?.AdvancedMarkerElement ||
            (window as any).google?.maps?.marker?.AdvancedMarkerElement ||
            null;
        }

        // Clear existing store markers
        markersMapRef.current.forEach((marker) => clearMapMarker(marker));
        markersMapRef.current.clear();

        const hasCategoryFilter = selectedCategories.length > 0;

        // Render store markers
        stores.forEach((store) => {
          const isSelected = store.id === selectedStoreId;
          const isFavoriteOverlayPin = Boolean(
            showFavoritesMapOverlay && favoriteStoreIds?.has(store.id)
          );
          const isMatching =
            isFavoriteOverlayPin || !matchingStoreIds || matchingStoreIds.has(store.id);
          const catTheme = CATEGORY_MARKER_THEME[store.category];
          const activeCatColor = isDarkMode ? catTheme.darkColor : catTheme.color;

          const pinWrapper = document.createElement('div');
          pinWrapper.style.transformOrigin = 'bottom center';
          pinWrapper.style.pointerEvents = 'none';
          pinWrapper.style.display = 'flex';
          pinWrapper.style.flexDirection = 'column';
          pinWrapper.style.alignItems = 'center';

          const pinBody = document.createElement('div');
          pinBody.style.pointerEvents = 'auto';
          pinBody.style.transition = 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)';

          if (!isMatching) {
            // Disabled / Non-matching store marker (greyed out & faded when filters active)
            pinWrapper.className = 'transition-transform duration-200 select-none';
            pinWrapper.style.cursor = 'not-allowed';
            pinWrapper.style.opacity = hasCategoryFilter ? '0.24' : '0.65';
            pinBody.style.cursor = 'not-allowed';

            if (isDetailedZoom) {
              pinBody.style.width = '28px';
              pinBody.style.height = '28px';
              pinBody.style.backgroundColor = isDarkMode ? '#1e293b' : '#f1f5f9';
              pinBody.style.borderRadius = '50%';
              pinBody.style.display = 'flex';
              pinBody.style.alignItems = 'center';
              pinBody.style.justifyContent = 'center';
              pinBody.style.boxShadow = isDarkMode
                ? '0 2px 6px rgba(0, 0, 0, 0.4)'
                : '0 2px 6px rgba(0, 0, 0, 0.18)';
              pinBody.style.border = isDarkMode ? '1.5px solid #475569' : '2px solid #64748b';

              const iconSpan = document.createElement('span');
              iconSpan.style.color = '#64748b';
              iconSpan.style.fontWeight = '800';
              iconSpan.style.fontSize = '11px';
              iconSpan.style.pointerEvents = 'none';
              iconSpan.innerText = 'A';
              pinBody.appendChild(iconSpan);
            } else {
              pinBody.style.width = '8px';
              pinBody.style.height = '8px';
              pinBody.style.backgroundColor = isDarkMode ? '#475569' : '#64748b';
              pinBody.style.borderRadius = '50%';
              pinBody.style.border = isDarkMode ? '1px solid rgba(255, 255, 255, 0.2)' : '1.5px solid #ffffff';
              pinBody.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
            }

            pinBody.title = `${store.title} (${store.category} · Does not match active filters)`;
            pinBody.addEventListener('click', (e) => {
              e.stopPropagation();
              e.preventDefault();
            });
            pinBody.addEventListener('pointerdown', (e) => e.stopPropagation());
          } else {
            // Active matching store marker (or prominent Favorite Map Overlay pin)
            pinWrapper.className = 'group cursor-pointer transition-transform duration-200 transform hover:scale-125';
            pinBody.style.cursor = 'pointer';

            if (isFavoriteOverlayPin) {
              pinBody.style.position = 'relative';
              pinBody.style.zIndex = '3';
              pinBody.style.width = isSelected ? '38px' : '32px';
              pinBody.style.height = isSelected ? '38px' : '32px';
              pinBody.style.backgroundColor = isDarkMode ? '#e11d48' : '#e11d48';
              pinBody.style.borderRadius = '50%';
              pinBody.style.display = 'flex';
              pinBody.style.alignItems = 'center';
              pinBody.style.justifyContent = 'center';
              pinBody.style.border = isSelected
                ? '3px solid #ffffff'
                : isDarkMode
                ? '2px solid #fda4af'
                : '2.5px solid #ffffff';
              pinBody.style.boxShadow = isSelected
                ? '0 6px 20px rgba(225, 29, 72, 0.65), 0 0 0 4px rgba(244, 63, 94, 0.28)'
                : '0 4px 14px rgba(225, 29, 72, 0.5), 0 0 0 3px rgba(244, 63, 94, 0.2)';
              pinBody.innerHTML =
                '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="#ffffff" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none;"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
            } else if (isSelected) {
              // Selected store: refined active badge with animated CSS pulse halo
              pinBody.className = 'selected-store-pin-active';
              pinBody.style.position = 'relative';
              pinBody.style.zIndex = '2';
              pinBody.style.width = '36px';
              pinBody.style.height = '36px';
              pinBody.style.backgroundColor = isDarkMode ? '#1d4ed8' : '#2563eb';
              pinBody.style.borderRadius = '50%';
              pinBody.style.display = 'flex';
              pinBody.style.alignItems = 'center';
              pinBody.style.justifyContent = 'center';
              pinBody.style.border = isDarkMode ? '2.5px solid #93c5fd' : '2.5px solid #ffffff';
              pinBody.style.boxShadow = isDarkMode
                ? '0 4px 16px rgba(0, 0, 0, 0.75), 0 0 14px rgba(59, 130, 246, 0.65)'
                : '0 8px 22px -3px rgba(37, 99, 235, 0.6)';

              const iconSpan = document.createElement('span');
              iconSpan.style.color = '#ffffff';
              iconSpan.style.fontWeight = '800';
              iconSpan.style.fontSize = '13px';
              iconSpan.style.pointerEvents = 'none';
              iconSpan.innerText = 'A';
              pinBody.appendChild(iconSpan);
            } else if (isDetailedZoom) {
              // Detailed zoom: category-coded pin when category filter is active, otherwise standard brand pin
              pinBody.style.width = '28px';
              pinBody.style.height = '28px';
              pinBody.style.backgroundColor = hasCategoryFilter
                ? activeCatColor
                : isDarkMode
                ? '#0f172a'
                : '#ffffff';
              pinBody.style.borderRadius = '50%';
              pinBody.style.display = 'flex';
              pinBody.style.alignItems = 'center';
              pinBody.style.justifyContent = 'center';
              pinBody.style.border = hasCategoryFilter
                ? '2px solid #ffffff'
                : isDarkMode
                ? '1.5px solid #3b82f6'
                : '2px solid #2563eb';
              pinBody.style.boxShadow = hasCategoryFilter
                ? `0 3px 10px rgba(0, 0, 0, 0.25), 0 0 0 3px ${catTheme.ring}`
                : isDarkMode
                ? '0 2px 8px rgba(0, 0, 0, 0.5)'
                : '0 3px 10px rgba(0, 0, 0, 0.16)';

              const iconSpan = document.createElement('span');
              iconSpan.style.color = hasCategoryFilter
                ? '#ffffff'
                : isDarkMode
                ? '#93c5fd'
                : '#2563eb';
              iconSpan.style.fontWeight = '800';
              iconSpan.style.fontSize = hasCategoryFilter && catTheme.badge === '+' ? '14px' : '11px';
              iconSpan.style.pointerEvents = 'none';
              iconSpan.innerText = hasCategoryFilter ? catTheme.badge : 'A';
              pinBody.appendChild(iconSpan);
            } else {
              // Overview zoom: distinct colored category pins when category filter is active, else clean dot pin
              pinBody.style.width = hasCategoryFilter ? '14px' : '10px';
              pinBody.style.height = hasCategoryFilter ? '14px' : '10px';
              pinBody.style.backgroundColor = hasCategoryFilter
                ? activeCatColor
                : isDarkMode
                ? '#3b82f6'
                : '#2563eb';
              pinBody.style.borderRadius = '50%';
              pinBody.style.border = hasCategoryFilter
                ? '2px solid #ffffff'
                : isDarkMode
                ? '1.5px solid rgba(255, 255, 255, 0.3)'
                : '1.5px solid #ffffff';
              pinBody.style.boxShadow = hasCategoryFilter
                ? `0 2px 6px rgba(0, 0, 0, 0.35), 0 0 0 3px ${catTheme.ring}`
                : isDarkMode
                ? '0 1px 4px rgba(0, 0, 0, 0.4), 0 0 6px rgba(59, 130, 246, 0.4)'
                : '0 1px 4px rgba(0, 0, 0, 0.3)';
            }

            const triggerSelect = (e?: Event) => {
              if (e) {
                e.stopPropagation();
                e.preventDefault();
              }
              onSelectStore(store);
            };

            pinBody.addEventListener('click', triggerSelect);
            pinBody.addEventListener('pointerdown', (e) => e.stopPropagation());
          }

          if (isMatching && isSelected) {
            const pinAnchor = document.createElement('div');
            pinAnchor.style.position = 'relative';
            pinAnchor.style.display = 'flex';
            pinAnchor.style.alignItems = 'center';
            pinAnchor.style.justifyContent = 'center';
            pinAnchor.style.pointerEvents = 'none';

            const pulseRing1 = document.createElement('div');
            pulseRing1.className = 'selected-store-pulse-ring';
            pulseRing1.style.backgroundColor = isFavoriteOverlayPin
              ? 'rgba(244, 63, 94, 0.38)'
              : isDarkMode
              ? 'rgba(96, 165, 250, 0.45)'
              : 'rgba(37, 99, 235, 0.38)';
            pulseRing1.style.border = isFavoriteOverlayPin
              ? '2px solid rgba(244, 63, 94, 0.85)'
              : isDarkMode
              ? '2px solid rgba(147, 197, 253, 0.85)'
              : '2px solid rgba(37, 99, 235, 0.75)';

            const pulseRing2 = document.createElement('div');
            pulseRing2.className = 'selected-store-pulse-ring-delayed';
            pulseRing2.style.backgroundColor = isFavoriteOverlayPin
              ? 'rgba(225, 29, 72, 0.28)'
              : isDarkMode
              ? 'rgba(59, 130, 246, 0.35)'
              : 'rgba(59, 130, 246, 0.28)';
            pulseRing2.style.border = isFavoriteOverlayPin
              ? '1.5px solid rgba(251, 113, 133, 0.75)'
              : isDarkMode
              ? '1.5px solid rgba(96, 165, 250, 0.7)'
              : '1.5px solid rgba(59, 130, 246, 0.65)';

            pinAnchor.appendChild(pulseRing1);
            pinAnchor.appendChild(pulseRing2);
            pinAnchor.appendChild(pinBody);
            pinWrapper.appendChild(pinAnchor);
          } else {
            pinWrapper.appendChild(pinBody);
          }

          // Discrete store name label at detailed zoom levels, or always on Favorite Map Overlay pins
          if (isDetailedZoom || isFavoriteOverlayPin) {
            const nameTag = document.createElement('div');
            nameTag.innerText = store.title;
            nameTag.style.marginTop = '4px';
            nameTag.style.padding = '2px 8px';
            nameTag.style.borderRadius = '6px';
            nameTag.style.fontSize = '11px';
            nameTag.style.fontWeight = '700';
            nameTag.style.whiteSpace = 'nowrap';
            nameTag.style.maxWidth = '150px';
            nameTag.style.overflow = 'hidden';
            nameTag.style.textOverflow = 'ellipsis';
            nameTag.style.textAlign = 'center';
            nameTag.style.lineHeight = '1.35';
            nameTag.style.pointerEvents = 'auto';
            nameTag.style.cursor = isMatching ? 'pointer' : 'not-allowed';
            nameTag.style.transition = 'all 0.15s ease';

            if (!isMatching) {
              nameTag.style.backgroundColor = isDarkMode ? '#1e293b' : '#f1f5f9';
              nameTag.style.color = isDarkMode ? '#64748b' : '#94a3b8';
              nameTag.style.border = isDarkMode ? '1px solid #334155' : '1px solid #cbd5e1';
              nameTag.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.15)';
            } else if (isFavoriteOverlayPin) {
              nameTag.style.backgroundColor = isDarkMode ? '#881337' : '#e11d48';
              nameTag.style.color = '#ffffff';
              nameTag.style.border = isDarkMode ? '1.5px solid #fda4af' : '1.5px solid #be123c';
              nameTag.style.boxShadow = '0 4px 12px rgba(225, 29, 72, 0.4)';
            } else if (isSelected) {
              nameTag.style.backgroundColor = isDarkMode ? '#1d4ed8' : '#2563eb';
              nameTag.style.color = '#ffffff';
              nameTag.style.border = isDarkMode ? '1.5px solid #93c5fd' : '1.5px solid #1d4ed8';
              nameTag.style.boxShadow = isDarkMode
                ? '0 4px 14px rgba(0, 0, 0, 0.8), 0 0 10px rgba(59, 130, 246, 0.4)'
                : '0 4px 12px rgba(37, 99, 235, 0.45)';
            } else {
              // High-contrast standalone pill distinct from basemap text
              nameTag.style.backgroundColor = isDarkMode ? '#0f172a' : '#ffffff';
              nameTag.style.color = isDarkMode ? '#f8fafc' : '#0f172a';
              nameTag.style.border = hasCategoryFilter
                ? `1.5px solid ${activeCatColor}`
                : isDarkMode
                ? '1.5px solid #3b82f6'
                : '1.5px solid #2563eb';
              nameTag.style.boxShadow = isDarkMode
                ? '0 4px 12px rgba(0, 0, 0, 0.75), 0 0 6px rgba(59, 130, 246, 0.25)'
                : '0 3px 10px rgba(0, 0, 0, 0.22), 0 1px 3px rgba(0, 0, 0, 0.1)';
            }

            if (isMatching) {
              nameTag.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                onSelectStore(store);
              });
              nameTag.addEventListener('pointerdown', (e) => e.stopPropagation());
            }

            pinWrapper.appendChild(nameTag);
          }

          let marker: any = null;
          const markerTitle = isFavoriteOverlayPin
            ? `${store.title} (Saved Favorite)`
            : isMatching
            ? store.title
            : `${store.title} (Does not match active filters)`;
          const markerZIndex = !isMatching
            ? 1
            : isSelected
            ? 999
            : isFavoriteOverlayPin
            ? 500
            : isDetailedZoom
            ? 20
            : 10;

          if (AdvancedMarkerElement && advancedMarkersAvailable) {
            try {
              marker = new AdvancedMarkerElement({
                map: targetMap,
                position: store.position,
                title: markerTitle,
                content: pinWrapper,
                zIndex: markerZIndex,
                collisionBehavior: gMaps?.CollisionBehavior?.REQUIRED || 'REQUIRED',
              });

              if (isMatching && marker.addListener) {
                marker.addListener('click', (e: any) => {
                  if (e && typeof e.stop === 'function') e.stop();
                  onSelectStore(store);
                });
              }
            } catch (markerErr) {
              console.warn('AdvancedMarkerElement init error:', markerErr);
            }
          } else {
            marker = createDomOverlayMarker(gMaps, {
              map: targetMap,
              position: store.position,
              content: pinWrapper,
              zIndex: markerZIndex,
              title: markerTitle,
              anchor: isDetailedZoom || isFavoriteOverlayPin ? 'pin' : 'center',
            });
          }

          if (marker) {
            markersMapRef.current.set(store.id, marker);
          }
        });

        // User GPS Location Marker (updates smoothly with live movement during active routing)
        const activeUserMarkerCoords = liveRouteUserCoords || userCoords;
        if (activeUserMarkerCoords && targetMap) {
          clearMapMarker(userMarkerRef.current);

          const userPin = document.createElement('div');
          userPin.className = 'relative flex items-center justify-center';
          const userBorder = isDarkMode ? '#0f172a' : '#ffffff';
          const userDotColor = isDarkMode ? '#3b82f6' : '#2563eb';
          userPin.innerHTML = `
            <div style="position: absolute; width: 28px; height: 28px; border-radius: 50%; background-color: rgba(59, 130, 246, 0.35); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
            <div style="position: relative; width: 14px; height: 14px; border-radius: 50%; background-color: ${userDotColor}; border: 2.5px solid ${userBorder}; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>
          `;

          if (AdvancedMarkerElement && advancedMarkersAvailable) {
            try {
              userMarkerRef.current = new AdvancedMarkerElement({
                map: targetMap,
                position: activeUserMarkerCoords,
                title: 'Your Location',
                content: userPin,
                zIndex: 1000,
              });
            } catch (err) {
              console.warn('User AdvancedMarkerElement error:', err);
            }
          } else {
            userMarkerRef.current = createDomOverlayMarker(gMaps, {
              map: targetMap,
              position: activeUserMarkerCoords,
              title: 'Your Location',
              content: userPin,
              zIndex: 1000,
              anchor: 'center',
            });
          }
        } else if (userMarkerRef.current) {
          clearMapMarker(userMarkerRef.current);
          userMarkerRef.current = null;
        }

        // Search Autocomplete Location Marker
        if (searchCoords && targetMap) {
          clearMapMarker(searchMarkerRef.current);

          const searchPin = document.createElement('div');
          searchPin.className = 'relative flex items-center justify-center select-none';
          const ringBorder = isDarkMode ? '#818cf8' : '#6366f1';
          const dotColor = isDarkMode ? '#6366f1' : '#4f46e5';
          const innerBorder = isDarkMode ? '#0f172a' : '#ffffff';

          searchPin.innerHTML = `
            <div style="position: absolute; width: 26px; height: 26px; border-radius: 50%; background-color: rgba(99, 102, 241, 0.18); border: 1.5px solid ${ringBorder};"></div>
            <div style="position: relative; width: 12px; height: 12px; border-radius: 50%; background-color: ${dotColor}; border: 2px solid ${innerBorder}; box-shadow: 0 2px 8px rgba(79, 70, 229, 0.45);"></div>
          `;

          if (AdvancedMarkerElement && advancedMarkersAvailable) {
            try {
              searchMarkerRef.current = new AdvancedMarkerElement({
                map: targetMap,
                position: searchCoords,
                title: searchLabel || 'Searched Location',
                content: searchPin,
                zIndex: 1001,
              });
            } catch (err) {
              console.warn('Search AdvancedMarkerElement error:', err);
            }
          } else {
            searchMarkerRef.current = createDomOverlayMarker(gMaps, {
              map: targetMap,
              position: searchCoords,
              title: searchLabel || 'Searched Location',
              content: searchPin,
              zIndex: 1001,
              anchor: 'center',
            });
          }
        } else if (searchMarkerRef.current) {
          clearMapMarker(searchMarkerRef.current);
          searchMarkerRef.current = null;
        }
      } catch (err) {
        console.warn('Marker build note:', err);
      }
    },
    [stores, matchingStoreIds, selectedStoreId, userCoords, liveRouteUserCoords, searchCoords, searchLabel, isDetailedZoom, isDarkMode, onSelectStore, favoriteStoreIds, showFavoritesMapOverlay, selectedCategories]
  );

  useEffect(() => {
    renderMarkersRef.current = renderMarkersOnMap;
    if (!isOffline && mapInstanceRef.current && mapLoaded && capabilitiesSettledRef.current) {
      renderMarkersOnMap(mapInstanceRef.current);
    }
  }, [renderMarkersOnMap, mapLoaded, isOffline]);

  const routeOrigin = searchCoords || userCoords;

  const selectedStoreObj = useMemo(() => {
    if (!selectedStoreId) return null;
    return stores.find((s) => s.id === selectedStoreId) || null;
  }, [stores, selectedStoreId]);

  // Fetch current temperature & condition for the selected store's coordinates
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
        if (!controller.signal.aborted) {
          setCityWeather(result);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingWeather(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [selectedStoreObj?.id, selectedStoreObj?.position.lat, selectedStoreObj?.position.lng, isOffline]);

  // Smoothly pan map if the newly selected store is currently outside the visible viewport
  useEffect(() => {
    if (isOffline || !mapLoaded || !mapInstanceRef.current || !selectedStoreObj || routeStore) return;
    try {
      const gMaps = (window as any).google?.maps;
      const bounds = mapInstanceRef.current.getBounds();
      if (gMaps && bounds) {
        const latLng = new gMaps.LatLng(selectedStoreObj.position.lat, selectedStoreObj.position.lng);
        if (!bounds.contains(latLng)) {
          mapInstanceRef.current.panTo(selectedStoreObj.position);
        }
      }
    } catch {
      // ignore bounds check errors
    }
  }, [selectedStoreObj?.id, mapLoaded, isOffline, routeStore]);

  const clearRoutePolylines = useCallback(() => {
    routePolylinesRef.current.forEach((polyline) => {
      try {
        polyline.setMap(null);
      } catch {
        // ignore polyline cleanup errors
      }
    });
    routePolylinesRef.current = [];
  }, []);

  // Compute and draw visual Directions polyline overlay via modern Routes API (Route.computeRoutes + createPolylines)
  useEffect(() => {
    clearRoutePolylines();
    setRouteOverlayError(null);

    if (!routeStore || !routeOrigin || !mapLoaded || isOffline || !mapInstanceRef.current) {
      setActiveRouteData(null);
      setIsLoadingRouteOverlay(false);
      return;
    }

    let cancelled = false;
    setIsLoadingRouteOverlay(true);

    fetchRouteOverlay(routeOrigin, routeStore.position, routeTravelMode, isOffline)
      .then((result) => {
        if (cancelled || !mapInstanceRef.current) return;

        const map = mapInstanceRef.current;
        const gMaps = (window as any).google?.maps;

        if (!result) {
          setActiveRouteData(null);
          setRouteOverlayError('Unable to calculate road path right now.');
          return;
        }

        setActiveRouteData(result);
        const createdPolylines: google.maps.Polyline[] = [];

        // Render via official Route.createPolylines() when available
        if (result.routeObject && typeof result.routeObject.createPolylines === 'function') {
          try {
            const colorScheme = isDarkMode ? 'DARK' : 'LIGHT';
            const polylineOptions: google.maps.PolylineOptions =
              routeTravelMode === 'walking'
                ? {
                    strokeColor: isDarkMode ? '#34d399' : '#059669',
                    strokeOpacity: 0.92,
                    strokeWeight: 5,
                    zIndex: 50,
                  }
                : routeTravelMode === 'transit'
                ? {
                    strokeColor: isDarkMode ? '#a78bfa' : '#7c3aed',
                    strokeOpacity: 0.92,
                    strokeWeight: 5,
                    zIndex: 50,
                  }
                : {
                    strokeWeight: 6,
                    strokeOpacity: 0.92,
                    zIndex: 50,
                  };

            const sdkPolylines = result.routeObject.createPolylines({
              colorScheme,
              polylineOptions,
            });

            if (Array.isArray(sdkPolylines) && sdkPolylines.length > 0) {
              // Subtle dark/light casing underneath so the route pops cleanly against map roads
              if (gMaps?.Polyline && result.path.length >= 2) {
                const casing = new gMaps.Polyline({
                  path: result.path,
                  strokeColor: isDarkMode ? '#0f172a' : '#ffffff',
                  strokeOpacity: 0.85,
                  strokeWeight: 10,
                  zIndex: 40,
                  map,
                });
                createdPolylines.push(casing);
              }

              sdkPolylines.forEach((p: google.maps.Polyline) => {
                p.setMap(map);
                createdPolylines.push(p);
              });
            }
          } catch (polyErr) {
            console.warn('createPolylines note:', polyErr);
          }
        }

        // Fallback to direct google.maps.Polyline from computed route path if createPolylines returned nothing
        if (createdPolylines.length === 0 && gMaps?.Polyline) {
          const linePath =
            result.path.length >= 2 ? result.path : [routeOrigin, routeStore.position];

          const casing = new gMaps.Polyline({
            path: linePath,
            strokeColor: isDarkMode ? '#0f172a' : '#ffffff',
            strokeOpacity: 0.85,
            strokeWeight: 10,
            zIndex: 40,
            map,
          });

          const mainLine = new gMaps.Polyline({
            path: linePath,
            strokeColor:
              routeTravelMode === 'walking'
                ? isDarkMode
                  ? '#34d399'
                  : '#059669'
                : routeTravelMode === 'transit'
                ? isDarkMode
                  ? '#a78bfa'
                  : '#7c3aed'
                : isDarkMode
                ? '#60a5fa'
                : '#2563eb',
            strokeOpacity: 0.95,
            strokeWeight: 6,
            zIndex: 50,
            map,
          });

          createdPolylines.push(casing, mainLine);
        }

        routePolylinesRef.current = createdPolylines;

        // Smoothly fit map viewport to encompass full route path & both endpoints
        try {
          if (result.viewport) {
            map.fitBounds(result.viewport, {
              top: 72,
              right: 64,
              bottom: 120,
              left: 64,
            });
          } else if (gMaps?.LatLngBounds) {
            const bounds = new gMaps.LatLngBounds();
            bounds.extend(routeOrigin);
            bounds.extend(routeStore.position);
            result.path.forEach((pt) => bounds.extend(pt));
            map.fitBounds(bounds, {
              top: 72,
              right: 64,
              bottom: 120,
              left: 64,
            });
          }
        } catch {
          // ignore viewport fit errors
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingRouteOverlay(false);
        }
      });

    return () => {
      cancelled = true;
      clearRoutePolylines();
    };
  }, [
    routeStore?.id,
    routeOrigin?.lat,
    routeOrigin?.lng,
    routeTravelMode,
    mapLoaded,
    isDarkMode,
    isOffline,
    clearRoutePolylines,
  ]);

  // Continuously watch user GPS movement while a route overlay is active to update remaining travel time
  useEffect(() => {
    if (!routeStore || isOffline) {
      setLiveRouteUserCoords(null);
      setIsLiveTrackingMovement(false);
      routeBaselineRef.current = null;
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation?.watchPosition) {
      setIsLiveTrackingMovement(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const nextCoords: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setLiveRouteUserCoords(nextCoords);
        setIsLiveTrackingMovement(true);
      },
      () => {
        setIsLiveTrackingMovement(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 4000,
        timeout: 15000,
      }
    );

    return () => {
      try {
        navigator.geolocation.clearWatch(watchId);
      } catch {
        // ignore clearWatch cleanup errors
      }
    };
  }, [routeStore?.id, isOffline]);

  // Capture initial route distance & duration baseline for each (store, mode) trip
  useEffect(() => {
    if (!routeStore || !activeRouteData) return;
    const routeKey = `${routeStore.id}:${routeTravelMode}`;
    if (routeBaselineRef.current?.routeKey !== routeKey) {
      routeBaselineRef.current = {
        routeKey,
        totalDistanceKm: activeRouteData.distanceKm,
        totalDurationMinutes: activeRouteData.durationMinutes,
      };
    }
  }, [routeStore?.id, routeTravelMode, activeRouteData]);

  // Dynamically compute remaining travel time & progress percentage as the user moves
  const liveRouteProgress = useMemo<LiveRouteProgress | null>(() => {
    if (!routeStore || !activeRouteData) return null;
    const currentPos = liveRouteUserCoords || userCoords || routeOrigin;
    if (!currentPos) return null;

    const routeKey = `${routeStore.id}:${routeTravelMode}`;
    const baseline =
      routeBaselineRef.current?.routeKey === routeKey
        ? routeBaselineRef.current
        : {
            totalDistanceKm: activeRouteData.distanceKm,
            totalDurationMinutes: activeRouteData.durationMinutes,
          };

    return computeLiveRouteProgress(
      currentPos,
      routeStore.position,
      activeRouteData.path,
      baseline.totalDistanceKm,
      baseline.totalDurationMinutes,
      isLiveTrackingMovement
    );
  }, [
    routeStore,
    activeRouteData,
    liveRouteUserCoords,
    userCoords,
    routeOrigin,
    routeTravelMode,
    isLiveTrackingMovement,
  ]);



  const MIN_MAP_ZOOM = 3;
  const MAX_MAP_ZOOM = 21;

  const handleZoomIn = () => {
    if (isOffline || !mapInstanceRef.current) return;
    const activeZoom = mapInstanceRef.current.getZoom() ?? currentZoom;
    const nextZoom = Math.min(MAX_MAP_ZOOM, Math.floor(activeZoom) + 1);
    mapInstanceRef.current.setZoom(nextZoom);
    setCurrentZoom(nextZoom);
  };

  const handleZoomOut = () => {
    if (isOffline || !mapInstanceRef.current) return;
    const activeZoom = mapInstanceRef.current.getZoom() ?? currentZoom;
    const nextZoom = Math.max(MIN_MAP_ZOOM, Math.ceil(activeZoom) - 1);
    mapInstanceRef.current.setZoom(nextZoom);
    setCurrentZoom(nextZoom);
  };

  const handleGoToUserLocation = () => {
    if (isOffline) return;
    if (userCoords && mapInstanceRef.current) {
      mapInstanceRef.current.panTo(userCoords);
      mapInstanceRef.current.setZoom(12);
    }
  };

  const handleGoToSearchLocation = () => {
    if (isOffline) return;
    if (searchCoords && mapInstanceRef.current) {
      mapInstanceRef.current.panTo(searchCoords);
      mapInstanceRef.current.setZoom(13);
    }
  };

  return (
    <div className="flex-1 relative h-full w-full bg-[#f8f9fa] dark:bg-slate-950 overflow-hidden select-none transition-colors">
      {/* Google Maps Canvas Container */}
      <div
        key={`google-map-container-${isDarkMode ? 'dark' : 'light'}`}
        ref={mapContainerRef}
        id="google-vector-map-container"
        className="w-full h-full absolute inset-0 z-0"
        style={{ width: '100%', height: '100%' }}
        data-internalusageattributionids={getMapsAttributionId()}
      />

      {/* Offline Mode Map Guard Overlay */}
      {isOffline && (
        <div className="absolute inset-0 z-30 bg-slate-900/35 dark:bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-sm w-full liquid-glass-elevated border-rose-300/60 dark:border-rose-500/40 rounded-[28px] p-6 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
              <WifiOff className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Map Updates Paused (Offline Mode)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Your device is disconnected from the internet. You can still browse and filter saved store listings in the sidebar; live map tiles and updates will resume automatically when you reconnect.
            </p>
          </div>
        </div>
      )}

      {/* Non-intrusive POI Loading Indicator */}
      {loadingPoi && !isOffline && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full liquid-glass text-xs font-semibold text-blue-700 dark:text-blue-300 animate-fadeIn pointer-events-none">
          <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
          <span>Loading location details...</span>
        </div>
      )}

      {/* Top-Left Quick "Fit All Stores" & Active Favorites Map Overlay Controls */}
      {mapLoaded && !isOffline && stores.length > 0 && !(isOverQuota && !isQuotaBannerDismissed) && (
        <div className="absolute top-3.5 left-3.5 z-20 flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={fitToAllStores}
            className="px-3 py-2 rounded-2xl hover:rounded-full liquid-glass m3-pressable flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white/90 dark:hover:bg-slate-800/90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            title="Fit map to show all store branches"
            aria-label="Fit map to show all store branches"
          >
            <Maximize2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Fit All</span>
          </button>

          {showFavoritesMapOverlay && (
            favoriteStoresList.length > 0 ? (
              <button
                type="button"
                onClick={fitToFavoriteStores}
                className="px-3 py-2 rounded-2xl hover:rounded-full bg-rose-600/95 hover:bg-rose-700 text-white shadow-md shadow-rose-600/25 m3-pressable flex items-center gap-1.5 text-xs font-bold cursor-pointer animate-fadeIn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                title={`Fit map to show all ${favoriteStoresList.length} saved favorite store pins`}
                aria-label={`Favorites overlay active: ${favoriteStoresList.length} favorite pins shown. Click to fit map to favorites`}
              >
                <Heart className="w-3.5 h-3.5 fill-white text-white shrink-0" aria-hidden="true" />
                <span>
                  {favoriteStoresList.length} Favorite{favoriteStoresList.length !== 1 ? 's' : ''} Pinned
                </span>
              </button>
            ) : (
              <div
                role="status"
                className="px-3 py-2 rounded-2xl liquid-glass border-rose-300/60 dark:border-rose-500/40 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5 animate-fadeIn"
              >
                <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" aria-hidden="true" />
                <span>No favorite stores saved yet</span>
              </div>
            )
          )}
        </div>
      )}

      {/* Top-Right Weather Summary Badge for Selected Store's City */}
      {selectedStoreObj && !isOffline && (isLoadingWeather || cityWeather) && (
        <div
          className="absolute top-3.5 right-3.5 z-20 px-3 py-1.5 rounded-full liquid-glass flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 animate-fadeIn pointer-events-auto"
          title={
            cityWeather
              ? `${cityWeather.temperatureC}°C • ${cityWeather.conditionLabel} in ${selectedStoreObj.city}`
              : `Fetching weather for ${selectedStoreObj.city}`
          }
          aria-label={
            cityWeather
              ? `Current weather in ${selectedStoreObj.city}: ${cityWeather.temperatureC} degrees Celsius, ${cityWeather.conditionLabel}`
              : `Loading weather for ${selectedStoreObj.city}`
          }
        >
          {isLoadingWeather && !cityWeather ? (
            <>
              <div className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin shrink-0" />
              <span className="text-slate-500 dark:text-slate-400">{selectedStoreObj.city}</span>
            </>
          ) : cityWeather ? (
            <>
              {(() => {
                const iconMap: Record<WeatherIconType, React.ReactNode> = {
                  sun: <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />,
                  moon: <Moon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />,
                  'cloud-sun': <CloudSun className="w-3.5 h-3.5 text-amber-500 shrink-0" />,
                  cloud: <Cloud className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" />,
                  fog: <CloudFog className="w-3.5 h-3.5 text-slate-400 shrink-0" />,
                  rain: <CloudRain className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 shrink-0" />,
                  storm: <CloudLightning className="w-3.5 h-3.5 text-amber-500 shrink-0" />,
                  snow: <CloudSnow className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
                };
                return iconMap[cityWeather.iconType];
              })()}
              <span className="font-bold tabular-nums">{cityWeather.temperatureC}°C</span>
              <span className="text-slate-400 dark:text-slate-500" aria-hidden="true">·</span>
              <span className="text-slate-600 dark:text-slate-300 truncate max-w-[115px]">
                {selectedStoreObj.city}
              </span>
            </>
          ) : null}
        </div>
      )}

      {/* Custom Floating '+' and '-' Map Zoom Controls (Liquid Glass, Accessible) */}
      {mapLoaded && !isOffline && !(isOverQuota && !isQuotaBannerDismissed) && (
        <div
          role="group"
          aria-label="Map zoom controls"
          className={`absolute right-3.5 z-20 flex flex-col items-center p-1 rounded-2xl liquid-glass animate-fadeIn transition-all duration-200 ${
            routeStore
              ? 'bottom-52 sm:bottom-8'
              : selectedStoreObj
              ? 'bottom-20 sm:bottom-8'
              : 'bottom-8'
          }`}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={currentZoom >= MAX_MAP_ZOOM}
            className="w-10 h-10 rounded-xl hover:rounded-full flex items-center justify-center text-slate-800 dark:text-slate-100 hover:bg-white/85 dark:hover:bg-slate-800/85 hover:text-blue-600 dark:hover:text-blue-400 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed m3-pressable cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            title="Zoom in (+)"
            aria-label="Zoom in"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </button>

          <div
            className="w-6 h-px my-0.5 bg-slate-300/70 dark:bg-slate-600/60"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={handleZoomOut}
            disabled={currentZoom <= MIN_MAP_ZOOM}
            className="w-10 h-10 rounded-xl hover:rounded-full flex items-center justify-center text-slate-800 dark:text-slate-100 hover:bg-white/85 dark:hover:bg-slate-800/85 hover:text-blue-600 dark:hover:text-blue-400 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed m3-pressable cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            title="Zoom out (-)"
            aria-label="Zoom out"
          >
            <Minus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          </button>

          <span className="sr-only" aria-live="polite">
            Map zoom level {Math.round(currentZoom)}
          </span>
        </div>
      )}

      {/* OverQuotaMapError Resolution Card */}
      {isOverQuota && !isQuotaBannerDismissed ? (
        <div className="absolute inset-x-4 top-4 z-40 max-w-lg mx-auto p-4 sm:p-5 liquid-glass-elevated border-amber-400/70 rounded-[26px] animate-scaleUp text-slate-900 dark:text-white space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  Google Maps Quota Exceeded
                </h3>
                <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  OverQuotaMapError
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                The active Google Maps API key has reached its request limit on Google Cloud. You can enter a new API key in Settings, use a free Maps Demo Key, or browse all stores directly in the list.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50">
            {onOpenKeySettings && (
              <button
                type="button"
                onClick={onOpenKeySettings}
                className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl hover:rounded-full m3-pressable text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Key className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Update API Key</span>
              </button>
            )}
            <a
              href="https://mapsplatform.google.com/maps-demo-key"
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 m3-tonal-surface text-slate-700 dark:text-slate-200 rounded-xl hover:rounded-full m3-pressable text-xs font-semibold flex items-center gap-1.5"
            >
              <span>Get Demo Key</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setIsQuotaBannerDismissed(true)}
              className="py-2 px-3 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 text-xs font-semibold ml-auto cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : (
        mapError && (
          <div className="absolute top-4 left-4 right-4 z-30 max-w-md mx-auto p-3.5 liquid-glass-elevated border-amber-400/60 text-amber-900 dark:text-amber-100 rounded-2xl text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{mapError}</span>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 font-bold rounded-xl text-amber-900 dark:text-amber-100 shrink-0 cursor-pointer"
            >
              Reload
            </button>
          </div>
        )
      )}

      {/* Active Visual Route Polyline HUD Overlay (Liquid Glass Card) */}
      {routeStore && !isOffline && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl liquid-glass-elevated rounded-[26px] p-4 animate-scaleUp space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-blue-600 dark:bg-blue-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
                <Route className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs font-bold text-slate-900 dark:text-white truncate">
                  Directions to {routeStore.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  From {searchLabel || 'Your Current Location'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Travel Mode Switcher */}
              {onChangeRouteTravelMode && (
                <div
                  className="inline-flex p-0.5 rounded-xl m3-tonal-surface"
                  role="group"
                  aria-label="Route polyline travel mode"
                >
                  <button
                    type="button"
                    onClick={() => onChangeRouteTravelMode('driving')}
                    aria-pressed={routeTravelMode === 'driving'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 m3-pressable cursor-pointer ${
                      routeTravelMode === 'driving'
                        ? 'bg-blue-600 dark:bg-blue-500 text-white dark:text-slate-950 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Driving route"
                  >
                    <Car className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Drive</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRouteTravelMode('walking')}
                    aria-pressed={routeTravelMode === 'walking'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 m3-pressable cursor-pointer ${
                      routeTravelMode === 'walking'
                        ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Walking route"
                  >
                    <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Walk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRouteTravelMode('transit')}
                    aria-pressed={routeTravelMode === 'transit'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 m3-pressable cursor-pointer ${
                      routeTravelMode === 'transit'
                        ? 'bg-violet-600 dark:bg-violet-500 text-white dark:text-slate-950 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Transit route"
                  >
                    <TrainFront className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Transit</span>
                  </button>
                </div>
              )}

              {onClearRoute && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="w-7 h-7 rounded-xl hover:rounded-full m3-tonal-surface hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center m3-pressable cursor-pointer"
                  title="Clear route overlay"
                  aria-label="Clear route overlay"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/60 dark:border-slate-700/50">
            {isLoadingRouteOverlay ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span>Calculating {routeTravelMode} route path…</span>
              </div>
            ) : routeOverlayError ? (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {routeOverlayError}
              </span>
            ) : activeRouteData ? (
              <div className="w-full space-y-2.5">
                {/* Dynamic Remaining Travel Time Badge & Visual Progress Bar */}
                {liveRouteProgress && (
                  <div className="space-y-1.5" aria-live="polite">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums border ${
                          liveRouteProgress.hasArrived
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-800 dark:text-emerald-200'
                            : routeTravelMode === 'walking'
                            ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-800 dark:text-emerald-200'
                            : routeTravelMode === 'transit'
                            ? 'bg-violet-500/12 border-violet-400/40 text-violet-800 dark:text-violet-200'
                            : 'bg-blue-500/12 border-blue-400/40 text-blue-800 dark:text-blue-200'
                        }`}
                      >
                        {liveRouteProgress.hasArrived ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <>
                            {liveRouteProgress.isLiveTracking && (
                              <span
                                className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"
                                title="Updating live with your movement"
                                aria-hidden="true"
                              />
                            )}
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </>
                        )}
                        <span>
                          {liveRouteProgress.hasArrived
                            ? 'Arrived at destination'
                            : `${liveRouteProgress.remainingMinutes} min remaining`}
                        </span>
                        {!liveRouteProgress.hasArrived && (
                          <>
                            <span className="opacity-50" aria-hidden="true">·</span>
                            <span className="font-semibold">
                              ETA {formatArrivalTime(liveRouteProgress.remainingMinutes)}
                            </span>
                          </>
                        )}
                      </span>

                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        {liveRouteProgress.hasArrived
                          ? '100% complete'
                          : `${formatPreciseDistance(liveRouteProgress.remainingDistanceKm, distanceUnit)} left · ${liveRouteProgress.progressPercent}%`}
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Route travel progress"
                      aria-valuenow={liveRouteProgress.progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuetext={
                        liveRouteProgress.hasArrived
                          ? 'Arrived at store'
                          : `${liveRouteProgress.remainingMinutes} minutes remaining, ${liveRouteProgress.progressPercent}% complete`
                      }
                      className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${
                          liveRouteProgress.hasArrived
                            ? 'bg-emerald-500'
                            : routeTravelMode === 'walking'
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                            : routeTravelMode === 'transit'
                            ? 'bg-gradient-to-r from-violet-600 to-indigo-400'
                            : 'bg-gradient-to-r from-blue-600 to-sky-400'
                        }`}
                        style={{
                          width: `${Math.max(liveRouteProgress.hasArrived ? 100 : 4, liveRouteProgress.progressPercent)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 flex-wrap tabular-nums">
                  <span className="font-display text-xs font-bold text-slate-700 dark:text-slate-200">
                    Total: {activeRouteData.durationMinutes} min
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                    {formatPreciseDistance(activeRouteData.distanceKm, distanceUnit)}
                  </span>
                  {routeTravelMode === 'driving' &&
                    activeRouteData.trafficCondition !== 'unavailable' && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            activeRouteData.trafficCondition === 'heavy'
                              ? 'text-rose-700 dark:text-rose-300'
                              : activeRouteData.trafficCondition === 'moderate'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          <Activity className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {activeRouteData.trafficCondition === 'heavy'
                              ? 'Heavy traffic'
                              : activeRouteData.trafficCondition === 'moderate'
                              ? 'Moderate traffic'
                              : 'Light traffic'}
                          </span>
                        </span>
                      </>
                    )}
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => onOpenStoreDetails(routeStore)}
                className="px-3 py-1.5 rounded-xl hover:rounded-full m3-tonal-surface text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 m3-pressable cursor-pointer whitespace-nowrap"
              >
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Details</span>
              </button>
              <a
                href={getDirectionsUrl(routeStore, routeOrigin, routeTravelMode)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl hover:rounded-full bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1 m3-pressable shadow-sm shadow-blue-600/25 whitespace-nowrap"
                title="Open turn-by-turn directions in Google Maps"
              >
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Quick Selected-Store "Get Directions" Liquid Glass Action Bar */}
      {!routeStore && selectedStoreObj && !isOffline && onShowRouteOnMap && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-2rem)] liquid-glass-elevated rounded-full px-4 py-2.5 flex items-center gap-3 animate-fadeIn">
          <div className="min-w-0 pl-1">
            <div className="font-display text-xs font-bold text-slate-900 dark:text-white truncate max-w-[150px] sm:max-w-[220px]">
              {selectedStoreObj.title}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {selectedStoreObj.city}, {selectedStoreObj.state}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onShowRouteOnMap(selectedStoreObj, routeTravelMode)}
              disabled={isLocating}
              className="px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-60 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 m3-pressable shadow-sm shadow-blue-600/25 cursor-pointer whitespace-nowrap"
              title="Draw directions polyline from your location to this store on the map"
            >
              <Route className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isLocating ? 'Locating…' : 'Get Directions'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenStoreDetails(selectedStoreObj)}
              className="px-3 py-1.5 rounded-full m3-tonal-surface text-slate-700 dark:text-slate-200 text-xs font-semibold m3-pressable cursor-pointer whitespace-nowrap"
            >
              Details
            </button>
            {onDeselectStore && (
              <button
                type="button"
                onClick={onDeselectStore}
                className="w-7 h-7 rounded-full m3-tonal-surface hover:bg-slate-900/10 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center m3-pressable cursor-pointer"
                title="Dismiss selected store bar"
                aria-label="Dismiss selected store bar"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Off-screen Compass Indicator: points toward User GPS location when off-screen */}
      {userCoords && userScreenIndicator && (!isUserVisible || userScreenIndicator.isOffScreen) && (
        <button
          onClick={handleGoToUserLocation}
          className="absolute z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-90 text-white shadow-lg border-2 border-white dark:border-slate-800 flex items-center justify-center cursor-pointer transition-all duration-150 animate-fadeIn group"
          style={{
            left: `${userScreenIndicator.edgeX}px`,
            top: `${userScreenIndicator.edgeY}px`,
            transform: 'translate(-50%, -50%)',
          }}
          title={`Your Location: ${distanceToUser !== null ? formatDistance(distanceToUser, distanceUnit) : ''} • Click to center map`}
          aria-label="Center on user location"
        >
          <ArrowUp
            className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[3] transition-transform duration-100"
            style={{ transform: `rotate(${Math.round(userScreenIndicator.screenAngle)}deg)` }}
          />
        </button>
      )}

      {/* Off-screen Compass Indicator: points toward Searched Location when off-screen */}
      {searchCoords && searchScreenIndicator && (!isSearchVisible || searchScreenIndicator.isOffScreen) && (
        <button
          onClick={handleGoToSearchLocation}
          className="absolute z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-90 text-white shadow-lg border-2 border-white dark:border-slate-800 flex items-center justify-center cursor-pointer transition-all duration-150 animate-fadeIn group"
          style={{
            left: `${searchScreenIndicator.edgeX}px`,
            top: `${searchScreenIndicator.edgeY}px`,
            transform: 'translate(-50%, -50%)',
          }}
          title={`${searchLabel ? `Searched: ${searchLabel}` : 'Searched Location'}${distanceToSearch !== null ? ` • ${formatDistance(distanceToSearch, distanceUnit)}` : ''} • Click to center map`}
          aria-label="Center on searched location"
        >
          <ArrowUp
            className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[3] transition-transform duration-100"
            style={{ transform: `rotate(${Math.round(searchScreenIndicator.screenAngle)}deg)` }}
          />
        </button>
      )}
    </div>
  );
};
