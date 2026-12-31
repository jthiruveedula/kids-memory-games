import { test } from 'node:test';
import assert from 'node:assert/strict';
import seek, { WORLDS, PHRASES, askFor, describe, fitsAll, glyph } from '../js/games/seek.js';
import { creatureKey, creatureName, newCreature, traits, PARTS } from '../js/creature.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => seek.make(level, seeded(seed * 100 + level));
const LEVELS = Array.from({ length: seek.top + 3 }, (_, i) => i);

test('seek: every level and seed verifies, survives JSON, repeats by seed and varies', () => {
  for (const level of LEVELS) {
    const kinds = new Set(), worlds = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.deepEqual(build(level, seed), p);
      assert.equal(seek.verify(p, level), true, `level ${level} seed ${seed}`);
      assert.equal(p.friends.filter(f => fitsAll(f, p.clues)).length, p.clues.length ? 1 : p.friends.length);
      kinds.add(JSON.stringify([p.friends.map(creatureKey), p.target, p.clues]));
      worlds.add(p.world);
    }
    assert.ok(kinds.size >= 12, `level ${level}: ${kinds.size}`);
    assert.equal(worlds.size, WORLDS.length);
  }
});

test('seek: friends and clues grow with the level', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const baby = build(0, seed);
    assert.ok(baby.friends.length <= 3 && !baby.clues.length);
    assert.equal(new Set(baby.friends.map(f => f.colour)).size, baby.friends.length);
    assert.equal(build(3, seed).clues[0].trait, 'wings');
    assert.ok(build(6, seed).clues.every(c => !c.not));
    assert.equal(build(8, seed).clues.filter(c => c.not).length, 1);
    const top = build(12, seed);
    assert.ok(top.friends.length === 6 && top.clues.length === 3 && top.clues.some(c => c.not));
  }
});

test('seek: verify rejects broken puzzles', () => {
  const p = build(6, 3);
  const goal = p.friends[p.target], other = p.target ? 0 : 1;
  const two = p.friends.map((f, i) => i === other ? { ...goal, colour: (goal.colour + 1) % 6, name: f.name } : f);
  assert.throws(() => seek.verify({ ...p, friends: two }, 6));
  assert.throws(() => seek.verify({ ...p, target: other }, 6), /point at one/);
  assert.throws(() => seek.verify({ ...p, target: 9 }, 6), /target/);
  assert.throws(() => seek.verify({ ...p, clues: p.clues.slice(1) }, 6), /number of clues/);
  assert.throws(() => seek.verify({ ...p, world: 'sea' }, 6), /world/);
  // A clue every friend but the wanted one already fails makes the other one spare.
  const c = p.clues[0];
  const lone = p.friends.map((f, i) => i === p.target || traits(f)[c.trait] !== c.value ? f : { ...f, [c.trait]: (PARTS[c.trait].indexOf(c.value) + 1) % PARTS[c.trait].length });
  assert.throws(() => seek.verify({ ...p, friends: lone }, 6));
});

test('seek: stalk eyes are two eyes, so a "two eyes" clue never has a second answer', () => {
  const seen = f => ({ ...traits(f), eyes: traits(f).eyes === 'stalks' ? 'two' : traits(f).eyes });
  let asked = 0;
  for (let level = 5; level <= seek.top; level++) {
    for (let seed = 1; seed <= 1000; seed++) {
      const p = build(level, seed);
      const two = p.clues.find(c => c.trait === 'eyes' && c.value === 'two');
      if (!two) continue;
      asked++;
      const fits = p.friends.filter(f => p.clues.every(c => (seen(f)[c.trait] === c.value) !== c.not));
      assert.deepEqual(fits, [p.friends[p.target]], `level ${level} seed ${seed}`);
    }
  }
  assert.ok(asked > 100);
  const two = { trait: 'eyes', value: 'two', not: false };
  const stalks = { ...newCreature(seeded(5)), eyes: PARTS.eyes.indexOf('stalks') };
  assert.ok(fitsAll(stalks, [two]) && !fitsAll(stalks, [{ ...two, not: true }]));
  // A stalk-eyed twin of the wanted friend is a second right answer.
  let seed = 1, p = build(6, seed);
  while (!p.clues.some(c => c.trait === 'eyes' && c.value === 'two')) p = build(6, ++seed);
  const goal = p.friends[p.target], other = p.target ? 0 : 1;
  const friends = p.friends.map((f, i) => i === other ? { ...goal, eyes: stalks.eyes, name: f.name } : f);
  assert.throws(() => seek.verify({ ...p, friends }, 6), /point at one/);
});

test('seek: the ask stays short and every clue has words and a picture', () => {
  const all = Object.entries(PHRASES).flatMap(([trait, words]) => Object.keys(words).map(value => ({ trait, value, not: false })));
  for (const clue of all) for (const not of [false, true]) assert.match(glyph({ ...clue, not }), /^<svg .*class="f-/);
  for (let level = 0; level <= seek.top; level++) {
    for (let seed = 1; seed <= 400; seed++) assert.ok(askFor(build(level, seed).clues).length <= 60);
  }
  assert.equal(askFor([]), 'Find this friend.');
  assert.equal(askFor([{ trait: 'top', value: 'horns', not: false }]), 'Find the friend with horns.');
  assert.equal(askFor([{ trait: 'legs', value: 'six', not: false }, { trait: 'wings', value: 'bug', not: false }]), 'Find: six legs and bug wings.');
  assert.equal(askFor([{ trait: 'top', value: 'horns', not: false }, { trait: 'pattern', value: 'spots', not: true }]), 'Find: horns, and no spots.');
  const c = newCreature(seeded(5));
  assert.ok(describe(c).startsWith(`${creatureName(c)}, ${traits(c).colour} ${traits(c).body}`));
});

test('seek: the map picture is a bush with eyes', () => {
  for (const markup of [seek.art(), seek.scene()]) {
    assert.match(markup, /^<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">/);
    for (const [, name] of markup.matchAll(/<circle class="([^"]+)"/g)) assert.ok(['f-moss', 'f-leaf', 'f-foam', 'f-ink'].includes(name));
  }
});
