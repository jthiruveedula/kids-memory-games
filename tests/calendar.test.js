import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, KEYS, nameOf, nearby, seasonOf, southern, startsOf } from '../coloring/js/calendar.js';
import { fresh, rightNow, themesOf } from '../coloring/js/catalog.js';
import { KINDS, readId } from '../coloring/js/draw.js';

const iso = (day) => new Date(day * 86_400_000).toISOString().slice(0, 10);
const dates = (key, y) => startsOf(key, y).map(iso);
const north = (y, m, d, more) => nearby(new Date(y, m - 1, d), { south: false, ...more });

test('festivals that move are found in several years', () => {
  for (const [key, year, want] of [
    ['lunar', 2026, ['2026-02-17']], ['lunar', 2028, ['2028-01-26']],
    ['midautumn', 2026, ['2026-09-25']], ['midautumn', 2027, ['2027-09-15']],
    ['thanksgiving', 2026, ['2026-11-26', '2026-10-12']], ['mothers', 2027, ['2027-03-07', '2027-05-09']],
    ['fathers', 2027, ['2027-06-20', '2027-09-05']],
  ]) assert.deepEqual(dates(key, year), want, `${key} ${year}`);
});

test('today gives the festivals close by, nearest first, then the season', () => {
  assert.deepEqual(north(2027, 7, 15), ['summer']);
  assert.deepEqual(north(2027, 10, 28), ['halloween', 'autumn']);
  assert.deepEqual(north(2027, 10, 28, { spooky: false }), ['autumn']);
  assert.deepEqual(north(2026, 12, 28), ['newyear', 'winter']);
  assert.deepEqual(north(2027, 1, 2), ['newyear', 'winter'], 'it carries over the new year');
});

test('the southern half of the world has the seasons the other way round', () => {
  assert.equal(seasonOf(new Date(2027, 6, 15), { south: true }), 'winter');
  assert.deepEqual(nearby(new Date(2026, 11, 28), { south: true }), ['newyear', 'summer']);
  assert.equal(southern('Australia/Sydney'), true);
  assert.equal(southern('America/Argentina/Salta'), true);
  assert.equal(southern('Europe/London'), false);
  assert.equal(distance('winter', new Date(2027, 6, 15), { south: true }), 0);
  assert.ok(distance('autumn', new Date(2027, 7, 25), { south: false }) < 10);
});

test('every key a page asks for is known, and every key has a name', () => {
  for (const k of KINDS) for (const key of k.when ?? []) assert.ok(KEYS.includes(key), `${k.id}: ${key}`);
  for (const key of KEYS) {
    assert.ok(nameOf(key), key);
    assert.ok(startsOf(key, 2027).length || ['spring', 'summer', 'autumn', 'winter'].includes(key), `${key} has a date`);
  }
});

test('the shelf for right now keeps to the band, the family and the day', () => {
  const day = Date.UTC(2027, 9, 28) / 86_400_000;
  const a = rightNow(day, 'A', { south: false });
  assert.deepEqual(a, rightNow(day, 'A', { south: false }));
  assert.ok(a.ids.length && a.ids.length <= 4);
  for (const spooky of [true, false]) {
    for (const id of rightNow(day, 'C', { spooky, south: false }).ids) {
      const { kind } = readId(id);
      assert.ok(spooky || !kind.spooky, kind.id);
    }
  }
});

test('the seasons and festivals shelves give every page, nearest in time first', () => {
  const day = Date.UTC(2027, 11, 20) / 86_400_000;
  for (const theme of ['seasons', 'festivals']) {
    const ids = fresh(5, 'C', { theme, day, south: false, n: 3 });
    assert.equal(ids.length, KINDS.filter((k) => themesOf(k).includes(theme)).length);
    const away = ids.map((id) => Math.min(Infinity, ...(readId(id).kind.when ?? (readId(id).kind.spooky ? ['halloween'] : [])).map((w) => distance(w, day, { south: false }))));
    assert.deepEqual(away, [...away].sort((x, y) => x - y));
  }
});
