import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, 'dist/client');
const vendorDir = resolve(outDir, 'vendor');

mkdirSync(outDir, { recursive: true });
mkdirSync(vendorDir, { recursive: true });
copyFileSync(resolve(rootDir, 'src/client/splash.html'), resolve(outDir, 'splash.html'));

await build({
  entryPoints: [resolve(rootDir, 'src/client/splash.ts')],
  outfile: resolve(outDir, 'splash.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  sourcemap: false,
});

await build({
  entryPoints: [resolve(rootDir, 'src/client/pixi-csp.ts')],
  outfile: resolve(vendorDir, 'pixi.min.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  sourcemap: false,
});

console.log('Built reddit/dist/client/splash.html + splash.js + vendor/pixi.min.js (CSP-safe)');
