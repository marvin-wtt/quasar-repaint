# Validation record

Local verification completed on Windows with Node 24.18.0, Corepack 0.35.0, pnpm 12.29.0, TypeScript 5.9.3 and tsup 8.5.1. Consumer stack: Quasar 2.35.3, Quasar CLI app-vite 3.10.4, Vite 8.3.8, Vue 3.5.45, Sass/Sass Embedded 1.108.2. Browser runner: Playwright 1.66.0 with its Chromium and Firefox builds.

| Executed command | Result |
| --- | --- |
| `corepack pnpm build` | Vendor adapter, core and MD3E ESM/CJS/declaration builds passed; theme assets copied portably. |
| `corepack pnpm typecheck` | Source checks passed. |
| `corepack pnpm lint` | Source/scripts/tests lint passed. |
| `corepack pnpm test` | 13 tests passed, including core path/import fixtures, four real source/dist Sass compilations, vendor hashes and exact comparison of all 240 original palettes in both built formats. |
| `corepack pnpm --filter @quasar-repaint/playground prepare:app` | CLI app prepared. |
| `corepack pnpm --filter @quasar-repaint/playground typecheck` | Playground template/source checks passed. |
| `corepack pnpm build:playground` | Production CLI build passed with real package boot and consumer override. |
| `corepack pnpm test:browser` | All 36 light/dark scenarios passed across Chromium and Firefox. |
| `corepack pnpm test:package` | Both tarballs installed into an isolated temporary npm consumer outside the workspace; root/palette/boot/six-wrapper runtime exports, strict NodeNext `.mts`/`.cts` declarations, notices/README credit, Sass exports and a real Quasar/Vite user-override build passed. |
| `node --test tests/vendor.test.mjs` and `git diff --exit-code HEAD -- vendor` during the official npm investigation | Source integrity passed; no vendor changes. |
| Retained `scripts/inspect-material-package.mjs` diagnostic | Confirmed missing CMF/2026 APIs and packaging issues in official 0.4.0; see the report and local tracking draft. |

The real CLI check exposed modern Quasar Sass injection patterns that the original matcher did not support; the resulting source fix and regression cases are retained. The isolated type check also validates boolean/array button models and bundled palette declarations without relying on sibling workspaces.

Package candidates are in `artifacts/`; `verification.json` records that run's temporary consumer location and tested artifacts. Browser reports, traces on failures, and screenshot attachments are under `playwright-report/` / `test-results/`. These generated artifacts are intentionally ignored. Original expected palettes and provenance remain tracked in `tests/fixtures/palette/`.

## Boundaries

- The Windows/Linux CI workflow is prepared but has not run remotely; nothing has been pushed. Linux execution and a separate full fresh-clone run remain outstanding. The isolated tarball installation is an executed clean consumer check, not a claim of full fresh-checkout CI validation.
- Source/playground checks use Quasar's usual `skipLibCheck: true`, because CLI preparation injects references to optional PWA/Electron tooling. The isolated tarball consumer explicitly uses `skipLibCheck: false` for both ESM/CJS declarations.
- Screenshots are review artifacts; computed-style/layout/interaction checks are the regression gates. Zoom uses a CSS 200% simulation. Reduced-motion tests verify interaction remains operable, not complete suppression of all inherited animation.
- The fixed 328px calendar can overflow smaller available containers. Explicit white plain notifications follow the themed foreground; the DOM cannot distinguish explicit white from Quasar's default white. Substring utility selectors retain the supplied patch's policy.
- The inherited document-wide boot observers have no new lifecycle/disposal redesign in this migration. Broader SSR, mobile browser and version combinations are not claimed as tested.
- Inscriva was inspected read-only and has not been migrated or modified. No package publication, external push, GitHub issue or PR creation was performed.
