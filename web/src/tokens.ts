export interface PoiMapTokens {
  surface: string;
  surfaceSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentFg: string;
  accentSoft: string;
  border: string;
  borderStrong: string;
  gold: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  focusRing: string;
  radiusMd: string;
  radiusSm: string;
}

export const DEFAULT_POI_MAP_TOKENS: PoiMapTokens = {
  surface: 'var(--pc-bg-surface)',
  surfaceSubtle: 'var(--pc-bg-subtle)',
  textPrimary: 'var(--pc-text-primary)',
  textSecondary: 'var(--pc-text-secondary)',
  textMuted: 'var(--pc-text-muted)',
  accent: 'var(--pc-accent)',
  accentFg: 'var(--pc-accent-fg)',
  accentSoft: 'var(--pc-accent-soft)',
  border: 'var(--pc-border)',
  borderStrong: 'var(--pc-border-strong)',
  gold: 'var(--pc-gold)',
  primaryContainer: 'var(--md-sys-color-primary-container)',
  onPrimaryContainer: 'var(--md-sys-color-on-primary-container)',
  secondaryContainer: 'var(--md-sys-color-secondary-container)',
  onSecondaryContainer: 'var(--md-sys-color-on-secondary-container)',
  focusRing: 'var(--md-state-focus)',
  radiusMd: 'var(--m3e-shape-md)',
  radiusSm: 'var(--m3e-shape-sm)',
};

export function mergeTokens(overrides?: Partial<PoiMapTokens>): PoiMapTokens {
  return overrides ? { ...DEFAULT_POI_MAP_TOKENS, ...overrides } : DEFAULT_POI_MAP_TOKENS;
}
