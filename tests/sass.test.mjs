import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import * as dartSass from 'sass';
import * as embeddedSass from 'sass-embedded';
import { freshPaint } from '../packages/core/dist/index.js';
import { md3eTheme } from '../packages/md3e/dist/index.js';
import { fixture, posix, write } from './helpers.mjs';

const require = createRequire(import.meta.url);
const quasarRoot = path.dirname(require.resolve('quasar/package.json'));

for (const [name, sass] of [['Dart Sass', dartSass], ['Sass Embedded', embeddedSass]]) {
  for (const entry of ['src/css/index.sass', 'dist/quasar.sass']) {
    test(`${name}: real Quasar ${entry}, theme assets and strip rules`, t => {
      const dir = fixture(t);
      write(dir, 'package.json', '{}');
      const plugin = freshPaint({ themes: [md3eTheme()] });
      plugin.configResolved({ root: dir });
      const file = path.join(quasarRoot, entry);
      const original = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
      // Like Quasar's Vite integration, keep Sass built-in @use directives first.
      const lastUse = [...original.matchAll(/^@use[^\n]*\n/gm)].at(-1);
      const insertion = lastUse ? lastUse.index + lastUse[0].length : 0;
      const source = original.slice(0, insertion) + `@import '${posix(path.join(quasarRoot, 'src/css/variables.sass'))}'\n` + original.slice(insertion);
      const transformed = plugin.transform(source, file);
      assert(transformed, 'Quasar entry must be transformed');
      const result = sass.compileString(transformed.code, {
        ...plugin.config().css.preprocessorOptions.sass,
        // Vite normally resolves injected absolute filesystem imports to file URLs.
        importers: [{ findFileUrl: url => path.isAbsolute(url) ? pathToFileURL(url) : null }],
        syntax: 'indented', url: pathToFileURL(file), logger: { warn() {}, debug() {} },
      });
      assert(result.css.includes('--md3-primary'));
      assert.match(result.css, /\.q-date\s*\{[^}]*min-width: 328px/s);
      assert(!/\.q-dark\s*\{\s*color: #fff;\s*background: var\(--q-dark\)/.test(result.css), 'stock q-dark must be stripped');
    });
  }
}
