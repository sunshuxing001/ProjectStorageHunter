import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, 'dist/server');

mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [resolve(rootDir, 'src/server/index.ts')],
  outfile: resolve(outDir, 'index.cjs'),
  bundle: true,
  format: 'cjs',
  platform: 'node',
  target: ['node22'],
  minify: false,
  sourcemap: false,
});

console.log('Built reddit/dist/server/index.cjs');
