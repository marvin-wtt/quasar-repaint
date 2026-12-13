# Upstream collaboration and attribution

This is the agreed requirement for the proposed Git layout, not a claim that the source imports have already occurred. As of this review, the real repository has an unborn `main` branch, no commits and no upstream remotes. The initial branch was changed from `master` to `main` at the owner's request without creating commits or disturbing staged work.

## Pulling upstream updates

Import the original core and theme histories with non-squashed subtrees under `packages/core` and `packages/md3e`, retaining distinct `upstream-core` and `upstream-md3e` remotes. Keep import commits separate from local package conversion and fixes. Preserve those upstream histories even if the original projects become active again.

For each synchronization, fetch the relevant upstream, select a reviewed commit, and merge that SHA into its subtree. For example, after the initial imports:

```powershell
git fetch upstream-md3e
git log upstream-md3e/main
git subtree merge --prefix=packages/md3e <reviewed-upstream-sha>
```

Use the analogous core remote/prefix for core updates. The GitHub default branches were `main` during the audit. Review changes and resolve workspace-specific manifest/build conflicts explicitly. Run source, browser, palette and packed-consumer checks, update the provenance and patch ledger, and record which local fixes are now present upstream. Do not drop a local change just because its topic appears in an upstream commit message.

The Material vendor snapshot has a separate update process: select a pinned revision, import the source snapshot unchanged with notices, compare source/digests, record local patches separately, rebuild and evaluate palette differences. It is not a third subtree merge. The pinned OkLAB registry dependency follows normal lockfile/dependency review; the temporary clone is not needed for installation or builds.

## Sending selected fixes upstream

An upstream contribution branch must start at the relevant original repository's current base, at its original root layout. A subtree split reconstructs that layout but also contains package renaming and build conversion commits. **Never push the full split branch as a bug-fix PR.**

For a pure theme fix, an example local preparation sequence is:

```powershell
git fetch upstream-md3e
git subtree split --prefix=packages/md3e --branch=export/md3e-<topic>
git worktree add tmp/contrib-md3e-<topic> -b contrib/md3e-<topic> upstream-md3e/main
git -C tmp/contrib-md3e-<topic> cherry-pick <selected-fix-sha-from-export-branch>
git -C tmp/contrib-md3e-<topic> diff upstream-md3e/main...HEAD
git -C tmp/contrib-md3e-<topic> log upstream-md3e/main..HEAD
```

`<selected-fix-sha-from-export-branch>` is the rewritten commit in the split history, not the original monorepo SHA. Choose only the independent fix and its necessary fix/test dependencies. Cherry-picking preserves authorship. If the fix depends on local restructuring, rework just its source diff against the upstream branch and preserve attribution in the resulting commit. Adapt tests to upstream's available tooling. Inspect the complete PR diff for accidental namespace, branding, vendor, workspace or generated-artifact changes and run checks in the upstream-layout worktree.

Use separate contribution branches and, once authorized, separate fork remotes for the two original repositories. A future push targets the owner's fork of the relevant upstream, followed by a PR back to Anoyomoose's repository. Pushing and creating/submitting PRs require the owner's explicit authorization; none of those steps has been performed. For M8, review the existing upstream Notify PR before proposing another PR for the same change.

This design supports incoming upstream updates and outgoing selective fixes. A local disposable-repository round-trip test was executed on 2026-12-13: it preserved original history, imported a subtree, added a separate branding commit and source-fix commit, merged an independent upstream update, split the subtree, and cherry-picked only the fix onto an upstream-based worktree. The resulting branch contained one commit changing only the intended source file, retained the original package name and excluded downstream branding. No external service was contacted or pushed to by that test. Actual core/theme imports and their real contribution diffs remain pending implementation and validation.

## Keeping changes separable

Use focused commits and identify their purpose in the patch ledger:

| Change class | Scope and contribution policy |
| --- | --- |
| Upstream imports / synchronization | One original repository and revision at a time; original source/history and attribution intact. |
| Quasar Repaint packaging and branding | Workspace layout, namespace, manifests, release tooling and downstream documentation. Separate from source behavior fixes; excluded from upstream bug-fix PRs. |
| Upstreamable fixes | One coherent problem in the relevant package's source, with upstream-compatible regression coverage when feasible. No namespace or product renames, mass formatting or unrelated refactors. |
| Downstream integration tests | Playground/consumer coverage and adaptations that depend on the monorepo. Separate commits linked to the fix so exporting the source change does not import the entire playground. |
| Vendor changes | Pinned dependency refreshes, local vendor fixes and private build adapter changes accounted for separately. A Material fix goes to Material's upstream, rather than being mixed into a Fresh Paint PR. |

For each upstreamable fix, record the monorepo commit, original base revision, relevant split commit or exported diff, dependencies, tests, and upstream issue/PR URL/status when one exists. Contribution preparation must be repeatable without carrying Quasar Repaint's package names or installation instructions into Anoyomoose's repositories.

## Prominent credit in READMEs

The repository's main README now credits **Anoyomoose in the opening paragraph**, links both original Fresh Paint repositories, credits the OkLAB library, and explains independent maintenance. Credit is not confined to license files or a footer.

When importing packages, keep their original documentation and add an equally prominent opening attribution directly below each package heading. Proposed package text:

> Originally created by **[Anoyomoose](https://github.com/anoyomoose)** as **[Fresh Paint Core](https://github.com/anoyomoose/q2-fresh-paint-core)**. This package is maintained independently as part of Quasar Repaint; it is not an official upstream release.

> Originally created by **[Anoyomoose](https://github.com/anoyomoose)** as **[Fresh Paint MD3E](https://github.com/anoyomoose/q2-fresh-paint-md3e)**, the Material Design 3 Expressive theme for Quasar 2. This package is maintained independently as part of Quasar Repaint; it is not an official upstream release. Its OkLAB palette implementation also builds on Anoyomoose's **[ok-material-colors](https://github.com/anoyomoose/ok-material-colors)**.

Preserve original copyright/license notices, useful acknowledgements and upstream links while updating obsolete installation instructions separately. The package READMEs must ship in the npm tarballs so this credit is visible on the npm package pages. Package directories/READMEs are not created ahead of the subtree imports, which require empty destination prefixes. Verify attribution and README inclusion during package inspection.

## Retained regression baseline

Expected original palette outputs live in [`tests/fixtures/palette/`](../tests/fixtures/palette/README.md), outside ignored audit directories. The metadata pins the original artifact, integrity, source revision, matrix and fixture digest. A retained generator verifies the original archive and reproduces the data without sibling checkouts. Implementation tests will compare the fork's built API to these retained values; expected outputs must not be silently overwritten from the fork.
