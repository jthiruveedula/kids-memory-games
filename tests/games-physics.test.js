import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seeded } from '../js/engine/random.js';
import drop, { bounces, FALL_MS, landing } from '../js/games/drop.js';
import ramp, { course } from '../js/games/ramp.js';
import roll from '../js/games/roll.js';
import seesaw, { tilt } from '../js/games/seesaw.js';
import push, { STEP } from '../js/games/push.js';

const GAMES = [drop, ramp, roll, seesaw, push];
const levels = g => Array.from({ length: g.top + 1 }, (_, i) => i);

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
  getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
  get firstElementChild() { return this.children[0]; }
  buttons() { return this.children.flatMap(c => c instanceof El ? [...(c.tag === 'button' ? [c] : []), ...c.buttons()] : []); }
}
globalThis.document = { createElement: tag => new El(tag) };

const flush = async () => { for (let i = 0; i < 30; i++) await null; };
function play(game, level, seed) {
  const puzzle = game.make(level, seeded(seed));
  const busy = [];
  const log = { wins: 0, slips: 0, said: [] };
  const scope = { on: (t, ty, fn) => t.addEventListener(ty, fn), wait: async () => {}, after() {}, add() {} };
  const audio = new Proxy({}, { get: () => () => {} });
  const ctx = { stage: new El(), scope, level, audio, tell: t => log.said.push(t), slip: () => log.slips++, win: () => log.wins++, guide: fn => { log.hint = fn; }, good: () => {}, busy: el => busy.push(el) };
  game.mount(ctx, puzzle);
  const all = () => ctx.stage.buttons();
  const tap = async b => { if (!b.disabled) b.on.click?.(); await flush(); };
  return { puzzle, log, busy, ctx, all, tap, named: n => all().find(b => b.attrs['aria-label'] === n) };
}

test('puzzles verify, are JSON-safe and vary enough', () => {
  for (const g of GAMES) for (const level of levels(g)) {
    const seen = new Set();
    for (let s = 1; s <= 300; s++) {
      const p = g.make(level, seeded(s));
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(g.verify(p, level), true, `${g.id} ${level} ${s}`);
      seen.add(JSON.stringify(p));
    }
    assert.ok(seen.size >= (level ? 30 : 12), `${g.id} ${level}: ${seen.size}`);
    assert.throws(() => g.verify({}, level));
  }
});

test('module shape, pictures and prompts', () => {
  for (const g of GAMES) {
    for (const k of ['id', 'title', 'place', 'skill', 'tip', 'close', 'ask']) assert.ok(g[k], `${g.id}.${k}`);
    assert.equal(g.voice, g.id === 'roll' ? 'maths' : 'physics');
    assert.equal(g.family, g.voice);
    assert.equal(g.paper, g.voice);
    assert.ok(g === drop ? g.top === 9 : g.top === 10);
    for (const svg of [g.art(), g.scene()]) {
      assert.match(svg, /^<svg /);
      assert.doesNotMatch(svg, /style=|<text|undefined|NaN/);
    }
    for (const level of levels(g)) {
      const t = play(g, level, 3);
      [1, 2, 3].forEach(n => t.log.hint?.(n));
      for (const said of t.log.said) {
        assert.ok(said.length <= 60, said);
        assert.doesNotMatch(said, /wrong|gravity|force/i);
        if (level <= 2) assert.doesNotMatch(said, /\d/); // older children read numerals
      }
    }
  }
});

test('the first hint shows the gesture; only later ones give the answer', () => {
  for (const [g, level] of [[ramp, 1], [push, 0], [seesaw, 1], [roll, 1]]) {
    const t = play(g, level, 2);
    assert.ok(!t.log.hint(1)?.answer, g.id);
  }
});

test('a steeper ramp is faster and rolls further, and the ball turns with the distance', () => {
  for (const hgt of [180, 240, 400]) {
    const [flat, mid, steep] = ['flat', 'mid', 'steep'].map(k => course(k, hgt));
    assert.ok(steep.speed > mid.speed && mid.speed > flat.speed);
    assert.ok(steep.end[0] > mid.end[0] && mid.end[0] > flat.end[0]);
    for (const c of [flat, mid, steep]) {
      const dist = Math.hypot(c.foot[0] - c.top[0], c.foot[1] - c.top[1]) + c.end[0] - c.foot[0];
      assert.ok(Math.abs(c.turns[1] - dist * 180 / (Math.PI * 22)) <= 2);
      assert.ok(c.top[0] >= 22 && c.top[1] >= 22 && c.ms >= 600);
    }
  }
});

test('both ramps are right some of the time', () => {
  const goals = new Set(Array.from({ length: 20 }, (_, i) => ramp.make(1, seeded(i + 1)).goal));
  assert.deepEqual([...goals].sort(), ['flat', 'steep']);
});

test('things fall slowly enough and bounce as gravity would', () => {
  assert.ok(FALL_MS.boat >= 1800 && FALL_MS.boat <= 2200 && FALL_MS.ball >= 900 && FALL_MS.ball <= 1200);
  const { offsets, hits } = bounces(140, [30, 8]);
  const gaps = [hits[0], hits[1] - hits[0], hits[2] - hits[1]];
  assert.ok(gaps[0] > gaps[1] && gaps[1] > gaps[2]);
  assert.equal(offsets.at(-1), 1);
});

test('the seesaw tips about six degrees a friend', () => {
  assert.deepEqual([tilt(1, 1), tilt(0, 1), tilt(2, 0), tilt(0, 9)], [0, 6, -12, 18]);
  assert.deepEqual(STEP, { gentle: 1, big: 2 });
});

test('every round can be finished, and wins once', async () => {
  for (let s = 1; s <= 25; s++) for (const level of [0, 1, 2]) {
    if (level <= 1) {
      const d = play(drop, level, s);
      for (let i = 0; i < 8; i++) await d.tap(d.all()[0]);
      assert.equal(d.log.wins, 1);
    }

    const r = play(ramp, level, s);
    const names = { flat: 'Low ramp', mid: 'Middle ramp', steep: 'High ramp' };
    for (const kind of r.puzzle.lanes.filter(k => k !== r.puzzle.goal)) await r.tap(r.named(names[kind]));
    assert.deepEqual([r.log.slips, r.log.wins], [level, 0]);
    await r.tap(r.named(names[r.puzzle.goal]));
    assert.equal(r.log.wins, 1);

    const w = play(seesaw, level, s);
    const word = ['', 'One', 'Two', 'Three'];
    if (level) {
      const need = w.puzzle.start * (w.puzzle.heavy ? 2 : 1) - w.puzzle.have;
      const good = w.all().find(b => b.attrs['aria-label'].startsWith(word[need]));
      await w.tap(w.all().find(b => b !== good));
      assert.deepEqual([w.log.slips, w.log.wins], [1, 0]);
      await w.tap(good);
    } else for (const b of w.all()) { await w.tap(b); await w.tap(b); }
    assert.equal(w.log.wins, 1);

    const p = play(push, level, s);
    for (let i = 0; i < 8 && !p.log.wins; i++) await p.tap(p.log.hint(2).el);
    assert.deepEqual([p.log.wins, p.log.slips], [1, 0]);

    const m = play(roll, level, s);
    for (const hill of m.all()) { await m.tap(hill); await m.tap(hill); }
    if (level) {
      assert.equal(m.all().length, level + 1);
      await m.tap(m.log.hint(2).el);
    }
    assert.equal(m.log.wins, 1);
  }
});

test('the upper levels of drop, ramp and push are solved by following the hint', async () => {
  for (const [g, first] of [[drop, 2], [ramp, 3], [push, 0]]) {
    for (let level = first; level <= g.top; level++) for (let s = 1; s <= 40; s++) {
      const p = play(g, level, s);
      for (let i = 0; i < 10 && !p.log.wins; i++) {
        assert.equal(typeof p.log.hint, 'function', `${g.id} ${level} ${s} stuck after ${i}: ${p.log.said.at(-1)}`);
        await p.tap(p.log.hint(2).el);
      }
      assert.deepEqual([p.log.wins, p.log.slips], [1, 0], `${g.id} ${level} ${s}`);
    }
  }
});

test('a wrong guess in an upper drop round is shown and kept, never won', async () => {
  for (const level of [5, 6, 7, 8, 9]) for (let s = 1; s <= 20; s++) {
    const d = play(drop, level, s);
    const right = d.log.hint(2).el;
    await d.tap(d.all().find(b => b !== right));
    assert.deepEqual([d.log.wins, d.log.slips], [0, 1], `${level} ${s}`);
  }
});

test('a push too far stays where it stopped, and the next one comes back', async () => {
  let seed = 1;
  while (push.make(0, seeded(seed)).target !== 1) seed++;
  const q = play(push, 0, seed);
  await q.tap(q.named('Big push'));
  assert.deepEqual([q.log.slips, q.log.wins], [1, 0]);
  await q.tap(q.named('Little push'));
  assert.equal(q.log.wins, 1);
});

test('css uses tokens only and no forbidden motion', () => {
  for (const f of ['physics']) {
    const css = readFileSync(new URL(`../css/games/${f}.css`, import.meta.url), 'utf8');
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb|oklch|cubic-bezier|transition|gradient/i);
    assert.match(css, /prefers-reduced-motion/);
  }
});

test('every round is composed from the seed: many different rounds, no immediate repeat', () => {
  for (const game of [drop, ramp, seesaw, push]) {
    const rounds = Array.from({ length: 40 }, (_, seed) => JSON.stringify(game.make(0, seeded(seed + 1))));
    assert.ok(new Set(rounds).size >= 20, `${game.id}: ${new Set(rounds).size} distinct`);
    rounds.slice(1).forEach((round, i) => assert.notEqual(round, rounds[i], `${game.id} repeats at seed ${i + 2}`));
  }
});

// Plays a round with a stand-in for ctx.thud, so what is felt can be checked.
function feel(game, level, seed) {
  const felt = [];
  const t = play(game, level, seed);
  t.ctx.thud = k => felt.push(k);
  return { ...t, felt };
}
const many = (g, level, key) => new Set(Array.from({ length: 300 }, (_, i) => key(g.make(level, seeded(i + 1)))));

test('the problem itself is sampled, not only the scenery', () => {
  assert.ok(many(drop, 1, p => p.drops.map(d => d.kind).join()).size >= 12);
  assert.ok(many(ramp, 2, p => JSON.stringify([p.goal, p.high, p.surface])).size >= 30);
  assert.ok(many(push, 2, p => `${p.spots} ${p.start} ${p.target}`).size >= 30);
  for (const level of [1, 2]) assert.ok(many(seesaw, level, p => `${p.heavy} ${p.start} ${p.have}`).size >= 6);
  assert.ok(many(roll, 2, p => p.groups.join()).size >= 8);
});

test('one heavy friend balances two light ones in some seesaw rounds', async () => {
  for (const level of [1, 2]) {
    let seed = 1;
    while (!seesaw.make(level, seeded(seed)).heavy) seed++;
    const w = feel(seesaw, level, seed);
    const need = 2 - w.puzzle.have;
    const word = ['', 'One', 'Two', 'Three'];
    await w.tap(w.all().find(b => !b.attrs['aria-label'].startsWith(word[need])));
    assert.deepEqual([w.log.slips, w.felt.length], [1, 0]);
    await w.tap(w.all().find(b => b.attrs['aria-label'].startsWith(word[need])));
    assert.deepEqual([w.log.wins, w.felt], [1, ['thud']]);
  }
});

test('a landing is felt and named; a wrong choice is not felt', async () => {
  const r = feel(ramp, 1, 3);
  const names = { flat: 'Low ramp', steep: 'High ramp' };
  await r.tap(r.named(names[r.puzzle.lanes.find(k => k !== r.puzzle.goal)]));
  assert.deepEqual(r.felt, []);
  await r.tap(r.named(names[r.puzzle.goal]));
  assert.deepEqual(r.felt, ['thud']);
  const q = feel(push, 0, 1);
  for (let i = 0; i < 8 && !q.log.wins; i++) await q.tap(q.log.hint(2).el);
  assert.deepEqual(q.felt, ['thud']);
});

test('from level 1 drop offers a guess that is never a mistake', async () => {
  assert.equal(play(drop, 0, 1).all().length, 1);
  for (let s = 1; s <= 20; s++) {
    const d = play(drop, 1, s);
    assert.equal(d.all().length, 3);
    await d.tap(d.all()[1 + s % 2]);
    assert.equal(d.log.slips, 0);
    assert.match(d.log.said.at(-1), /was first/);
    for (let i = 0; i < 4; i++) await d.tap(d.all()[0]);
    assert.equal(d.log.wins, 1);
  }
});

test('every thing on offer in drop lands on the board, right or wrong', () => {
  for (const level of [6, 7, 8, 9]) for (let s = 1; s <= 60; s++) {
    const p = drop.make(level, seeded(s));
    if (!['thing', 'spot', 'pair'].includes(p.mode)) continue;
    for (const from of p.spots ?? [p.spot]) for (const t of p.things) {
      const at = landing(from, t, p.winds);
      assert.ok(at >= 0 && at <= 6, `level ${level} seed ${s}: lands at ${at}`);
    }
  }
});

test('friends waiting on the ramp never stand on top of each other', () => {
  let seen = 0;
  for (let level = 4; level <= 10; level++) for (let s = 1; s <= 80; s++) {
    const p = ramp.make(level, seeded(s));
    if (p.mode !== 'where') continue;
    seen++;
    p.spots.forEach((spot, i) => assert.ok(!i || spot - p.spots[i - 1] > 1, `level ${level} seed ${s}: ${p.spots}`));
  }
  assert.ok(seen > 20);
});
