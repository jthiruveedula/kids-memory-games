import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { BACKGROUND, STEP, findParts, nearest } from '../coloring/js/mask.js';
import { Easel, allowed, neighbours, readingOrder } from '../coloring/js/paint.js';
import { BRUSHES } from '../coloring/js/brushes.js';
import { History, TILE, Tiles, pack, pacer, unpack } from '../coloring/js/undo.js';
import { CHIPS, BOXES, mixPaints, mixWords, paint } from '../coloring/js/mix.js';
import { THEMES, allowed as mayOpen, blankId, fresh, route, shelfOrder, themesOf, todaysPage, wanted, WHOLE as WHOLE_SHELF } from '../coloring/js/catalog.js';
import { numeralSize, pixelIds, pixelPage, regions } from '../coloring/js/pixels.js';
import { KINDS, drawnId, drawnPage, readId, sketch, swapOf } from '../coloring/js/draw.js';
import { FrameAsk, LINES, Noticer } from '../coloring/js/voice.js';
import { BUDGET, Gallery, modern, tooMany } from '../coloring/js/gallery.js';
import { SKILLS } from '../coloring/js/grownups.js';
import { gallery as wall } from '../coloring/js/wall.js';
import { mood } from '../coloring/js/parts.js';
import { Prefs } from '../coloring/js/prefs.js';
import { hello, whoFirst } from '../coloring/js/hello.js';
import { CLOSEST, STEPS, WHOLE, closer, css, farther, shift, zoomTo } from '../coloring/js/view.js';
import { EASY, STAMPS, face } from '../coloring/js/stamps.js';
import { Scope } from '../js/engine/scope.js';
import { EARTH, MAGIC, NIGHT, PASTEL, families, festival, isMagic, tray } from '../coloring/js/palette.js';
import { seeded } from '../js/engine/random.js';

const root = new URL('../coloring/', import.meta.url);
const read = f => readFileSync(new URL(f, root));
const json = f => JSON.parse(read(f));
const pages = json('pages/manifest.json');

// Just enough PNG for our own masks: 8-bit grey, one frame, no interlace.
function grey(file) {
  const b = read(file);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  assert.deepEqual([b[24], b[25], b[28]], [8, 0, 0], `${file} is 8-bit grey and not interlaced`);
  const data = [];
  for (let p = 8; p < b.length;) {
    const n = b.readUInt32BE(p);
    if (b.toString('latin1', p + 4, p + 8) === 'IDAT') data.push(b.subarray(p + 8, p + 8 + n));
    p += n + 12;
  }
  const raw = inflateSync(Buffer.concat(data)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (w + 1)];
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = x ? out[i - 1] : 0, up = y ? out[i - w] : 0, c = x && y ? out[i - w - 1] : 0;
      const near = [Math.abs(up - c), Math.abs(a - c), Math.abs(a + up - 2 * c)];
      const paeth = near[0] <= near[1] && near[0] <= near[2] ? a : near[1] <= near[2] ? up : c;
      out[i] = raw[y * (w + 1) + 1 + x] + [0, a, up, (a + up) >> 1, paeth][kind];
    }
  }
  return { w, h, out };
}

for (const page of pages) {
  test(`${page.id}: every tap lands in the part it touches`, () => {
    const { w, h, out } = grey(`pages/${page.id}/mask.png`);
    const { regions } = json(`pages/${page.id}/page.json`);
    assert.deepEqual([w, h], [page.w, page.h]);
    assert.equal(regions.filter(r => r.id !== BACKGROUND).length, page.regionCount);
    assert.ok(out.every(v => v % STEP === 0), 'only whole part numbers');
    const map = out.map(v => v / STEP);
    assert.deepEqual([...new Set(map)].filter(Boolean).sort((a, b) => a - b), regions.map(r => r.id).sort((a, b) => a - b));
    const rng = seeded(41);
    for (const { id, seed: [x, y], box: [x0, y0, x1, y1] } of regions) {
      assert.equal(map[y * w + x], id, `seed of part ${id}`);
      let hits = 0;
      for (let i = 0; i < 40000 && hits < 20; i++) {
        const px = x0 + Math.floor(rng() * (x1 - x0 + 1)), py = y0 + Math.floor(rng() * (y1 - y0 + 1));
        if (map[py * w + px] !== id) continue;
        assert.equal(nearest(map, w, h, px, py, 12), id);
        hits++;
      }
      assert.equal(hits, 20, `part ${id} is big enough to hit`);
    }
    const line = [];
    for (let i = 0; i < map.length; i++) if (!map[i]) line.push(i);
    let found = 0;
    const taps = Math.min(50, line.length);
    for (let i = 0; i < taps; i++) {
      const p = line[Math.floor(rng() * line.length)];
      if (nearest(map, w, h, p % w, Math.floor(p / w), 24)) found++;
    }
    assert.ok(found >= taps * 0.98, `${found} of ${taps} taps on a line found a part`);
    const near = neighbours(map, w, h);
    const ids = regions.map(r => r.id);
    for (const id of ids) assert.deepEqual([...allowed(1, id, near, ids)], [id], 'the first stage stays inside one part');
  });
}

test('paint reaches further as a child grows', () => {
  const near = new Map([[2, new Set([BACKGROUND, 3])]]), ids = [BACKGROUND, 2, 3, 4];
  assert.deepEqual([...allowed(2, 2, near, ids)].sort(), [2, 3]);
  assert.deepEqual([...allowed(3, 2, near, ids)].sort(), [2, 3, 4]);
  assert.equal(allowed(4, 2, near, ids), null);
});

test('thirty strokes undo back to clean paper, and redo again', () => {
  const w = 300, h = 200, px = new Uint8ClampedArray(w * h * 4);
  const ctx = {
    getImageData(x, y, a, b) {
      const data = new Uint8ClampedArray(a * b * 4);
      for (let r = 0; r < b; r++) data.set(px.subarray(((y + r) * w + x) * 4, ((y + r) * w + x + a) * 4), r * a * 4);
      return { data, width: a, height: b };
    },
    putImageData({ data, width, height }, x, y) {
      for (let r = 0; r < height; r++) px.set(data.subarray(r * width * 4, (r + 1) * width * 4), ((y + r) * w + x) * 4);
    },
    clearRect(x, y, a, b) {
      for (let r = y; r < Math.min(h, y + b); r++) px.fill(0, (r * w + x) * 4, (r * w + Math.min(w, x + a)) * 4);
    },
  };
  const tiles = new Tiles({ paint: ctx }, w, h), past = new History(), rng = seeded(7);
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(rng() * (w - 40)), y = Math.floor(rng() * (h - 40));
    tiles.begin();
    tiles.touch('paint', x, y, 40, 40);
    for (let r = y; r < y + 40; r++) px.fill(i + 1, (r * w + x) * 4, (r * w + x + 40) * 4);
    const step = tiles.end();
    assert.ok(step.tiles.length <= 4 && step.tiles.every(t => t.x % TILE === 0));
    past.push({ bytes: step.bytes, swap: () => tiles.swap(step) });
  }
  const done = px.slice();
  let n = 0;
  while (past.undo()) n++;
  assert.equal(n, 30);
  assert.ok(px.every(v => v === 0), 'the paper is clean');
  while (past.redo());
  assert.deepEqual(px, done);
});

test('squares are kept per layer, and one step covers both', () => {
  const layer = fill => {
    let word = fill;
    return {
      getImageData: (x, y, width, height) => ({ data: new Uint8ClampedArray(new Uint32Array(width * height).fill(word).buffer), width, height }),
      putImageData: ({ data }) => { word = new Uint32Array(data.buffer)[0]; },
      clearRect: () => { word = 0; },
      get word() { return word; },
      set word(v) { word = v; },
    };
  };
  const paint = layer(5), decor = layer(0), tiles = new Tiles({ paint, decor }, 100, 100);
  tiles.begin();
  tiles.touch('paint', 0, 0, 10, 10);
  tiles.touch('decor', 0, 0, 10, 10);
  tiles.touch('decor', 2, 2, 10, 10);
  paint.word = 8; decor.word = 9;
  const step = tiles.end();
  assert.equal(step.tiles.length, 2);
  assert.ok(step.bytes < 200, 'flat squares pack small');
  tiles.swap(step);
  assert.deepEqual([paint.word, decor.word], [5, 0]);
  tiles.swap(step);
  assert.deepEqual([paint.word, decor.word], [8, 9]);
});

test('packing a square loses nothing, and busy squares are left alone', () => {
  const words = Uint32Array.from([7, 7, 7, 7, 7, 7, 0, 0, 0, 0, 4294967295, 4294967295]);
  assert.deepEqual(unpack(pack(words), new Uint32Array(12)), words);
  assert.equal(pack(Uint32Array.from({ length: 40 }, (_, i) => i)), null);
});

test('a panicky run of undo taps is slowed down', () => {
  const go = pacer();
  let n = 0;
  for (let i = 0; i < 20; i++) if (go(i * 150)) n++;
  assert.ok(n >= 6 && n <= 8, `${n} went through`);
});

test('any two colours mix into a new one, and mud never happens', () => {
  const all = [...CHIPS].map(name => paint(name));
  for (const a of all) for (const b of all) {
    const m = mixPaints(a, b);
    assert.match(m.hex, /^#[0-9a-f]{6}$/i);
    if (a.name !== b.name) assert.ok(mixWords(a, b, m).length > 0);
    const twice = mixPaints(m, a);
    if (twice?.mixed >= 2) assert.equal(mixPaints(twice, b), null, 'a tired colour asks for a fresh one');
  }
  for (const box of BOXES) assert.equal(new Set(box.shades.map(s => JSON.stringify(s))).size, 8);
});

test('there is always another page', () => {
  for (const band of ['A', 'B']) {
    const seen = new Set();
    for (let seed = 1; seed <= 300; seed++) {
      const six = fresh(seed, band);
      assert.equal(six.length, 6);
      assert.equal(new Set(six.map(id => readId(id).kind.id)).size, 6, 'six different kinds');
      for (const id of six) { seen.add(id); assert.equal(readId(id).big, band === 'A'); }
    }
    assert.ok(seen.size > 1700, `${seen.size} different pages from 300 looks`);
  }
  for (const { id, few } of THEMES) if (few) assert.equal(fresh(9, 'A', { theme: id, spooky: false }).length, WHOLE_SHELF.includes(id)
    ? id === 'numbers' ? pixelIds('A').length : KINDS.filter(k => !k.spooky && !k.from && themesOf(k).includes(id)).length : 6);
  assert.notEqual(blankId(1), blankId(2));
});

test("today's page holds all day, changes daily, and suits the child", () => {
  for (const band of ['A', 'B']) {
    const days = Array.from({ length: 60 }, (_, d) => todaysPage(20000 + d, band, pages));
    assert.deepEqual(days, days.map((_, d) => todaysPage(20000 + d, band, pages)));
    assert.ok(new Set(days).size > 40, `${new Set(days).size} different days`);
    for (const id of days) {
      const own = pages.find(p => p.id === id);
      assert.ok(own ? band !== 'A' || own.tier === 1 : readId(id).big === (band === 'A'));
    }
  }
});

test('every kind of page can be drawn, for either hand', () => {
  const pen = new Proxy({}, { get: () => () => {}, set: () => true });
  for (const { id, from, plate } of KINDS) for (let seed = 1; seed <= 12; seed++) {
    for (const big of from ? [false] : [true, false]) sketch(pen, drawnId(id, seed, big), 1);
    if (plate) sketch(pen, drawnId(id, seed, false, true), 1);
  }
});

test('food: eleven for the youngest, the finer ones for those who can manage them', () => {
  const food = band => new Set(Array.from({ length: 200 }, (_, s) => fresh(s + 1, band, { theme: 'food' })).flat().map(id => readId(id).kind).filter(k => k.set === 'food'));
  assert.equal(food('A').size, 11);
  assert.ok(![...food('A')].some(k => k.from), 'nothing cut or crowded for the youngest');
  assert.ok(![...food('B')].some(k => k.from === 'C'));
  assert.equal([...food('C')].filter(k => k.plate).length, 6);
  for (let s = 1; s <= 50; s++) {
    const six = fresh(s, 'C', { theme: 'food' }).map(id => readId(id).kind);
    assert.equal(new Set(six).size, 6);
    assert.equal(six.slice(0, 3).filter(k => k.plate).length, 3, 'plates come first on their own shelf');
  }
  assert.ok(fresh(3, 'C').every(id => !readId(id).big), 'the oldest get the detailed drawings');
  for (let s = 1; s <= 100; s++) for (const band of ['A', 'B', 'C']) {
    assert.ok(fresh(s, band).filter(id => readId(id).kind.set === 'food').length <= 3, 'food never fills a mixed shelf');
    assert.ok(mayOpen(drawnPage(todaysPage(20000 + s, band)), { band, spooky: true }));
  }
  assert.equal(readId('made-applecut-a-1'), null);
  assert.equal(readId('made-apple-c-1'), null);
});

test('the swap button goes there and back', () => {
  let swaps = 0;
  for (const { id, from } of KINDS) {
    const page = drawnId(id, 7, false), other = swapOf(page);
    if (!from) assert.equal(swapOf(drawnId(id, 7, true)), null);
    if (!other) continue;
    swaps++;
    assert.notEqual(other.id, page);
    assert.equal(swapOf(other.id).id, page);
  }
  assert.equal(swaps, 355);
});

test('a family can leave Halloween out', () => {
  const spooky = id => !!readId(id)?.kind.spooky;
  const seeds = Array.from({ length: 300 }, (_, i) => i + 1);
  const eve = Date.UTC(2026, 9, 31) / 86400000;
  const kindsOn = (day, more) => new Set(seeds.flatMap(s => fresh(s, 'A', { day, ...more })).filter(spooky).map(id => readId(id).kind.id));
  assert.deepEqual([-8, -7, -6, -4, 14, 15].map(off => kindsOn(eve + off).size), [0, 1, 2, 4, 7, 0], 'one more each day, then gone again');
  assert.equal(kindsOn(eve, { spooky: false }).size, 0);
  const festive = spooky => new Set([...kindsOn(eve + 200, { theme: 'festivals', spooky })].filter(k => KINDS.find(x => x.id === k).spooky));
  assert.equal(festive(true).size, 7, 'its own shelf stays all year');
  assert.equal(festive(false).size, 0, 'and leaves with the rest');
  const year = Array.from({ length: 365 }, (_, i) => eve - 180 + i);
  for (const band of ['A', 'B']) {
    assert.deepEqual(year.filter(d => spooky(todaysPage(d, band, pages))).map(d => d - eve), [-4, -2, 0]);
    assert.ok(!year.some(d => spooky(todaysPage(d, band, pages, false))));
  }
  const page = { spooky: true };
  assert.ok(wanted(page, true) && !wanted(page, false) && wanted({}, false));
});

test('the shelf keeps every starter and leads with simple ones for the youngest', () => {
  const a = shelfOrder(pages, 5, 'A');
  assert.equal(new Set(a.map(p => p.id)).size, pages.length);
  assert.deepEqual(a.map(p => p.tier !== 1), a.map(p => p.tier !== 1).sort());
  assert.notDeepEqual(a.map(p => p.id), shelfOrder(pages, 6, 'A').map(p => p.id));
});

test('the voice notices at most once a minute', () => {
  let t = 0;
  const said = [];
  const voice = new Noticer(() => said.push(t), seeded(3), () => t);
  voice.chose('red');
  for (; t < 20 * 6e4; t += 1000) voice.did('fill');
  assert.ok(said.length >= 12);
  for (let i = 1; i < said.length; i++) assert.ok(said[i] - said[i - 1] >= 6e4);
});

test('a frame is offered twice at most', () => {
  const ask = new FrameAsk('A', 0);
  let n = 0;
  for (let t = 0; t < 60 * 6e4; t += 1000) if (ask.due(t)) { assert.ok(t >= 4 * 6e4); n++; }
  assert.equal(n, 2);
});

test('nothing judges a picture, counts it or locks it', () => {
  const banned = /\b(beautiful|pretty|perfect|messy|neat|correct|wrong|smart|talented|best|better|score|points|streak|unlocked?|locked|no more pages)\b/i;
  const words = [JSON.stringify(LINES), JSON.stringify(pages.map(p => [p.title, p.say]))];
  for (const f of ['index.html', ...readdirSync(new URL('js/', root), { recursive: true }).filter(f => f.endsWith('.js')).map(f => `js/${f}`)]) {
    // Whatever a child or parent could see or hear is in quotes. Comments and code names are not.
    const text = String(read(f)).replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    words.push(...(f.endsWith('.html') ? [text.replace(/<[^>]+>/g, ' ')] : text.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`/g) ?? []));
  }
  for (const w of words) assert.doesNotMatch(w, banned);
});

test('colour reaches under a thick line from both sides, so no white strip is left', () => {
  // A box with a thick wall down its middle; the paper outside it is the background.
  const w = 300, h = 200, ink = new Uint8Array(w * h);
  for (let y = 20; y < 180; y++) {
    if (y < 26 || y >= 174) ink.fill(1, y * w + 20, y * w + 280);
    else for (const [a, b] of [[20, 26], [130, 170], [274, 280]]) ink.fill(1, y * w + a, y * w + b);
  }
  const { map } = findParts(ink, w, h);
  assert.equal(new Set(map).size, 3);
  assert.ok(map.every(Boolean), 'every pixel belongs to a place');
  assert.notEqual(map[100 * w + 131], map[100 * w + 168], 'each side keeps its own colour');
});

test('a crowded page keeps its first 62 numbers and gives the smaller places their own', () => {
  // A 10 by 10 sheet of boxes; every third one is smaller than the rest.
  const w = 400, h = 400, ink = new Uint8Array(w * h).fill(1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 4 || y < 4 || x >= w - 4 || y >= h - 4) ink[y * w + x] = 0;
  const middle = [];
  for (let n = 0; n < 100; n++) {
    const x0 = 12 + (n % 10) * 38, y0 = 12 + Math.floor(n / 10) * 38, side = n % 3 ? 28 : 18;
    for (let y = y0; y < y0 + side; y++) ink.fill(0, y * w + x0, y * w + x0 + side);
    middle.push((y0 + side / 2) * w + x0 + side / 2);
  }
  // The usual limit drops equal-sized places together, so make the big boxes fit under it.
  for (let n = 62; n < 100; n++) if (n % 3) for (let y = -14; y < 14; y++) ink.fill(1, middle[n] + y * w - 14, middle[n] + y * w + 14);
  const before = findParts(ink, w, h, { smallest: 0.0001 }), after = findParts(ink, w, h, { smallest: 0.0001, most: 250 });
  const places = after.parts.length;
  assert.ok(places > 63, `${places} places`);
  for (const p of before.parts) if (p.id !== BACKGROUND) {
    const at = p.seed[1] * w + p.seed[0];
    assert.equal(after.map[at], p.id, 'an old place keeps its number, so saved colours stay put');
  }
});

test('every page says which mask shape it uses and leaves room for later parts', () => {
  for (const { id } of pages) {
    const page = json(`pages/${id}/page.json`);
    assert.equal(page.maskVersion, 1, id);
    assert.equal(typeof page.symmetric, 'boolean', id);
    assert.ok(Array.isArray(page.slots), id);
    assert.ok(page.regions.every(r => r.id >= 1 && r.id <= 199), `${id}: 200 to 254 stay free`);
  }
});

test('pictures from the first version keep their owner and their paint', () => {
  const png = { size: 5 };
  const now = modern({ who: 'p1', id: 'p1:lion:1', pageId: 'lion', png, isFavorite: true });
  assert.equal(now.profileId, 'p1');
  assert.equal(now.who, undefined);
  assert.equal(now.png, png);
  assert.equal(now.isFavorite, true);
  assert.deepEqual([now.slotMap, now.variantSeed], [{}, null]);
  assert.equal(modern({ id: 'x' }).profileId, 'me', 'no owner means the guest');
});

test('making room offers the oldest pictures and never a favourite', () => {
  const pic = (id, created, isFavorite = false) => ({ id, created, isFavorite, png: { size: BUDGET / 2 }, thumb: '' });
  assert.deepEqual(tooMany([pic('b', 2), pic('a', 1)]), []);
  assert.deepEqual(tooMany([pic('c', 3), pic('b', 2), pic('a', 1, true)]), ['b']);
  assert.deepEqual(tooMany([pic('b', 2, true), pic('a', 1, true), pic('c', 3, true)]), []);
});

function shelf(start = {}) {
  const mixes = new Map(), colours = new Map(Object.entries(start));
  return {
    colours, all: mixes,
    mixes: async who => [...mixes.values()].filter(m => m.who === who),
    keepMix: async (who, m) => { mixes.set(`${who}${m.hex}`, { ...m, who }); },
    dropMix: async (who, hex) => { mixes.delete(`${who}${hex}`); },
    settings: async who => colours.get(who),
    set: async (who, v) => { colours.set(who, v); },
  };
}
function disk(start = {}) {
  const all = new Map(Object.entries(start));
  return { getItem: k => all.get(k) ?? null, setItem: (k, v) => all.set(k, v) };
}

test('colours mixed in the first version move house once', async () => {
  const old = disk({ 'coloring:v1:p1': JSON.stringify({ band: 'B', done: 3, mine: [paint('orange', '#ff8800')] }) });
  const home = shelf();
  const prefs = new Prefs(old, 'p1', false);
  await prefs.load(home);
  assert.deepEqual(prefs.mine.map(m => m.hex), ['#ff8800']);
  assert.equal(home.all.size, 1);
  assert.equal(JSON.parse(old.getItem('coloring:v1:p1')).mine, undefined);
  assert.equal(JSON.parse(old.getItem('coloring:v1:p1')).done, 3);
  const later = new Prefs(old, 'p1', false);
  await later.load(home);
  assert.equal(later.mine.length, 1);
  const other = new Prefs(old, 'p2', false);
  await other.load(home);
  assert.equal(other.mine.length, 0, 'each child has their own colours');
});

test('recent colours stop at four and pinned colours at six', async () => {
  const prefs = new Prefs(disk(), 'p1', false), home = shelf();
  await prefs.load(home);
  const some = [1, 2, 3, 4, 5, 6, 7].map(n => paint('red', `#00000${n}`));
  for (const p of some) { prefs.used(p); prefs.pin(p); }
  assert.deepEqual(prefs.recents.map(p => p.hex), ['#000007', '#000006', '#000005', '#000004']);
  assert.equal(prefs.pinned.length, 6);
  prefs.pin(some[6]);
  assert.equal(prefs.pinned.length, 5);
  assert.deepEqual(home.colours.get('p1').recents.length, 4);
});

const FESTIVE = ['halloween', 'christmas', 'diwali'];
const everyFamily = band => [
  ...['rainbow', 'pastel', 'earth', 'night'].map(family => tray({ band, family })),
  ...FESTIVE.map(party => tray({ band, family: 'party', party })),
];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const lightness = hex => {
  const [r, g, b] = rgb(hex).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};

test('the tray never holds more paints than a child that age can take in', () => {
  const lots = Array.from({ length: 10 }, (_, i) => paint(`own ${i}`, `#12${i}4f${i}`));
  for (const [band, most] of [['A', 8], ['B', 12], ['C', 18]]) {
    for (const family of ['rainbow', 'pastel', 'earth', 'night']) {
      const t = tray({ band, family, pinned: lots.slice(0, 6), recents: lots.slice(6) });
      const all = [...t.family, ...t.magic, ...t.mine];
      assert.ok(all.length <= most, `${band} ${family}: ${all.length}`);
      assert.equal(new Set(all.map(p => p.hex)).size, all.length, `${band} ${family} repeats a paint`);
    }
  }
});

test('no paint on the tray is muddy', () => {
  // Earth is the skin and wood family; black, white, ink and snow are clean on purpose.
  const plain = /^(black|white|ink|snow|ghost white|brown)$/;
  const paints = [...PASTEL, ...NIGHT, ...everyFamily('C').flatMap(t => t.family)].filter(p => !EARTH.some(e => e.hex === p.hex));
  for (const p of paints.filter(p => !plain.test(p.name))) {
    const [hi, lo] = [Math.max(...rgb(p.hex)), Math.min(...rgb(p.hex))];
    assert.ok(hi - lo > 0.17, `${p.name} ${p.hex} is greyish`);
  }
});

test('neighbouring paints can be told apart without seeing hue', () => {
  const boxes = BOXES.map((_, box) => tray({ band: 'B', box }));
  for (const t of [...everyFamily('B'), ...boxes]) {
    t.family.slice(1).forEach((p, i) => {
      const gap = Math.abs(lightness(p.hex) - lightness(t.family[i].hex));
      assert.ok(gap >= 5, `${t.family[i].name} / ${p.name}: ${gap.toFixed(1)}`);
    });
  }
});

test('festival paints come and go with the festival', () => {
  assert.equal(festival(new Date(2026, 9, 23)), null);
  assert.equal(festival(new Date(2026, 9, 24)), 'halloween');
  assert.equal(festival(new Date(2026, 9, 31), { spooky: false }), null);
  assert.equal(festival(new Date(2026, 11, 26)), 'christmas');
  assert.equal(festival(new Date(2027, 0, 8)), 'christmas');
  assert.equal(festival(new Date(2027, 0, 9)), null);
  assert.equal(families(new Date(2027, 5, 1)).length, 4);
  assert.equal(families(new Date(2026, 11, 26)).at(-1).party, 'christmas');
});

test('magic paints are on every tray, and glow only comes out at night', () => {
  for (const p of MAGIC) assert.ok(isMagic(p));
  for (const band of ['A', 'B', 'C']) assert.ok(tray({ band }).magic.length > 0);
  assert.ok(!tray({ band: 'C' }).magic.some(p => p.hex === 'glow'));
  assert.ok(tray({ band: 'C', family: 'night' }).magic.some(p => p.hex === 'glow'));
});

test('a page opens only when it suits the band and the family wants it', () => {
  const easy = { tier: 1 }, hard = { tier: 2 }, eek = { tier: 1, spooky: true };
  for (const band of ['A', 'B', 'C']) {
    assert.equal(mayOpen(easy, { band, spooky: false }), true);
    assert.equal(mayOpen(hard, { band, spooky: false }), band !== 'A');
    assert.equal(mayOpen(eek, { band, spooky: false }), false);
    assert.equal(mayOpen(eek, { band, spooky: true }), true);
    assert.equal(mayOpen({ blank: true }, { band, spooky: false }), true);
    assert.equal(mayOpen(null, { band, spooky: true }), false);
  }
  assert.equal(mayOpen({ tier: 2, spooky: true }, { band: 'A', spooky: true }), false);
});

const prefsFor = (size, saved, store = disk(saved ? { 'coloring:v1:p': JSON.stringify(saved) } : {})) =>
  new Prefs(store, 'p', size === 'two' || size === 'three', size);

test('tools and spooky pages start by age', () => {
  const bands = { two: 'A', three: 'A', little: 'B', middle: 'B', big: 'C', teen: 'C' };
  for (const [size, band] of Object.entries(bands)) {
    assert.equal(prefsFor(size).band, band, size);
    assert.equal(prefsFor(size).spooky, !['two', 'three'].includes(size), size);
  }
});

test('a saved default is not a parent choice, and a choice stays', () => {
  const old = { band: 'A', spooky: true, done: 2 };
  assert.equal(prefsFor('two', old).spooky, false);
  assert.equal(prefsFor('big', { band: 'B', spooky: true }).band, 'C');
  assert.equal(prefsFor('big', { band: 'A' }).band, 'A', 'differs from the old default, so it was chosen');
  assert.equal(prefsFor('little', { spooky: false }).spooky, false);

  const store = disk();
  const first = prefsFor('two', null, store);
  first.finished();
  assert.equal(prefsFor('big', null, store).band, 'C', 'saving does not fix the default');
  assert.equal(prefsFor('big', null, store).spooky, true);
  first.set('spooky', true);
  first.set('band', 'A');
  assert.equal(prefsFor('two', null, store).spooky, true);
  assert.equal(prefsFor('big', null, store).band, 'A');
});

// Only as much of a page as the way in and its sheets need.
function fakePage(t) {
  class El {
    attrs = {}; kids = []; on = {}; className = ''; textContent = ''; value = ''; isConnected = true;
    style = { setProperty() {} };
    classList = { add: c => { this.className += ` ${c}`; }, remove() {} };
    replaceWith(next) { if (!this.parent) return; next.parent = this.parent; this.parent.kids[this.parent.kids.indexOf(this)] = next; }
    constructor(tag) { this.tag = tag; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    append(...kids) { for (const k of kids) { if (k instanceof El) k.parent = this; this.kids.push(k); } }
    replaceChildren(...kids) { this.kids = []; this.append(...kids); }
    remove() { this.parent.kids = this.parent.kids.filter(k => k !== this); }
    addEventListener(type, fn) { (this.on[type] ??= []).push(fn); }
    removeEventListener(type, fn) { this.on[type] = (this.on[type] ?? []).filter(f => f !== fn); }
    fire(type) { for (const fn of [...this.on[type] ?? []]) fn({ target: this, preventDefault() {} }); }
    focus() {}
    querySelectorAll() { return []; }
    querySelector(tag) { return this.all().slice(1).find(e => e.tag === tag) ?? null; }
    all() { return [this, ...this.kids.flatMap(k => (k instanceof El ? k.all() : []))]; }
    get children() { return this.kids.filter(k => k instanceof El); }
    get text() { return this.textContent + this.kids.map(k => (k instanceof El ? k.text : k)).join(''); }
  }
  const before = globalThis.document;
  const flags = new Set();
  const classList = { toggle: (c, on) => { if (on) flags.add(c); else flags.delete(c); }, contains: c => flags.has(c) };
  globalThis.document = { createElement: tag => new El(tag), activeElement: null, documentElement: { classList } };
  t.after(() => { globalThis.document = before; });
  t.mock.timers.enable({ apis: ['setTimeout'] });
}

const shelfOfOne = { starters: [], page: id => ({ id, title: 'Lion', say: 'Lion', themes: ['animals'], tier: 1 }) };

test('another child is chosen with a short hold and nothing to solve, and no nickname is spoken', t => {
  fakePage(t);
  const said = [], profiles = [{ id: 'a', name: 'Pip', avatar: 'whale' }, { id: 'b', name: 'Momo', avatar: 'bus' }];
  let picked = 'a';
  const app = { who: 'a', store: { settings: {}, profiles, select: id => { picked = id; } }, prefs: { kit: 'A', spooky: false }, catalog: shelfOfOne, meet() {}, go() {}, say: s => said.push(s), audio: { tap() {} } };
  const { el } = hello(app, new Scope());
  const named = name => el.all().find(e => e.attrs['aria-label'] === name);
  assert.ok(named('Pip') && !named('Momo'), 'only the child who is painting shows');
  named('Pip').fire('click');

  const swap = el.all().find(e => /change who is painting/.test(e.attrs['aria-label']));
  swap.fire('click');
  swap.fire('pointerdown'); t.mock.timers.tick(799); swap.fire('pointerup');
  assert.ok(!named('Momo'), 'a short press does nothing');
  swap.fire('pointerdown'); t.mock.timers.tick(800);
  assert.ok(!el.all().some(e => e.tag === 'input'), 'nothing has to be solved');
  named('Momo').fire('click');
  assert.equal(picked, 'b');
  assert.deepEqual(said, ['Hello!', 'Hello!']);
});

test('the grown-ups sheet asks its question before it shows any setting', t => {
  fakePage(t);
  const app = { who: 'a', store: { settings: {}, profiles: [] }, prefs: { kit: 'A', spooky: false }, catalog: shelfOfOne, go() {}, say() {}, audio: { tap() {} } };
  const { el } = hello(app, new Scope());
  const hold = el.all().find(e => e.attrs['aria-label']?.startsWith('Grown-ups'));
  hold.fire('pointerdown'); t.mock.timers.tick(3000);
  assert.ok(el.all().some(e => e.tag === 'input'));
  assert.ok(!el.all().some(e => e.tag === 'h3'), 'no settings yet');
});

const answer = el => {
  const [a, b] = el.all().find(e => e.tag === 'label').textContent.match(/\d+/g).map(Number);
  el.all().find(e => e.tag === 'input').value = String(a * b);
  el.all().find(e => e.tag === 'button' && e.text === 'Open').fire('click');
};
const tick = () => new Promise(done => setImmediate(done));

test('an address for a page that is not for this child leads to hello', () => {
  const catalog = { page: id => ({ easy: { tier: 1 }, hard: { tier: 2 }, eek: { tier: 1, spooky: true } })[id] ?? null };
  const little = { band: 'A', spooky: false };
  for (const where of ['page/hard', 'page/eek']) assert.deepEqual(route(where, catalog, little), { name: '', id: undefined, page: null, refused: true });
  assert.equal(route('page/easy', catalog, little).page.tier, 1);
  assert.equal(route('gallery', catalog, little).name, 'gallery');
});

// The few calls the shelf makes, kept in memory.
function fakeDB(artworks, wip = []) {
  const tables = { artworks: new Map(artworks.map(a => [a.id, a])), workInProgress: new Map(wip.map(w => [`${w.profileId},${w.pageId}`, w])) };
  const done = result => { const req = {}; queueMicrotask(() => { req.result = result; req.onsuccess(); }); return req; };
  const key = (name, v) => (name === 'artworks' ? v.id : `${v.profileId},${v.pageId}`);
  const objectStore = name => ({
    getAll: () => done([...tables[name].values()]),
    index: () => ({ getAll: who => done([...tables[name].values()].filter(v => v.profileId === who)) }),
    put: v => done(tables[name].set(key(name, v), v)),
    delete: k => done(tables[name].delete(String(k))),
  });
  return { tables, open: () => done({ transaction: name => ({ objectStore: () => objectStore(name) }) }) };
}
const kept = (id, profileId, created) => ({ id, profileId, created, isFavorite: false, png: { size: BUDGET / 2 }, thumb: '' });

test("making room never offers another painter's pictures", async () => {
  const shelf = new Gallery(fakeDB([kept('b1', 'b', 1), kept('a1', 'a', 2), kept('a2', 'a', 3), kept('a3', 'a', 4)]));
  const { extra, others } = await shelf.room('a');
  assert.deepEqual(extra.map(a => a.id), ['a1']);
  assert.equal(others, true);
  assert.deepEqual((await shelf.room('b')).extra.map(a => a.id), ['b1']);
});

test('work painted before anyone was chosen follows the painter who is picked', async t => {
  fakePage(t);
  const db = fakeDB([kept('me:x:1', 'me', 1)], [{ profileId: 'me', pageId: 'x', touched: 5 }]);
  const before = globalThis.location;
  globalThis.location = { hash: '#page/x' };
  t.after(() => { globalThis.location = before; });
  const saved = disk({ 'coloring:v1:me': '{"band":"C"}' }), said = [], went = [];
  const app = { who: 'me', disk: saved, gallery: new Gallery(db), audio: { tap() {} }, say: s => said.push(s), meet() {}, go: w => went.push(w),
    store: { profile: undefined, create(p) { this.profile = { id: 'k', ...p }; return 'k'; } } };
  const host = document.createElement('main');
  whoFirst(app, new Scope(), host);
  assert.deepEqual(said, ['Who is painting? Tap your picture!']);
  host.all().find(e => e.attrs['aria-label'] === 'frog').fire('click');
  assert.equal(app.store.profile, undefined, 'nobody is made before the age is known');
  assert.equal(said.at(-1), 'How old are you?');
  host.all().find(e => e.attrs['aria-label'] === 'Six or seven').fire('click');
  for (let i = 0; i < 20; i++) await tick();
  assert.equal(app.store.profile.avatar, 'frog');
  assert.equal(app.store.profile.size, 'middle');
  assert.equal(db.tables.artworks.get('me:x:1').profileId, 'k');
  assert.deepEqual([...db.tables.workInProgress.keys()], ['k,x']);
  assert.equal(saved.getItem('coloring:v1:k'), '{"band":"C"}');
  assert.deepEqual(went, ['page/x']);
  const again = document.createElement('main');
  whoFirst(app, new Scope(), again);
  assert.equal(again.kids.length, 0, 'once someone is chosen, nobody is asked');
});

test('a picture can be taken down only past the hold and the question', async t => {
  fakePage(t);
  const art = { id: '1', title: 'Boat', thumb: '', png: {}, isFavorite: false };
  const app = { who: 'a', prefs: {}, say() {}, go() {}, audio: { tap() {} }, catalog: { page: () => null },
    gallery: { pictures: async () => [art], unfinished: async () => [] } };
  const view = wall(app, new Scope());
  await view.ready();
  const all = () => view.el.all();
  all().find(e => e.attrs['aria-label'] === 'Boat, Framed').fire('click');
  const hold = all().find(e => e.tag === 'button' && /Grown-ups: hold/.test(e.text));
  hold.fire('pointerdown'); t.mock.timers.tick(3000);
  assert.ok(!all().some(e => e.tag === 'button' && /Take down/.test(e.text)), 'the hold alone deletes nothing');
  answer(view.el);
  assert.ok(all().some(e => e.tag === 'button' && /Take down/.test(e.text)));
});

test('grown-ups can set vibration apart from sound, and read what each tool set practises', t => {
  fakePage(t);
  const settings = { sound: true, haptics: null, calm: false };
  const store = { profiles: [], settings, set: (k, v) => { settings[k] = v; } };
  const app = { who: 'a', store, prefs: { band: 'B', kit: 'B', set() {} }, catalog: shelfOfOne, go() {}, say() {}, audio: { tap() {}, unlock() {} },
    gallery: { unfinished: async () => [], room: async () => ({ bytes: 0, extra: [], others: false }) } };
  const { el } = hello(app, new Scope());
  el.all().find(e => e.attrs['aria-label']?.startsWith('Grown-ups')).fire('pointerdown'); t.mock.timers.tick(3000);
  answer(el);
  for (const line of SKILLS) assert.ok(el.text.includes(line));
  const row = name => el.all().find(e => e.attrs['aria-label'] === name);
  const on = name => row(name).kids.find(b => b.attrs['aria-pressed'] === 'true').text;
  const press = (name, word) => row(name).kids.find(b => b.text === word).fire('click');
  const still = () => document.documentElement.classList.contains('still');
  press('Sound', 'Off');
  assert.equal(on('Vibration'), 'Off', 'follows sound');
  assert.ok(still());
  press('Vibration', 'On');
  assert.equal(settings.haptics, true);
  assert.ok(!still());
  press('Sound', 'On'); press('Vibration', 'Off');
  assert.ok(still());
});

test('a page starts with the calm and still flags it should have', t => {
  fakePage(t);
  const has = c => document.documentElement.classList.contains(c);
  mood({ settings: { sound: false, haptics: null, calm: null } });
  assert.ok(has('still') && has('calm'));
  mood({ profile: {}, state: { size: 'big' }, settings: { sound: true, haptics: null, calm: null } });
  assert.ok(!has('still') && !has('calm'));
});

test('nothing moves for ever, a calm page holds still, and asleep is not told by shade alone', () => {
  const css = read('coloring.css').toString();
  assert.doesNotMatch(css, /infinite/);
  assert.match(css, /\.calm \.swim[^{]*\{ animation: come var\(--d-fast\) linear both; \}/);
  assert.match(css, /prefers-reduced-motion/);
  assert.ok(Number(css.match(/\.big\.asleep \{ opacity: ([\d.]+)/)[1]) >= .55);
  assert.match(css, /\.big\.asleep[^{]*\{ outline: [^;]*dashed/);
});

test('looking closer never shows past the edge, and a pinch keeps what it holds', () => {
  const inside = v => v.x <= 0 && v.y <= 0 && v.x >= 1 - v.z - 1e-9 && v.y >= 1 - v.z - 1e-9;
  let v = WHOLE;
  for (const z of STEPS.slice(1)) { v = closer(v); assert.equal(v.z, z); assert.ok(inside(v)); }
  assert.equal(closer(v).z, CLOSEST);
  for (const way of [[9, 9], [-9, -9], [.3, -.3]]) assert.ok(inside(shift(v, ...way)));
  while (v.z > 1) v = farther(v);
  assert.deepEqual({ ...v }, { ...WHOLE });
  assert.equal(css(v), '', 'a whole page carries no transform');

  const held = [.4, .6], near = zoomTo(WHOLE, 2, held);
  held.forEach((p, i) => {
    const spot = (p - [near.x, near.y][i]) / near.z;
    assert.ok(Math.abs(spot - p) < 1e-9, 'the same spot of the picture stays under the fingers');
  });
  assert.equal(zoomTo(WHOLE, 99).z, CLOSEST);
});

test('every stamp draws in every kind of colour, and the easy ones exist', () => {
  assert.ok(EASY.length >= 3);
  for (const id of EASY) assert.ok(Object.hasOwn(STAMPS, id), id);
  for (const id of Object.keys(STAMPS)) for (const colour of ['#e23b3b', 'rainbow', 'glitter']) {
    const svg = face(id, colour);
    assert.match(svg, /^<svg /);
    assert.doesNotMatch(svg, /undefined|NaN/, `${id} ${colour}`);
  }
});

test('Studio is off until chosen, brings every tool, and leaves the age setting alone', () => {
  const store = disk();
  const prefs = prefsFor('little', null, store);
  assert.equal(prefs.studio, false);
  assert.equal(prefs.kit, 'B');
  prefs.set('studio', true);
  const again = prefsFor('little', null, store);
  assert.deepEqual([again.studio, again.kit, again.band], [true, 'C', 'B']);
  again.set('studio', false);
  assert.equal(prefsFor('little', null, store).kit, 'B');
});

test('removing a player sweeps their pictures and unfinished pages, and no one else\'s', async () => {
  const shelf = new Gallery(fakeDB(
    [kept('a1', 'a', 1), kept('b1', 'b', 2)],
    [{ profileId: 'a', pageId: 'x', touched: 1 }, { profileId: 'b', pageId: 'y', touched: 2 }]));
  const swept = await shelf.sweepPlayer(who => who === 'a');
  assert.deepEqual(swept, ['a']);
  assert.deepEqual((await shelf.pictures('a')).length, 0);
  assert.deepEqual((await shelf.pictures('b')).length, 1);
  assert.deepEqual((await shelf.unfinished('a')).length, 0);
  assert.deepEqual((await shelf.unfinished('b')).length, 1);
});

test('the wonders shelf has pages for every band', () => {
  for (const band of ['A', 'B', 'C']) assert.ok(fresh(7, band, { theme: 'wonders' }).length, band);
  const kinds = new Set(Array.from({ length: 60 }, (_, s) => fresh(s + 1, 'C', { theme: 'wonders' })).flat().map(id => readId(id).kind.id));
  for (const id of ['longbridge', 'pyramids', 'tower', 'greatwall', 'eiffeltower', 'towerbridge']) assert.ok(kinds.has(id), id);
});

test('number pictures have a shelf of their own, near the front', () => {
  assert.ok(THEMES.findIndex(t => t.id === 'numbers') < 2);
  for (const band of ['A', 'B', 'C']) {
    const ids = fresh(4, band, { theme: 'numbers' });
    assert.deepEqual(ids, pixelIds(band));
    assert.ok(ids.length);
    for (const id of ids) assert.deepEqual(themesOf(pixelPage(id)), ['numbers'], id);
    for (let seed = 1; seed <= 100; seed++) assert.ok(!fresh(seed, band).some(id => id.startsWith('pixel-')));
  }
});

test('a number picture opens by its address, and only easy ones for the youngest', () => {
  const catalog = { page: pixelPage };
  const hard = pixelIds('C').find(id => pixelPage(id).tier === 2);
  const easy = pixelIds('A')[0];
  assert.equal(route(`page/${easy}`, catalog, { band: 'A', spooky: false }).page.id, easy);
  assert.equal(route(`page/${hard}`, catalog, { band: 'A', spooky: false }).refused, true);
  assert.equal(route(`page/${hard}`, catalog, { band: 'B', spooky: false }).page.id, hard);
  assert.equal(route('page/pixel-nothing', catalog, { band: 'C', spooky: true }).page, null);
  assert.ok(pixelIds('A').every(id => pixelPage(id).tier === 1));
});

test('a numeral stands wholly inside its space, and grows with it', () => {
  for (const id of pixelIds('C')) {
    const { cols, at, list } = regions(pixelPage(id).picture);
    list.forEach(({ spots }, n) => spots.forEach((spot) => {
      for (let y = spot.y - spot.s / 2; y < spot.y + spot.s / 2; y++) {
        for (let x = spot.x - spot.s / 2; x < spot.x + spot.s / 2; x++) assert.equal(at[y * cols + x], n, `${id} space ${n}`);
      }
    }));
  }
  assert.ok(numeralSize(12, 2) > 12, 'a roomy space takes a numeral bigger than a square');
  assert.ok(numeralSize(12, 1, 2) * 1.2 <= 12, 'two digits stay inside one square');
  assert.equal(numeralSize(40, 3, 1, 28), 32, 'never smaller than before on a big screen');
  assert.equal(numeralSize(20, 3, 1, 28), 28);
});

test('keys walk the spaces top to bottom, left to right, with the paper last', () => {
  const part = (id, x, y, deep = 9) => ({ id, seed: [x, y], deep });
  const parts = [part(1, 1, 1), part(2, 50, 90), part(3, 80, 10), part(4, 10, 12), part(5, 40, 40, 1)];
  assert.deepEqual(readingOrder(parts, [100, 100]).map(p => p.id), [4, 3, 2, 1]);
});

test('every car and bike page names its vehicle and as many wheels as it says it has', () => {
  const rides = KINDS.filter(k => k.wheels);
  assert.ok(rides.length >= 20);
  for (const { id, wheels } of rides) for (const big of [true, false]) {
    const stack = [];
    let turning = 0;
    const pen = new Proxy({ layer(name) {
      if (name === undefined) return void stack.pop();
      if (name === 'wheel' && stack.includes('body') && !stack.includes('wheel')) turning++;
      stack.push(name);
    } }, { get: (o, key) => key in o ? o[key] : () => {}, set: () => true });
    sketch(pen, drawnId(id, 7, big), 1);
    assert.equal(stack.length, 0, `${id}: a layer is left open`);
    assert.equal(turning, wheels(big).length, `${id} ${big ? 'a' : 'b'}: wheels drawn and wheels listed differ`);
  }
});

test('the car makers shelf has all its cars, each drawn whole at every level and with no lettering', () => {
  const cars = KINDS.filter(k => themesOf(k).includes('makers'));
  assert.equal(cars.length, 26);
  assert.equal(new Set(cars.map(k => k.title)).size, 26);
  for (const { id, title, say, wheels } of cars) {
    assert.ok(title && say, `${id}: needs a title and a line to read aloud`);
    for (const [big, fine] of [[true, false], [false, false], [false, true]]) for (let seed = 1; seed <= 6; seed++) {
      let depth = 0, turning = 0;
      const pen = new Proxy({
        layer(name) { depth += name === undefined ? -1 : 1; if (name === 'wheel') turning++; },
        fillText() { assert.fail(`${id}: draws lettering`); }, strokeText() { assert.fail(`${id}: draws lettering`); },
      }, { get: (o, key) => key in o ? o[key] : () => {}, set: () => true });
      sketch(pen, drawnId(id, seed, big, fine), 1);
      assert.equal(depth, 0, `${id}: a layer is left open`);
      assert.equal(turning, wheels(big).length, `${id}: wheels drawn and wheels listed differ`);
    }
  }
});

test('every ride a child can build draws cleanly, with two wheels and a name the app can read back', async () => {
  const { PARTS, rigName, rigged } = await import('../coloring/js/pages-rig.js');
  for (const kind of ['car', 'bike']) {
    for (let body = 0; body < PARTS[kind].body.length; body++) for (let wheels = 0; wheels < PARTS[kind].wheels.length; wheels++) for (let extra = 0; extra < PARTS[kind].extra.length; extra++) {
      const name = rigName(kind, { body, wheels, extra }), made = rigged(name);
      assert.ok(made, name);
      assert.equal(made.wheels(false).length, 2, name);
      for (const young of [true, false]) assert.ok(readId(drawnId(name, 7, young)), name);
    }
  }
  for (const wrong of ['rigz', 'rigcaaaa', 'rigcazzz', 'rig']) assert.equal(rigged(wrong), null);
});

// Enough of a page for the easel to paint on: every canvas call is taken and forgotten.
async function easelOn(zooms) {
  const any = () => {
    const kept = new Map();
    return new Proxy(function () {}, {
      get: (t, key) => {
        if (key === Symbol.toPrimitive) return () => 0;
        if (!kept.has(key)) kept.set(key, any());
        return kept.get(key);
      },
      set: (t, key, value) => { kept.set(key, value); return true; },
      apply: () => any(),
    });
  };
  const stubs = {
    document: { createElement: () => any() },
    ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } },
    innerWidth: 400, innerHeight: 800, devicePixelRatio: 1,
    requestAnimationFrame: () => 1, cancelAnimationFrame: () => {},
  };
  const before = Object.keys(stubs).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  for (const [key, value] of Object.entries(stubs)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  const restore = () => { for (const [key, was] of before) { if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key]; } };

  const heard = {};
  const box = {
    clientWidth: 400, style: {}, classList: { add() {}, remove() {} },
    addEventListener: (type, fn) => { heard[type] = fn; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
    setPointerCapture() {}, append() {}, prepend() {}, replaceChildren() {},
  };
  const starts = [];
  const nothing = () => {};
  const easel = new Easel(box, { start: () => starts.push('start'), end: nothing, touch: nothing, fill: nothing, change: nothing, sound: nothing });
  easel.zooms = zooms;
  easel.mode = 'paint';
  easel.brush = BRUSHES.crayon;
  easel.colour = '#d93a2b';
  await easel.open({ w: 120, h: 90, map: new Uint8Array(120 * 90).fill(1), lines: any(), free: true });
  const send = (type, id, x, y, time) => heard[type]({ type, pointerId: id, pointerType: 'touch', clientX: x, clientY: y, timeStamp: time, width: 20, button: 0, target: { closest: () => null }, preventDefault: nothing });
  return { easel, starts, send, restore };
}

test('a drawing finger takes the stroke from a thumb that only rests', async () => {
  const { easel, starts, send, restore } = await easelOn(false);
  try {
    send('pointerdown', 1, 20, 280, 0);
    assert.equal(starts.length, 1);
    send('pointerdown', 2, 200, 100, 500);
    send('pointermove', 2, 240, 100, 520);
    assert.equal(starts.length, 2, 'the second finger now paints');
    // Lifting the thumb must not end the finger's stroke.
    send('pointerup', 1, 20, 280, 600);
    assert.equal(easel.busy, true);
    send('pointerup', 2, 260, 100, 700);
    assert.equal(easel.busy, false);
  } finally { restore(); }
});

test('a second finger does not take over from one that is drawing', async () => {
  const { starts, send, restore } = await easelOn(false);
  try {
    send('pointerdown', 1, 20, 100, 0);
    send('pointermove', 1, 100, 100, 100);
    send('pointerdown', 2, 200, 200, 500);
    send('pointermove', 2, 260, 200, 520);
    assert.equal(starts.length, 1);
  } finally { restore(); }
});
