import test from 'node:test';
import assert from 'node:assert/strict';
import { keyFor, MOST, nameOf, roomFor } from '../coloring/js/signs.js';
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

test('a small part is signed only once it is close enough', () => {
  assert.equal(roomFor(20, 0.4, 1, 18), false);
  assert.equal(roomFor(20, 0.4, 3, 18), true);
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
