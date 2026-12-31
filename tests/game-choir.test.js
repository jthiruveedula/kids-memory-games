import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import choir, { DEGREES, VOICE, SLOW, QUICK, singersFor, stonesFor } from '../js/games/choir.js';
import { PARTS, newCreature } from '../js/creature.js';
import { Scope } from '../js/engine/scope.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => choir.make(level, seeded(seed * 100 + level));

// Just enough DOM to mount the game and tap it.
class El {
  constructor() {
    this.attrs = {}; this.children = []; this.on = {}; this.offsetWidth = 1; this.innerHTML = ''; this.textContent = '';
    this.set = new Set();
    this.classList = { add: (...c) => c.forEach(x => this.set.add(x)), remove: (...c) => c.forEach(x => this.set.delete(x)), contains: c => this.set.has(c) };
    this.style = { setProperty() {} };
  }
  set className(v) { this.set.clear(); v.split(' ').filter(Boolean).forEach(c => this.set.add(c)); }
  setAttribute(k, v) { this.attrs[k] = v; if (k === 'type') this.type = v; }
  append(...kids) { this.children.push(...kids); }
  replaceChildren(...kids) { this.children = kids; }
  addEventListener(type, fn) { this.on[type] = fn; }
  removeEventListener(type) { delete this.on[type]; }
  all() { return this.children.flatMap(c => (c instanceof El ? [c, ...c.all()] : [])); }
  text() { return [this.attrs['aria-label'] ?? '', this.textContent, ...this.children.map(c => (c instanceof El ? c.text() : String(c)))].join(' '); }
}
globalThis.document = { createElement: () => new El() };

function open(level, seed = 3, extra = {}) {
  const stage = new El(), scope = new Scope(), calls = [], said = [], log = { won: 0, hint: null };
  const audio = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]) });
  const ctx = {
    stage, scope, audio, level, baby: level === 0,
    tell: t => said.push(t), guide: fn => { log.hint = fn; }, win: () => { log.won++; },
    slip: () => assert.fail('nothing here is wrong'), mark: () => assert.fail('nothing here is scored'), ...extra,
  };
  const puzzle = build(level, seed);
  choir.mount(ctx, puzzle);
  const some = cls => stage.all().filter(e => e.set.has(cls));
  const tap = el => el.on.click({});
  const notes = () => calls.filter(c => c[0] === 'note');
  return { stage, scope, puzzle, calls, said, log, some, tap, notes, singers: some('singer'), stones: some('stone'), drums: some('drum') };
}
const clock = fn => () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try { fn(ms => mock.timers.tick(ms)); } finally { mock.timers.reset(); }
};

test('fields, pictures and words', () => {
  assert.deepEqual([choir.id, choir.free, choir.top, choir.family], ['choir', true, 9, 'wild']);
  assert.ok(!('voice' in choir) && !('css' in choir));
  for (const f of ['title', 'place', 'skill', 'tip', 'close', 'ask']) assert.doesNotMatch(choir[f], /[0-9]/);
  for (const picture of [choir.art(), choir.scene()]) {
    assert.match(picture, /<svg/);
    assert.doesNotMatch(picture, /<text|style=|undefined|NaN/);
  }
});

test('every level and seed verifies, survives JSON and varies', () => {
  for (let level = 0; level <= choir.top; level++) {
    const rounds = new Set();
    for (let seed = 1; seed <= 300; seed++) {
      const p = build(level, seed), copy = JSON.parse(JSON.stringify(p));
      assert.deepEqual(copy, p);
      assert.equal(choir.verify(copy, level), true);
      assert.equal(p.singers.length, singersFor(level));
      assert.equal(p.stones, stonesFor(level));
      rounds.add(JSON.stringify(p));
    }
    assert.ok(rounds.size >= 20, `level ${level}`);
  }
  assert.deepEqual([0, 1, 4, 7].map(stonesFor), [0, 4, 8, 16]);
  assert.deepEqual(DEGREES, { 3: [0, 2, 4], 4: [0, 2, 3, 5] });
  assert.deepEqual(Object.keys(VOICE), PARTS.body);
});

test('broken puzzles throw', () => {
  const spoil = (level, change) => {
    const p = build(level, 5);
    change(p);
    assert.throws(() => choir.verify(p, level));
  };
  spoil(1, p => { p.world = 'beach'; });
  spoil(1, p => { p.singers.pop(); });
  spoil(1, p => { p.stones = 8; });
  spoil(7, p => { p.rows = 0; });
  spoil(1, p => { p.singers[1].c.body = p.singers[0].c.body; });
  spoil(1, p => { p.singers[0].c.body = 9; });
  spoil(1, p => { p.singers[0].degree = 1; });
  spoil(1, p => { p.singers[1].size = p.singers[0].size; });
  spoil(1, p => { p.call = [0]; });
  spoil(1, p => { p.call = [0, 4]; });
  spoil(7, p => { p.call = [0, 1]; });
});

test('nothing sounds or waits before a tap; the board matches the level', clock(() => {
  for (const [level, singers, stones, drums, buttons] of [[0, 3, 0, 0, 1], [1, 4, 4, 0, 3], [4, 4, 8, 0, 3], [7, 4, 16, 4, 3]]) {
    const g = open(level);
    assert.deepEqual([g.singers.length, g.stones.length, g.drums.length, g.some('btn').length], [singers, stones, drums, buttons]);
    assert.equal(g.notes().length, 0);
    assert.equal(g.scope.size, singers + stones + drums + buttons, 'only the click listeners');
    assert.ok(g.some('done')[0].set.has('unseen'));
    assert.doesNotMatch(g.stage.text() + g.said.join(' '), /[0-9]|undefined|NaN/);
    g.scope.dispose();
  }
}));

test('a tap shows the mouth, the ring and a note on that singer\'s instrument', clock(tick => {
  const g = open(1);
  g.tap(g.singers[0]);
  const s = g.puzzle.singers[0];
  assert.deepEqual(g.calls.slice(-3), [['use', VOICE[PARTS.body[s.c.body]]], ['note', s.degree, 0.45], ['use', 'choir']]);
  assert.ok(g.singers[0].set.has('sing'));
  assert.equal(g.singers[0].attrs['aria-pressed'], 'true');
  assert.match(g.singers[0].children[0].innerHTML, /class="m-sing"/);
  assert.ok(g.singers[0].all().some(e => e.set.has('ring')));
  assert.ok(!g.some('done')[0].set.has('unseen'));
  tick(500);
  assert.ok(!g.singers[0].set.has('sing'));
}));

test('stones fill, empty, swap; Play sings only filled ones and can be stopped', clock(tick => {
  const g = open(1), [play] = g.some('play');
  g.tap(g.stones[0]);
  assert.equal(g.said.at(-1), 'First tap a singer.');
  g.tap(play);
  assert.equal(g.said.at(-1), 'Put a singer on a stone first.');
  g.tap(g.singers[0]);
  g.tap(g.stones[1]);
  assert.ok(g.stones[1].set.has('full'));
  g.tap(g.stones[1]);
  assert.ok(!g.stones[1].set.has('full'));
  g.tap(g.stones[1]);
  g.tap(g.singers[2]);
  g.tap(g.stones[3]);
  tick(1000);
  const before = g.notes().length;
  g.tap(play);
  assert.equal(play.attrs['aria-label'], 'Stop');
  assert.equal(g.log.hint, null);
  for (let i = 0; i < 4; i++) tick(SLOW);
  assert.deepEqual(g.notes().slice(before).map(c => c[1]), [g.puzzle.singers[0].degree, g.puzzle.singers[2].degree]);
  assert.equal(play.attrs['aria-label'], 'Play');
  assert.ok(g.log.hint);
  g.tap(play);
  tick(SLOW);
  g.tap(play);
  const stopped = g.notes().length;
  for (let i = 0; i < 5; i++) tick(SLOW);
  assert.equal(g.notes().length, stopped);
  assert.equal(g.some('lit').length, 0);
}));

test('a change of speed is heard from the next note on', clock(tick => {
  const g = open(7), [play] = g.some('play'), [speed] = g.some('speed');
  g.tap(g.singers[0]);
  for (const k of [0, 1, 2, 3]) g.tap(g.stones[k]);
  tick(1000);
  const before = g.notes().length;
  g.tap(play);
  g.tap(speed);
  tick(SLOW);
  assert.equal(g.notes().length, before + 2);
  tick(QUICK);
  assert.equal(g.notes().length, before + 3);
  g.tap(speed);
  tick(QUICK);
  tick(QUICK);
  assert.equal(g.notes().length, before + 4, 'slow again');
}));

test('Sing after me: any taps, as many as were sung, and nothing is compared', clock(tick => {
  const g = open(2), [call] = g.some('call');
  for (let go = 0; go < 2; go++) {
    g.tap(call);
    for (let i = 0; i < g.puzzle.call.length; i++) tick(SLOW);
    assert.equal(g.said.at(-1), 'Your turn.');
    for (let i = 0; i < g.puzzle.call.length; i++) g.tap(g.singers[3]);
    assert.equal(g.said.at(-1), 'Lovely singing!');
    assert.ok(g.singers.every(s => s.set.has('proud')));
    tick(2000);
    assert.ok(g.singers.every(s => !s.set.has('proud')));
  }
}));

test('drums cycle; from level seven Play goes round twice at either speed', clock(tick => {
  const g = open(7), [play] = g.some('play'), [speed] = g.some('speed');
  g.tap(g.drums[0]);
  assert.equal(g.drums[0].attrs['aria-label'], 'Beat one, big drum');
  assert.deepEqual(g.calls.slice(-3), [['use', 'physics'], ['note', 0, 0.2], ['use', 'choir']]);
  g.tap(g.drums[1]);
  g.tap(g.drums[1]);
  assert.equal(g.drums[1].attrs['aria-label'], 'Beat two, little drum');
  assert.deepEqual(g.calls.slice(-3), [['use', 'crab'], ['note', 5, 0.2], ['use', 'choir']]);
  g.tap(g.singers[0]);
  g.tap(g.stones[15]);
  g.tap(speed);
  assert.equal(speed.attrs['aria-label'], 'Speed: quick');
  const before = g.notes().length;
  g.tap(play);
  for (let i = 0; i < 32; i++) tick(QUICK);
  // Two times round: the singer once each, both beetles on every group of four.
  assert.equal(g.notes().length - before, 2 + 2 * 4 * 2);
  assert.equal(play.attrs['aria-label'], 'Play');
}));

test('Done wins once and leaves no timer, even in the middle of a tune', clock(tick => {
  const g = open(7), [done] = g.some('done'), [play] = g.some('play');
  g.tap(g.singers[1]);
  g.tap(g.stones[0]);
  g.tap(play);
  g.tap(done);
  g.tap(done);
  assert.equal(g.log.won, 1);
  assert.equal(g.scope.size, g.some('singer').length + g.stones.length + g.drums.length + g.some('btn').length, 'only the click listeners stay');
  const notes = g.notes().length;
  tick(60000);
  assert.equal(g.notes().length, notes);
}));

test('the child\'s own creature takes the second place', clock(() => {
  const own = newCreature(seeded(9));
  const g = open(1, 3, { creature: own });
  g.tap(g.singers[1]);
  assert.deepEqual(g.calls.slice(-3), [['use', VOICE[PARTS.body[own.body]]], ['note', g.puzzle.singers[1].degree, 0.45], ['use', 'choir']]);
  assert.ok(g.singers[1].attrs['aria-label'].includes(PARTS.body[own.body]));
}));

test('the stylesheet uses shared colours and easings and rests when asked', () => {
  const css = readFileSync(new URL('../css/games/choir.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb|oklch|cubic-bezier|transition|gradient/i);
  assert.match(css, /prefers-reduced-motion/);
});
