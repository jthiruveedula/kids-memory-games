import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAMES, svg, place } from '../js/art.js';

const COLOURS = 'ink navy sun amber red pink plum leaf moss sea sky foam sand wood stone current'.split(' ');
const ALLOWED = new Set(['art', ...COLOURS.flatMap(c => [`f-${c}`, `s-${c}`])]);
const REQUIRED = `sun hat cat bus cup key egg fish star tree moon boat frog leaf kite bell crab duck drum apple house
  snail cloud shell whale candle flower carrot puffin moth magpie bottle lantern spoon mushroom firefly rock back home
  book replay speaker mute undo play check lock plus trash gear up down left right turn-left turn-right step eye wing paw`
  .split(/\s+/)
  .concat([1, 2, 3, 4, 5, 6, 7, 8].map(n => `shell${n}`), [1, 2, 3, 4, 5, 6].map(n => `frog${n}`));

function clean(markup, name) {
  assert.doesNotMatch(markup, /\sstyle\s*=/i, name);
  assert.doesNotMatch(markup, /\son\w+\s*=/i, name);
  assert.doesNotMatch(markup, /https?:|url\(|href\s*=|<script|<image/i, name);
  assert.doesNotMatch(markup, /\s(fill|stroke)="(?!none")/, `${name}: colour attribute`);
  assert.doesNotMatch(markup, /NaN|undefined/, name);
  for (const [, list] of markup.matchAll(/class="([^"]*)"/g))
    for (const c of list.split(/\s+/)) assert.ok(ALLOWED.has(c), `${name}: class ${c}`);
}

test('every required name is listed once', () => {
  for (const n of REQUIRED) assert.ok(NAMES.includes(n), n);
  assert.equal(new Set(NAMES).size, NAMES.length);
});

test('every name renders a clean svg', () => {
  for (const name of NAMES) {
    const out = svg(name);
    assert.ok(out.startsWith('<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'), name);
    assert.ok(out.endsWith('</svg>'), name);
    clean(out, name);
  }
});

test('unknown names throw', () => {
  for (const n of ['nope', 'toString', '__proto__']) {
    assert.throws(() => svg(n));
    assert.throws(() => place(n, 0, 0));
  }
});

test('place() centres, scales and flips', () => {
  const g = place('sun', 10, 20);
  assert.ok(g.startsWith('<g transform="translate(10 20) scale(1 1) translate(-50 -50)">'));
  assert.ok(g.endsWith('</g>'));
  assert.match(place('sun', 1, 2, 0.5, true), /scale\(-0\.5 0\.5\)/);
  for (const name of NAMES) clean(place(name, 0, 0), name);
});

test('shells and frogs are all different drawings', () => {
  for (const [p, n] of [['shell', 8], ['frog', 6]])
    assert.equal(new Set(Array.from({ length: n }, (_, i) => svg(p + (i + 1)))).size, n);
});

test('art.css defines every colour class', () => {
  const css = readFileSync(new URL('../css/art.css', import.meta.url), 'utf8');
  for (const c of ALLOWED) assert.ok(css.includes(`.${c} {`), c);
});
