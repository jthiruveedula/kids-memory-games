import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRUSHES, ERASER, Path, SIZES, TOOTH, bow, finish, sized, stamper, toothAlpha, wash } from '../coloring/js/brushes.js';
import { paintWidth, lineWidth } from '../coloring/js/paint.js';
import { seeded } from '../js/engine/random.js';

// A 2D context that only writes down what it is asked to do.
function recorder() {
  const log = [], kept = [];
  const g = { fillStyle: '', globalAlpha: 1, globalCompositeOperation: 'source-over', log,
    save() { kept.push([g.fillStyle, g.globalAlpha, g.globalCompositeOperation]); },
    restore() { [g.fillStyle, g.globalAlpha, g.globalCompositeOperation] = kept.pop(); } };
  const note = name => (...args) => log.push({ name, args, fill: g.fillStyle, alpha: g.globalAlpha, op: g.globalCompositeOperation });
  for (const name of ['beginPath', 'moveTo', 'arc', 'fill', 'rect', 'clip', 'clearRect', 'drawImage', 'fillRect']) g[name] = note(name);
  g.arcs = () => log.filter(l => l.name === 'arc');
  return g;
}
const walk = (step, points) => {
  const at = [];
  const path = new Path(step, (x, y, dist) => at.push([x, y, dist]));
  for (const [x, y] of points) path.add(x, y);
  path.end();
  return at;
};

test('stamps fall at even steps, and the last lands where the finger stopped', () => {
  const at = walk(6, Array.from({ length: 21 }, (_, i) => [i * 10, 0]));
  for (let i = 1; i < at.length - 1; i++) assert.ok(Math.abs(at[i][0] - at[i - 1][0] - 6) < 0.01, `gap ${i}`);
  assert.ok(200 - at.at(-1)[0] <= 3.01);
  assert.equal(walk(6, [[5, 5]]).length, 1, 'a tap is one dab');
});

test('the eraser is one plain dab whatever colour is in hand', () => {
  for (const colour of ['glow', 'rainbow', 'glitter']) {
    const g = recorder();
    stamper(ERASER, colour, 1, seeded(1))(g, 50, 50, 0, 0);
    assert.equal(g.arcs().length, 1);
    assert.equal(g.log.find(l => l.name === 'fill').fill, '#000');
  }
});

test('spray stays inside its ring, thin or thick', () => {
  for (const f of SIZES) {
    const brush = sized(BRUSHES.spray, f), g = recorder();
    const stamp = stamper(brush, '#123456', 1, seeded(3));
    for (let i = 0; i < 40; i++) stamp(g, 0, 0, i, 0);
    for (const { args: [x, y, r] } of g.arcs()) assert.ok(Math.hypot(x, y) + r <= brush.size / 2 + 0.001);
  }
});

test('a rainbow runs on under itself, without hard bands', () => {
  const g = recorder();
  const stamp = stamper(BRUSHES.crayon, 'rainbow', 1, seeded(1));
  stamp(g, 0, 0, 0, 0);
  assert.equal(g.log.find(l => l.name === 'fill').op, 'destination-over');
  assert.equal(g.globalCompositeOperation, 'source-over', 'the canvas is given back as it was');
  for (const brush of Object.values(BRUSHES)) assert.ok(brush.step <= 10 || brush.id === 'spray', `${brush.id} turns at most 10 degrees a dab`);
  assert.notEqual(bow(0), bow(120));
});

test('the paper tooth rises from its floor to solid', () => {
  for (const spec of Object.values(TOOTH)) {
    assert.ok(Math.abs(toothAlpha(0, spec) - spec.floor) < 1e-9);
    assert.equal(toothAlpha(1, spec), 1);
    for (let e = 0; e < 1; e += 0.05) assert.ok(toothAlpha(e + 0.05, spec) >= toothAlpha(e, spec));
  }
});

test('watercolour keeps a rim: its middle is smaller than its body', () => {
  const g = recorder(), core = recorder();
  stamper(BRUSHES.water, '#123456', 1, seeded(1))(g, 0, 0, 0, 0, core);
  assert.ok(Math.abs(g.arcs()[0].args[2] - core.arcs()[0].args[2] - 6) < 0.001);
  const page = recorder();
  finish(page, {}, [0, 0, 10, 10], { clip: {}, tooth: 'tooth', core: {}, ...wash('#123456') });
  const ops = page.log.filter(l => ['drawImage', 'fillRect'].includes(l.name)).map(l => l.op);
  assert.deepEqual(ops, ['source-over', 'destination-out', 'destination-in', 'destination-over', 'destination-in', 'destination-in']);
});

test('line sizes change only size and step', () => {
  for (const brush of [...Object.values(BRUSHES), ERASER]) {
    assert.equal(sized(brush, 1), brush);
    for (const f of SIZES) {
      const b = sized(brush, f);
      assert.ok(b.step >= 1.5);
      assert.equal(b.id, brush.id); assert.equal(b.note, brush.note); assert.equal(b.alpha, brush.alpha);
    }
  }
});

test('paint is as sharp as the screen, within what the device carries', () => {
  const w = o => paintWidth({ css: 900, dpr: 2, artW: 2400, tier: 0, zooms: false, saved: null, ...o });
  assert.equal(w({ artW: 1200, saved: { lowRes: true } }), 1100);
  assert.equal(w({ artW: 1200, saved: {} }), 1200);
  assert.equal(w({ saved: { w: 2048 } }), 2048, 'a page begun sharp stays sharp');
  assert.equal(w({ artW: 1200 }), 1800);
  assert.equal(w({ artW: 1200, css: 1100 }), 2048);
  assert.equal(w({ artW: 1200, css: 1100, tier: 1 }), 1600);
  assert.equal(w({ artW: 1200, css: 1100, tier: 2 }), 1100);
  assert.equal(w({ artW: 1200, css: 370, dpr: 3 }), 1200);
  assert.ok(w({ artW: 1600, css: 2000 }) <= 2048);
});

test('lines are drawn for the screen that shows them, and never below the artwork', () => {
  const l = o => lineWidth({ css: 900, dpr: 2, artW: 1200, tier: 0, zooms: false, ...o });
  assert.equal(l({}), 1800);
  assert.equal(l({ zooms: true }), 3200, 'zooming in stays sharp');
  assert.equal(l({ zooms: true, tier: 1 }), 2048);
  assert.equal(l({ zooms: true, tier: 2 }), 1200, 'a small device keeps the artwork size');
  assert.equal(l({ css: 300, dpr: 1 }), 1200);
});
