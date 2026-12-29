import { test } from 'node:test';
import assert from 'node:assert/strict';
import basket, { amountFor, express, value, text, say } from '../js/games/basket.js';
import picnic from '../js/games/picnic.js';
import same from '../js/games/same.js';
import pond, { FLOATS, SINKS } from '../js/games/pond.js';
import steps from '../js/games/steps.js';
import { seeded, sample } from '../js/engine/random.js';

const GAMES = [basket, picnic, same, steps];
GAMES.forEach(g => assert.ok(g.top >= 9 && g.top <= 10));
const build = (game, level, seed) => {
  const rng = seeded(seed * 100 + level);
  return game.make(level, rng, (pool, n) => sample(rng, pool, n));
};
const each = (game, fn, to = 2) => {
  for (let level = 0; level <= to; level++) for (let seed = 1; seed <= 300; seed++) fn(build(game, level, seed), level, seed);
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
    tell: t => said.push(t), guide: fn => { log.hint = fn; }, good() {}, mark() {},
    slip: () => { log.slips++; }, win: () => { log.won++; },
  };
  game.mount(ctx, puzzle);
  const flush = async () => { do { await tick(); while (timers.length) timers.shift()(); await tick(); } while (timers.length); };
  for (let turn = 0; turn < 40 && !log.won; turn++) {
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
    assert.ok(game.top >= 9 && game.top <= 10);
    assert.equal(game.family, 'maths');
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
    }, game.top);
  });

  test(`${game.id}: plays to one win in at most five taps, with no digits`, async () => {
    for (let level = 0; level <= 2; level++) for (let seed = 1; seed <= 40; seed++) {
      const out = await play(game, build(game, level, seed), level);
      assert.equal(out.won, 1);
      assert.equal(out.slips, 0);
      assert.ok(out.taps <= 5);
      out.said.forEach(t => clean(game, t));
    }
  });
}

test('item caps and ratios', () => {
  each(basket, (p, level) => assert.ok(p.want <= (level ? 3 : 2) && p.supply <= level + 3));
  each(picnic, (p, level) => {
    const [a, b] = [...p.piles].sort((x, y) => x - y);
    assert.ok(b >= 2 * a && b <= 3, 'never a close pair, never more than three');
    if (!level) assert.deepEqual([a, b], [1, 3]);
  });
  each(same, (p, level) => { assert.equal(p.choices.length, level < 2 ? 2 : 3); if (!level) assert.equal(p.type, 'same'); });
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
  assert.throws(() => steps.verify({ tray: ['big', 'small'], order: ['middle'] }, 0), /steps:/);
});

test('pool: 12 different puzzles at level 0, 30 above', () => {
  for (const game of [basket, picnic, same, steps]) for (let level = 0; level <= game.top; level++) {
    const seen = new Set();
    for (let seed = 1; seed <= 400; seed++) seen.add(JSON.stringify(build(game, level, seed)));
    assert.ok(seen.size >= (level ? 30 : 12), `${game.id} ${level}: ${seen.size}`);
  }
});

test('basket: a spare apple is handed back and an early tick is only a try again', () => {
  const mount = (level, want) => {
    const stage = new El(), said = [], log = { won: 0, slips: 0 };
    const scope = { on: (el, ev, fn) => { el.on[ev] = fn; }, after() {}, wait: () => Promise.resolve() };
    basket.mount({ stage, scope, level, audio: new Proxy({}, { get: () => () => {} }), tell: t => said.push(t), guide() {},
      slip: () => log.slips++, win: () => log.won++ }, { food: 'apple', want, supply: level + 3, lift: [0, 0, 0, 0, 0] });
    const all = stage.buttons();
    return { log, said, apples: all.filter(b => b.attrs['aria-label'] === 'apple'), tick: all.find(b => b.attrs['aria-label'] === 'That is enough') };
  };
  for (const level of [1, 2]) {
    const t = mount(level, 1);
    t.tick.on.click({});
    assert.equal(t.log.slips, 1);
    t.apples[0].on.click({});
    t.apples[1].on.click({});
    assert.ok(!t.apples[1].classList.contains('gone'));
    assert.match(t.said.at(-1), /back/);
    assert.equal(t.log.won, 0);
  }
  assert.equal(mount(0, 1).tick, undefined);
});

test('pond: endless free play, seeded, 12 layouts at level 0 and 30 above', () => {
  assert.equal(pond.free, true);
  assert.equal(pond.family, 'physics');
  assert.match(pond.skill, /no end/i);
  for (const level of [0, 1]) {
    const seen = new Set();
    for (let seed = 1; seed <= 400; seed++) {
      const p = pond.make(level, seeded(seed), () => []);
      assert.equal(pond.verify(p, level), true);
      assert.equal(p.things.length, level ? 3 : 2);
      assert.ok(p.things.some(t => t.floats && FLOATS.includes(t.name)) && p.things.some(t => !t.floats && SINKS.includes(t.name)));
      seen.add(JSON.stringify(p));
    }
    assert.ok(seen.size >= (level ? 30 : 12), `${level}: ${seen.size}`);
  }
  assert.throws(() => pond.verify({ things: [] }, 0));
});

test('pond: from level 1 a thing may be guessed first, and every landing is named', async () => {
  const puzzle = pond.make(1, seeded(3));
  const said = [], felt = [];
  const stage = new El();
  const scope = { on: (el, ev, fn) => { el.on[ev] = fn; }, after() {}, wait: () => Promise.resolve() };
  const ctx = { stage, scope, level: 1, audio: new Proxy({}, { get: () => () => {} }), tell: t => said.push(t), guide() {}, win() {}, thud: k => felt.push(k) };
  globalThis.document.createElement = tag => { const el = new El(); el.querySelector = () => el; el.animate = () => {}; if (tag === 'button') el.type = 'button'; return el; };
  pond.mount(ctx, puzzle);
  const named = n => stage.buttons().find(b => b.attrs['aria-label'] === n);
  const [first, second] = puzzle.things;
  named(first.name).on.click({});
  assert.match(said.at(-1), /Float or sink/);
  named(first.floats ? 'It floats' : 'It sinks').on.click({});
  await tick(); await tick();
  assert.match(said.at(-1), /You guessed it/);
  named(second.name).on.click({});
  named(second.name).on.click({});
  await tick(); await tick();
  assert.match(said.at(-1), second.floats ? /floats\. It is light/ : /sinks\. It is heavy/);
  assert.ok(felt.includes('splash'));
});

// Levels 3 to 9: every round has one right answer, checked here with its own arithmetic.
const work = ({ f, a, b, c }) => ({ n: () => a, add: () => a + b, sub: () => a - b, bond: () => b - a, times: () => a * b,
  two: () => a * b + c, part: () => c * a / b, pct: () => a * b / 100, unk: () => (c - b) / a, ratio: () => a * c / b })[f]();
const LIMIT = [0, 0, 0, 20, 20, 100, 100, 130, 130, 130];
const UP = [3, 4, 5, 6, 7, 8, 9];

test('sums: whole, exact and in range for every level', () => {
  for (const level of UP) for (let seed = 1; seed <= 3000; seed++) {
    const rng = seeded(seed), want = amountFor(level, rng), e = express(rng, level, want);
    assert.equal(work(e), want, JSON.stringify(e));
    assert.equal(value(e), want);
    assert.ok(Number.isInteger(want) && want >= 2 && want <= LIMIT[level]);
    assert.doesNotMatch(`${text(e)} ${say(e)}`, /undefined|NaN/);
  }
});

test('levels 3 to 9 play to one win with no slips, and never repeat a choice', async () => {
  for (const game of GAMES) for (const level of UP) for (let seed = 1; seed <= 40; seed++) {
    const p = build(game, level, seed);
    if (game === picnic) assert.notEqual(work(p.piles[0]), work(p.piles[1]));
    if (game === same) {
      const all = p.choices.map(work);
      assert.equal(new Set(all).size, 3);
      assert.equal(all.filter(n => n === work(p.target)).length, 1);
    }
    if (game === steps) {
      assert.equal(new Set(p.tray).size, 4);
      p.seq.forEach((n, i) => i && assert.equal(n, p.seq[i - 1] * p.mul + p.add + p.grow * (i - 1)));
      if (level === 7) assert.ok(Math.min(...p.seq) < 0 && Math.max(...p.seq) > 0);
    }
    const out = await play(game, p, level);
    assert.equal(out.won, 1, `${game.id} ${level} ${seed}`);
    assert.equal(out.slips, 0);
    out.said.forEach(t => assert.doesNotMatch(t, /undefined|NaN|object Object/));
  }
});
