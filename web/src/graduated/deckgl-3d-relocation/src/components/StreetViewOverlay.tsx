import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ShellIcon } from '../utils/sovereignIcons.tsx';
import { sovereignShellPalette } from '../utils/sovereignPalette.ts';
import { getSovereignMapsAttribution, OSM_COPYRIGHT_URL } from '../utils/sovereignMapsLoader.ts';
import { seededUnit } from '../utils/commuteTraffic.ts';

/**
 * Sovereign ground-level entrance preview. Replaces the former vendor
 * panorama SDK with a deterministic offline SVG street scene seeded by the
 * entrance coordinates: drag (or arrow keys) to look around, "Face Entrance"
 * snaps back to the computed entrance bearing. Zero Google SDK symbols, zero
 * API keys, zero external imagery.
 */

export interface StreetViewOverlayProps {
  isOpen: boolean;
  lat: number;
  lng: number;
  propertyTitle: string;
  propertyAddress: string;
  /** @deprecated Kept for API compatibility; sovereign preview requires no key. */
  apiKey?: string;
  onClose: () => void;
}

/**
 * Computes initial compass bearing (0-360 deg) from the camera position
 * directly toward the property's entrance coordinates so the scene faces the facade.
 */
export function computeEntranceHeading(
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
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

interface FacadeBlock {
  x: number;
  width: number;
  height: number;
  windows: number;
}

function buildFacadeBlocks(seed: number): FacadeBlock[] {
  const blocks: FacadeBlock[] = [];
  let x = -80;
  for (let i = 0; i < 12; i++) {
    const width = 60 + Math.round(seededUnit(seed + i * 7) * 70);
    const height = 90 + Math.round(seededUnit(seed + i * 13) * 110);
    blocks.push({ x, width, height, windows: 2 + Math.floor(seededUnit(seed + i * 17) * 4) });
    x += width + 8;
  }
  return blocks;
}

export const StreetViewOverlay: React.FC<StreetViewOverlayProps> = ({
  isOpen, lat, lng, propertyTitle, propertyAddress, onClose,
}) => {
  const p = sovereignShellPalette('roadmap');
  // Camera sits slightly south-west of the entrance so the bearing is meaningful.
  const entranceHeading = useMemo(
    () => computeEntranceHeading(lat - 0.0004, lng - 0.0004, lat, lng),
    [lat, lng]
  );
  const [heading, setHeading] = useState(entranceHeading);
  const dragRef = useRef<{ x: number; heading: number } | null>(null);
  const seed = Math.abs(Math.round((lat * 1000 + lng * 1000) * 13));
  const blocks = useMemo(() => buildFacadeBlocks(seed), [seed]);

  const facingOffset = (((heading - entranceHeading) % 360) + 360) % 360;
  const sceneShift = -((facingOffset > 180 ? facingOffset - 360 : facingOffset) * 3.2);
  const facingEntrance = Math.abs(facingOffset) < 8 || Math.abs(facingOffset - 360) < 8;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!Number.isFinite(e.clientX)) return;
    dragRef.current = { x: e.clientX, heading };
    if (typeof e.currentTarget.setPointerCapture === 'function') e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || !Number.isFinite(e.clientX)) return;
    setHeading((((drag.heading + (e.clientX - drag.x) * 0.35) % 360) + 360) % 360);
  };
  const handlePointerUp = () => {
    dragRef.current = null;
  };
  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setHeading((h) => (h - 10 + 360) % 360); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setHeading((h) => (h + 10) % 360); }
    if (e.key === 'Escape') onClose();
  };
  const faceEntrance = useCallback(() => setHeading(entranceHeading), [entranceHeading]);

  if (!isOpen) return null;

  return (
    <div
      role="region"
      aria-label={`Ground-level entrance preview of ${propertyTitle}`}
      data-testid="street-view-overlay"
      style={{ position: 'absolute', inset: 0, zIndex: 25, display: 'flex', flexDirection: 'column', background: p.surfaceSubtle, color: p.textPrimary, colorScheme: 'light dark' }}
    >
      <svg
        viewBox="0 0 640 360"
        role="img"
        aria-label={`Deterministic street scene facing ${Math.round(heading)} degrees toward ${propertyTitle}`}
        tabIndex={0}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'grab', outline: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        <defs>
          <linearGradient id="sov-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={`color-mix(in srgb, ${p.accent} 22%, ${p.surface})`} />
            <stop offset="100%" stopColor={p.surface} />
          </linearGradient>
        </defs>
        <rect width="640" height="220" fill="url(#sov-sky)" />
        <rect y="220" width="640" height="140" fill={`color-mix(in srgb, ${p.textPrimary} 12%, ${p.surfaceSubtle})`} />

        <g transform={`translate(${sceneShift.toFixed(1)}, 0)`}>
          {blocks.map((block, i) => (
            <g key={`facade-${i}`}>
              <rect x={block.x} y={220 - block.height} width={block.width} height={block.height} fill={`color-mix(in srgb, ${p.textPrimary} ${18 + (i % 3) * 8}%, ${p.surface})`} stroke={p.border} strokeWidth={1} />
              {Array.from({ length: block.windows }).map((_, w) => (
                <rect key={`win-${w}`} x={block.x + 10 + w * 18} y={220 - block.height + 16} width={10} height={14} fill={`color-mix(in srgb, ${p.accent} 30%, ${p.surface})`} />
              ))}
            </g>
          ))}
          {/* Entrance facade highlighted at the center of the scene */}
          <g transform="translate(280, 0)">
            <rect x="0" y="100" width="80" height="120" fill={`color-mix(in srgb, ${p.gold} 26%, ${p.surface})`} stroke={p.gold} strokeWidth={2} />
            <rect x="28" y="160" width="24" height="60" fill={`color-mix(in srgb, ${p.textPrimary} 55%, ${p.surface})`} />
            <text x="40" y="94" textAnchor="middle" fontSize="11" fontWeight={700} fill={p.textPrimary}>
              {propertyTitle.length > 20 ? `${propertyTitle.slice(0, 19)}..` : propertyTitle}
            </text>
          </g>
        </g>

        {/* Road with perspective center line */}
        <polygon points="240,360 400,360 340,220 300,220" fill={`color-mix(in srgb, ${p.textPrimary} 26%, ${p.surfaceSubtle})`} />
        <line x1="320" y1="360" x2="320" y2="220" stroke={p.surface} strokeWidth={3} strokeDasharray="14 12" />

        {/* Compass rose */}
        <g transform="translate(580, 52)">
          <circle r="30" fill={p.surface} stroke={p.border} strokeWidth={1.5} />
          <g transform={`rotate(${-heading})`}>
            <polygon points="0,-22 6,6 0,0 -6,6" fill={p.danger} />
            <polygon points="0,22 6,-6 0,0 -6,-6" fill={p.textMuted} />
          </g>
          <text y="-34" textAnchor="middle" fontSize="10" fontWeight={700} fill={p.textSecondary}>N</text>
        </g>
      </svg>

      <div style={{ position: 'absolute', bottom: 34, left: 12, right: 12, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end', justifyContent: 'space-between', pointerEvents: 'none' }}>
        <div style={{ pointerEvents: 'auto', padding: 12, maxWidth: 340, background: p.surface, border: `1px solid ${p.border}`, borderRadius: 'var(--m3e-shape-md, 16px)', boxShadow: `0 10px 30px color-mix(in srgb, ${p.textPrimary} 30%, transparent)`, display: 'grid', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.6, color: p.gold }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ShellIcon name="eye" size={13} />
              Sovereign Entrance Preview
            </span>
            <span style={{ color: p.textSecondary }}>{Math.round(heading)}° POV</span>
          </div>
          <div style={{ fontSize: 12, fontWeight: 700 }}>{propertyTitle}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: p.textSecondary }}>
            <ShellIcon name="mapPin" size={12} style={{ color: p.gold }} />
            <span>{propertyAddress}</span>
          </div>
          <div style={{ fontSize: 10, color: p.textMuted }}>
            Entrance: {lat.toFixed(5)}, {lng.toFixed(5)} {facingEntrance ? '· facing entrance' : '· drag to look around'}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" onClick={faceEntrance} title="Snap view back to property entrance bearing" style={{ minHeight: 44, padding: '8px 12px', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 'var(--m3e-shape-sm, 10px)', border: `1px solid ${p.border}`, background: p.surfaceSubtle, color: p.textPrimary, cursor: 'pointer' }}>
              <ShellIcon name="rotate" size={13} />
              Face Entrance
            </button>
            <button type="button" onClick={onClose} style={{ minHeight: 44, padding: '8px 12px', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 'var(--m3e-shape-sm, 10px)', border: 'none', background: p.gold, color: p.surface, cursor: 'pointer' }}>
              <ShellIcon name="arrowLeft" size={13} />
              Back to Map
            </button>
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'flex-end', padding: '3px 8px', fontSize: 10, color: p.textSecondary, background: `color-mix(in srgb, ${p.surface} 82%, transparent)` }}>
        <span>Offline deterministic scene · </span>
        <a href={OSM_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', marginLeft: 4 }}>
          {getSovereignMapsAttribution()}
        </a>
      </div>
    </div>
  );
};
