import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const posix = value => value.replaceAll('\\', '/');

export function fixture(t) {
  const parent = path.resolve(tmpdir());
  const dir = fs.mkdtempSync(path.join(parent, 'quasar-repaint-test-'));
  t.after(() => {
    assert.equal(path.dirname(dir), parent);
    assert(path.basename(dir).startsWith('quasar-repaint-test-'));
    fs.rmSync(dir, { recursive: true, force: true });
  });
  return dir;
}

export function write(dir, file, content = '') {
  const target = path.join(dir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  return target;
}
