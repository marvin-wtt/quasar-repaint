import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repository = 'marvin-wtt/quasar-repaint';
export const registry = 'https://registry.npmjs.org/';
export const packageNames = ['@inscriva/quasar-repaint-core', '@inscriva/quasar-repaint-md3e'];
const root = fileURLToPath(new URL('../', import.meta.url));
const sha = () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
export const archiveName = (name, version) => `${name.replace('@', '').replace('/', '-')}-${version}.tgz`;
export const integrity = bytes => 'sha512-' + createHash('sha512').update(bytes).digest('base64');

async function json(url, options = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000), ...options });
  // A 404 means "absent" only for reads; GitHub also answers 404 to writes the token may not perform.
  if (response.status === 404 && !options.method) return null;
  assert(response.ok, `${options.method ?? 'GET'} ${url}: HTTP ${response.status}`);
  return response.status === 204 ? null : response.json();
}

export async function registryVersion(name, version) {
  const result = await json(`${registry}${encodeURIComponent(name)}/${encodeURIComponent(version)}`);
  if (result) {
    assert.equal(result.name, name);
    assert.equal(result.version, version);
    assert.match(result.dist?.integrity ?? '', /^sha512-/);
  }
  return result;
}

export function releaseNotes(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex(line => line === `## ${version}`);
  assert(start >= 0, `Missing changelog entry for ${version}`);
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  const notes = lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
  assert(notes, `Empty changelog entry for ${version}`);
  return notes;
}

export async function prepare(directory, lookup = registryVersion) {
  const verification = JSON.parse(fs.readFileSync(path.join(directory, 'verification.json'), 'utf8'));
  assert.equal(verification.passed, true);
  const packages = [];
  for (const [index, key] of ['core', 'md3e'].entries()) {
    const source = path.join(root, 'packages', key);
    const pkg = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
    assert.equal(pkg.name, packageNames[index]);
    assert.equal(pkg.private ?? false, false);
    assert.equal(pkg.publishConfig.access, 'public');
    assert.equal(pkg.publishConfig.registry, registry);
    assert.equal(pkg.repository.url, `git+https://github.com/${repository}.git`);
    assert.equal(pkg.repository.directory, `packages/${key}`);
    const file = archiveName(pkg.name, pkg.version);
    const digest = integrity(fs.readFileSync(path.join(directory, file)));
    assert.equal(digest, verification.integrities[key], 'Archive changed after verification');
    const existing = await lookup(pkg.name, pkg.version);
    packages.push({
      name: pkg.name, version: pkg.version, file, integrity: digest,
      publish: !existing, existingIntegrity: existing?.dist.integrity ?? null,
      tag: pkg.version.includes('-') ? 'next' : 'latest',
      notes: releaseNotes(fs.readFileSync(path.join(source, 'CHANGELOG.md'), 'utf8'), pkg.version),
    });
  }
  const manifest = { schemaVersion: 1, repository, commit: sha(), packages };
  fs.writeFileSync(path.join(directory, 'release-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

export function verify(directory, expectedSha) {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'release-manifest.json'), 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.repository, repository);
  assert.equal(manifest.commit, expectedSha);
  assert.match(manifest.commit, /^[a-f0-9]{40}$/);
  assert.equal(manifest.packages.length, 2);
  for (const [index, pkg] of manifest.packages.entries()) {
    assert.equal(pkg.name, packageNames[index], 'Core must precede MD3E');
    assert.match(pkg.version, /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/);
    assert.equal(pkg.file, archiveName(pkg.name, pkg.version));
    assert.equal(pkg.tag, pkg.version.includes('-') ? 'next' : 'latest');
    assert.equal(typeof pkg.publish, 'boolean');
    assert.equal(typeof pkg.notes, 'string');
    assert.equal(integrity(fs.readFileSync(path.join(directory, pkg.file))), pkg.integrity, 'Archive integrity mismatch');
    if (!pkg.publish) assert.match(pkg.existingIntegrity ?? '', /^sha512-/);
  }
  return manifest;
}

export async function preflight(manifest, lookup = registryVersion) {
  const states = [];
  // Inspect the entire plan before the first write, including retry collisions.
  for (const pkg of manifest.packages) {
    const existing = await lookup(pkg.name, pkg.version);
    if (!pkg.publish) assert(existing, `Previously published ${pkg.name}@${pkg.version} is missing`);
    if (existing) assert.equal(existing.dist.integrity, pkg.publish ? pkg.integrity : pkg.existingIntegrity,
      `Registry content differs for ${pkg.name}@${pkg.version}; do not overwrite or rebuild a retry`);
    states.push(Boolean(existing));
  }
  return states;
}

export async function publishArchives(manifest, directory, {
  lookup = registryVersion,
  publish = pkg => execFileSync('npm', ['publish', path.join(directory, pkg.file), '--access', 'public',
    '--tag', pkg.tag, '--registry', registry, '--ignore-scripts'], { stdio: 'inherit' }),
  pause = () => new Promise(resolve => setTimeout(resolve, 10_000)),
} = {}) {
  const states = await preflight(manifest, lookup);
  for (const [index, pkg] of manifest.packages.entries()) {
    if (states[index]) {
      console.log(`Verified existing ${pkg.name}@${pkg.version}; skipping publication.`);
      continue;
    }
    let publishError;
    try { await publish(pkg); } catch (error) { publishError = error; }
    // A client/network failure can occur after the registry accepted the archive, and npm may
    // take a few minutes to serve a newly accepted version: wait up to about 5 minutes.
    let found;
    for (let attempt = 0; attempt < 30; attempt++) {
      found = await lookup(pkg.name, pkg.version);
      if (found) break;
      await pause();
    }
    if (!found && publishError) throw publishError;
    assert(found, `Publication not visible for ${pkg.name}@${pkg.version}; retry the same artifacts`);
    assert.equal(found.dist.integrity, pkg.integrity, 'Published archive differs');
  }
}

export async function finalize(manifest, directory, request, lookup = registryVersion) {
  const states = await preflight(manifest, lookup);
  assert(states.every(Boolean), 'All npm versions must be present before GitHub finalization');
  for (const pkg of manifest.packages.filter(pkg => pkg.publish)) {
    // Require registry presence even when GitHub is retried independently.
    const existing = await lookup(pkg.name, pkg.version);
    assert.equal(existing?.dist.integrity, pkg.integrity);
    const tag = `${pkg.name}@${pkg.version}`;
    const refPath = `/git/ref/tags/${encodeURIComponent(tag)}`;
    let ref = await request(refPath);
    if (!ref) ref = await request('/git/refs', { method: 'POST', body: { ref: `refs/tags/${tag}`, sha: manifest.commit } });
    // Our tags are lightweight; refuse an existing unrelated or annotated tag.
    assert.equal(ref.object.type, 'commit');
    assert.equal(ref.object.sha, manifest.commit, `Tag ${tag} points elsewhere`);
    let release = await request(`/releases/tags/${encodeURIComponent(tag)}`);
    if (!release) release = await request('/releases', { method: 'POST', body: {
      tag_name: tag, target_commitish: manifest.commit, name: tag, body: pkg.notes,
      prerelease: pkg.version.includes('-'), draft: false, make_latest: 'false',
    } });
    assert.equal(release.draft, false, 'Refusing to modify a draft release');
    const bytes = fs.readFileSync(path.join(directory, pkg.file));
    const asset = release.assets.find(asset => asset.name === pkg.file);
    const digest = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
    if (asset) assert.equal(asset.digest, digest, 'Existing release asset differs');
    else await request(release.upload_url.replace(/\{.*$/, '') + `?name=${encodeURIComponent(pkg.file)}`, {
      method: 'POST', bytes,
    });
  }
}

function githubRequest(endpoint, options = {}) {
  const url = endpoint.startsWith('https://uploads.github.com/') ? endpoint : `https://api.github.com/repos/${repository}${endpoint}`;
  const headers = { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': options.bytes ? 'application/octet-stream' : 'application/json' };
  return json(url, { method: options.method, headers, body: options.bytes ?? (options.body ? JSON.stringify(options.body) : undefined) });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, supplied = 'artifacts'] = process.argv.slice(2);
  const directory = path.resolve(supplied);
  if (command === 'prepare') await prepare(directory);
  else {
    assert(['verify', 'publish', 'github'].includes(command), 'Use prepare, verify, publish, or github');
    const manifest = verify(directory, process.env.RELEASE_SHA ?? sha());
    if (command === 'verify') console.log(JSON.stringify(manifest, null, 2));
    else {
      assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Publication/finalization is only supported in GitHub Actions');
      assert.equal(process.env.GITHUB_REPOSITORY, repository);
      assert.equal(process.env.GITHUB_REF, 'refs/heads/main');
      assert(['workflow_dispatch', 'workflow_run'].includes(process.env.GITHUB_EVENT_NAME), 'Unexpected release trigger');
      assert.equal(process.env.GITHUB_WORKFLOW_REF, `${repository}/.github/workflows/release.yml@refs/heads/main`);
      if (command === 'publish') {
        assert(!process.env.NPM_TOKEN && !process.env.NODE_AUTH_TOKEN, 'Use OIDC, not an npm token');
        await publishArchives(manifest, directory);
      } else {
        assert(process.env.GH_TOKEN, 'GH_TOKEN is required for tags and GitHub Releases');
        await finalize(manifest, directory, githubRequest);
      }
    }
  }
}
