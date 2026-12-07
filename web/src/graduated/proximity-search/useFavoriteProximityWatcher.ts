import { useState, useEffect, useRef, useCallback } from 'react';
import type { Coordinates, StoreBranch } from './types.ts';
import { calculateDistance } from './distance.ts';

export interface ProximityAlertItem {
  id: number;
  store: StoreBranch;
  distanceMeters: number;
  detectedAt: number;
}

interface UseFavoriteProximityWatcherOptions {
  favoriteStoreIds: string[];
  stores: StoreBranch[];
  activeUserCoords: Coordinates | null;
  isOffline: boolean;
  enabled: boolean;
  radiusMeters?: number;
  notificationTagPrefix?: string;
  onSelectStore?: (store: StoreBranch) => void;
}

const ALERT_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes before re-alerting for the same store
const EXIT_HYSTERESIS_METERS = 650; // Reset alert cooldown once user moves > 650m away

/**
 * Background geolocation watcher that monitors the user's distance to favorited stores
 * and triggers a native browser Notification (when permitted) and/or an in-app toast alert
 * whenever the user comes within 500 meters of a favorited store location.
 */
export function useFavoriteProximityWatcher({
  favoriteStoreIds,
  stores,
  activeUserCoords,
  isOffline,
  enabled,
  radiusMeters = 500,
  notificationTagPrefix = 'favorite-proximity',
  onSelectStore,
}: UseFavoriteProximityWatcherOptions) {
  const [nearbyAlert, setNearbyAlert] = useState<ProximityAlertItem | null>(null);
  const [isWatchingBackground, setIsWatchingBackground] = useState<boolean>(false);
  const [geoPermissionState, setGeoPermissionState] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const lastCoordsRef = useRef<Coordinates | null>(activeUserCoords);
  const alertedStoresRef = useRef<Map<string, number>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const onSelectStoreRef = useRef(onSelectStore);
  onSelectStoreRef.current = onSelectStore;

  // Keep latest activeUserCoords synced
  useEffect(() => {
    if (activeUserCoords) {
      lastCoordsRef.current = activeUserCoords;
    }
  }, [activeUserCoords]);

  // Observe browser geolocation permission status without prompting unexpectedly
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      return;
    }
    let mounted = true;
    let statusObj: PermissionStatus | null = null;

    const handleChange = () => {
      if (mounted && statusObj) {
        setGeoPermissionState(statusObj.state);
      }
    };

    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (!mounted) return;
        statusObj = status;
        setGeoPermissionState(status.state);
        status.addEventListener?.('change', handleChange);
      })
      .catch(() => {
        // Permissions API for geolocation unsupported in some environments
      });

    return () => {
      mounted = false;
      statusObj?.removeEventListener?.('change', handleChange);
    };
  }, []);

  const dismissNearbyAlert = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setNearbyAlert(null);
  }, []);

  const requestBrowserNotifications = useCallback(async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      setNotificationPermission(Notification.permission);
      return Notification.permission;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      return result;
    } catch {
      return Notification.permission;
    }
  }, []);

  const evaluateProximity = useCallback(
    (coords: Coordinates) => {
      if (!enabled || favoriteStoreIds.length === 0) return;

      const favoriteSet = new Set(favoriteStoreIds);
      const now = Date.now();

      // Clear cooldowns for stores no longer favorited
      for (const alertedId of Array.from(alertedStoresRef.current.keys())) {
        if (!favoriteSet.has(alertedId)) {
          alertedStoresRef.current.delete(alertedId);
        }
      }

      const nearbyCandidates: Array<{ store: StoreBranch; distanceMeters: number }> = [];

      for (const store of stores) {
        if (!favoriteSet.has(store.id)) continue;

        const distanceMeters = Math.round(calculateDistance(coords, store.position, 'km') * 1000);
        const lastAlertedAt = alertedStoresRef.current.get(store.id);

        // Reset cooldown once user moves clearly outside the hysteresis zone
        if (lastAlertedAt !== undefined && distanceMeters > EXIT_HYSTERESIS_METERS) {
          alertedStoresRef.current.delete(store.id);
        }

        if (distanceMeters <= radiusMeters) {
          const stillCoolingDown =
            lastAlertedAt !== undefined && now - lastAlertedAt < ALERT_COOLDOWN_MS;
          if (!stillCoolingDown) {
            nearbyCandidates.push({ store, distanceMeters });
          }
        }
      }

      if (nearbyCandidates.length === 0) return;

      nearbyCandidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
      const closest = nearbyCandidates[0];
      alertedStoresRef.current.set(closest.store.id, now);

      // 1. Trigger in-app toast alert
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setNearbyAlert({
        id: now,
        store: closest.store,
        distanceMeters: closest.distanceMeters,
        detectedAt: now,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setNearbyAlert(null);
        toastTimerRef.current = null;
      }, 10_000);

      // 2. Send native browser Notification if granted
      if (typeof window !== 'undefined' && typeof Notification !== 'undefined') {
        setNotificationPermission(Notification.permission);
        if (Notification.permission === 'granted') {
          try {
            const distLabel =
              closest.distanceMeters < 20 ? 'under 20 m' : `${closest.distanceMeters} m`;
            const notif = new Notification(`Favorite Store Nearby: ${closest.store.title}`, {
              body: `You are ${distLabel} away from ${closest.store.title} (${closest.store.addressLines[0] || closest.store.city}).`,
              tag: `${notificationTagPrefix}-${closest.store.id}`,
            });
            notif.onclick = () => {
              try {
                window.focus();
                onSelectStoreRef.current?.(closest.store);
                notif.close();
              } catch {
                // ignore focus errors
              }
            };
          } catch {
            // Some embedded iframe environments restrict Notification constructor
          }
        }
      }
    },
    [enabled, favoriteStoreIds, stores, radiusMeters, notificationTagPrefix]
  );

  // Immediately re-evaluate proximity when activeUserCoords or favoriteStoreIds updates
  useEffect(() => {
    if (!enabled || !lastCoordsRef.current || favoriteStoreIds.length === 0) return;
    evaluateProximity(lastCoordsRef.current);
  }, [enabled, activeUserCoords?.lat, activeUserCoords?.lng, favoriteStoreIds, evaluateProximity]);

  // Background geolocation watchPosition task (runs automatically when favorites exist & location access is granted/active)
  useEffect(() => {
    const hasLocationConsent = geoPermissionState === 'granted' || Boolean(activeUserCoords);
    if (
      !enabled ||
      isOffline ||
      favoriteStoreIds.length === 0 ||
      !hasLocationConsent ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation
    ) {
      setIsWatchingBackground(false);
      return;
    }

    setIsWatchingBackground(true);

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const coords: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        lastCoordsRef.current = coords;
        setGeoPermissionState('granted');
        evaluateProximity(coords);
      },
      (err) => {
        if (err.code === 1) {
          setGeoPermissionState('denied');
          setIsWatchingBackground(false);
        }
      },
      {
        enableHighAccuracy: false,
        maximumAge: 30_000,
        timeout: 15_000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      setIsWatchingBackground(false);
    };
  }, [enabled, isOffline, favoriteStoreIds.length, geoPermissionState, Boolean(activeUserCoords), evaluateProximity]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  return {
    nearbyAlert,
    dismissNearbyAlert,
    isWatchingBackground,
    geoPermissionState,
    notificationPermission,
    requestBrowserNotifications,
  };
}
