import { test } from 'node:test';
import assert from 'node:assert/strict';
import basket from '../js/games/basket.js';
import picnic from '../js/games/picnic.js';
import same from '../js/games/same.js';
import roll from '../js/games/roll.js';
import steps from '../js/games/steps.js';
import { seeded, sample } from '../js/engine/random.js';

const GAMES = [basket, picnic, same, roll, steps];
const build = (game, level, seed) => {
  const rng = seeded(seed * 100 + level);
  return game.make(level, rng, (pool, n) => sample(rng, pool, n));
};
const each = (game, fn) => {
  for (const level of [0, 1]) for (let seed = 1; seed <= 300; seed++) fn(build(game, level, seed), level, seed);
};

// Just enough DOM to mount a game and tap it.
class El {
  constructor() {
    this.attrs = {}; this.children = []; this.on = {}; this.disabled = false; this.offsetWidth = 1;
    const set = new Set();
    this.set = set;
    this.classList = { add: (...c) => c.forEach(x => set.add(x)), remove: (...c) => c.forEach(x => set.delete(x)), contains: c => set.has(c) };
    this.style = { setProperty() {} };
  }
  set className(v) { this.set.clear(); v.split(' ').forEach(c => this.set.add(c)); }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...kids) { this.children.push(...kids); }
  replaceChildren(...kids) { this.children = kids; }
  get firstElementChild() { return this.children[0]; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 10, height: 10, bottom: 10 }; }
  buttons() { return this.children.flatMap(c => c instanceof El ? [...(c.type === 'button' ? [c] : []), ...c.buttons()] : []); }
  text() { return [this.attrs['aria-label'] ?? '', ...this.children.map(c => c instanceof El ? c.text() : String(c))].join(' '); }
}
globalThis.document = { createElement: tag => { const el = new El(); if (tag === 'button') el.type = 'button'; return el; } };
const tick = () => new Promise(r => setImmediate(r));

async function play(game, puzzle, level) {
  const stage = new El(), said = [], timers = [];
  const log = { won: 0, slips: 0, taps: 0, hint: null };
  const scope = {
    on: (el, ev, fn) => { el.on[ev] = fn; },
    after: (ms, fn) => timers.push(fn),
    wait: () => Promise.resolve(),
  };
  const ctx = {
    stage, scope, level, baby: level === 0, first: true, rng: seeded(1),
    audio: new Proxy({}, { get: () => () => {} }),
    tell: t => said.push(t), guide: fn => { log.hint = fn; }, good() {}, mark() {}, helped() {},
    slip: () => { log.slips++; }, win: () => { log.won++; },
  };
  game.mount(ctx, puzzle);
  const flush = async () => { do { await tick(); while (timers.length) timers.shift()(); await tick(); } while (timers.length); };
  for (let turn = 0; turn < 8 && !log.won; turn++) {
    await flush();
    log.hint?.(1); log.hint?.(2); log.hint?.(3);
    // The third hint marks the answer: tapping it must always move the game on.
    const open = stage.buttons().filter(b => !b.disabled);
    const target = open.find(b => b.classList.contains('glow')) ?? open[0];
    assert.ok(target, `${game.id}: nothing to tap`);
    said.push(stage.text());
    target.on.click({});
    log.taps++;
    await flush();
  }
  return { ...log, said };
}

const clean = (game, text) => assert.doesNotMatch(text, /[0-9+=?]{2}|[0-9+=]|undefined|NaN/, `${game.id}: ${text}`);

for (const game of GAMES) {
  test(`${game.id}: fields, pictures and words`, () => {
    assert.equal(game.top, 1);
    assert.equal(game.voice, 'maths');
    assert.equal(game.paper, 'maths');
    for (const f of ['title', 'place', 'skill', 'tip', 'close', 'ask']) clean(game, game[f]);
    for (const pic of [game.art(), game.scene()]) {
      assert.match(pic, /<svg/);
      assert.doesNotMatch(pic, /<text|style=|undefined|NaN/);
    }
  });

  test(`${game.id}: both levels and every seed verify and survive JSON`, () => {
    each(game, (p, level) => {
      const copy = JSON.parse(JSON.stringify(p));
      assert.deepEqual(copy, p);
      assert.equal(game.verify(copy, level), true);
    });
  });

  test(`${game.id}: plays to one win in at most five taps, with no digits`, async () => {
    for (const level of [0, 1]) for (let seed = 1; seed <= 40; seed++) {
      const out = await play(game, build(game, level, seed), level);
      assert.equal(out.won, 1);
      assert.equal(out.slips, 0);
      assert.ok(out.taps <= 5);
      out.said.forEach(t => clean(game, t));
    }
  });
}

test('item caps and ratios', () => {
  each(basket, (p, level) => assert.ok(p.want <= (level ? 3 : 2) && p.supply <= 4));
  each(picnic, (p, level) => {
    const [a, b] = [...p.piles].sort((x, y) => x - y);
    assert.ok(b >= 2 * a && b <= 5, 'never a close pair');
    if (!level) assert.deepEqual([a, b], [1, 3]);
  });
  each(same, (p, level) => { assert.equal(p.choices.length, 2); if (!level) assert.equal(p.type, 'same'); });
  each(roll, (p, level) => {
    assert.ok(p.groups[0] + p.groups[1] <= 3);
    assert.equal(p.choices === null, level === 0);
  });
  each(steps, (p, level) => assert.equal(p.tray.length, level ? 3 : 2));
});

test('content gate: 40 seeds give 20 or more different rounds, and no round repeats the one before', () => {
  const pick = (pool, n) => pool.slice(0, n);
  for (const game of GAMES) {
    const seen = new Set();
    for (let seed = 1; seed <= 40; seed++) seen.add(JSON.stringify(game.make(0, seeded(seed), pick)));
    assert.ok(seen.size >= 20, `${game.id}: ${seen.size} different rounds`);
    for (const level of [0, 1]) for (let seed = 1; seed <= 40; seed++) {
      const rng = seeded(seed);
      let last = '';
      for (let turn = 0; turn < 12; turn++) {
        const next = JSON.stringify(game.make(level, rng, pick));
        assert.notEqual(next, last, `${game.id}: repeated at seed ${seed}`);
        last = next;
      }
    }
  }
});

test('verify rejects broken puzzles', () => {
  assert.throws(() => basket.verify({ want: 3, supply: 3 }, 0), /basket:/);
  assert.throws(() => picnic.verify({ food: 'apple', piles: [2, 3], lay: 0 }, 1), /picnic:/);
  assert.throws(() => same.verify({ type: 'kind', target: 'lion', answer: 'owl', choices: ['owl', 'apple'] }, 0), /same:/);
  assert.throws(() => roll.verify({ groups: [1, 1], choices: [2, 3] }, 1), /roll:/);
  assert.throws(() => steps.verify({ tray: ['big', 'small'], order: ['middle'] }, 0), /steps:/);
});
