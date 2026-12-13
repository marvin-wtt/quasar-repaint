import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('../../', import.meta.url));
const fixtureDir = path.join(root, 'tests/fixtures/palette');
const meta = JSON.parse(await readFile(path.join(fixtureDir, 'baseline.meta.json'), 'utf8'));
const { values } = parseArgs({ options: { tarball: { type: 'string' }, output: { type: 'string' } } });
assert(values.tarball, 'Usage: node scripts/palette/generate-baseline.mjs --tarball <original.tgz> [--output <new-file.json>]');

const tarball = path.resolve(values.tarball);
const integrity = 'sha512-' + createHash('sha512').update(await readFile(tarball)).digest('base64');
assert.equal(integrity, meta.source.integrity, 'Archive differs from the original upstream release');

const workDir = await mkdtemp(path.join(tmpdir(), 'quasar-repaint-palette-'));
try {
  execFileSync('tar', ['-xf', tarball, '-C', workDir], { stdio: 'pipe' });
  const packageDir = path.join(workDir, 'package');
  const manifest = JSON.parse(await readFile(path.join(packageDir, 'package.json'), 'utf8'));
  assert.equal(manifest.name, meta.source.name);
  assert.equal(manifest.version, meta.source.version);
  const { generatePaletteFromHex } = await import(pathToFileURL(path.join(packageDir, 'dist/palette.js')).href);
  const fixtures = [];
  for (const oklab of meta.matrix.oklab) {
    for (const scheme of meta.matrix.schemes) {
      for (const contrastLevel of meta.matrix.contrastLevels) {
        for (const hex of meta.matrix.seeds) {
          const tokens = generatePaletteFromHex(hex, { oklab, scheme, contrastLevel });
          for (const mode of ['light', 'dark']) {
            assert(Object.keys(tokens[mode]).length > 0);
            for (const value of Object.values(tokens[mode])) assert.match(value, /^#[a-f0-9]{6}$/i);
          }
          fixtures.push({ hex, oklab, scheme, contrastLevel, tokens });
        }
      }
    }
  }
  assert.equal(fixtures.length, meta.fixture.cases);
  const serialized = JSON.stringify(fixtures, null, 2) + '\n';
  if (values.output) {
    const output = path.resolve(values.output);
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, serialized, { flag: 'wx' });
    console.log(`Wrote ${fixtures.length} original upstream cases to ${output}`);
  } else {
    const baseline = await readFile(path.join(fixtureDir, meta.fixture.file), 'utf8');
    assert.equal(createHash('sha256').update(baseline).digest('hex'), meta.fixture.sha256, 'Stored fixture digest mismatch');
    assert.equal(serialized, baseline, 'Regenerated upstream output differs from retained fixtures');
    console.log(`Verified ${fixtures.length} retained palette cases against the integrity-checked upstream tarball`);
  }
} finally {
  // Only remove the newly created extraction directory directly under the OS temp directory.
  assert.equal(path.dirname(workDir), path.resolve(tmpdir()));
  assert(path.basename(workDir).startsWith('quasar-repaint-palette-'));
  await rm(workDir, { recursive: true, force: true });
}
