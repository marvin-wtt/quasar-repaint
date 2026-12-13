# Preparing an independent release

Public packages are `@inscriva/q2-fresh-paint-core` and `@inscriva/q2-fresh-paint-md3e`. Their initial local candidate version is `0.1.0-alpha.0`. The root, Material adapter and playground are private. Packages keep MIT licensing and Anoyomoose's prominent README credit; bundled Material/OkLAB/texel notices remain included.

## Local release candidate

Use the development and validation commands in the main README. A candidate must pass source/type checks, all 240 retained palette cases for both ESM/CJS, source/dist Sass compilation with both implementations, the real CLI build, browser checks and isolated packed-consumer verification. CI repeats this on Windows and Linux when the owner authorizes pushing the repository; CI has not yet run remotely.

`corepack pnpm test:package` creates the two `.tgz` files and `artifacts/verification.json`. It installs those tarballs into a temporary npm consumer outside the workspace, checks strict NodeNext `.mts`/`.cts` declarations with `skipLibCheck: false`, verifies runtime entry points/notices/assets and builds real Quasar/Vite Sass with a user override. It never publishes. Preserve the verification result alongside the exact tarballs being reviewed.

Development source/playground checks use Quasar's usual `skipLibCheck: true`: `quasar prepare` injects CLI type references into Quasar that also refer to optional Electron/PWA tooling. The isolated package check uses a fresh, unprepared Quasar installation and strict declaration checking, so those unrelated CLI type dependencies cannot hide broken public declarations. This is separate from checking our own source code and template types.

The build workflow supports PRs, pushes to `main` and manual dispatch, with read-only repository permissions and pinned action revisions. It produces artifacts only. There is deliberately no npm publication step, credential configuration or automatic changeset PR creation.

## Versions and changelogs

Use Changesets for future package changes. Select core, MD3E or both according to the actual API/behavior change; version numbers need not stay equal. Keep MD3E's core peer range compatible and coordinate a core release before a dependent MD3E release.

Before a future prerelease version bump, review Changesets' prerelease plan (`changeset pre enter alpha`, then the intended changesets and `version:packages`). Do not blindly start another prerelease cycle or convert `0.1.0-alpha.0` to stable. Review resulting versions, peer ranges and changelogs before packing again. The current initial candidate is already versioned and has initial changelog entries; no version bump is required merely to inspect its local tarballs.

## Before any actual publication

Obtain the owner's explicit approval for the concrete versions and artifacts. Confirm control/availability of the `@inscriva` names, the actual public repository/issue URLs, release tag and dist-tag. Package repository metadata is intentionally unset until the real repository exists; do not publish with guessed repository links.

After the owner selects the actual repository, set its root URL and each package's `repository.directory` accurately. Recheck current npm trusted-publishing/provenance requirements at that time, configure the exact repository/workflow/environment through the owner, and use an explicitly approved publication event. A manual validation workflow run is not publication approval. Public scoped access is set in the manifests; core must be available before publishing an MD3E version that requires it.

Pushing local commits, creating GitHub issues/PRs, publishing packages, configuring real credentials and modifying Inscriva all remain separate actions requiring explicit approval. The [Material replacement tracking issue](issues/replace-material-vendor.md) is a local draft only.
