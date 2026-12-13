# Upstream maintenance

Quasar Repaint preserves both original Git histories as **non-squashed subtrees**. Anoyomoose remains credited in the main and package READMEs and original licenses. Independent maintenance does not imply authorization by the original author; collaboration and contributions back are welcome.

## Provenance

| Source | Location / dependency | Imported revision |
| --- | --- | --- |
| [Fresh Paint Core](https://github.com/anoyomoose/q2-fresh-paint-core) | `packages/core` | `1e4c04f33411ef553de0e3de83da87ebec794865` |
| [Fresh Paint MD3E](https://github.com/anoyomoose/q2-fresh-paint-md3e) | `packages/md3e` | `b73d8c94ace9c9aa066a3295963b38e4927bb7ba` |
| [Material Color Utilities](https://github.com/material-foundation/material-color-utilities) | [Private source snapshot](../vendor/material-color-utilities/README.md) | `91da30d89e70c3dc9575ec71a1ebe8874d881f29` |
| [ok-material-colors](https://github.com/anoyomoose/ok-material-colors) | Pinned npm build dependency | `0.1.1` |

Core and MD3E source/history are permanent integrations. Material's unchanged TypeScript snapshot and private build adapter are bundled into MD3E, pending a compatible official npm release. OkLAB code is bundled from its pinned npm dependency. Reference clones/downloads are disposable and are not build inputs. [Original palette fixtures](../tests/fixtures/palette/README.md) record the published MD3E baseline separately.

## Remotes after cloning

Remotes are local configuration and do not travel with a clone. Keep `origin` for Quasar Repaint and add the originals:

```sh
git remote add upstream-core https://github.com/anoyomoose/q2-fresh-paint-core.git
git remote add upstream-md3e https://github.com/anoyomoose/q2-fresh-paint-md3e.git
git config remote.upstream-core.tagOpt --no-tags
git config remote.upstream-md3e.tagOpt --no-tags
git fetch --no-tags upstream-core
git fetch --no-tags upstream-md3e
```

Inspect `git remote -v` first if names already exist. Avoid unnamespaced upstream tags because both originals use overlapping version tags. Fetching upstream is unnecessary for normal installation and builds.

## Synchronizing a subtree

Use a clean branch, review a specific upstream SHA, and merge one repository at a time without squashing:

```sh
git fetch --no-tags upstream-md3e
git log upstream-md3e/main
git subtree merge --prefix=packages/md3e <reviewed-upstream-sha>
```

For core, use `upstream-core` and `packages/core`. Resolve local manifest/build differences explicitly, preserve source fixes unless their actual behavior is now covered upstream, and record the synchronized revision in the table above. Run source, palette, Sass, browser, and packed-consumer checks. Keep synchronization commits separate from local packaging and behavior changes.

## Contributing selected fixes back

Keep each upstreamable fix focused on one problem in one original package. Branding, namespace changes, workspace structure, release tooling, and downstream integration tests belong in separate commits. Vendor fixes belong with Material's upstream.

Prepare contributions on the original repository's current base and root layout. A subtree split also contains downstream conversion commits; **do not submit the whole split branch**.

```sh
git fetch --no-tags upstream-md3e
git subtree split --prefix=packages/md3e --branch=export/md3e-<topic>
git worktree add tmp/contrib-md3e-<topic> -b contrib/md3e-<topic> upstream-md3e/main
git -C tmp/contrib-md3e-<topic> cherry-pick <selected-fix-sha-from-export-branch>
git -C tmp/contrib-md3e-<topic> diff upstream-md3e/main...HEAD
git -C tmp/contrib-md3e-<topic> log upstream-md3e/main..HEAD
```

Use the rewritten fix SHA from the split history. Include only required fix/test dependencies. If a fix depends on local restructuring, adapt its source diff to upstream and preserve authorship. Run upstream-compatible tests and inspect the complete PR diff for accidental branding, manifests, vendor, or generated files. Use the analogous core remote/prefix for core fixes. Contributions target a fork of the corresponding original repository, then a PR back to Anoyomoose; a local export is not itself a submitted contribution.

## Cleaning contribution branches and worktrees

Inspect uncommitted changes and commits before removing anything:

```sh
git -C tmp/contrib-md3e-<topic> status --short
git log upstream-md3e/main..contrib/md3e-<topic>
git worktree list
git worktree remove tmp/contrib-md3e-<topic>
git branch -d contrib/md3e-<topic>
git branch -d export/md3e-<topic>
```

Save work first. Remove worktrees through Git rather than deleting their directories. `-d` can refuse a branch whose changes were cherry-picked or squashed; fetch upstream and verify the accepted fix before deliberately force-deleting that redundant local branch. Do not automate forced deletion. For missing worktree directories, inspect `git worktree prune --dry-run --verbose` before pruning stale records.

## Dependencies and notices

Material updates follow the [snapshot update procedure](../vendor/material-color-utilities/README.md), independently of the Fresh Paint subtrees. Keeping `vendor/` outside the MD3E subtree avoids dependency files in Fresh Paint contribution exports. No recursive submodule checkout is required. Review registry dependency updates through the lockfile and regression tests.

Preserve original licenses, source headers, and bundled third-party notices. Check prominent Anoyomoose credit and notices in packed releases, not only in the working tree.
