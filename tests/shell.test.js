import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextBeat } from '../js/views/island.js';
import { allowed, beat, beats } from '../js/today.js';
import { learned } from '../js/views/grownups.js';

test('the story goes to the first place not yet visited, then rests', () => {
  assert.equal(nextBeat([false, false, false]), 0);
  assert.equal(nextBeat([true, false, true]), 1);
  assert.equal(nextBeat([true, true, true]), -1);
});

test('today\'s story is kept per child and starts afresh each day', () => {
  const m = new Map();
  const disk = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  beat('ann', 9, 1, disk);
  assert.deepEqual([...beats('ann', 9, disk)], [false, true, false]);
  assert.ok(!beats('ann', 10, disk).some(Boolean));
  assert.ok(!beats('bo', 9, disk).some(Boolean));
});

test('games for four and up stay shut for the youngest and before an age is known', () => {
  for (const id of ['bottles', 'bridge', 'crab', 'moth']) {
    for (const size of [null, undefined, 'two', 'three']) assert.equal(allowed(size)(id), false, `${id} ${size}`);
    assert.equal(allowed('big')(id), true, id);
  }
  assert.equal(allowed(null)('frogs'), true);
});

test('grown-ups lists sort words and sums into known and practising', () => {
  const lists = learned({
    'read:sun': { box: 3 }, 'read:cat': { box: 1 }, 'spell:frog': { box: 0 },
    'word:boat': { box: 4 }, 'sum:3+4': { box: 2 }, 'shell:shell1': { box: 4 },
  });
  assert.deepEqual(lists, [
    { title: 'Words read', known: ['sun'], practising: ['cat'] },
    { title: 'Words spelled', known: [], practising: ['frog'] },
    { title: 'Words from earlier play', known: ['boat'], practising: [] },
    { title: 'Sums', known: [], practising: ['3 + 4'] },
  ]);
});
