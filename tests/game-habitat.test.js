import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import habitat, { advise, finished, meets, pairSvg, settle, single, thingSvg, THINGS, WORLDS } from '../js/games/habitat.js';
import { seeded } from '../js/engine/random.js';

const make = (level, seed) => habitat.make(level, seeded(seed * 100 + level));
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('every level verifies, survives JSON and varies; every world turns up', () => {
  const worlds = new Set();
  for (let level = 0; level <= habitat.top; level++) {
    const seen = new Set();
    for (let seed = 0; seed < 500; seed++) {
      const p = make(level, seed);
      assert.equal(habitat.verify(p, level), true);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      seen.add(JSON.stringify([p.plots, p.friends.map(f => f.likes)]));
      worlds.add(p.world);
    }
    assert.ok(seen.size >= (level ? 7 : 2), `level ${level}: ${seen.size}`);
  }
  assert.deepEqual([...worlds].sort(), [...WORLDS].sort());
});

test('the same seed gives the same puzzle', () => {
  for (let level = 0; level <= habitat.top; level++) assert.deepEqual(make(level, 3), make(level, 3));
});

test('levels hold the stated grid, friends and wishes', () => {
  const table = [[3, 3], [3, 6, 2], [3, 6, 3], [3, 6, 4], [3, 9, 2], [3, 9, 3], [3, 9, 4], [4, 12, 3], [4, 12, 3], [4, 12, 4], [4, 12, 4]];
  table.forEach(([cols, plots, friends], level) => {
    const p = make(level, 1);
    assert.deepEqual([p.cols, p.plots], [cols, plots]);
    assert.equal(p.friends.length, friends ?? p.things.length);
    assert.equal(p.friends.filter(f => f.likes[0].away).length, level < 7 ? 0 : level === 7 ? 1 : 2);
    const wishes = p.friends.reduce((n, f) => n + ['near', 'near2', 'away'].filter(k => f.likes[0][k]).length, 0);
    assert.equal(wishes, [0, 0, 0, 0, 2, 3, 4, 4, 6, 7, 8][level]);
  });
});

test('verify rejects broken puzzles', () => {
  const broken = (level, change, why) => {
    const p = make(level, 2);
    change(p);
    assert.throws(() => habitat.verify(p, level), why);
  };
  broken(5, p => { p.plan = p.plan.map(() => null); }, /^Error: habitat: the plan/);
  broken(5, p => { p.plan.pop(); }, /habitat: broken plan/);
  broken(3, p => { p.friends.pop(); }, /habitat: wrong number of friends/);
  broken(2, p => { p.friends[1].likes = [{ ...p.friends[0].likes[0] }]; }, /habitat: two friends like the same thing/);
  broken(1, p => { p.world = 'sea'; }, /habitat: unknown world/);
  broken(4, p => { p.friends[0].likes[0].near = 'kite'; }, /habitat: like of a thing/);
});

test('meets looks up, down, left and right only, and honours away', () => {
  const plan = [null, null, 'water', 'plant', null, null];
  assert.equal(meets(plan, 3, 2, { thing: 'water', near: 'plant' }), false, 'row ends do not wrap');
  assert.equal(meets(['water', 'plant', null], 3, 0, { thing: 'water', near: 'plant' }), true);
  assert.equal(meets(['water', null, null, 'plant'], 3, 0, { thing: 'water', near: 'plant' }), true);
  assert.equal(meets(['water', null, null, null, 'plant'], 3, 0, { thing: 'water', near: 'plant' }), false, 'no diagonals');
  assert.equal(meets(['rock', 'lamp'], 3, 0, { thing: 'rock', away: 'lamp' }), false);
  assert.equal(meets(['rock', null, 'lamp'], 3, 0, { thing: 'rock', away: 'lamp' }), true);
});

test('settle keeps homes, gives one friend a plot and lets as many in as can', () => {
  const friend = like => ({ likes: [like] });
  const board = ['water', 'plant', null, null, null, 'water'];
  const two = [friend({ thing: 'water' }), friend({ thing: 'water', near: 'plant' })];
  assert.deepEqual(settle(board, 3, two), [5, 0], 'nobody is squeezed out');
  assert.deepEqual(settle(['water', null, null], 3, two), [0, null], 'one plot, one friend');
  assert.deepEqual(settle(board, 3, two, [0, null]), [0, null], 'a home is kept');
  assert.deepEqual(settle(['water', null, null], 3, [two[1]]), [null]);
  assert.deepEqual(settle(['water', null, null], 3, [two[1]], [], true), [0], 'when loose the thing is enough');
  assert.deepEqual(settle(['water', null, 'water', 'plant', null, null], 3, [two[1]], [], true), [0], 'then wishes');
  assert.deepEqual(settle(['water', null, null], 3, [two[1]], [0]), [0], 'a friend stays while its thing is there');
  assert.deepEqual(settle([null, null, null], 3, [two[1]], [0]), [null]);
});

// Play by doing only what the hints say, from an empty home or from a muddle.
function follow(level, seed, muddle) {
  const { cols, plots, things, friends } = make(level, seed);
  const rng = seeded(seed), board = Array(plots).fill(null);
  let homes = friends.map(() => null);
  for (let k = 0; k < muddle; k++) {
    const p = Math.floor(rng() * plots), t = things[Math.floor(rng() * things.length)];
    if (!board[p] && !(single(level) && board.includes(t))) board[p] = t;
  }
  if (!level) homes = settle(board, cols, friends, homes);
  for (let turn = 0; turn < 80; turn++) {
    const next = advise(board, cols, friends, homes, level);
    if (next.move === 'done') return assert.ok(finished(board, cols, friends, homes));
    if (next.move === 'moon') homes = settle(board, cols, friends, homes, level >= 7);
    else if (next.move === 'lift') {
      assert.ok(board[next.plot]);
      board[next.plot] = null;
      homes = homes.map(h => (h === next.plot ? null : h));
    } else {
      assert.equal(board[next.plot], null, `level ${level} seed ${seed}: the plot is taken`);
      assert.ok(things.includes(next.thing));
      if (single(level)) assert.ok(!board.includes(next.thing), 'only one of each');
      board[next.plot] = next.thing;
    }
    // The youngest have no evening: a friend comes as soon as its thing is out.
    if (!level) homes = settle(board, cols, friends, homes);
  }
  assert.fail(`level ${level} seed ${seed} muddle ${muddle}: the hints go round`);
}

test('following the hints finishes every level, even from a muddle', () => {
  for (let level = 0; level <= habitat.top; level++) {
    for (let seed = 0; seed < 40; seed++) {
      follow(level, seed, 0);
      follow(level, seed, 12);
    }
  }
});

test('from level 7, dropping things anywhere rarely finishes', () => {
  for (let level = 7; level <= habitat.top; level++) {
    let lucky = 0;
    for (let seed = 0; seed < 500; seed++) {
      const { cols, friends } = make(level, seed), rng = seeded(seed + 9);
      const board = [...THINGS, null, null, null, null, null, null];
      for (let i = board.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [board[i], board[j]] = [board[j], board[i]];
      }
      if (finished(board, cols, friends, settle(board, cols, friends, [], true))) lucky++;
    }
    assert.ok(lucky < 25, `level ${level}: ${lucky} of 500`);
  }
});

test('pictures are clean markup drawn with art classes', () => {
  const known = new Set([...read('../css/art.css').matchAll(/\.([fs]-[a-z]+)/g)].map(m => m[1]).concat('art'));
  for (const markup of [habitat.art(), habitat.scene(), pairSvg('water', 'log'), pairSvg('rock', 'lamp', true), ...THINGS.map(thingSvg)]) {
    assert.ok(markup.startsWith('<svg '));
    assert.doesNotMatch(markup, /style=|undefined|NaN/);
    for (const [, tag, list] of markup.matchAll(/<(path|rect|circle|ellipse|svg)\b[^>]*?\bclass="([^"]*)"/g)) {
      for (const name of list.split(' ').filter(Boolean)) assert.ok(known.has(name), `${tag} .${name}`);
    }
  }
});

test('the stylesheet uses tokens only and has a still version', () => {
  const css = read('../css/games/habitat.css');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\brgb\(|\bhsl\(|oklch\(|transition:\s*all/i);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
