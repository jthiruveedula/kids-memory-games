import { test } from 'node:test';
import assert from 'node:assert/strict';
import { called, drives, pose, stay } from '../coloring/js/drive.js';
import { DRAWN_VERSION, drawnId, drawnPage, readId, sketch } from '../coloring/js/draw.js';
import { BIRDS } from '../coloring/js/pages-birds.js';
import { WOODS } from '../coloring/js/pages-woods.js';
import { FARM } from '../coloring/js/pages-farm.js';
import { SAFARI } from '../coloring/js/pages-safari.js';
import { OCEAN } from '../coloring/js/pages-ocean.js';

const MOVES = ['fly', 'hop', 'swim', 'sway', 'float'];
const creatures = [BIRDS, WOODS, FARM, SAFARI, OCEAN].flat().filter(p => p.moves);
// The finer page, and the large one where there is one.
const ids = p => [false, true].filter(big => !big || !p.from).map(big => drawnId(p.id, 7, big));

// A canvas that writes down everything asked of it, and what layers open and close around.
function recorder(layers) {
  const log = [], events = [], made = {};
  let depth = 0;
  const g = new Proxy({}, {
    get(_, name) {
      if (name === 'layer') return layers ? n => events.push({ name: n, depth }) : undefined;
      if (name in made) return made[name];
      return (...args) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        log.push([name, ...args.filter(a => typeof a !== 'object')]);
      };
    },
    set(_, name, value) { made[name] = value; log.push([name, typeof value === 'object' ? 'object' : value]); return true; },
  });
  return { g, log, events };
}

test('creature pages are told apart from vehicles', () => {
  assert.ok(creatures.length >= 50);
  for (const p of creatures) {
    assert.ok(MOVES.includes(p.moves), `${p.id} moves ${p.moves}`);
    assert.ok(!p.wheels, `${p.id} cannot both drive and move`);
    for (const id of ids(p)) {
      assert.ok(drives(id), id);
      assert.equal(readId(id).kind.moves, p.moves);
    }
  }
});

test('the body layer balances and never changes what is drawn', () => {
  for (const p of creatures) for (const id of ids(p)) {
    const on = recorder(true), off = recorder(false), again = recorder(false);
    sketch(on.g, id); sketch(off.g, id); sketch(again.g, id);
    assert.deepEqual(off.log, again.log, `${id} draws the same twice`);
    assert.deepEqual(on.log, off.log, `${id} draws the same with layers`);
    const open = [];
    let opened = 0;
    for (const e of on.events) {
      if (e.name) { assert.ok(e.name === 'body' || e.name === 'part', id); open.push(e.depth); if (e.name === 'body') opened++; }
      else assert.equal(open.pop(), e.depth, `${id} closes at the depth it opened`);
    }
    assert.equal(open.length, 0, `${id} leaves a layer open`);
    assert.ok(opened > 0, `${id} has no body`);
  }
});

test('every move ends at home', () => {
  for (const m of MOVES) {
    assert.deepEqual(pose(m, 1), { x: 0, y: 0, turn: 0, sx: 1, sy: 1 });
    for (let p = 0; p < 1; p += 0.05) assert.ok(Object.values(pose(m, p)).every(Number.isFinite), m);
  }
});

test('a creature seen from the side travels head first and never tips', () => {
  for (const m of MOVES) for (const faces of [-1, 1]) {
    let was = pose(m, 0, faces).x;
    for (let p = 0.02; p <= 1; p += 0.02) {
      const at = pose(m, p, faces);
      assert.ok((at.x - was) * faces >= -1e-9, `${m} backs up`);
      assert.equal(at.turn, 0);
      was = at.x;
    }
  }
});

test('the big animals wake too, the painted elephant among them', () => {
  for (const kind of ['rhino', 'tiger', 'leopard', 'gorilla', 'orangutan', 'crocodile', 'lions']) assert.ok(drives(drawnId(kind, 7, false)), kind);
  assert.ok(drives('elephant'));
});

test('only the pages drawn again start fresh, so other half-done pictures are kept', () => {
  const version = id => drawnPage(drawnId(id, 7, false)).packVersion;
  assert.equal(version('pig'), DRAWN_VERSION + 1);
  assert.equal(version('leopard'), DRAWN_VERSION);
});

test('a call never turns a side-on creature round: it goes on ahead and comes back from behind', () => {
  for (const faces of [-1, 1]) for (const dx of [-240, -60, 60, 240]) {
    let was = 0, there = false;
    for (let p = 0; p <= 1; p += 0.002) {
      const { x } = called(dx, p, faces), step = (x - was) * faces;
      // The one jump back is made out of sight, from one side of the card to the other.
      if (step < -1e-9) assert.ok(Math.abs(was) > 500 && Math.abs(x) > 500, `backs up from ${was} to ${x}`);
      there ||= Math.abs(x - dx) < 1;
      was = x;
    }
    assert.ok(there, `never reaches ${dx}`);
    assert.equal(called(dx, 1, faces).x, 0);
  }
});

test('a tap on the creature is answered where it stands', () => {
  for (const m of MOVES) {
    for (let p = 0; p <= 1; p += 0.05) assert.equal(stay(m, p).x, 0);
    assert.deepEqual(stay(m, 1), pose(m, 1));
  }
});
