import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cards, scene, line, goalCard } from '../js/goal.js';

test('a goal is one to four pictures, by name or as a drawing', () => {
  assert.equal(cards('star').length, 1);
  assert.match(cards(['star'])[0], /^<svg/);
  assert.equal(cards(['<svg></svg>'])[0], '<svg></svg>');
  assert.equal(cards(['eye', 'star', 'check', 'paw', 'duck']).length, 4);
  assert.deepEqual(cards([null, '', 3]), []);
});

test('a game that gives no pictures gets no card', () => {
  assert.equal(goalCard(null, []), null);
});

test('drawings are safe under the content security policy', () => {
  const art = line(['star', 'duck', 'star'], 1) + scene(120, '<path d="M0 0"/>');
  assert.ok(!art.includes('style='));
  assert.match(art, /stroke-dasharray/);
});
