import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Map as MapIcon,
  X,
  Navigation,
  Briefcase,
  Home,
  Loader2,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  Play,
  Square,
  Flame,
  AlertCircle,
  Footprints,
  Pencil,
  RotateCcw,
  Mountain
} from 'lucide-react';
import { GoogleMapsOverlay } from '@deck.gl/google-maps';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawSelectMode
} from 'terra-draw';
import { TerraDrawGoogleMapsAdapter } from 'terra-draw-google-maps-adapter';
import type { CandidateHome, BuyerPreferences } from '../types.ts';
import type { RelocationAdvisorPort } from '../ports/relocationAdvisorPort.ts';
import { loadGoogleMapsScript } from '../utils/maps3dLoader.ts';
import { buildWalkabilityRadiusBoundary } from '../utils/walkabilityBoundary.ts';

interface SwipeCommuteMapOverlayProps {
  home: CandidateHome;
  preferences: BuyerPreferences;
  apiKey: string;
  isOpen: boolean;
  onToggle: () => void;
  isWalkabilityZoneVisible?: boolean;
  onToggleWalkabilityZone?: () => void;
  advisorPort?: Pick<RelocationAdvisorPort, 'narrateCommuteImpact'>;
}

type HubFocus = 'both' | 'p1' | 'p2';

interface TrafficPoint {
  lng: number;
  lat: number;
  weight: number;
}

interface NarrationResult {
  script: string;
  audio: string;
}

interface PlotPoint {
  id: string;
  label: string;
  shortCode: string;
  lat: number;
  lng: number;
  color: string;
  x: number;
  y: number;
}

const TRAFFIC_HEATMAP_COLORS: [number, number, number, number][] = [
  [16, 185, 129, 140], // Emerald - Light flow
  [132, 204, 22, 175], // Lime - Flowing
  [250, 204, 21, 205], // Yellow - Moderate
  [249, 115, 22, 225], // Orange - Busy
  [239, 68, 68, 240],  // Red - Heavy
  [185, 28, 28, 255],  // Deep Crimson - Peak bottleneck
];

/**
 * Deterministic pseudo-random generator seeded by coordinates so traffic density
 * corridors stay visually stable for a given candidate home and work hub.
 */
function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Computes average traffic density points along commuter corridor(s) between the
 * candidate home and the user's defined work hub(s), weighted by rush-hour congestion
 * and travel distance.
 */
function buildTrafficDensityPoints(
  home: CandidateHome,
  preferences: BuyerPreferences,
  hubFocus: HubFocus
): { points: TrafficPoint[]; trafficLevel: 'Light' | 'Moderate' | 'Heavy' } {
  const corridors: {
    targetLat: number;
    targetLng: number;
    congestionFactor: number;
    seedBase: number;
  }[] = [];

  const computeCongestion = (durationMins: number, rushHourMins: number, mode: string) => {
    const rushRatio = rushHourMins / Math.max(1, durationMins);
    const modeBoost = mode === 'drive' ? 1.15 : mode === 'transit' ? 0.95 : 0.72;
    const durationBoost = Math.min(1.4, 0.75 + durationMins / 40);
    return Math.min(2.2, Math.max(0.55, rushRatio * modeBoost * durationBoost));
  };

  if (
    (hubFocus === 'both' || hubFocus === 'p1') &&
    Number.isFinite(preferences.partner1Work.lat) &&
    Number.isFinite(preferences.partner1Work.lng) &&
    (preferences.partner1Work.lat !== 0 || preferences.partner1Work.lng !== 0)
  ) {
    corridors.push({
      targetLat: preferences.partner1Work.lat,
      targetLng: preferences.partner1Work.lng,
      congestionFactor: computeCongestion(
        home.dualCommute.partner1.durationMins,
        home.dualCommute.partner1.rushHourEstimateMins,
        home.dualCommute.partner1.mode
      ),
      seedBase: 101,
    });
  }

  if (
    (hubFocus === 'both' || hubFocus === 'p2') &&
    Number.isFinite(preferences.partner2Work.lat) &&
    Number.isFinite(preferences.partner2Work.lng) &&
    (preferences.partner2Work.lat !== 0 || preferences.partner2Work.lng !== 0)
  ) {
    corridors.push({
      targetLat: preferences.partner2Work.lat,
      targetLng: preferences.partner2Work.lng,
      congestionFactor: computeCongestion(
        home.dualCommute.partner2.durationMins,
        home.dualCommute.partner2.rushHourEstimateMins,
        home.dualCommute.partner2.mode
      ),
      seedBase: 307,
    });
  }

  const points: TrafficPoint[] = [];
  let maxFactor = 0.8;

  for (const corridor of corridors) {
    maxFactor = Math.max(maxFactor, corridor.congestionFactor);
    const dLat = corridor.targetLat - home.lat;
    const dLng = corridor.targetLng - home.lng;
    const span = Math.hypot(dLat, dLng);
    if (span < 0.0002) continue;

    // Unit perpendicular vector to model arterial corridor width and parallel feeder streets
    const perpLat = -dLng / span;
    const perpLng = dLat / span;
    const lateralScale = Math.min(0.006, Math.max(0.0014, span * 0.09));

    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Subtle curved arterial trajectory
      const curveOffset = Math.sin(t * Math.PI) * lateralScale * (corridor.seedBase === 101 ? 0.55 : -0.45);
      const baseLat = home.lat + dLat * t + perpLat * curveOffset;
      const baseLng = home.lng + dLng * t + perpLng * curveOffset;

      // Peak traffic density at mid-corridor interchanges (t ~ 0.45) and work hub approach (t ~ 0.88)
      const midCorridorPeak = Math.exp(-Math.pow((t - 0.48) / 0.22, 2));
      const hubApproachPeak = Math.exp(-Math.pow((t - 0.88) / 0.14, 2));
      const baseWeight = (0.35 + 0.85 * midCorridorPeak + 1.05 * hubApproachPeak) * corridor.congestionFactor;

      // Primary corridor spine point
      points.push({
        lat: baseLat,
        lng: baseLng,
        weight: baseWeight,
      });

      // Clustered surrounding arterial density points
      for (let j = 0; j < 3; j++) {
        const s = corridor.seedBase + i * 17 + j * 31 + Math.round(home.lat * 100);
        const jitterAlong = (seededUnit(s) - 0.5) * (span / steps) * 1.4;
        const jitterAcross = (seededUnit(s + 9) - 0.5) * lateralScale * 1.9;
        const weightFactor = 0.45 + seededUnit(s + 19) * 0.65;

        points.push({
          lat: baseLat + (dLat / span) * jitterAlong + perpLat * jitterAcross,
          lng: baseLng + (dLng / span) * jitterAlong + perpLng * jitterAcross,
          weight: baseWeight * weightFactor,
        });
      }
    }
  }

  const trafficLevel: 'Light' | 'Moderate' | 'Heavy' =
    maxFactor >= 1.5 ? 'Heavy' : maxFactor >= 1.1 ? 'Moderate' : 'Light';

  return { points, trafficLevel };
}

/**
 * Computes normalized SVG coordinates for the fallback schematic view
 * when the live Google Maps canvas is unavailable.
 */
function buildFallbackPlot(home: CandidateHome, preferences: BuyerPreferences): PlotPoint[] {
  const rawPoints = [
    {
      id: 'home',
      label: home.neighborhood || 'Candidate Home',
      shortCode: 'H',
      lat: home.lat,
      lng: home.lng,
      color: '#f59e0b',
    },
    {
      id: 'p1',
      label: preferences.partner1Work.name || 'Partner 1 Hub',
      shortCode: '1',
      lat: preferences.partner1Work.lat,
      lng: preferences.partner1Work.lng,
      color: '#3b82f6',
    },
    {
      id: 'p2',
      label: preferences.partner2Work.name || 'Partner 2 Hub',
      shortCode: '2',
      lat: preferences.partner2Work.lat,
      lng: preferences.partner2Work.lng,
      color: '#10b981',
    },
  ].filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0));

  if (
    Number.isFinite(preferences.currentHome.lat) &&
    Number.isFinite(preferences.currentHome.lng) &&
    (preferences.currentHome.lat !== 0 || preferences.currentHome.lng !== 0)
  ) {
    rawPoints.push({
      id: 'current',
      label: preferences.currentHome.neighborhood || 'Current Home',
      shortCode: 'C',
      lat: preferences.currentHome.lat,
      lng: preferences.currentHome.lng,
      color: '#64748b',
    });
  }

  if (rawPoints.length === 0) return [];

  const lats = rawPoints.map((p) => p.lat);
  const lngs = rawPoints.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latSpan = Math.max(maxLat - minLat, 0.008);
  const lngSpan = Math.max(maxLng - minLng, 0.008);

  const padX = 36;
  const padY = 28;
  const width = 320;
  const height = 190;

  return rawPoints.map((p) => ({
    ...p,
    x: padX + ((p.lng - minLng) / lngSpan) * (width - padX * 2),
    y: height - padY - ((p.lat - minLat) / latSpan) * (height - padY * 2),
  }));
}

export const SwipeCommuteMapOverlay: React.FC<SwipeCommuteMapOverlayProps> = ({
  home,
  preferences,
  apiKey,
  isOpen,
  onToggle,
  isWalkabilityZoneVisible = false,
  onToggleWalkabilityZone,
  advisorPort,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const deckOverlayRef = useRef<GoogleMapsOverlay | null>(null);
  const markersRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  const walkPolygonRef = useRef<any>(null);
  const terraDrawRef = useRef<TerraDraw | null>(null);

  const [isMapReady, setIsMapReady] = useState<boolean>(false);
  const [mapFailed, setMapFailed] = useState<boolean>(false);
  const [isHeatmapVisible, setIsHeatmapVisible] = useState<boolean>(true);
  const [hubFocus, setHubFocus] = useState<HubFocus>('both');
  const [mapLayerType, setMapLayerType] = useState<'roadmap' | 'hybrid' | 'terrain'>('roadmap');
  const [isDrawEditing, setIsDrawEditing] = useState<boolean>(false);
  const [walkZoneResetNonce, setWalkZoneResetNonce] = useState<number>(0);

  const walkabilityBoundary = useMemo(
    () => home['walkability-radius'] ?? buildWalkabilityRadiusBoundary(home),
    [home]
  );

  // Provider-agnostic auto-played commute narration state
  const [narrationScript, setNarrationScript] = useState<string | null>(null);
  const [isNarrationLoading, setIsNarrationLoading] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [narrationError, setNarrationError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const narrationCacheRef = useRef<globalThis.Map<string, NarrationResult>>(new globalThis.Map());
  const latestAudioUrlRef = useRef<string | null>(null);

  const { points: trafficPoints, trafficLevel } = useMemo(
    () => buildTrafficDensityPoints(home, preferences, hubFocus),
    [home, preferences, hubFocus]
  );

  // Overall traffic density across both hubs so switching visual corridor filters does not restart audio
  const overallTrafficLevel = useMemo(
    () => buildTrafficDensityPoints(home, preferences, 'both').trafficLevel,
    [home, preferences]
  );

  const stopAudio = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {}
      audioRef.current = null;
    }
    setIsPlayingAudio(false);
    setAutoplayBlocked(false);
  }, []);

  const playAudioUrl = useCallback(
    async (audioUrl: string, allowAutoplayWarning = true) => {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        } catch {}
      }
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onended = () => {
        setIsPlayingAudio(false);
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
      };
      audio.onerror = () => {
        setIsPlayingAudio(false);
        if (audioRef.current === audio) {
          audioRef.current = null;
        }
      };

      try {
        await audio.play();
        setIsPlayingAudio(true);
        setAutoplayBlocked(false);
      } catch (err: any) {
        setIsPlayingAudio(false);
        if (allowAutoplayWarning) {
          setAutoplayBlocked(true);
        }
      }
    },
    []
  );

  // Auto-generate and auto-play commute impact narration when overlay is toggled ON
  useEffect(() => {
    if (!isOpen) {
      stopAudio();
      setIsNarrationLoading(false);
      return;
    }

    let isCancelled = false;
    stopAudio();
    setNarrationError(null);

    const cacheKey = `${home.id}|${preferences.currentHome.neighborhood}|${preferences.partner1Work.name}|${preferences.partner2Work.name}|${home.dualCommute.comparisonVsCurrentMins}`;
    const cached = narrationCacheRef.current.get(cacheKey);

    if (cached) {
      setNarrationScript(cached.script);
      latestAudioUrlRef.current = cached.audio;
      setIsNarrationLoading(false);
      if (!isMuted) {
        playAudioUrl(cached.audio, true);
      }
      return;
    }

    setNarrationScript(null);
    latestAudioUrlRef.current = null;
    setIsNarrationLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const narrationPromise = advisorPort
      ? advisorPort
          .narrateCommuteImpact({
            homeTitle: home.title,
            neighborhood: home.neighborhood,
            currentNeighborhood:
              preferences.currentHome.neighborhood || preferences.currentHome.address,
            combinedAverageMins: home.dualCommute.combinedAverageMins,
            comparisonVsCurrentMins: home.dualCommute.comparisonVsCurrentMins,
            savingsSummary: home.dualCommute.savingsSummary,
            trafficLevel: overallTrafficLevel,
          })
          .then((res) => ({
            script: res.script,
            audio: res.speech
              ? `data:${res.speech.mimeType};base64,${res.speech.audioBase64}`
              : undefined,
          }))
      : fetch('/api/relocation/commute-narration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            homeTitle: home.title,
            neighborhood: home.neighborhood,
            currentNeighborhood:
              preferences.currentHome.neighborhood || preferences.currentHome.address,
            partner1: {
              workplaceName: preferences.partner1Work.name,
              durationMins: home.dualCommute.partner1.durationMins,
              distanceKm: Number(home.dualCommute.partner1.distanceKm.toFixed(1)),
              mode: home.dualCommute.partner1.mode,
              rushHourEstimateMins: home.dualCommute.partner1.rushHourEstimateMins,
            },
            partner2: {
              workplaceName: preferences.partner2Work.name,
              durationMins: home.dualCommute.partner2.durationMins,
              distanceKm: Number(home.dualCommute.partner2.distanceKm.toFixed(1)),
              mode: home.dualCommute.partner2.mode,
              rushHourEstimateMins: home.dualCommute.partner2.rushHourEstimateMins,
            },
            combinedAverageMins: home.dualCommute.combinedAverageMins,
            comparisonVsCurrentMins: home.dualCommute.comparisonVsCurrentMins,
            savingsSummary: home.dualCommute.savingsSummary,
            trafficLevel: overallTrafficLevel,
          }),
        }).then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || `Narration service error (${res.status})`);
          }
          return data;
        });

    narrationPromise
      .then((data) => {
        if (isCancelled) return;
        if (data.script && data.audio) {
          narrationCacheRef.current.set(cacheKey, {
            script: data.script,
            audio: data.audio,
          });
          setNarrationScript(data.script);
          latestAudioUrlRef.current = data.audio;
          if (!isMuted) {
            playAudioUrl(data.audio, true);
          }
        } else if (data.script) {
          setNarrationScript(data.script);
        } else {
          throw new Error('Commute narration audio unavailable.');
        }
      })
      .catch((err: any) => {
        if (err?.name === 'AbortError' || isCancelled) return;
        setNarrationError(err?.message || 'Unable to generate commute audio narration.');
      })
      .finally(() => {
        if (!isCancelled) {
          setIsNarrationLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [
    isOpen,
    home.id,
    home.title,
    home.neighborhood,
    home.dualCommute.combinedAverageMins,
    home.dualCommute.comparisonVsCurrentMins,
    home.dualCommute.savingsSummary,
    home.dualCommute.partner1.durationMins,
    home.dualCommute.partner1.distanceKm,
    home.dualCommute.partner1.mode,
    home.dualCommute.partner1.rushHourEstimateMins,
    home.dualCommute.partner2.durationMins,
    home.dualCommute.partner2.distanceKm,
    home.dualCommute.partner2.mode,
    home.dualCommute.partner2.rushHourEstimateMins,
    preferences.currentHome.neighborhood,
    preferences.currentHome.address,
    preferences.partner1Work.name,
    preferences.partner2Work.name,
    overallTrafficLevel,
    isMuted,
    stopAudio,
    playAudioUrl,
  ]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  // Initialize and update the compact 2D Google Map + markers + polylines
  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;

    const cleanupOverlays = () => {
      markersRef.current.forEach((m) => {
        try {
          m.map = null;
        } catch {}
      });
      markersRef.current = [];
      polylinesRef.current.forEach((line) => {
        try {
          line.setMap(null);
        } catch {}
      });
      polylinesRef.current = [];
    };

    const renderMap = async () => {
      try {
        await loadGoogleMapsScript(apiKey);
        const google = (window as any).google;
        if (!google?.maps) {
          throw new Error('Google Maps JS API unavailable');
        }

        const [mapsLib, markerLib, coreLib] = await Promise.all([
          google.maps.importLibrary('maps'),
          google.maps.importLibrary('marker'),
          google.maps.importLibrary('core'),
        ]);

        if (isCancelled || !mapContainerRef.current) return;

        // Create map instance once while overlay stays open
        if (!mapInstanceRef.current) {
          mapInstanceRef.current = new mapsLib.Map(mapContainerRef.current, {
            center: { lat: home.lat, lng: home.lng },
            zoom: 12,
            mapId: 'DEMO_MAP_ID',
            disableDefaultUI: true,
            zoomControl: true,
            fullscreenControl: false,
            streetViewControl: false,
            mapTypeControl: false,
            gestureHandling: 'cooperative',
          });
        }

        const map = mapInstanceRef.current;
        const { AdvancedMarkerElement, PinElement } = markerLib;
        const { LatLngBounds } = coreLib;

        cleanupOverlays();

        const bounds = new LatLngBounds();
        const candidatePos = { lat: home.lat, lng: home.lng };
        bounds.extend(candidatePos);

        const addPin = (
          pos: { lat: number; lng: number },
          title: string,
          bg: string,
          glyphText: string,
          scale = 1.0
        ) => {
          if (!Number.isFinite(pos.lat) || !Number.isFinite(pos.lng) || (pos.lat === 0 && pos.lng === 0)) {
            return;
          }
          bounds.extend(pos);
          const pin = new PinElement({
            background: bg,
            borderColor: '#ffffff',
            glyphColor: '#ffffff',
            glyphText,
            scale,
          });
          const marker = new AdvancedMarkerElement({
            map,
            position: pos,
            title,
            content: pin,
          });
          markersRef.current.push(marker);
        };

        const addCommuteLine = (
          targetPos: { lat: number; lng: number },
          strokeColor: string
        ) => {
          if (!Number.isFinite(targetPos.lat) || !Number.isFinite(targetPos.lng) || (targetPos.lat === 0 && targetPos.lng === 0)) {
            return;
          }
          const line = new google.maps.Polyline({
            map,
            path: [candidatePos, targetPos],
            geodesic: true,
            strokeColor,
            strokeOpacity: 0.75,
            strokeWeight: 2,
            icons: [
              {
                icon: {
                  path: 'M 0,-1 0,1',
                  strokeOpacity: 0.85,
                  scale: 2.2,
                },
                offset: '0',
                repeat: '12px',
              },
            ],
          });
          polylinesRef.current.push(line);
        };

        // Current Home (reference point)
        const currentPos = {
          lat: preferences.currentHome.lat,
          lng: preferences.currentHome.lng,
        };
        if (
          Math.abs(currentPos.lat - candidatePos.lat) > 0.0005 ||
          Math.abs(currentPos.lng - candidatePos.lng) > 0.0005
        ) {
          addPin(
            currentPos,
            `Current Home: ${preferences.currentHome.neighborhood || preferences.currentHome.address}`,
            '#64748b',
            'C',
            0.85
          );
        }

        // Partner 1 Commute Hub + Route Line
        if (hubFocus === 'both' || hubFocus === 'p1') {
          const p1Pos = {
            lat: preferences.partner1Work.lat,
            lng: preferences.partner1Work.lng,
          };
          addCommuteLine(p1Pos, '#3b82f6');
          addPin(p1Pos, `Partner 1 Hub: ${preferences.partner1Work.name}`, '#3b82f6', '1', 1.0);
        }

        // Partner 2 Commute Hub + Route Line
        if (hubFocus === 'both' || hubFocus === 'p2') {
          const p2Pos = {
            lat: preferences.partner2Work.lat,
            lng: preferences.partner2Work.lng,
          };
          addCommuteLine(p2Pos, '#10b981');
          addPin(p2Pos, `Partner 2 Hub: ${preferences.partner2Work.name}`, '#10b981', '2', 1.0);
        }

        // Candidate Home on top for visual priority
        addPin(candidatePos, `Candidate: ${home.title} (${home.neighborhood})`, '#f59e0b', 'H', 1.15);

        map.fitBounds(bounds, { top: 28, right: 28, bottom: 28, left: 28 });

        // Initialize deck.gl GoogleMapsOverlay for modern HeatmapLayer (replaces deprecated google.maps.visualization.HeatmapLayer)
        if (!deckOverlayRef.current) {
          try {
            const overlay = new GoogleMapsOverlay({ interleaved: false });
            overlay.setMap(map);
            deckOverlayRef.current = overlay;
          } catch (deckErr) {
            console.warn('Deck.gl Heatmap overlay unavailable (WebGL notice):', deckErr);
          }
        }

        setMapFailed(false);
        setIsMapReady(true);
      } catch (err) {
        console.warn('Mini commute map fallback active:', err);
        if (!isCancelled) {
          setMapFailed(true);
          setIsMapReady(true);
        }
      }
    };

    renderMap();

    return () => {
      isCancelled = true;
    };
  }, [
    isOpen,
    apiKey,
    home.id,
    home.lat,
    home.lng,
    home.title,
    home.neighborhood,
    hubFocus,
    preferences.partner1Work.lat,
    preferences.partner1Work.lng,
    preferences.partner1Work.name,
    preferences.partner2Work.lat,
    preferences.partner2Work.lng,
    preferences.partner2Work.name,
    preferences.currentHome.lat,
    preferences.currentHome.lng,
    preferences.currentHome.neighborhood,
    preferences.currentHome.address,
  ]);

  // Synchronize deck.gl HeatmapLayer props whenever traffic points or visibility toggle change
  useEffect(() => {
    if (!isOpen || !isMapReady || mapFailed || !deckOverlayRef.current) return;

    try {
      const layers = isHeatmapVisible
        ? [
            new HeatmapLayer<TrafficPoint>({
              id: `commute-traffic-heatmap-${home.id}-${hubFocus}`,
              data: trafficPoints,
              getPosition: (d: TrafficPoint) => [d.lng, d.lat],
              getWeight: (d: TrafficPoint) => d.weight,
              radiusPixels: 34,
              intensity: 1.35,
              threshold: 0.05,
              opacity: 0.72,
              colorRange: TRAFFIC_HEATMAP_COLORS,
            }),
          ]
        : [];

      deckOverlayRef.current.setProps({ layers });
    } catch (err) {
      console.warn('HeatmapLayer update notice:', err);
    }
  }, [isOpen, isMapReady, mapFailed, isHeatmapVisible, trafficPoints, home.id, hubFocus]);

  // Synchronize Google Maps Satellite / Terrain / Roadmap layer mode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!isOpen || !isMapReady || mapFailed || !map) return;
    try {
      map.setMapTypeId(mapLayerType);
      if (typeof map.setTilt === 'function') {
        map.setTilt(mapLayerType === 'hybrid' ? 45 : 0);
      }
    } catch {
      // Ignore mapTypeId transition notice
    }
  }, [isOpen, isMapReady, mapFailed, mapLayerType]);

  // Render 15-Minute Walkability Geo-Boundary Polygon & Terra Draw Interactive Overlay
  useEffect(() => {
    const map = mapInstanceRef.current;
    const google = (window as any).google;

    const clearWalkPolygon = () => {
      if (walkPolygonRef.current) {
        try {
          walkPolygonRef.current.setMap(null);
        } catch {}
        walkPolygonRef.current = null;
      }
    };

    const stopTerraDraw = () => {
      if (terraDrawRef.current) {
        try {
          terraDrawRef.current.stop();
        } catch {}
        terraDrawRef.current = null;
      }
    };

    if (!isOpen || !isMapReady || mapFailed || !map || !google?.maps || !isWalkabilityZoneVisible) {
      clearWalkPolygon();
      stopTerraDraw();
      setIsDrawEditing(false);
      return;
    }

    // 1. Render crisp emerald 15-minute walkability geo-boundary polygon when not in Terra Draw vertex-editing mode
    clearWalkPolygon();
    if (!isDrawEditing) {
      const polygon = new google.maps.Polygon({
        map,
        paths: walkabilityBoundary.polygonCoordinates,
        strokeColor: '#10b981',
        strokeOpacity: 0.92,
        strokeWeight: 2.5,
        fillColor: '#10b981',
        fillOpacity: 0.2,
        geodesic: true,
        clickable: false,
        zIndex: 5,
      });
      walkPolygonRef.current = polygon;
    }

    // Focus map bounds smoothly around the 15-minute walkability polygon
    try {
      const zoneBounds = new google.maps.LatLngBounds();
      walkabilityBoundary.polygonCoordinates.forEach((pt) => zoneBounds.extend(pt));
      map.fitBounds(zoneBounds, { top: 24, right: 24, bottom: 24, left: 24 });
    } catch {}

    // 2. When interactive drawing/editing is toggled ON, mount Terra Draw with Google Maps adapter
    stopTerraDraw();
    if (isDrawEditing) {
      let projListener: any = null;
      const mountTerraDraw = () => {
        if (!map.getProjection() || terraDrawRef.current) return;
        try {
          const draw = new TerraDraw({
            adapter: new TerraDrawGoogleMapsAdapter({
              map,
              lib: google.maps,
              coordinatePrecision: 9,
            }),
            modes: [
              new TerraDrawSelectMode({
                flags: {
                  polygon: {
                    feature: {
                      draggable: true,
                      coordinates: {
                        midpoints: true,
                        draggable: true,
                        deletable: true,
                      },
                    },
                  },
                },
              }),
              new TerraDrawPolygonMode({
                styles: {
                  fillColor: '#10b981',
                  fillOpacity: 0.24,
                  outlineColor: '#059669',
                  outlineWidth: 2.5,
                },
              }),
            ],
          });

          draw.start();
          draw.setMode('select');
          draw.addFeatures([
            {
              type: 'Feature',
              geometry: walkabilityBoundary.geoJson.geometry,
              properties: {
                mode: 'polygon',
              },
            },
          ]);
          terraDrawRef.current = draw;
        } catch (tdErr) {
          console.warn('Terra Draw overlay fallback notice:', tdErr);
          // Fallback to editable native Google Maps Polygon if Terra Draw projection is unavailable
          const fallbackPoly = new google.maps.Polygon({
            map,
            paths: walkabilityBoundary.polygonCoordinates,
            strokeColor: '#059669',
            strokeOpacity: 0.95,
            strokeWeight: 2.5,
            fillColor: '#10b981',
            fillOpacity: 0.24,
            editable: true,
            draggable: false,
            geodesic: true,
          });
          walkPolygonRef.current = fallbackPoly;
        }
      };

      if (map.getProjection()) {
        mountTerraDraw();
      } else {
        projListener = map.addListener('projection_changed', () => {
          mountTerraDraw();
        });
      }

      return () => {
        if (projListener && google?.maps?.event?.removeListener) {
          google.maps.event.removeListener(projListener);
        }
        clearWalkPolygon();
        stopTerraDraw();
      };
    }

    return () => {
      clearWalkPolygon();
      stopTerraDraw();
    };
  }, [
    isOpen,
    isMapReady,
    mapFailed,
    isWalkabilityZoneVisible,
    isDrawEditing,
    walkZoneResetNonce,
    walkabilityBoundary,
  ]);

  // Dispose map, Terra Draw & deck.gl overlay cleanly when overlay closes
  useEffect(() => {
    if (!isOpen) {
      if (terraDrawRef.current) {
        try {
          terraDrawRef.current.stop();
        } catch {}
        terraDrawRef.current = null;
      }
      if (walkPolygonRef.current) {
        try {
          walkPolygonRef.current.setMap(null);
        } catch {}
        walkPolygonRef.current = null;
      }
      if (deckOverlayRef.current) {
        try {
          deckOverlayRef.current.setMap(null);
          deckOverlayRef.current.finalize();
        } catch {}
        deckOverlayRef.current = null;
      }
      markersRef.current.forEach((m) => {
        try {
          m.map = null;
        } catch {}
      });
      markersRef.current = [];
      polylinesRef.current.forEach((line) => {
        try {
          line.setMap(null);
        } catch {}
      });
      polylinesRef.current = [];
      mapInstanceRef.current = null;
      setIsDrawEditing(false);
      setIsMapReady(false);
    }
  }, [isOpen]);

  const handleTogglePlayback = () => {
    if (isPlayingAudio) {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        } catch {}
        audioRef.current = null;
      }
      setIsPlayingAudio(false);
      return;
    }
    if (latestAudioUrlRef.current) {
      setIsMuted(false);
      playAudioUrl(latestAudioUrlRef.current, false);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (nextMuted && audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {}
      audioRef.current = null;
      setIsPlayingAudio(false);
    }
  };

  const deltaMins = home.dualCommute.comparisonVsCurrentMins;
  const isFaster = deltaMins <= 0;
  const fallbackPoints = mapFailed ? buildFallbackPlot(home, preferences) : [];
  const homePoint = fallbackPoints.find((p) => p.id === 'home');

  return (
    <div className="fixed bottom-[84px] md:bottom-6 right-4 md:right-6 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
      {/* Collapsible Mini Map Overlay Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="swipe-commute-map-overlay"
            aria-label={`Location and traffic heatmap for ${home.title} relative to commute hubs`}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[375px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
          >
            {/* Overlay Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {home.neighborhood} · Commute Map
                  </div>
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" aria-hidden="true" />
                      Home (H)
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" aria-hidden="true" />
                      Hub 1
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" aria-hidden="true" />
                      Hub 2
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggle}
                  aria-label="Close commute map overlay"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Interactive Controls: Hub Focus Segmented Control, 15m Walk Zone & Traffic Heatmap */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-[11px]"
                  role="group"
                  aria-label="Select work hub traffic corridor"
                >
                  {(
                    [
                      { id: 'both', label: 'All' },
                      { id: 'p1', label: 'Hub 1' },
                      { id: 'p2', label: 'Hub 2' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHubFocus(opt.id)}
                      className={`px-2 py-1 rounded-md font-semibold transition whitespace-nowrap cursor-pointer ${
                        hubFocus === opt.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {onToggleWalkabilityZone && (
                    <button
                      type="button"
                      onClick={onToggleWalkabilityZone}
                      aria-pressed={isWalkabilityZoneVisible}
                      title="Toggle 15-minute walkability radius polygon overlay"
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer ${
                        isWalkabilityZoneVisible
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Footprints className="w-3.5 h-3.5" />
                      <span>15m Walk</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setMapLayerType((prev) =>
                        prev === 'roadmap' ? 'hybrid' : prev === 'hybrid' ? 'terrain' : 'roadmap'
                      )
                    }
                    aria-pressed={mapLayerType !== 'roadmap'}
                    title="Cycle map layer: Standard → Satellite → Topographic Terrain"
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer ${
                      mapLayerType === 'terrain'
                        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40'
                        : mapLayerType === 'hybrid'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Mountain className="w-3.5 h-3.5" />
                    <span>
                      {mapLayerType === 'terrain'
                        ? 'Terrain'
                        : mapLayerType === 'hybrid'
                        ? 'Satellite'
                        : 'Map'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsHeatmapVisible((prev) => !prev)}
                    aria-pressed={isHeatmapVisible}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer ${
                      isHeatmapVisible
                        ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Heat</span>
                  </button>
                </div>
              </div>

              {/* Terra Draw Walkability Polygon Editor Bar (shown when 15m Walk Zone is active) */}
              {isWalkabilityZoneVisible && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[10.5px]">
                  <div className="min-w-0">
                    <span className="font-bold text-emerald-800 dark:text-emerald-200">
                      15-Min Walk Zone
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 ml-1.5 tabular-nums">
                      ~{(walkabilityBoundary.radiusMeters / 1000).toFixed(2)} km · {walkabilityBoundary.areaSqKm} km²
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!mapFailed && (
                      <button
                        type="button"
                        onClick={() => setIsDrawEditing((prev) => !prev)}
                        aria-pressed={isDrawEditing}
                        title="Reshape walkability polygon vertices interactively with Terra Draw"
                        className={`px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                          isDrawEditing
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white/85 dark:bg-slate-900/80 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        <Pencil className="w-2.5 h-2.5" />
                        <span>{isDrawEditing ? 'Done' : 'Edit Zone'}</span>
                      </button>
                    )}
                    {isDrawEditing && (
                      <button
                        type="button"
                        onClick={() => setWalkZoneResetNonce((n) => n + 1)}
                        title="Reset walkability boundary to original 15-min polygon"
                        className="p-1 rounded-md bg-white/85 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Map Viewport (explicit 215px height to prevent collapse) */}
            <div className="relative w-full h-[215px] bg-slate-100 dark:bg-slate-950">
              {!mapFailed ? (
                <div ref={mapContainerRef} className="w-full h-full" />
              ) : (
                <svg
                  viewBox="0 0 320 190"
                  className="w-full h-full bg-slate-100 dark:bg-slate-950"
                  role="img"
                  aria-label="Schematic relative map of candidate home, commute hubs, and traffic density"
                >
                  <defs>
                    <pattern id="mini-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                      <path
                        d="M 24 0 L 0 0 0 24"
                        fill="none"
                        stroke="currentColor"
                        className="text-slate-300/60 dark:text-slate-800/80"
                        strokeWidth="0.75"
                      />
                    </pattern>
                    <linearGradient id="fallback-heat" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                      <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0.65" />
                    </linearGradient>
                  </defs>
                  <rect width="320" height="190" fill="url(#mini-grid)" />

                  {homePoint &&
                    fallbackPoints
                      .filter(
                        (p) =>
                          (hubFocus === 'both' && (p.id === 'p1' || p.id === 'p2')) ||
                          p.id === hubFocus
                      )
                      .map((hub) => (
                        <g key={`corridor-${hub.id}`}>
                          {isHeatmapVisible && (
                            <line
                              x1={homePoint.x}
                              y1={homePoint.y}
                              x2={hub.x}
                              y2={hub.y}
                              stroke="url(#fallback-heat)"
                              strokeWidth="16"
                              strokeLinecap="round"
                            />
                          )}
                          <line
                            x1={homePoint.x}
                            y1={homePoint.y}
                            x2={hub.x}
                            y2={hub.y}
                            stroke={hub.color}
                            strokeWidth="2"
                            strokeDasharray="5 4"
                            strokeOpacity="0.9"
                          />
                        </g>
                      ))}

                  {/* 15-Minute Walkability Polygon in Fallback Schematic */}
                  {homePoint && isWalkabilityZoneVisible && (
                    <polygon
                      points={Array.from({ length: 16 }, (_, idx) => {
                        const a = (idx / 16) * Math.PI * 2;
                        const r = 34 + (idx % 3 === 0 ? 5 : -2);
                        return `${(homePoint.x + Math.cos(a) * r).toFixed(1)},${(
                          homePoint.y +
                          Math.sin(a) * r * 0.85
                        ).toFixed(1)}`;
                      }).join(' ')}
                      fill="#10b981"
                      fillOpacity="0.22"
                      stroke="#10b981"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                  )}

                  {fallbackPoints.map((pt) => (
                    <g key={pt.id} transform={`translate(${pt.x}, ${pt.y})`}>
                      <circle r={pt.id === 'home' ? 11 : 9} fill={pt.color} stroke="#ffffff" strokeWidth="2" />
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fill="#ffffff"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.shortCode}
                      </text>
                    </g>
                  ))}
                </svg>
              )}

              {/* Traffic Density Scale Legend */}
              {isHeatmapVisible && (
                <div className="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-1.5 rounded-lg bg-white/92 dark:bg-slate-900/92 backdrop-blur border border-slate-200/80 dark:border-slate-700/80 shadow-sm pointer-events-none">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    <span>Avg Traffic Density</span>
                    <span className="text-slate-500 dark:text-slate-400">{trafficLevel}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] text-slate-500 dark:text-slate-400">
                    <span>Low</span>
                    <div className="w-20 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-600" />
                    <span>High</span>
                  </div>
                </div>
              )}

              {!isMapReady && !mapFailed && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 dark:bg-slate-950/80 backdrop-blur-[1px]">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                    <span>Loading commute map...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Auto-Played Audio Narration Bar */}
            <div className="px-4 py-2.5 bg-amber-500/8 dark:bg-amber-500/10 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlayback}
                disabled={isNarrationLoading || (!latestAudioUrlRef.current && !isPlayingAudio)}
                aria-label={isPlayingAudio ? 'Stop commute audio narration' : 'Play commute audio narration'}
                className="mt-0.5 w-9 h-9 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 flex items-center justify-center shrink-0 shadow-sm transition"
              >
                {isNarrationLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlayingAudio ? (
                  <Square className="w-3.5 h-3.5 fill-slate-950" />
                ) : (
                  <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
                )}
              </button>

              <div className="flex-1 min-w-0 text-[11px] leading-snug">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    Commute Audio Briefing
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Unmute auto-play narration' : 'Mute auto-play narration'}
                    title={isMuted ? 'Unmute auto-play narration' : 'Mute auto-play narration'}
                    className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {isNarrationLoading ? (
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    Generating AI audio briefing for {home.neighborhood}...
                  </p>
                ) : narrationError ? (
                  <p className="text-rose-600 dark:text-rose-400 mt-0.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span className="line-clamp-2">{narrationError}</span>
                  </p>
                ) : narrationScript ? (
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-3">
                    {narrationScript}
                    {autoplayBlocked && !isPlayingAudio && (
                      <span className="text-amber-700 dark:text-amber-300 font-semibold">
                        {' '}Tap play to listen.
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    Audio briefing ready for {home.neighborhood}.
                  </p>
                )}
              </div>
            </div>

            {/* Compact Commute Distance & Delta Summary */}
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Briefcase className="w-3 h-3 text-blue-500 shrink-0" />
                    <span className="truncate">{preferences.partner1Work.name}</span>
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {home.dualCommute.partner1.durationMins} min · {home.dualCommute.partner1.distanceKm.toFixed(1)} km
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <Briefcase className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span className="truncate">{preferences.partner2Work.name}</span>
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {home.dualCommute.partner2.durationMins} min · {home.dualCommute.partner2.distanceKm.toFixed(1)} km
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 truncate">
                  <Home className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">vs. {preferences.currentHome.neighborhood || 'current home'}</span>
                </span>
                <span
                  className={`font-semibold tabular-nums inline-flex items-center gap-1 shrink-0 ${
                    isFaster
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isFaster ? (
                    <TrendingDown className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingUp className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {deltaMins < 0
                      ? `Saves ${Math.abs(deltaMins)}m/day`
                      : deltaMins === 0
                      ? 'Same daily commute'
                      : `+${deltaMins}m/day`}
                  </span>
                </span>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Map Toggle Button */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="swipe-commute-map-overlay"
        aria-label={isOpen ? 'Hide commute map overlay (M)' : 'Show commute map overlay (M)'}
        title={isOpen ? 'Hide commute map overlay (M)' : 'Show commute map overlay (M)'}
        className={`pointer-events-auto min-h-[44px] px-4 py-2.5 rounded-full font-semibold text-xs shadow-xl border flex items-center gap-2 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] whitespace-nowrap shrink-0 ${
          isOpen
            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-500/40 shadow-amber-500/25'
            : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700/80'
        }`}
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>Close Map</span>
          </>
        ) : (
          <>
            <MapIcon className="w-4 h-4 text-amber-500 dark:text-amber-400" />
            <span>Commute Map</span>
            <Navigation className="w-3 h-3 text-slate-400 hidden sm:inline" />
          </>
        )}
      </button>
    </div>
  );
};
