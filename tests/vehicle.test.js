import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BODIES, cleanRide, COLOURS, DEFAULT_RIDE, FLAGS, rideArt, rideSvg, WHEELS } from '../js/vehicle.js';
import { Store } from '../js/engine/store.js';

const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
const RIDE = { kind: 'bike', body: 2, colour: 4, wheels: 1, flag: 3 };

test('any input becomes a ride that can be drawn', () => {
  for (const bad of [undefined, null, 7, 'x', [], {}, { kind: '<b>', body: 99, colour: -1, wheels: 1.5, flag: 'a' }]) assert.deepEqual(cleanRide(bad), { ...DEFAULT_RIDE });
  assert.deepEqual(cleanRide({ ...RIDE, extra: '<script>' }), RIDE);
});

test('every choice is drawn, with known colours only', () => {
  const css = readFileSync(new URL('../css/art.css', import.meta.url), 'utf8');
  const seen = new Set();
  for (const kind of ['car', 'bike']) for (let body = 0; body < BODIES[kind].length; body++) for (let colour = 0; colour < COLOURS.length; colour++) for (let wheels = 0; wheels < WHEELS.length; wheels++) for (let flag = 0; flag < FLAGS.length; flag++) for (const view of ['side', 'top']) {
    const svg = rideSvg({ kind, body, colour, wheels, flag }, { view });
    assert.ok(!/NaN|undefined/.test(svg));
    for (const [, c] of svg.matchAll(/class="([fs]-[a-z]+)"/g)) seen.add(c);
    if (view === 'side') assert.equal(rideArt({ kind, body, colour, wheels, flag }).split('ride-wheel').length, 3);
  }
  for (const c of seen) assert.ok(css.includes(`.${c}`), c);
});

test('a ride is kept, survives edits and backups, and belongs to one child', () => {
  const store = new Store(box());
  store.create({ name: 'Explorer', avatar: 'fox', size: 'little' });
  assert.equal(store.profile.chosen, false);
  assert.deepEqual(store.profile.ride, { ...DEFAULT_RIDE });
  store.setRide(RIDE);
  store.create({ name: 'Ana', avatar: 'frog', born: '2020-05' });
  assert.deepEqual(store.profile.ride, RIDE);
  store.edit({ name: 'Anna' });
  assert.deepEqual(store.profile.ride, RIDE);
  const code = store.exportCode();
  store.create({ name: 'Ben', avatar: 'cat', size: 'little' });
  assert.equal(store.profile.chosen, false);
  assert.ok(code.length > 20);
});

test('a bike game gives a car owner a bicycle in their own colour, wheels and flag', async () => {
  const { bikeOf } = await import('../js/games/bikes.js');
  const car = { kind: 'car', body: 3, colour: 4, wheels: 2, flag: 3 };
  assert.deepEqual(bikeOf(car), { ...car, kind: 'bike', body: 0 });
  assert.deepEqual(bikeOf(RIDE), RIDE);
});
