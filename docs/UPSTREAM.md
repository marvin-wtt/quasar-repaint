# Upstream inspection

Initial inspection: 2026-12-13. This retains the original audit with an implementation update: both histories are now imported (`9dba265` core, `ec590e9` MD3E), with an independently buildable workspace in `58f5643`. The selected upstream commits are ancestors of `main`. Audit clones/downloads remain disposable under ignored `tmp/`; local builds no longer depend on them. No release has been pushed or published.

## Why four repositories were cloned

The two additional repositories are MD3E's existing palette dependencies, not proposed new public Quasar Repaint packages. They were cloned to resolve undeclared local links and verify the actual implementation and attribution rather than assuming that a registry version matched a sibling checkout.

| Repository / audit checkout | Purpose | Intended permanent integration | Maintenance effect |
| --- | --- | --- | --- |
| `anoyomoose/q2-fresh-paint-core`, `tmp/upstream-core` | Inspect source, tags, release differences and the core patch | Full upstream history and package source via a non-squashed subtree under `packages/core`, after agreement. The audit clone itself is disposable. | Review and merge core upstream revisions independently; preserve a contribution path back to core. |
| `anoyomoose/q2-fresh-paint-md3e`, `tmp/upstream-md3e` | Inspect SCSS/runtime/build source, patch behavior and palette links | Full upstream history and package source via a non-squashed subtree under `packages/md3e`, after agreement. The audit clone itself is disposable. | Review theme upstream revisions independently, retaining separate fixes and provenance. |
| `material-foundation/material-color-utilities`, `tmp/upstream-material` | Inspect the exact submodule revision and compare it with the incompatible registry release | An attributed, pinned snapshot of the required TypeScript source and license, built through a private adapter. No permanent full multi-language clone or imported full Git history is proposed. | We own reproducible snapshot refreshes, patch accounting and palette validation. Reassess a registry dependency when a compatible release exists. |
| `anoyomoose/ok-material-colors`, `tmp/upstream-ok-material-colors` | Identify the source/license behind the undeclared sibling link and verify published bundle parity | Pin npm `ok-material-colors@0.1.1`; do not import/fork its source or history. The audit clone is disposable. | Review pinned dependency updates, notices and output changes; no separate source fork to maintain. |

The inspected Inscriva checkout already existed locally and was not cloned by this audit. `@texel/color` was inspected through the packages that bundle it; no separate texel repository was cloned. See [the upstream workflow](UPSTREAM_WORKFLOW.md) for synchronization, selective PRs and README attribution.

## Proposed source baselines

| Package | Current `main`, proposed base | npm baseline / matching version tag |
| --- | --- | --- |
| Core | [`1e4c04f33411ef553de0e3de83da87ebec794865`](https://github.com/anoyomoose/q2-fresh-paint-core/commit/1e4c04f33411ef553de0e3de83da87ebec794865) | `0.1.7`, [`70e0077749d05e98699b8de800f4b5686c8a7202`](https://github.com/anoyomoose/q2-fresh-paint-core/commit/70e0077749d05e98699b8de800f4b5686c8a7202) |
| MD3E | [`b73d8c94ace9c9aa066a3295963b38e4927bb7ba`](https://github.com/anoyomoose/q2-fresh-paint-md3e/commit/b73d8c94ace9c9aa066a3295963b38e4927bb7ba) | `0.1.13`, [`8d50db1e65ec1695da4e6403e447ba8c2a525c9f`](https://github.com/anoyomoose/q2-fresh-paint-md3e/commit/8d50db1e65ec1695da4e6403e447ba8c2a525c9f) |

The npm `gitHead` values and local `v0.1.7` / `v0.1.13` tags agree with the release commits above. The current source manifests still carry those versions. Base selection remains conditional on subsequent clean builds and consumer tests.

The entire core diff from its release tag to `main` affects only `src/vite-plugin.ts`: the package-root, `appDir`, and Windows-path changes from [merged PR #1](https://github.com/anoyomoose/q2-fresh-paint-core/pull/1), with documentation. The entire MD3E diff affects only `src/theme/components/QDate.scss`: the width/min-width fix from [merged PR #1](https://github.com/anoyomoose/q2-fresh-paint-md3e/pull/1). Both PRs were contributed by `marvin-wtt`.

Core had no open issues or PRs in the inspected collections. MD3E had [Notify PR #2](https://github.com/anoyomoose/q2-fresh-paint-md3e/pull/2), head `dda8c733cdb1b4d3922854814746f72938d7f85c`, and [maintenance issue #3](https://github.com/anoyomoose/q2-fresh-paint-md3e/issues/3). Issue #3 had no comments. These observations do not establish that upstream is permanently abandoned.

## Exact artifact verification

Tarballs were downloaded using `npm pack` with exact versions and `--ignore-scripts`. SHA-1 and SHA-512 digests were independently calculated from downloaded bytes and matched npm metadata.

| Artifact | SHA-1 |
| --- | --- |
| `@anoyomoose/q2-fresh-paint-core@0.1.7` | `7f1f850fe822bb1a25b970bf473272ee52bd0975` |
| `@anoyomoose/q2-fresh-paint-md3e@0.1.13` | `429990a7308b0450129b67b774fd77ff590b5005` |
| `ok-material-colors@0.1.1` | `c6fe465f2bfd10f656aebdcb8c071a360ee2d4d1` |
| `@material/material-color-utilities@0.4.0` | `bf7151aadf482a2534ac03c8e746e17625c0ec51` |

Both supplied patch SHA-256 values match `PROJECT_PLAN.md`. Both also match the patch files in the local Inscriva checkout. `git apply --check --verbose --directory=tmp/patch-check patches/<filename>` checked every hunk against fresh copies of the exact unpacked artifacts, without skips or errors. No patch was applied to the application or upstream source.

The original core patch changes ESM JavaScript only. Its CJS artifact and declarations remain unpatched; the published declaration lacks `appDir`. Source-based builds must resolve this discrepancy.

Audit commands included full upstream `git clone`, `git log`/tag comparison, exact-version `npm view` and `npm pack --ignore-scripts`, `Get-FileHash`, the two `git apply --check` calls above, and `node tmp/audit.mjs` for digest/source-map comparisons and palette fixtures. An additional `node tmp/sass-audit.mjs` exploratory compilation attempt stalled without producing results and was terminated. No Sass compilation or Vite integration result is claimed from that attempt; repeat those checks in the isolated implementation toolchain rather than relying on the application's installed modules.

## Palette dependency resolution

### Material Color Utilities

MD3E records submodule commit [`91da30d89e70c3dc9575ec71a1ebe8874d881f29`](https://github.com/material-foundation/material-color-utilities/commit/91da30d89e70c3dc9575ec71a1ebe8874d881f29). A complete local checkout was inspected at that revision.

Although its TypeScript manifest says `0.4.0`, it is **not equivalent to npm `0.4.0`**. The registry release lacks `SchemeCmf`, and its `SpecVersion` is `'2021' | '2025'`. MD3E imports `SchemeCmf` and constructs schemes with `'2026'`. Substituting the npm release would break this implementation or change its palette behavior.

All 38 Material TypeScript source files embedded in MD3E's published shared-chunk source map match the recorded submodule checkout, after CRLF normalization. This provides considerably stronger baseline evidence than a matching manifest version. It does not replace rebuilt-output tests.

Recommendation: commit an attributed snapshot of the required TypeScript source tree at this revision, with the original license and a provenance/update document. Build it through a private workspace adapter and bundle the required JS into MD3E. Keep upstream source separate from our build configuration. This avoids recursive-clone requirements, a large upstream multi-language checkout, and reliance on an unpublished registry API. Do not copy built baseline JS as the maintained implementation.

The follow-up [official npm replacement investigation](MATERIAL_NPM_REPLACEMENT.md) distinguishes the exact CMF/2026 API blockers from ESM/declaration packaging defects, reviews upstream issues #175/#195/#186 and related PRs, and links a local replacement tracking-issue draft. The vendor remains unchanged during that investigation.

### OkLAB library

Source: [anoyomoose/ok-material-colors](https://github.com/anoyomoose/ok-material-colors), current head `6b3639cea5a6e401f133355aedac02d724034d88`, version `0.1.1`. The registry package exists.

MD3E's source map includes the entire linked `ok-material-colors/dist/index.js`. That embedded content matches npm `ok-material-colors@0.1.1` after CRLF normalization. Pinning this exact registry version therefore resolves the unrecorded sibling dependency without guessing its algorithm. Its bundle already includes `@texel/color@1.1.11`; its manifest also declares a dependency on `@texel/color`.

Together with MD3E's own palette generator, all 40 sources in the inspected shared-chunk map matched their proposed references. The audit also executed the published `generatePaletteFromHex` API for 240 cases: both backends, ten schemes, three contrast levels, and four seeds. All emitted token values passed a six-digit hex-format check. Full outputs are retained outside ignored temporary directories in [`tests/fixtures/palette/baseline.json`](../tests/fixtures/palette/baseline.json), with matrix/provenance/digests in [`baseline.meta.json`](../tests/fixtures/palette/baseline.meta.json) and a [reproduction guide](../tests/fixtures/palette/README.md). The retained data matches the original temporary fixture byte for byte. `node scripts/palette/generate-baseline.mjs --tarball tmp/artifacts/anoyomoose-q2-fresh-paint-md3e-0.1.13.tgz` independently regenerated and verified all 240 cases from the integrity-checked original archive. This is a baseline fixture, not proof of contrast quality or correctness of the future build.

### Notices

Both primary repositories contain MIT licenses naming Anoyomoose. MD3E's license also contains Apache-2.0 terms for Material Color Utilities and MIT terms for Matt DesLauriers' `@texel/color`. The OkLAB repository contains its own MIT notice plus the texel notice. Include these actual notices in distributed packages; add explicit attribution for bundled OkLAB code. The Material checkout had no root `NOTICE` file. Audit the final bundled dependency closure and preserve relevant source headers when implementing. GitHub's automatic `NOASSERTION` classification for the OkLAB repository is not a substitute for reading its license.

## Consumer baseline

Read-only inspection found `C:/Users/Marvi/WebstormProjects/Inscriva-main`, an npm workspace. Its lockfile records:

| Dependency | Locked version |
| --- | --- |
| Fresh Paint core / MD3E | `0.1.7` / `0.1.13` |
| Quasar | `2.35.3` |
| `@quasar/app-vite` | `3.10.4` |
| Frontend/root Vite | `8.3.8` |
| Vue | `3.5.45` |
| Sass / Sass Embedded | `1.108.2` / `1.108.2` |

The backend has a separate Vite `8.4.0`; it is not the frontend target. Inscriva requires Node >=24. Its Quasar configuration uses the package boot entry and `freshPaint` with `md3eTheme`, HCT `tonalSpot`, contrast 0, and a custom warning seed. The source checkout was inspected only; no application build or migration was performed.

## History import proposal

At the initial audit this workspace had no commits and contained staged and unstaged owner work. It was preserved in the initial snapshot before the two upstream histories were imported. The procedure below records the selected import/update strategy.

After architecture agreement, add distinct `upstream-core` and `upstream-md3e` remotes, fetch without pushing, and use non-squashed `git subtree add --prefix=packages/core ... <pinned-sha>` and the corresponding MD3E import. Keep imports separate from workspace/build conversion and fixes. Preserve licenses and useful docs. Replace the imported nested Material gitlink with the recorded vendor snapshot as a separate documented conversion; do not leave a misplaced nested `.gitmodules` registration.

Future updates: fetch each upstream separately, review the candidate SHA and diff, merge it with `git subtree merge --prefix=<package> <reviewed-sha>` without squashing, resolve package conversion conflicts explicitly, update this provenance record, and run regression/packed-consumer checks. Material snapshot updates follow their own pinned-revision diff and palette-parity review. Do not rewrite shared history or automatically merge upstream changes.

Selective contributions use an upstream-based branch and only the chosen fix commits from a subtree split, not the entire split branch. [The detailed workflow](UPSTREAM_WORKFLOW.md) distinguishes the tested design from the repository's current uninitialized history and documents the required review before any push.
