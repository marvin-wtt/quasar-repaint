import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { generatePaletteFromHex } from '../packages/md3e/dist/palette.js';
import { md3eTheme } from '../packages/md3e/dist/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../packages/md3e/dist/palette.cjs');
const baseline = JSON.parse(fs.readFileSync(new URL('./fixtures/palette/baseline.json', import.meta.url), 'utf8'));

test('all 240 original palette cases match rebuilt ESM and CJS output exactly', () => {
  assert.equal(baseline.length, 240, 'The original palette matrix must not be reduced');
  for (const { hex, oklab, scheme, contrastLevel, tokens } of baseline) {
    const options = { oklab, scheme, contrastLevel };
    const context = JSON.stringify({ hex, ...options });
    assert.deepEqual(generatePaletteFromHex(hex, options), tokens, `ESM ${context}`);
    assert.deepEqual(cjs.generatePaletteFromHex(hex, options), tokens, `CJS ${context}`);
  }
});

test('build-time descriptor exposes assets and honors custom semantic seeds', () => {
  const theme = md3eTheme({ warningColor: '#FB8C00' });
  assert.equal(theme.name, 'md3e');
  assert(fs.existsSync(`${theme.dir}/variables.scss`));
  assert(theme.generateVariables().includes('$md3-warning'));
  assert.notDeepEqual(generatePaletteFromHex('#6750a4', { warningColor: '#FB8C00' }), generatePaletteFromHex('#6750a4'));
});
