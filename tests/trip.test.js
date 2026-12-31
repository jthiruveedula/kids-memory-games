import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aim, clearSpot, compose, PRAISE, tuck } from '../js/trip.js';
import { MOTIFS } from '../js/engine/audio.js';
import { GAMES, PLAYS } from '../js/games/index.js';

const game = (make, verify) => ({ make, verify });
const count = (level, rng) => ({ level, v: rng.int ? rng.int(1000) : Math.floor(rng() * 1000) });

test('a round that fails its check is made again', () => {
  let made = 0;
  const g = game(() => ({ n: ++made }), p => { if (p.n < 3) throw new Error('bad'); return true; });
  assert.equal(compose(g, 1, 5, () => null, []).puzzle.n, 3);
});

test('a round seen lately is passed over, the same way every time for one seed', () => {
  const g = game(count, () => true);
  const first = compose(g, 1, 7, () => null, []);
  const next = compose(g, 1, 7, () => null, [first.print]);
  assert.notEqual(next.print, first.print);
  assert.equal(compose(g, 1, 7, () => null, [first.print]).print, next.print);
});

test('after eight tries it moves a level over instead of repeating', () => {
  const g = game(level => ({ level }), () => true);
  const made = compose(g, 2, 7, () => null, [JSON.stringify({ level: 2 })]);
  assert.equal(made.level, 1);
});

test('with everything seen, the one seen longest ago returns', () => {
  const g = game(level => ({ level }), () => true);
  const old = [JSON.stringify({ level: 1 }), JSON.stringify({ level: 2 })];
  assert.equal(compose(g, 2, 7, () => null, old).level, 1);
});

test('a two-year-old is never given a level above their own, even when all of it was seen', () => {
  const g = game(level => ({ level }), () => true);
  for (let seed = 1; seed <= 20; seed++) assert.equal(compose(g, 0, seed, () => null, [JSON.stringify({ level: 0 })]).level, 0);
});

test('a guide can point, carry, or own up to giving the answer', () => {
  const el = { getBoundingClientRect() {} }, to = { getBoundingClientRect() {} };
  assert.deepEqual(aim(el), { ends: [el], answer: false });
  assert.deepEqual(aim([el, to]), { ends: [el, to], answer: false });
  assert.deepEqual(aim({ el: [el, to], answer: true }), { ends: [el, to], answer: true });
  assert.deepEqual(aim(undefined), { ends: [], answer: false });
});

test('every game has praise of five words at most', () => {
  for (const g of [...GAMES, ...PLAYS]) {
    assert.ok(PRAISE[g.id], g.id);
    assert.ok(PRAISE[g.id].split(' ').length <= 5, g.id);
  }
});

test('the four families each finish with their own tune', () => {
  const tunes = ['cars', 'maths', 'physics', 'colour'].map(f => MOTIFS[f].join());
  assert.equal(new Set(tunes).size, 4);
});

test('the cheer takes a clear corner, and says so when a full board has none', () => {
  const room = { w: 300, h: 400 }, size = { w: 90, h: 90 };
  const answer = { x: 0, y: 300, w: 140, h: 100, weight: 20 };
  const open = clearSpot(room, size, [answer]);
  assert.equal(open.cost, 0);
  assert.ok(open.x >= 140 || open.y + size.h <= 300);
  assert.ok(clearSpot(room, size, [{ x: 0, y: 0, ...room, weight: 1 }]).cost > 0);
});

test('a cheering friend beside the praise stays on the screen', () => {
  assert.deepEqual(tuck(100, 104, 375), { size: 104, y: 100 });
  for (const top of [250, 290, 330, 360]) {
    const { size, y } = tuck(top, 104, 375);
    assert.ok(size >= 60 && size <= 104);
    assert.ok(y <= top && y + size * 1.04 + 6 <= 375.001, `top ${top}`);
  }
});
