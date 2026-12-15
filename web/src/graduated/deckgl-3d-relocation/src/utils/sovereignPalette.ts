/**
 * Sovereign map theme tokens ([INV-TOKENS-ONLY]) for the relocation shells.
 * Every color is a CSS custom property chain resolved from the host
 * `@pycentric/m3e-web-kit` theme with CSS system-color fallbacks; zero raw
 * hex literals. `color-scheme` on the shell root makes fallbacks follow the
 * active light/dark theme deterministically.
 */

export interface SovereignShellPalette {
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
  homePin: string;
  hub1Pin: string;
  hub2Pin: string;
  currentPin: string;
  walkZone: string;
  heatLow: string;
  heatMid: string;
  heatHigh: string;
  gridLine: string;
  basemapBg: string;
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

export type ShellLayerStyle = 'roadmap' | 'satellite' | 'terrain';

export function sovereignShellPalette(layer: ShellLayerStyle = 'roadmap'): SovereignShellPalette {
  const basemapBg =
    layer === 'terrain'
      ? `var(--pc-map-bg-terrain, color-mix(in srgb, ${GOLD} 9%, ${SURFACE_SUBTLE}))`
      : layer === 'satellite'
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
    accentSoft: `color-mix(in srgb, ${ACCENT} 16%, transparent)`,
    gold: GOLD,
    success: SUCCESS,
    danger: DANGER,
    homePin: `var(--pc-map-home, ${GOLD})`,
    hub1Pin: `var(--pc-map-hub1, ${ACCENT})`,
    hub2Pin: `var(--pc-map-hub2, ${SUCCESS})`,
    currentPin: `var(--pc-map-current, ${TEXT_MUTED})`,
    walkZone: `var(--pc-map-walk, ${SUCCESS})`,
    heatLow: `var(--pc-map-heat-low, ${SUCCESS})`,
    heatMid: `var(--pc-map-heat-mid, ${GOLD})`,
    heatHigh: `var(--pc-map-heat-high, ${DANGER})`,
    gridLine: `color-mix(in srgb, ${BORDER} 55%, transparent)`,
    basemapBg,
  };
}
