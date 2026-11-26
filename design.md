# design.md - `pc_poi_map` UI/UX Contract

## 1. Design System & Token Mapping

Web components consume `@pycentric/m3e-web-kit` CSS custom properties and expose an optional
`tokens` override prop for status/series colors. Raw hex literals are forbidden.

| Semantic Role | Web CSS Custom Property | Flutter `ColorScheme` Role |
|---|---|---|
| Surface | `var(--pc-bg-surface)` | `colorScheme.surface` |
| Subtle surface | `var(--pc-bg-subtle)` | `colorScheme.surfaceContainerLow` |
| Primary text | `var(--pc-text-primary)` | `colorScheme.onSurface` |
| Secondary text | `var(--pc-text-secondary)` | `colorScheme.onSurfaceVariant` |
| Accent / primary | `var(--pc-accent)` | `colorScheme.primary` |
| Accent foreground | `var(--pc-accent-fg)` | `colorScheme.onPrimary` |
| Primary container | `var(--md-sys-color-primary-container)` | `colorScheme.primaryContainer` |
| Border | `var(--pc-border)` | `colorScheme.outlineVariant` |
| Promoted / Gold | `var(--pc-gold)` | `colorScheme.tertiary` |
| Shape medium | `var(--m3e-shape-md)` | `BorderRadius.circular(16)` |

## 2. Tri-Theme Support

All components inherit Light M3E, Dark M3E (`html.dark`), and High-Contrast Gold WCAG AAA
automatically because every surface, text, border, and chart fill is bound to tokens.

## 3. Responsive Tiers

| Tier | Breakpoint | Layout Behavior |
|---|---|---|
| Compact | `< 600px` | Full-width map or list toggle; bottom sheet for `PoiFilterSheet` / `PoiDetailPanel`; 44px min touch targets |
| Medium | `600px - 839px` | Collapsible filter drawer + map/list split |
| Expanded | `840px - 1199px` | Side-by-side filter rail (320px) + map canvas + slide-over detail panel |
| Ultra | `>= 1200px` | 3-column explorer: filter rail + map canvas + pinned detail panel |

## 4. Accessibility (WCAG 2.2 AA)

- **Map alternative**: `PoiMap` / `PoiMapView` provides a first-class accessible list view toggle so screen-reader and keyboard-only users can browse and select every POI without pointer gestures.
- **Chart fallbacks**: `PopularTimesChart` and `AttributeRadar` render pure SVG with `role="img"` and `aria-label`, plus an accessible `<table>` fallback (toggleable or screen-reader visible).
- **Keyboard navigation**: `PoiCard` supports Enter/Space selection; `PoiDetailPanel` closes on `Escape`; focus rings use `var(--md-state-focus)`.
- **Reduced motion**: CSS transitions honor `@media (prefers-reduced-motion: reduce)`.
- **Touch targets**: Interactive controls enforce `min-height: 44px` / `min-width: 44px` on mobile.
