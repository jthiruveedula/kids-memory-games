import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DETAIL, despeck, fitted, greyscale, needsGate, pageFrom, traceLines } from '../coloring/js/photo.js';

// A made-up photo: `shade(x, y)` says how light each dot is.
function photo(w, h, shade) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) { const v = shade(x, y); rgba.set([v, v, v, 255], (y * w + x) * 4); }
  }
  return [rgba, w, h];
}
const grain = (x, y) => ((x * 7919 + y * 104729) % 13) - 6;
const ball = (x, y) => ((x - 200) ** 2 + (y - 150) ** 2 < 80 ** 2 ? 60 : 200) + grain(x, y);

// Where a dot of a 400 by 300 photo lands on the 1200 by 900 page.
const onPage = (page, x, y) => page.map[((150 + y) * 2) * page.w + (200 + x) * 2];
const inkAt = alpha => alpha.reduce((n, a) => n + (a > 110 ? 1 : 0), 0);

test('see-through places read as white paper', () => {
  assert.deepEqual([...greyscale(new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 255]))], [255, 0]);
});

test('a big photo is brought down to size and a small one is left alone', () => {
  assert.deepEqual(fitted(6000, 4000), { w: 572, h: 381 });
  assert.deepEqual(fitted(3000, 4000), { w: 317, h: 422 });
  assert.deepEqual(fitted(100, 80), { w: 100, h: 80 });
});

test('a shape in a grainy photo becomes its own place to colour, at every detail setting', () => {
  for (const detail of DETAIL) {
    const page = pageFrom(traceLines(...photo(400, 300, ball), { detail }).stored);
    assert.deepEqual([page.w, page.h, page.map.length], [1200, 900, 1200 * 900]);
    const inside = onPage(page, 200, 150), around = onPage(page, 40, 40);
    assert.ok(inside >= 2, `detail ${detail}: inside is a part`);
    assert.ok(around >= 2, `detail ${detail}: the frame makes the surround a part`);
    assert.notEqual(inside, around, `detail ${detail}: the outline is closed`);
    assert.equal(page.map[0], 1, 'the paper margin is background');
  }
});

test('grain alone draws nothing inside the frame', () => {
  for (const detail of DETAIL) assert.equal(traceLines(...photo(400, 300, (x, y) => 128 + grain(x, y)), { detail }).found, 0);
});

test('more detail keeps faint and small things that less detail leaves out', () => {
  const shapes = photo(400, 300, (x, y) => (x > 40 && x < 180 && y > 40 && y < 180 ? 40
    : x > 260 && x < 300 && y > 200 && y < 240 ? 185 : 215));
  const few = traceLines(...shapes, { detail: 1 }).found, many = traceLines(...shapes, { detail: 5 }).found;
  assert.ok(few > 0 && many > few * 1.15, `${few} then ${many}`);
});

test('specks are swept away and long lines stay', () => {
  const w = 40, ink = new Uint8Array(w * 20);
  ink[w * 3 + 3] = ink[w * 3 + 4] = 1;
  for (let x = 2; x < 30; x++) ink[w * 10 + x] = 1;
  const out = despeck(ink, w, 20, 12);
  assert.equal(out[w * 3 + 3], 0);
  assert.equal(out[w * 10 + 20], 1);
});

test('lines are bold ink on clear paper, and sharper copies keep the same places', () => {
  const { stored } = traceLines(...photo(400, 300, ball));
  const page = pageFrom(stored);
  assert.equal(page.alpha[0], 0);
  // A cut across the left side of the ball meets one solid line about ten page dots wide.
  const row = page.alpha.subarray(450 * 1200 + 400, 450 * 1200 + 480);
  const solid = row.filter(a => a > 200).length;
  assert.ok(solid >= 7 && solid <= 16, `${solid}`);
  const wide = page.ink(1800);
  assert.equal(wide.length, 1800 * 1350);
  assert.ok(Math.abs(inkAt(wide) / inkAt(page.alpha) - 2.25) < 0.2);
});

test('a saved page is small and reopens exactly as it was', () => {
  const { stored } = traceLines(...photo(400, 300, ball));
  assert.equal(stored.bits.length, 600 * 450 / 8);
  const a = pageFrom(stored), b = pageFrom(structuredClone(stored));
  assert.deepEqual(a.map, b.map);
  assert.throws(() => pageFrom({ ...stored, bits: new Uint8Array(3) }));
});

test('the youngest and the middle band ask a grown-up first', () => {
  assert.deepEqual(['A', 'B', 'C'].map(kit => needsGate({ kit })), [true, true, false]);
});

test('a photo page has its own address, and its thumbnail is never fetched', async () => {
  const { Catalog } = await import('../coloring/js/catalog.js');
  const page = new Catalog().page('photo-abc123');
  assert.equal(page.photo, true);
  assert.equal(new Catalog().page('photo-../x'), null);
});
