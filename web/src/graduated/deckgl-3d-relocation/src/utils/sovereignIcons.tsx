import React from 'react';

/**
 * Zero-dependency inline SVG icon set for the sovereign relocation map shells.
 * All icons inherit `currentColor` and are decorative (aria-hidden).
 */

export type ShellIconName =
  | 'x' | 'map' | 'navigation' | 'briefcase' | 'home' | 'trendUp' | 'trendDown'
  | 'play' | 'stop' | 'volume' | 'volumeX' | 'flame' | 'walk' | 'pencil'
  | 'rotate' | 'mountain' | 'loader' | 'alert' | 'eye' | 'arrowLeft'
  | 'mapPin' | 'compass' | 'plus' | 'minus';

const ICON_PATHS: Record<ShellIconName, string> = {
  x: 'M6 6l12 12M18 6L6 18',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14',
  navigation: 'M3 11l19-8-8 19-2-8-9-3Z',
  briefcase: 'M4 8h16v11H4V8Zm4 0V5h8v3M4 13h16',
  home: 'M4 11l8-7 8 7v9h-5v-6h-6v6H4v-9Z',
  trendUp: 'M3 17l6-6 4 4 8-8m0 0h-5m5 0v5',
  trendDown: 'M3 7l6 6 4-4 8 8m0 0h-5m5 0v-5',
  play: 'M7 4l13 8-13 8V4Z',
  stop: 'M6 6h12v12H6V6Z',
  volume: 'M4 9v6h4l5 4V5L8 9H4Zm12-1a5 5 0 0 1 0 8m2.5-11a9 9 0 0 1 0 14',
  volumeX: 'M4 9v6h4l5 4V5L8 9H4Zm12 0l5 6m0-6l-5 6',
  flame: 'M12 22a6 6 0 0 0 6-6c0-5-6-10-6-10S6 11 6 16a6 6 0 0 0 6 6Zm0 0a2.5 2.5 0 0 0 2.5-2.5c0-2-2.5-4.5-2.5-4.5s-2.5 2.5-2.5 4.5A2.5 2.5 0 0 0 12 22Z',
  walk: 'M13 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm-2 18l2-6-2.5-3 1-5 3 2 2.5 1M8 9l2.5-1M11 13l3 3 1 6',
  pencil: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Zm10-13l3 3',
  rotate: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5',
  mountain: 'M3 20l7-14 4 7 2-3 5 10H3Z',
  loader: 'M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2l2.8 2.8m0-12.8l-2.8 2.8M8.4 15.6l-2.8 2.8',
  alert: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5m0 4v0',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  arrowLeft: 'M19 12H5m6-6l-6 6 6 6',
  mapPin: 'M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5l-2 5-5 2 2-5 5-2Z',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
};

export interface ShellIconProps {
  name: ShellIconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
  filled?: boolean;
}

export function ShellIcon({ name, size = 16, className, strokeWidth = 2, style, filled = false }: ShellIconProps): React.ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flexShrink: 0, pointerEvents: 'none', ...style }}
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
