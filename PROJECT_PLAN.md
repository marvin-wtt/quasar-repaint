# Codex handover: maintainable Fresh Paint / MD3 Expressive fork

**Status:** Proposed implementation plan, not an implemented fork.  
**Prepared:** 2026-12-13  
**Primary consumer:** Inscriva, an AGPL-3.0-only application using Quasar 2, Vue 3 and Vite.

## 1. Objective and background

Inscriva currently consumes the Fresh Paint theming engine and the Material Design 3 Expressive (MD3E) theme. The upstream packages have had irregular development/release activity. Several local fixes are currently maintained through `patch-package` against published npm artifacts. The owner wants to continue improving the theme and publish independently maintained npm versions, while retaining the ability to incorporate upstream changes and contribute generally useful fixes upstream.

The goal is to replace recurring patches to installed dependencies with maintainable, versioned library source and reproducible releases. This should be a standalone open-source library, not a copy of the Inscriva application or a theme hardcoded to its branding.

Upstream repositories:

- Core: https://github.com/anoyomoose/q2-fresh-paint-core
- MD3E: https://github.com/anoyomoose/q2-fresh-paint-md3e

The baseline npm versions used by the supplied patches are:

- `@anoyomoose/q2-fresh-paint-core@0.1.7`
- `@anoyomoose/q2-fresh-paint-md3e@0.1.13`

Upstream `main` currently has those same versions in its manifests, but it contains fixes not necessarily present in the published tarballs. Do not equate a manifest version with a released artifact or assume that upstream is permanently abandoned.

## 2. Recommended architecture and decisions

**Recommendation:** One repository (monorepo), two independently publishable packages. Preserve the separation between generic build-time theming and MD3E-specific styles/runtime behavior. Do not merge the two implementations into one package merely to reduce the dependency count.

- Core: a Vite plugin (`freshPaint`) and shared types (`FreshPaintOptions`, `ThemeDescriptor`). It intercepts Quasar Sass compilation, injects theme variables and overrides, and supports multiple themes. No browser runtime, Vue or Quasar dependency.
- MD3E: `md3eTheme()` returns a `ThemeDescriptor`; theme SCSS, palette generation, boot file, and optional Vue component wrappers live here. Its root entry imports the core's `ThemeDescriptor` type. Keep the compatible core peer dependency and separate runtime entry points.
- Adopt a shared lockfile, workspace-level CI, consistent tooling and a consumer playground. Keep the packages usable independently.
- Retain the existing public APIs, theme name `md3e`, override conventions, and ESM/CJS/declaration exports for the first release wherever possible. A scope change is expected; avoid unrelated breaking API changes.

Proposed layout (names and tooling are recommendations, not final owner decisions):

```text
quasar-fresh-paint/
├── packages/
│   ├── core/
│   │   ├── src/
│   │   ├── package.json
│   │   └── tsup.config.ts
│   └── md3e/
│       ├── src/
│       │   ├── theme/
│       │   │   └── components/
│       │   └── components/
│       ├── package.json
│       └── tsup.config.ts
├── playground/
├── docs/
│   ├── UPSTREAM.md
│   └── PATCH_MIGRATION.md
├── .github/workflows/
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── README.md
└── LICENSE
```

A workspace using pnpm is a reasonable default because upstream uses `link:` dependencies, but inspect existing tooling and choose one package manager consistently. Do not introduce multiple lockfiles. The playground may instead live under `apps/playground/`. Retain useful upstream documentation and demos; do not blindly import large generated playground artifacts.

Example npm names (not yet approved or availability-checked):

- `@<owner-scope>/q2-fresh-paint-core`
- `@<owner-scope>/q2-fresh-paint-md3e`

Use a personal or dedicated project scope if the library should remain independent of Inscriva. An `@inscriva` scope is another option, if the owner controls it. Do not publish under the original author's namespace or suggest this is an official upstream release.

## 3. Supplied patches and upstream reconciliation

The original patch files accompany this handover and are the authoritative record of local modifications. Both are standard `patch-package` diffs targeting `node_modules`, not upstream source files.

| Patch | Target artifact |
| --- | --- |
| `@anoyomoose+q2-fresh-paint-core+0.1.7.patch` | `dist/index.js` |
| `@anoyomoose+q2-fresh-paint-md3e+0.1.13.patch` | Five SCSS files under `dist/theme/components/` |

### Important preliminary findings

Inspection of upstream `main` on 2026-12-13 found that:

- Core's [`src/vite-plugin.ts`](https://github.com/anoyomoose/q2-fresh-paint-core/blob/main/src/vite-plugin.ts) already contains the `appDir` option, package-root lookup, and path normalization changes represented in the core patch.
- MD3E's [`src/theme/components/QDate.scss`](https://github.com/anoyomoose/q2-fresh-paint-md3e/blob/main/src/theme/components/QDate.scss) already sets both `width` and `min-width` to `328px`.
- Inspection of `QDialog.scss`, `QItem.scss`, `QMenu.scss`, and `QNotify.scss` on MD3E `main` did not find the supplied fix selectors. Their equivalent behavior must still be checked before porting.

These are source observations, not proof of npm publication or passing tests. Recheck the exact selected upstream revisions and published tarballs. Do not apply a fix a second time just because it exists in a patch file.

### 3.1 Core: workspace root and Windows path handling

Port or retain the following in `packages/core/src/vite-plugin.ts`. The patch modifies generated ESM JavaScript only; the upstream source currently appears to contain the corresponding changes.

| ID | Behavior in the patch | Required regression coverage |
| --- | --- | --- |
| C1 | Import `parse` from Node's path module. Add `findPackageRoot(startDir)` that resolves the path, walks parent directories until the nearest `package.json`, and falls back to the original resolved directory if none exists. | Nested Vite root, ordinary app root, filesystem-root termination, no-package fallback. |
| C2 | Set `appDir` to `resolve(config.root, options.appDir)` when provided; otherwise call `findPackageRoot(config.root)`. Resolve `userThemeDir` and generated `.quasar` paths against that app directory. | Explicit relative/absolute app path; nested app source root; generated variables and overrides located in the correct app. |
| C3 | Add `toPosixPath(p)`, replacing backslashes with `/`. Normalize every collected Sass import path: user pre-variables, generated variables, user variables, package variables, user post-variables, selected component overrides and base theme files. | Actual Windows paths and imports, Linux paths, spaces in paths, preserved precedence and user override behavior. |
| C4 | Normalize the query-stripped Vite module ID before extension checks and Quasar entry matching; keep existing query-based Vue style detection. | Windows and POSIX Quasar entry IDs; `.sass`, `.scss`, Vue `lang.scss`/`lang.sass`; ordinary JS ignored. |

Check the public `FreshPaintOptions.appDir?: string` type and generated declarations, not just JavaScript output. The original patch did not modify CJS or declarations. Building from TypeScript must generate consistent ESM/CJS and typings.

**Root detection caveat:** Walking upward finds the nearest ancestor manifest, not an arbitrary nested workspace. If Vite's root is the monorepo root, auto-detection may select the workspace root rather than the application. Document explicit `appDir` for this case and test it. Do not claim generic workspace discovery works without configuration.

### 3.2 MD3E: component styling fixes

The source equivalents live under `packages/md3e/src/theme/components/`. The `dist/theme/` directory is generated/copied at build time and must not become the source of truth.

| ID | File | Exact patch intent / implementation | Verification |
| --- | --- | --- | --- |
| M1 | `QDate.scss` | `.q-date`: set `width: 328px` and `min-width: 328px`; allows the MD3E calendar cells and padding to fit. | Calendar layout with no folded cells or clipped controls; narrow viewport/zoom behavior. Already present on inspected upstream `main`. |
| M2 | `QDialog.scss` | `.q-dialog-plugin .q-card__section + .q-card__section.q-dialog-plugin__form`: add `padding-top: 8px`. Prevent scrollable prompt/options sections from clipping floating outlined labels. | Quasar Dialog plugin prompt and options; floating label visible when focused and populated, scroll still works. |
| M3 | `QItem.scss` | Increase specificity for dark active items and active router links: `.q-item--dark.q-item--active .q-item__section--side:not(.q-item__section--avatar)` and `.q-item--dark.q-router-link--active .q-item__section--side:not(.q-item__section--avatar)` set `color: inherit`. | Active side icons/text in dark mode inherit foreground; inactive items and avatar sections remain unchanged. |
| M4 | `QMenu.scss` | `.q-menu > .q-list > *`: `flex-shrink: 0`. Keep items at content height in max-height scrollable menus. | Two-line items remain two lines, scrolling works, no overlap. |
| M5 | `QMenu.scss` | Dark active item/router-link side sections within menus: same selector pattern as M3, prefixed with `.q-menu`; set `color: var(--md3-on-tertiary-container)`. | Active menu options and router links in dark mode use the correct foreground. |
| M6 | `QMenu.scss` | `.q-menu .q-item--active[class*="text-"]`: `color: var(--md3-on-tertiary-container) !important`; counter Quasar's selected-option text utility, which is also important. | Selected QSelect option contrast, keyboard focus, light/dark mode; unselected/custom color cases. |
| M7 | `QMenu.scss` | `.q-menu:has(> .q-date, > .q-time)`: `padding: 0`, `border-radius: $md3-corner-extra-large`, `background: transparent`. `.q-menu:has(> .q-color-picker)`: `padding: 0` only. Remove unwanted menu framing when pickers render their own surfaces. | QPopupProxy menus with QDate, QTime, QColor; preserve elevation and intended clipping, ordinary menus unchanged. |
| M8 | `QNotify.scss` | `.q-notification.text-white:not([class*='bg-'])`: `color: var(--md3-inverse-on-surface) !important`; override default white text for plain notifications. Typed notifications continue using `base.scss` mappings. | Plain notifications in both modes; positive/negative/warning/info and explicit background/text colors do not regress. |

Review the broad substring class selectors in M6 and M8, use of `!important`, `:has()` browser support, fixed date-picker width, and interactions with the upstream CSS cascade. These are review topics, not authorization to remove or silently alter the existing behavior. If a more targeted solution is warranted, document the change and prove equivalent behavior with tests. Keep general library fixes separate from Inscriva-specific preferences.

## 4. Implementation sequence

### Phase A — Inspect, baseline and preserve upstream history

1. Inspect the working repository, existing files, Git status, tooling and any `AGENTS.md` instructions. Do not overwrite existing work. If the agent has access to Inscriva, inspect its lockfile, Quasar config, patch files and package manager to establish the actual consumer versions.
2. Fetch both upstream repositories. Inspect tags, history, open PRs/issues and exact commit SHAs; identify the source revisions used for the published npm versions where possible.
3. Download/unpack the two exact original npm tarballs in temporary directories, using a pinned version. Verify each supplied patch applies to its expected artifact using the appropriate patch mechanism. Do not edit the installed consumer as the migration implementation.
4. Choose upstream base commits deliberately. Prefer the latest suitable upstream source if it includes the already-fixed behavior and passes regression checks. Record URLs, full commit SHAs, version information and differences from the released artifacts in `docs/UPSTREAM.md`.
5. Import both histories under `packages/core/` and `packages/md3e/` using a documented approach (e.g. non-squashed subtree imports or another history-preserving approach). Establish named remotes or reproducible fetch instructions for both upstreams. Document exactly how future upstream merges will be performed; preserve original attribution and avoid destructive history rewriting of shared branches.

### Phase B — Make the monorepo independently buildable

1. Set up workspace manifests, package names, shared lockfile, pinned Node/package manager versions, and top-level commands for build, lint/type checks and tests. Build the core before MD3E to satisfy type generation.
2. Replace MD3E's local core link with an appropriate workspace relationship, updating its peer range and type imports to the new core package. Ensure published peer/dependency metadata contains real semver ranges, not `link:`, `file:` or unresolved workspace references.
3. Resolve upstream's external local build dependencies before declaring the migration complete:

   - MD3E has a Git submodule at `vendor/material-color-utilities` pointing to https://github.com/material-foundation/material-color-utilities, with a dev dependency linked to its `typescript` directory.
   - MD3E also uses `ok-material-colors` through `link:../ok-material-colors`. Identify its exact source, revision, license and whether it is available as a suitable npm release. Do not assume a compatible registry version exists.
   - Upstream `tsup.config.ts` bundles both palette libraries via `noExternal`. Preserve the existing palette algorithms and verify output parity when resolving these links. Prefer pinned dependencies or pinned, buildable vendor sources; never depend on an undeclared sibling checkout on a developer's machine.
   - If the submodule is retained, relocate/register it correctly at the monorepo root and ensure recursive checkout/build works. If replacing it, verify the upstream-required revision and generated output.
   - Replace the Unix-only `cp -r src/theme dist/` build step with a portable equivalent (e.g. Node `fs.cp`) that retains all required SCSS assets. Verify the boot output remains available.

4. Preserve package exports: core root; MD3E root, `/boot`, `/palette`, and `/components/Md3eBtn`, `/components/Md3eBtnGroup`, `/components/Md3eFab`, `/components/Md3eFabAction`, `/components/Md3eToolbar`, `/components/Md3eSlider`. Keep Vue and Quasar external to the runtime bundles.
5. Check every documented consumer import, including Sass asset imports and local theme overrides. Some upstream documentation references deep `dist/theme/...` imports; check actual package export-map and Sass resolver behavior rather than assume they work. Make any necessary public asset exports deliberate and documented.

### Phase C — Reconcile and migrate the patches

1. Create a migration ledger (`docs/PATCH_MIGRATION.md`) with one entry per C1–C4 and M1–M8, recording whether it was already upstream, ported, replaced by an equivalent fix, or blocked. Include source path, commit/revision and test.
2. Port missing changes into TypeScript or SCSS source, retaining meaningful explanatory comments. Do not manually patch `dist` or `node_modules`; regenerate build output.
3. Use small logical commits for each fix or coherent set of related fixes. Keep the initial upstream import, workspace conversion, namespace changes and behavioral modifications separate where practical.
4. Compare the rebuilt fork against the patched original packages, including palette output and the affected rendered states. An exact byte-for-byte match of built JS is not required; equivalent behavior is.

### Phase D — Test a standalone consumer

Create or adapt a small real Quasar playground using both packages as a consumer. Keep it independent of production application data and branding.

Required checks:

- Clean install and build from a fresh checkout, including vendor dependencies, on Linux and Windows.
- Unit/fixture tests for core path normalization, app-root discovery, explicit root overrides, Sass injection order, and component/base override semantics.
- A real Quasar Vite build that exercises the default theme, user override directory, and any source/dist Sass modes advertised as supported.
- Browser tests (e.g. Playwright) covering M1–M8 in light and dark modes. Use assertions on computed styles, layout, scrolling, focus and foreground/background contrast; add stable screenshots for useful regression cases.
- Smoke tests for palette generation and runtime switching; check representative palette output against the baseline. Verify the boot file, wrapper components, and normal Quasar components.
- Keyboard navigation, visible focus, contrast and zoom/mobile checks, particularly dialogs, menus, notifications and picker controls. Include reduced-motion behavior where supported.
- Build/package checks: run `pack`, inspect file lists, check JS/declarations/SCSS assets, and install the generated tarballs in an isolated consumer outside the workspace. Test ESM/CJS entry points as advertised and actual Quasar boot resolution. Ensure there are no hidden workspace/sibling path dependencies.

Use the actual Inscriva Quasar/Vite versions as the first target when available. Upstream core advertises Vite `^5.4.3 || ^6.0.0 || ^7.0.0 || ^8.0.0`; MD3E advertises Quasar `^2.0.0`, Vue `^3.0.0` and core `^0.1.7`. Do not claim that every combination is tested. Document what was tested and expand the compatibility matrix pragmatically.

### Phase E — Release engineering and documentation

1. Add CI for pull requests and main: frozen lockfile install, build, type checks, tests, and package smoke checks. Pin tool versions and use least-privilege workflow permissions.
2. Configure independent semver versions and changelogs (e.g. Changesets or another simple automated release approach). The two packages do not need matching version numbers; use coherent peer ranges and coordinated releases when required. For the first release, agree on a new scope and version strategy with the owner rather than reuse upstream's version as an implicit compatibility guarantee.
3. Prepare npm publishing with explicit public access for scoped packages, provenance/trusted publishing (OIDC) where supported, and the correct registry configuration. Verify current npm/GitHub Actions requirements before wiring this up. Publish core before MD3E when MD3E requires a newly published core version. Ensure the release workflow runs only on a deliberate release event or approved manual dispatch, not every push.
4. Document installation, configuration, theme overrides, compatibility, migration from the original packages, release process, and upstream policy. Explain that this is an independently maintained derivative, not an official release.
5. Keep original MIT copyright/license notices for both packages. MD3E's LICENSE also includes Apache-2.0 terms for bundled `@material/material-color-utilities` and MIT terms for bundled `@texel/color`. Preserve these, any required NOTICE files and modification notices, and verify licensing/attribution for `ok-material-colors` and any other bundled code. Include required notices in the actual npm tarballs. Do not relicense upstream code as AGPL simply because Inscriva is AGPL-3.0-only.

Do not create a public repository, publish to npm, push to upstream, or configure real credentials without explicit authorization. A working release configuration and locally tested tarballs are sufficient for this stage.

### Phase F — Inscriva migration (separate consumer change)

Once the packages have been validated and the owner approves distribution:

1. Install the two released packages from the new namespace (or locally packed tarballs for pre-release testing).
2. Update the existing imports in `quasar.config`, the boot entry, component and palette imports, and SCSS asset references. Preserve the actual app theme options and local overrides. Use explicit `appDir` if required.
3. Update the app lockfile and verify there is one intended compatible core installation and no remaining original dependencies through the new packages.
4. Remove only the two corresponding Fresh Paint `patch-package` files after verifying the new artifacts contain their behavior. Do not remove unrelated patches or uninstall `patch-package` if still needed elsewhere.
5. Test Inscriva's dev and production builds and affected UI states. Perform the migration in a dedicated commit/PR to enable rollback to the old versions and patches.

If no Inscriva checkout is accessible, provide the exact migration instructions and identify consumer testing as outstanding; do not pretend it was tested.

## 5. Long-term maintenance strategy

- Keep upstream remotes and base revisions documented. Periodically review upstream source, releases and PRs rather than automatically merging untested changes.
- Bring in changes package by package. Re-run compatibility and visual regression tests on every synchronization. Drop local changes only when equivalent upstream behavior is verified.
- Contribute generally useful fixes back to the original repositories when appropriate; keep downstream releases independent of whether or when PRs are merged.
- Maintain a small issue tracker and changelog for bugs, compatibility and features. Avoid a large-scale Sass or Quasar rewrite as part of the initial migration.
- If upstream becomes regularly maintained again, reassess whether to continue the derivative, contribute remaining improvements, or migrate back. Maintain rollback paths and transparent release notes.

## 6. Definition of done for the initial implementation

- [ ] Both upstream sources and their history/provenance are preserved and documented in a single maintainable repository.
- [ ] Core and MD3E remain separate, independently packable packages with a compatible peer relationship.
- [ ] Every patch change C1–C4 and M1–M8 is accounted for in source and regression tests; no duplicate fixes.
- [ ] Clean builds are reproducible without ad-hoc local links or undeclared sibling directories.
- [ ] Public entry points, generated types, boot code, theme assets, runtime palette and normal Quasar styles function in an isolated tarball consumer.
- [ ] Windows and Linux builds, key UI regression scenarios, and the declared tested consumer versions pass, or any unavailable checks are explicitly reported.
- [ ] All necessary license/attribution files are retained in source and distributed artifacts.
- [ ] Release workflow, documentation, package names and versioning are ready for owner review.
- [ ] Inscriva migration is documented; actual integration and patch removal are performed only once verified in the consumer repository.

## 7. First task for Codex

Read this document and both patch files. Start with Phase A: inspect the actual repositories, published tarballs and source differences. Return a concise implementation proposal, selected upstream revisions, the per-patch reconciliation ledger, and any blockers or architectural decisions needing owner approval. Evaluate the monorepo recommendation critically rather than treating it as an immutable requirement. Do not publish or push anything externally.

After the owner approves the architecture and release scope, implement Phases B–E in small reviewable changes and report the exact commands/tests run, their results, remaining risks, and the migration steps for Inscriva. Do not declare a test passing unless it was actually executed.

Open decisions: final repository/name and npm scope; initial versioning policy; exact upstream baselines; how to acquire/build `ok-material-colors` and pinned material-color-utilities; tested version matrix; access to Inscriva and release credentials. This handover did not clone or build either repository, verify npm tarballs, run regression tests or determine exact upstream commit SHAs. Those are implementation tasks, not completed findings.

## Reference files

- [Core source and API](https://github.com/anoyomoose/q2-fresh-paint-core/blob/main/src/vite-plugin.ts)
- [Core package manifest](https://github.com/anoyomoose/q2-fresh-paint-core/blob/main/package.json)
- [MD3E entry point](https://github.com/anoyomoose/q2-fresh-paint-md3e/blob/main/src/index.ts)
- [MD3E package manifest](https://github.com/anoyomoose/q2-fresh-paint-md3e/blob/main/package.json)
- [MD3E build config](https://github.com/anoyomoose/q2-fresh-paint-md3e/blob/main/tsup.config.ts)
- [MD3E submodule declaration](https://github.com/anoyomoose/q2-fresh-paint-md3e/blob/main/.gitmodules)
- [Core license](https://github.com/anoyomoose/q2-fresh-paint-core/blob/main/LICENSE)
- [MD3E license](https://github.com/anoyomoose/q2-fresh-paint-md3e/blob/main/LICENSE)

Original patch SHA-256 checksums (for handover integrity):

```text
97cd9ebf4833168c3eff066e5b74b64bfebbe029e48bfcdcc94867e292aed271  @anoyomoose+q2-fresh-paint-core+0.1.7.patch
7e43feaeff1caed9aeabe09d052cc9d5506b0637018860e1d05b6644d7067fdc  @anoyomoose+q2-fresh-paint-md3e+0.1.13.patch
```
