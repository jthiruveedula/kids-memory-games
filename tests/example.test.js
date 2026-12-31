import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { STEP } from '../coloring/js/mask.js';
import { KINDS, drawnId, drawnPage, sketch } from '../coloring/js/draw.js';
import { STARTERS, exampleColours } from '../coloring/js/example.js';

const read = f => readFileSync(new URL(f, new URL('../coloring/', import.meta.url)));
const pages = JSON.parse(read('pages/manifest.json'));

// Just enough PNG for our own masks, as in coloring.test.js.
function grey(file) {
  const b = read(file);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  assert.deepEqual([b[24], b[25], b[28]], [8, 0, 0], `${file} is 8-bit grey and not interlaced`);
  const data = [];
  for (let p = 8; p < b.length;) {
    const n = b.readUInt32BE(p);
    if (b.toString('latin1', p + 4, p + 8) === 'IDAT') data.push(b.subarray(p + 8, p + 8 + n));
    p += n + 12;
  }
  const raw = inflateSync(Buffer.concat(data)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (w + 1)];
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = x ? out[i - 1] : 0, up = y ? out[i - w] : 0, c = x && y ? out[i - w - 1] : 0;
      const near = [Math.abs(up - c), Math.abs(a - c), Math.abs(a + up - 2 * c)];
      const paeth = near[0] <= near[1] && near[0] <= near[2] ? a : near[1] <= near[2] ? up : c;
      out[i] = raw[y * (w + 1) + 1 + x] + [0, a, up, (a + up) >> 1, paeth][kind];
    }
  }
  return { w, h, out };
}

test('every place on every starter page has a colour of its own choosing', () => {
  for (const { id } of pages) {
    const { w, h, out } = grey(`pages/${id}/mask.png`);
    const map = out.map(v => Math.round(v / STEP));
    const ids = new Set(map);
    ids.delete(0);
    const listed = Object.values(STARTERS[id] ?? {}).flat();
    assert.deepEqual([...listed].sort((a, b) => a - b), [...ids].sort((a, b) => a - b), `${id}: each place listed once`);
    const colours = exampleColours({ id }, { w, h, map });
    for (const n of ids) assert.match(colours.get(n), /^#[0-9a-f]{6}$/, `${id} place ${n}`);
  }
  assert.equal(exampleColours({ blank: true }, null).size, 0);
});

// A pen that writes down everything asked of it.
function recorder() {
  const calls = [];
  const pen = new Proxy({}, {
    get: (_, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : (...args) => { calls.push([k, ...args]); },
    set: (_, k, v) => { calls.push([`set ${k}`, v]); return true; },
  });
  return { pen, calls };
}
const every = fn => {
  for (const { id, from, plate } of KINDS) for (let seed = 1; seed <= 6; seed++) {
    for (const big of from ? [false] : [true, false]) fn(drawnId(id, seed, big));
    if (plate) fn(drawnId(id, seed, false, true));
  }
};
const plain = id => { const r = recorder(); sketch(r.pen, id, 1); return r.calls; };

test('colouring the example leaves ordinary pages drawn exactly as before', () => {
  every(id => {
    const before = plain(id);
    const fills = new Set(before.filter(c => c[0] === 'set fillStyle' || c[0] === 'set strokeStyle').map(c => c[1]));
    assert.deepEqual([...fills].sort(), ['#2b2118', '#ffffff'], id);
    const r = recorder();
    exampleColours(drawnPage(id), { w: 4, h: 3, map: new Uint8Array(12).fill(1) }, () => ({ getContext: () => r.pen }));
    const shape = calls => calls.filter(c => !c[0].startsWith('set ') && c[0] !== 'getImageData');
    assert.deepEqual(shape(r.calls), shape(before), `${id}: the same lines, in colour`);
    const coloured = r.calls.filter(c => c[0] === 'set fillStyle').slice(1).map(c => c[1]);
    assert.ok(!coloured.includes('#ffffff') && !coloured.includes(undefined), `${id}: every shape is given a colour`);
    assert.deepEqual(plain(id), before, `${id}: nothing left set afterwards`);
  });
});

test('a tapped example is put away by a touch anywhere else, before the control acts', () => {
  const code = read('js/painting.js').toString();
  assert.match(code, /scope\.on\(el, 'click', event => \{ if \(latched && !peek\.contains\(event\.target\)\) unshow\(\); \}, true\)/);
  assert.match(code, /show\(\); latched = easel\.showing;/);
});

test("the lion's eye whites are parts of their own, shown white", () => {
  const { regions } = JSON.parse(read('pages/lion/page.json'));
  const whites = STARTERS.lion['#fdfdf8'];
  assert.deepEqual(whites, [25, 26]);
  for (const id of whites) assert.ok(regions.some(r => r.id === id), `part ${id}`);
});
