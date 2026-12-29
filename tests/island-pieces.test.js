import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPOTS, built, pieceFor } from '../js/island-pieces.js';
import { GAMES, PLAYS } from '../js/games/index.js';
import { homeScene } from '../js/scenes.js';

const ids = [...new Set([...GAMES, ...PLAYS].map(g => g.id).concat('drive'))];

test('every game adds its own picture to its own spot', () => {
  const pieces = ids.map(pieceFor);
  for (const [i, p] of pieces.entries()) {
    assert.equal(p.kind, ids[i]);
    assert.ok(p.slot >= 0 && p.slot < SPOTS.length, `${p.kind} has a spot`);
    assert.doesNotMatch(p.svg, /style=|<text|NaN|undefined/);
  }
  assert.equal(new Set(pieces.map(p => p.slot)).size, ids.length, 'no two share a spot');
  assert.equal(new Set(pieces.map(p => p.svg)).size, ids.length, 'no two look the same');
});

test('spots are far enough apart for the pictures not to cover each other', () => {
  for (const [i, [x, y]] of SPOTS.entries())
    for (const [u, v] of SPOTS.slice(i + 1)) assert.ok(Math.abs(x - u) >= 72 || Math.abs(y - v) >= 54, `${x},${y} and ${u},${v}`);
});

test('an unknown game has a picture and no spot', () => assert.equal(pieceFor('nothing').slot, -1));

test('only games played to the end have been built', () => {
  assert.deepEqual(built({ games: { shells: { trips: 1 }, frogs: { trips: 0 }, crab: {} } }), ['shells']);
  assert.deepEqual(built(undefined), []);
});

test('the home island shows what was built, and the ride', () => {
  const home = homeScene({}, { pieces: ['shells', 'jam', 'nothing'], ride: {} });
  assert.deepEqual([...home.matchAll(/data-piece="(\w+)"/g)].map(m => m[1]).sort(), ['jam', 'shells']);
  assert.match(home, /class="ride ride-/);
  assert.doesNotMatch(homeScene(), /data-piece|class="ride /);
});
