import React, { useRef, useEffect, useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw,
  Plus,
  Minus,
  Crosshair,
  Compass,
  Navigation,
  Eye,
  Minimize2
} from 'lucide-react';

export type GlideDirection = 'forward' | 'backward' | 'left' | 'right';

interface Tour3DNavigationOverlayProps {
  heading: number;
  tilt: number;
  activeStopTitle: string;
  onGlide: (direction: GlideDirection, continuous?: boolean) => void;
  onRotate: (deltaDegrees: number) => void;
  onSnapNorth: () => void;
  onZoom: (direction: 'in' | 'out') => void;
  onTilt: (direction: 'up' | 'down') => void;
  onResetView: () => void;
}

export const Tour3DNavigationOverlay: React.FC<Tour3DNavigationOverlayProps> = ({
  heading,
  tilt,
  activeStopTitle,
  onGlide,
  onRotate,
  onSnapNorth,
  onZoom,
  onTilt,
  onResetView,
}) => {
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [activeControl, setActiveControl] = useState<string | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const stopHold = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setActiveControl(null);
  };

  useEffect(() => {
    return () => stopHold();
  }, []);

  const startHold = (controlId: string, action: (continuous: boolean) => void) => {
    stopHold();
    setActiveControl(controlId);
    action(false);
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        action(true);
      }, 260);
    }, 320);
  };

  const normalizedHeading = ((Math.round(heading) % 360) + 360) % 360;
  const cardinalLabel =
    normalizedHeading >= 338 || normalizedHeading < 23
      ? 'N'
      : normalizedHeading < 68
      ? 'NE'
      : normalizedHeading < 113
      ? 'E'
      : normalizedHeading < 158
      ? 'SE'
      : normalizedHeading < 203
      ? 'S'
      : normalizedHeading < 248
      ? 'SW'
      : normalizedHeading < 293
      ? 'W'
      : 'NW';

  if (isMinimized) {
    return (
      <div className="absolute bottom-4 right-3 sm:right-4 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          aria-label="Show 3D directional navigation controls"
          title="Show 3D directional navigation controls"
          className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-amber-500/40 shadow-2xl backdrop-blur-md text-xs font-bold transition active:scale-95 cursor-pointer"
        >
          <Navigation className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          <span className="hidden sm:inline">3D Controls</span>
          <span className="text-[10px] font-mono text-amber-600 dark:text-amber-300">
            {cardinalLabel}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="3D Photorealistic Map Directional Navigation"
      className="absolute bottom-4 right-3 sm:right-4 z-20 pointer-events-auto flex flex-col items-end gap-2 select-none"
    >
      {/* Main Compact Control Deck */}
      <div className="rounded-2xl bg-white/95 dark:bg-slate-950/90 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 shadow-2xl p-2.5 sm:p-3 text-slate-900 dark:text-white">
        {/* Top Row: Heading Compass + Minimize */}
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSnapNorth}
              aria-label={`Compass heading ${normalizedHeading} degrees ${cardinalLabel}. Click to face North`}
              title="Click to align camera North"
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-amber-400/20 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
            >
              <Compass
                className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 transition-transform duration-300"
                style={{ transform: `rotate(${-normalizedHeading}deg)` }}
              />
              <span className="text-[10px] font-mono font-bold tabular-nums text-slate-800 dark:text-slate-100">
                {cardinalLabel} {normalizedHeading}°
              </span>
            </button>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums hidden sm:inline">
              Tilt {Math.round(tilt)}°
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            aria-label="Minimize 3D navigation controls"
            title="Minimize 3D navigation controls"
            className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <Minimize2 className="w-3 h-3" />
          </button>
        </div>

        {/* Center Controls: Directional D-Pad + Camera Angle / Zoom Stack */}
        <div className="flex items-center gap-2.5">
          {/* 4-Way Heading-Aware Pan D-Pad */}
          <div className="flex flex-col items-center gap-1">
            {/* Forward */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                startHold('forward', (c) => onGlide('forward', c));
              }}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onGlide('forward', false);
                }
              }}
              aria-label="Glide forward"
              title="Glide forward (Arrow Up)"
              className={`w-9 h-8 sm:w-10 sm:h-8 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                activeControl === 'forward'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 scale-95 shadow-md'
                  : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-amber-400/60'
              }`}
            >
              <ChevronUp className="w-4 h-4" />
            </button>

            {/* Left / Recenter / Right */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold('left', (c) => onGlide('left', c));
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onGlide('left', false);
                  }
                }}
                aria-label="Glide left"
                title="Glide left (Arrow Left)"
                className={`w-9 h-9 sm:w-10 sm:h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                  activeControl === 'left'
                    ? 'bg-amber-400 text-slate-950 border-amber-400 scale-95 shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-amber-400/60'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onResetView}
                aria-label={`Recenter camera on ${activeStopTitle}`}
                title={`Recenter on ${activeStopTitle}`}
                className="w-9 h-9 sm:w-10 sm:h-9 rounded-xl bg-amber-400/15 hover:bg-amber-400 text-amber-600 dark:text-amber-300 hover:text-slate-950 border border-amber-400/40 flex items-center justify-center transition active:scale-95 cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold('right', (c) => onGlide('right', c));
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onGlide('right', false);
                  }
                }}
                aria-label="Glide right"
                title="Glide right (Arrow Right)"
                className={`w-9 h-9 sm:w-10 sm:h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                  activeControl === 'right'
                    ? 'bg-amber-400 text-slate-950 border-amber-400 scale-95 shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-amber-400/60'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Backward */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                startHold('backward', (c) => onGlide('backward', c));
              }}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onGlide('backward', false);
                }
              }}
              aria-label="Glide backward"
              title="Glide backward (Arrow Down)"
              className={`w-9 h-8 sm:w-10 sm:h-8 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                activeControl === 'backward'
                  ? 'bg-amber-400 text-slate-950 border-amber-400 scale-95 shadow-md'
                  : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-amber-400/60'
              }`}
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Right Vertical Stack: Rotate, Tilt, Zoom */}
          <div className="flex flex-col gap-1.5 pl-2 border-l border-slate-200/80 dark:border-slate-800">
            {/* Rotate Left / Right */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold('rot-left', () => onRotate(-28));
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onRotate(-28);
                  }
                }}
                aria-label="Rotate camera counter-clockwise"
                title="Rotate left (Shift + Left)"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                  activeControl === 'rot-left'
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold('rot-right', () => onRotate(28));
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onRotate(28);
                  }
                }}
                aria-label="Rotate camera clockwise"
                title="Rotate right (Shift + Right)"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                  activeControl === 'rot-right'
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Tilt Street / Overhead */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onTilt('up')}
                aria-label="Tilt camera toward horizon"
                title="Tilt toward street horizon (Shift + Up)"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center transition active:scale-95 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onTilt('down')}
                aria-label="Tilt camera toward aerial top-down view"
                title="Tilt toward overhead view (Shift + Down)"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center transition active:scale-95 cursor-pointer text-[10px] font-black"
              >
                2D°
              </button>
            </div>

            {/* Zoom In / Out */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold('zoom-in', () => onZoom('in'));
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onZoom('in');
                  }
                }}
                aria-label="Zoom in closer"
                title="Zoom in (+)"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                  activeControl === 'zoom-in'
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold('zoom-out', () => onZoom('out'));
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onZoom('out');
                  }
                }}
                aria-label="Zoom out higher"
                title="Zoom out (-)"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                  activeControl === 'zoom-out'
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-amber-400/20 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Subtle footer hint on larger screens */}
        <div className="hidden sm:flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800/80 text-[9px] text-slate-500 dark:text-slate-400">
          <span>Hold arrows to glide</span>
          <span className="font-mono">⇧+Arrows: Turn/Tilt</span>
        </div>
      </div>
    </div>
  );
};
