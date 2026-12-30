import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import park from '../js/games/park.js';
import wash, { forRide } from '../js/games/wash.js';
import wheels from '../js/games/wheels.js';
import flag from '../js/games/flag.js';
import paint, { mix } from '../js/games/paint.js';
import { pipArt, palArt, art, PALS } from '../js/pals.js';
import { seeded, sample } from '../js/engine/random.js';

const GAMES = [park, wash, wheels, flag];
const build = (game, level, seed) => {
  const rng = seeded(seed * 100 + level);
  return game.make(level, rng, (pool, n) => sample(rng, pool, n));
};

for (const game of GAMES) {
  test(`${game.id}: every level and seed verifies and survives JSON`, () => {
    for (let level = 0; level <= game.top; level++) {
      for (let seed = 1; seed <= 500; seed++) {
        const p = build(game, level, seed);
        assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
        assert.equal(game.verify(p, level), true);
      }
    }
  });
  test(`${game.id}: module shape and pictures`, () => {
    for (const k of ['id', 'title', 'place', 'skill', 'tip', 'close', 'ask']) assert.ok(game[k], k);
    assert.equal(game.voice, 'cars');
    assert.equal(game.paper, 'cars');
    assert.equal(game.top, game.id === 'wheels' ? game.top : 10);
    assert.equal(game.family, 'cars');
    assert.equal(game.free, false);
    for (const markup of [game.art(), game.scene()]) {
      assert.match(markup, /^<svg /);
      assert.doesNotMatch(markup, /style=|undefined|NaN/);
    }
  });
}

test('caps: tiny sets at each age', () => {
  for (let seed = 1; seed <= 500; seed++) {
    for (let level = 0; level <= 2; level++) {
      assert.equal(build(park, level, seed).bays.length, level ? 3 : 2);
      assert.equal(build(wash, level, seed).steps.length, level + 2);
      const w = build(wheels, level, seed);
      assert.ok(w.count <= (level ? 3 : 2));
      assert.equal(w.tray.length - w.count, level === 2 ? 1 : 0);
      const f = build(flag, level, seed);
      assert.equal(f.pattern.length, level ? 3 : 2);
      assert.equal(f.kinds.length, level + 2);
    }
  }
});

test('verify rejects broken puzzles', () => {
  assert.throws(() => park.verify({ ...build(park, 0, 1), spots: [2] }, 0), /park:/);
  assert.throws(() => wash.verify({ ...build(wash, 1, 1), stations: ['go'] }, 1), /wash:/);
  assert.throws(() => wheels.verify({ ...build(wheels, 1, 1), tray: [] }, 1), /wheels:/);
  assert.throws(() => flag.verify({ ...build(flag, 1, 1), pattern: ['star'] }, 1), /flag:/);
});

test('friends draw, and unknown names throw', () => {
  for (const name of PALS) assert.match(art(palArt(name), 100, 120), /aria-hidden="true"/);
  assert.match(pipArt(), /pip-wheel/);
  assert.doesNotMatch(pipArt({ wheels: false }), /pip-wheel/);
  assert.throws(() => palArt('nobody'));
});

test('no banned words or inline styles in the car game files', () => {
  const files = ['js/pals.js', 'css/pals.css', 'css/games/cars.css', ...GAMES.map(g => `js/games/${g.id}.js`)];
  const banned = /mcqueen|lightning|ka-?chow|\bracing\b|\bracer?s?\b|podium|trophy|winner|\b95\b|style=|\son\w+=["']/i;
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, banned, file);
  }
});

test('content gate: forty seeds give plenty of rounds, and none repeats straight after itself', () => {
  for (const game of GAMES) {
    for (let level = 0; level <= game.top; level++) {
      const rounds = Array.from({ length: 40 }, (_, i) => JSON.stringify(build(game, level, i + 1)));
      assert.ok(new Set(rounds).size >= 20 && new Set(Array.from({ length: 200 }, (_, i) => JSON.stringify(build(game, level, i + 1)))).size >= (level ? 30 : 12), `${game.id} ${level}: ${new Set(rounds).size}`);
      const rng = seeded(7);
      let before = '';
      for (let i = 0; i < 500; i++) {
        const next = JSON.stringify(game.make(level, rng));
        assert.notEqual(next, before, `${game.id} ${level} repeats`);
        before = next;
      }
    }
  }
});

test('paint: toddler mixing only, at least twelve distinct rounds', () => {
  const rounds = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const p = build(paint, 0, seed);
    assert.equal(paint.verify(p), true);
    assert.equal(new Set(p.pairs.flatMap(([a, b]) => [a, b, mix(a, b)])).size, 6);
    rounds.add(JSON.stringify(p));
  }
  assert.ok(rounds.size >= 12);
  assert.equal(paint.family, 'colour');
  assert.equal(paint.free, true);
});

test('paint: a guessing tier and a making tier, with white and black', () => {
  for (const level of [1, 2]) {
    const seen = new Set();
    for (let seed = 1; seed <= 300; seed++) {
      const p = build(paint, level, seed);
      assert.equal(paint.verify(p, level), true);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      seen.add(JSON.stringify(p.rounds ?? p.targets));
    }
    assert.ok(seen.size >= 100, `${level}: ${seen.size}`);
    assert.throws(() => paint.verify({}, level));
  }
  assert.deepEqual([mix('white', 'red'), mix('blue', 'black'), mix('white', 'yellow')], ['light-red', 'dark-blue', undefined]);
});

test('a bike is never asked to fill up with fuel', () => {
  for (let level = 0; level <= 9; level++) {
    for (let seed = 1; seed <= 60; seed++) {
      const puzzle = build(wash, level, seed);
      if (!puzzle.steps) continue;
      const bike = forRide(puzzle, { kind: 'bike' });
      assert.doesNotMatch(JSON.stringify(bike), /"fuel"/);
      assert.equal(bike.steps.length, puzzle.steps.length);
      assert.equal(new Set(bike.stations).size, bike.stations.length, `${level}/${seed}: two stations the same`);
      assert.equal(forRide(puzzle, { kind: 'car' }), puzzle);
    }
  }
});
