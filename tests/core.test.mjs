import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { freshPaint } from '../packages/core/dist/index.js';
import { fixture, posix, write } from './helpers.mjs';

const source = "@import '/node_modules/quasar/src/css/variables.sass'\n@import './components/QBtn.sass'\n@import './core/animations.sass'\n";
const entryId = '/node_modules/quasar/src/css/index.sass';

test('C1/C2: nearest package root and relative/absolute appDir locate generated variables', t => {
  const dir = fixture(t);
  const app = path.join(dir, 'workspace/app');
  write(dir, 'package.json', '{}');
  write(app, 'package.json', '{}');
  fs.mkdirSync(path.join(app, 'src/deep'), { recursive: true });
  const theme = { name: 'test', dir, generateVariables: () => '$value: red !default;' };
  for (const options of [{}, { appDir: '../..' }, { appDir: app }]) {
    const plugin = freshPaint({ themes: [theme], ...options });
    plugin.configResolved({ root: path.join(app, 'src/deep') });
    assert.equal(fs.readFileSync(path.join(app, '.quasar/theme.test.scss'), 'utf8'), '$value: red !default;');
    assert(plugin.transform(source, entryId).code.includes(posix(path.join(app, '.quasar/theme.test.scss'))));
  }
  const workspacePlugin = freshPaint({ themes: [theme], appDir: 'workspace/app' });
  workspacePlugin.configResolved({ root: dir });
  assert(workspacePlugin.transform(source, entryId).code.includes(posix(path.join(app, '.quasar/theme.test.scss'))));
});

test('C1: ancestor search terminates and falls back when no package manifest exists', t => {
  const dir = fixture(t);
  // The OS temporary fixture deliberately has no package manifest in its ancestry.
  for (let ancestor = dir; ; ancestor = path.dirname(ancestor)) {
    assert(!fs.existsSync(path.join(ancestor, 'package.json')), `Unexpected ancestor manifest: ${ancestor}`);
    if (path.dirname(ancestor) === ancestor) break;
  }
  const plugin = freshPaint({ themes: [{ name: 'test', dir, generateVariables: () => '$x: 1;' }] });
  plugin.configResolved({ root: dir });
  assert(fs.existsSync(path.join(dir, '.quasar/theme.test.scss')));
});

test('C3: import precedence, user replacements, spaces and theme ordering are preserved', t => {
  const dir = fixture(t);
  write(dir, 'package.json', '{}');
  const themeDir = path.join(dir, 'package theme');
  const userDir = path.join(dir, 'src/theme/test');
  for (const file of ['variables.pre.scss', 'variables.scss', 'variables.post.sass', 'components/QBtn.sass', 'base.scss']) write(userDir, file);
  for (const file of ['variables.scss', 'components/QBtn.scss', 'components/QItem.scss', 'base.scss']) write(themeDir, file);
  const secondDir = path.join(dir, 'second theme');
  write(secondDir, 'variables.scss');
  const plugin = freshPaint({ themes: [
    { name: 'test', dir: themeDir, generateVariables: () => '$x: 1;' },
    { name: 'second', dir: secondDir },
  ] });
  plugin.configResolved({ root: dir });
  const output = plugin.transform(source, entryId).code;
  const ordered = [
    path.join(userDir, 'variables.pre.scss'), path.join(dir, '.quasar/theme.test.scss'),
    path.join(userDir, 'variables.scss'), path.join(themeDir, 'variables.scss'),
    path.join(userDir, 'variables.post.sass'), path.join(secondDir, 'variables.scss'),
  ].map(posix);
  let previous = -1;
  for (const file of ordered) {
    const current = output.indexOf(file);
    assert(current > previous, file);
    previous = current;
  }
  assert(output.includes(posix(path.join(userDir, 'components/QBtn.sass'))));
  assert(!output.includes(posix(path.join(themeDir, 'components/QBtn.scss'))));
  assert(output.indexOf(posix(path.join(themeDir, 'components/QItem.scss'))) < output.indexOf('./core/animations.sass'));
  assert(output.includes(posix(path.join(userDir, 'base.scss'))));
  assert(!output.includes(posix(path.join(themeDir, 'base.scss'))));
  assert(output.indexOf(posix(path.join(userDir, 'base.scss'))) > output.indexOf('./core/animations.sass'));
});

test('C4: Windows entry IDs, Vue style queries and ordinary JavaScript', t => {
  const dir = fixture(t);
  write(dir, 'package.json', '{}');
  write(dir, 'theme/variables.scss');
  write(dir, 'theme/components/QBtn.scss');
  const plugin = freshPaint({ themes: [{ name: 'test', dir: path.join(dir, 'theme') }] });
  plugin.configResolved({ root: dir });
  for (const id of [entryId, 'C:\\app\\node_modules\\quasar\\src\\css\\index.sass?direct', '/app/node_modules/quasar/dist/quasar.sass']) {
    assert(plugin.transform(source, id).code.includes('/theme/components/QBtn.scss'));
  }
  const scss = "@import '/node_modules/quasar/src/css/variables.sass';\n.box { color: red; }";
  for (const id of ['/App.vue?vue&type=style&lang.scss', '/App.scss']) assert(plugin.transform(scss, id).code.includes("variables.scss';"));
  assert.equal(plugin.transform(source, '/ordinary.js'), null);
  assert(plugin.transform('.box {}', '/ordinary.scss').code.includes('/theme/variables.scss'));
});

test('modern Quasar comma imports and inline SCSS retain app-variable precedence', t => {
  const dir = fixture(t);
  write(dir, 'package.json', '{}');
  write(dir, 'theme/variables.scss');
  const plugin = freshPaint({ themes: [{ name: 'test', dir: path.join(dir, 'theme') }] });
  plugin.configResolved({ root: dir });
  const code = "@import 'app-variables.scss', 'quasar/src/css/variables.sass';.box { color: $primary; }";
  const output = plugin.transform(code, '/App.vue?vue&type=style&lang.scss').code;
  assert(output.indexOf("@import 'app-variables.scss';") < output.indexOf('/theme/variables.scss'));
  assert(output.indexOf('/theme/variables.scss') < output.indexOf("@import 'quasar/src/css/variables.sass';"));
  assert(output.includes('.box { color: $primary; }'));
});

test('optimized variable closures still receive theme variables after Sass module directives', t => {
  const dir = fixture(t);
  write(dir, 'package.json', '{}');
  const themeDir = path.join(dir, "theme's directory");
  write(themeDir, 'variables.scss');
  write(themeDir, 'components/QBtn.scss');
  const plugin = freshPaint({ themes: [{ name: 'test', dir: themeDir }] });
  plugin.configResolved({ root: dir });
  const code = "@use 'sass:math';\r\n@import '/quasar/variable-closure.scss';\r\n.box { color: $md3-primary; }";
  const output = plugin.transform(code, '/ordinary.scss').code;
  assert(output.startsWith("@use 'sass:math';\n@import '"));
  assert(output.includes("theme\\'s directory/variables.scss"));
  assert(!output.includes('components/QBtn.scss'), 'ordinary Sass is not a Quasar entry');
});
