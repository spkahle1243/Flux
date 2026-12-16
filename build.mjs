// Bundles the game into one HTML file that runs from anywhere, including a double-click.
import { build, context } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
const entry = process.argv.includes('--view') ? 'tools/view.js' : 'src/main.js';
const out = process.argv.includes('--view') ? 'view' : 'index';
const make = async () => {
  const r = await build({ entryPoints: [entry], bundle: true, minify: !process.argv.includes('--serve'), format: 'iife', target: 'es2020', write: false, legalComments: 'inline' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const css = readFileSync('src/ui/style.css', 'utf8');
  const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  mkdirSync('dist', { recursive: true }); writeFileSync(`dist/${out}.html`, html);
  if (process.argv.includes('--docs')) { mkdirSync('docs', { recursive: true }); writeFileSync('docs/index.html', html); writeFileSync('docs/.nojekyll', ''); }
  console.log(`dist/${out}.html`, (html.length / 1024).toFixed(0) + ' KB');
};
await make();
if (process.argv.includes('--serve')) {
  createServer(async (q, s) => { await make(); s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(readFileSync(`dist/${out}.html`)); }).listen(8080, () => console.log('http://localhost:8080'));
}
