import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CandidateHome, BuyerPreferences } from '../types.ts';
import type { RelocationAdvisorPort } from '../ports/relocationAdvisorPort.ts';
import { buildWalkabilityRadiusBoundary } from '../utils/walkabilityBoundary.ts';
import { buildTrafficDensityPoints, type HubFocus } from '../utils/commuteTraffic.ts';
import { fitProjection, type GeoPoint } from '../utils/commuteProjection.ts';
import { useCommuteNarration } from '../utils/useCommuteNarration.ts';
import { sovereignShellPalette, type ShellLayerStyle } from '../utils/sovereignPalette.ts';
import { ShellIcon } from '../utils/sovereignIcons.tsx';
import { getSovereignMapsAttribution, OSM_COPYRIGHT_URL } from '../utils/sovereignMapsLoader.ts';

/**
 * Sovereign commute map overlay: deterministic offline SVG schematic of the
 * candidate home, commute hubs, traffic density corridors, and the 15-minute
 * walkability polygon (with sovereign vertex editing). Replaces the former
 * vendor map canvas / WebGL heatmap / vendor draw adapter stack. Zero Google
 * SDK symbols, zero API keys; narration stays behind RelocationAdvisorPort.
 */

export interface SwipeCommuteMapOverlayProps {
  home: CandidateHome;
  preferences: BuyerPreferences;
  /** @deprecated Kept for API compatibility; sovereign maps require no key. */
  apiKey?: string;
  isOpen: boolean;
  onToggle: () => void;
  isWalkabilityZoneVisible?: boolean;
  onToggleWalkabilityZone?: () => void;
  advisorPort?: Pick<RelocationAdvisorPort, 'narrateCommuteImpact'>;
}

const VIEW_W = 320;
const VIEW_H = 190;

interface PlotPin extends GeoPoint {
  id: string;
  label: string;
  shortCode: string;
  colorKey: 'homePin' | 'hub1Pin' | 'hub2Pin' | 'currentPin';
}

function isValidPoint(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
}

function buildPlotPins(home: CandidateHome, preferences: BuyerPreferences): PlotPin[] {
  const pins: PlotPin[] = [
    { id: 'home', label: home.neighborhood || 'Candidate Home', shortCode: 'H', lat: home.lat, lng: home.lng, colorKey: 'homePin' },
  ];
  if (isValidPoint(preferences.partner1Work.lat, preferences.partner1Work.lng)) {
    pins.push({ id: 'p1', label: preferences.partner1Work.name || 'Partner 1 Hub', shortCode: '1', lat: preferences.partner1Work.lat, lng: preferences.partner1Work.lng, colorKey: 'hub1Pin' });
  }
  if (isValidPoint(preferences.partner2Work.lat, preferences.partner2Work.lng)) {
    pins.push({ id: 'p2', label: preferences.partner2Work.name || 'Partner 2 Hub', shortCode: '2', lat: preferences.partner2Work.lat, lng: preferences.partner2Work.lng, colorKey: 'hub2Pin' });
  }
  const current = preferences.currentHome;
  if (isValidPoint(current.lat, current.lng) && (Math.abs(current.lat - home.lat) > 0.0005 || Math.abs(current.lng - home.lng) > 0.0005)) {
    pins.push({ id: 'current', label: current.neighborhood || 'Current Home', shortCode: 'C', lat: current.lat, lng: current.lng, colorKey: 'currentPin' });
  }
  return pins;
}

export const SwipeCommuteMapOverlay: React.FC<SwipeCommuteMapOverlayProps> = ({
  home, preferences, isOpen, onToggle,
  isWalkabilityZoneVisible = false, onToggleWalkabilityZone, advisorPort,
}) => {
  const [hubFocus, setHubFocus] = useState<HubFocus>('both');
  const [isHeatmapVisible, setIsHeatmapVisible] = useState(true);
  const [layerStyle, setLayerStyle] = useState<ShellLayerStyle>('roadmap');
  const [isDrawEditing, setIsDrawEditing] = useState(false);
  const [editedZone, setEditedZone] = useState<GeoPoint[] | null>(null);
  const vertexDragRef = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const p = sovereignShellPalette(layerStyle);
  const walkabilityBoundary = useMemo(
    () => home['walkability-radius'] ?? buildWalkabilityRadiusBoundary(home),
    [home]
  );
  const zonePoints = editedZone ?? walkabilityBoundary.polygonCoordinates;

  useEffect(() => {
    setEditedZone(null);
    setIsDrawEditing(false);
  }, [walkabilityBoundary.id]);

  const { points: trafficPoints, trafficLevel } = useMemo(
    () => buildTrafficDensityPoints(home, preferences, hubFocus),
    [home, preferences, hubFocus]
  );
  const overallTrafficLevel = useMemo(
    () => buildTrafficDensityPoints(home, preferences, 'both').trafficLevel,
    [home, preferences]
  );
  const narration = useCommuteNarration({ isOpen, home, preferences, trafficLevel: overallTrafficLevel, advisorPort });

  const pins = useMemo(() => buildPlotPins(home, preferences), [home, preferences]);
  const projection = useMemo(
    () => fitProjection([...pins, ...zonePoints], VIEW_W, VIEW_H, 26),
    [pins, zonePoints]
  );
  const homePin = pins.find((pin) => pin.id === 'home');
  const visibleHubs = pins.filter(
    (pin) => (hubFocus === 'both' && (pin.id === 'p1' || pin.id === 'p2')) || pin.id === hubFocus
  );

  const handleVertexDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    const idx = vertexDragRef.current;
    if (idx === null || !svgRef.current) return;
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H;
    const coords = projection.unproject(x, y);
    setEditedZone((prev) => {
      const base = prev ?? walkabilityBoundary.polygonCoordinates;
      return base.map((pt, i) => (i === idx ? coords : pt));
    });
  };

  const deltaMins = home.dualCommute.comparisonVsCurrentMins;
  const isFaster = deltaMins <= 0;
  const gradientId = `sov-heat-${home.id}`;

  const chipStyle = (active: boolean, activeColor: string): React.CSSProperties => ({
    minHeight: 32, padding: '4px 9px', fontSize: 11, fontWeight: 600,
    display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer',
    borderRadius: 'var(--m3e-shape-sm, 8px)', whiteSpace: 'nowrap',
    border: `1px solid ${active ? activeColor : p.border}`,
    background: active ? `color-mix(in srgb, ${activeColor} 15%, transparent)` : p.surfaceSubtle,
    color: active ? activeColor : p.textSecondary,
  });

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 16, zIndex: 40, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10, pointerEvents: 'none', colorScheme: 'light dark' }}>
      {isOpen && (
        <section
          id="swipe-commute-map-overlay"
          aria-label={`Location and traffic heatmap for ${home.title} relative to commute hubs`}
          style={{ pointerEvents: 'auto', width: 'min(375px, calc(100vw - 2rem))', background: p.surface, color: p.textPrimary, border: `1px solid ${p.border}`, borderRadius: 'var(--m3e-shape-md, 16px)', overflow: 'hidden', boxShadow: `0 16px 40px color-mix(in srgb, ${p.textPrimary} 30%, transparent)` }}
        >
          <div style={{ padding: '12px 14px', borderBottom: `1px solid ${p.border}`, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{home.neighborhood} · Commute Map</div>
                <div style={{ fontSize: 11, color: p.textSecondary, marginTop: 2 }}>
                  Home (H) · Hub 1 · Hub 2 · sovereign offline schematic
                </div>
              </div>
              <button type="button" onClick={onToggle} aria-label="Close commute map overlay" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', color: p.textSecondary, cursor: 'pointer' }}>
                <ShellIcon name="x" size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between' }}>
              <div role="group" aria-label="Select work hub traffic corridor" style={{ display: 'inline-flex', gap: 2, padding: 2, border: `1px solid ${p.border}`, borderRadius: 'var(--m3e-shape-sm, 8px)' }}>
                {([{ id: 'both', label: 'All' }, { id: 'p1', label: 'Hub 1' }, { id: 'p2', label: 'Hub 2' }] as const).map((opt) => (
                  <button key={opt.id} type="button" onClick={() => setHubFocus(opt.id)} aria-pressed={hubFocus === opt.id} style={{ ...chipStyle(hubFocus === opt.id, p.accent), border: 'none', minHeight: 28 }}>
                    {opt.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {onToggleWalkabilityZone && (
                  <button type="button" onClick={onToggleWalkabilityZone} aria-pressed={isWalkabilityZoneVisible} title="Toggle 15-minute walkability radius polygon overlay" style={chipStyle(isWalkabilityZoneVisible, p.walkZone)}>
                    <ShellIcon name="walk" size={13} />
                    <span>15m Walk</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLayerStyle((prev) => (prev === 'roadmap' ? 'satellite' : prev === 'satellite' ? 'terrain' : 'roadmap'))}
                  aria-pressed={layerStyle !== 'roadmap'}
                  title="Cycle basemap palette: Standard, Satellite tint, Topographic terrain tint"
                  style={chipStyle(layerStyle !== 'roadmap', layerStyle === 'terrain' ? p.accent : p.gold)}
                >
                  <ShellIcon name="mountain" size={13} />
                  <span>{layerStyle === 'terrain' ? 'Terrain' : layerStyle === 'satellite' ? 'Satellite' : 'Map'}</span>
                </button>
                <button type="button" onClick={() => setIsHeatmapVisible((prev) => !prev)} aria-pressed={isHeatmapVisible} style={chipStyle(isHeatmapVisible, p.heatHigh)}>
                  <ShellIcon name="flame" size={13} />
                  <span>Heat</span>
                </button>
              </div>
            </div>

            {isWalkabilityZoneVisible && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', padding: '6px 10px', fontSize: 11, borderRadius: 'var(--m3e-shape-sm, 10px)', background: `color-mix(in srgb, ${p.walkZone} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${p.walkZone} 25%, transparent)` }}>
                <span>
                  <strong style={{ color: p.walkZone }}>15-Min Walk Zone</strong>{' '}
                  <span style={{ color: p.textSecondary }}>~{(walkabilityBoundary.radiusMeters / 1000).toFixed(2)} km · {walkabilityBoundary.areaSqKm} km²</span>
                </span>
                <span style={{ display: 'inline-flex', gap: 4 }}>
                  <button type="button" onClick={() => setIsDrawEditing((prev) => !prev)} aria-pressed={isDrawEditing} title="Reshape walkability polygon vertices interactively" style={chipStyle(isDrawEditing, p.walkZone)}>
                    <ShellIcon name="pencil" size={11} />
                    <span>{isDrawEditing ? 'Done' : 'Edit Zone'}</span>
                  </button>
                  {isDrawEditing && (
                    <button type="button" aria-label="Reset walkability boundary" title="Reset walkability boundary to original 15-min polygon" onClick={() => { setEditedZone(null); setIsDrawEditing(false); }} style={chipStyle(false, p.walkZone)}>
                      <ShellIcon name="rotate" size={11} />
                    </button>
                  )}
                </span>
              </div>
            )}
          </div>

          <div style={{ position: 'relative', width: '100%', height: 215, background: p.basemapBg }}>
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              role="img"
              aria-label="Schematic relative map of candidate home, commute hubs, and traffic density"
              style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
              onPointerMove={handleVertexDrag}
              onPointerUp={() => { vertexDragRef.current = null; }}
              onPointerLeave={() => { vertexDragRef.current = null; }}
            >
              <defs>
                <pattern id={`sov-grid-${home.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke={p.gridLine} strokeWidth="0.75" />
                </pattern>
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={p.heatLow} stopOpacity="0.45" />
                  <stop offset="50%" stopColor={p.heatMid} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={p.heatHigh} stopOpacity="0.65" />
                </linearGradient>
              </defs>
              <rect width={VIEW_W} height={VIEW_H} fill={`url(#sov-grid-${home.id})`} />

              {isHeatmapVisible && trafficPoints.map((pt, i) => {
                const pos = projection.project(pt);
                const color = pt.weight >= 1.4 ? p.heatHigh : pt.weight >= 0.8 ? p.heatMid : p.heatLow;
                return <circle key={`heat-${i}`} cx={pos.x} cy={pos.y} r={2 + pt.weight * 3} fill={color} fillOpacity={0.22} />;
              })}

              {homePin && visibleHubs.map((hub) => {
                const a = projection.project(homePin);
                const b = projection.project(hub);
                return (
                  <g key={`corridor-${hub.id}`}>
                    {isHeatmapVisible && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={`url(#${gradientId})`} strokeWidth={14} strokeLinecap="round" />}
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={p[hub.colorKey]} strokeWidth={2} strokeDasharray="5 4" strokeOpacity={0.9} />
                  </g>
                );
              })}

              {isWalkabilityZoneVisible && (
                <g>
                  <polygon
                    data-testid="walk-zone-polygon"
                    points={zonePoints.map((pt) => { const pos = projection.project(pt); return `${pos.x.toFixed(1)},${pos.y.toFixed(1)}`; }).join(' ')}
                    fill={p.walkZone} fillOpacity={0.2} stroke={p.walkZone} strokeWidth={2} strokeDasharray="4 2"
                  />
                  {isDrawEditing && zonePoints.map((pt, idx) => {
                    const pos = projection.project(pt);
                    return (
                      <circle
                        key={`vertex-${idx}`}
                        cx={pos.x} cy={pos.y} r={4.5}
                        fill={p.surface} stroke={p.walkZone} strokeWidth={2}
                        style={{ cursor: 'grab' }}
                        onPointerDown={(e) => { e.stopPropagation(); vertexDragRef.current = idx; }}
                      />
                    );
                  })}
                </g>
              )}

              {pins.map((pin) => {
                const pos = projection.project(pin);
                return (
                  <g key={pin.id} transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}>
                    <title>{pin.label}</title>
                    <circle r={pin.id === 'home' ? 11 : 9} fill={p[pin.colorKey]} stroke={p.surface} strokeWidth={2} />
                    <text textAnchor="middle" dy="0.35em" fill={p.accentFg} fontSize={10} fontWeight={700}>{pin.shortCode}</text>
                  </g>
                );
              })}
            </svg>

            {isHeatmapVisible && (
              <div style={{ position: 'absolute', bottom: 22, left: 10, padding: '5px 9px', fontSize: 10, background: p.surface, border: `1px solid ${p.border}`, borderRadius: 'var(--m3e-shape-sm, 8px)', pointerEvents: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 600 }}>
                  <span>Avg Traffic Density</span>
                  <span style={{ color: p.textSecondary }}>{trafficLevel}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: p.textSecondary, marginTop: 2 }}>
                  <span>Low</span>
                  <span style={{ width: 80, height: 6, borderRadius: 999, background: `linear-gradient(to right, ${p.heatLow}, ${p.heatMid}, ${p.heatHigh})` }} />
                  <span>High</span>
                </div>
              </div>
            )}

            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'flex-end', padding: '2px 8px', fontSize: 9, color: p.textSecondary, background: `color-mix(in srgb, ${p.surface} 82%, transparent)` }}>
              <a href={OSM_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                {getSovereignMapsAttribution()}
              </a>
            </div>
          </div>

          <div style={{ padding: '10px 14px', borderTop: `1px solid ${p.border}`, display: 'flex', gap: 10, alignItems: 'flex-start', background: `color-mix(in srgb, ${p.gold} 8%, transparent)` }}>
            <button
              type="button"
              onClick={narration.togglePlayback}
              disabled={narration.isNarrationLoading || (!narration.hasAudio && !narration.isPlayingAudio)}
              aria-label={narration.isPlayingAudio ? 'Stop commute audio narration' : 'Play commute audio narration'}
              style={{ width: 44, height: 44, borderRadius: 'var(--m3e-shape-sm, 12px)', border: 'none', background: p.gold, color: p.surface, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
            >
              <ShellIcon name={narration.isNarrationLoading ? 'loader' : narration.isPlayingAudio ? 'stop' : 'play'} size={15} className={narration.isNarrationLoading ? 'pc-sovshell-spin' : undefined} filled />
            </button>
            <div style={{ flex: 1, minWidth: 0, fontSize: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong>Commute Audio Briefing</strong>
                <button type="button" onClick={narration.toggleMute} aria-label={narration.isMuted ? 'Unmute auto-play narration' : 'Mute auto-play narration'} style={{ background: 'transparent', border: 'none', color: p.textSecondary, cursor: 'pointer', padding: 4 }}>
                  <ShellIcon name={narration.isMuted ? 'volumeX' : 'volume'} size={14} />
                </button>
              </div>
              {narration.isNarrationLoading ? (
                <p style={{ color: p.textSecondary, margin: '2px 0 0' }}>Generating audio briefing for {home.neighborhood}...</p>
              ) : narration.narrationError ? (
                <p style={{ color: p.danger, margin: '2px 0 0', display: 'flex', gap: 4, alignItems: 'center' }}>
                  <ShellIcon name="alert" size={12} />
                  <span>{narration.narrationError}</span>
                </p>
              ) : narration.narrationScript ? (
                <p style={{ color: p.textSecondary, margin: '2px 0 0' }}>
                  {narration.narrationScript}
                  {narration.autoplayBlocked && !narration.isPlayingAudio && <strong style={{ color: p.gold }}> Tap play to listen.</strong>}
                </p>
              ) : (
                <p style={{ color: p.textSecondary, margin: '2px 0 0' }}>Audio briefing ready for {home.neighborhood}.</p>
              )}
            </div>
          </div>

          <div style={{ padding: '12px 14px', borderTop: `1px solid ${p.border}`, display: 'grid', gap: 8, fontSize: 12, background: p.surfaceSubtle }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {([['partner1', preferences.partner1Work.name, p.hub1Pin], ['partner2', preferences.partner2Work.name, p.hub2Pin]] as const).map(([key, name, color]) => (
                <div key={key} style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: p.textSecondary }}>
                    <ShellIcon name="briefcase" size={12} style={{ color }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                  </div>
                  <div style={{ fontWeight: 600, marginTop: 2 }}>
                    {home.dualCommute[key].durationMins} min · {home.dualCommute[key].distanceKm.toFixed(1)} km
                  </div>
                </div>
              ))}
            </div>
            <div style={{ paddingTop: 8, borderTop: `1px solid ${p.border}`, display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: p.textSecondary, minWidth: 0 }}>
                <ShellIcon name="home" size={12} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>vs. {preferences.currentHome.neighborhood || 'current home'}</span>
              </span>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: isFaster ? p.success : p.gold, flexShrink: 0 }}>
                <ShellIcon name={isFaster ? 'trendDown' : 'trendUp'} size={13} />
                {deltaMins < 0 ? `Saves ${Math.abs(deltaMins)}m/day` : deltaMins === 0 ? 'Same daily commute' : `+${deltaMins}m/day`}
              </strong>
            </div>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="swipe-commute-map-overlay"
        aria-label={isOpen ? 'Hide commute map overlay (M)' : 'Show commute map overlay (M)'}
        title={isOpen ? 'Hide commute map overlay (M)' : 'Show commute map overlay (M)'}
        style={{ pointerEvents: 'auto', minHeight: 44, padding: '10px 16px', borderRadius: 999, fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', border: `1px solid ${isOpen ? p.gold : p.border}`, background: isOpen ? p.gold : p.surface, color: isOpen ? p.surface : p.textPrimary, boxShadow: `0 8px 24px color-mix(in srgb, ${p.textPrimary} 25%, transparent)` }}
      >
        <ShellIcon name={isOpen ? 'x' : 'map'} size={15} />
        <span>{isOpen ? 'Close Map' : 'Commute Map'}</span>
        {!isOpen && <ShellIcon name="navigation" size={12} style={{ color: p.textMuted }} />}
      </button>
      <style>{'.pc-sovshell-spin { animation: pc-sovshell-spin 1s linear infinite; } @keyframes pc-sovshell-spin { to { transform: rotate(360deg); } } @media (prefers-reduced-motion: reduce) { .pc-sovshell-spin { animation: none; } }'}</style>
    </div>
  );
};
