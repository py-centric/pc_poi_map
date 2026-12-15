import type { MapStyleOption, StoreCategory } from './types.ts';
import type { TravelModeOption } from './distance.ts';

/**
 * Sovereign Interactive Map theme tokens ([INV-TOKENS-ONLY]).
 * Every color is a CSS custom property chain resolved from the host
 * `@pycentric/m3e-web-kit` theme (`--pc-*`, `--md-sys-color-*`) with CSS
 * system-color fallbacks, so the map works in any host with zero raw hex
 * literals. `color-scheme` on the map root makes system fallbacks follow
 * the `isDarkMode` prop deterministically.
 */

export interface SovereignMapPalette {
  surface: string;
  surfaceSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  accent: string;
  accentFg: string;
  accentSoft: string;
  gold: string;
  success: string;
  danger: string;
  favorite: string;
  gridLine: string;
  basemapBg: string;
  routeCasing: string;
}

const SURFACE = 'var(--pc-bg-surface, var(--md-sys-color-surface, Canvas))';
const SURFACE_SUBTLE = 'var(--pc-bg-subtle, var(--md-sys-color-surface-container, Canvas))';
const TEXT_PRIMARY = 'var(--pc-text-primary, var(--md-sys-color-on-surface, CanvasText))';
const TEXT_SECONDARY = 'var(--pc-text-secondary, var(--md-sys-color-on-surface-variant, CanvasText))';
const TEXT_MUTED = 'var(--pc-text-muted, var(--md-sys-color-outline, GrayText))';
const BORDER = 'var(--pc-border, var(--md-sys-color-outline-variant, GrayText))';
const ACCENT = 'var(--pc-accent, var(--md-sys-color-primary, AccentColor))';
const ACCENT_FG = 'var(--pc-accent-fg, var(--md-sys-color-on-primary, HighlightText))';
const GOLD = 'var(--pc-gold, var(--md-sys-color-tertiary, AccentColor))';
const SUCCESS = 'var(--pc-success, var(--md-sys-color-tertiary, AccentColor))';
const DANGER = 'var(--pc-danger, var(--md-sys-color-error, ActiveText))';

function softTint(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

/** Basemap palette variants for the sovereign vector styles (no imagery). */
export function sovereignPalette(mapStyle: MapStyleOption = 'roadmap'): SovereignMapPalette {
  const basemapBg =
    mapStyle === 'terrain'
      ? `var(--pc-map-bg-terrain, color-mix(in srgb, ${GOLD} 9%, ${SURFACE_SUBTLE}))`
      : mapStyle === 'satellite'
      ? `var(--pc-map-bg-satellite, color-mix(in srgb, ${TEXT_PRIMARY} 14%, ${SURFACE_SUBTLE}))`
      : `var(--pc-map-bg-roadmap, ${SURFACE_SUBTLE})`;
  return {
    surface: SURFACE,
    surfaceSubtle: SURFACE_SUBTLE,
    textPrimary: TEXT_PRIMARY,
    textSecondary: TEXT_SECONDARY,
    textMuted: TEXT_MUTED,
    border: BORDER,
    accent: ACCENT,
    accentFg: ACCENT_FG,
    accentSoft: softTint(ACCENT, 16),
    gold: GOLD,
    success: SUCCESS,
    danger: DANGER,
    favorite: `var(--pc-map-favorite, ${DANGER})`,
    gridLine: `color-mix(in srgb, ${BORDER} 55%, transparent)`,
    basemapBg,
    routeCasing: SURFACE,
  };
}

/** Category pin colors: host-themeable via `--pc-map-cat-*` custom properties. */
export const CATEGORY_PIN_COLORS: Record<StoreCategory, string> = {
  Groceries: `var(--pc-map-cat-groceries, ${SUCCESS})`,
  Electronics: `var(--pc-map-cat-electronics, ${ACCENT})`,
  Pharmacy: 'var(--pc-map-cat-pharmacy, var(--md-sys-color-secondary, AccentColor))',
  Clothing: 'var(--pc-map-cat-clothing, var(--md-sys-color-tertiary, AccentColor))',
  'Home & Living': `var(--pc-map-cat-home, ${GOLD})`,
  'Health & Beauty': `var(--pc-map-cat-beauty, ${DANGER})`,
};

export const CATEGORY_BADGES: Record<StoreCategory, string> = {
  Groceries: 'G',
  Electronics: 'E',
  Pharmacy: '+',
  Clothing: 'C',
  'Home & Living': 'H',
  'Health & Beauty': 'B',
};

/** Route polyline colors per travel mode (host-themeable). */
export const ROUTE_MODE_COLORS: Record<TravelModeOption, string> = {
  driving: `var(--pc-map-route-driving, ${ACCENT})`,
  walking: `var(--pc-map-route-walking, ${SUCCESS})`,
  transit: 'var(--pc-map-route-transit, var(--md-sys-color-secondary, AccentColor))',
};

export const USER_PIN_COLOR = `var(--pc-map-user, ${ACCENT})`;
export const SEARCH_PIN_COLOR = 'var(--pc-map-search, var(--md-sys-color-secondary, AccentColor))';
