// Read-only compatibility investigation. All experimental outputs stay under tmp/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({ options: { 'package-dir': { type: 'string' }, tarball: { type: 'string' }, output: { type: 'string' } } });
assert(values['package-dir'] && values.tarball, 'Provide --package-dir <unpacked-original> --tarball <original.tgz> [--output <report.json>]');
const original = path.resolve(values['package-dir']);
const manifest = JSON.parse(fs.readFileSync(path.join(original, 'package.json'), 'utf8'));
assert.equal(manifest.name, '@material/material-color-utilities');
assert.equal(manifest.version, '0.4.0', 'This investigation is specifically for the audited 0.4.0 release');
const expectedIntegrity = 'sha512-dlq6VExJReb8dhjj3a/yTigr3ncNwoFmL5Iy2ENtbDX03EmNeOEdZ+vsaGrj7RTuO+mB7L58II4LCsl4NpM8uw==';
assert.equal('sha512-' + createHash('sha512').update(fs.readFileSync(path.resolve(values.tarball))).digest('base64'), expectedIntegrity);
fs.mkdirSync(path.join(root, 'tmp'), { recursive: true });
const scratch = fs.mkdtempSync(path.join(root, 'tmp/material-investigation-'));
const packageDir = path.join(scratch, 'node_modules/@material/material-color-utilities');
fs.cpSync(original, packageDir, { recursive: true });
const require = createRequire(import.meta.url);
const bundlerRequire = createRequire(require.resolve('tsup'));
const esbuild = bundlerRequire('esbuild');
const report = { officialVersion: manifest.version, officialTarballIntegrity: expectedIntegrity };
try {
  await import(pathToFileURL(path.join(packageDir, 'index.js')).href);
  report.nativeEsmImport = { passed: true };
} catch (error) { report.nativeEsmImport = { passed: false, code: error.code, message: error.message.replaceAll(scratch, '<scratch>') }; }
try {
  createRequire(path.join(scratch, 'probe.cjs')).resolve('@material/material-color-utilities/hct/hct.js');
  report.deepImport = { passed: true };
} catch (error) { report.deepImport = { passed: false, code: error.code }; }

const extensionless = [];
for (const file of fs.readdirSync(packageDir, { recursive: true }).filter(file => /(?:\.js|\.d\.ts)$/.test(file))) {
  const content = fs.readFileSync(path.join(packageDir, file), 'utf8');
  for (const match of content.matchAll(/(?:from\s+|import\s*)['"](\.[^'"]+)['"]/g)) {
    if (!/\.[a-z]+$/i.test(match[1])) extensionless.push({ file: file.replaceAll('\\', '/'), specifier: match[1] });
  }
}
report.extensionlessImports = extensionless;
const probeFile = path.join(scratch, 'probe.mts');
fs.writeFileSync(probeFile, "import { SchemeCmf, SpecVersion, SchemeTonalSpot, Hct, argbFromHex } from '@material/material-color-utilities';\nnew SchemeTonalSpot(Hct.fromInt(argbFromHex('#6750a4')), false, 0, '2026');\nlet spec: SpecVersion; void spec; void SchemeCmf;\n");
report.typeChecks = {};
for (const [mode, module, moduleResolution] of [['Bundler', ts.ModuleKind.ESNext, ts.ModuleResolutionKind.Bundler], ['NodeNext', ts.ModuleKind.NodeNext, ts.ModuleResolutionKind.NodeNext]]) {
  const program = ts.createProgram([probeFile], { module, moduleResolution, target: ts.ScriptTarget.ES2022, strict: true, noEmit: true, skipLibCheck: false, types: [] });
  report.typeChecks[mode] = ts.getPreEmitDiagnostics(program).map(d => ({ code: d.code, file: d.file ? path.relative(scratch, d.file.fileName).replaceAll('\\', '/') : undefined, message: ts.flattenDiagnosticMessageText(d.messageText, '\n') }));
}

const bundledFile = path.join(scratch, 'official-bundled.mjs');
await esbuild.build({ entryPoints: [path.join(packageDir, 'index.js')], outfile: bundledFile, bundle: true, platform: 'node', format: 'esm', logLevel: 'silent' });
const official = await import(pathToFileURL(bundledFile).href);
const required = ['argbFromHex', 'hexFromArgb', 'Blend', 'Hct', 'MaterialDynamicColors', 'SchemeCmf', 'SchemeContent', 'SchemeExpressive', 'SchemeFidelity', 'SchemeFruitSalad', 'SchemeMonochrome', 'SchemeNeutral', 'SchemeRainbow', 'SchemeTonalSpot', 'SchemeVibrant', 'TonalPalette', 'sourceColorFromImage'];
report.esbuild = { rootBundlePassed: true, requiredRuntimeExportsMissing: required.filter(name => !(name in official)) };
report.materialDynamicColorsMethodsPresent = ['primary', 'primaryDim', 'secondaryDim', 'tertiaryDim', 'errorDim', 'background'].every(name => typeof new official.MaterialDynamicColors()[name] === 'function');
const sourceFile = path.join(root, 'packages/md3e/src/palette-generator.ts');
const source = fs.readFileSync(sourceFile, 'utf8');
const tokenMethods = [...source.matchAll(/\['[^']+', '([^']+)'\]/g)].map(match => match[1]);
report.tokenMethodsMissing = tokenMethods.filter(name => typeof new official.MaterialDynamicColors()[name] !== 'function');
const resolveOfficial = {
  name: 'official-material-probe',
  setup(build) {
    build.onResolve({ filter: /^@quasar-repaint\/material-color-utilities$/ }, () => ({ path: path.join(packageDir, 'index.js') }));
  },
};
try {
  await esbuild.build({ entryPoints: [sourceFile], bundle: true, write: false, platform: 'node', format: 'esm', plugins: [resolveOfficial], logLevel: 'silent' });
  report.unmodifiedGeneratorBundle = { passed: true };
} catch (error) { report.unmodifiedGeneratorBundle = { passed: false, errors: error.errors.map(e => e.text.replaceAll(scratch, '<scratch>').replaceAll(path.relative(root, scratch).replaceAll('\\', '/'), '<scratch>')) }; }

// Diagnostic adaptations only, in memory. Neither is an approved replacement.
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/palette/baseline.json'), 'utf8'));
report.diagnosticPaletteComparisons = {};
for (const mode of ['requested2026', 'forced2025']) {
  let probe = source.replace(/\s*SchemeCmf,\r?\n/, '\n').replace('cmf: SchemeCmf,', 'cmf: undefined,');
  if (mode === 'forced2025') probe = probe.replace("new SchemeClass(sourceColorHct, isDark, contrast, '2026')", "new SchemeClass(sourceColorHct, isDark, contrast, '2025')");
  const file = path.join(scratch, `${mode}.mjs`);
  await esbuild.build({ stdin: { contents: probe, resolveDir: path.dirname(sourceFile), sourcefile: 'diagnostic.ts', loader: 'ts' }, outfile: file, bundle: true, platform: 'node', format: 'esm', plugins: [resolveOfficial], logLevel: 'silent' });
  const { generatePalette } = await import(pathToFileURL(file).href);
  const result = { attempted: 0, equal: 0, different: 0, errors: 0, cmfHctUnavailable: 0, examples: [] };
  for (const { hex, oklab, scheme, contrastLevel, tokens } of baseline) {
    if (!oklab && scheme === 'cmf') { result.cmfHctUnavailable++; continue; }
    result.attempted++;
    try {
      const actual = generatePalette(hex, { oklab, scheme, contrastLevel });
      try { assert.deepEqual(actual, tokens); result.equal++; }
      catch {
        result.different++;
        if (result.examples.length < 3) {
          const differences = [];
          for (const mode of ['light', 'dark']) for (const token of new Set([...Object.keys(tokens[mode]), ...Object.keys(actual[mode])])) if (tokens[mode][token] !== actual[mode][token]) differences.push({ mode, token, expected: tokens[mode][token], actual: actual[mode][token] });
          result.examples.push({ hex, oklab, scheme, contrastLevel, differentTokenCount: differences.length, differences: differences.slice(0, 5) });
        }
      }
    } catch (error) {
      result.errors++;
      if (result.examples.length < 3) result.examples.push({ hex, oklab, scheme, contrastLevel, error: error.message });
    }
  }
  report.diagnosticPaletteComparisons[mode] = result;
}
const output = values.output ? path.resolve(values.output) : path.join(scratch, 'report.json');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ output, nativeEsmImport: report.nativeEsmImport, deepImport: report.deepImport, extensionlessRuntimeImports: extensionless.filter(x => x.file.endsWith('.js')).length, extensionlessDeclarationImports: extensionless.filter(x => x.file.endsWith('.d.ts')).length, esbuild: report.esbuild, unmodifiedGeneratorBundle: report.unmodifiedGeneratorBundle, comparisons: report.diagnosticPaletteComparisons }, null, 2));
