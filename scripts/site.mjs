// Lists (or writes) exactly the files that go online. Tests, docs and tooling stay behind.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOP = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png', 'css', 'js', 'images/home', 'coloring'];

const walk = path => (statSync(path).isDirectory()
  ? readdirSync(path).filter(n => !n.startsWith('.')).flatMap(n => walk(join(path, n)))
  : [path]);
const sha = data => createHash('sha256').update(data).digest('base64');

// Notes for the page maker, never read by the site.
const isNote = f => /^coloring\/pages\/(pages|[^/]+\/page)\.json$/.test(f);

export const siteFiles = () => TOP.flatMap(n => walk(join(ROOT, n))).map(p => relative(ROOT, p).split(sep).join('/')).filter(f => !isNote(f)).sort();

// Front page pictures are stored when first seen, so the games are ready offline sooner.
export const isPicture = f => f.startsWith('images/home/');

// Colouring pages are kept once they have been opened. These four are ready offline from the start,
// and so are the small pictures of all of them.
const READY = ['lion', 'elephant', 'oona', 'car'];
export const isPage = f => /^coloring\/pages\/[^/]+\/(lines\.webp|mask\.png)$/.test(f) && !READY.includes(f.split('/')[2]);

function worker(source) {
  const list = JSON.stringify(Object.fromEntries(siteFiles().filter(f => f !== 'sw.js' && !isPicture(f) && !isPage(f))
    .map(f => [f, `sha256-${sha(readFileSync(join(ROOT, f)))}`])), null, 2);
  const pictures = siteFiles().filter(f => isPicture(f) || isPage(f)).map(f => sha(readFileSync(join(ROOT, f)))).join();
  const version = createHash('sha256').update(source + list + pictures).digest('hex').slice(0, 12);
  const out = source.replace('const FILES = {};', `const FILES = ${list};`).replace("'oona-dev'", `'oona-${version}'`);
  if (!out.includes(list) || !out.includes(version)) throw new Error('sw.js has lost its placeholders');
  return Buffer.from(out);
}

// The exact bytes that get published for one file.
export const published = f => {
  const data = readFileSync(join(ROOT, f));
  return f === 'sw.js' ? worker(data.toString()) : data;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node scripts/site.mjs <output folder>');
  for (const f of siteFiles()) {
    mkdirSync(dirname(join(out, f)), { recursive: true });
    writeFileSync(join(out, f), published(f));
  }
  console.log(`${siteFiles().length} files written to ${out}`);
}
