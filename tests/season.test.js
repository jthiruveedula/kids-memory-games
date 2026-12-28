import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEASONS } from '../coloring/js/season.js';
import { KINDS, drawnId, readId, swapOf } from '../coloring/js/draw.js';
import { THEMES, allowed, fresh, themesOf, todaysPage } from '../coloring/js/catalog.js';

const shelves = THEMES.map(t => t.id);

test('every kind has its own id and sits only on shelves there are', () => {
  assert.equal(new Set(KINDS.map(k => k.id)).size, KINDS.length);
  for (const k of KINDS) for (const t of themesOf(k)) assert.ok(shelves.includes(t), `${k.id}: ${t}`);
  for (const k of SEASONS) assert.ok(k.themes.length && readId(drawnId(k.id, 5, false)), k.id);
});

test('every shelf has something on it, and the youngest get no puzzles', () => {
  for (const t of shelves) assert.ok(fresh(3, 'C', { theme: t }).length, t);
  for (const t of THEMES.filter(t => t.few)) assert.ok(fresh(3, 'A', { theme: t.id }).length, t.id);
  assert.deepEqual(fresh(3, 'A', { theme: 'puzzles' }), []);
  assert.ok(!allowed({ tier: 1, from: 'B' }, { band: 'A', spooky: true }));
});

test('puzzles say what the swap changes', () => {
  assert.match(swapOf(drawnId('dotstar', 7, false)).say, /dots/);
  assert.match(swapOf(drawnId('mazebee', 7, false)).say, /maze/);
});

test('a festival drawing is never the daily page', () => {
  const festive = new Set(SEASONS.filter(k => k.themes.includes('festivals')).map(k => k.id));
  for (let day = 20000; day < 20500; day++) for (const band of ['A', 'B', 'C']) {
    const id = todaysPage(day, band, [], false);
    assert.ok(!festive.has(readId(id).kind.id), id);
  }
});
