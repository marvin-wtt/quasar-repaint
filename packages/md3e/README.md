# @inscriva/quasar-repaint-md3e

Originally created by **[Anoyomoose](https://github.com/anoyomoose)** as **[Fresh Paint MD3E](https://github.com/anoyomoose/q2-fresh-paint-md3e)**, with Anoyomoose's **[ok-material-colors](https://github.com/anoyomoose/ok-material-colors)** providing the alternative OkLAB backend. Quasar Repaint continues maintenance, bug fixes, and releases independently during a period of inactive upstream maintenance. It is not an official or authorized successor. We welcome collaboration, improvements upstream, and discussion of transitioning maintenance back if active maintenance resumes.

A Material Design 3 Expressive theme for Quasar 2, using the [Quasar Repaint core engine](https://github.com/marvin-wtt/quasar-repaint/tree/main/packages/core). It provides light/dark palettes, runtime and scoped palette switching, typography, shapes, spring motion, component styles, and optional Vue wrappers. Some components, including QCarousel, do not have an MD3E equivalent in this theme. Existing applications should review their layouts and custom styles.

## Installation and configuration

When the desired versions are available from your registry:

```sh
pnpm add @inscriva/quasar-repaint-core @inscriva/quasar-repaint-md3e
```

For source builds and locally verified tarballs, see the [installation guide](https://github.com/marvin-wtt/quasar-repaint#installation-and-setup). The [compatibility matrix](https://github.com/marvin-wtt/quasar-repaint#compatibility) lists the tested stack; all Quasar 2/Vite versions are not assumed compatible.

In `quasar.config.js`:

```js
import { defineConfig } from '#q-app'
import { freshPaint } from '@inscriva/quasar-repaint-core'
import { md3eTheme } from '@inscriva/quasar-repaint-md3e'

export default defineConfig(() => ({
  boot: ['~@inscriva/quasar-repaint-md3e/boot'],
  build: {
    vitePlugins: [
      freshPaint({ themes: [md3eTheme({ sourceColor: '#6750a4' })] }),
    ],
  },
}))
```

Both entries are required: the Vite plugin injects Sass variables and styles, while the boot file configures runtime defaults and outlined field notches.

Keep `src/css/quasar.variables.scss` present, even if empty, so Quasar compiles Sass. Hard assignments such as `$primary: #1976d2` override runtime palette mappings. Remove those color assignments and use the [theme override files](docs/colors.md#user-overrides) instead. Non-color Quasar variable overrides can remain, but take precedence over the theme.

Headers, footers, and toolbars default to `surface-container` with `on-surface` text. Remove inherited `bg-primary text-white` classes unless you deliberately want to override this. See the [toolbar guide](docs/Md3eToolbar.md) for docked/floating button conventions.

Run the included [playground](https://github.com/marvin-wtt/quasar-repaint/blob/main/CONTRIBUTING.md#development) to explore the theme.

## Options

```ts
md3eTheme(options?: Md3eThemeOptions): ThemeDescriptor
```

### `sourceColor`

Hex color string used as the seed for palette generation. All MD3 color roles (primary, secondary, tertiary, error, surface, etc.) are derived from this single color.

Default: `'#6750a4'`

### `scheme`

Controls how the palette is derived from the source color. Each variant produces different relationships between the color roles.

| Variant | Description |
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
| `'cmf'` | Color, Material, Finish — hardware-oriented, uses 2026 spec exclusively |

Both light and dark scheme tokens are generated from every variant (as `$md3-<token>--light` and `$md3-<token>--dark` Sass variables). The SCSS layer then maps these to CSS custom properties with `--light`/`--dark` constants and switching aliases for light/dark mode.

When `oklab` is enabled, `scheme` can also be a `SchemeConfig` object for full control over palette generation — see below.

### `oklab`

Use OkLCH/OkHSL-based palette generation instead of Google's HCT color space, with configurable hue offsets and saturation.

Default: `false`

When enabled, the `scheme` option accepts either a preset name (same list as above) or a custom `SchemeConfig` object for fine-grained control over hue offsets and saturation for each palette role. 

See [docs/colors.md](docs/colors.md) for more information.

### `contrastLevel`

Adjusts the contrast of the generated palette. Accepts a number from -1.0 to 1.0.

| Value | Effect |
|---|---|
| `-1.0` | Reduced contrast — lower contrast between foreground and background |
| `0` | Standard contrast (default) |
| `0.5` | Medium-high contrast |
| `1.0` | High contrast — maximum contrast between foreground and background |

Default: `0`

### `positiveColor`, `infoColor`, `warningColor`

Seed colors for the harmonized custom color roles. These are blended toward the `sourceColor` to produce palette-cohesive variants of Quasar's positive/info/warning colors. When `oklab` is enabled, harmonization uses OkLCH hue blending instead of HCT.

| Option | Default | Quasar equivalent |
|---|---|---|
| `positiveColor` | `'#21BA45'` | `$positive` (green) |
| `infoColor` | `'#31CCEC'` | `$info` (cyan) |
| `warningColor` | `'#F2C037'` | `$warning` (yellow) |

Each produces four tokens: `<role>`, `on-<role>`, `<role>-container`, `on-<role>-container`. To customize, pass seed colors to `md3eTheme()` — do **not** override `$positive`/`$info`/`$warning` in Sass, as that breaks the `var()` chain.

## Colors

The theme generates 30+ MD3 color tokens from your `sourceColor` and makes them available in four ways:

```vue
<!-- Quasar color props - just works, auto text color included -->
<q-btn color="primary-container" label="Container" />
<q-chip color="tertiary-container" text-color="on-tertiary-container" />

<!-- CSS utility classes -->
<div class="bg-surface-container text-on-surface">...</div>

<!-- CSS custom properties (switch automatically in dark mode) -->
<style>
.my-card { background: var(--md3-surface-container-low); }
</style>

<!-- Sass also supports runtime palette tokens -->
<style lang="scss">
.my-card { border-color: var(--md3-outline-variant); }
</style>
```

Quasar's brand colors (`primary`, `secondary`, `accent`, `negative`) are mapped to MD3 roles and work as usual. The theme also patches Quasar's hardcoded `text-white` fallback so that brand-colored and token-colored elements get the correct `on-*` text color automatically.

Generally speaking, you can just search your code-base for `text-white` and `text-black` and either remove those classes or use the correct `on-*` variant.

For the full token list, dark mode details, and how the system works under the hood, see [docs/colors.md](docs/colors.md).

Likely, none of this makes sense until you read the [Color Roles](https://m3.material.io/styles/color/roles) section of the Material Design 3 specification.

## Runtime Palette

Change the color palette at runtime - from a color picker, an image, or programmatically - for the entire page, or targeted elements.

See [docs/colors.md](docs/colors.md) for details.

## Components

These are convenience wrappers and not required to be used.

### Importing

All `Md3e...` components have an `M...` alias for easier typing! The full name is always used in other examples. Both
are shown in this section, though you would pick one to use.

The import path is always `@inscriva/quasar-repaint-md3e/components/<fullname>`

```ts
import { Md3eBtn, MBtn } from '@inscriva/quasar-repaint-md3e/components/Md3eBtn'
```

Or register locally in a component:

```ts
import { Md3eBtn, MBtn } from '@inscriva/quasar-repaint-md3e/components/Md3eBtn'

export default {
  components: { Md3eBtn, MBtn },
}
```

Register globally in your app entry point:

```ts
import { Md3eBtn, MBtn } from '@inscriva/quasar-repaint-md3e/components/Md3eBtn'

app.component('Md3eBtn', Md3eBtn)
app.component('MBtn', MBtn)
```

Or register all of them (or a subset) at once with the `Md3eComponents` plugin, under their `M...` names:

```ts
import { Md3eComponents } from '@inscriva/quasar-repaint-md3e/components'

app.use(Md3eComponents) // MBtn, MBtnGroup, MFab, MFabAction, MSlider, MToolbar
app.use(Md3eComponents, { components: ['MBtn', 'MToolbar'] }) // only these
```

In a Quasar CLI app, the opt-in boot file does the same for all six (add it next to the theme boot file):

```js
// quasar.config
boot: ['~@inscriva/quasar-repaint-md3e/boot', '~@inscriva/quasar-repaint-md3e/boot/components'],
```

For type checking of globally registered components (`vue-tsc`, IDEs), add the opt-in typings to `tsconfig.json`:

```json
{ "compilerOptions": { "types": ["@inscriva/quasar-repaint-md3e/components/global"] } }
```

This requires `moduleResolution` `bundler`, `node16` or `nodenext`. Alternatively, reference it from any `.d.ts` in your project: `/// <reference types="@inscriva/quasar-repaint-md3e/components/global" />`.

In templates, use the kebab-case name:

```html
<md3e-btn label="Click me" />
```

For tree-shaking purposes, you should import and/or register only what you use! 

Examples using `sym_r_*` icons require Quasar's `material-symbols-rounded` extras; standard Material Icons can be used instead.

### Button, group, and toolbar guides

- [Md3eBtn](docs/Md3eBtn.md): props, toggle modes, color families, variants, FAB sizing, and shape morphing.
- [Md3eBtnGroup](docs/Md3eBtnGroup.md): standard/connected groups, spacing, variants, and interaction limits.
- [Md3eToolbar](docs/Md3eToolbar.md): docked/floating variants, layout, colors, and button conventions.

### `Md3eFab` / `Md3eFabAction`

`QFab` / `QFabAction` wrappers that default to MD3E FAB menus.

MD3E FAB Menus are much more restricted than all the options Quasar provides. Implementation and testing has been limited to the spec:
- Only `primary`, `secondary`, `tertiary` and `error` colors are supported. Others at your own risk
- The menu button itself uses the `tonal` color scheme when closed, and the `filled` scheme when open and showing a close icon
- An icon is required, a label is optional and not recommended
- Only `direction="up"` is supported
- Menus on the left side of the screen should use `label-position="left" vertical-actions-align="left"` on the `QFab`, and `label-position="left"` on the `QFabAction`; menus on the right side of the screen can omit these attributes as they default to `right`.
- A `QFabAction` corresponds to a `<q-btn size="lg" />`
- `QFabAction`s **require** *both* an icon *and* a label
- `QFabAction` automatically use the right `tonal` color (supported colors only)
- The spec removes shadows from the popups, but that just looks bad, so they're kept

Using `QFab`:

```vue
<q-fab color="secondary" icon="sym_r_edit" label="Edit" label-position="left" vertical-actions-align="left" direction="up">
  <q-fab-action icon="sym_r_mail" label="Mail" label-position="left" />
  <q-fab-action icon="sym_r_alarm" label="Alarm" label-position="left"/>
</q-fab>
```

Using `Md3eFab` / `Md3eFabAction`:
- Supports `primary` (default), `secondary`, `tertiary`, `error` attributes as well as `allow-color` (at your own risk), like `Md3eBtn` does
- `label-position`, `vertical-actions-align`, `direction` automatically set if `left` attribute is used
- `left` attribute automatically propagates to children
- `mini` supported (`q-fab--mini`) - note this only changes the size of the FAB, not of the popups
- `medium` supported (`q-fab--medium`) - ~48px square, ~24px icon; same note about popups

```vue
<md3e-fab secondary left icon="sym_r_edit" label="Edit">
  <md3e-fab-action icon="sym_r_mail" label="Mail" />
  <md3e-fab-action icon="sym_r_alarm" label="Alarm" />
</md3e-fab>
```

### `Md3eSlider`

A `QSlider` wrapper with MD3E `size` shortcuts and `icon` capability.

These sizes differ from Quasar sizes of the same name. `sm` is the default when no explicit `size`, `track-size`, or `thumb-size` is supplied. Mappings:

| size | track-size | thumb-size | icon-size | corner size |
|:----:|:----------:|:----------:|:---------:|:-----------:|
|  xs  |    16px    |    32px    |   12px    |     8px     |
|  sm  |    24px    |    44px    |   16px    |     8px     |
|  md  |    40px    |    52px    |   24px    |    12px     |
|  lg  |    56px    |    68px    |   28px    |    16px     |
|  xl  |    96px    |   108px    |   32px    |    28px     |

Implemented as a wrapper as the MD2 slider default sizes are quite different, and `icon` support had to be bolted on. 
Using a `QSlider` with this theme gives you the same style but a thin track. You can replicate `Md3eSlider` behavior
with a `QSlider` by passing the `track-size` and `thumb-size` values from this map, and setting the `q-slider--{size}`
class.

`icon-size` (CSS units) and `icon-color` (palette) attributes are also available.

### `QMenu`

There is no specific wrapper for `QMenu`, vibrant color scheme menus can be created by using the `q-menu--vibrant` class:

```vue
<q-menu anchor="top right" self="bottom right" class="q-menu--vibrant">
  <!-- ... -->
</q-menu>

<q-select v-model="selected" :options="options" popup-content-class="q-menu--vibrant" />
```

### `QDrawer`

There is no specific wrapper for `QDrawer`. MD3E styles for collapsed navigation drawers and navigation rails can be
achieved with `QList` helper classes, which also feature new animations (not setting any class will keep original
Quasar behavior). These are made specifically for `mini` mode, desktop mode needs to be forced, and `mini-width`
needs to be set correctly. Avatars are supposed to be icons.

**`q-list--drawer`**

Standard `q-list` inside `q-drawer`, with updated styles and animations, MD3 (non-Expressive). `mini-width` needs to be
set to `80`.

**`q-list--rail`**

Updated *rail* style, MD3**E**. The item label appears below the icon in collapsed state, and active/focused indicator
is a smaller pill around the icon and excludes the label. `mini-width` needs to be set to `96`. Padding is slightly
wider on the rail to allow for longer labels in collapsed state.

**`q-list--rail q-list--rail--narrow`**

If your item labels are small enough, you can use the narrow variant of the rail (you need to set both classes), it
keeps the old drawer-style paddings rather than the new rail-style paddings. `mini-width` needs to be set to `80`.

**Recipe:**

```vue
<!-- use the correct mini-width! -->
<q-drawer v-model="drawerLeftOpen" :width="300" :mini-width="96" mini behavior="desktop" bordered>
  
  <!-- pick your style -->
  <q-list class="q-list--rail">
    
    <!-- Top FABs are supported, but you need to set q-pa-none on q-item -->
    <q-item class="q-pa-none q-mb-lg">
      <!-- You must use the medium size FAB, label optional -->
      <m-btn fab-medium icon="sym_r_edit" label="Fab" />
    </q-item>
    
    <!-- standard home item, two icons, simple label -->
    <q-item clickable v-ripple :active="activeNav === 'home'" @click="activeNav = 'home'">
      <q-item-section avatar><q-icon name="sym_r_home" /></q-item-section>
      <q-item-section>Home</q-item-section>
      <q-item-section avatar><q-icon name="sym_r_home" /></q-item-section>
    </q-item>
    
    <!-- complex inbox item, an icon, label with sub-caption, and right-side badge -->
    <q-item clickable v-ripple :active="activeNav === 'inbox'" @click="activeNav = 'inbox'">
      <q-item-section avatar>
        <q-icon name="sym_r_inbox"><q-badge color="error" floating></q-badge></q-icon>
      </q-item-section>
      <q-item-section>
        <q-item-label>Inbox</q-item-label>
        <q-item-label caption>You're so behind!</q-item-label>
      </q-item-section>
      <q-item-section side>
        <q-badge color="error">123</q-badge>
      </q-item-section>
    </q-item>
  </q-list>
</q-drawer>
```

### Navigation bar

Both narrow (icons above label, narrow screens) and wide (icons next to label, wider screens)
navigation bars have been implemented the same as the navigation rail (see `QDrawer`). They use the 
`q-list--rail-h--wide` and `q-list--rail-h--narrow` classes:

```vue
<q-footer>
  <q-list class="q-list--rail-h--wide">
    <q-item clickable v-ripple :active="activeNav === 'home'" @click="activeNav = 'home'">
      <q-item-section avatar><q-icon name="sym_r_home" /></q-item-section>
      <q-item-section>Home</q-item-section>
    </q-item>
    <!-- ... -->        
  </q-list>
</q-footer>
```

Buttons and FABs are not supported here, though.

### `QBadge`

The standard Quasar badge extends to the left from the right side of the target. Added `q-badge--center` class that
keeps the middle of the badge on the right side of the target, and `q-badge--right` that extends longer badges to the
right. Intended for use with *floating* badges.

### `QTabs`

Per MD3E specs, primary tabs should be icon above label (*not* `inline-label`) have `narrow-indicator` set, and be
equal width (`class="q-tabs--equal"` inside `QToolbar`, `align="justify"` elsewhere). When used inside a `QToolbar`,
you also need to replace `shrink` with `stretch` for the buttons to fit:

```vue
<q-toolbar>
  <q-tabs narrow-indicator stretch class="q-tabs--equal" />
</q-toolbar>
```

Secondary tabs should have `inline-label` and *wide* indicators:

```vue
<q-tabs inline-label align="justify" />
```

## Boot File

The boot file (`~@inscriva/quasar-repaint-md3e/boot`) must be registered in the `boot` array of `quasar.config.js`. It runs at app startup and does two things:

**1. Component prop defaults** -- patches the following Quasar components to match MD3E conventions:

| Component | Props changed | Reason |
|---|---|---|
| `QBtn` | `noCaps: true`, `unelevated: true` | MD3E uses sentence case and filled (no shadow) as the default button variant |
| `QBtnDropdown` | `noCaps: true`, `unelevated: true` | Same as QBtn |
| `QChip` | `square: true` | MD3E chips use `corner-small` (8px), not pill shape; `square` disables the default radius so the CSS override applies |
| `QTabs` | `noCaps: true` | MD3E tabs use sentence case |

**2. Outlined field notch observer** -- sets up MutationObserver + ResizeObserver watchers that calculate and animate the notch gap in outlined text fields (`q-field--outlined`). The notch animates open/closed as the label floats. Add the `.no-input-notch` class to a field or its ancestor to opt out.

## User Overrides

Non-color variable overrides (e.g., `$button-padding: 8px 24px`) can go in `src/css/quasar.variables.scss` — that file has the highest priority since Quasar loads it before any theme variables. **Do not put color overrides there** — they break runtime palette switching. See [the colors documentation](docs/colors.md#user-overrides) for details.

Place palette and theme overrides in `src/theme/md3e/`. Generated palette variables are named `$md3-<token>--light` and `$md3-<token>--dark`. Define them in `variables.pre.scss` to change the build-time defaults:

```scss
$md3-primary--light: #6750a4 !default;
$md3-on-primary--light: #ffffff !default;
```

Keep matching foreground/background colors readable. These overrides affect initial CSS values; runtime palette generation still uses the configured seed/options. See the [color guide](docs/colors.md#user-overrides) for all override points and the [core guide](https://github.com/marvin-wtt/quasar-repaint/tree/main/packages/core#user-overrides) for file replacement semantics.

## Implementation notes

- **Button variant mapping** MD3E button variants are mapped to Quasar props: Filled (default, `unelevated`), Elevated (`:unelevated="false"`), Outlined (`outline`), Text (`flat`), Tonal (`glossy`). The `push` prop is kept as a Quasar-specific variant. The `square` prop is repurposed as MD3E's "square" button shape option, where the default is now "pill" shaped. Arbitrary colors (not `primary` / `secondary` / `tertiary` / `error` or an alias) are *not* supported on `elevated`, `tonal` or `toggle` buttons!
- **Button groups** Split QBtnDropdown components inside groups render as nested wrapper divs, so they don't participate in the press morph/widen interaction, and should not be used (they look bad).
- **Split button dropdowns** icon gets filled look in case of Tonal (`glossy`), not fixable without code changes
- **Segmented buttons** MD3E's deprecated "segmented buttons" are implemented via Quasar's QBtnToggle component (themed in QBtnToggle.scss). The default variant (no design prop) is styled as a segmented button with checkmark icon via CSS mask. Consider if you don't mean to use a connected button group instead.
- **text-white/black** to maintain correct contrast in light and dark modes, the basic background colors have their text colors overridden from Quasar's forced `text-white` and `text-black`. This may cause your own usage of these to be blocked in some cases, and you should use the closest grey (or define your CSS class you add) instead
- **Outlined text field notch** the MD3E outlined text field label-on-border notch is implemented using a CSS `mask-image` on the `::before`/`::after` border pseudo-elements, with JS (`boot.ts`) measuring the label width via `ResizeObserver` and `MutationObserver` to set `--notch-left`/`--notch-width` custom properties. Add the `.no-input-notch` class to a `<q-input>` or any ancestor element to disable the notch and revert to standard Quasar outlined behavior (label floats inside the box). 
- **MD3E app bars use `surface-container`, not `primary`** MD3E toolbars, headers, and footers use `surface-container` background with `on-surface` text/icons. This is a deliberate departure from MD2 where `bg-primary text-white` was the standard toolbar pattern. Apps migrating from MD2 to MD3E will need to remove `bg-primary`/`text-white` from their headers and footers. Floating toolbars support a `vibrant` variant with `primary-container` background and its own child component token remapping. The vertical floating toolbar overrides QToolbar's hardcoded `flex-direction: row` with `!important`.
- **Shape morphing** uses CSS `:active` which may not trigger reliably on all mobiles browsers
- **QSlider** handle is approximated with CSS pseudo-element, stop indicators not implemented
- **Surface tint deprecated** we use tone-based surface containers (correct per Feb 2023 spec update)
- **Dense variants** of QToggle and QSlider are proportionally scaled approximations
- **QCarousel** is fundamentally different from MD3E carousel and not themed
- **QToggle three-state animation** When transitioning from indeterminate (middle) to ON, the thumb briefly snaps to the OFF position before animating to ON. This is caused by Quasar's JS removing the `--indet` class (resetting `left` to the base OFF value) before adding `--truthy` in the same frame. The CSS transition then animates from OFF to ON instead of middle to ON. This is a Quasar core behavior that cannot be fixed via CSS theming alone.
- **Per-component dark mode** Quasar's base `.q-dark` rule is stripped via `stripRules`. The theme replaces it with `body.body--light .q-dark` which flips all `--md3-*` aliases to their `--dark` constants, plus a fallback `background: var(--md3-surface)` and `color: var(--md3-on-surface)` for unthemed components. Themed components override the fallback background via source order. A corresponding `body.body--dark .q-light` rule flips aliases back to `--light` constants for light-mode overrides within a dark page.

## License

MIT. Original copyrights and bundled dependency licenses are preserved in [LICENSE](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md).
