import { test } from 'node:test';
import assert from 'node:assert/strict';
import bikes, { KINDS, MOVES, planFor, cardsFor, expand, nextAction, routes, greedy, power, stars } from '../js/games/bikes.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => bikes.make(level, seeded(seed * 100 + level));
const needs = p => p.track.map(k => KINDS[k].move);

test('every level and seed verifies, survives JSON and can be finished', () => {
  for (let level = 0; level <= bikes.top; level++) {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(bikes.verify(p, level), true);
      if (p.mode === 'plan') {
        // Following the helper one step at a time lays a full ride within the cards given.
        const cards = [];
        for (let a, i = 0; (a = nextAction(p, cards)) !== 'go'; i++) {
          assert.ok(i < 30 && a !== 'undo', `stuck at ${level}/${seed}`);
          if (a === 'again') cards.at(-1).n++;
          else cards.push({ m: a, n: 1 });
        }
        assert.ok(cards.length <= p.cards && cards.every(c => c.n <= p.max));
        assert.deepEqual(expand(cards), needs(p));
      }
      if (p.mode === 'energy') {
        const good = routes(p);
        assert.equal(good.length, 1);
        assert.ok(power(p, good[0]) >= 0);
        assert.ok(stars(p, good[0]) >= p.need);
        for (const habit of [greedy(p), greedy(p, true)]) assert.ok(power(p, habit) < 0 || stars(p, habit) < p.need);
      }
      seen.add(JSON.stringify(p));
    }
    assert.ok(seen.size >= (level < 3 ? 5 : 30), `level ${level}: ${seen.size} different rides`);
  }
});

test('levels climb: moves, stretches, cards and forks', () => {
  assert.deepEqual([1, 2, 3, 4].map(l => build(l, 3).moves.length), [1, 1, 2, 3]);
  assert.ok([5, 6, 7, 8].every(l => build(l, 3).mode === 'plan'));
  assert.deepEqual([5, 6, 7, 8].map(l => build(l, 3).track.length), [5, 7, 8, 12]);
  assert.deepEqual([7, 8].map(l => build(l, 3).max), [2, 3]);
  assert.deepEqual([9, 10].map(l => build(l, 3).forks.length), [3, 4]);
  assert.equal(planFor(10).forks, 4);
  assert.equal(Object.keys(MOVES).length, 4);
  assert.equal(cardsFor(['hop', 'hop', 'hop', 'hop'], 3).length, 2);
});

test('the helper asks for undo after a wrong card or a wasted one', () => {
  const p = { mode: 'plan', track: ['log', 'log', 'hill'], cards: 2, max: 2 };
  assert.equal(nextAction(p, []), 'hop');
  assert.equal(nextAction(p, [{ m: 'low', n: 1 }]), 'undo');
  assert.equal(nextAction(p, [{ m: 'hop', n: 1 }]), 'again');
  assert.equal(nextAction(p, [{ m: 'hop', n: 1 }, { m: 'hop', n: 1 }]), 'undo');
});

/* Just enough of a DOM to mount a ride and tap through it. */
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.on = {}; this.names = new Set(); this.style = { setProperty() {} }; }
  get classList() { return { add: (...c) => c.forEach(x => this.names.add(x)), remove: (...c) => c.forEach(x => this.names.delete(x)), contains: c => this.names.has(c) }; }
  set className(v) { this.names = new Set(v.split(' ').filter(Boolean)); }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...k) { for (const c of k) { if (typeof c === 'object' && c.parent) c.parent.children = c.parent.children.filter(x => x !== c); if (typeof c === 'object') c.parent = this; this.children.push(c); } }
  replaceChildren(...k) { this.children = []; this.append(...k); }
  addEventListener(t, fn) { this.on[t] = fn; }
  removeEventListener() {}
  all() { return this.children.flatMap(c => (c instanceof El ? [c, ...c.all()] : [])); }
}
globalThis.document = { createElement: tag => new El(tag) };

function play(level, seed) {
  const p = build(level, seed);
  const log = { wins: 0, slips: 0, said: [] };
  const queue = [];
  let guide = null;
  const scope = { on: (t, ty, fn) => t.addEventListener(ty, fn), after: (ms, fn) => { queue.push(fn); } };
  const run = () => { while (queue.length) queue.shift()(); };
  const ctx = { stage: new El('div'), scope, level, audio: {}, tell: t => log.said.push(t), slip: () => log.slips++, good() {}, busy() {}, win: () => log.wins++, guide: fn => { guide = fn; } };
  bikes.mount(ctx, p);
  run();
  const tap = el => { el.on.click(); run(); };
  const named = label => ctx.stage.all().find(e => e.tag === 'button' && e.attrs['aria-label']?.startsWith(label));
  const follow = () => { for (let i = 0; i < 60 && !log.wins; i++) tap(guide(1)); };
  return { p, log, tap, named, follow };
}

test('following the pointer finishes every level with one win and no slips', () => {
  for (let level = 0; level <= bikes.top; level++) {
    for (let seed = 1; seed <= 30; seed++) {
      const g = play(level, seed);
      g.follow();
      assert.equal(g.log.wins, 1, `level ${level} seed ${seed}`);
      assert.equal(g.log.slips, 0);
      assert.ok(g.log.said[0].split(/(?<=\.)\s+/).every(s => s.split(' ').length <= 12), g.log.said[0]);
    }
  }
});

test('a miss gets a kind line, and the ride can still be finished', () => {
  for (const level of [1, 3, 4, 5, 7, 8, 9, 10]) {
    for (let seed = 1; seed <= 20; seed++) {
      const g = play(level, seed), { p } = g;
      if (p.mode === 'live') {
        if (p.moves.length < 2) continue;
        const first = p.track.find(k => k !== 'grass');
        g.tap(g.named(MOVES[p.moves.find(m => m !== KINDS[first].move)]));
      } else if (p.mode === 'plan') {
        const want = needs(p);
        g.tap(g.named(MOVES[want[0]]));
        g.tap(g.named(MOVES[p.moves.find(m => m !== want[1])]));
        g.tap(g.named('Go'));
      } else {
        const picks = greedy(p, seed % 2 === 0);
        picks.forEach((s, f) => g.tap(g.named(`Fork ${f + 1}, ${s ? 'bottom' : 'top'}`)));
        g.tap(g.named('Go'));
      }
      assert.equal(g.log.slips, 1, `level ${level} seed ${seed}`);
      assert.ok(!/wrong|lose|lost/i.test(g.log.said.at(-1)));
      g.follow();
      assert.equal(g.log.wins, 1, `level ${level} seed ${seed}`);
    }
  }
});
