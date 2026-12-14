# Releasing

Public packages are **`@inscriva/quasar-repaint-core`** and **`@inscriva/quasar-repaint-md3e`**, initially `0.1.0`. Versions and changelogs are independent. The root, playground, and Material adapter remain private.

## Release pull requests

For user-visible changes, run `corepack pnpm changeset` and select the affected packages. On `main`, `version.yml` uses Changesets' version-only action to open/update a release PR. `corepack pnpm version:packages` updates versions, changelogs, and the pnpm lockfile together. Review peer ranges and coordinated dependency releases before merging; core need not change for every theme release.

Enable **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**. No npm secret is needed. PRs made with `GITHUB_TOKEN` do not automatically trigger other workflows; manually run `ci.yml` on the release branch when reviewing it. Merging the PR triggers validation on `main`; when it succeeds, the release workflow starts automatically and waits for approval of the `npm-release` environment (see [Automatic publication](#automatic-publication)). The initial `0.1.0` manifests/changelogs are already versioned and need no extra bump.

## Validated archives

`ci.yml` runs the [complete contributor suite](../CONTRIBUTING.md#validation) on Windows and Linux: build, types, lint, source/dist Sass with both implementations, all 240 original palette cases in ESM/CJS, the production playground, browser tests, and isolated npm consumers. Packed consumers also compare all 240 palettes in both formats, check strict NodeNext declarations, entry points, metadata, notices, stylesheet assets, and a real Quasar build.

After those checks, CI records archive SHA-512 digests, the source commit, changelog entries, and which versions are absent from npm in `release-manifest.json`. The successful artifact is named `packages-ubuntu-latest-<run-attempt>`, with 30-day retention; the release uses the newest attempt that uploaded one, so re-running only failed jobs is safe. Packages already present when the plan was made are not released again; their recorded registry integrity is checked instead. This preserves independent releases even when an unchanged package's local documentation or build differs.

Publication uses the **exact Linux archives from that successful matrix run**. There is no dependency install, rebuild, or repack in the publication job. Release builds do not restore dependency caches. Use an artifact from the current `main` commit; PR/fork runs, unsuccessful runs, other workflows, changed archives, and expired artifacts are rejected.

## npm Trusted Publishing

Follow the [official npm instructions](https://docs.npmjs.com/trusted-publishers/). Configure each public package separately:

| npm setting | Value |
| --- | --- |
| Provider | GitHub Actions |
| Organization or user | `marvin-wtt` |
| Repository | `quasar-repaint` |
| Workflow filename | `release.yml` (filename only) |
| Environment | `npm-release` |
| Allow direct `npm publish` | Enabled |
| Allow `npm dist-tag` | Disabled |
| `npm stage publish` | Always allowed by npm; unused by this workflow |

Use the protected GitHub environment `npm-release`, restricted to `main`, with a required maintainer reviewer. The publication job alone gets `id-token: write`; Git tags/Releases are handled afterward in a separate job with `contents: write` and no OIDC permission. The workflow pins npm `12.2.3`, uses GitHub-hosted runners, and needs neither `NPM_TOKEN` nor `NODE_AUTH_TOKEN`. npm generates provenance automatically for public OIDC publications.

In each package's **Publishing access**, select **Require two-factor authentication and disallow tokens**; remove obsolete automation tokens. npm currently requires a new trusted publisher to complete its first real publish within **two days**. Configure it immediately before a release that will publish a new version, or delete/recreate an expired configuration. A retry that only skips existing versions does not validate OIDC setup. Scope ownership/publish access and trust configuration must be completed by an authorized npm maintainer.

Direct publishing is used with environment approval as the human gate. npm's optional stage-only mode adds a separate 2FA approval before packages go live, but would require changing the publication/finalization flow; do not disable direct publishing while using this workflow.

## First-publication bootstrap

The simplest bootstrap is an interactive, 2FA-authenticated publication of the two validated `0.1.0` archives. Package settings can then be configured for future OIDC releases. This requires npm publish access to the `@inscriva` scope. Do not create placeholder/dummy package versions. The initial local publication has no GitHub OIDC provenance; later trusted publications do.

After pushing the release infrastructure, obtain a successful `ci.yml` run for the current `main` commit. From that checkout, in PowerShell, replace `RUN_ID` with its numeric run ID:

```powershell
$validationRun = 'RUN_ID'
$artifact = gh api "repos/marvin-wtt/quasar-repaint/actions/runs/$validationRun/artifacts?per_page=100" --jq '[.artifacts[] | select(.name | test("^packages-ubuntu-latest-[0-9]+$"))] | max_by(.name | ltrimstr("packages-ubuntu-latest-") | tonumber) | .name'
$releaseArtifacts = "artifacts/bootstrap-$validationRun"
gh run download $validationRun --repo marvin-wtt/quasar-repaint --name $artifact --dir $releaseArtifacts
node scripts/release.mjs verify $releaseArtifacts
```

The commands above only download and verify. When ready to actually publish, use the same archives, without rebuilding or repacking:

```powershell
npm login --registry https://registry.npmjs.org/
npm publish "$releaseArtifacts/inscriva-quasar-repaint-core-0.1.0.tgz" --access public --tag latest --registry https://registry.npmjs.org/ --ignore-scripts
npm publish "$releaseArtifacts/inscriva-quasar-repaint-md3e-0.1.0.tgz" --access public --tag latest --registry https://registry.npmjs.org/ --ignore-scripts
npm logout --registry https://registry.npmjs.org/
```

Complete browser/2FA prompts; never put the interactive login credential in GitHub secrets. If core succeeds and MD3E fails, verify core's registry integrity and retry only MD3E from these archives. Keep the original CI plan: it identifies both packages as initial release targets.

Then run the manual workflow below with that original validation run. It verifies and skips both existing npm versions, creates their Git tags and GitHub Releases, and attaches the same archives. It performs no new npm publication in this bootstrap completion step. Configure trusted publishers when the next real version is ready, within npm's two-day window.

## Automatic publication

`release.yml` runs whenever `ci.yml` completes for a push to `main`. It proceeds only if that run succeeded, came from this repository, and its commit is still the head of `main` (a newer commit gets its own run). It verifies that run's archives exactly like a manual run. If the run's plan contains no version absent from npm, the workflow stops after verification, without an approval request. Otherwise the publication job waits for approval of the `npm-release` environment, then publishes and finalizes as below. Merging a release PR therefore needs only that approval.

## Manual publication and completion

Use manual dispatch for a read-only check or to release from a specific validation run of the current `main` commit. First run the read-only verification mode:

```powershell
gh workflow run release.yml --repo marvin-wtt/quasar-repaint --ref main -f validation_run_id=$validationRun -f publish=false
```

For an actual release (or completion after interactive bootstrap):

```powershell
gh workflow run release.yml --repo marvin-wtt/quasar-repaint --ref main -f validation_run_id=$validationRun -f publish=true
```

Approve the `npm-release` environment deployment. Core is published and verified before MD3E. Tags use `<package-name>@<version>`; release notes come from each package's own changelog. Prerelease versions use npm's `next` tag and GitHub prereleases; normal versions use npm's `latest` tag. The workflow does not modify existing dist-tags during retries.

All release runs share one concurrency group and running releases are never automatically cancelled. If publication or finalization fails, **rerun failed jobs in the same release run**. The immutable artifact ID is retained: already published targets must match the exact archive integrity, missing targets resume in order, and existing GitHub tags/assets must match. A conflicting version/tag/asset stops the release. Do not rebuild, rerun CI, change the plan, unpublish, or bump versions merely to conceal a partial release. If `main` advances, rerun the original release run rather than dispatching a new run for the older artifact. Finish retries before artifact expiry.
