import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameOf, nearby } from '../coloring/js/calendar.js';
import { fresh } from '../coloring/js/catalog.js';
import { drawnId, readId, sketch } from '../coloring/js/draw.js';
import { newYear, yearPage } from '../coloring/js/pages-festive.js';

const day = (y, m, d) => Date.UTC(y, m - 1, d) / 86_400_000;
const near = (y, m, d) => nearby(new Date(y, m - 1, d), { south: false });
const year = yearPage(newYear(new Date())).id;
const XMAS = ['christmas', 'santa', 'reindeer', 'sleigh', 'stockings', 'bigsnowman', 'toyshop'];
const NEW = ['midnight', 'partyanimals', 'streamers', year];
const shelf = (when, band) => fresh(1, band, { theme: 'festivals', day: when, south: false }).map(id => readId(id).kind.id);

test('Christmas comes to the front from the start of December to Boxing Day', () => {
  assert.equal(nameOf('christmas'), 'Christmas');
  for (const [y, m, d] of [[2026, 12, 1], [2026, 12, 25], [2027, 12, 26]]) assert.ok(near(y, m, d).includes('christmas'), `${y}-${m}-${d}`);
  for (const [y, m, d] of [[2026, 11, 30], [2026, 12, 27], [2027, 1, 2], [2027, 6, 15]]) assert.ok(!near(y, m, d).includes('christmas'), `${y}-${m}-${d}`);
  const front = shelf(day(2027, 12, 10), 'C').slice(0, XMAS.length);
  assert.deepEqual([...front].sort(), [...XMAS].sort());
});

test('every holiday page is in Festivals all year', () => {
  for (const when of [day(2027, 6, 15), day(2027, 12, 31)]) {
    const all = shelf(when, 'C');
    for (const id of [...XMAS, ...NEW]) assert.ok(all.includes(id), id);
  }
  assert.ok(!shelf(day(2027, 6, 15), 'A').includes('toyshop'), 'the busy workshop waits for older painters');
});

test('the number is the year being welcomed', () => {
  assert.equal(newYear(new Date(2026, 11, 1)), 2027);
  assert.equal(newYear(new Date(2026, 11, 31)), 2027);
  assert.equal(newYear(new Date(2027, 0, 1)), 2027);
  assert.equal(newYear(new Date(2027, 0, 3)), 2027);
  assert.equal(yearPage(2027).title, 'New Year 2027');
});

test('a saved year page keeps its own number', () => {
  assert.equal(yearPage(2027).id, 'yearcach');
  for (const y of [2025, 2027, 2038]) {
    const { id } = yearPage(y);
    assert.equal(readId(`made-${id}-b-1`).kind.title, `New Year ${y}`);
  }
  assert.equal(drawnId(year, 5, false), drawnId(year, 99, false), 'one page for the whole season');
  assert.equal(readId('made-yearzzzz-b-1'), null);
});

test('Santa and the animals wake, and the rest stay still', () => {
  for (const id of ['santa', 'reindeer', 'partyanimals']) assert.equal(readId(drawnId(id, 1, false)).kind.moves, 'hop', id);
  for (const id of ['sleigh', 'stockings', 'toyshop', 'midnight', 'streamers', year]) assert.ok(!readId(drawnId(id, 1, false)).kind.moves, id);
});

test('a waking page opens its body layer and closes it again', () => {
  for (const id of ['santa', 'reindeer', 'partyanimals']) for (const big of [true, false]) {
    const layers = [];
    const g = new Proxy({}, {
      get: (t, name) => (name === 'layer' ? (n) => layers.push(n ?? null) : t[name] ?? (() => ({ addColorStop() {} }))),
    });
    sketch(g, drawnId(id, 1, big));
    // The body opens first and closes last; loose parts, such as a waving arm, open and close inside it.
    assert.equal(layers[0], 'body', id);
    let open = 0;
    layers.forEach((n, i) => {
      open += n ? 1 : -1;
      assert.equal(open === 0, i === layers.length - 1, id);
    });
  }
});
