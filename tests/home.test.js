// The way in: one question about age, then play. Nobody has to solve anything to choose a player or an age.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scope } from '../js/engine/scope.js';
import { AVATARS, Store } from '../js/engine/store.js';
import { hold } from '../js/engine/dom.js';
import { island } from '../js/views/island.js';
import { GAMES } from '../js/games/index.js';
import { AGES, agePicker, agesOf } from '../js/ages.js';
import { firstVisit } from '../js/views/ages.js';
import { who } from '../js/views/who.js';
import { rest } from '../js/rest.js';

const disk = () => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); },
    get length() { return m.size; }, key: i => [...m.keys()][i] ?? null };
};

// Just enough of a page for these screens.
function page(t) {
  class El {
    attrs = {}; kids = []; on = {}; className = ''; textContent = ''; isConnected = true; clientWidth = 390; clientHeight = 844;
    style = { setProperty() {} };
    classList = { add: c => { this.className += ` ${c}`; }, remove() {}, contains: c => this.className.split(' ').includes(c), replace() {} };
    constructor(tag) { this.tag = tag; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    append(...kids) { for (const k of kids) if (k instanceof El) k.parent = this; this.kids.push(...kids); }
    replaceChildren(...kids) { this.kids = kids; }
    addEventListener(type, fn) { (this.on[type] ??= []).push(fn); }
    removeEventListener(type, fn) { this.on[type] = (this.on[type] ?? []).filter(f => f !== fn); }
    fire(type, e = {}) { for (const fn of [...this.on[type] ?? []]) fn({ preventDefault() {}, ...e }); }
    focus() {}
    // Only the two lookups the first visit makes: its question, and the heading of the card that replaces it.
    querySelector(sel) { return this.all().find(e => (sel === '.how-old' && e.className.split(' ').includes('how-old')) || (sel === 'h2' && e.tag === 'h2')) ?? null; }
    replaceWith(el) { el.parent = this.parent; this.parent.kids[this.parent.kids.indexOf(this)] = el; }
    all() { return [this, ...this.kids.flatMap(k => (k instanceof El ? k.all() : []))]; }
    named(name) { return this.all().find(e => e.attrs['aria-label'] === name || (e.tag === 'button' && e.text === name)); }
    get text() { return this.textContent + this.kids.map(k => (k instanceof El ? k.text : k)).join(''); }
  }
  const before = { document: globalThis.document, window: globalThis.window };
  globalThis.document = { createElement: tag => new El(tag), documentElement: new El('html') };
  globalThis.window = new El('window');
  t.after(() => Object.assign(globalThis, before));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  return new El('main');
}

function app(store) {
  const went = [], said = [];
  return { went, said, store, title() {}, go: to => went.push(to), soundButton: () => '',
    iconButton: (scope, icon, label, fn) => { const b = document.createElement('button'); b.setAttribute('aria-label', label); scope.on(b, 'click', fn); return b; },
    audio: { tap() {}, good() {}, say: s => said.push(s) } };
}

test('six equal ages, each with a number, a spoken name and dots', t => {
  page(t);
  const picks = agePicker(new Scope(), () => {}).kids.flat();
  assert.deepEqual(picks.map(b => b.attrs['aria-label']), ['Two', 'Three', 'Four or five', 'Six or seven', 'Eight to ten', 'Eleven to fifteen']);
  assert.ok(picks.every(b => !('aria-pressed' in b.attrs)), 'nothing looks chosen before it is');
  const again = agePicker(new Scope(), () => {}, 'big').kids.flat();
  assert.deepEqual(again.map(b => b.attrs['aria-pressed']), ['false', 'false', 'false', 'false', 'true', 'false']);
  assert.equal(agesOf('little'), '4–5');
  assert.equal(agesOf('nonsense'), '');
});

test('the first visit saves nobody until an age is tapped, and one tap is enough', t => {
  for (const [size, , words] of AGES) {
    const view = page(t), store = new Store(disk()), a = app(store);
    firstVisit(view, new Scope(), a);
    assert.ok(!view.all().some(e => e.tag === 'input'), 'nothing to type or solve');
    assert.equal(store.profile, undefined);
    view.named(words).fire('click');
    view.named('Two').fire('click');
    assert.equal(store.profile, undefined, 'she wakes first');
    t.mock.timers.tick(1300);
    assert.equal(store.profiles.length, 1);
    assert.equal(store.state.size, size);
    if (size === 'two' || size === 'three') { // one question for the grown-up, about sound, before home
      assert.deepEqual(a.went, []);
      view.named('Not now').fire('click');
      assert.deepEqual(a.went, [], 'a second tap meant for the age does not answer it');
      t.mock.timers.tick(500);
      view.named('Not now').fire('click');
      assert.equal(store.settings.sound, false);
    } else assert.ok(!view.named('Not now'), 'no sound card from four');
    assert.deepEqual(a.went, ['#/']);
    t.mock.timers.reset();
  }
});

test('a child adds a player with two taps and no sum, and never sees ages side by side', t => {
  const view = page(t), store = new Store(disk()), a = app(store);
  store.create({ name: 'Pip', avatar: AVATARS[0], size: 'two' });
  who(view, new Scope(), a);
  assert.ok(!view.all().some(e => e.tag === 'input'));
  for (const [, digits] of AGES) assert.ok(!view.text.includes(digits), digits);
  view.named('New player').fire('click', { detail: 1 });
  assert.ok(view.named('New player'), 'at two, a stray tap changes nothing');
  view.named('New player').fire('click', { detail: 0 });
  assert.ok(!view.named(AVATARS[0]), 'an animal has one player');
  view.named(AVATARS[1]).fire('click');
  view.named('Eight to ten').fire('click');
  assert.equal(store.profiles.length, 2);
  assert.equal(store.profile.avatar, AVATARS[1]);
  assert.equal(store.state.size, 'big');
  assert.deepEqual(a.went, ['#/']);
});

test('changing the age keeps the player and everything found', t => {
  const view = page(t), store = new Store(disk());
  store.create({ name: 'Pip', avatar: AVATARS[2], size: 'little' });
  const { id } = store.profile;
  who(view, new Scope(), app(store));
  view.named('Change my age').fire('click');
  assert.equal(view.named('Four or five').attrs['aria-pressed'], 'true');
  view.named('Six or seven').fire('click');
  assert.equal(store.state.size, 'middle');
  assert.deepEqual([store.profile.id, store.profile.name, store.profile.avatar], [id, 'Pip', AVATARS[2]]);
});

test('while resting, a new player or a new age is not a way back in', t => {
  const view = page(t), store = new Store(disk());
  const before = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { value: disk(), configurable: true, writable: true });
  t.after(() => { globalThis.localStorage = before; });
  store.create({ name: 'Pip', avatar: AVATARS[0], size: 'two' });
  rest(store.current, Date.now());
  who(view, new Scope(), app(store));
  assert.ok(view.named('Pip'), 'the player still shows');
  assert.ok(!view.named('New player') && !view.named('Change my age'));
});

test('the held More button on a baby home says in sight that it is held', t => {
  const view = page(t), store = new Store(disk());
  store.create({ name: 'Pip', avatar: AVATARS[0], size: 'two' });
  island(view, new Scope(), { ...app(store), games: GAMES });
  assert.equal(view.named('Hold for more, for grown-ups').text, 'Hold for more');
});

test('a held button also answers a switch or screen reader, but not a quick tap', t => {
  page(t);
  let n = 0;
  const b = hold(new Scope(), {}, 800, () => { n++; });
  b.fire('pointerdown'); b.fire('pointerup'); b.fire('click', { detail: 1 });
  assert.equal(n, 0);
  b.fire('click', { detail: 0 });
  assert.equal(n, 1);
});

test('a grown-up is told about the hold, only where one is needed', t => {
  for (const [size, hint] of [['two', 'Grown-ups: hold'], ['big', undefined]]) {
    const view = page(t), store = new Store(disk());
    store.create({ name: 'Pip', avatar: AVATARS[0], size });
    who(view, new Scope(), app(store));
    assert.equal(view.named('New player').attrs['aria-description'], hint);
    assert.equal(view.named('Change my age').attrs['aria-description'], hint);
    t.mock.timers.reset();
  }
});

test('home has a door to Real World Games, held back under four until More is opened', async t => {
  for (const size of ['two', 'little', 'big']) await t.test(size, t => {
    const view = page(t), store = new Store(disk());
    store.create({ name: 'Pip', avatar: AVATARS[0], size });
    island(view, new Scope(), { ...app(store), games: GAMES });
    assert.equal(view.named('Real World Games').attrs.href, '../real-world-games/');
    assert.equal(view.classList.contains('baby'), size === 'two');
  });
  const css = readFileSync(new URL('../css/island.css', import.meta.url), 'utf8');
  assert.match(css, /\.island-view\.baby:not\(\.opened\) \.door-world \{ display: none; \}/);
});
