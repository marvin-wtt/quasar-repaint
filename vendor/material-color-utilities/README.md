# Material Color Utilities snapshot

Unmodified upstream TypeScript from Google's [Material Color Utilities](https://github.com/material-foundation/material-color-utilities/tree/91da30d89e70c3dc9575ec71a1ebe8874d881f29/typescript), revision `91da30d89e70c3dc9575ec71a1ebe8874d881f29`. `src/` preserves source headers; [LICENSE](LICENSE) is Apache-2.0. Upstream test suites are excluded. [snapshot.json](snapshot.json) records the source revision, included files, and SHA-256 digests after LF normalization.

The private manifest, TypeScript configuration, and tsup adapter belong to Quasar Repaint. Only MD3E consumes this workspace package, bundling its code into the public theme. This directory is not separately published and needs no submodule initialization.

## Integrity and updates

`corepack pnpm test` verifies every source file against `snapshot.json`, as well as the original palette fixtures. To update:

1. Select and review a specific upstream revision and its TypeScript diff.
2. Replace the included upstream sources without local edits, preserving headers and the upstream license. Keep adapter changes separate.
3. Update the revision, complete file list, and normalized LF SHA-256 digests in `snapshot.json`; update provenance in [the maintenance guide](../../docs/UPSTREAM.md).
4. Rebuild and run the complete [validation suite](../../CONTRIBUTING.md#validation). Preserve the 240 original palette cases unchanged; investigate token differences rather than regenerating expectations from the new implementation.

## Replacing the snapshot

The snapshot supplies `SchemeCmf` and the 2026 color specification absent from official npm `@material/material-color-utilities@0.4.0`. Track replacement blockers in the [project issue tracker](https://github.com/marvin-wtt/quasar-repaint/issues).

Evaluate an exact official release in an isolated branch. Require the needed APIs and packaging to work without private deep imports or patches, strict ESM/CJS package-consumer checks, all **240 original palette regression cases** with identical complete light/dark maps in both builds, and Windows/Linux build and browser checks. Custom scheme/seed and runtime palette tests must also pass. Token changes require a separate compatibility decision.

Once accepted, replace MD3E's vendor import with the official dependency, remove this snapshot and adapter, update the lockfile and bundled notices, and rerun clean package checks with no vendor fallback or stale build artifacts. Retain the original regression fixtures and essential provenance.
