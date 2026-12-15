import React from 'react';
import type { DistanceUnit, StoreBranch } from './types.ts';
import type { ScreenEdgeIndicator, TravelModeOption } from './distance.ts';
import { formatDistance, formatPreciseDistance } from './distance.ts';
import type { RouteOverlayResult } from './routeDistance.ts';
import { formatArrivalTime } from './routeDistance.ts';
import type { CityWeatherSummary, WeatherIconType } from './weather.ts';
import type { LiveRouteProgress } from './routeProgress.ts';
import type { SovereignMapPalette } from './mapTheme.ts';
import { MapIcon, type MapIconName } from './mapIcons.tsx';

/**
 * Presentational HUD overlays for the Sovereign Interactive Map: route
 * summary card, selected-store action bar, weather pill, fit controls, and
 * off-screen compass buttons. All styling flows through theme tokens.
 */

const WEATHER_ICONS: Record<WeatherIconType, MapIconName> = {
  sun: 'sun',
  moon: 'moon',
  'cloud-sun': 'cloudSun',
  cloud: 'cloud',
  fog: 'fog',
  rain: 'rain',
  storm: 'storm',
  snow: 'snow',
};

const cardStyle = (p: SovereignMapPalette): React.CSSProperties => ({
  background: p.surface,
  color: p.textPrimary,
  border: `1px solid ${p.border}`,
  borderRadius: 'var(--m3e-shape-md, 16px)',
  boxShadow: `0 10px 30px color-mix(in srgb, ${p.textPrimary} 24%, transparent)`,
});

const btnStyle = (p: SovereignMapPalette, primary = false): React.CSSProperties => ({
  minHeight: 44,
  padding: '8px 14px',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 12,
  fontWeight: 600,
  borderRadius: 'var(--m3e-shape-sm, 10px)',
  border: primary ? 'none' : `1px solid ${p.border}`,
  background: primary ? p.accent : 'transparent',
  color: primary ? p.accentFg : p.textPrimary,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
});

export interface RouteHudProps {
  routeStore: StoreBranch;
  searchLabel: string;
  routeTravelMode: TravelModeOption;
  onChangeRouteTravelMode?: (mode: TravelModeOption) => void;
  onClearRoute?: () => void;
  onOpenStoreDetails: (store: StoreBranch) => void;
  isLoading: boolean;
  error: string | null;
  routeData: RouteOverlayResult | null;
  liveProgress: LiveRouteProgress | null;
  distanceUnit: DistanceUnit;
  geoHref: string;
  palette: SovereignMapPalette;
}

const MODES: Array<{ id: TravelModeOption; label: string; icon: MapIconName }> = [
  { id: 'driving', label: 'Drive', icon: 'car' },
  { id: 'walking', label: 'Walk', icon: 'walk' },
  { id: 'transit', label: 'Transit', icon: 'train' },
];

export function RouteHud(props: RouteHudProps): React.ReactElement {
  const { routeStore, searchLabel, routeTravelMode, palette: p, routeData, liveProgress } = props;
  return (
    <div
      data-testid="route-hud"
      style={{
        position: 'absolute', bottom: 34, left: '50%', transform: 'translateX(-50%)',
        zIndex: 25, width: 'calc(100% - 2rem)', maxWidth: 560, padding: 14,
        display: 'grid', gap: 10, ...cardStyle(p),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            Directions to {routeStore.title}
          </div>
          <div style={{ fontSize: 11, color: p.textSecondary }}>
            From {searchLabel || 'Your Current Location'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {props.onChangeRouteTravelMode && (
            <div role="group" aria-label="Route polyline travel mode" style={{ display: 'inline-flex', gap: 2, padding: 2, border: `1px solid ${p.border}`, borderRadius: 'var(--m3e-shape-sm, 10px)' }}>
              {MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={routeTravelMode === mode.id}
                  title={`${mode.label} route`}
                  onClick={() => props.onChangeRouteTravelMode?.(mode.id)}
                  style={{
                    ...btnStyle(p, routeTravelMode === mode.id),
                    minHeight: 36, padding: '6px 10px', fontSize: 11,
                  }}
                >
                  <MapIcon name={mode.icon} size={14} />
                  <span>{mode.label}</span>
                </button>
              ))}
            </div>
          )}
          {props.onClearRoute && (
            <button type="button" aria-label="Clear route overlay" title="Clear route overlay" onClick={props.onClearRoute} style={{ ...btnStyle(p), minHeight: 44, padding: 8 }}>
              <MapIcon name="x" size={16} />
            </button>
          )}
        </div>
      </div>

      {props.isLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600, color: p.accent }}>
          <MapIcon name="loader" size={14} className="pc-sovmap-spin" />
          <span>Calculating {routeTravelMode} route path...</span>
        </div>
      ) : props.error ? (
        <span style={{ fontSize: 12, color: p.danger }}>{props.error}</span>
      ) : routeData ? (
        <div style={{ display: 'grid', gap: 8 }}>
          {liveProgress && (
            <div aria-live="polite" style={{ display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
                <span style={{ fontWeight: 700, color: liveProgress.hasArrived ? p.success : p.accent }}>
                  {liveProgress.hasArrived
                    ? 'Arrived at destination'
                    : `${liveProgress.remainingMinutes} min remaining · ETA ${formatArrivalTime(liveProgress.remainingMinutes)}`}
                </span>
                <span style={{ color: p.textSecondary, fontWeight: 600 }}>
                  {liveProgress.hasArrived
                    ? '100% complete'
                    : `${formatPreciseDistance(liveProgress.remainingDistanceKm, props.distanceUnit)} left · ${liveProgress.progressPercent}%`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Route travel progress"
                aria-valuenow={liveProgress.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{ height: 8, borderRadius: 999, background: p.accentSoft, overflow: 'hidden' }}
              >
                <div style={{ height: '100%', width: `${Math.max(liveProgress.hasArrived ? 100 : 4, liveProgress.progressPercent)}%`, background: liveProgress.hasArrived ? p.success : p.accent, borderRadius: 999, transition: 'width 0.4s ease' }} />
              </div>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
            <strong>Total: {routeData.durationMinutes} min</strong>
            <span aria-hidden="true" style={{ color: p.textMuted }}>·</span>
            <strong style={{ color: p.accent }}>{formatPreciseDistance(routeData.distanceKm, props.distanceUnit)}</strong>
            {routeTravelMode === 'driving' && routeData.trafficCondition !== 'unavailable' && (
              <>
                <span aria-hidden="true" style={{ color: p.textMuted }}>·</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: routeData.trafficCondition === 'heavy' ? p.danger : routeData.trafficCondition === 'moderate' ? p.gold : p.success }}>
                  <MapIcon name="activity" size={12} />
                  {routeData.trafficCondition === 'heavy' ? 'Heavy traffic' : routeData.trafficCondition === 'moderate' ? 'Moderate traffic' : 'Light traffic'}
                </span>
              </>
            )}
            <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 6 }}>
              <button type="button" onClick={() => props.onOpenStoreDetails(routeStore)} style={btnStyle(p)}>
                <MapIcon name="info" size={14} />
                <span>Details</span>
              </button>
              <a
                href={props.geoHref}
                title="Open destination in your default map app (geo: URI)"
                style={{ ...btnStyle(p, true), textDecoration: 'none' }}
              >
                <MapIcon name="navigation" size={13} />
                <span>Geo Link</span>
                <MapIcon name="external" size={12} />
              </a>
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export interface SelectedStoreBarProps {
  store: StoreBranch;
  isLocating: boolean;
  routeTravelMode: TravelModeOption;
  onShowRouteOnMap: (store: StoreBranch, mode?: TravelModeOption) => void;
  onOpenStoreDetails: (store: StoreBranch) => void;
  onDeselectStore?: () => void;
  palette: SovereignMapPalette;
}

export function SelectedStoreBar(props: SelectedStoreBarProps): React.ReactElement {
  const { store, palette: p } = props;
  return (
    <div
      data-testid="selected-store-bar"
      style={{
        position: 'absolute', bottom: 34, left: '50%', transform: 'translateX(-50%)',
        zIndex: 24, maxWidth: 'calc(100% - 2rem)', padding: '8px 14px',
        display: 'flex', alignItems: 'center', gap: 12, ...cardStyle(p),
        borderRadius: 'var(--m3e-shape-full, 999px)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
          {store.title}
        </div>
        <div style={{ fontSize: 11, color: p.textSecondary }}>{store.city}, {store.state}</div>
      </div>
      <button
        type="button"
        disabled={props.isLocating}
        onClick={() => props.onShowRouteOnMap(store, props.routeTravelMode)}
        title="Draw directions polyline from your location to this store on the map"
        style={{ ...btnStyle(p, true), opacity: props.isLocating ? 0.6 : 1 }}
      >
        <MapIcon name="route" size={14} />
        <span>{props.isLocating ? 'Locating...' : 'Get Directions'}</span>
      </button>
      <button type="button" onClick={() => props.onOpenStoreDetails(store)} style={btnStyle(p)}>
        Details
      </button>
      {props.onDeselectStore && (
        <button type="button" aria-label="Dismiss selected store bar" title="Dismiss selected store bar" onClick={props.onDeselectStore} style={{ ...btnStyle(p), padding: 8 }}>
          <MapIcon name="x" size={15} />
        </button>
      )}
    </div>
  );
}

export interface WeatherPillProps {
  city: string;
  weather: CityWeatherSummary | null;
  isLoading: boolean;
  palette: SovereignMapPalette;
}

export function WeatherPill({ city, weather, isLoading, palette: p }: WeatherPillProps): React.ReactElement {
  const label = weather
    ? `Current weather in ${city}: ${weather.temperatureC} degrees Celsius, ${weather.conditionLabel}`
    : `Loading weather for ${city}`;
  return (
    <div
      role="status"
      aria-label={label}
      title={weather ? `${weather.temperatureC}\u00b0C · ${weather.conditionLabel} in ${city}` : `Fetching weather for ${city}`}
      style={{
        position: 'absolute', top: 10, right: 10, zIndex: 22,
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '6px 12px', fontSize: 12, fontWeight: 600, ...cardStyle(p),
        borderRadius: 'var(--m3e-shape-full, 999px)', boxShadow: 'none',
      }}
    >
      {isLoading && !weather ? (
        <>
          <MapIcon name="loader" size={13} className="pc-sovmap-spin" style={{ color: p.gold }} />
          <span style={{ color: p.textSecondary }}>{city}</span>
        </>
      ) : weather ? (
        <>
          <MapIcon name={WEATHER_ICONS[weather.iconType]} size={14} style={{ color: p.gold }} />
          <strong>{weather.temperatureC}{'\u00b0'}C</strong>
          <span aria-hidden="true" style={{ color: p.textMuted }}>·</span>
          <span style={{ color: p.textSecondary, maxWidth: 115, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{city}</span>
        </>
      ) : null}
    </div>
  );
}

export interface FitControlsProps {
  onFitAll: () => void;
  favorites: { count: number; onFit: () => void } | null;
  palette: SovereignMapPalette;
}

export function FitControls({ onFitAll, favorites, palette: p }: FitControlsProps): React.ReactElement {
  return (
    <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 22, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button type="button" onClick={onFitAll} aria-label="Fit map to show all store branches" title="Fit map to show all store branches" style={btnStyle(p)}>
        <MapIcon name="maximize" size={14} style={{ color: p.accent }} />
        <span>Fit All</span>
      </button>
      {favorites && (favorites.count > 0 ? (
        <button
          type="button"
          onClick={favorites.onFit}
          aria-label={`Favorites overlay active: ${favorites.count} favorite pins shown. Click to fit map to favorites`}
          style={{ ...btnStyle(p, true), background: p.favorite }}
        >
          <MapIcon name="heart" size={14} filled />
          <span>{favorites.count} Favorite{favorites.count !== 1 ? 's' : ''} Pinned</span>
        </button>
      ) : (
        <div role="status" style={{ ...btnStyle(p), cursor: 'default', color: p.favorite }}>
          <MapIcon name="heart" size={14} />
          <span>No favorite stores saved yet</span>
        </div>
      ))}
    </div>
  );
}

export interface CompassButtonProps {
  indicator: ScreenEdgeIndicator;
  distanceLabel: string | null;
  targetLabel: string;
  ariaLabel: string;
  onClick: () => void;
  palette: SovereignMapPalette;
}

export function CompassButton({ indicator, distanceLabel, targetLabel, ariaLabel, onClick, palette: p }: CompassButtonProps): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={`${targetLabel}${distanceLabel ? ` · ${distanceLabel}` : ''} · Click to center map`}
      style={{
        position: 'absolute', zIndex: 23, width: 44, height: 44,
        left: indicator.edgeX, top: indicator.edgeY, transform: 'translate(-50%, -50%)',
        borderRadius: '50%', border: `2px solid ${p.surface}`,
        background: p.accent, color: p.accentFg, cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: `0 4px 14px color-mix(in srgb, ${p.textPrimary} 35%, transparent)`,
      }}
    >
      <MapIcon name="arrowUp" size={18} strokeWidth={3} style={{ transform: `rotate(${Math.round(indicator.screenAngle)}deg)` }} />
    </button>
  );
}

export function formatCompassDistance(distanceKm: number | null, unit: DistanceUnit): string | null {
  return distanceKm !== null ? formatDistance(distanceKm, unit) : null;
}
