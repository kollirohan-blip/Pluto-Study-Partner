// Turns the single-file Vite build (dist-single/) into one self-contained page,
// nail-vitals.html: CSS and JS inlined, fonts and screenshots already inlined
// as data URIs by vite.single.config.js. Opens straight from disk, no server.
//
//   npm run build:single
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'dist-single', 'assets');
const files = readdirSync(assets);
const pick = (ext) => {
  const found = files.filter((f) => f.endsWith(ext));
  if (found.length !== 1) throw new Error(`expected one ${ext} in dist-single/assets, found ${found.length}`);
  return readFileSync(join(assets, found[0]), 'utf8');
};

const css = pick('.css');
// Keep the HTML parser from ending the inline blocks early
const js = pick('.js').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
if (/<\/style/i.test(css)) throw new Error('CSS contains </style');

// Nothing may be fetched at runtime: the page has to work offline and renamed
const external = [...css.matchAll(/url\((?!["']?data:)[^)]*\)/g)].map((m) => m[0]);
if (external.length) throw new Error(`CSS still links outside files: ${external.slice(0, 3).join(', ')}`);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<meta name="description" content="Nail Vitals measures finger clubbing from three side photos of your index finger: the three clinical signs doctors use, checked against their published limits, on your iPhone. A screening aid, not a diagnosis.">
<title>Nail Vitals: Clubbing, measured</title>
<style>${css}
</style>
<style>html,body{margin:0;background:#000;color:#F2F7F6;-webkit-font-smoothing:antialiased}:root{color-scheme:dark}</style>
</head>
<body>
<div id="root"></div>
<script type="module">${js}
</script>
</body>
</html>
`;

const out = join(root, 'nail-vitals.html');
writeFileSync(out, html);
console.log(`wrote ${out} (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
