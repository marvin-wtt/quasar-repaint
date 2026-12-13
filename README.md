# Quasar Repaint

Quasar Repaint is a project to independently maintain **Fresh Paint for Quasar 2**, originally created by **[Anoyomoose](https://github.com/anoyomoose)**. The original [Fresh Paint Core](https://github.com/anoyomoose/q2-fresh-paint-core) theming engine and [Material Design 3 Expressive theme](https://github.com/anoyomoose/q2-fresh-paint-md3e) are the foundation of this work. Anoyomoose also created the [OkLAB palette library](https://github.com/anoyomoose/ok-material-colors) used by the theme.

This is an independent derivative project, with its own maintenance and release decisions. Original authorship and copyright remain credited; this project is not an official upstream release.

The two independently packable packages are `@inscriva/q2-fresh-paint-core` and `@inscriva/q2-fresh-paint-md3e`, currently local `0.1.0-alpha.0` candidates. Both original histories are preserved. No package has been published by this implementation.

## Development

Use Node 24.18.0 (`.node-version`), Corepack 0.35.0 and the pinned pnpm 12.29.0. No submodule initialization or sibling checkout is required.

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm --filter @quasar-repaint/playground prepare:app
corepack pnpm --filter @quasar-repaint/playground typecheck
corepack pnpm dev
```

For production/browser/package verification:

```powershell
corepack pnpm build:playground
corepack pnpm exec playwright install chromium firefox
corepack pnpm test:browser
corepack pnpm test:package
```

On Linux, use Playwright's `install --with-deps` when system libraries are missing. Packed candidates and verification results are written under `artifacts/`. These commands do not publish. See package READMEs for consumer configuration: register both `freshPaint({ themes: [md3eTheme()] })` and `~@inscriva/q2-fresh-paint-md3e/boot`. Keep an empty `src/css/quasar.variables.scss` so Quasar compiles Sass; put theme overrides in `src/theme/md3e` and pin `appDir` when Vite starts at a workspace root.

## Documentation

- [Architecture review](docs/ARCHITECTURE_REVIEW.md)
- [Upstream provenance and dependency decisions](docs/UPSTREAM.md)
- [Upstream synchronization, contribution and attribution policy](docs/UPSTREAM_WORKFLOW.md)
- [Patch reconciliation](docs/PATCH_MIGRATION.md)
- [Retained original palette fixtures](tests/fixtures/palette/README.md)
- [Executed validation and current limits](docs/VALIDATION.md)
- [Release preparation](docs/RELEASING.md)
- [Consumer migration instructions](docs/MIGRATION.md)
- [Official Material dependency investigation](docs/MATERIAL_NPM_REPLACEMENT.md)
- [Local replacement tracking-issue draft](docs/issues/replace-material-vendor.md)
