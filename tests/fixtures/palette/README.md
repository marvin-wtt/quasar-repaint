# Original palette regression fixtures

Expected outputs come from **Anoyomoose's original [MD3E package](https://github.com/anoyomoose/q2-fresh-paint-md3e)**, `@anoyomoose/q2-fresh-paint-md3e@0.1.13`, rather than the implementation under test. [baseline.meta.json](baseline.meta.json) records the source artifact, integrity, source revisions, matrix, and fixture digest.

[baseline.json](baseline.json) retains all 240 cases: HCT and OkLAB backends, ten schemes, three contrast levels, and four seed colors. Every case includes complete light and dark token maps. Git attributes keep fixture JSON at LF for stable digests on Windows. These files and the reproduction script remain tracked; downloads and reference checkouts are disposable.

`corepack pnpm test` compares both built ESM and CJS APIs against the full baseline without downloading upstream code. Passing establishes compatibility for these cases, not color-contrast quality or comprehensive visual correctness. A separate test checks semantic seed overrides; the matrix does not exhaust custom scheme configurations.

## Reproduce the baseline

Use Node 24 and a `tar` executable. From the repository root:

```powershell
New-Item -ItemType Directory -Force tmp/artifacts | Out-Null
npm pack @anoyomoose/q2-fresh-paint-md3e@0.1.13 --ignore-scripts --pack-destination tmp/artifacts
node scripts/palette/generate-baseline.mjs --tarball tmp/artifacts/anoyomoose-q2-fresh-paint-md3e-0.1.13.tgz
```

On other shells create the destination with `mkdir -p tmp/artifacts`. The script verifies the archive's recorded SHA-512 before extracting and executing the original palette API, then compares the regenerated JSON with the stored data and SHA-256 digest. It does not install dependencies or execute lifecycle scripts.

Optional `--output tmp/candidate-baseline.json` writes a separate review file and refuses to overwrite an existing one. Never generate expected values from a changed fork to make tests pass. For intentional algorithm changes, retain the original baseline and add separately identified expectations with an explanation of token differences.
