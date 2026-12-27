// Guards the promises made in SECURITY.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { BUNDLE, ROOT, coreSheets, isPage, isPicture, published, siteFiles } from '../scripts/site.mjs';
import { GAMES, PLAYS } from '../js/games/index.js';
import { reloadOnUpdate } from '../js/update.js';

const read = f => readFileSync(join(ROOT, f), 'utf8');
const files = siteFiles();
const out = f => published(f).toString();
const html = read('index.html');

test('the page has a strict content security policy and no inline code', () => {
  const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1] ?? '';
  for (const part of ["default-src 'none'", "script-src 'self'", "style-src 'self'", "base-uri 'none'", "form-action 'none'"]) assert.ok(csp.includes(part), part);
  assert.ok(!/unsafe|\*|https?:/.test(csp));
  assert.ok(html.indexOf('Content-Security-Policy') < html.search(/<(script|link)/i), 'policy comes before any resource');
  for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script[^>]*>/gi)) assert.ok(/src="/.test(attrs) && !body.trim());
  assert.ok(!/<style|\sstyle=|\son\w+=/i.test(html));
});

const SITE = 'https://jthiruveedula.github.io/kids-memory-games/';
const SHARE = 'images/home/share.jpg';
test('nothing online points at another site', () => {
  for (const f of files.filter(f => !isPicture(f))) {
    // The sharing picture must be a full address; it is our own, and the page itself never loads it.
    const urls = (out(f).match(/https?:\/\/[^\s"'`)<]+/g) ?? []).filter(u => !u.startsWith('http://www.w3.org/') && !(f === 'index.html' && u === SITE + SHARE));
    assert.deepEqual(urls, [], f);
  }
});

test('no dangerous sinks', () => {
  for (const f of files.filter(f => f.endsWith('.js'))) assert.ok(!/\beval\(|new Function|document\.write|insertAdjacentHTML|outerHTML/.test(out(f)), f);
});

test('every import, stylesheet and script exists, with relative paths', () => {
  for (const [, , url] of out('index.html').matchAll(/<(link|script)[^>]*?(?:href|src)="([^"]+)"/g)) {
    assert.ok(!url.startsWith('/'), url);
    assert.ok(files.includes(url.replace(/^\.\//, '')), url);
  }
  const pictures = [...html.matchAll(/\s(?:src|srcset)="(images\/[^"]+)"/g)].flatMap(m => m[1].split(',').map(p => p.trim().split(' ')[0]));
  assert.ok(html.includes(`property="og:image" content="${SITE + SHARE}"`));
  assert.deepEqual([...new Set(pictures), SHARE].sort(), files.filter(isPicture), 'front page pictures: none missing, none unused');
  for (const f of files.filter(f => f.endsWith('.js'))) {
    for (const [, url] of out(f).matchAll(/(?:from|import)\s*\(?['"](\.[^'"]+)['"]/g)) {
      assert.ok(files.includes(posix.normalize(posix.join(posix.dirname(f), url))), `${f} imports ${url}`);
    }
  }
});

// Runs the built worker against a fake browser: a Map for the cache and a scripted network.
async function runWorker(network) {
  const source = published('sw.js').toString();
  const stores = new Map(); const on = {};
  const key = r => new URL(typeof r === 'string' ? r : r.url, 'https://x.test/app/').pathname;
  const caches = {
    async open(n) {
      if (!stores.has(n)) stores.set(n, new Map());
      const m = stores.get(n);
      return { async addAll(rs) { for (const r of rs) m.set(key(r), 'stored'); }, async match(r) { return m.get(key(r)); }, async put(r, v) { m.set(key(r), v); } };
    },
    async keys() { return [...stores.keys()]; },
    async delete(n) { return stores.delete(n); },
  };
  stores.set('oona-old', new Map()); stores.set('other-app', new Map());
  const self = { addEventListener: (n, f) => { on[n] = f; }, skipWaiting() {}, clients: { claim() {} }, registration: { scope: 'https://x.test/app/' } };
  class Request { constructor(url, o) { Object.assign(this, { url }, o); } }
  new Function('self', 'caches', 'fetch', 'location', 'Request', source)(self, caches, network, { origin: 'https://x.test' }, Request);
  for (const n of ['install', 'activate']) { let p; on[n]({ waitUntil: x => { p = x; } }); await p; }
  const get = (url, mode = 'cors') => { let p; on.fetch({ request: { url, mode, method: 'GET' }, respondWith: x => { p = x; }, waitUntil() {} }); return p; };
  return { stores, get };
}

test('the offline copy holds every published file and ignores a dead network', async () => {
  const { stores, get } = await runWorker(() => new Promise(() => {}));
  const names = [...stores.keys()];
  assert.ok(!names.includes('oona-old') && names.includes('other-app'));
  const mine = stores.get(names.find(n => n.startsWith('oona-')));
  assert.deepEqual([...mine.keys()].sort(), files.filter(f => f !== 'sw.js' && !isPage(f)).map(f => `/app/${f}`).sort());
  assert.equal(await get('https://x.test/app/?seed=7', 'navigate'), 'stored');
  assert.equal(await get('https://x.test/app/js/main.js'), 'stored');
  assert.equal(get('https://elsewhere.test/a'), undefined);
});

test('the page is published with one stylesheet holding every linked sheet, in order', () => {
  const page = out('index.html');
  assert.deepEqual([...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]), [BUNDLE]);
  assert.ok(page.indexOf(BUNDLE) < page.indexOf('</head>'));
  const all = out(BUNDLE);
  let at = -1;
  for (const f of coreSheets()) {
    const next = all.indexOf(read(f).trimEnd());
    assert.ok(next > at, f);
    at = next;
  }
});

test('every sheet and script a page links is published', () => {
  for (const page of files.filter(f => f.endsWith('.html'))) {
    for (const [, link] of out(page).matchAll(/(?:rel="stylesheet" href|<script[^>]* src)="([^"?]+)/g)) {
      const f = posix.join(posix.dirname(page), link);
      assert.ok(files.includes(f), `${page} links ${f}`);
    }
  }
});

test('the worker checks every file against the published bytes', () => {
  const list = JSON.parse(out('sw.js').match(/const FILES = (\{[\s\S]*?\});/)[1]);
  assert.deepEqual(Object.keys(list), files.filter(f => f !== 'sw.js' && !isPage(f)));
  for (const [f, integrity] of Object.entries(list)) assert.equal(integrity, `sha256-${createHash('sha256').update(published(f)).digest('base64')}`, f);
  assert.ok(Object.keys(list).some(isPicture), 'pictures work offline');
});

test('a new version reloads the page once, never on first install or mid-round', () => {
  const run = (controller, hidden, busy) => {
    const container = Object.assign(new EventTarget(), { controller });
    const doc = Object.assign(new EventTarget(), { visibilityState: hidden ? 'hidden' : 'visible' });
    let reloads = 0;
    const win = Object.assign(new EventTarget(), { location: { reload: () => reloads++ } });
    reloadOnUpdate({ container, win, doc, busy: () => busy.now });
    const fire = (t, n) => t.dispatchEvent(new Event(n));
    return { take: () => fire(container, 'controllerchange'), route: () => fire(win, 'hashchange'), hide: () => { doc.visibilityState = 'hidden'; fire(doc, 'visibilitychange'); }, count: () => reloads };
  };
  const first = run(null, false, { now: false });
  first.take(); first.route(); first.hide();
  assert.equal(first.count(), 0);
  first.take(); first.route();
  assert.equal(first.count(), 1, 'a later release in the same visit still counts');
  const round = { now: true };
  const playing = run({}, false, round);
  playing.take(); playing.hide();
  assert.equal(playing.count(), 0);
  playing.route(); playing.route(); playing.take();
  assert.equal(playing.count(), 1);
});

test('a colouring page is kept once opened, and colouring opens without a network', async () => {
  let asked = 0;
  const { stores, get } = await runWorker(async () => { asked++; return { status: 200, clone: () => 'kept' }; });
  const url = 'https://x.test/app/coloring/pages/bus/lines.webp?v=1';
  assert.ok(files.some(f => isPage(f) && url.includes(f)));
  await get(url);
  assert.equal(await get(url), 'kept');
  assert.equal(asked, 1);
  assert.ok(stores.get('coloring-pages-v1').size);
  assert.equal(await get('https://x.test/app/coloring/', 'navigate'), 'stored');
  assert.equal(await get('https://x.test/app/coloring/pages/lion/mask.png?v=1'), 'stored');
  assert.ok(html.includes('href="coloring/"'), 'the front page has a way in');
});

test('the front page links to every game and loads only the hero early', () => {
  assert.deepEqual([...html.matchAll(/href="#\/play\/(\w+)"/g)].map(m => m[1]), [...GAMES, ...PLAYS].map(g => g.id));
  for (const g of GAMES) assert.ok(html.includes(`<b>${g.title}</b>`), g.title);
  for (const p of PLAYS) assert.ok(html.includes(`<span class="toy-name">${p.title.replace(/'/g, '&#39;')}</span>`), p.title);
  for (const [img] of html.matchAll(/<img[^>]*>/g)) {
    assert.match(img, /width="\d+" height="\d+"/);
    assert.equal(/loading="lazy"/.test(img), !img.includes('/hero-'), img);
  }
});

test('the front page offers grown-ups a way in, says what it keeps, and hurries one picture only', () => {
  assert.equal(html.match(/fetchpriority="high"/g).length, 1);
  assert.match(html, /href="#\/grownups"/);
  assert.match(html, /no ads, no accounts, no tracking/i);
  assert.match(html, /Progress stays on this device/);
  const head = html.slice(0, html.indexOf('</head>'));
  assert.ok(!/css\/games\//.test(head), 'game styles must not hold up the first paint');
});

test('colours and fonts live in tokens.css only', () => {
  for (const f of [...coreSheets(), ...files.filter(f => f.endsWith('.css') && f !== BUNDLE)].filter(f => f !== 'css/tokens.css')) {
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/#[0-9a-f]{3,8}\b(?=[^{]*[;}])|\b(?:rgba?|hsla?|oklch)\(/i.test(css), `${f} has a raw colour`);
    assert.ok(!/transition:\s*all/.test(css), f);
  }
});

test('workflows pin every action to a commit and default to read-only', () => {
  const dir = join(ROOT, '.github/workflows');
  for (const f of readdirSync(dir)) {
    const y = readFileSync(join(dir, f), 'utf8');
    assert.match(y, /^permissions:\n {2}contents: read$/m, f);
    for (const [, ref] of y.matchAll(/uses:\s*(\S+)/g)) assert.match(ref, /@[0-9a-f]{40}$/, ref);
  }
});

test('front page styles never reach into the map drawing', () => {
  const css = read('css/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const drawn = new Set([...read('js/scenes.js').matchAll(/class="([^"$]+)/g)].flatMap(m => m[1].trim().split(/\s+/)));
  assert.ok(drawn.has('spot'));
  for (const [, name] of css.matchAll(/\.([a-z][\w-]*)/g)) assert.ok(!drawn.has(name), `.${name} is also used inside the map`);
});

test('every map picture is coloured by the sheets the map loads', () => {
  const core = coreSheets().map(read).join('\n');
  for (const play of PLAYS) {
    for (const [, names] of play.art().matchAll(/<(?!svg|g\b)\w+[^>]*?class="([^"]+)"/g)) {
      assert.ok(names.split(/\s+/).some(name => core.includes(`.${name}`)), `${play.id}: ${names}`);
    }
  }
});
