import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Catalog, route } from '../coloring/js/catalog.js';
import { BACKGROUND } from '../coloring/js/mask.js';
import { GAP, MOST_STROKES, OWN_H, OWN_W, PEN, addPoint, inkOf, isOwnId, ownId, ownMap, ownStored, readOwn, smooth, toPaper } from '../coloring/js/own.js';

// A square outline drawn as one line that stops `gap` units of blank paper short of closing.
const square = (gap = 0, x = 300, y = 200, size = 500) => [x + (gap ? gap + PEN : 0), y, x + size, y, x + size, y, x + size, y + size, x + size, y + size, x, y + size, x, y + size, x, y, x, y];
// Straight pieces only, so the gap is exactly what was asked for.
const sides = (gap, x = 300, y = 200, size = 500) => [
  [x + (gap ? gap + PEN : 0), y, x + size, y], [x + size, y, x + size, y + size], [x + size, y + size, x, y + size], [x, y + size, x, y],
];
const at = (map, x, y) => map[y * OWN_W + x];

test('a closed outline holds its colour', () => {
  const { map } = ownMap(sides(0));
  assert.equal(at(map, 20, 20), BACKGROUND);
  assert.ok(at(map, 550, 450) > BACKGROUND);
});

test('a small gap in an outline does not let the colour out', () => {
  for (const gap of [4, 16, 30, 2 * GAP - 4]) {
    const { map, parts } = ownMap(sides(gap));
    assert.ok(at(map, 550, 450) > BACKGROUND, `gap ${gap}`);
    assert.equal(at(map, 20, 20), BACKGROUND, `gap ${gap}`);
    assert.equal(parts.length, 2, `gap ${gap}`);
  }
  assert.ok(at(ownMap([square(30)]).map, 550, 450) > BACKGROUND);
});

test('a wide opening stays open', () => {
  const { map } = ownMap(sides(200));
  assert.equal(at(map, 550, 450), BACKGROUND);
});

test('two shapes are two places, and a blank page is one', () => {
  const { map } = ownMap([...sides(20, 100, 200, 300), ...sides(20, 700, 200, 300)]);
  assert.ok(at(map, 250, 350) > BACKGROUND && at(map, 850, 350) > BACKGROUND);
  assert.notEqual(at(map, 250, 350), at(map, 850, 350));
  assert.equal(ownMap([]).parts.length, 1);
});

test('the pen leaves a thick line, and a tap leaves a dot', () => {
  const ink = inkOf([[100, 100, 300, 100], [600, 600]]);
  assert.equal(ink[(100 + PEN / 2 - 1) * OWN_W + 200], 1);
  assert.equal(ink[(100 + PEN / 2 + 2) * OWN_W + 200], 0);
  assert.equal(ink[600 * OWN_W + 600], 1);
});

test('points stay on the paper, crowded ones are dropped and the line keeps its ends', () => {
  const s = [];
  assert.ok(addPoint(s, -50, 2000));
  assert.deepEqual(s, [0, OWN_H]);
  assert.ok(!addPoint(s, 1, OWN_H));
  assert.ok(addPoint(s, 100, 100) && addPoint(s, 200, 300));
  const line = smooth(s);
  assert.deepEqual(line.slice(0, 2), [0, OWN_H]);
  assert.deepEqual(line.slice(-2), [200, 300]);
  assert.ok(line.length > s.length);
});

test('a drawing is kept as its strokes, and nonsense is refused', () => {
  const strokes = sides(0);
  assert.deepEqual(readOwn(JSON.parse(JSON.stringify(ownStored(strokes)))), strokes);
  for (const bad of [null, {}, { v: 2, strokes: [] }, { v: 1, strokes: [[1]] }, { v: 1, strokes: [[1, 'a']] }, { v: 1, strokes: Array(MOST_STROKES + 1).fill([1, 1]) }]) {
    assert.throws(() => readOwn(bad));
  }
});

test('a drawn page has an id the colouring screens know', () => {
  const id = ownId(1.8e12);
  assert.ok(isOwnId(id) && !isOwnId('draw-') && !isOwnId('photo-1'));
  const page = new Catalog([]).page(id);
  assert.ok(page.own && !page.photo && !page.blank && !page.drawn);
  assert.equal(route(`page/${id}`, new Catalog([]), { band: 'B', kit: 'B' }).page.id, id);
});

test('a touch lands where it is seen, whatever shape the box is', () => {
  assert.deepEqual(toPaper({ left: 10, top: 20, width: 600, height: 450 }, 10, 20), [0, 0]);
  assert.deepEqual(toPaper({ left: 0, top: 0, width: 600, height: 650 }, 300, 325), [OWN_W / 2, OWN_H / 2]);
});

test('sharp corners keep their own colour on both sides of the line', () => {
  // A thin spike: its point is far narrower than the gaps that get closed.
  const spike = [[200, 700, 600, 120], [600, 120, 700, 700], [700, 700, 200, 700]];
  const star = [[600, 100, 760, 780], [760, 780, 220, 340], [220, 340, 980, 340], [980, 340, 440, 780], [440, 780, 600, 100]];
  for (const strokes of [spike, star]) {
    const ink = inkOf(strokes), { map } = ownMap(strokes);
    // Every place reached from the edge of the paper without crossing a line is background, and nothing else is.
    const out = new Uint8Array(OWN_W * OWN_H), queue = [0];
    out[0] = 1;
    while (queue.length) {
      const i = queue.pop(), x = i % OWN_W;
      for (const to of [x ? i - 1 : -1, x < OWN_W - 1 ? i + 1 : -1, i - OWN_W, i + OWN_W]) {
        if (to >= 0 && to < ink.length && !ink[to] && !out[to]) { out[to] = 1; queue.push(to); }
      }
    }
    let spilt = 0, bare = 0;
    for (let i = 0; i < ink.length; i++) {
      if (ink[i]) continue;
      if (out[i] && map[i] !== BACKGROUND) spilt++;
      if (!out[i] && map[i] <= BACKGROUND) bare++;
    }
    assert.deepEqual([spilt, bare], [0, 0]);
  }
});
