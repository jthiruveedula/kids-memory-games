// Copies only what the colouring part needs into a folder, for wrapping as a phone app.
// Paths stay as they are, so coloring/index.html works. Fails if anything reached is missing.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './site.mjs';

// Never copied: reference pictures, the page maker's notes and tests.
const isLeftOut = f => /^(tests\/|coloring\/refs\/|coloring\/pages\/(pages|[^/]+\/page)\.json$)|\.test\.js$/.test(f);
// Reached by the page but not wanted: the home page is the wrapper's, and a phone app needs no worker.
const isElsewhere = f => f === 'index.html' || f === 'sw.js';

const IMPORTS = [
  /^[ \t]*(?:import|export)\b[^'"`;()=]*?\bfrom\s*['"]([^'"]+)['"]/gm,
  /^[ \t]*import\s*['"]([^'"]+)['"]/gm,
  /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
];
const all = (text, pattern) => [...text.matchAll(pattern)].map(m => m.slice(1).find(v => v !== undefined));

/** What one file points at, as [address, what it is relative to]. */
function links(file, text) {
  const near = posix.dirname(file);
  if (file.endsWith('.js')) {
    if (/\bimport\(\s*(?!['"][^'"]+['"]\s*\))/.test(text)) throw new Error(`${file}: cannot follow a built-up import()`);
    const found = IMPORTS.flatMap(p => all(text, p)).map(a => [a, near]);
    // Other addresses in scripts ('../sw.js') are read by the browser from the page, not from the script.
    const rest = IMPORTS.reduce((t, p) => t.replace(p, ''), text);
    return found.concat(all(rest, /['"`](\.\.?\/[^'"`\s$]*\.[a-z0-9]+)(?:\?[^'"`]*)?['"`]/g).map(a => [a, 'coloring']));
  }
  if (file.endsWith('.css')) {
    return all(text, /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/g).map(a => [a, near]);
  }
  if (/\.(html|svg)$/.test(file)) return all(text, /\s(?:href|src)="([^"]*)"/g).map(a => [a, near]);
  if (file.endsWith('.webmanifest')) return (JSON.parse(text).icons ?? []).map(i => [i.src, near]);
  return [];
}

/** The file an address means, or '' when there is nothing to copy. */
function target(address, from) {
  const bare = address.split(/[?#]/)[0];
  if (!bare || /^[a-z][a-z0-9+.-]*:/i.test(bare)) return '';
  if (bare.startsWith('/')) throw new Error(`not a relative path: ${address}`);
  const to = posix.join(from, bare);
  if (to === '..' || to.startsWith('../')) throw new Error(`leaves the site: ${address}`);
  return bare.endsWith('/') || to === '.' ? '' : to;      // folders: the home button and "try again"
}

const walk = (root, path) => (statSync(join(root, path)).isDirectory()
  ? readdirSync(join(root, path)).filter(n => !n.startsWith('.')).flatMap(n => walk(root, `${path}/${n}`))
  : [path]);

/** Every file the colouring part needs, relative to the site. */
export function colouringFiles(root = ROOT) {
  const want = walk(root, 'coloring').filter(f => !isLeftOut(f)).map(f => [f, 'the colouring folder']);
  // The ready-made pages are asked for by name while painting.
  const shelf = 'coloring/pages/manifest.json';
  want.push(['coloring/index.html', 'the start'], [shelf, 'the start']);
  if (existsSync(join(root, shelf))) {
    for (const { id } of JSON.parse(readFileSync(join(root, shelf), 'utf8'))) {
      for (const n of ['lines.webp', 'mask.png', 'thumb.webp']) want.push([`coloring/pages/${id}/${n}`, shelf]);
    }
  }
  const seen = new Set();
  for (const [file, by] of want) {      // grows as it goes
    if (seen.has(file)) continue;
    if (!existsSync(join(root, file))) throw new Error(`missing: ${file} (wanted by ${by})`);
    seen.add(file);
    if (!/\.(js|css|html|svg|webmanifest)$/.test(file)) continue;
    for (const [address, from] of links(file, readFileSync(join(root, file), 'utf8'))) {
      const to = target(address, from);
      if (!to || isElsewhere(to)) continue;
      if (isLeftOut(to)) throw new Error(`${file} reaches ${to}, which is never copied`);
      want.push([to, file]);
    }
  }
  return [...seen].sort();
}

export function copyColouring(out, root = ROOT) {
  const files = colouringFiles(root);       // all found before anything is written
  for (const f of files) {
    mkdirSync(dirname(join(out, f)), { recursive: true });
    copyFileSync(join(root, f), join(out, f));
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node scripts/coloring-www.mjs <output folder>');
  console.log(`${copyColouring(out).length} files written to ${out}`);
}
