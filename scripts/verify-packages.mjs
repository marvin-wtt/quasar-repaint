import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { archiveName, integrity, packageNames, registry, repository } from './release.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
process.on('uncaughtException', error => {
  if (error.stdout) console.error(error.stdout.toString());
  if (error.stderr) console.error(error.stderr.toString());
  console.error(error.message);
  process.exitCode = 1;
});
const artifacts = path.join(root, 'artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const pnpm = process.env.npm_execpath;
assert(pnpm, 'Run through corepack pnpm test:package');
function runPnpm(args) {
  const command = /\.[cm]?js$/.test(pnpm) ? process.execPath : pnpm;
  execFileSync(command, /\.[cm]?js$/.test(pnpm) ? [pnpm, ...args] : args, { cwd: root, stdio: 'pipe' });
}
function findNpmCli() {
  const candidates = [
    path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
    path.resolve(path.dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js'),
  ];
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    candidates.push(path.join(dir, 'node_modules/npm/bin/npm-cli.js'));
    const executable = path.join(dir, 'npm');
    if (fs.existsSync(executable)) {
      const actual = fs.realpathSync(executable);
      if (actual.endsWith('npm-cli.js')) candidates.push(actual);
    }
  }
  const cli = candidates.find(file => fs.existsSync(file));
  assert(cli, 'An npm installation is required for the isolated consumer check');
  return cli;
}
const tarballs = {};
const integrities = {};
for (const name of ['core', 'md3e']) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, `packages/${name}/package.json`), 'utf8'));
  runPnpm(['--filter', manifest.name, 'pack', '--pack-destination', artifacts]);
  const tarball = path.join(artifacts, archiveName(manifest.name, manifest.version));
  assert(fs.existsSync(tarball), tarball);
  const contents = execFileSync('tar', ['-tf', tarball], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  for (const file of ['package/package.json', 'package/README.md', 'package/LICENSE', 'package/CHANGELOG.md', 'package/dist/index.js', 'package/dist/index.cjs', 'package/dist/index.d.ts', 'package/dist/index.d.cts']) assert(contents.includes(file), file);
  assert(!contents.some(file => /(?:^|\/)node_modules\/|^package\/src\//.test(file)));
  if (name === 'md3e') {
    assert(contents.includes('package/THIRD_PARTY_NOTICES.md'));
    assert(contents.includes('package/dist/theme/base.scss'));
    assert(contents.includes('package/dist/theme/components/QMenu.scss'));
    assert(!contents.includes('package/dist/theme/boot.ts'));
    for (const file of ['dist/components/global.d.ts', 'dist/components/index.js', 'dist/components/index.cjs', 'dist/boot/components.js', 'dist/boot/components.cjs']) assert(contents.includes(`package/${file}`), file);
    for (const file of ['Md3eBtn.md', 'Md3eBtnGroup.md', 'Md3eToolbar.md', 'colors.md']) assert(contents.includes(`package/docs/${file}`));
  }
  const packedManifest = JSON.parse(execFileSync('tar', ['-xOf', tarball, 'package/package.json'], { encoding: 'utf8' }));
  assert(!/(?:workspace:|link:|file:)/.test(JSON.stringify(packedManifest)));
  assert.equal(packedManifest.name, packageNames[name === 'core' ? 0 : 1]);
  assert.equal(packedManifest.version, manifest.version);
  assert.equal(packedManifest.private ?? false, false);
  assert.equal(packedManifest.publishConfig.access, 'public');
  assert.equal(packedManifest.publishConfig.registry, registry);
  assert.equal(packedManifest.repository.url, `git+https://github.com/${repository}.git`);
  assert.equal(packedManifest.repository.directory, `packages/${name}`);
  assert.equal(packedManifest.bugs, `https://github.com/${repository}/issues`);
  const readme = execFileSync('tar', ['-xOf', tarball, 'package/README.md'], { encoding: 'utf8' });
  assert(readme.slice(0, 650).includes('Anoyomoose'), 'Original authorship must be prominent in the published README');
  tarballs[name] = tarball;
  integrities[name] = integrity(fs.readFileSync(tarball));
}

const consumer = fs.mkdtempSync(path.join(tmpdir(), 'quasar-repaint-packed-'));
fs.writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({
  name: 'quasar-repaint-isolated-consumer', private: true, type: 'module',
  dependencies: {
    '@inscriva/quasar-repaint-core': tarballs.core,
    '@inscriva/quasar-repaint-md3e': tarballs.md3e,
    '@quasar/vite-plugin': '2.0.2', '@vitejs/plugin-vue': '6.0.10',
    quasar: '2.35.3', vue: '3.5.45', vite: '8.3.8', sass: '1.108.2', typescript: '5.9.3',
  },
}, null, 2));
console.log(`Installing packed packages into isolated npm consumer: ${consumer}`);
execFileSync(process.execPath, [findNpmCli(), 'install', '--ignore-scripts', '--strict-peer-deps', '--no-audit', '--no-fund', '--package-lock=false', '--cache', path.join(root, 'tmp/npm-cache')], { cwd: consumer, stdio: 'pipe' });
const components = ['Md3eBtn', 'Md3eBtnGroup', 'Md3eFab', 'Md3eFabAction', 'Md3eToolbar', 'Md3eSlider'];
const typeSource = `
import { freshPaint, type FreshPaintOptions } from '@inscriva/quasar-repaint-core';
import { md3eTheme, type SchemeConfig } from '@inscriva/quasar-repaint-md3e';
import { generatePaletteFromHex, okPresets } from '@inscriva/quasar-repaint-md3e/palette';
import boot from '@inscriva/quasar-repaint-md3e/boot';
${components.map(name => `import { ${name} } from '@inscriva/quasar-repaint-md3e/components/${name}';`).join('\n')}
const config: SchemeConfig = okPresets.tonalSpot!;
const options: FreshPaintOptions = { appDir: '.', themes: [md3eTheme({ scheme: config, oklab: true })] };
freshPaint(options); generatePaletteFromHex('#6750a4'); boot();
const booleanModel: InstanceType<typeof Md3eBtn>['$props'] = { modelValue: true };
const arrayModel: InstanceType<typeof Md3eBtn>['$props'] = { modelValue: ['a'], value: 'a' };
void booleanModel; void arrayModel;
${components.map(name => `void ${name};`).join('\n')}
`;
for (const extension of ['mts', 'cts']) fs.writeFileSync(path.join(consumer, `types.${extension}`), typeSource);
fs.writeFileSync(path.join(consumer, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, skipLibCheck: false, target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', types: [] }, files: ['types.mts', 'types.cts'] }, null, 2));
execFileSync(process.execPath, [path.join(consumer, 'node_modules/typescript/bin/tsc'), '--noEmit'], { cwd: consumer, stdio: 'pipe' });
// Opt-in global registration: plugin, boot entry and the GlobalComponents augmentation via tsconfig "types".
const globalSource = `
import { createApp, type GlobalComponents } from 'vue';
import { Md3eComponents, MBtn, type Md3eComponentName } from '@inscriva/quasar-repaint-md3e/components';
import componentsBoot from '@inscriva/quasar-repaint-md3e/boot/components';
const only: Md3eComponentName[] = ['MBtn', 'MToolbar'];
createApp({}).use(Md3eComponents).use(Md3eComponents, { components: only });
void componentsBoot;
const registered: typeof MBtn = {} as GlobalComponents['MBtn'];
const props: InstanceType<GlobalComponents['MBtn']>['$props'] = { tonal: true, modelValue: ['a'], value: 'a' };
// @ts-expect-error -- the augmentation keeps prop checking
const wrong: InstanceType<GlobalComponents['MBtn']>['$props'] = { tonal: 'yes' };
${['MBtnGroup', 'MFab', 'MFabAction', 'MSlider', 'MToolbar'].map(name => `void (null as unknown as GlobalComponents['${name}']);`).join('\n')}
void registered; void props; void wrong;
`;
for (const extension of ['mts', 'cts']) fs.writeFileSync(path.join(consumer, `global.${extension}`), globalSource);
fs.writeFileSync(path.join(consumer, 'tsconfig.global.json'), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, skipLibCheck: false, target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', types: ['@inscriva/quasar-repaint-md3e/components/global'] }, files: ['global.mts', 'global.cts'] }, null, 2));
execFileSync(process.execPath, [path.join(consumer, 'node_modules/typescript/bin/tsc'), '--noEmit', '-p', 'tsconfig.global.json'], { cwd: consumer, stdio: 'pipe' });

const runtime = `
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { freshPaint } from '@inscriva/quasar-repaint-core';
import { md3eTheme } from '@inscriva/quasar-repaint-md3e';
import { generatePaletteFromHex } from '@inscriva/quasar-repaint-md3e/palette';
const require = createRequire(import.meta.url);
assert.equal(typeof freshPaint, 'function');
assert.equal(require('@inscriva/quasar-repaint-md3e').md3eTheme().name, 'md3e');
assert.equal(typeof require('@inscriva/quasar-repaint-core').freshPaint, 'function');
assert.deepEqual(require('@inscriva/quasar-repaint-md3e/palette').generatePaletteFromHex('#6750a4'), generatePaletteFromHex('#6750a4'));
assert.equal(typeof (await import('@inscriva/quasar-repaint-md3e/boot')).default, 'function');
assert.equal(typeof require('@inscriva/quasar-repaint-md3e/boot').default, 'function');
for (const name of ${JSON.stringify(components)}) {
  assert((await import('@inscriva/quasar-repaint-md3e/components/' + name))[name]);
  assert(require('@inscriva/quasar-repaint-md3e/components/' + name)[name]);
}
{
  const { createApp } = await import('vue');
  const esm = await import('@inscriva/quasar-repaint-md3e/components');
  const cjs = require('@inscriva/quasar-repaint-md3e/components');
  for (const { Md3eComponents, MBtn, MToolbar } of [esm, cjs]) {
    const app = createApp({});
    app.use(Md3eComponents);
    assert.deepEqual(Object.keys(app._context.components).sort(), ['MBtn', 'MBtnGroup', 'MFab', 'MFabAction', 'MSlider', 'MToolbar']);
    assert.equal(app.component('MBtn'), MBtn);
    const partial = createApp({});
    partial.use(Md3eComponents, { components: ['MToolbar'] });
    assert.deepEqual(Object.keys(partial._context.components), ['MToolbar']);
    assert.equal(partial.component('MToolbar'), MToolbar);
  }
  assert.equal(esm.MBtn, (await import('@inscriva/quasar-repaint-md3e/components/Md3eBtn')).MBtn, 'one shared component identity in ESM');
  for (const bootModule of [await import('@inscriva/quasar-repaint-md3e/boot/components'), require('@inscriva/quasar-repaint-md3e/boot/components')]) {
    const app = createApp({});
    bootModule.default({ app });
    assert.equal(app.component('MSlider'), app._context.components.MSlider);
    assert.equal(Object.keys(app._context.components).length, 6);
  }
}
for (const entry of ['theme/base.scss', 'dist/theme/base.scss']) assert(fs.existsSync(new URL(import.meta.resolve('@inscriva/quasar-repaint-md3e/' + entry))));
assert(fs.existsSync(md3eTheme().dir));
const baseline = JSON.parse(fs.readFileSync(${JSON.stringify(path.join(root, 'tests/fixtures/palette/baseline.json'))}, 'utf8'));
assert.equal(baseline.length, 240);
const cjsPalette = require('@inscriva/quasar-repaint-md3e/palette');
for (const { hex, oklab, scheme, contrastLevel, tokens } of baseline) {
  const options = { oklab, scheme, contrastLevel };
  assert.deepEqual(generatePaletteFromHex(hex, options), tokens);
  assert.deepEqual(cjsPalette.generatePaletteFromHex(hex, options), tokens);
}
`;
fs.writeFileSync(path.join(consumer, 'smoke.mjs'), runtime);
execFileSync(process.execPath, ['smoke.mjs'], { cwd: consumer, stdio: 'pipe' });

fs.mkdirSync(path.join(consumer, 'src/theme/md3e/components'), { recursive: true });
fs.writeFileSync(path.join(consumer, 'src/theme/md3e/components/QBadge.scss'), '.packed-override { --consumer-override: 1; }');
fs.writeFileSync(path.join(consumer, 'quasar.variables.scss'), '// Default colors come from MD3E.\n');
fs.writeFileSync(path.join(consumer, 'index.html'), '<div id="app"></div><script type="module" src="/main.js"></script>');
fs.writeFileSync(path.join(consumer, 'main.js'), "import 'quasar/src/css/index.sass'; import './app.scss'; import { generatePaletteFromHex } from '@inscriva/quasar-repaint-md3e/palette'; window.palette = generatePaletteFromHex('#008577');");
fs.writeFileSync(path.join(consumer, 'app.scss'), ".consumer { color: $primary; }\n@import '@inscriva/quasar-repaint-md3e/theme/components/QBtn.scss';\n");
fs.writeFileSync(path.join(consumer, 'build.mjs'), `
import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { quasar } from '@quasar/vite-plugin';
import { freshPaint } from '@inscriva/quasar-repaint-core';
import { md3eTheme } from '@inscriva/quasar-repaint-md3e';
import path from 'node:path';
await build({ root: process.cwd(), logLevel: 'error', plugins: [vue(), quasar({ sassVariables: path.resolve('quasar.variables.scss') }), freshPaint({ themes: [md3eTheme()] })], css: { preprocessorOptions: { sass: { logger: { warn() {}, debug() {} } }, scss: { logger: { warn() {}, debug() {} } } } } });
`);
execFileSync(process.execPath, ['build.mjs'], { cwd: consumer, stdio: 'pipe' });
const css = fs.readdirSync(path.join(consumer, 'dist/assets')).filter(file => file.endsWith('.css')).map(file => fs.readFileSync(path.join(consumer, 'dist/assets', file), 'utf8')).join('\n');
assert(css.includes('--md3-primary'));
assert(css.includes('.packed-override'));
assert(css.includes('--consumer-override:1') || css.includes('--consumer-override: 1'));
assert(!/from\s*["'](?:@quasar-repaint\/material-color-utilities|ok-material-colors)["']/.test(fs.readFileSync(path.join(consumer, 'node_modules/@inscriva/quasar-repaint-md3e/dist/palette.js'), 'utf8')));
for (const name of ['core', 'md3e']) assert.equal(integrity(fs.readFileSync(tarballs[name])), integrities[name]);
fs.writeFileSync(path.join(artifacts, 'verification.json'), JSON.stringify({ tarballs: Object.fromEntries(Object.entries(tarballs).map(([name, file]) => [name, path.basename(file)])), integrities, checks: ['pack metadata and notices', 'ESM/CJS runtime exports', 'all 240 original palettes in packed ESM/CJS', 'strict NodeNext .mts/.cts declarations', 'opt-in global component plugin, boot and typings', 'public and legacy Sass exports', 'real isolated Vite/Quasar Sass build with user override'], passed: true }, null, 2) + '\n');
// Kept on failure for inspection; removed once everything has passed.
fs.rmSync(consumer, { recursive: true, force: true });
console.log('Packed ESM/CJS, strict declarations, stylesheet exports and isolated Quasar build passed.');
