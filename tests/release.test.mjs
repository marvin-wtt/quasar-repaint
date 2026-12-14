import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { fixture } from './helpers.mjs';
import { finalize, integrity, packageNames, preflight, publishArchives, registryVersion, releaseNotes, repository, verify } from '../scripts/release.mjs';

const commit = 'a'.repeat(40);
function artifacts(t) {
  const directory = fixture(t);
  const packages = packageNames.map(name => {
    const file = `${name.replace('@', '').replace('/', '-')}-0.1.0.tgz`;
    const bytes = Buffer.from(`archive:${name}`);
    fs.writeFileSync(path.join(directory, file), bytes);
    return { name, version: '0.1.0', file, integrity: integrity(bytes), publish: true,
      existingIntegrity: null, tag: 'latest', notes: `Changes for ${name}` };
  });
  const manifest = { schemaVersion: 1, repository, commit, paletteCases: 240, packages };
  fs.writeFileSync(path.join(directory, 'release-manifest.json'), JSON.stringify(manifest));
  return { directory, manifest };
}
const registered = pkg => ({ name: pkg.name, version: pkg.version, dist: { integrity: pkg.integrity } });

test('registry lookup treats only a real 404 as an unpublished version', async () => {
  const previous = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ status: 404 });
    assert.equal(await registryVersion(packageNames[0], '0.1.0'), null);
    globalThis.fetch = async () => ({ status: 403, ok: false });
    await assert.rejects(registryVersion(packageNames[0], '0.1.0'), /HTTP 403/);
    globalThis.fetch = async () => { throw new Error('network unavailable'); };
    await assert.rejects(registryVersion(packageNames[0], '0.1.0'), /network unavailable/);
  } finally { globalThis.fetch = previous; }
});

test('release notes use only the selected package version', () => {
  const text = '# package\n\n## 0.2.0\n\nNew feature.\n\n## 0.1.0\n\nFirst release.\n';
  assert.equal(releaseNotes(text, '0.1.0'), 'First release.');
  assert.equal(releaseNotes(text, '0.2.0'), 'New feature.');
  assert.throws(() => releaseNotes(text, '0.3.0'), /Missing changelog/);
});

test('release verification binds archives, full matrix, package order and source revision', t => {
  const { directory, manifest } = artifacts(t);
  assert.deepEqual(verify(directory, commit), manifest);
  assert.throws(() => verify(directory, 'b'.repeat(40)));
  fs.appendFileSync(path.join(directory, manifest.packages[0].file), 'tampered');
  assert.throws(() => verify(directory, commit), /integrity/);
});

test('release verification rejects path traversal, reversed packages and reduced fixtures', t => {
  const { directory, manifest } = artifacts(t);
  const save = () => fs.writeFileSync(path.join(directory, 'release-manifest.json'), JSON.stringify(manifest));
  manifest.packages.reverse(); save();
  assert.throws(() => verify(directory, commit), /Core must precede/);
  manifest.packages.reverse();
  manifest.packages[0].file = '../outside.tgz'; save();
  assert.throws(() => verify(directory, commit));
  manifest.paletteCases = 228; save();
  assert.throws(() => verify(directory, commit));
});

test('independent versions do not republish or require rebuilt bytes for unchanged core', async t => {
  const { manifest } = artifacts(t);
  manifest.packages[0].publish = false;
  manifest.packages[0].existingIntegrity = integrity(Buffer.from('original core release'));
  const lookup = async name => name === packageNames[0] ? { dist: { integrity: manifest.packages[0].existingIntegrity } } : null;
  assert.deepEqual(await preflight(manifest, lookup), [true, false]);
  await assert.rejects(preflight(manifest, async () => null), /Previously published/);
});

test('partial publication retries the same archives, verifies core, and resumes MD3E', async t => {
  const { directory, manifest } = artifacts(t);
  const state = new Map(); const writes = [];
  const lookup = async name => state.get(name) ?? null;
  const failed = async pkg => {
    writes.push(pkg.name);
    if (pkg.name === packageNames[1]) throw new Error('npm unavailable');
    state.set(pkg.name, registered(pkg));
  };
  await assert.rejects(publishArchives(manifest, directory, { lookup, publish: failed, pause: async () => {} }), /npm unavailable/);
  await publishArchives(manifest, directory, { lookup, publish: async pkg => {
    writes.push(pkg.name); state.set(pkg.name, registered(pkg));
  } });
  assert.deepEqual(writes, [packageNames[0], packageNames[1], packageNames[1]]);
});

test('a later integrity collision blocks all publication before writing core', async t => {
  const { directory, manifest } = artifacts(t);
  let writes = 0;
  const lookup = async name => name === packageNames[1] ? { dist: { integrity: 'sha512-other' } } : null;
  await assert.rejects(publishArchives(manifest, directory, { lookup, publish: () => { writes++; } }), /Registry content differs/);
  assert.equal(writes, 0);
});

test('an npm client failure after acceptance is reconciled by registry integrity', async t => {
  const { directory, manifest } = artifacts(t);
  const state = new Map();
  await publishArchives(manifest, directory, {
    lookup: async name => state.get(name) ?? null,
    publish: async pkg => { state.set(pkg.name, registered(pkg)); throw new Error('connection lost after publish'); },
  });
  assert.equal(state.size, 2);
});

test('GitHub finalization resumes missing tags, releases and assets without overwriting', async t => {
  const { directory, manifest } = artifacts(t);
  const state = new Map(); const writes = [];
  const lookup = async name => registered(manifest.packages.find(pkg => pkg.name === name));
  const request = async (endpoint, options = {}) => {
    if (!options.method) return state.get(endpoint) ?? null;
    writes.push(endpoint);
    if (endpoint === '/git/refs') {
      const tag = options.body.ref.slice('refs/tags/'.length);
      const ref = { object: { type: 'commit', sha: options.body.sha } };
      state.set(`/git/ref/tags/${encodeURIComponent(tag)}`, ref); return ref;
    }
    if (endpoint === '/releases') {
      const tag = options.body.tag_name;
      const release = { draft: false, assets: [], upload_url: `https://uploads.github.com/${encodeURIComponent(tag)}{?name}` };
      state.set(`/releases/tags/${encodeURIComponent(tag)}`, release); return release;
    }
    const url = new URL(endpoint);
    const tag = decodeURIComponent(url.pathname.slice(1));
    const release = state.get(`/releases/tags/${encodeURIComponent(tag)}`);
    release.assets.push({ name: url.searchParams.get('name'), digest: 'sha256:' + createHash('sha256').update(options.bytes).digest('hex') });
    return {};
  };
  await finalize(manifest, directory, request, lookup);
  assert.equal(writes.length, 6);
  await finalize(manifest, directory, request, lookup);
  assert.equal(writes.length, 6, 'Retry must not recreate or overwrite existing releases/assets');
  state.get(`/git/ref/tags/${encodeURIComponent(packageNames[0] + '@0.1.0')}`).object.sha = 'b'.repeat(40);
  await assert.rejects(finalize(manifest, directory, request, lookup), /points elsewhere/);
});
