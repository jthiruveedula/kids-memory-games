import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverScene, coverShape, HOLE, page, introScene } from '../js/scenes.js';
import { INTRO, STORY, OONA_SAYS } from '../js/story.js';

const IDS = ['shells', 'frogs', 'fireflies', 'magpie', 'bridge', 'crab', 'bottles', 'moth'];
const clean = (svg, label) => {
  assert.doesNotMatch(svg, /\sstyle=|<style|<script|\son[a-z]+=|gradient/i, label);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/, label);
  assert.equal(svg.match(/<g[\s>]/g)?.length ?? 0, svg.match(/<\/g>/g)?.length ?? 0, `${label}: unbalanced <g>`);
  assert.doesNotMatch(svg, /\s(fill|stroke)="(?!none")/, `${label}: raw colour`);
};

test('every place and page is present', () => {
  assert.deepEqual(Object.keys(STORY), IDS);
  assert.equal(INTRO.length, 4);
  for (const id of IDS) assert.equal(STORY[id].lines.length, 3, id);
});

test('the cover is drawn for every shape and every stage of waking', () => {
  for (const shape of ['port', 'land', 'low']) {
    for (const eye of [0, 1, 2, 3]) {
      const svg = coverScene(shape, { eye });
      clean(svg, `cover ${shape} ${eye}`);
      assert.match(svg, new RegExp(`^<svg class="map-art cover-art eye-${eye}" viewBox="[-\\d ]+"`));
      assert.match(svg, /class="oona-eye"[\s\S]*class="oona-lid"/);
      assert.match(svg, /<g class="spout">/);
      const [x, y, w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
      assert.ok(HOLE[0] > x && HOLE[0] < x + w && HOLE[1] > y && HOLE[1] < y + h, `${shape}: the spout starts inside the picture`);
    }
  }
});

test('the cover follows the shape of the screen', () => {
  for (const [w, h, shape] of [[320, 568, 'port'], [375, 667, 'port'], [768, 1024, 'port'], [667, 375, 'low'], [1280, 800, 'land']]) {
    assert.equal(coverShape(w, h), shape, `${w}x${h}`);
  }
});

test('pages have three pieces and hide the ones not found', () => {
  for (const id of IDS) {
    for (let shown = 0; shown <= 3; shown++) {
      const svg = page(id, shown);
      clean(svg, `${id} ${shown}`);
      assert.match(svg, /^<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="[^"]+">/);
      assert.equal(svg.match(/class="piece piece-[123]/g).length, 3);
      assert.equal((svg.match(/is-missing/g) ?? []).length, 3 - shown);
      STORY[id].lines.forEach((line, i) => assert.equal(svg.includes(line.replace(/\.$/, '')), i < shown, `${id} line ${i}`));
    }
  }
  assert.throws(() => page('nope'));
});

test('a memory picture keeps changing after the third trip', () => {
  for (const id of IDS) {
    const seen = new Set();
    for (let n = 3; n < 50; n++) { const svg = page(id, n); clean(svg, `${id} ${n}`); seen.add(svg); }
    assert.equal(seen.size, 47, id);
  }
});

test('opening scenes', () => {
  for (const svg of [0, 1, 2, 3].map(introScene)) {
    clean(svg, 'story');
    assert.match(svg, /viewBox="0 0 400 260" role="img" aria-label="[^"]+"/);
  }
});

test('Oona always has something short to say', () => {
  const lines = Array.from({ length: 25 }, (_, n) => OONA_SAYS(n));
  for (const l of lines) assert.ok(l && l.length <= 60, l);
  assert.ok(new Set(lines).size >= 9);
  const later = Array.from({ length: 60 }, (_, n) => OONA_SAYS(25 + n));
  for (const l of later) assert.ok(l && l.length <= 60, l);
  for (let n = 0; n < 50; n += 10) assert.ok(new Set(later.slice(n, n + 10)).size >= 5);
});

test('every family has a backdrop that draws cleanly from any seed', async () => {
  const { backdrop } = await import('../js/scenes.js');
  const { seeded } = await import('../js/engine/random.js');
  for (const family of ['cars', 'maths', 'physics', 'colour', 'unknown']) {
    for (const seed of [0, 1, 2, 7, 99, 12345]) {
      const art = backdrop(family, seeded(seed));
      assert.match(art, /^<svg[^]*<\/svg>$/, `${family} ${seed}`);
      assert.doesNotMatch(art, /NaN|undefined/, `${family} ${seed}`);
    }
  }
});
