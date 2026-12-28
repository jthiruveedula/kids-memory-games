// Painting tools: patterns, the neon brush and undo depth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRUSHES, MORE, PATTERNS, PATTERN_SAY, patternOn, stamper } from '../coloring/js/brushes.js';
import { patterned } from '../coloring/js/paint.js';
import { History } from '../coloring/js/undo.js';

test('every pattern has a name and mixes both tones', () => {
  for (const id of PATTERNS) {
    assert.ok(PATTERN_SAY[id], id);
    let on = 0;
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) on += patternOn(id, x, y, 40) ? 1 : 0;
    assert.ok(on > 6400 * .1 && on < 6400 * .9, `${id} covers ${on}`);
  }
});

test('a patterned part keeps the paint and lays a paler ground', () => {
  const red = 0xff0000cc;
  const dot = patterned(() => red, 'stripes', 40);
  assert.equal(dot(0, 0), red);
  assert.notEqual(dot(30, 0), red);
});

test('white paint still shows its shapes', () => {
  const dot = patterned(() => 0xffffffff, 'checks', 40);
  assert.notEqual(dot(0, 0), dot(20, 0));
});

test('neon is in the brush strip and lays its bright middle apart', () => {
  assert.ok(MORE.includes('neon'));
  const calls = { core: 0 };
  const sheet = { addColorStop() {}, save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, drawImage() {}, fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) };
  globalThis.document = { createElement: () => ({ getContext: () => sheet }) };
  try {
    stamper(BRUSHES.neon, '#e23b3b', 1, () => .5)(sheet, 0, 0, 0, 0, { ...sheet, fill() { calls.core++; } });
  } finally { delete globalThis.document; }
  assert.equal(calls.core, 1);
});

test('at least thirty steps can be taken back, even heavy ones', () => {
  const history = new History({ cap: 40, bytes: 100, floor: 30 });
  for (let i = 0; i < 60; i++) history.push({ bytes: 1000, swap() {} });
  assert.equal(history.size, 30);
});
