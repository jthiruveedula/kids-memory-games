import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLOURS, MOODS, PARTS, cleanCreature, creatureArt, creatureKey, creatureName, creatureSvg, newCreature, stageFor, traits } from '../js/creature.js';
import { Store } from '../js/engine/store.js';
import { seeded } from '../js/engine/random.js';

const css = readFileSync(new URL('../css/art.css', import.meta.url), 'utf8');
const drawn = new Set([...css.matchAll(/\.([fs]-[a-z]+)/g)].map(m => m[1]));
const disk = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), m };
};

function sound(markup, label) {
  assert.ok(!/NaN|undefined|null|Infinity|style=|url\(|\sid=|clip-?path/i.test(markup), label);
  for (const [, list] of markup.matchAll(/class="([^"]*)"/g)) {
    for (const name of list.split(' ').filter(Boolean)) assert.ok(drawn.has(name) || /^(critter(-[a-z]+)?|art|critter-pic)$/.test(name), `${label}: ${name}`);
  }
}

test('new creatures are in range, two-coloured and nearly all different', () => {
  const rng = seeded(1), keys = new Set();
  for (let n = 0; n < 2000; n++) {
    const c = newCreature(rng);
    assert.deepEqual(cleanCreature(JSON.parse(JSON.stringify(c))), c);
    for (const [part, list] of Object.entries(PARTS)) assert.ok(c[part] >= 0 && c[part] < list.length, part);
    assert.notEqual(c.accent, c.colour);
    keys.add(creatureKey(c));
  }
  assert.ok(keys.size > 1500, `${keys.size} looks`);
  assert.deepEqual(newCreature(seeded(5)), newCreature(seeded(5)));
});

test('every part, mood and stage draws cleanly', () => {
  const base = newCreature(seeded(3));
  for (const [part, list] of Object.entries({ ...PARTS, colour: COLOURS, accent: COLOURS })) {
    list.forEach((_, v) => {
      for (const mood of MOODS) {
        for (const stage of [0, 1, 2]) sound(creatureSvg({ ...base, [part]: v }, { mood, stage, live: stage === 1 }), `${part} ${v} ${mood} ${stage}`);
      }
    });
  }
  const rng = seeded(9);
  for (let n = 0; n < 500; n++) sound(creatureArt(newCreature(rng)), `creature ${n}`);
  assert.ok(creatureArt(base, { live: true }).includes('critter-live'));
  assert.ok(!creatureArt(base).includes('critter-live'));
  assert.equal(Object.keys(traits(base)).length, 9);
});

test('junk is cleaned, never thrown', () => {
  for (const junk of [undefined, null, 7, 'x', [], {}, { body: 99, eyes: -1, name: 1e9, colour: 'red' }]) {
    const c = cleanCreature(junk);
    assert.equal(c.v, 1);
    sound(creatureSvg(junk), String(junk));
    assert.equal(typeof creatureName(junk), 'string');
  }
});

test('the key follows the looks only, and every name is its own', () => {
  const c = cleanCreature({ body: 2, colour: 1, accent: 4 });
  assert.equal(creatureKey({ ...c, name: 200 }), creatureKey(c));
  assert.equal(creatureKey({ ...c, accent: 5 }), creatureKey(c), 'an unseen second colour makes no new look');
  assert.notEqual(creatureKey({ ...c, pattern: 1, accent: 5 }), creatureKey({ ...c, pattern: 1 }));
  assert.equal(new Set(Array.from({ length: 256 }, (_, name) => creatureName({ name }))).size, 256);
});

test('shells grow a creature in three steps', () => {
  assert.deepEqual([0, 9, 10, 49, 50, 5000].map(stageFor), [0, 0, 1, 1, 2, 2]);
});

test('the nest is kept with the child, at most eight, through edits, reloads and backup codes', () => {
  const d = disk(), a = new Store(d), rng = seeded(4);
  a.create({ name: 'Explorer', avatar: 'cat', size: 'little' });
  assert.deepEqual(a.profile.nest, []);
  assert.ok(!d.m.values().some(v => v.includes('"nest"')), 'no nest before the first egg');
  const many = Array.from({ length: 11 }, () => newCreature(rng));
  a.setNest(many);
  assert.deepEqual(a.profile.nest, many.slice(0, 8));
  // The first child a grown-up adds takes over the stand-in, friends and all.
  a.create({ name: 'Ada', avatar: 'frog', size: 'middle' });
  assert.equal(a.profiles.length, 1);
  assert.deepEqual(a.profile.nest, many.slice(0, 8));
  a.edit({ name: 'Bo', size: 'big' });
  assert.deepEqual(a.profile.nest, many.slice(0, 8));
  const b = new Store(d);
  assert.deepEqual(b.profile.nest, many.slice(0, 8));
  const c = new Store(disk());
  assert.ok(c.importCode(b.exportCode()));
  assert.deepEqual(c.profile.nest, many.slice(0, 8));
});

test('two children keep separate nests but never hatch the same looks', () => {
  const s = new Store(disk()), rng = seeded(8), [one, two] = [newCreature(rng), newCreature(rng)];
  s.create({ name: 'Ada', avatar: 'frog', size: 'middle' });
  s.setNest([one]);
  s.create({ name: 'Bo', avatar: 'duck', size: 'little' });
  assert.deepEqual(s.profile.nest, []);
  s.setNest([two, null, 'x']);
  assert.deepEqual(s.profile.nest, [two]);
  assert.deepEqual(s.nestKeys(), new Set([creatureKey(one), creatureKey(two)]));
});
