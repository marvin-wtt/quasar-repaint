# Replace the vendored Material Color Utilities snapshot with a compatible official npm release

Status: **local tracking-issue draft; not submitted to GitHub**.

## Problem and intended result

Quasar Repaint's `@inscriva/q2-fresh-paint-md3e` currently bundles a private TypeScript snapshot of Google's Material Color Utilities at `91da30d89e70c3dc9575ec71a1ebe8874d881f29`. Replace that snapshot and private build adapter with an exact, lockfile-pinned official `@material/material-color-utilities` npm dependency once it preserves our complete public palette behavior and package compatibility.

Keep the current vendor implementation unchanged until a candidate passes review. Do not replace it with a community fork, remove CMF support, cast unsupported specification values, patch installed npm artifacts, or regenerate the original expected palettes to make a candidate pass.

## Current blockers, verified 2026-12-13

Official npm `latest` is 0.4.0, published January 21, 2026:

- The package lacks `SchemeCmf` and the CMF/2026 implementation. Our unchanged generator fails bundling on its `SchemeCmf` import, and its `'2026'` constructor argument fails type checking.
- Native root ESM import fails with `ERR_MODULE_NOT_FOUND`: ten runtime imports lack `.js` extensions. Fifteen declaration imports also fail strict NodeNext checking. Deep imports are blocked by the root-only export map.
- Our bundler can resolve the extensionless paths, so that packaging issue is distinct from the missing algorithms. A diagnostic adaptation using 2025 for ordinary HCT schemes matches 228 cases, but cannot run the remaining **12 HCT CMF cases**. This is not a complete replacement.
- `SpecVersion` is not exported from the root, but this type is not currently imported by MD3E. Fixing that export is desirable, not a requirement independent of the APIs we actually use.

Full evidence and reproducible diagnostics: `docs/MATERIAL_NPM_REPLACEMENT.md`, `docs/audits/material-npm-0.4.0.json`, and `scripts/inspect-material-package.mjs`.

## Upstream tracking

- [#175 — npm release lag](https://github.com/material-foundation/material-color-utilities/issues/175): closed after 0.4.0; does not establish 2026 API delivery.
- [#195 — broken ESM imports](https://github.com/material-foundation/material-color-utilities/issues/195): open pending release; source fix [0f07b68](https://github.com/material-foundation/material-color-utilities/commit/0f07b68759989d4e065b806229daba6ad000695d) is on upstream `main`.
- [#186 — missing root SpecVersion type export](https://github.com/material-foundation/material-color-utilities/issues/186): open; relevant but unused by our current integration.
- [PR #193 — import extensions](https://github.com/material-foundation/material-color-utilities/pull/193): open, unmerged; an independent source fix already exists.
- [PR #198 — 2026/CMF and extension work](https://github.com/material-foundation/material-color-utilities/pull/198): closed, unmerged; not proof of official publication.
- [PR #203 — npm publication infrastructure](https://github.com/material-foundation/material-color-utilities/pull/203): open, unmerged; monitor actual registry delivery.
- [#94 — CJS exports](https://github.com/material-foundation/material-color-utilities/issues/94) and [#179 — sideEffects metadata](https://github.com/material-foundation/material-color-utilities/issues/179): compatibility/size context, not independent requirements under our bundled architecture.

## Acceptance criteria

- [ ] An actual official npm tarball exists at an exact version. Record registry metadata, publication time, integrity and source provenance; an upstream merge or unchanged source manifest version is insufficient.
- [ ] The public root supplies all runtime/type APIs needed by MD3E, including `SchemeCmf`, correct 2026 specification support and the existing single-Hct constructor usage. Preserve all ten schemes and image-based palette generation. Do not require unrelated root types we do not use.
- [ ] Root ESM import works in the supported Node environment without experimental resolution flags or private deep paths. The actual dependency/build declaration path passes strict checking; verify Bundler and NodeNext diagnostics deliberately rather than hiding them with `skipLibCheck`.
- [ ] **All 240 original palette regression cases pass unchanged**, comparing complete token names and values for both light and dark maps. Cover 120 HCT and 120 OkLAB cases, including all 12 HCT CMF cases, ten schemes, three contrast levels and four seeds. No skipped schemes, reduced matrix or tolerance-based color changes.
- [ ] Run those comparisons against both newly built MD3E ESM and CJS outputs. Preserve `tests/fixtures/palette/baseline.json` and its recorded digest; never derive expected output from the candidate under test.
- [ ] Extend checks for custom OkLAB scheme objects, custom positive/info/warning seeds, palette metadata and inverse-color mappings. Confirm image extraction and global/scoped runtime palette apply/reset in a browser.
- [ ] On a dedicated local migration branch, switch resolution to the exact official version and remove the private snapshot/adapter dependency before a clean install/build. Confirm there is no stale vendor bundle, fallback alias, sibling checkout, submodule or undeclared vendor type reference.
- [ ] Rebuild and pack both public packages; install their tarballs into an isolated consumer outside the workspace. Verify root, palette, boot, six wrappers, declarations and Sass assets. Our CJS output must not leave the ESM-only dependency as an incompatible external. Upstream itself need not publish CJS.
- [ ] Pass the documented Windows/Linux build matrix and real Quasar CLI/browser checks for theme generation, dark mode and runtime switching. Check representative surfaces, foreground contrast and bundle size; investigate unexpected changes even if the basic import succeeds.
- [ ] Retain required Google/Apache and other bundled notices. Update lockfile, provenance, dependency documentation and changelog. Remove only the obsolete vendor source/build configuration; retain the historical baseline and rationale.
- [ ] If any original token changes, leave this replacement blocked and review the algorithm change separately with explicit compatibility/versioning decisions. Do not silently relax the acceptance gate.
- [ ] Obtain explicit approval before pushing, publishing or making any Inscriva consumer change. Creating this GitHub issue also requires approval; the draft alone does not grant it.

## Validation record for a candidate

Record candidate version/integrity/source revision, clean build commands and outputs, exact 240-case comparison results, OS/Node/Quasar/Sass/browser versions, isolated-consumer results, residual upstream defects, bundle/notices changes, and the reviewed migration diff. Only mark complete after the official artifact passes the checklist.
