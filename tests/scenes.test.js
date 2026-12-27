import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapScene, page, introScene, SPOTS, MAP } from '../js/scenes.js';
import { INTRO, STORY, OONA_SAYS } from '../js/story.js';

const IDS = ['shells', 'frogs', 'fireflies', 'magpie', 'bridge', 'crab', 'bottles', 'moth'];
const clean = (svg, label) => {
  assert.doesNotMatch(svg, /\sstyle=|<style|<script|\son[a-z]+=|gradient/i, label);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/, label);
  assert.equal(svg.match(/<g[\s>]/g)?.length ?? 0, svg.match(/<\/g>/g)?.length ?? 0, `${label}: unbalanced <g>`);
  assert.doesNotMatch(svg, /\s(fill|stroke)="(?!none")/, `${label}: raw colour`);
};

test('every place and page is present', () => {
  assert.deepEqual(Object.keys(SPOTS).sort(), [...IDS].sort());
  assert.deepEqual(Object.keys(STORY), IDS);
  assert.equal(INTRO.length, 4);
  for (const id of IDS) assert.equal(STORY[id].lines.length, 3, id);
});

test('map draws all spots, fog and the eye', () => {
  for (const portrait of [false, true]) {
    const svg = mapScene(portrait, { eye: 1, foggy: ['crab'] });
    clean(svg, `map ${portrait}`);
    const [w, h] = MAP[portrait ? 'port' : 'land'];
    assert.ok(svg.startsWith(`<svg class="map-art eye-1" viewBox="0 0 ${w} ${h}"`));
    assert.match(svg, /class="oona-eye"[\s\S]*class="oona-lid"/);
    for (const id of IDS) assert.ok(svg.includes(`class="spot spot-${id}${id === 'crab' ? ' is-foggy' : ''}"`), id);
  }
});

// Smallest stage each layout is normally shown in, in CSS px: a desktop window and a 375x667 phone.
for (const [key, stage] of [['land', [1280, 640]], ['port', [375, 560]]]) {
  test(`${key} spots are inside the map and at least 88px apart`, () => {
    const [w, h] = MAP[key];
    const scale = Math.min(stage[0] / w, stage[1] / h);
    const pts = Object.entries(SPOTS).map(([id, p]) => [id, ...p[key]]);
    for (const [id, x, y] of pts) assert.ok(x - 60 >= 0 && x + 60 <= w && y - 60 >= 0 && y + 60 <= h, `${id} outside`);
    pts.forEach(([a, x, y], i) => pts.slice(i + 1).forEach(([b, u, v]) => {
      const d = Math.hypot(x - u, y - v) * scale;
      assert.ok(d >= 88, `${a}-${b} only ${d.toFixed(1)}px`);
    }));
  });
}

test('spots stay tappable (44px) on the smallest screens', () => {
  for (const [key, stage] of [['land', [667, 300]], ['port', [320, 470]]]) {
    const scale = Math.min(stage[0] / MAP[key][0], stage[1] / MAP[key][1]);
    const pts = Object.values(SPOTS).map(p => p[key]);
    pts.forEach(([x, y], i) => pts.slice(i + 1).forEach(([u, v]) => assert.ok(Math.hypot(x - u, y - v) * scale >= 44)));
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
