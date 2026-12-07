import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Eye,
  RotateCcw,
  ArrowLeft,
  MapPin,
  Loader2,
  AlertCircle,
  Compass,
  Calendar
} from 'lucide-react';
import { loadGoogleMapsScript } from '../utils/maps3dLoader.ts';

interface StreetViewOverlayProps {
  isOpen: boolean;
  lat: number;
  lng: number;
  propertyTitle: string;
  propertyAddress: string;
  apiKey: string;
  onClose: () => void;
}

/**
 * Computes initial compass bearing (0-360 deg) from the Street View camera position
 * directly toward the property's entrance coordinates so the panorama faces the facade.
 */
function computeEntranceHeading(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lat1 = toRad(fromLat);
  const lat2 = toRad(toLat);
  const dLon = toRad(toLng - fromLng);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export const StreetViewOverlay: React.FC<StreetViewOverlayProps> = ({
  isOpen,
  lat,
  lng,
  propertyTitle,
  propertyAddress,
  apiKey,
  onClose
}) => {
  const panoContainerRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<any>(null);
  const initialEntranceRef = useRef<{ pano: string; heading: number; pitch: number } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [panoMetadata, setPanoMetadata] = useState<{
    description?: string;
    imageDate?: string;
    heading: number;
  }>({ heading: 0 });

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    const initStreetView = async () => {
      try {
        await loadGoogleMapsScript(apiKey);
        const google = (window as any).google;
        if (!google?.maps) {
          throw new Error('Google Maps JavaScript API could not be loaded.');
        }

        const svLib = google.maps.importLibrary
          ? await google.maps.importLibrary('streetView')
          : google.maps;

        const StreetViewServiceCtor = svLib.StreetViewService || google.maps.StreetViewService;
        const StreetViewPanoramaCtor = svLib.StreetViewPanorama || google.maps.StreetViewPanorama;

        if (!StreetViewServiceCtor || !StreetViewPanoramaCtor) {
          throw new Error('Google Street View library is unavailable.');
        }

        const svService = new StreetViewServiceCtor();
        const targetLocation = { lat, lng };
        const preference = svLib.StreetViewPreference?.NEAREST ?? 'nearest';
        const source = svLib.StreetViewSource?.OUTDOOR ?? 'outdoor';

        let panoData: any = null;
        const attemptRadii = [75, 180];

        for (const radius of attemptRadii) {
          try {
            const response = await svService.getPanorama({
              location: targetLocation,
              radius,
              preference,
              source
            });
            if (response?.data?.location?.pano) {
              panoData = response.data;
              break;
            }
          } catch (lookupErr: any) {
            const msg = String(lookupErr?.message || lookupErr?.code || lookupErr || '');
            if (
              msg.includes('OVER_QUERY_LIMIT') ||
              msg.includes('RESOURCE_EXHAUSTED') ||
              lookupErr?.status === 429
            ) {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
              }
              throw new Error('Google Maps quota limit reached for Street View.');
            }
          }
        }

        if (isCancelled) return;

        if (!panoData?.location?.pano) {
          setErrorMessage(
            'Ground-level outdoor Street View imagery is not available at these exact entrance coordinates.'
          );
          setIsLoading(false);
          return;
        }

        const panoLatLng = panoData.location.latLng;
        const camLat =
          typeof panoLatLng?.lat === 'function' ? panoLatLng.lat() : panoLatLng?.lat ?? lat;
        const camLng =
          typeof panoLatLng?.lng === 'function' ? panoLatLng.lng() : panoLatLng?.lng ?? lng;

        const facingHeading = computeEntranceHeading(camLat, camLng, lat, lng);
        const initialPov = { heading: facingHeading, pitch: 5 };

        initialEntranceRef.current = {
          pano: panoData.location.pano,
          heading: facingHeading,
          pitch: 5
        };

        if (!panoContainerRef.current) return;
        panoContainerRef.current.innerHTML = '';

        const panoDiv = document.createElement('div');
        panoDiv.style.width = '100%';
        panoDiv.style.height = '100%';
        panoContainerRef.current.appendChild(panoDiv);

        const panorama = new StreetViewPanoramaCtor(panoDiv, {
          pano: panoData.location.pano,
          pov: initialPov,
          zoom: 1,
          addressControl: false,
          linksControl: true,
          panControl: true,
          zoomControl: true,
          enableCloseButton: false,
          motionTracking: false,
          fullscreenControl: false,
          visible: true
        });

        panoramaRef.current = panorama;

        panorama.addListener('pov_changed', () => {
          if (isCancelled) return;
          const currentPov = panorama.getPov();
          if (currentPov && Number.isFinite(currentPov.heading)) {
            setPanoMetadata((prev) => ({
              ...prev,
              heading: ((currentPov.heading % 360) + 360) % 360
            }));
          }
        });

        setPanoMetadata({
          description: panoData.location.shortDescription || panoData.location.description || propertyAddress,
          imageDate: panoData.imageDate,
          heading: facingHeading
        });
        setIsLoading(false);
      } catch (err: any) {
        if (isCancelled) return;
        console.warn('Street View initialization notice:', err);
        setErrorMessage(err?.message || 'Unable to initialize 360° Street View.');
        setIsLoading(false);
      }
    };

    initStreetView();

    return () => {
      isCancelled = true;
      if (panoramaRef.current) {
        try {
          const google = (window as any).google;
          if (google?.maps?.event) {
            google.maps.event.clearInstanceListeners(panoramaRef.current);
          }
          panoramaRef.current.setVisible(false);
        } catch (e) {}
        panoramaRef.current = null;
      }
      if (panoContainerRef.current) {
        panoContainerRef.current.innerHTML = '';
      }
    };
  }, [isOpen, lat, lng, apiKey, propertyAddress]);

  const handleRecenterOnEntrance = useCallback(() => {
    const pano = panoramaRef.current;
    const saved = initialEntranceRef.current;
    if (!pano || !saved) return;
    try {
      pano.setPano(saved.pano);
      pano.setPov({ heading: saved.heading, pitch: saved.pitch });
      pano.setZoom(1);
    } catch (e) {}
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-[25] bg-slate-950 flex flex-col animate-in fade-in duration-200"
      role="region"
      aria-label={`360-degree Google Street View of ${propertyTitle}`}
    >
      {/* Interactive Google Street View Panorama Mount */}
      <div ref={panoContainerRef} className="w-full h-full relative" />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Loading 360° Street View</p>
            <p className="text-xs text-slate-400 mt-1">
              Locating ground-level panorama at entrance ({lat.toFixed(5)}, {lng.toFixed(5)})
            </p>
          </div>
        </div>
      )}

      {/* Unavailable / Error Fallback Overlay */}
      {errorMessage && !isLoading && (
        <div className="absolute inset-0 z-30 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 mb-3">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h3 className="text-base sm:text-lg font-extrabold mb-1.5">Street View Unavailable Here</h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mb-5 leading-relaxed">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm shadow-xl transition flex items-center gap-2"
          >
            <Compass className="w-4 h-4" />
            <span>Return to 3D Photorealistic Map</span>
          </button>
        </div>
      )}

      {/* Street View Entrance HUD (Bottom-Left, Clear of Top Nav Bar) */}
      {!isLoading && !errorMessage && (
        <div className="absolute bottom-4 left-3 right-3 sm:left-4 sm:right-auto z-30 pointer-events-none flex flex-wrap items-end justify-between gap-2 max-w-xl">
          <div className="pointer-events-auto p-3 rounded-2xl bg-slate-950/88 backdrop-blur-md border border-amber-500/40 text-white shadow-2xl space-y-2 max-w-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-extrabold uppercase tracking-wider">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>360° Ground Street View</span>
              </div>
              <span className="text-[10px] font-mono text-slate-300 tabular-nums">
                {Math.round(panoMetadata.heading)}° POV
              </span>
            </div>

            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{propertyTitle}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 truncate">
                <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{panoMetadata.description || propertyAddress}</span>
              </div>
              <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-400 tabular-nums">
                <span>
                  Entrance: {lat.toFixed(5)}, {lng.toFixed(5)}
                </span>
                {panoMetadata.imageDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-2.5 h-2.5" />
                    <span>{panoMetadata.imageDate}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleRecenterOnEntrance}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1.5 transition"
                title="Snap 360° view back to property entrance coordinates"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Face Entrance</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to 3D Map</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
