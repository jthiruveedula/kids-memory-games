import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PIXELS, pixelPage, pixelIds, regions } from '../coloring/js/pixels.js';

const digits = (p) => [...new Set([...p.rows.join('').match(/[1-9]/g), ...(p.back ? [String(p.back)] : [])])].map(Number).sort((a, b) => a - b);

test('pixel pictures are well formed', () => {
  assert.ok(PIXELS.length >= 14);
  assert.equal(new Set(PIXELS.map((p) => p.id)).size, PIXELS.length);
  for (const p of PIXELS) {
    assert.match(p.id, /^pixel-[a-z]+$/);
    assert.ok(p.title && p.say, p.id);
    assert.ok(p.rows.every((r) => r.length === p.rows[0].length && /^[1-9#.]+$/.test(r)), p.id);
    assert.deepEqual(digits(p), p.paints.map((_, i) => i + 1), `${p.id} paints`);
    assert.equal(new Set(p.paints.map((c) => c.hex)).size, p.paints.length, p.id);
    for (const c of p.paints) assert.match(c.hex, /^#[0-9a-f]{6}$/);
  }
});

test('easy and harder limits', () => {
  for (const p of PIXELS) {
    const { cols, list } = regions(p);
    const [c0, c1, r0, r1, p0, p1, least] = p.easy ? [10, 14, 4, 10, 3, 5, 4] : [16, 24, 12, 32, 5, 8, 2];
    assert.ok(cols >= c0 && cols <= c1, `${p.id} width ${cols}`);
    assert.ok(list.length >= r0 && list.length <= r1, `${p.id} regions ${list.length}`);
    assert.ok(p.paints.length >= p0 && p.paints.length <= p1, `${p.id} paints`);
    assert.ok(list.every((r) => r.cells.length >= least), `${p.id} small region`);
  }
});

test('the region finder joins edge neighbours only', () => {
  const out = regions({ rows: ['11.2', '1#22', '.1..'] });
  assert.equal(out.list.length, 3);
  assert.deepEqual(out.list.map((r) => [r.paint, r.cells.length]), [[0, 3], [1, 3], [0, 1]]);
  assert.equal(out.at[5], -1);
  assert.equal(out.at[2], -1);
});

test('every region is covered and labelled inside itself', () => {
  for (const p of PIXELS) {
    const { cols, at, list } = regions(p);
    list.forEach((r, n) => {
      assert.equal(at[r.label.y * cols + r.label.x], n, p.id);
      assert.ok(r.cells.every((c) => at[c] === n));
    });
    assert.equal(list.reduce((s, r) => s + r.cells.length, 0), (p.rows.join('').match(p.back ? /[1-9.]/g : /[1-9]/g)).length);
  }
});

test('every square except the outline can be coloured', () => {
  for (const p of PIXELS) {
    const { cols, at } = regions(p);
    at.forEach((n, i) => assert.equal(n < 0, p.rows[Math.floor(i / cols)][i % cols] === '#', `${p.id} square ${i % cols},${Math.floor(i / cols)}`));
  }
});

test('the background is one space, holes included, and comes last', () => {
  const { list, at } = regions({ back: 2, rows: ['.....', '.111.', '.1.1.', '.111.', '.....'] });
  assert.equal(list.length, 2);
  assert.equal(list[1].paint, 1);
  assert.equal(at[12], 1);
  assert.equal(list[1].spots.length, 2);
  assert.ok(list[1].spots.some((s) => s.x === 2.5 && s.y === 2.5), 'the hole shows the number too');
});

test('the label is the most interior cell', () => {
  const { list } = regions({ rows: ['11111', '11111', '11111'] });
  assert.deepEqual(list[0].label, { x: 2, y: 1 });
});

test('pages and bands', () => {
  assert.equal(pixelPage('pixel-nothing'), null);
  const car = pixelPage('pixel-car');
  assert.equal(car.w, car.picture.rows[0].length * 40);
  assert.equal(car.h, car.picture.rows.length * 40);
  assert.deepEqual([car.tier, car.packVersion, car.pixels, car.themes], [1, 1, true, ['numbers']]);
  assert.equal(pixelPage('pixel-lion').tier, 2);
  const easy = PIXELS.filter((p) => p.easy).map((p) => p.id);
  assert.deepEqual(pixelIds('A'), easy);
  assert.equal(pixelIds('B').length, PIXELS.length);
  assert.deepEqual(pixelIds('B').slice(0, easy.length), easy);
  assert.equal(pixelIds('C').length, PIXELS.length);
});
