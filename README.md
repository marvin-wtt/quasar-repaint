# Quasar Repaint

Quasar Repaint is an independently maintained continuation of **Fresh Paint for Quasar 2**, originally created by **[Anoyomoose](https://github.com/anoyomoose)**. It builds on the original [Fresh Paint Core](https://github.com/anoyomoose/q2-fresh-paint-core) theming engine and [Material Design 3 Expressive theme](https://github.com/anoyomoose/q2-fresh-paint-md3e), including Anoyomoose's [OkLAB palette library](https://github.com/anoyomoose/ok-material-colors).

The project was established to provide continued maintenance, bug fixes, and releases during a period of inactive upstream maintenance. It is an independent project, not an official or authorized successor. We welcome collaboration with Anoyomoose, contributing improvements upstream, and discussing a transition of maintenance back to the original projects if active maintenance resumes.

Quasar Repaint is a standalone open-source library. Inscriva provides the organization and npm scope; the library has no application-specific requirements. Original authorship, copyright, and licenses are preserved.

## Features and packages

- A Vite plugin for composing Sass themes and local overrides for Quasar 2.
- A Material Design 3 Expressive theme with component styles, typography, shapes, motion, and light/dark colors.
- HCT and OkLAB palette generation from a seed color, runtime palette switching, image-derived palettes, and scoped palettes.
- Optional Vue component wrappers for buttons, button groups, FABs, sliders, and toolbars.

| Package | Purpose | Documentation |
| --- | --- | --- |
| `@inscriva/q2-fresh-paint-core` | Build-time theme engine | [Core API and theme authoring](packages/core/README.md) |
| `@inscriva/q2-fresh-paint-md3e` | MD3 Expressive theme and runtime components | [Setup and component guide](packages/md3e/README.md), [colors and palette API](packages/md3e/docs/colors.md) |

## Installation and setup

Registry availability is not assumed. To use a source checkout, follow [the development setup](CONTRIBUTING.md), then run `corepack pnpm test:package` to pack and verify local tarballs under `artifacts/`. Install both tarballs together in your Quasar application:

```sh
pnpm add /path/to/core.tgz /path/to/md3e.tgz
```

For versions available from your registry, install both packages by name:

```sh
pnpm add @inscriva/q2-fresh-paint-core @inscriva/q2-fresh-paint-md3e
```

Configure a Quasar CLI application using Vite in `quasar.config.js`:

```js
import { defineConfig } from '#q-app'
import { freshPaint } from '@inscriva/q2-fresh-paint-core'
import { md3eTheme } from '@inscriva/q2-fresh-paint-md3e'

export default defineConfig(() => ({
  boot: ['~@inscriva/q2-fresh-paint-md3e/boot'],
  build: {
    vitePlugins: [
      freshPaint({ themes: [md3eTheme({ sourceColor: '#6750a4' })] }),
    ],
  },
}))
```

Keep `src/css/quasar.variables.scss` present, even if empty, so Quasar compiles Sass. Remove hardcoded brand colors from it to allow runtime palettes to work. Put theme overrides in `src/theme/md3e/`; if Vite starts at a workspace root, set `freshPaint({ appDir: 'path/to/app', themes: [...] })`. See the package guides for override precedence and wrapper imports.

## Compatibility

The integration tests use the following stack. Other versions allowed by peer ranges have not all been tested.

| Dependency | Tested version |
| --- | --- |
| Node.js | 24.18.0 |
| Quasar / Quasar CLI Vite | 2.35.3 / 3.10.4 |
| Vite / Vue | 8.3.8 / 3.5.45 |
| Sass / Sass Embedded | 1.108.2 / 1.108.2 |

Local validation covers Windows and Chromium/Firefox. CI is configured for Windows and Linux; configuration alone does not establish a successful Linux run. The theme uses modern CSS features including `:has()` and CSS custom properties. Review application layouts and component states when adopting it; it does not implement every MD3E component.

## Contributing and maintenance

See [CONTRIBUTING.md](CONTRIBUTING.md) to run the playground and checks, [migration](docs/MIGRATION.md) for users of the original packages, [upstream maintenance](docs/UPSTREAM.md) for synchronization and selective contributions, and [releasing](docs/RELEASING.md) for package verification.

## License

MIT; original copyrights are retained. The theme also bundles dependencies with their own notices; see [third-party notices](packages/md3e/THIRD_PARTY_NOTICES.md).
