import test from 'node:test';
import assert from 'node:assert/strict';
import { Scope } from '../js/engine/scope.js';
import { seeded, int, shuffle, sample } from '../js/engine/random.js';
import * as K from '../js/engine/keeper.js';
import { Store, cleanRecord, AVATARS } from '../js/engine/store.js';
import { buzzes, fit } from '../js/engine/dom.js';
import { soften } from '../js/engine/audio.js';

const T = 20000 * K.DAY;
const round = (s, g = 'shells', t = T) => ({ k: 'round', t, g, s });
const disk = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), m };
};

test('disposing a scope releases every listener and timer, children included', async () => {
  const target = new EventTarget();
  let hits = 0;
  const scope = new Scope();
  scope.on(target, 'x', () => hits++);
  const kid = scope.child();
  kid.on(target, 'x', () => hits++);
  kid.after(5, () => (hits += 100));
  target.dispatchEvent(new Event('x'));
  assert.equal(hits, 2);
  scope.dispose();
  target.dispatchEvent(new Event('x'));
  await new Promise(r => setTimeout(r, 15));
  assert.equal(hits, 2);
  assert.ok(kid.dead);
});

test('a disposed scope never resumes work waiting on it', async () => {
  const scope = new Scope();
  let resumed = false;
  scope.wait(5).then(() => { resumed = true; });
  scope.dispose();
  await new Promise(r => setTimeout(r, 15));
  assert.equal(resumed, false);
});

test('children that finish do not pile up in the parent', () => {
  const scope = new Scope();
  const before = scope.size;
  for (let i = 0; i < 100; i++) scope.child().dispose();
  assert.equal(scope.size, before);
});

test('shuffle keeps every entry and repeats for the same seed', () => {
  const list = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(shuffle(seeded(4), list), shuffle(seeded(4), list));
  assert.deepEqual(shuffle(seeded(9), list).sort(), list);
});

test('compaction never changes what is remembered', () => {
  const rng = seeded(1);
  const journal = Array.from({ length: 700 }, (_, i) => {
    const t = T + i * 1e6, g = ['shells', 'moth'][int(rng, 0, 1)];
    return [round(int(rng, 0, 4), g, t), { k: 'trip', t, g }, { k: 'item', t, i: `word:${int(rng, 0, 9)}`, ok: rng() > 0.3 }][int(rng, 0, 2)];
  });
  const rec = { snap: K.blank('middle'), journal };
  const small = K.compact(rec);
  assert.ok(small.journal.length < 100);
  assert.deepEqual(K.fold(small.snap, small.journal), K.fold(rec.snap, rec.journal));
});

test('places fade with time, fade slower with practice, and faded ones are suggested', () => {
  const once = K.fold(K.blank(), [{ k: 'trip', t: T, g: 'shells' }]);
  const often = K.fold(K.blank(), Array.from({ length: 4 }, () => ({ k: 'trip', t: T, g: 'shells' })));
  const later = T + 4 * K.DAY;
  assert.ok(!K.isMisty(once, 'shells', T));
  assert.ok(K.isMisty(once, 'shells', later));
  assert.ok(!K.isMisty(often, 'shells', later));
  assert.equal(K.suggest(once, ['shells', 'frogs'], T), 'frogs');
  assert.equal(K.suggest(once, ['shells', 'frogs'], later), 'shells');
});

test('learning items: due first, then new, then resting', () => {
  let s = K.blank();
  s = K.apply(s, { k: 'item', t: T, i: 'word:cat', ok: true });
  s = K.apply(s, { k: 'item', t: T, i: 'word:hat', ok: false });
  assert.deepEqual(K.pickItems(s, ['cat', 'sun', 'hat'], 3, 'word:', seeded(2), T), ['hat', 'sun', 'cat']);
  assert.equal(K.pickItems(s, ['cat', 'sun', 'hat'], 1, 'word:', seeded(2), T + 2 * K.DAY).length, 1);
});

test('practice only counts as spaced when it is due again', () => {
  const ok = t => ({ k: 'item', t, i: 'word:cat', ok: true });
  const box = list => K.fold(K.blank(), list).items['word:cat'].box;
  assert.equal(box([ok(T), ok(T + 1e5), ok(T + 2e5)]), 1);
  assert.equal(box([ok(T), ok(T + 15 * 3600000)]), 2);
  assert.equal(box([{ ...ok(T), ok: false }, ok(T + 1e5)]), 1);
  assert.equal(box([ok(T), { ...ok(T + 1e5), ok: false }]), 0);
});

test('progress survives a reload and a backup code round trip', () => {
  const d = disk();
  const a = new Store(d);
  a.create({ name: 'Zoë', avatar: 'moth', size: 'big' });
  a.log({ k: 'trip', t: T, g: 'shells' });
  const b = new Store(d);
  assert.deepEqual(b.state, a.state);
  const c = new Store(disk());
  assert.ok(c.importCode(b.exportCode()));
  assert.deepEqual(c.state, a.state);
  assert.equal(c.profile.name, 'Zoë');
});

test('hostile backup codes are refused or cleaned', () => {
  const s = new Store(disk());
  for (const bad of ['', 'x', 'OONA1.', 'OONA1.%%%', 'OONA1.' + btoa('null'), 'OONA1.' + btoa('{"snap":1}')]) assert.equal(s.importCode(bad), false);
  assert.equal(s.profiles.length, 0);
  const rec = cleanRecord(JSON.parse(`{"name":"${'<img src=x>'.repeat(9)}","avatar":"../x","journal":[{"k":"trip","t":1,"g":"a b"},{"k":"zap"},null],
    "snap":{"size":"__proto__","games":{"__proto__":{"level":9},"shells":{"level":1e9,"rounds":"no","trips":-4}},"items":{},"days":{}}}`));
  assert.equal(rec.avatar, 'cat');
  assert.ok(rec.name.length <= 16);
  assert.equal(rec.snap.size, 'little');
  assert.deepEqual(rec.journal, []);
  assert.deepEqual(Object.keys(rec.snap.games), ['shells']);
  assert.deepEqual(rec.snap.games.shells, { rounds: 0, trips: 0, last: 0 });
  assert.equal({}.level, undefined);
});

test('imported times and sizes are bounded and every child has a name', () => {
  const items = Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`word:${i}`, { box: 1, due: 1e300 }]));
  const rec = cleanRecord({ name: '   ', avatar: 'cat', journal: [{ k: 'trip', t: 1e300, g: 'shells' }], snap: { ...K.blank(), items } });
  assert.equal(rec.name, 'Explorer');
  assert.ok(rec.journal[0].t <= Date.now());
  assert.equal(Object.keys(rec.snap.items).length, 2000);
  assert.ok(rec.snap.items['word:4999'].due < Date.now() + 17 * K.DAY);
});

test('full or blocked storage does not stop play', () => {
  const s = new Store({ getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('no'); } });
  s.create({ name: 'A', avatar: 'cat', size: 'little' });
  s.log({ k: 'trip', t: T, g: 'shells' });
  assert.equal(K.pieces(s.state, 'shells'), 1);
  assert.ok(s.volatile);
});

test('sample returns distinct entries', () => {
  assert.equal(new Set(sample(seeded(3), [1, 2, 3, 4, 5], 5)).size, 5);
});

const trip = { k: 'trip', t: T, g: 'shells' };
const child = name => ({ name, avatar: 'cat', size: 'little' });

test('sound starts off, and stays on only once somebody switched it on', () => {
  const d = disk();
  assert.equal(new Store(d).settings.sound, false);
  d.setItem('oona:v1', JSON.stringify({ settings: { sound: true } }));
  assert.equal(new Store(d).settings.sound, false, 'an old save only held the old default');
  new Store(d).set('sound', true);
  assert.equal(new Store(d).settings.sound, true);
});

test('two tabs keep each other\'s children and trips', () => {
  const d = disk();
  const a = new Store(d); a.create(child('Ann'));
  const b = new Store(d);
  b.log(trip); a.log(trip); b.log(trip);
  a.create(child('Bo'));
  b.set('sound', false);
  const c = new Store(d);
  assert.deepEqual(c.profiles.map(p => p.name), ['Ann', 'Bo']);
  c.select(b.current);
  assert.equal(c.state.games.shells.trips, 3);
  assert.equal(c.settings.sound, false);
});

test('a child deleted in one tab stays deleted, and the other tab keeps running', () => {
  const d = disk();
  const a = new Store(d); const ann = a.create(child('Ann')); a.create(child('Bo'));
  const b = new Store(d); b.select(ann);
  a.remove(ann);
  b.log(trip);
  assert.equal(b.state.games.shells.trips, 1);
  assert.equal(b.refresh(), true);
  assert.equal(b.profile.name, 'Bo');
  assert.equal(d.getItem(`oona:v1:${ann}`), null);
  assert.deepEqual(new Store(d).profiles.map(p => p.name), ['Bo']);
});

test('a child whose record cannot be read is kept in the list, not dropped', () => {
  const d = disk();
  const a = new Store(d); const ann = a.create(child('Ann')); a.create(child('Bo'));
  const good = d.getItem(`oona:v1:${ann}`);
  d.setItem(`oona:v1:${ann}`, '{broken');
  const b = new Store(d);
  b.create(child('Cy'));
  d.setItem(`oona:v1:${ann}`, good);
  assert.deepEqual(new Store(d).profiles.map(p => p.name).sort(), ['Ann', 'Bo', 'Cy']);
});

test('a damaged save or list entry never stops the game from starting', () => {
  const d = disk();
  const a = new Store(d); const ann = a.create(child('Ann')); a.create(child('Bo'));
  const bad = JSON.stringify({ name: { toString: 1, valueOf: 1 }, snap: {}, journal: [{ t: 1, k: 'round', g: { toString: 1, valueOf: 1 } }] });
  d.setItem(`oona:v1:${ann}`, bad);
  const index = JSON.parse(d.getItem('oona:v1'));
  d.setItem('oona:v1', JSON.stringify({ ...index, ids: [...index.ids, { toString: 1, valueOf: 1 }] }));
  assert.deepEqual(new Store(d).profiles.map(p => p.name), ['Bo']);
  assert.equal(d.getItem(`oona:v1:${ann}`), bad, 'the damaged save is left where it was');
});

test('a full disk still shows the children already saved', () => {
  const d = disk();
  const a = new Store(d); a.create(child('Ann')); a.log(trip);
  const s = new Store({ getItem: k => d.getItem(k), removeItem: k => d.removeItem(k), setItem() { throw new Error('full'); } });
  assert.equal(s.profile.name, 'Ann');
  assert.ok(s.volatile);
  s.log(trip); s.log(trip);
  assert.equal(s.state.games.shells.trips, 3);
});

test('children with the same name are numbered', () => {
  const s = new Store(disk());
  for (let i = 0; i < 3; i++) s.create(child('Explorer'));
  assert.deepEqual(s.profiles.map(p => p.name), ['Explorer', 'Explorer 2', 'Explorer 3']);
});

test('how a round went is never kept, not even from an old save or a backup code', () => {
  const s = new Store(disk());
  s.create(child('Ann'));
  s.log(round(7)); s.log({ ...round(0), h: 1 }); s.log(trip);
  assert.deepEqual(s.state.games.shells, { rounds: 2, trips: 1, last: T });
  const old = { level: 7, streak: 2, rough: 1, day: 3, clean: 4, rounds: 9, trips: 2, last: T };
  const rec = cleanRecord({ name: 'A', avatar: 'cat', journal: [round(5)], snap: { ...K.blank('two'), games: { shells: old } } });
  assert.deepEqual(rec.snap.games.shells, { rounds: 9, trips: 2, last: T });
  assert.deepEqual(rec.journal, [{ k: 'round', t: T, g: 'shells' }]);
});

test('pieces keep coming with every trip and never reach an end', () => {
  const many = K.fold(K.blank(), Array.from({ length: 40 }, () => trip));
  assert.equal(K.pieces(many, 'shells'), 40);
});

test('colour mixing is not offered at two and three', () => {
  assert.ok(!K.TODDLER.has('paint'));
});

test('a young child and the quiet setting survive a reload and a backup code', () => {
  const d = disk();
  const a = new Store(d);
  a.create({ name: 'A', avatar: 'cat', size: 'two' });
  a.log({ ...round(0), h: 1 });
  assert.equal(a.settings.quiet, false);
  a.set('quiet', true);
  const b = new Store(d);
  assert.equal(b.settings.quiet, true);
  assert.equal(b.state.size, 'two');
  const c = new Store(disk());
  assert.ok(c.importCode(b.exportCode()));
  assert.deepEqual(c.state, a.state);
});

test('every listed picture can be chosen', () => {
  assert.equal(new Set(AVATARS).size, 8);
  const s = new Store(disk());
  for (const avatar of AVATARS) {
    s.create({ name: avatar, avatar, size: 'little' });
    assert.equal(s.profile.avatar, avatar);
  }
});

test('editing a child keeps what was found; a new age changes nothing but the age', () => {
  const d = disk();
  const s = new Store(d);
  s.create(child('Ann'));
  s.log(round(0)); s.log(round(0)); s.log(trip);
  s.edit({ name: 'Bea', avatar: 'duck' });
  assert.deepEqual([s.profile.name, s.profile.avatar, s.state.games.shells.rounds], ['Bea', 'duck', 2]);
  s.edit({ size: 'two' });
  const g = new Store(d).state.games.shells;
  assert.deepEqual([g.trips, g.rounds], [1, 2]);
  assert.equal(new Store(d).state.size, 'two');
});

test('fitted cells are never smaller than 44 pixels', () => {
  const real = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  try {
    const css = {};
    let seen;
    const box = { clientWidth: 100, clientHeight: 100, style: { setProperty: (k, v) => (css[k] = v) } };
    fit({ add() {} }, box, { cols: 6, rows: 6, onSize: c => (seen = c) });
    assert.equal(css['--cell'], '44px');
    assert.equal(seen, 44);
  } finally {
    globalThis.ResizeObserver = real;
  }
});

test('settings are checked, remembered, and start on their defaults', () => {
  const d = disk();
  const a = new Store(d);
  assert.deepEqual([a.settings.perSitting, a.settings.lockSound, a.settings.calm], [null, false, null]);
  a.set('perSitting', -1); a.set('lockSound', 'yes'); a.set('nonsense', true);
  assert.deepEqual([a.settings.perSitting, a.settings.lockSound, 'nonsense' in a.settings], [null, false, false]);
  a.set('perSitting', 0); a.set('lockSound', true); a.set('calm', false);
  const b = new Store(d);
  assert.deepEqual([b.settings.perSitting, b.settings.lockSound, b.settings.calm], [0, true, false]);
  assert.equal(K.isCalm({ calm: null }, 'two'), true);
  assert.equal(K.isCalm({ calm: null }, 'big'), false);
});

test('the first child a grown-up adds takes over an unplayed Explorer', () => {
  const s = new Store(disk());
  const id = s.create(child('Explorer'));
  assert.equal(s.create(child('Ann')), id);
  assert.deepEqual(s.profiles.map(p => p.name), ['Ann']);
  s.create(child('Bo'));
  assert.equal(s.profiles.length, 2);
});

test('a tap just beside a button finds it, and a tap far away finds nothing', async () => {
  const { nearest } = await import('../js/engine/dom.js');
  const box = (left, top) => ({ getBoundingClientRect: () => ({ left, top, right: left + 60, bottom: top + 60, width: 60, height: 60 }) });
  const a = box(0, 0), b = box(100, 0);
  const root = { querySelectorAll: () => [a, b] };
  assert.equal(nearest(root, 76, 30), a);
  assert.equal(nearest(root, 85, 30), b);
  assert.equal(nearest(root, 30, 200), null);
});

test('vibration follows sound until it is set by hand', () => {
  assert.equal(buzzes({}), true);
  assert.equal(buzzes({ sound: false }), false);
  assert.equal(buzzes({ sound: false, haptics: true }), true);
  assert.equal(buzzes({ sound: true, haptics: false }), false);
});

test('gentle sound drops high notes by whole octaves', () => {
  assert.equal(soften(2400, false), 2400);
  assert.equal(soften(2400, true), 1200);
  assert.equal(soften(880, true), 880);
});

test('friends scrolled out of sight rest, and stop being watched when the screen changes', async () => {
  const { restUnseen } = await import('../js/engine/dom.js');
  const friend = { on: null, classList: { toggle: (_, v) => { friend.on = v; } } };
  const seen = [];
  let tell, off, stopped = false;
  globalThis.IntersectionObserver = class {
    constructor(f) { tell = f; }
    observe(el) { seen.push(el); }
    disconnect() { stopped = true; }
  };
  try {
    restUnseen({ querySelectorAll: () => [friend] }, { add: f => { off = f; } });
  } finally { delete globalThis.IntersectionObserver; }
  assert.deepEqual(seen, [friend]);
  tell([{ target: friend, isIntersecting: false }]);
  assert.equal(friend.on, true);
  tell([{ target: friend, isIntersecting: true }]);
  assert.equal(friend.on, false);
  off();
  assert.ok(stopped);
});

test('aided success keeps the box and returns tomorrow, never a wipe', () => {
  const T0 = 1700000000000;
  let s = K.blank();
  s = K.apply(s, { k: 'item', t: T0, i: 'word:cat', ok: true });
  s = K.apply(s, { k: 'item', t: T0 + 2 * K.DAY, i: 'word:cat', ok: true });
  assert.equal(s.items['word:cat'].box, 2);
  s = K.apply(s, { k: 'item', t: T0 + 10 * K.DAY, i: 'word:cat', ok: true, aided: 1 });
  assert.equal(s.items['word:cat'].box, 2, 'helped success must not wipe or advance the box');
  assert.ok(s.items['word:cat'].due > T0 + 10 * K.DAY && s.items['word:cat'].due <= T0 + 11 * K.DAY, 'due again tomorrow morning');
  const fresh = K.apply(K.blank(), { k: 'item', t: T0, i: 'word:new', ok: true, aided: 1 });
  assert.equal(fresh.items['word:new'].box, 0);
  assert.ok(fresh.items['word:new'].due > T0, 'a first helped success is still revisited');
});
