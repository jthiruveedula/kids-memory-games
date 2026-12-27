// Lists (or writes) exactly the files that go online. Tests, docs and tooling stay behind.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOP = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png', 'css', 'js', 'images/home', 'coloring'];

// Published, but never needed offline: the sharing picture and the large install icon.
export const ONLINE_ONLY = ['images/home/share.jpg', 'icon-512.png'];

const walk = path => (statSync(path).isDirectory()
  ? readdirSync(path).filter(n => !n.startsWith('.')).flatMap(n => walk(join(path, n)))
  : [path]);
const sha = data => createHash('sha256').update(data).digest('base64');

// Notes and reference pictures for the page maker, never read by the site.
const isNote = f => /^coloring\/(refs\/|pages\/(pages|[^/]+\/page)\.json$)/.test(f);

const source = f => readFileSync(join(ROOT, f));
const sources = () => TOP.flatMap(n => walk(join(ROOT, n))).map(p => relative(ROOT, p).split(sep).join('/')).filter(f => !isNote(f)).sort();

// The sheets the page links are published as one file, so the first paint waits for one request.
// Game sheets sit a folder deeper and stay apart: each arrives with its game.
export const BUNDLE = 'css/site.css';
const LINK = /[ \t]*<link rel="stylesheet" href="(css\/[^"/]+\.css)">\r?\n?/g;
export const coreSheets = () => [...source('index.html').toString().matchAll(LINK)].map(m => m[1]);

// The colouring page links a few of the same sheets by themselves, so those are published as they are too.
const shared = () => [...source('coloring/index.html').toString().matchAll(/href="\.\.\/(css\/[^"/]+\.css)"/g)].map(m => m[1]);

export function siteFiles() {
  const alone = shared();
  const core = new Set(coreSheets().filter(f => !alone.includes(f)));
  return [...sources().filter(f => !core.has(f) && f !== BUNDLE), BUNDLE].sort();
}

export const isPicture = f => f.startsWith('images/home/');

// Colouring pages are kept once they have been opened. These four are ready offline from the start,
// and so are the small pictures of all of them.
const READY = ['lion', 'elephant', 'oona', 'car'];
export const isPage = f => /^coloring\/pages\/[^/]+\/(lines\.webp|mask\.png)$/.test(f) && !READY.includes(f.split('/')[2]);

// The exact bytes that get published for one file, apart from the worker.
function plain(f) {
  if (f === BUNDLE) return Buffer.from(coreSheets().map(c => source(c).toString().trimEnd()).join('\n') + '\n');
  if (f !== 'index.html') return source(f);
  let first = true;
  return Buffer.from(source(f).toString().replace(LINK, line => {
    if (!first) return '';
    first = false;
    return line.replace(/href="[^"]+"/, `href="${BUNDLE}"`);
  }));
}

function worker(code) {
  const list = JSON.stringify(Object.fromEntries(siteFiles().filter(f => f !== 'sw.js' && !isPage(f) && !ONLINE_ONLY.includes(f))
    .map(f => [f, `sha256-${sha(plain(f))}`])), null, 2);
  const pages = siteFiles().filter(isPage).map(f => sha(source(f))).join();
  const version = createHash('sha256').update(code + list + pages).digest('hex').slice(0, 12);
  const out = code.replace('const FILES = {};', `const FILES = ${list};`).replace("'oona-dev'", `'oona-${version}'`);
  if (!out.includes(list) || !out.includes(version)) throw new Error('sw.js has lost its placeholders');
  return Buffer.from(out);
}

export const published = f => (f === 'sw.js' ? worker(source(f).toString()) : plain(f));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node scripts/site.mjs <output folder>');
  for (const f of siteFiles()) {
    mkdirSync(dirname(join(out, f)), { recursive: true });
    writeFileSync(join(out, f), published(f));
  }
  console.log(`${siteFiles().length} files written to ${out}`);
}
