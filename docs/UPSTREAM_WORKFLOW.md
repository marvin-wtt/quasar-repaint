# Upstream collaboration and attribution

Both original histories are now imported as non-squashed subtrees on `main`: core in `9dba265`, MD3E in `ec590e9`, following the initial audit snapshot `21af6de`. Source fixes, workspace conversion and consumer integration remain separate changes. The workflow below applies to those actual imports.

## Remotes after a fresh clone

Named remotes are local configuration and do not travel with a clone. Keep `origin` pointing at Quasar Repaint and configure these separately:

```powershell
git remote -v
git remote add upstream-core https://github.com/anoyomoose/q2-fresh-paint-core.git
git remote add upstream-md3e https://github.com/anoyomoose/q2-fresh-paint-md3e.git
git config remote.upstream-core.tagOpt --no-tags
git config remote.upstream-md3e.tagOpt --no-tags
git fetch --no-tags upstream-core
git fetch --no-tags upstream-md3e
```

For an existing name, inspect `git remote get-url <name>` first and deliberately correct it with `git remote set-url <name> <url>` if necessary. Avoid importing unnamespaced tags: both upstreams have tags such as `v0.1.0`. Fetching without tags still obtains their branch histories and selected commits. No upstream fetch or recursive checkout is required just to build; all maintained source is already in this repository.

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

This design supports incoming upstream updates and outgoing selective fixes. A local disposable-repository round-trip test was executed on 2026-12-13: it preserved original history, imported a subtree, added a separate branding commit and source-fix commit, merged an independent upstream update, split the subtree, and cherry-picked only the fix onto an upstream-based worktree. The resulting branch contained one commit changing only the intended source file, retained the original package name and excluded downstream branding. No external service was contacted or pushed to by that test. Both real upstream base commits are now ancestors of `main`; no real contribution has been pushed or submitted.

## Contribution cleanup

Inspect and preserve work before removing a contribution checkout:

```powershell
git -C tmp/contrib-md3e-<topic> status --short
git log upstream-md3e/main..contrib/md3e-<topic>
git worktree list
git worktree remove tmp/contrib-md3e-<topic>
git branch -d contrib/md3e-<topic>
git branch -d export/md3e-<topic>
```

Use the corresponding core names for a core contribution. `git worktree remove` refuses dirty work by default; save it first, and do not delete the directory manually or bypass the check with `--force`. Remove the worktree before its checked-out branch.

Because cherry-picked or upstream-squashed commits have different identities, `git branch -d` can refuse an otherwise redundant branch. Fetch upstream, inspect the accepted PR and compare the actual fix before deliberately using `git branch -D <reviewed-local-branch>` for that one redundant local ref. Keep an archival ref if uncertain; never automate forced deletion. For already missing directories, inspect `git worktree prune --dry-run --verbose` before pruning stale records. Remote branch deletion is an external push and still requires explicit approval.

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

The main README and both package READMEs credit **Anoyomoose in their opening paragraphs**, link the original projects and explain independent maintenance. The packed-consumer check verifies prominent credit and README inclusion. Credit is not confined to license files or a footer.

When importing packages, keep their original documentation and add an equally prominent opening attribution directly below each package heading. Proposed package text:

> Originally created by **[Anoyomoose](https://github.com/anoyomoose)** as **[Fresh Paint Core](https://github.com/anoyomoose/q2-fresh-paint-core)**. This package is maintained independently as part of Quasar Repaint; it is not an official upstream release.

> Originally created by **[Anoyomoose](https://github.com/anoyomoose)** as **[Fresh Paint MD3E](https://github.com/anoyomoose/q2-fresh-paint-md3e)**, the Material Design 3 Expressive theme for Quasar 2. This package is maintained independently as part of Quasar Repaint; it is not an official upstream release. Its OkLAB palette implementation also builds on Anoyomoose's **[ok-material-colors](https://github.com/anoyomoose/ok-material-colors)**.

Preserve original copyright/license notices, useful acknowledgements and upstream links while updating obsolete installation instructions separately. The package READMEs must ship in the npm tarballs so this credit is visible on the npm package pages. Package directories/READMEs are not created ahead of the subtree imports, which require empty destination prefixes. Verify attribution and README inclusion during package inspection.

## Retained regression baseline

Expected original palette outputs live in [`tests/fixtures/palette/`](../tests/fixtures/palette/README.md), outside ignored audit directories. The metadata pins the original artifact, integrity, source revision, matrix and fixture digest. A retained generator verifies the original archive and reproduces the data without sibling checkouts. Implementation tests will compare the fork's built API to these retained values; expected outputs must not be silently overwritten from the fork.

## Material snapshot lifecycle

The root `vendor/` location keeps third-party source and private build configuration outside the MD3E subtree, reducing upstream merge/export conflicts. Only MD3E consumes it; core has no Material dependency. A nested snapshot or submodule could work technically, but would add subtree-export or recursive-checkout maintenance.

Replacing the snapshot with the official npm package is an explicit goal. The [investigation](MATERIAL_NPM_REPLACEMENT.md) and [local tracking draft](issues/replace-material-vendor.md) record the exact CMF/2026 and packaging blockers. Test an exact official release on a dedicated branch with all 240 unchanged original cases in ESM/CJS, strict isolated package consumers, Windows/Linux builds and browser palette behavior. Only after acceptance remove the private snapshot/adapter, update imports/bundling/lockfile/notices and record the accepted version's provenance. Retain the historical fixtures. The existing vendor remains unchanged until then.
