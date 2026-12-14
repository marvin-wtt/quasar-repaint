# Releasing

The public packages are `@inscriva/quasar-repaint-core` and `@inscriva/quasar-repaint-md3e`. The root, playground, and Material build adapter are private. Public packages are versioned independently using Changesets.

## Versions

Run `corepack pnpm changeset` for user-visible changes, then `corepack pnpm version:packages` to apply pending versions and changelogs. Keep MD3E's core peer range compatible and release core before a theme version that depends on it. For prereleases, use Changesets' `pre enter <tag>` / `pre exit` workflow deliberately; review generated versions, peer ranges, and changelogs before packing.

## Verify the artifacts

Run the [contributor validation commands](../CONTRIBUTING.md#validation) from a clean checkout with the frozen lockfile. Require all 240 original palette cases to match in both ESM/CJS, source/dist Sass compilation with both implementations, the real CLI build, browser integration, and isolated packed-consumer checks. CI provides Windows/Linux jobs and uploads validation artifacts; it does not publish.

`corepack pnpm test:package` produces tarballs and `artifacts/verification.json`. Review the exact tarballs: exported entry points, conditional types, Sass assets, consumer documentation, package names, versions, peer dependencies, prominent Anoyomoose credit, licenses, and third-party notices. Test the same artifacts intended for release.

## Publish

Confirm npm scope ownership and name availability. Before publication, set accurate repository metadata including each package's `repository.directory`, and verify source, issue, release-tag, and documentation links against the public repository. Configure npm authentication/trusted publishing and provenance for that repository using current npm requirements.

Choose the dist-tag explicitly (`alpha` for alpha releases, `latest` for normal releases), publish core before MD3E, and verify installation from the registry afterward. Tag the corresponding source revision and publish release notes. The validation workflow and local packing commands do not publish packages.
