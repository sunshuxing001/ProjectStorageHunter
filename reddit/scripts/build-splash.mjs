import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, 'dist/client');
const vendorDir = resolve(outDir, 'vendor');

mkdirSync(outDir, { recursive: true });
mkdirSync(vendorDir, { recursive: true });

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

const splashHash = createHash('sha256').update(readFileSync(resolve(outDir, 'splash.js'))).digest('hex').slice(0, 10);
const pixiHash = createHash('sha256').update(readFileSync(resolve(vendorDir, 'pixi.min.js'))).digest('hex').slice(0, 10);

const splashTpl = readFileSync(resolve(rootDir, 'src/client/splash.html'), 'utf8');
writeFileSync(
  resolve(outDir, 'splash.html'),
  splashTpl.replace('<script src="splash.js"></script>', `<script src="splash.js?v=${splashHash}"></script>`)
);

const gameHtmlPath = resolve(outDir, 'game.html');
const gameHtml = readFileSync(gameHtmlPath, 'utf8').replace(
  /<script src="vendor\/pixi\.min\.js(?:\?v=[a-f0-9]+)?"><\/script>/,
  `<script src="vendor/pixi.min.js?v=${pixiHash}"></script>`
);
writeFileSync(gameHtmlPath, gameHtml);

console.log('Built reddit/dist/client/splash.html + splash.js + vendor/pixi.min.js (CSP-safe)');
