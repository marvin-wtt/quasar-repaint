# @inscriva/quasar-repaint-core

Originally created by **[Anoyomoose](https://github.com/anoyomoose)** as **[Fresh Paint Core](https://github.com/anoyomoose/q2-fresh-paint-core)**. Quasar Repaint continues maintenance, bug fixes, and releases independently during a period of inactive upstream maintenance. It is not an official or authorized successor. We welcome collaboration, contributions upstream, and discussion of transitioning maintenance back if active maintenance resumes.

Quasar theming engine — a Vite plugin that applies Sass-based theme overrides to Quasar components. Supports multiple themes stacked in sequence.

This is a pure build-time package. It has no runtime browser code and no dependency on `quasar` or `vue`.

## Installation & Quick Start

Install the core engine alongside a theme package when the desired versions are available from your registry. For source builds and locally verified tarballs, see the [installation guide](https://github.com/marvin-wtt/quasar-repaint#installation-and-setup).

```bash
pnpm add @inscriva/quasar-repaint-core @inscriva/quasar-repaint-md3e
```

Add `freshPaint()` to your `quasar.config.js`. In a Quasar project, Vite plugins are registered inside `build.vitePlugins`, and boot files (runtime JS that runs at app startup) go in the `boot` array. The `~` prefix tells Quasar to resolve from `node_modules`:

```js
import { defineConfig } from '#q-app'
import { freshPaint } from '@inscriva/quasar-repaint-core'
import { md3eTheme } from '@inscriva/quasar-repaint-md3e'

export default defineConfig(() => ({
  boot: [
    // Theme boot file — patches component prop defaults at runtime
    '~@inscriva/quasar-repaint-md3e/boot'
  ],

  build: {
    vitePlugins: [
      // Theme engine — intercepts Sass compilation to inject theme overrides
      freshPaint({
        themes: [ md3eTheme({ sourceColor: '#6750a4' }) ],
      })
    ]
  }
}))
```

`freshPaint()` must appear in `build.vitePlugins` **after** Quasar's own Vite plugin (which Quasar registers automatically, so just adding it to the array is sufficient). Boot files are separate because they're a Quasar runtime concept — the Vite plugin only handles build-time Sass injection.

Keep `src/css/quasar.variables.scss` present, even if empty, to enable Quasar's Sass pipeline. See the [tested compatibility matrix](https://github.com/marvin-wtt/quasar-repaint#compatibility); compatibility across all Quasar 2/Vite versions is not assumed.

## API Reference

### `freshPaint(options: FreshPaintOptions)`

Returns a Vite plugin that intercepts Quasar's Sass compilation to inject theme overrides.

#### `FreshPaintOptions`

| Property | Type | Default | Description |
|---|---|---|---|
| `themes` | `ThemeDescriptor[]` | *(required)* | Ordered array of themes to apply. |
| `userThemeDir` | `string` | `'src/theme'` | Base directory for user overrides, relative to app root. |
| `appDir` | `string` | Nearest ancestor with `package.json` | Explicit app root; relative paths resolve from Vite's root. Set this when Vite starts at a workspace root, because ancestor traversal cannot discover a child application. |

### `ThemeDescriptor`

Describes a single theme. Theme packages export a factory function that returns this object.

```ts
interface ThemeDescriptor {
  /** Unique name — used for generated vars filename and user override dir resolution */
  name: string
  /** Absolute path to theme's SCSS directory (variables.scss, base.scss, components/) */
  dir: string
  /** Optional: returns Sass variable content, written to .quasar/theme.<name>.scss */
  generateVariables?: () => string
  /** Patterns removed from raw Quasar Sass before compilation; line endings normalize to LF. */
  stripRules?: RegExp[]
}
```

| Field | Description |
|---|---|
| `name` | Unique identifier. Determines the user override subdirectory (`src/theme/<name>/`) and the generated variables filename (`.quasar/theme.<name>.scss`). |
| `dir` | Absolute path to the theme directory. May contain `variables.scss`, `base.scss`, and a `components/` subdirectory. |
| `generateVariables` | Optional function called at build time. Its return value (a string of Sass content) is written to `.quasar/theme.<name>.scss` and included in the variable import chain. |
| `stripRules` | Optional regexes against raw indented Sass, not compiled CSS. Applied to the entry and imported Quasar sources. Use narrowly scoped patterns and verify source/dist modes. |

## Building Themes

This section explains how to author a theme package for Fresh Paint.

### Directory Structure

A theme package provides a directory with these files:

```
theme/
  variables.scss        — Sass variable overrides (using !default)
  base.scss             — global styles, CSS custom properties, utility classes
  components/
    QBtn.scss           — override for QBtn
    QCard.scss          — override for QCard
    ...
```

All files are optional. Include only what the theme needs to override.

The theme package exports a factory function that returns a `ThemeDescriptor` pointing to this directory:

```ts
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ThemeDescriptor } from '@inscriva/quasar-repaint-core'

export function myTheme(): ThemeDescriptor {
  const pkgDir = dirname(fileURLToPath(import.meta.url))
  return {
    name: 'my-theme',
    dir: resolve(pkgDir, 'theme'),
  }
}
```

### Component Override Resolution

Using the `QBtn` component as example:

Override files are placed in `theme/components/QBtn.scss`. The filename must match the Quasar component name exactly, with either `.scss` or `.sass` extension.

The engine inserts all component override imports into Quasar's main CSS entry point (either `src/css/index.sass` in source mode or `dist/quasar.sass` in dist mode), after Quasar's components but before Quasar's core utility classes (colors, spacing, flex, etc.). This means component overrides take precedence over Quasar's component CSS by source order, while Quasar's utility classes (`.q-pa-*`, `.bg-primary`, `.text-white`, etc.) still take precedence over the overrides — so utility classes work as expected on themed components. This works identically in both source and dist modes.

### Development mode

One way to develop themes is to have the full Quasar source available, and install your theme package in link mode with (p)npm. You can then run Quasar source's built-in UI playground to systematically check your work. You will still have to constantly rebuild your package and restart the dev server for various changes to take effect, but it is still an easy way to work. The theming engine works identically in source and dist modes.

Of course, if you're developing inside your own web project, you can create a very basic package and then use "user overrides" (see below) to style any component directly from your tree, before copying the final version into your actual package. You'll likely still have to restart the dev server regularly.

### Variable Priority

Quasar's built-in Sass variables all use the `!default` flag, which means the **first definition wins**. The engine exploits this by prepending theme variable imports *before* Quasar's own variable file.

The engine provides three user override points for variables, each at a different position in the import chain. For a single theme, the full import order in each Sass file is:

1. **`quasar.variables.scss`** — the project's own Quasar variable file (prepended by Quasar's Vite plugin)
2. **User `variables.pre.scss`** — before generated variables
3. **Generated variables** from `generateVariables()` (if provided)
4. **User `variables.scss`** — after generated, before package
5. **Theme package `variables.scss`**
6. **User `variables.post.scss`** — after package variables
7. **Quasar's `variables.sass`** with `!default` (lowest priority)

Since `!default` means "only set if not yet defined," earlier definitions win for `!default` variables. Hard assignments (no `!default`) always take effect regardless of position.

The three user variable files serve different purposes:

- **`variables.pre.scss`** — imported before the generated tokens. Use this to override individual generated tokens (e.g., force a token to a specific value while letting the rest of the tokens generate normally). Use `!default` so `quasar.variables.scss` can still win.

- **`variables.scss`** — imported after generated variables but before the package's own variables. Can reference generated tokens (e.g., `$md3-primary`). Use `!default` to override the package's default mappings while preserving the fallback chain.

- **`variables.post.scss`** — imported after everything. Can reference all tokens from all sources — generated tokens, package variables, shape tokens, motion tokens, everything. Use hard assignments (no `!default`) here, since all variables are already defined by this point.

All three files are optional. Most users will only need `variables.post.scss` (to tweak fully-resolved values) or `variables.scss` (to remap how generated tokens are applied).

**Important for theme users:** Quasar's `quasar.variables.scss` is loaded *before* any theme variables, and typically uses hard assignments (no `!default`). Any variable defined there — such as `$primary: #1976D2` — will override the theme's value for that variable. Theme packages should document which Quasar variables they manage, so users know what to remove from `quasar.variables.scss`.

**For theme authors:** always use `!default` in your package's `variables.scss` so that user overrides at every level can take priority:

```scss
// In a theme's variables.scss
$primary: $my-generated-primary !default;
$button-border-radius: 20px !default;
```

### Base File Injection

`base.scss` is appended to the **end** of Quasar's main CSS entry point, after both Quasar's core utilities and the theme's component overrides. This gives it the highest source-order priority. Use base.scss for:

- CSS custom properties (e.g., `--md3-primary: #{$md3-primary}`)
- Global styles, resets, and brand color fixes
- Utility classes that need to override everything
- Any rule that should have maximum priority

```scss
// In a theme's base.scss
:root {
  --my-theme-primary: #{$primary};
  --my-theme-radius: 12px;
}

```

### `generateVariables()`

An optional function on `ThemeDescriptor` that returns a string of Sass variable content. Called at build time; output is written to `.quasar/theme.<name>.scss`.

Use this for build-time configuration or computed palettes. A minimal color setting looks like:

```ts
// Reuses the node:path, node:url and ThemeDescriptor imports above.
export function myTheme(options: { color: string }): ThemeDescriptor {
  const pkgDir = dirname(fileURLToPath(import.meta.url))
  return {
    name: 'my-theme',
    dir: resolve(pkgDir, 'theme'),
    generateVariables() {
      // Validate options.color as a Sass color before interpolation.
      return `$my-primary: ${options.color} !default;\n`
    },
  }
}
```

Generated variables sit between user overrides and package variables in priority order, so users can still override them.

### Boot Files

Some theme behavior cannot be expressed in CSS alone — for example, setting default component props (`noCaps`, `unelevated`) or attaching DOM observers. These are handled by boot files: runtime JavaScript that runs when the app starts.

Boot files are exported separately from the theme package (e.g., `@inscriva/quasar-repaint-md3e/boot`) and registered by the user in the `quasar.config.js` boot array. The core engine does not manage boot files — they are a convention between the theme package and the user.

```js
// quasar.config.js
boot: [
  '~@inscriva/quasar-repaint-md3e/boot'
]
```

### Multi-Theme Stacking

Multiple themes can be applied simultaneously by passing them in the `themes` array. The order matters.

Given `themes: [themeA, themeB]`:

**Variables** (first `!default` definition wins; hard assignments always take effect):

1. themeA `variables.pre.scss`
2. themeA generated variables
3. themeA `variables.scss`
4. themeA package variables
5. themeA `variables.post.scss`
6. themeB `variables.pre.scss`
7. themeB generated variables
8. themeB `variables.scss`
9. themeB package variables
10. themeB `variables.post.scss`
11. Quasar defaults (lowest priority)

Earlier themes have higher `!default` priority. Hard assignments in `variables.post.scss` override everything above them.

**Component overrides** (inserted before Quasar core utilities):

1. Original Quasar component content
2. themeA override (user file replaces package file within this theme)
3. themeB override (user file replaces package file within this theme)
4. Quasar core utilities (colors, spacing, flex, dark, etc.)

**Base files** (appended to end — highest source-order priority):

1. themeA base (user file replaces package file within this theme)
2. themeB base (user file replaces package file within this theme)

Later themes' CSS rules override earlier themes' rules. Quasar's core utility classes (`.q-pa-*`, `.bg-primary`, etc.) load after component overrides, so utilities work correctly on themed components without needing `!important`. Base files load after everything and have the highest priority.

This means variables and CSS rules have opposite priority directions: for variables, earlier themes win; for CSS rules, later themes win.

## User Overrides

Users can override any theme file without forking the theme package.

### Configuration

The base directory defaults to `src/theme` (relative to app root). Override it with:

```js
freshPaint({
  themes: [md3eTheme()],
  userThemeDir: 'src/my-overrides',
})
```

### Directory Layout

For each theme, place overrides in a subdirectory matching the theme's `name`:

```
src/theme/<themeName>/
  variables.pre.scss      — before generated tokens (optional)
  variables.scss          — after generated, before package (optional)
  variables.post.scss     — after package variables (optional)
  base.scss               — replaces the theme's base stylesheet
  components/
    QBtn.scss             — replaces the theme's QBtn override
    QCard.scss
```

All files are optional. Only include the files you need.

### Override Behavior

User overrides let you customize a theme without forking its package. Variable files extend the theme; component and base files replace it.

The file types have different override semantics:

- **Variable files (`variables.pre.scss`, `variables.scss`, `variables.post.scss`) — extend.** All user variable files, generated variables, and the package's variables are imported together. Each user file is inserted at a specific point in the chain (see [Variable Priority](#variable-priority)). You only need to define the variables you want to change — the package's variables remain as fallbacks.

- **`base.scss` — replaces.** If the user provides `base.scss`, the package's `base.scss` is not used at all. This gives you a clean slate for CSS custom properties and global styles. If you want to extend rather than replace, import the package file from within your override:

  ```scss
  // src/theme/md3e/base.scss
  @import '@inscriva/quasar-repaint-md3e/theme/base.scss';

  // Additional global styles
  .my-custom-class { border-radius: 16px; }
  ```

- **`components/<Name>.scss` — replaces.** If the user provides `QBtn.scss`, the package's `QBtn.scss` is not used for that component. Same clean-slate approach — import the package file explicitly if you want to extend:

  ```scss
  // src/theme/md3e/components/QBtn.scss
  @import '@inscriva/quasar-repaint-md3e/theme/components/QBtn.scss';

  // Additional overrides
  .q-btn { letter-spacing: 0.05em; }
  ```

## License

MIT. Original Anoyomoose copyright is preserved in [LICENSE](LICENSE).
