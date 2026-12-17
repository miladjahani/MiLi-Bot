import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

fs.mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  outfile: 'dist/worker.js',
  legalComments: 'none',
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});

// Also emit Pages-compatible _worker.js
fs.copyFileSync('dist/worker.js', 'dist/_worker.js');

// Copy logo asset for static serving if deployed on Pages
if (fs.existsSync('assets/logo.jpg')) {
  fs.mkdirSync(path.join('dist', 'assets'), { recursive: true });
  fs.copyFileSync('assets/logo.jpg', path.join('dist', 'assets', 'logo.jpg'));
}

const sizeKb = (fs.statSync('dist/worker.js').size / 1024).toFixed(2);
console.log(`Built MiLi-Bot -> dist/worker.js & dist/_worker.js (${sizeKb} KB)`);
