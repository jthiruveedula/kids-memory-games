import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVITIES, EDGE, PICTURES, dotLayout, inside, makeMaze } from '../coloring/js/activities.js';
import { H, W } from '../coloring/js/pen.js';
import { seeded } from '../js/engine/random.js';

// A pen that writes down every call, with where it was moved to.
function recorder() {
  const calls = [], saved = [];
  let shift = [0, 0];
  const g = new Proxy({}, {
    get: (_, name) => (...args) => {
      if (name === 'save') saved.push(shift);
      if (name === 'restore') shift = saved.pop();
      if (name === 'translate') shift = [shift[0] + args[0], shift[1] + args[1]];
      calls.push([name, args, shift]);
    },
    set: () => true,
  });
  return { g, calls };
}
const run = (kind, seed, big, fine) => { const r = recorder(); kind.draw(r.g, seeded(seed), big, fine); return r.calls; };
const LEVELS = [[true, false], [false, false], [false, true]];
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('there are enough pictures, with ids the page address can carry', () => {
  assert.ok(PICTURES.length >= 8);
  assert.equal(new Set(ACTIVITIES.map(k => k.id)).size, ACTIVITIES.length);
  for (const k of ACTIVITIES) assert.match(k.id, /^[a-z]+(?<!cut)$/);
  for (const p of PICTURES) assert.ok(p.corners.length <= 10, p.id);
});

test('the same seed draws the same page, another seed a different one', () => {
  for (const kind of ACTIVITIES) for (const [big, fine] of LEVELS) {
    assert.deepEqual(run(kind, 7, big, fine), run(kind, 7, big, fine), kind.id);
    assert.ok(new Set(Array.from({ length: 12 }, (_, s) => JSON.stringify(run(kind, s, big, fine)))).size > (big && kind.activity === 'maze' ? 3 : 6), kind.id);
  }
});

test('dots are spaced, on the sheet and clear of the details, and numbers never collide', () => {
  for (const picture of PICTURES) for (let level = 0; level < 3; level++) for (let seed = 1; seed <= 100; seed++) {
    const { dots, labels, details, r } = dotLayout(picture, seeded(seed), level);
    const what = `${picture.id} level ${level} seed ${seed}`;
    if (level === 1) assert.equal(dots.length, 10, what);
    else if (level === 0) assert.ok(dots.length <= 10, what);
    else assert.ok(dots.length >= 28 && dots.length <= 40, `${what}: ${dots.length} dots`);
    const gap = level === 2 ? 48 : 70;
    dots.forEach((a, i) => {
      assert.ok(a.x > 40 && a.x < W - 40 && a.y > 40 && a.y < H - 40, `${what}: dot ${i + 1} off the sheet`);
      for (const b of dots.slice(i + 1)) assert.ok(apart(a, b) >= gap, `${what}: dots ${apart(a, b).toFixed(0)} apart`);
    });
    assert.deepEqual(labels.map(l => l.n), dots.map((_, i) => i + 1));
    labels.forEach((a, i) => {
      assert.ok(!a.tight, `${what}: no room for ${a.n}`);
      assert.ok(a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= W && a.y - a.h / 2 >= 0 && a.y + a.h / 2 <= H, `${what}: number off the sheet`);
      assert.ok(dots.every((d, k) => k === i || apart(a, d) > apart(a, dots[i])), `${what}: ${a.n} sits nearer another dot`);
      for (const b of labels.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) / 2 || Math.abs(a.y - b.y) > (a.h + b.h) / 2, `${what}: ${a.n} overlaps ${b.n}`);
    });
    for (const d of details) {
      const rim = d.points ?? Array.from({ length: 16 }, (_, i) => ({ x: d.x + Math.cos(i / 8 * Math.PI) * d.rx, y: d.y + Math.sin(i / 8 * Math.PI) * d.ry }));
      for (const p of rim) {
        assert.ok(inside(p, dots), `${what}: a detail pokes out`);
        assert.ok(dots.every(q => apart(p, q) > r + 8), `${what}: a detail touches a dot`);
      }
      for (const l of labels) assert.ok(rim.every(p => Math.abs(p.x - l.x) > l.w / 2 || Math.abs(p.y - l.y) > l.h / 2), `${what}: ${l.n} is on a detail`);
    }
  }
});

test('every maze drawn can be walked from start to finish', () => {
  for (const kind of ACTIVITIES.filter(k => k.activity === 'maze')) for (const [level, [big, fine]] of LEVELS.entries()) for (let seed = 1; seed <= 150; seed++) {
    const { cols, rows, start, finish } = makeMaze(seeded(seed), level);
    const calls = run(kind, seed, big, fine);
    // Read the walls back off the pen, then walk between square middles without crossing one.
    const walls = [];
    calls.forEach(([name, args], i) => { if (name === 'moveTo' && calls[i + 1][0] === 'lineTo' && calls[i + 2][0] === 'stroke') walls.push([args, calls[i + 1][1]]); });
    const cw = (W - EDGE * 2) / cols, ch = (H - EDGE * 2) / rows;
    const blocked = (a, b) => {
      const across = Math.abs(a - b) === 1 && cols > 1, far = Math.max(a, b);
      const x = EDGE + (far % cols) * cw, y = EDGE + Math.floor(far / cols) * ch;
      return walls.some(([p, q]) => across
        ? Math.abs(p[0] - x) < 1 && Math.abs(q[0] - x) < 1 && p[1] < y + ch / 2 && q[1] > y + ch / 2
        : Math.abs(p[1] - y) < 1 && Math.abs(q[1] - y) < 1 && p[0] < x + cw / 2 && q[0] > x + cw / 2);
    };
    const seen = new Set([start]);
    for (const c of seen) for (const n of [c % cols ? c - 1 : -1, c % cols < cols - 1 ? c + 1 : -1, c - cols, c + cols]) if (n >= 0 && n < cols * rows && !blocked(c, n)) seen.add(n);
    assert.ok(seen.has(finish), `${kind.id} level ${level} seed ${seed}`);
    assert.equal(seen.size, cols * rows, 'no walled-off squares');
    assert.ok(walls.length >= (cols - 1) * (rows - 1), 'there are walls to walk round');
    // Both ends have their picture, in opposite corners.
    const ends = calls.filter(c => c[0] === 'translate').map(c => c[1]);
    assert.equal(ends.length, 2);
    assert.deepEqual([ends[0][0] + ends[1][0], ends[0][1] + ends[1][1]].map(Math.round), [W, H]);
    assert.ok(Math.min(cw, ch) >= 120, 'paths stay wide');
  }
});
