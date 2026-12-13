# MD3E Color System

The MD3E theme generates a full Material Design 3 color palette from a single `sourceColor` and makes it available through four access methods, depending on context.

## Quick Reference

| Context | Syntax | Example |
|---|---|---|
| Vue template (Quasar props) | `color="token"` / `text-color="token"` | `<q-btn color="primary-container" />` |
| Vue template (classes) | `class="bg-token text-token"` | `<div class="bg-surface-container text-on-surface">` |
| CSS / `<style>` blocks | `var(--md3-token)` | `background: var(--md3-primary-container);` |
| Sass / SCSS | `var(--md3-token)` | `background: var(--md3-primary-container);` |

## Available Tokens

All tokens are generated in both light and dark variants. The CSS custom properties (`var(--md3-*)`) switch automatically between light and dark based on Quasar's `body.body--light` / `body.body--dark` classes. Use `var(--md3-*)` in both CSS and Sass for runtime-correct values.

Sass variables `$md3-<token>--light` and `$md3-<token>--dark` exist as compile-time hex values for the generated palette. These are used internally by `base.scss` to set the initial CSS custom property values. **Do not use `$md3-*--light` or `$md3-*--dark` directly in your component styles** — they are static values that don't respond to runtime palette changes or light/dark switching. Use `var(--md3-*)` instead.

### Token List

**Primary:** `primary`, `primary-dim`, `on-primary`, `primary-container`, `on-primary-container`

**Primary Fixed:** `primary-fixed`, `primary-fixed-dim`, `on-primary-fixed`, `on-primary-fixed-variant`

**Secondary:** `secondary`, `secondary-dim`, `on-secondary`, `secondary-container`, `on-secondary-container`

**Secondary Fixed:** `secondary-fixed`, `secondary-fixed-dim`, `on-secondary-fixed`, `on-secondary-fixed-variant`

**Tertiary:** `tertiary`, `tertiary-dim`, `on-tertiary`, `tertiary-container`, `on-tertiary-container`

**Tertiary Fixed:** `tertiary-fixed`, `tertiary-fixed-dim`, `on-tertiary-fixed`, `on-tertiary-fixed-variant`

**Error:** `error`, `error-dim`, `on-error`, `error-container`, `on-error-container`

**Positive (harmonized):** `positive`, `on-positive`, `positive-container`, `on-positive-container`

**Info (harmonized):** `info`, `on-info`, `info-container`, `on-info-container`

**Warning (harmonized):** `warning`, `on-warning`, `warning-container`, `on-warning-container`

**Surface:** `surface`, `on-surface`, `surface-variant`, `on-surface-variant`, `surface-tint`

**Surface containers:** `surface-dim`, `surface-bright`, `surface-container-lowest`, `surface-container-low`, `surface-container`, `surface-container-high`, `surface-container-highest`

**Background:** `background`, `on-background`

**Outline:** `outline`, `outline-variant`

**Inverse:** `inverse-surface`, `inverse-on-surface`, `inverse-primary`, `inverse-secondary`, `inverse-tertiary`, `inverse-error`, `inverse-positive`, `inverse-info`, `inverse-warning`

**Utility:** `shadow`, `scrim`

## Using Colors in Vue Templates

### Quasar `color` and `text-color` Props

Most Quasar components accept `color` and `text-color` props. The MD3E theme registers CSS classes for all tokens, so they work directly:

```vue
<q-btn color="primary-container" label="Container Button" />
<q-chip color="tertiary-container" text-color="on-tertiary-container" label="Chip" />
<q-card class="bg-surface-container-high">...</q-card>
```

### Automatic Text Color

The theme's background classes with a defined foreground pairing set both the background and matching `on-*` text color. This means `color="primary-container"` gives you the right text contrast without needing to specify `text-color`:

```vue
<!-- These are equivalent: -->
<q-btn color="primary-container" label="Auto text" />
<q-btn color="primary-container" text-color="on-primary-container" label="Explicit text" />
```

If you want a different text color, set `text-color` explicitly — it overrides the automatic pairing:

```vue
<q-btn color="primary-container" text-color="on-surface" label="Custom text" />
```

### Brand Color Mapping

Quasar's brand colors are mapped to MD3 roles by the theme:

| Quasar brand | MD3 role  | Notes                             |
|--------------|-----------|-----------------------------------|
| `primary`    | primary   |                                   |
| `secondary`  | secondary |                                   |
| `accent`     | tertiary  | `tertiary` also works as an alias |
| `negative`   | error     | `error` also works as an alias    |

These work with all Quasar components that accept a color prop. The theme also patches Quasar's automatic `text-white` / `text-black` on brand-colored elements to use the correct MD3 `on-*` token instead, so dark mode works correctly.

### CSS Utility Classes

All tokens are available as utility classes for direct use in templates:

```vue
<div class="bg-surface-container text-on-surface">
  Content on a surface container
</div>

<span class="text-primary">Primary colored text</span>

<div class="bg-error-container text-on-error-container">
  Error message
</div>
```

`<token>--light` and `<token>--dark` variants are also available to use colors from that mode. Though you should
generally avoid using them, they have their use cases.

```vue
<span class="bg-primary--light text-on-primary--light">This looks the same in dark mode as in light mode</span>
```

Additionally, a `q-light` class is available, analogous to Quasar's `q-dark` class. Note that many components
have specific dark mode overrides that are incompatible with this, you should test each usage thoroughly.

```vue
<span class="q-light bg-primary text-on-primary">This looks the same in dark mode as in light mode</span>
```

## Using Colors in CSS and Sass

### CSS Custom Properties (recommended)

All tokens are available as CSS custom properties that switch automatically between light and dark mode. **This is the recommended way to use colors in both CSS and Sass/SCSS:**

```scss
// Works in CSS, SCSS, and Sass — all produce runtime-correct values
.my-component {
  background: var(--md3-surface-container);
  color: var(--md3-on-surface);
  border: 1px solid var(--md3-outline-variant);
}

.my-highlight {
  background: var(--md3-primary-container);
  color: var(--md3-on-primary-container);
}
```

RGB triplets are available for use with `rgba()`:

```css
.my-overlay {
  background: rgba(var(--md3-primary-rgb), 0.12);
}
```

Available RGB triplets: `--md3-primary-rgb`, `--md3-on-surface-rgb`, `--md3-on-primary-rgb`, `--md3-error-rgb`, `--md3-shadow-rgb`.

`--light` and `--dark` variants are also available, for example `--md3-primary--light` always references the color in light mode.

### Sass Variables (compile-time only)

The theme generates `$md3-<token>--light` and `$md3-<token>--dark` Sass variables as static hex values. These exist primarily for the theme's internal use — `base.scss` uses them to set the initial CSS custom property values.

**Do not use `$md3-primary--light`, `$md3-primary--dark`, etc. directly in your component styles.** They are compile-time constants that:
- Don't switch between light and dark mode
- Don't respond to runtime palette changes via `applyPalette()`
- Will silently show the wrong color in dark mode

Use `var(--md3-primary)` instead — it resolves correctly in all contexts.

The Sass variables are useful for non-color tokens that don't change at runtime:

```scss
.my-component {
  border-radius: $md3-corner-medium;        // shape tokens — safe
  transition: all $md3-spring-effects-default-duration $md3-spring-expressive-effects-default;  // motion — safe
  background: var(--md3-surface-container);  // colors — use var()
}
```

## How It Works

The color system has three layers:

### 1. Palette Generation (build time)

The `sourceColor` option is fed to the bundled Material Color Utilities snapshot (or `ok-material-colors` when `oklab: true`), which generates the MD3 palette — all 30+ tokens in both light and dark variants. These are written as Sass variables (`$md3-primary--light`, `$md3-primary--dark`, etc.) to `.quasar/theme.md3e.scss` on every dev server start or build.

### 2. Variable Mapping (Sass compilation)

The theme's `variables.scss` maps palette tokens to Quasar's variable system using `var()` references so that runtime palette switching works:

```scss
$primary: var(--md3-primary) !default;
$secondary: var(--md3-secondary) !default;
$accent: var(--md3-tertiary) !default;
$separator-color: var(--md3-outline-variant) !default;
// etc.
```

When Quasar's Sass compiles, these `var()` strings are passed through to CSS as-is. This means Quasar's own component rules (separators, borders, tooltips, etc.) produce CSS that references the theme's custom properties, so they respond to runtime palette changes.

**Important:** If you override a Quasar variable like `$primary` directly (e.g., `$primary: #ff0000` in `quasar.variables.scss`), you break the `var()` chain and that variable becomes a static value that doesn't respond to palette changes. Override the generated `$md3-primary--light` / `$md3-primary--dark` values in `src/theme/md3e/variables.pre.scss` instead — see [User Overrides](#user-overrides) below.

### 3. CSS Custom Properties (runtime)

The theme's `base.scss` creates CSS custom properties for all tokens. Each token gets three declarations: a `--light` constant, a `--dark` constant, and a switching alias that points to the active mode's constant:

```scss
:root, body.body--light {
  --md3-primary--light: #{$md3-primary--light};   // always available
  --md3-primary--dark: #{$md3-primary--dark};     // always available
  --md3-primary: var(--md3-primary--light);       // switches based on mode
  // ...all 30+ tokens
}

body.body--light .q-dark,
body.body--dark {
  --md3-primary: var(--md3-primary--dark);        // flip alias to dark
  // ...
}

body.body--dark .q-light {
  --md3-primary: var(--md3-primary--light);       // flip alias back to light
  // ...
}
```

The `--light` and `--dark` constants are always accessible regardless of the current mode, for explicit cross-mode access (e.g., `var(--md3-primary--dark)` in a light page). The unsuffixed alias (`var(--md3-primary)`) switches automatically.

This same file defines the `bg-*` and `text-*` utility classes (including `--light` and `--dark` variants) that enable Quasar's `color` prop to work with MD3 tokens.

### Auto Text Color Pairing

Background classes with a defined foreground pairing set both `background-color` and `color` (the matching `on-*` token). This serves two purposes:

1. When used as CSS utility classes (`class="bg-primary-container"`), the text color is correct automatically.
2. When used via Quasar's `color` prop (`color="primary-container"`), it overrides Quasar's default `text-white` — which would otherwise be applied as a hardcoded fallback for any color Quasar doesn't recognize.

The `text-*` classes are defined after the `bg-*` classes in source order, so an explicit `text-color` prop always wins over the automatic pairing.

### Brand Color Text Fix

For Quasar's own brand colors (`primary`, `secondary`, `accent`/`tertiary`, `negative`), Quasar adds `text-white` or `text-black`. This doesn't adapt to dark mode or MD3E's token pairing. The theme overrides this:

```scss
.bg-primary.text-white:not(.q-btn--standard):not(.glossy):not(.disabled) {
  color: var(--md3-on-primary) !important;
}
```

The `:not()` exclusions preserve text color handling for elevated buttons (`.q-btn--standard`), tonal buttons (`.glossy`), and disabled buttons, which each have their own color logic.

## User Overrides

### Build-time palette defaults

Prefer `sourceColor`, `scheme`, and the semantic seed options for palette customization. To override individual initial colors, put generated token names in `src/theme/md3e/variables.pre.scss`:

```scss
$md3-primary--light: #6750a4 !default;
$md3-on-primary--light: #ffffff !default;
$md3-primary--dark: #d0bcff !default;
$md3-on-primary--dark: #381e72 !default;
```

These are the actual generated Sass names; an unsuffixed `$md3-primary` does not replace them. Keep foreground/background pairs readable. Overrides change build-time defaults, while runtime generation still derives palettes from its seed/options.

Quasar variables such as `$primary`, `$separator-color`, and `$dark` should retain the theme's `var(--md3-…)` mappings. Assigning a static hex to them prevents runtime switching for that mapping.

### Override points

Files under `src/theme/md3e/` are optional:

| File | Position | Use |
| --- | --- | --- |
| `variables.pre.scss` | Before generated palette | Override generated `--light` / `--dark` Sass tokens with `!default`. |
| `variables.scss` | After generated palette, before theme mappings | Define shape, typography, or other theme defaults; generated colors are available here. |
| `variables.post.scss` | After theme mappings | Reference defined theme tokens and use hard assignments for final overrides. |

For example, in `variables.scss`:

```scss
$md3-corner-large: 20px !default;
```

Or in `variables.post.scss`:

```scss
$button-border-radius: $md3-corner-large;
```

A `!default` assignment after a variable is already defined will not replace it. Changing a shape token after dependent values were computed also does not recompute them; override the target Quasar variable when needed.

Quasar's `src/css/quasar.variables.scss` loads first. Keep it present (even empty) to enable Sass. Non-color overrides such as `$toolbar-min-height: 72px;` can remain there, but remove hardcoded colors that bypass runtime mappings.

Component and base override files replace package files; variable files extend the import chain. See the [core override guide](https://github.com/marvin-wtt/quasar-repaint/tree/main/packages/core#user-overrides) for ordering and how to extend a replaced stylesheet.

## Runtime Palette

The theme provides functions to change the color palette at runtime. Import from the `/palette` entry point:

```ts
import {
  generatePaletteFromHex,
  generatePaletteFromImage,
  getDefaultPalette,
  applyPalette,
  resetPalette,
} from '@inscriva/q2-fresh-paint-md3e/palette'
```

All palette functions work with the `PaletteTokens` type:

```ts
interface PaletteTokens {
  light: Record<string, string>  // { 'primary': '#655789', ... }
  dark: Record<string, string>
}
```

### Changing the Palette

Generate a palette from a hex color and apply it:

```ts
const palette = generatePaletteFromHex('#ff0000')
applyPalette(palette)
```

With scheme and contrast options:

```ts
applyPalette(generatePaletteFromHex('#ff0000', {
  scheme: 'vibrant',
  contrastLevel: 0.5,
}))
```

### PaletteOptions

`generatePaletteFromHex` and `generatePaletteFromImage` accept the same options:

| Option | Type | Default | Description |
|---|---|---|---|
| `scheme` | `ColorScheme` or `SchemeConfig` | `'tonalSpot'` | Preset name (see below) or custom OkLAB config object |
| `contrastLevel` | `number` | `0` | Contrast from -1 (reduced) to 1 (high) |
| `oklab` | `boolean` | `false` | Use OkLCH/OkHSL instead of HCT |
| `positiveColor` | `string` | `'#21BA45'` | Seed for harmonized positive role |
| `infoColor` | `string` | `'#31CCEC'` | Seed for harmonized info role |
| `warningColor` | `string` | `'#F2C037'` | Seed for harmonized warning role |

### Available Schemes

| Scheme | Description |
|---|---|
| `'tonalSpot'` | Balanced, stays close to source hue (default) |
| `'expressive'` | Intentionally detached from source, high color variety |
| `'vibrant'` | Maximum colorfulness, stays on source hue |
| `'fidelity'` | High fidelity to source color |
| `'content'` | Based on source color content |
| `'monochrome'` | Grayscale palette |
| `'neutral'` | Subdued, low chroma |
| `'rainbow'` | Full hue range |
| `'fruitSalad'` | Playful, high variety |
| `'cmf'` | Color, Material, Finish — hardware-oriented, 2026 spec |

All presets are available in both HCT and OkLAB modes.

### OkLAB Palette Generation

When `oklab: true` is set, palette generation uses OkLCH/OkHSL color space instead of Google's HCT. The `scheme` option can be either a preset name (same presets as HCT mode) or a custom `SchemeConfig` object for fine-grained control:

```ts
applyPalette(generatePaletteFromHex('#6750a4', {
  oklab: true,
  scheme: {
    name: 'custom',
    primaryHueOffset: 0,
    primarySaturation: 0.375,
    secondaryHueOffset: 0,
    secondarySaturation: { factor: 0.5, offset: -0.15 },
    tertiaryHueOffset: 60,
    tertiarySaturation: 0.33,
    neutralHueOffset: 0,
    neutralSaturation: 0.065,
    neutralVariantHueOffset: 0,
    neutralVariantSaturation: 0.11,
    errorHue: 25,
    errorSaturation: 0.64,
    darkSurfaceScale: 0.85,
    darkLowestIsBlack: true,
  },
}))
```

See [`ok-material-colors` SchemeConfig](https://github.com/anoyomoose/ok-material-colors#schemeconfig) for the full type definition. The repository playground demonstrates runtime palette switching.

### Custom Seed Colors

The `positiveColor`, `infoColor`, and `warningColor` options control the harmonized custom color roles. These are blended toward the source color to produce palette-cohesive variants:

```ts
applyPalette(generatePaletteFromHex('#ff0000', {
  positiveColor: '#00C853',  // custom green seed
  warningColor: '#FF6D00',   // custom orange seed
}))
```

Each seed produces four tokens: `<role>`, `on-<role>`, `<role>-container`, `on-<role>-container`.

### Palette from an Image

Extract a dominant color from an image and generate a palette:

```ts
const img = document.querySelector('img')
if (img) {
  const palette = await generatePaletteFromImage(img)
  applyPalette(palette)
}
```

The image must be same-origin or served with CORS headers (`Access-Control-Allow-Origin`). Cross-origin images without CORS will throw a tainted canvas error. All `PaletteOptions` are supported.

### Resetting to Default

Reset to the build-time palette:

```ts
resetPalette()
```

This removes the injected `<style>` element, restoring the original build-time palette via CSS cascade. Also use this for cleanup on component unmount:

```ts
import { onBeforeUnmount } from 'vue'

onBeforeUnmount(() => {
  resetPalette()
})
```

### Querying Build-Time Config

`getDefaultPaletteConfig()` returns the build-time source color, scheme, and contrast level:

```ts
import { getDefaultPaletteConfig } from '@inscriva/q2-fresh-paint-md3e/palette'

const config = getDefaultPaletteConfig()
// {
//   sourceColor: '#6750a4',
//   scheme: 'tonalSpot',
//   contrastLevel: 0,
//   oklab: false,
//   positiveColor: '#21BA45',
//   infoColor: '#31CCEC',
//   warningColor: '#F2C037',
// }
```

`getDefaultPalette()` returns the full `PaletteTokens` for the build-time config (cached on first call).

### Contrast Level

The `contrastLevel` option adjusts contrast between foreground and background tokens:

| Value | Effect |
|---|---|
| `-1.0` | Reduced contrast |
| `0` | Standard (default) |
| `0.5` | Medium-high contrast |
| `1.0` | High contrast |

Values are clamped to the [-1, 1] range.

### How It Works

`applyPalette()` injects a single `<style>` element that overrides the CSS custom properties from `base.scss`. It targets three selectors:

1. `:root, body.body--light` — light mode tokens
2. `body.body--dark` — dark mode tokens
3. `body.body--light .q-dark` — per-component dark mode (dark tokens + fallback background/color)

It also updates Quasar's `--q-*` brand variables and `--q-dark` / `--q-dark-page` to match the new palette.

Each call replaces the style element content (constant memory). `resetPalette()` removes the element entirely, reverting to build-time CSS.

`getDefaultPaletteConfig()` reads `--md3-palette-source-color`, `--md3-palette-scheme`, and `--md3-palette-contrast-level` from the DOM. `getDefaultPalette()` uses these to generate and cache the full token set.

### Scoped Palettes

Apply a different palette to a specific container instead of the entire page. All components inside the container inherit the scoped tokens via CSS cascade. Dark mode switching works automatically.

```ts
import { createPaletteScope, generatePaletteFromHex, detachAllScopes } from '@inscriva/q2-fresh-paint-md3e/palette'

// Create a scope (generates a unique CSS class and <style> element)
const scope = createPaletteScope()

// Apply a palette to the scope
scope.applyPalette(generatePaletteFromHex('#ff0000'))

// Attach to one or more elements
const sidebar = document.getElementById('sidebar')
const dialog = document.getElementById('dialog')
if (sidebar) scope.attach(sidebar)
if (dialog) scope.attach(dialog)

// Update the palette — all attached elements update instantly
scope.applyPalette(generatePaletteFromHex('#00ff00', { scheme: 'vibrant' }))

// Detach from a specific element
if (dialog) scope.detach(dialog)

// Clean up: removes the style element and detaches from all tracked elements
scope.remove()
```

**Tracking:** By default, `attach(el)` tracks the element so `remove()` can auto-detach. Pass `attach(el, false)` to skip tracking — useful for dynamic elements (e.g., list items) where holding references could cause memory leaks.

**Cleanup without scope references:** `detachAllScopes(element)` removes all palette scope classes from an element:

```ts
detachAllScopes(myElement)
```

### Browser Only

`generatePaletteFromHex()` is a pure function and can run in Node or SSR. Image extraction and DOM palette application require a browser. `getDefaultPaletteConfig()`, an uncached `getDefaultPalette()`, and `createPaletteScope()` throw without a document; `applyPalette()` and `resetPalette()` no-op there. Initialize DOM APIs after mounting and remove scopes on unmount.
