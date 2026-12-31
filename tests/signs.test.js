import test from 'node:test';
import assert from 'node:assert/strict';
import { keyFor, layout, MOST, nameOf, SIGN } from '../coloring/js/signs.js';
import { STARTERS } from '../coloring/js/example.js';

const parts = n => Array.from({ length: n }, (_, i) => ({ id: i + 1, area: 100 - i }));

test('paints that look alike share a sign, and no key is longer than its band allows', () => {
  const hexes = Array.from({ length: 30 }, (_, i) => `#${((i * 0x4f1bbd) % 0xffffff).toString(16).padStart(6, '0')}`);
  for (const most of Object.values(MOST)) {
    const { key, of } = keyFor(new Map(hexes.map((h, i) => [i + 1, h])), parts(30), most);
    assert.ok(key.length <= most);
    assert.equal(of.size, 30, 'every part has a sign');
    assert.deepEqual(key.map(k => k.sign), key.map((_, i) => i + 1));
  }
  const two = keyFor(new Map([[1, '#ff0000'], [2, '#fe0101'], [3, '#0000ff']]), parts(3), 8);
  assert.equal(two.key.length, 2);
  assert.equal(two.of.get(1), two.of.get(2));
  assert.equal(two.key[0].hex, '#ff0000', 'the paint on the most paper stands for both');
});

test('a sign has a name, so colour never carries meaning alone', () => {
  assert.equal(nameOf('#e23b3b'), 'red');
  assert.equal(nameOf('#2f6fd0'), 'blue');
  assert.equal(nameOf('#dcefff'), 'pale blue');
  assert.equal(nameOf('#fdfdfb'), 'white');
});

const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
// Ninety small parts in a grid, as on the busiest page, on a phone's paper.
const crowd = Array.from({ length: 90 }, (_, i) => ({ id: i + 1, deep: i % 3 ? 30 : 200, seed: [90 + (i % 10) * 110, 60 + Math.floor(i / 10) * 95], text: i % 16 + 1 }));
const paper = { width: 1200, height: 900, scale: 0.3, size: SIGN.B };

const clear = (signs, wide, high) => {
  for (const [i, a] of signs.entries()) {
    assert.ok(a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= wide && a.y - a.h / 2 >= 0 && a.y + a.h / 2 <= high, `${a.id} is off the paper`);
    for (const b of signs.slice(i + 1)) assert.ok(!overlap(a, b), `${a.id} over ${b.id}`);
  }
};

test('no sign overlaps another or leaves the paper, and every part has one once looked at closely', () => {
  clear(layout(crowd, paper), 360, 270);
  const near = layout(crowd, { ...paper, scale: 0.9 });
  assert.equal(near.length, crowd.length);
  clear(near, 1080, 810);
});

test('a crowded spot keeps only the signs that stand close by, with lines that do not cross', () => {
  const knot = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, deep: 10, seed: [500 + (i % 6) * 20, 400 + Math.floor(i / 6) * 20], text: 3 }));
  const signs = layout(knot, paper);
  assert.ok(signs.length > 0 && signs.length < knot.length, 'some wait for a closer look');
  const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (const [i, a] of signs.entries()) {
    assert.ok(Math.hypot(a.x - a.from[0], a.y - a.from[1]) < 31, `${a.id} stands far from its part`);
    for (const b of signs.slice(i + 1)) {
      const p = a.from, q = [a.x, a.y], r = b.from, s = [b.x, b.y];
      assert.ok(!(turn(p, q, r) * turn(p, q, s) < 0 && turn(r, s, p) * turn(r, s, q) < 0), `${a.id} crosses ${b.id}`);
    }
  }
});

test('a small part is signed beside itself with a line to it, and inside once it is close enough', () => {
  const marks = [{ id: 1, deep: 20, seed: [500, 400], text: 3 }];
  const [far] = layout(marks, { ...paper, scale: 0.4 });
  assert.equal(far.kind, 'out');
  assert.deepEqual(far.from.map(Math.round), [200, 160]);
  assert.ok(Math.hypot(far.x - far.from[0], far.y - far.from[1]) < 30);
  const [near] = layout(marks, { ...paper, scale: 2 });
  assert.equal(near.kind, 'ring');
  assert.equal(near.from, undefined);
});

test('a page with nothing to suggest has no key', () => {
  assert.deepEqual(keyFor(new Map(), parts(3), 8).key, []);
});

test('the lion and his sun keep their own numbers, and the example agrees with every sign', () => {
  for (const [id, sets] of Object.entries(STARTERS)) {
    const colours = new Map(Object.entries(sets).flatMap(([hex, ids]) => ids.map(i => [i, hex])));
    for (const most of Object.values(MOST)) {
      const { key, of, colours: agreed } = keyFor(colours, [...colours.keys()].map(i => ({ id: i, area: 1 })), most);
      for (const [part, sign] of of) assert.equal(agreed.get(part), key[sign - 1].hex, `${id} ${part}`);
      assert.equal(agreed.size, colours.size);
      if (id === 'lion') assert.deepEqual(agreed, colours, 'nothing on the lion is folded into another paint');
    }
  }
});
