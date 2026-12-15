import React from 'react';

/**
 * Zero-dependency inline SVG icon set for the Sovereign Interactive Map.
 * Replaces external icon packages so the map kit builds with React alone.
 * All icons inherit `currentColor` and are decorative (aria-hidden).
 */

export type MapIconName =
  | 'plus' | 'minus' | 'x' | 'route' | 'navigation' | 'info' | 'heart'
  | 'maximize' | 'arrowUp' | 'clock' | 'check' | 'sun' | 'moon' | 'cloudSun'
  | 'cloud' | 'fog' | 'rain' | 'storm' | 'snow' | 'car' | 'walk' | 'train'
  | 'wifiOff' | 'activity' | 'compass' | 'eye' | 'rotate' | 'arrowLeft'
  | 'mapPin' | 'play' | 'stop' | 'volume' | 'volumeX' | 'flame' | 'pencil'
  | 'mountain' | 'briefcase' | 'home' | 'trendUp' | 'trendDown' | 'loader'
  | 'external';

const ICON_PATHS: Record<MapIconName, string> = {
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 17h6a3 3 0 0 0 0-6H10a3 3 0 0 1 0-6h6',
  navigation: 'M3 11l19-8-8 19-2-8-9-3Z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v0m0 4v5',
  heart: 'M12 20s-7-4.6-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.4-9 9-9 9Z',
  maximize: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  arrowUp: 'M12 19V5m-6 6l6-6 6 6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 3',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9l3 3 5-6',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-15v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4',
  moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z',
  cloudSun: 'M12 4v2m-6 2L4.6 6.6M20 8l-1.4-1.4M8 12a4 4 0 0 1 7-2m-9 8h11a3 3 0 0 0 0-6 4.5 4.5 0 0 0-8.5-1A3.5 3.5 0 0 0 6 18Z',
  cloud: 'M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1A3.5 3.5 0 0 0 7 18Z',
  fog: 'M7 15h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1A3.5 3.5 0 0 0 7 15Zm-3 4h16M6 22h12',
  rain: 'M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1A3.5 3.5 0 0 0 7 14Zm1 4l-1 3m5-3l-1 3m5-3l-1 3',
  storm: 'M7 13h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1A3.5 3.5 0 0 0 7 13Zm5 1l-3 5h4l-2 4',
  snow: 'M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1A3.5 3.5 0 0 0 7 14Zm1 4v0m4 1v0m4-1v0',
  car: 'M5 16l1.5-5A2 2 0 0 1 8.4 9.5h7.2a2 2 0 0 1 1.9 1.5L19 16m-14 0h14m-14 0v3h2v-3m10 0v3h2v-3M7.5 13h9',
  walk: 'M13 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm-2 18l2-6-2.5-3 1-5 3 2 2.5 1M8 9l2.5-1M11 13l3 3 1 6',
  train: 'M7 19h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2Zm0 0l-2 3m12-3l2 3M5 11h14M12 4v7m-3 5v0m6 0v0',
  wifiOff: 'M2 3l20 18M5 10a11 11 0 0 1 4-2.5M12 5c3.5 0 6.7 1.3 9 3.5M8.5 13.5a6 6 0 0 1 3-1.4m4.6 1.5c.6.4 1.1.8 1.6 1.4M12 18v0',
  activity: 'M3 12h4l3 8 4-16 3 8h4',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5l-2 5-5 2 2-5 5-2Z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  rotate: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5',
  arrowLeft: 'M19 12H5m6-6l-6 6 6 6',
  mapPin: 'M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  play: 'M7 4l13 8-13 8V4Z',
  stop: 'M6 6h12v12H6V6Z',
  volume: 'M4 9v6h4l5 4V5L8 9H4Zm12-1a5 5 0 0 1 0 8m2.5-11a9 9 0 0 1 0 14',
  volumeX: 'M4 9v6h4l5 4V5L8 9H4Zm12 0l5 6m0-6l-5 6',
  flame: 'M12 22a6 6 0 0 0 6-6c0-5-6-10-6-10S6 11 6 16a6 6 0 0 0 6 6Zm0 0a2.5 2.5 0 0 0 2.5-2.5c0-2-2.5-4.5-2.5-4.5s-2.5 2.5-2.5 4.5A2.5 2.5 0 0 0 12 22Z',
  pencil: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Zm10-13l3 3',
  mountain: 'M3 20l7-14 4 7 2-3 5 10H3Z',
  briefcase: 'M4 8h16v11H4V8Zm4 0V5h8v3M4 13h16',
  home: 'M4 11l8-7 8 7v9h-5v-6h-6v6H4v-9Z',
  trendUp: 'M3 17l6-6 4 4 8-8m0 0h-5m5 0v5',
  trendDown: 'M3 7l6 6 4-4 8 8m0 0h-5m5 0v-5',
  loader: 'M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2l2.8 2.8m0-12.8l-2.8 2.8M8.4 15.6l-2.8 2.8',
  external: 'M14 4h6v6m0-6L10 14M18 13v6H5V6h6',
};

export interface MapIconProps {
  name: MapIconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
  filled?: boolean;
}

export function MapIcon({
  name,
  size = 16,
  className,
  strokeWidth = 2,
  style,
  filled = false,
}: MapIconProps): React.ReactElement {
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
