# Replacing the Material Color Utilities snapshot

Investigation date: 2026-12-13. The vendor implementation and selected dependency remain unchanged. This report separates release/API blockers from packaging defects that our bundler can mask. A [local tracking-issue draft](issues/replace-material-vendor.md) is prepared; no GitHub issue has been created.

## Release and source are different baselines

The official registry still resolves `@material/material-color-utilities@latest` to **0.4.0**, published **2026-01-21T18:35:58.484Z**. No newer version or prerelease was listed in the queried registry metadata. The [registry record](https://registry.npmjs.org/@material/material-color-utilities/0.4.0) identifies the inspected tarball; its integrity is recorded in the [machine-readable investigation](audits/material-npm-0.4.0.json).

Our unchanged source snapshot is `typescript/` at [`91da30d89e70c3dc9575ec71a1ebe8874d881f29`](https://github.com/material-foundation/material-color-utilities/commit/91da30d89e70c3dc9575ec71a1ebe8874d881f29). Its manifest also says `0.4.0`, but its contents include later CMF/2026 work. Matching version strings do not establish equivalence.

The inspected upstream `main` was `e7dd2e6b54aa20d9a820aa11598a020e04ff9aa1`. The ESM extension fix [`0f07b68759989d4e065b806229daba6ad000695d`](https://github.com/material-foundation/material-color-utilities/commit/0f07b68759989d4e065b806229daba6ad000695d), dated 2026-11-24, is an ancestor of that revision. Its diff adds missing `.js` extensions in the relevant TypeScript imports. It is not in the published 0.4.0 tarball.

## Exact blockers and packaging observations

| Finding in official npm 0.4.0 | Evidence and consequence | Classification for Quasar Repaint |
| --- | --- | --- |
| No `SchemeCmf` export or implementation | `index.js` has no CMF scheme export, and the tarball has no `scheme/scheme_cmf` implementation. Redirecting the unchanged MD3E generator to the official package fails esbuild with `No matching export ... SchemeCmf`; TypeScript reports TS2724. | **Direct build/API blocker.** MD3E publicly supports `scheme: 'cmf'`; dropping it is not an equivalent replacement. |
| No 2026 specification implementation | `dynamiccolor/color_spec.d.ts` defines only `'2021' | '2025'`; no `color_spec_2026` implementation is shipped. `MaterialDynamicColors` delegates to the 2025 implementation. The generator passes `'2026'` to its scheme constructors; TypeScript reports TS2345 for that argument. | **Direct specification/behavior blocker**, especially for CMF. A cast does not supply the missing algorithm. |
| Root native ESM import fails | An unmodified copy of the exact artifact fails with `ERR_MODULE_NOT_FOUND` for `dynamiccolor/dynamic_color`, imported by `color_spec_2025.js`. The scan found **10 extensionless runtime imports**. | Reproduced upstream packaging defect, relevant to Node/Vite configuration usage. **Not by itself a blocker for our current esbuild bundling:** bundling the official root succeeds. |
| Declaration imports omit extensions | **15 extensionless declaration imports** produce TS2835 diagnostics with `moduleResolution: NodeNext` and `skipLibCheck: false`. Bundler resolution accepts those paths. | Reproduced type-packaging defect. Our current Bundler-mode build can mask it; self-contained emitted declarations must still pass isolated ESM/CJS consumer checks. |
| Deep-import workaround is blocked | The package export map exposes only `.`. Resolving `@material/material-color-utilities/hct/hct.js` by package subpath fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. | Confirmed limitation of the suggested workaround in issue #195. Deep imports would not recover the absent CMF/2026 files anyway. We do not otherwise require a public deep-import API. |
| Root does not export the `SpecVersion` type | A dedicated root-type probe reports TS2305; the root declaration barrel does not export `color_spec`. | Relevant to #186, **not a current blocker**: MD3E does not import/re-export this type, and the vendor's barrel does not export it either. Do not confuse an erased type with a missing runtime enum. |

The other **16 required runtime exports** were present after bundling: `argbFromHex`, `hexFromArgb`, `Blend`, `Hct`, `MaterialDynamicColors`, the nine non-CMF scheme constructors, `TonalPalette`, and `sourceColorFromImage`. Every named token method used by our generator was present, including the optional `*Dim()` methods. Their existence does not establish 2026 behavior. Multi-source constructor overloads are also not required by our current single-seed API.

The official package being ESM-only is not an independent blocker: we bundle palette code into our own ESM/CJS outputs. We do not need to demand an upstream CJS build. We do need our final CJS artifact to run without an unresolved ESM-only external dependency.

## Controlled palette experiments

These are diagnostic adaptations in temporary files, **not changes to production code or approved replacements**. The official archive and vendor remain unmodified.

1. The unchanged generator cannot bundle against official 0.4.0 because of its static `SchemeCmf` import.
2. In an in-memory copy, remove that import and leave the CMF constructor unavailable, while retaining the existing `'2026'` request for other schemes. **180 of 228 executable cases match; 48 differ.** The **12 HCT CMF cases cannot execute**. All 120 OkLAB cases still match because that backend uses `ok-material-colors`.
3. In a second in-memory copy, request `'2025'` for the non-CMF HCT constructors. **All 228 executable cases match**, comprising 108 non-CMF HCT cases and 120 OkLAB cases. The same **12 HCT CMF cases remain unavailable**.

This narrows the claim: ordinary HCT schemes can match with an explicit compatibility adaptation, but 0.4.0 still cannot preserve the complete API and all 240 cases. Passing `'2026'` unchecked is unsafe: the old `DynamicScheme` palette delegate routes non-`'2025'` versions to its 2021 implementation rather than providing the vendor's 2026-aware fallback behavior. A constructor that runs is not evidence that it honored the requested specification.

The 240-case original baseline is unchanged at `tests/fixtures/palette/baseline.json`. The current vendor-based rebuilt ESM and CJS packages passed all 240 cases before this investigation. The diagnostic partial comparisons are not counted as replacement acceptance.

## Upstream issue and PR relevance

| Upstream reference | Observed state | Relevance |
| --- | --- | --- |
| [#175 — Update npm Package](https://github.com/material-foundation/material-color-utilities/issues/175) | Closed following the January 2026 0.4.0 publication | Historical evidence of source/release lag. Its closure concerns 2025 support and does not establish a release containing later CMF/2026 work or the November extension fix. |
| [#195 — ESM barrel export broken in 0.4.0](https://github.com/material-foundation/material-color-utilities/issues/195) | Open; latest commenter points to the November source fix and says the issue stays open until release | Directly reproduced, and the linked commit was independently inspected. Its suggested deep import is blocked by 0.4.0's export map. Track publication of the fix, not just its presence on `main`. |
| [#186 — SpecVersion is not properly exported](https://github.com/material-foundation/material-color-utilities/issues/186) | Open | Confirmed root type-export gap, but unused by our current integration. Resolving it alone would not add `'2026'` semantics or CMF. |
| [PR #193 — Fixed imports missing extension](https://github.com/material-foundation/material-color-utilities/pull/193) | Open, unmerged | Relevant proposed packaging repair. Upstream later fixed the extensions independently in `0f07b68`; neither an open PR nor that commit proves npm delivery. |
| [PR #198 — ColorSpec 2026, CMF scheme, Kotlin port](https://github.com/material-foundation/material-color-utilities/pull/198) | Closed, unmerged | References the same `91da30d` baseline and extension fixes, but carries fork-oriented changes. It is not an official release or evidence that the official artifact has these APIs. |
| [PR #203 — TypeScript npm publishing migration](https://github.com/material-foundation/material-color-utilities/pull/203) | Open, unmerged | Relevant release-infrastructure work to monitor. Its package diff retains version 0.4.0; it is not a published replacement or a promise of release timing. No publishing script from it was executed. |
| [#94 — require export](https://github.com/material-foundation/material-color-utilities/issues/94) | Open | Compatibility context; not an independent blocker while we bundle the dependency into our own CJS output. |
| [#179 — sideEffects metadata](https://github.com/material-foundation/material-color-utilities/issues/179) | Open | Potential bundle-size improvement, not a correctness prerequisite for replacing the snapshot. |
| [#201 — neutral colors become black](https://github.com/material-foundation/material-color-utilities/issues/201) | Open | Report explicitly concerns an `@materialx` mirror, version 0.4.8, and a different constructor API. Do not attribute it to official 0.4.0. It is a useful candidate-regression scenario, not an established blocker here. |

## Reproduction

After the workspace toolchain is installed, download/unpack the exact official artifact into a temporary directory, without running lifecycle scripts:

```powershell
npm pack @material/material-color-utilities@0.4.0 --ignore-scripts --pack-destination tmp/artifacts
New-Item -ItemType Directory -Force tmp/artifacts/material | Out-Null
tar -xf tmp/artifacts/material-material-color-utilities-0.4.0.tgz -C tmp/artifacts/material
node scripts/inspect-material-package.mjs --package-dir tmp/artifacts/material/package --tarball tmp/artifacts/material-material-color-utilities-0.4.0.tgz --output tmp/material-report.json
node --test tests/vendor.test.mjs
git diff --exit-code HEAD -- vendor
```

The retained diagnostic verifies archive integrity and checks runtime imports, root exports, Bundler/NodeNext diagnostics and the two explicitly labeled experimental adaptations. It is pinned to 0.4.0 and is not the future candidate-acceptance harness. The supplied unpacked directory must be a fresh extraction of that verified tarball. The vendor integrity test passed after the investigation, and Git showed no vendor differences.

For a future release, follow the acceptance checklist in the tracking draft. No upstream issue must close merely for administrative completeness: acceptance depends on the actual official tarball, the APIs we use, all 240 unchanged expected outputs, and our packed-consumer/build/browser checks.
