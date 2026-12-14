# Contributing

Bug reports and focused fixes are welcome. Include the package version, Quasar/Vite versions, operating system, and a small reproduction. For visual issues, include light/dark mode and the relevant component props or override files.

## Development

Use Node 24.18.0 (`.node-version`), Corepack 0.35.0, and the pnpm version pinned in `package.json`. All required source is included; no submodules or sibling repositories are needed.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm --filter @quasar-repaint/playground prepare:app
corepack pnpm dev
```

The playground demonstrates theme integration and runtime palettes. Rebuild the packages after source changes; restart the dev server after changing theme configuration or Sass imports.

## Validation

```sh
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm --filter @quasar-repaint/playground typecheck
corepack pnpm build:playground
corepack pnpm exec playwright install chromium firefox
corepack pnpm test:browser
corepack pnpm test:package
```

On Linux, use `corepack pnpm exec playwright install --with-deps chromium firefox` if browser system dependencies are missing. Browser tests serve the production playground. After building, `test:package` packs both public packages, installs their tarballs into an isolated npm consumer, checks ESM/CJS entry points and strict NodeNext declarations, verifies notices and assets, and builds a real Quasar/Vite consumer. It writes tarballs and `verification.json` under ignored `artifacts/` and does not publish.

Development and playground typechecks use `skipLibCheck: true` for Quasar CLI's optional-mode type dependencies. The isolated package check uses `skipLibCheck: false` with an unprepared Quasar installation to check public declarations independently.

The [palette fixtures](tests/fixtures/palette/README.md) retain 240 original light/dark palette cases, tested against both ESM and CJS builds. Do not overwrite expected values from the implementation under test. Vendor source integrity is checked separately.

Release tests simulate partial publication, registry integrity conflicts, and GitHub finalization retries without publishing anything. CI additionally prepares an integrity-bound release manifest after the full suite passes; only the manually triggered [release workflow](docs/RELEASING.md) can publish those archives.

## Changes and pull requests

Keep behavior fixes, branding/packaging, and documentation changes in separate commits. Add focused regression coverage for behavior changes; avoid unrelated formatting or refactoring. Run the relevant checks and explain observable behavior and any compatibility impact in the PR.

For user-visible package changes, run `corepack pnpm changeset`, select the affected package(s), and describe the result for users. Package versions are independent; keep the theme's core peer range compatible. See [release preparation](docs/RELEASING.md).

Preserve Anoyomoose's prominent README credit and all copyright and third-party notices. The [maintenance guide](docs/UPSTREAM.md) explains how to pull upstream changes and prepare selective fixes for the original repositories without downstream branding or restructuring.
