import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/engine/random.js';
import drop from '../js/games/drop.js';
import ramp from '../js/games/ramp.js';
import pond from '../js/games/pond.js';
import seesaw from '../js/games/seesaw.js';
import push from '../js/games/push.js';
import paint, { mix } from '../js/games/paint.js';

const GAMES = [drop, ramp, pond, seesaw, push, paint];

// Just enough of a DOM to mount a round and tap its buttons.
class El {
  constructor(tag = 'div') { this.tag = tag; this.children = []; this.attrs = {}; this.on = {}; this.found = {}; this.style = { setProperty() {} }; this.names = new Set(); }
  get classList() { return { add: (...c) => c.forEach(x => this.names.add(x)), remove: (...c) => c.forEach(x => this.names.delete(x)), contains: c => this.names.has(c) }; }
  set className(v) { this.names = new Set(v.split(' ')); }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...k) { this.children.push(...k); }
  replaceChildren(...k) { this.children = k; }
  addEventListener(t, fn) { this.on[t] = fn; }
  querySelector(s) { return (this.found[s] ??= new El()); }
  querySelectorAll(s) { return [this.querySelector(s)]; }
  animate() { return { cancel() {} }; }
  get offsetWidth() { return 1; }
  buttons() { return this.children.flatMap(c => c instanceof El ? [...(c.tag === 'button' ? [c] : []), ...c.buttons()] : []); }
}
globalThis.document = { createElement: tag => new El(tag) };

const flush = async () => { for (let i = 0; i < 30; i++) await null; };
function play(game, level, seed) {
  const puzzle = game.make(level, seeded(seed));
  const log = { wins: 0, slips: 0, said: [] };
  const scope = { on: (t, ty, fn) => t.addEventListener(ty, fn), wait: async () => {}, after() {}, add() {} };
  const audio = new Proxy({}, { get: () => () => {} });
  const ctx = { stage: new El(), scope, level, audio, tell: t => log.said.push(t), slip: () => log.slips++, win: () => log.wins++, guide: fn => { if (fn) [1, 2, 3].forEach(fn); } };
  game.mount(ctx, puzzle);
  const all = () => ctx.stage.buttons();
  const tap = async b => { if (!b.disabled) b.on.click?.(); await flush(); };
  return { puzzle, log, all, tap, named: n => all().find(b => b.attrs['aria-label'] === n) };
}

test('puzzles verify and are JSON-safe over many seeds', () => {
  for (const g of GAMES) for (const level of [0, 1]) for (let s = 1; s <= 300; s++) {
    const p = g.make(level, seeded(s));
    assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
    assert.equal(g.verify(p, level), true, `${g.id} ${level} ${s}`);
    assert.throws(() => g.verify({}, level));
  }
});

test('module shape, pictures and prompts', () => {
  for (const g of GAMES) {
    for (const k of ['id', 'title', 'place', 'skill', 'tip', 'close', 'ask']) assert.ok(g[k], `${g.id}.${k}`);
    const colour = g.id === 'paint';
    assert.equal(g.voice, colour ? 'colour' : 'physics');
    assert.equal(g.paper, g.voice);
    assert.equal(g.top, colour ? 0 : 1);
    assert.equal(Boolean(g.free), g.id === 'pond' || colour);
    for (const svg of [g.art(), g.scene()]) {
      assert.match(svg, /^<svg /);
      assert.doesNotMatch(svg, /style=|<text|undefined|NaN/);
    }
    for (const level of [0, 1]) for (const t of play(g, level, 3).log.said) {
      assert.ok(t.length <= 60, t);
      assert.doesNotMatch(t, /\d|wrong|gravity|float|sink|balance|force/i);
    }
  }
});

test('every scored round can be finished, and wins once', async () => {
  for (let s = 1; s <= 25; s++) for (const level of [0, 1]) {
    const d = play(drop, level, s);
    for (let i = 0; i < 8; i++) await d.tap(d.all()[0]);
    assert.equal(d.log.wins, 1);

    const r = play(ramp, level, s);
    if (level) await r.tap(r.named('Low ramp'));
    assert.equal(r.log.slips, level);
    await r.tap(r.named('High ramp'));
    assert.equal(r.log.wins, 1);

    const w = play(seesaw, level, s);
    if (level) {
      await w.tap(w.all().find(b => b.attrs['aria-label'].startsWith('Two')));
      assert.deepEqual([w.log.slips, w.log.wins], [1, 0]);
      await w.tap(w.all().find(b => b.attrs['aria-label'].startsWith('One')));
    } else for (const b of w.all()) await w.tap(b);
    assert.equal(w.log.wins, 1);

    const p = play(push, level, s);
    await p.tap(p.named('Little push'));
    if (!p.log.wins) await p.tap(p.named('Little push'));
    assert.deepEqual([p.log.wins, p.log.slips], [1, 0]);
    const q = play(push, level, s);
    await q.tap(q.named('Big push'));
    assert.equal(q.log.slips, q.puzzle.target === 1 ? 1 : 0);
    if (!q.log.wins) await q.tap(q.named('Little push'));
    assert.equal(q.log.wins, 1);
  }
});

test('sandboxes never slip and only the done button ends them', async () => {
  for (const g of [pond, paint]) {
    const t = play(g, 0, 7);
    for (let i = 0; i < 12; i++) { const list = t.all().filter(b => b.attrs['aria-label'] !== 'All done'); await t.tap(list[i % list.length]); }
    assert.deepEqual([t.log.wins, t.log.slips], [0, 0]);
    await t.tap(t.named('All done'));
    assert.equal(t.log.wins, 1);
  }
});

test('two taps mix, and the name is said', async () => {
  assert.equal(mix('yellow', 'red'), 'orange');
  assert.equal(mix('yellow', 'blue'), 'green');
  assert.equal(mix('blue', 'red'), 'purple');
  const t = play(paint, 0, 1);
  const [a, b] = t.puzzle.pairs[0];
  await t.tap(t.named(a));
  await t.tap(t.named(b));
  assert.equal(t.log.said.at(-1).toLowerCase(), `${mix(a, b)}!`);
});

test('css uses tokens only and no forbidden motion', () => {
  for (const f of ['physics', 'colour']) {
    const css = readFileSync(new URL(`../css/games/${f}.css`, import.meta.url), 'utf8');
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb|oklch|cubic-bezier|transition|gradient/i);
    assert.match(css, /prefers-reduced-motion/);
  }
});

test('every round is composed from the seed: many different rounds, no immediate repeat', () => {
  for (const game of [drop, ramp, pond, seesaw, push, paint]) {
    const rounds = Array.from({ length: 40 }, (_, seed) => JSON.stringify(game.make(0, seeded(seed + 1))));
    assert.ok(new Set(rounds).size >= 20, `${game.id}: ${new Set(rounds).size} distinct`);
    rounds.slice(1).forEach((round, i) => assert.notEqual(round, rounds[i], `${game.id} repeats at seed ${i + 2}`));
  }
});
