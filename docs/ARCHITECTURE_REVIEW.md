# Proposed implementation approach

Status: architecture and upstream workflow approved by the owner; public scope selected as `@inscriva`. This document retains the design rationale. See [validation](VALIDATION.md) for implemented checks and outstanding limits, [upstream evidence](UPSTREAM.md) and the [per-patch ledger](PATCH_MIGRATION.md).

## Recommendation

Keep one repository and two independently publishable packages: a generic Node/Vite theming engine and the MD3E theme/runtime. The separation reflects real execution boundaries, allows other themes to use core, and avoids making the generic plugin depend on Vue or Quasar. A single combined package would simplify installation slightly but couple unrelated consumers and releases. Two separate repositories would add coordination overhead without improving these boundaries.

Keep the existing functions, theme name `md3e`, override precedence, boot/palette/component entry points and supported ESM/CJS behavior. Do not add a framework abstraction, a third public palette package, or rewrite the Sass system during the migration. Core may retain its Vite peer; it has no Vue/Quasar runtime imports.

Use a private workspace root, `packages/core`, `packages/md3e`, `apps/playground`, and an attributed private Material vendor adapter. Use pnpm with a pinned version and one committed lockfile. Upstream's `link:` dependencies are not themselves a reason to choose pnpm; explicit workspace relationships, deterministic dependency resolution and packed-manifest rewriting are the useful reasons. Inscriva continues to use npm, which is also the first isolated-consumer installer to test. No Nx/Turborepo is needed for this size of repository.

Retain tsup initially, pinning its toolchain after a compatibility build. Verify declaration generation with the chosen TypeScript version; the current scaffold's TypeScript 6 does not prove that upstream's tsup/declaration pipeline supports it. Pin Node 24 for development and CI to match the first consumer. Document package engine requirements separately from the build-tool version.

Start the fork on its own prerelease version line, proposed `0.1.0-alpha.0`, then promote after package and consumer acceptance. Both packages may start there while retaining independent future versions. Preserve useful APIs without treating upstream's `0.1.x` numbers as a compatibility guarantee.

## Changes to the supplied plan

1. **Resolve dependencies before restructuring palette code.** Pin `ok-material-colors@0.1.1`; its bundle matches the published baseline. Vendor Material TypeScript at the recorded commit: registry `0.4.0` lacks the 2026 API. Keep algorithms unchanged and compare rebuilt palettes against saved published outputs.
2. **Make declarations self-contained.** Published MD3E `.d.ts` files import and re-export `SchemeConfig`, `RelativeSaturation` and presets from `ok-material-colors`, which exists only in devDependencies. JS bundling does not fix that. Prefer declaration bundling/inlining of the public OkLAB shapes; retain runtime bundling. If tooling cannot produce correct declarations, use an explicit pinned production dependency instead and account for its package/runtime cost. Verify using an isolated consumer with `skipLibCheck: false`. Check conditional ESM/CJS declaration resolution as well as file existence.
3. **Adapt M5/M6 to existing menu variants.** A literal port breaks the vibrant selected-foreground pairing. Introduce a private selected-foreground CSS property rather than duplicating a hardcoded color across increasingly specific rules. Test both variants and preserve established patch behavior.
4. **Treat Quasar source structure as a compatibility contract.** The plugin relies on regexes matching Quasar's prepended variable import and core-utilities marker. Its fallback appends overrides after utilities, changing precedence silently. Its `components/` heuristic can also misidentify unrelated Sass. First characterize the actual Quasar CLI pipeline, then tighten detection and add diagnostics for missing markers. Do not advertise a broad version range based only on the current peer range.
5. **Start with one representative Quasar CLI consumer.** Match Inscriva's locked stack: Quasar 2.35.3, app-vite 3.10.4, Vite 8.3.8, Vue 3.5.45, Sass implementations 1.108.2. A small branded-neutral CLI playground exercises the real boot and Sass pipeline; source-mode/dist-mode fixtures supplement it. Add older compatibility combinations only after the baseline is stable.
6. **Separate package readiness from publishing automation.** Build, pack, validate, and produce local artifacts first. Add CI and release preparation without credentials or automatic publication. A manually triggered workflow is not by itself a substitute for the owner's explicit approval to publish or push.

## Additional engineering concerns

### Core integration

Ancestor package discovery is suitable for nested Vite roots, not arbitrary workspace discovery. Explicit `appDir` is the documented solution when Vite starts at the workspace root.

The custom Sass importer claims file URLs and applies strip rules broadly; verify that it composes with existing importers and respects unrelated imports. Relative resolution has hand-written Sass partial logic that deserves real integration fixtures. Test modern Dart Sass and Sass Embedded through Vite, rather than only calling transform hooks.

Check CRLF before marker matching, Sass string escaping, symlinks, repeated hook invocation, and theme-name collisions. Existing generated variables live in `.quasar` with predictable names; simultaneous builds/configurations can overwrite them. Initially document the build boundary and avoid needless rewrites when content is unchanged. Characterize override add/remove behavior during dev: initial directory discovery occurs in `configResolved`, so new override files may require a restart unless explicit watch handling is added.

Do not silently migrate all `@import` to `@use`: the current variable override model and Quasar source depend on import semantics. Sass documents [import deprecation and removal in Dart Sass 3](https://sass-lang.com/documentation/breaking-changes/import/). Record a future compatibility boundary and keep the first migration on a tested Sass version.

### Theme/runtime

The 328px date minimum may overflow constrained viewports or zoomed layouts; retain the merged behavior while testing before proposing responsive changes. `:has()` is already a theme-wide requirement, so M7 does not introduce that requirement. Browser support must reflect the complete stylesheet, not just the patches.

The boot file mutates Quasar component prop defaults globally and creates document-wide mutation/resize observers. Its observer setup has no disposal/idempotence guard, and removed fields are not explicitly unobserved. Review dev reload, app remount and SSR guards as a separate runtime hardening increment; retain the documented opt-in boot behavior. Do not turn this migration into a replacement component system.

Current theme source has no `prefers-reduced-motion` rules found in the inspection. Test whether Quasar's utilities cover affected transitions; do not claim Expressive motion already meets reduced-motion expectations. Add focused improvements as a separately reviewed behavior change.

Use a portable Node asset copy step with the same build/watch behavior. Avoid races between clean builds and component/boot outputs; copy assets after all JS builds finish, and keep copied TypeScript boot source out of the public asset surface where unnecessary. Add deliberate `/theme/*` asset exports and decide how to support existing documented `/dist/theme/*` Sass paths; the current export map does not advertise them. Test actual Sass/Vite resolution.

### Independent maintenance

Keep both histories using non-squashed subtree imports, with separate upstream remotes and documented update commands. Prepare upstream PRs on branches based on the original repositories and cherry-pick only selected fixes from subtree splits; do not push a split containing downstream packaging/branding. [The upstream workflow](UPSTREAM_WORKFLOW.md) records the local round-trip test, commit separation and contribution process. A source snapshot without imported histories would make later reviews and attribution harder. Do not import generated upstream playground artifacts.

Retain MIT attribution and bundled Apache/MIT notices in actual tarballs. Credit Anoyomoose prominently at the top of the main README and each published package README, with links to the original repositories and a clear statement of independent maintenance. The root README now does so; package README attribution will accompany the imports. Keep the library independent of Inscriva's application licensing, branding and seed colors.

Retain the original palette baseline and provenance in `tests/fixtures/palette`, with its generator in `scripts/palette`, rather than depending on ignored audit outputs. The retained 240-case fixture has been independently reproduced from the exact original tarball; comparing rebuilt fork output against it remains an implementation step.

## Incremental delivery and acceptance

1. Preserve the existing repository snapshot, import the two pinned upstream histories, and document provenance. No behavioral edits in the imports.
2. Establish workspace manifests, names, toolchain, vendor build, source-based ESM/CJS/declaration builds, portable assets and exports. Pack and install into an external npm consumer before CSS changes. Gate on absence of sibling/workspace references in published manifests and unresolved types.
3. Retain C1-C4/M1 with regression coverage; port M2-M8 in small coherent changes, handling the menu variant conflict explicitly. Record each ledger result and test.
4. Add the CLI playground and browser checks for affected states in light/dark modes, keyboard/focus, computed color/layout, scrolling, narrow screens, zoom and runtime palette switching. Compare rebuilt palette outputs to the published baseline, extending cases for custom configs/seeds. Smoke all six wrappers and the boot entry.
5. Add Windows/Linux CI, package checks, version/changelog preparation, migration documentation and release instructions. Do not claim Linux validation until it actually runs. Produce reviewable local tarballs and report commands/results.
6. Perform a separate Inscriva migration only after package validation and owner agreement on that consumer change. Update imports, install tarballs or approved releases, then remove only these two patches after testing.

## Decisions for the owner

- Confirm the monorepo/two-package boundary, private vendor snapshot, pinned OkLAB dependency and focused M5/M6 variant correction.
- Owner-selected public names: `@inscriva/q2-fresh-paint-core` and `@inscriva/q2-fresh-paint-md3e`, keeping this repository named `quasar-repaint`. Publishing authorization is separate from the chosen scope. Repository metadata must use the actual eventual public remote; no repository URL is assumed during local preparation.
- Confirm the independent `0.1.0-alpha.0` starting line and initial Inscriva-aligned version matrix.

Release credentials, public repository creation, pushing and npm publication are not prerequisites for local implementation and remain outside the authorization given so far.
