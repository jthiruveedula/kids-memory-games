// Birthdays, collections, voices and the endless adventure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../js/engine/store.js';
import { ageOf, apply, bandOf, blank, score } from '../js/engine/keeper.js';
import { pickVoice } from '../js/engine/audio.js';
import { pile, shellWords } from '../js/hoard.js';
import { adventure, beat, bloom, chapterOf, STOPS } from '../js/today.js';
import { GAMES, PLAYS } from '../js/games/index.js';

const disk = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, get length() { return m.size; }, key: i => [...m.keys()][i] ?? null };
};
const yearsAgo = n => { const d = new Date(); return `${d.getFullYear() - n}-01-01`; };

test('age comes from the birthday, to the day', () => {
  assert.equal(ageOf('2020-06-15', new Date(2026, 5, 14)), 5);
  assert.equal(ageOf('2020-06-15', new Date(2026, 5, 15)), 6);
  assert.deepEqual([2, 3, 5, 7, 10, 11].map(n => bandOf(`${2026 - n}-01-01`, new Date(2026, 5, 1))), ['two', 'three', 'little', 'middle', 'big', 'teen']);
  for (const bad of ['', null, 'soon', '2999-01-01']) assert.equal(bandOf(bad, new Date(2026, 5, 1)), null);
});

test('a birthday moves a child up on the next visit and takes nothing away', () => {
  const d = disk(), s = new Store(d);
  s.create({ name: 'Bo', avatar: undefined, size: 'three', born: yearsAgo(6), fixed: true });
  assert.equal(s.state.size, 'three', 'a parent may hold the group');
  assert.equal(new Store(d).state.size, 'three');
  s.edit({ name: 'Bo', avatar: s.profile.avatar, size: 'three', fixed: false });
  assert.equal(s.state.size, 'middle');
  assert.equal(new Store(d).state.size, 'middle');
  s.edit({ name: 'Bo', avatar: s.profile.avatar, size: 'middle', born: '', fixed: false });
  assert.ok(!new Store(d).profile.born, 'a birthday can be cleared');
});

test('shells only grow, one for each finished round', () => {
  let s = blank('two');
  assert.equal(score(s), 0);
  assert.deepEqual(pile(234), { moon: 2, star: 3, shell: 4 });
  assert.equal(shellWords(1), '1 shell');
  const round = more => { s = apply(structuredClone(s), { k: 'round', t: 1.8e12, g: 'shells', s: 0, ...more }); return score(s); };
  assert.equal(round({}), 1);
  assert.equal(round({ s: 5 }), 2, 'a round full of misses still brings a shell');
  assert.equal(round({ s: 1, h: 1 }), 3, 'so does a round with help');
  assert.equal(round({ s: 4, q: 1 }), 3, 'leaving early adds nothing and takes nothing away');
});

test('narration finds a voice, whatever the device has', () => {
  const v = (lang, localService, name = 'x') => ({ lang, localService, name });
  assert.equal(pickVoice([]), null);
  assert.equal(pickVoice([v('fr-FR', true)]), null);
  assert.equal(pickVoice([v('en-GB', false)]).lang, 'en-GB');
  assert.equal(pickVoice([v('en-US', false), v('en-AU', true)]).lang, 'en-AU');
});

test('the adventure has no last stop', () => {
  const store = disk();
  for (let c = 0; c < 6; c++) {
    assert.equal(chapterOf('a', 9, store), c);
    for (let n = 0; n < STOPS; n++) beat('a', 9, n, store, c);
  }
  for (const size of ['two', 'three', 'little', 'middle', 'big', 'teen']) {
    let last = [];
    for (let c = 0; c < 8; c++) {
      const ids = adventure(9, size, GAMES, PLAYS, c).map(g => g.id);
      assert.equal(new Set(ids).size, STOPS, `${size} chapter ${c}`);
      assert.notDeepEqual(ids, last);
      last = ids;
    }
    assert.ok(bloom('shells', size, GAMES, PLAYS, [], Math.random));
  }
});
