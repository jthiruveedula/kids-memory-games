import { test } from 'node:test';
import assert from 'node:assert/strict';
import { friends, GAP, limit, rest, resting, sit, wake } from '../js/rest.js';
import { dayOf } from '../js/today.js';

const disk = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const noon = new Date(2026, 4, 3, 12).getTime();
const auto = { perSitting: null };

test('the limit is three for the youngest, five for others, or what a grown-up chose', () => {
  assert.equal(limit(auto, 'two'), 3);
  assert.equal(limit(auto, 'three'), 3);
  assert.equal(limit(auto, 'big'), 5);
  assert.equal(limit({ perSitting: 8 }, 'two'), 8);
  assert.equal(limit({ perSitting: 0 }, 'two'), 0);
});

test('trips are counted per child and day and survive a reload', () => {
  const d = disk();
  assert.equal(sit('ann', 'frogs', noon, d), 1);
  assert.equal(sit('ann', 'moth', noon + 1000, d), 2);
  assert.equal(sit('bo', 'moth', noon, d), 1);
  assert.deepEqual(friends('ann', dayOf(new Date(noon)), d), ['frogs', 'moth']);
  assert.equal(sit('ann', 'moth', noon + 86400000, d), 1);
});

test('a long gap starts a new sitting but keeps who was visited', () => {
  const d = disk();
  sit('ann', 'frogs', noon, d);
  assert.equal(sit('ann', 'moth', noon + GAP + 1, d), 1);
  assert.equal(friends('ann', dayOf(new Date(noon)), d).length, 2);
});

test('resting lasts until a grown-up wakes, or a long gap, and never with no limit', () => {
  const d = disk();
  assert.equal(resting('ann', noon, auto, d), false);
  rest('ann', noon, d);
  assert.equal(resting('ann', noon + 1000, auto, d), true);
  assert.equal(resting('ann', noon + 1000, { perSitting: 0 }, d), false);
  assert.equal(resting('ann', noon + GAP + 1, auto, d), false);
  wake('ann', noon + 2000, d);
  assert.equal(resting('ann', noon + 3000, auto, d), false);
  assert.equal(sit('ann', 'frogs', noon + 4000, d), 1);
});

test('blocked or broken storage never stops play', () => {
  const bad = { getItem: () => '{nope', setItem: () => { throw new Error('full'); } };
  assert.equal(sit('ann', 'frogs', noon, bad), 1);
  assert.doesNotThrow(() => { rest('ann', noon, bad); wake('ann', noon, bad); });
});
