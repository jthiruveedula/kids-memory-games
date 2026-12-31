import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cards, scene, line, goalCard, wanted } from '../js/goal.js';
import seesaw, { tilt } from '../js/games/seesaw.js';
import { seeded } from '../js/engine/random.js';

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

test('a toddler sees one picture: the last one that is not a symbol', () => {
  assert.deepEqual(wanted(['paw', 'right', 'star', 'check']), ['star']);
  assert.deepEqual(wanted(['eye', 'paw', 'check', 'right', 'down', 'left', 'up']), []);
  assert.deepEqual(wanted('<svg></svg>'), ['<svg></svg>']);
  assert.deepEqual(wanted([null, '', 3]), []);
  assert.deepEqual(wanted(['eye', 'duck', 'owl', 'paw', 'star', 'check']), ['star']); // past the four-picture cap
});

test('the youngest seesaw: three sizes that always come to rest flat', () => {
  for (let s = 1; s <= 200; s++) {
    const p = seesaw.make(0, seeded(s));
    assert.equal(seesaw.verify(p, 0), true);
    const ends = { first: 0, other: 0 };
    for (const w of p.hefts) ends[w === 3 ? 'first' : 'other'] += w;
    assert.equal(tilt(ends.first, ends.other), 0);
    assert.throws(() => seesaw.verify({ ...p, hefts: [1, 1, 3] }, 0));
    assert.throws(() => seesaw.verify({ ...p, riders: ['owl', 'owl', 'lion'] }, 0));
  }
});
