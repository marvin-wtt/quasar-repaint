import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { test } from 'node:test';

test('Material vendor source remains identical to the recorded snapshot', () => {
  const dir = new URL('../vendor/material-color-utilities/', import.meta.url);
  const snapshot = JSON.parse(fs.readFileSync(new URL('snapshot.json', dir), 'utf8'));
  const actual = fs.readdirSync(new URL('src/', dir), { recursive: true }).filter(file => file.endsWith('.ts')).map(file => file.replaceAll('\\', '/')).sort();
  assert.deepEqual(actual, Object.keys(snapshot.files).sort());
  for (const [file, digest] of Object.entries(snapshot.files)) {
    const source = fs.readFileSync(new URL(`src/${file}`, dir), 'utf8').replaceAll('\r\n', '\n');
    assert.equal(createHash('sha256').update(source).digest('hex'), digest, file);
  }
  const manifest = JSON.parse(fs.readFileSync(new URL('package.json', dir), 'utf8'));
  assert.equal(manifest.private, true);
  assert(fs.existsSync(new URL('LICENSE', dir)));
});
