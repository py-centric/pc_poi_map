import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { StoreBranch, Coordinates } from './types.ts';
import type { TravelModeOption } from './distance.ts';
import { fetchRouteOverlay, type RouteOverlayResult } from './routeDistance.ts';
import { computeLiveRouteProgress, type LiveRouteProgress } from './routeProgress.ts';
import { fitViewport, type MapViewport } from './sovereignViewport.ts';
import type { ContainerSize } from './useContainerSize.ts';

export interface RouteOverlayState {
  routeData: RouteOverlayResult | null;
  isLoadingRoute: boolean;
  liveRouteProgress: LiveRouteProgress | null;
  liveRouteUserCoords: Coordinates | null;
}

/**
 * Sovereign route overlay lifecycle: fetches the deterministic route geometry,
 * frames the viewport around it, watches live GPS movement while active, and
 * derives remaining-distance / ETA progress. Fully offline-capable.
 */
export function useRouteOverlay(
  routeStore: StoreBranch | null,
  routeOrigin: Coordinates | null,
  routeTravelMode: TravelModeOption,
  isOffline: boolean,
  userCoords: Coordinates | null,
  sizeRef: RefObject<ContainerSize>,
  setViewport: (next: MapViewport) => void
): RouteOverlayState {
  const [routeData, setRouteData] = useState<RouteOverlayResult | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [liveRouteUserCoords, setLiveRouteUserCoords] = useState<Coordinates | null>(null);
  const [isLiveTrackingMovement, setIsLiveTrackingMovement] = useState(false);
  const routeBaselineRef = useRef<{ routeKey: string; totalDistanceKm: number; totalDurationMinutes: number } | null>(null);

  useEffect(() => {
    if (!routeStore || !routeOrigin) {
      setRouteData(null);
      setIsLoadingRoute(false);
      return;
    }
    let cancelled = false;
    setIsLoadingRoute(true);
    fetchRouteOverlay(routeOrigin, routeStore.position, routeTravelMode, isOffline)
      .then((result) => {
        if (cancelled) return;
        setRouteData(result);
        const { width, height } = sizeRef.current ?? { width: 800, height: 600 };
        const next = fitViewport([routeOrigin, routeStore.position, ...result.path], width, height, 80);
        if (next) setViewport(next);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRoute(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeStore?.id, routeOrigin?.lat, routeOrigin?.lng, routeTravelMode, isOffline]);

  useEffect(() => {
    if (!routeStore || isOffline || typeof navigator === 'undefined' || !navigator.geolocation?.watchPosition) {
      setLiveRouteUserCoords(null);
      setIsLiveTrackingMovement(false);
      routeBaselineRef.current = null;
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setLiveRouteUserCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
        setIsLiveTrackingMovement(true);
      },
      () => setIsLiveTrackingMovement(false),
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 15000 }
    );
    return () => {
      try {
        navigator.geolocation.clearWatch(watchId);
      } catch {
        // ignore clearWatch cleanup errors
      }
    };
  }, [routeStore?.id, isOffline]);

  useEffect(() => {
    if (!routeStore || !routeData) return;
    const routeKey = `${routeStore.id}:${routeTravelMode}`;
    if (routeBaselineRef.current?.routeKey !== routeKey) {
      routeBaselineRef.current = {
        routeKey,
        totalDistanceKm: routeData.distanceKm,
        totalDurationMinutes: routeData.durationMinutes,
      };
    }
  }, [routeStore?.id, routeTravelMode, routeData]);

  const liveRouteProgress = useMemo<LiveRouteProgress | null>(() => {
    if (!routeStore || !routeData) return null;
    const currentPos = liveRouteUserCoords || userCoords || routeOrigin;
    if (!currentPos) return null;
    const routeKey = `${routeStore.id}:${routeTravelMode}`;
    const baseline =
      routeBaselineRef.current?.routeKey === routeKey
        ? routeBaselineRef.current
        : { totalDistanceKm: routeData.distanceKm, totalDurationMinutes: routeData.durationMinutes };
    return computeLiveRouteProgress(
      currentPos,
      routeStore.position,
      routeData.path,
      baseline.totalDistanceKm,
      baseline.totalDurationMinutes,
      isLiveTrackingMovement
    );
  }, [routeStore, routeData, liveRouteUserCoords, userCoords, routeOrigin, routeTravelMode, isLiveTrackingMovement]);

  return { routeData, isLoadingRoute, liveRouteProgress, liveRouteUserCoords };
}
