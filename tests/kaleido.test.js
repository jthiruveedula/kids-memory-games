import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Catalog, kaleidoId } from '../coloring/js/catalog.js';
import { apply, spokes } from '../coloring/js/paint.js';

const catalog = new Catalog([]);

test('a kaleidoscope page is read from its id', () => {
  for (const n of [4, 6, 8, 12]) {
    const page = catalog.page(kaleidoId(n, 123456));
    assert.equal(page.turns, n);
    assert.equal(page.blank, true);
    assert.equal(page.id, `kaleido-${n}-2n9c`);
  }
  for (const id of ['kaleido-5-a', 'kaleido-6-', 'kaleido-6-ABC', 'kaleido-60-a', 'kaleido-6-12345678']) assert.equal(catalog.page(id) ?? null, null, id);
});

test('spokes carry a point round the middle, and reflect it when asked', () => {
  const from = [720, 300];
  const polar = ([x, y]) => [Math.hypot(x - 600, y - 450), Math.atan2(y - 450, x - 600)];
  const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  for (const n of [4, 6, 8, 12]) {
    const turned = spokes(n, false, 600, 450), both = spokes(n, true, 600, 450);
    assert.equal(turned.length, n);
    assert.equal(both.length, 2 * n);
    assert.ok(same(apply(turned[0], ...from), from), 'the first copy is the mark itself');
    const [r, angle] = polar(from);
    turned.forEach((m, i) => {
      const [far, at] = polar(apply(m, ...from));
      assert.ok(Math.abs(far - r) < 1e-6);
      assert.ok(Math.abs(Math.cos(at - angle - i / n * 2 * Math.PI) - 1) < 1e-9);
    });
    assert.ok(same(apply(both[n], ...from), [480, 300]), 'mirrored across the upright middle line');
    let at = from;
    for (let i = 0; i < n; i++) at = apply(turned[1], ...at);
    assert.ok(same(at, from), `${n} steps come back round`);
  }
});
