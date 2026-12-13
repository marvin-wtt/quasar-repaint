# Changesets

Public packages are independently versioned under `@inscriva`. For a user-visible change, run `corepack pnpm changeset`, select the affected package(s), and describe the resulting behavior. Keep the vendor adapter and playground private and unversioned.

`corepack pnpm version:packages` applies pending version/changelog changes locally for review. It does not publish or push. See [release preparation](../docs/RELEASING.md) for prerelease coordination and the explicit approval boundary.
