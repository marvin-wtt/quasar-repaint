import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pnpm = process.env.npm_execpath;
if (!pnpm) throw new Error('Run through corepack pnpm version:packages');
execFileSync(process.execPath, [require.resolve('@changesets/cli/bin.js'), 'version'], { stdio: 'inherit' });
const isScript = /\.[cm]?js$/.test(pnpm);
execFileSync(isScript ? process.execPath : pnpm,
  [...(isScript ? [pnpm] : []), 'install', '--lockfile-only', '--ignore-scripts', '--no-frozen-lockfile'], { stdio: 'inherit' });
