// The meshes of the building site: digger links, crane, blocks, earth and the things round the yard. Pure.
import { Mesh } from './geom.js';
import { COL, PAINT } from './palette.js';
import { chain, move, rotX, rotZ } from './math.js';
import { GRID, L, nodeAt, BLOCK } from './site-sim.js';

const YELLOW = PAINT.sun, DARK = COL.dark, STEEL = COL.chrome, SOIL = COL.soil, DUG = [0.36, 0.22, 0.12];

export const BLOCK_COLOUR = { cube: PAINT.red, drum: PAINT.sea, beam: PAINT.leaf, roof: PAINT.plum };

// A box lying along +z from the joint.
const beam = (m, len, w, h, colour, shine = 0.6, y = 0, x = 0) => m.box(x, y, len / 2, w, h, len, colour, shine);
const joint = (m, z, r, width) => m.put(chain(move(0, 0, z), rotZ(Math.PI / 2)), p => p.tube(0, 0, -width / 2, width / 2, r, r, DARK, 10, 0.5));

export function diggerRig() {
  const base = new Mesh();
  for (const x of [-0.95, 0.95]) {
    base.box(x, 0.34, 0, 0.55, 0.55, 2.5, DARK, 0.2);
    for (const z of [-1.25, 1.25]) base.put(chain(move(x, 0.34, z), rotZ(Math.PI / 2)), m => m.tube(0, 0, -0.29, 0.29, 0.34, 0.34, COL.tyre, 12));
    for (let z = -1.3; z <= 1.3; z += 0.34) base.box(x, 0.66, z, 0.62, 0.07, 0.16, COL.tyre);
  }
  base.box(0, 0.5, 0, 1.4, 0.3, 1.4, DARK, 0.3);

  const house = new Mesh();
  house.box(0, 0.95, -0.35, 1.9, 0.55, 2.1, YELLOW, 0.8);
  house.box(0, 1.05, -1.55, 1.9, 0.75, 0.45, DARK, 0.3);
  house.box(0.5, 1.75, -0.15, 0.85, 1.05, 1.15, YELLOW, 0.8);
  house.box(0.5, 1.85, 0.43, 0.7, 0.7, 0.04, COL.glass, 1);
  house.box(0.93, 1.85, -0.15, 0.04, 0.7, 0.95, COL.glass, 1);
  house.box(0.5, 2.31, -0.15, 0.95, 0.09, 1.25, DARK, 0.4);
  house.box(-0.55, 1.4, -0.7, 0.55, 0.35, 0.9, YELLOW, 0.8);
  house.tube(-0.6, -1.05, 1.5, 2.1, 0.09, 0.09, DARK, 8);
  house.ball(0.5, 2.43, -0.15, 0.1, 0.1, 0.1, COL.amber, 8, 5, 0.5, 1);

  const boom = new Mesh();
  beam(boom, L.boom, 0.34, 0.42, YELLOW);
  boom.box(0, 0.2, L.boom * 0.45, 0.36, 0.3, 0.9, YELLOW, 0.6);
  joint(boom, 0, 0.2, 0.55);
  joint(boom, L.boom, 0.17, 0.5);

  const stick = new Mesh();
  beam(stick, L.stick, 0.26, 0.3, YELLOW);
  joint(stick, L.stick, 0.13, 0.5);

  // The cup is open on its under side, so it holds earth once it is curled back.
  const bucket = new Mesh(), len = L.bucket;
  bucket.box(0, 0.3, len * 0.42, 0.92, 0.1, len * 0.72, DARK, 0.6);
  bucket.box(0, 0.08, 0.08, 0.92, 0.48, 0.12, DARK, 0.6);
  for (const x of [-0.46, 0.46]) bucket.box(x, 0.02, len * 0.42, 0.08, 0.56, len * 0.72, YELLOW, 0.6);
  bucket.box(0, -0.24, len * 0.8, 0.92, 0.07, 0.14, STEEL, 0.9);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) bucket.box(x, -0.24, len * 0.94, 0.09, 0.06, 0.2, STEEL, 0.9);

  const load = new Mesh();
  load.ball(0, 0, 0, 0.43, 0.3, 0.36, SOIL, 10, 6);
  // Heaped above the rim, so a full bucket is plainly full.
  for (const [x, y, z, r] of [[-0.19, -0.27, -0.05, 0.23], [0.18, -0.31, 0.07, 0.25], [0, -0.23, 0.2, 0.2]]) load.ball(x, y, z, r, r * 0.9, r, COL.trunk, 8, 5);

  const ram = new Mesh();
  ram.put(rotX(Math.PI / 2), m => m.tube(0, 0, 0, 1, 0.075, 0.075, STEEL, 8, 0.9));

  return [
    { name: 'base', mesh: base },
    { name: 'house', mesh: house },
    { name: 'boom', parent: 'house', mesh: boom, at: [0, L.base, L.lead] },
    { name: 'stick', parent: 'boom', mesh: stick, at: [0, 0, L.boom] },
    { name: 'bucket', parent: 'stick', mesh: bucket, at: [0, 0, L.stick] },
    { name: 'load', parent: 'bucket', mesh: load, at: [0, 0.04, L.bucket * 0.45] },
    { name: 'ram', mesh: null, ram },
  ];
}

// The ground that can be dug, built from the heights. Dug and piled earth shows as bare soil.
export function earthMesh(h) {
  const m = new Mesh(), n = GRID.n;
  const p = (i, j) => { const [x, z] = nodeAt(i, j); return [x, h[j * n + i], z]; };
  const look = (a, b, c) => {
    const mean = (a[1] + b[1] + c[1]) / 3;
    if (mean < -0.02) return mean < -0.5 ? DUG : SOIL;
    if (mean > 0.02) return mean > 0.7 ? COL.trunk : SOIL;
    return null;
  };
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
    const a = p(i, j), b = p(i, j + 1), c = p(i + 1, j + 1), d = p(i + 1, j);
    const flat = (i + j) % 2 ? COL.pave2 : COL.pave;
    m.tri(a, b, c, look(a, b, c) ?? flat);
    m.tri(a, c, d, look(a, c, d) ?? flat);
  }
  return m;
}

function fencePiece(m, x, z, along) {
  const w = along ? 1.9 : 0.08, d = along ? 0.08 : 1.9;
  m.box(x, 0.75, z, w, 0.12, d, COL.white, 0.2);
  m.box(x, 0.45, z, w, 0.12, d, COL.red, 0.2);
  for (const s of [-0.9, 0.9]) m.box(x + (along ? s : 0), 0.45, z + (along ? 0 : s), 0.1, 0.9, 0.1, COL.dark);
}
function tree(m, x, z) {
  m.tube(x, z, 0, 1.2, 0.18, 0.14, COL.trunk, 7);
  m.ball(x, 2, z, 1, 1.1, 1, COL.leaf, 9, 6);
}

// The yard round the digging ground: grass outside, a road for the tipper, a hut, cones and trees.
export function yardMesh(side) {
  const m = new Mesh(), g = GRID.half, far = 60;
  for (const [x0, z0, x1, z1] of [[-far, -far, far, -g], [-far, g, far, far], [-far, -g, -g, g], [g, -g, far, g]]) m.slab(x0, z0, x1, z1, 0, COL.grass);
  const rx = side * 4.6;
  m.slab(rx - 1.7, g, rx + 1.7, 15, 0.01, COL.asphalt);
  // Where the tipper stops to tip.
  for (let k = 0; k < 6; k++) m.slab(rx - 1.5 + k * 0.5, 9.2, rx - 1.25 + k * 0.5, 9.5, 0.03, COL.line);
  for (const x of [rx - 2.1, rx + 2.1]) for (const z of [8.4, 11.6]) {
    m.tube(x, z, 0, 0.55, 0.22, 0.04, COL.amber, 10);
    m.box(x, 0.03, z, 0.5, 0.06, 0.5, COL.dark);
  }
  const hx = -side * 10.5;
  m.box(hx, 1.2, -5, 2.6, 2.4, 3.4, COL.walls[3], 0.2);
  m.box(hx, 2.52, -5, 2.9, 0.25, 3.7, COL.roofs[1], 0.3);
  m.box(hx + side * 1.32, 0.9, -5.6, 0.05, 1.6, 0.8, COL.door);
  for (let k = -3; k <= 3; k++) fencePiece(m, k * 2.2, -9.2, true);
  for (let k = -3; k <= 2; k++) fencePiece(m, -side * 8.8, k * 2.2 + 1, false);
  for (const [x, z] of [[-13, 8], [12, 16], [-9, 15], [3, 19], [-18, -8], [16, -10], [8, -16], [-6, -17]]) tree(m, x, z);
  return m;
}

// The fence the plan puts up first.
export function ringFence() {
  const m = new Mesh();
  for (let k = -3; k <= 3; k++) fencePiece(m, k * 2.1, 7.9, true);
  return m;
}

export const CRANE_HIGH = 6.4;
export function craneMast(m = new Mesh()) {
  m.box(0, 0.2, 0, 1.8, 0.4, 1.8, COL.stone);
  for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) m.box(x, CRANE_HIGH / 2, z, 0.14, CRANE_HIGH, 0.14, YELLOW, 0.6);
  for (let y = 0.8; y < CRANE_HIGH; y += 0.8) {
    for (const s of [-0.3, 0.3]) { m.box(0, y, s, 0.6, 0.09, 0.09, YELLOW); m.box(s, y, 0, 0.09, 0.09, 0.6, YELLOW); }
  }
  return m;
}
export function craneJib() {
  const m = new Mesh(), len = 5.9;
  for (const x of [-0.18, 0.18]) m.box(x, 0, len / 2 - 0.4, 0.08, 0.1, len + 0.8, YELLOW, 0.6);
  m.box(0, 0.4, len / 2 - 0.4, 0.08, 0.08, len, YELLOW, 0.6);
  for (let z = 0; z < len; z += 0.55) m.box(0, 0.19, z, 0.04, 0.45, 0.04, YELLOW);
  // The counterweight is kept short, small and pale, so it never hides a block or its place.
  m.box(0, 0, -0.75, 0.14, 0.14, 0.8, YELLOW);
  m.box(0, -0.05, -1.15, 0.5, 0.32, 0.45, COL.stone);
  m.box(0.45, -0.3, 0.1, 0.55, 0.6, 0.7, YELLOW, 0.8);
  m.box(0.45, -0.22, 0.47, 0.45, 0.35, 0.03, COL.glass, 1);
  m.tube(0, 0, 0.4, 0.9, 0.12, 0.03, DARK, 8);
  return m;
}
export const trolleyMesh = () => new Mesh().box(0, -0.14, 0, 0.6, 0.18, 0.45, DARK, 0.5);
export const cableMesh = () => new Mesh().box(0, 0.5, 0, 0.08, 1, 0.08, DARK);
export function hookMesh() {
  const m = new Mesh();
  m.box(0, 0.24, 0, 0.3, 0.22, 0.2, COL.red, 0.6);
  m.box(0, 0.08, 0, 0.06, 0.16, 0.06, STEEL, 0.9);
  m.box(0.06, 0.02, 0, 0.16, 0.05, 0.06, STEEL, 0.9);
  return m;
}

// Every block stands on y = 0 and is one BLOCK high; each shape is told apart without its colour.
export function blockMesh(shape, heavy) {
  const m = new Mesh(), c = BLOCK_COLOUR[shape], h = BLOCK;
  if (shape === 'cube') {
    m.box(0, h / 2, 0, 0.95, h, 0.95, c, 0.3);
    m.box(0, h / 2, 0.485, 0.45, 0.45, 0.02, COL.glass, 1);
  } else if (shape === 'drum') {
    m.tube(0, 0, 0, h, 0.52, 0.52, c, 16, 0.3);
    for (const y of [0.2, 0.8]) m.tube(0, 0, y, y + 0.07, 0.55, 0.55, COL.white, 16);
  } else if (shape === 'beam') {
    m.box(0, 0.1, 0, 1.3, 0.2, 0.7, c, 0.3);
    m.box(0, 0.5, 0, 1.3, 0.6, 0.22, c, 0.3);
    m.box(0, h - 0.1, 0, 1.3, 0.2, 0.7, c, 0.3);
  } else {
    const a = [-0.65, 0, 0.5], b = [0.65, 0, 0.5], t = [0, h, 0.5];
    const d = [-0.65, 0, -0.5], e = [0.65, 0, -0.5], u = [0, h, -0.5];
    m.tri(a, b, t, c);
    m.tri(e, d, u, c);
    m.quad(b, e, u, t, c, 0.3);
    m.quad(d, a, t, u, c, 0.3);
  }
  if (heavy) {
    for (const x of [-0.42, 0.42]) for (const z of [-0.3, 0.3]) m.box(x, 0.07, z, 0.3, 0.15, 0.3, DARK);
    m.box(0, h * 0.5, 0, shape === 'roof' ? 0.75 : 1.36, 0.14, shape === 'beam' ? 0.74 : 1.06, DARK);
  }
  return m;
}

// The outline of the place a block belongs, drawn as thin edges in its colour.
export function ghostMesh(shape) {
  const m = new Mesh(), c = BLOCK_COLOUR[shape], t = 0.07;
  const w = shape === 'beam' || shape === 'roof' ? 1.35 : 1.05, d = shape === 'beam' ? 0.75 : 1.05;
  if (shape === 'drum') {
    for (let k = 0; k < 16; k += 1) {
      const a = k / 16 * Math.PI * 2;
      for (const y of [0.03, BLOCK]) m.box(Math.cos(a) * 0.58, y, Math.sin(a) * 0.58, t * 1.6, t, t * 1.6, c, 0, 1);
    }
    return m;
  }
  for (const y of [0.03, shape === 'roof' ? 0.03 : BLOCK]) {
    for (const z of [-d / 2, d / 2]) m.box(0, y, z, w, t, t, c, 0, 1);
    for (const x of [-w / 2, w / 2]) m.box(x, y, 0, t, t, d, c, 0, 1);
  }
  if (shape === 'roof') m.box(0, BLOCK, 0, t, t, d, c, 0, 1);
  for (const x of shape === 'roof' ? [0] : [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.box(x, BLOCK / 2, z, t, BLOCK, t, c, 0, 1);
  return m;
}

// Lights the edges of the block the hook can take.
export function litMesh(shape) {
  const m = new Mesh(), t = 0.11;
  const w = shape === 'beam' || shape === 'roof' ? 1.42 : 1.07, d = shape === 'beam' ? 0.87 : 1.12;
  if (shape === 'drum') {
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * Math.PI * 2;
      for (const y of [0.06, BLOCK]) m.box(Math.cos(a) * 0.59, y, Math.sin(a) * 0.59, t * 1.4, t, t * 1.4, COL.amber, 0, 1);
    }
    return m;
  }
  for (const y of [0.06, BLOCK]) {
    const roof = shape === 'roof' && y === BLOCK;
    for (const z of [-d / 2, d / 2]) if (!roof) m.box(0, y, z, w + t, t, t, COL.amber, 0, 1);
    for (const x of roof ? [0] : [-w / 2, w / 2]) m.box(x, y, 0, t, t, d, COL.amber, 0, 1);
  }
  for (const x of shape === 'roof' ? [0] : [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.box(x, BLOCK / 2, z, t, BLOCK, t, COL.amber, 0, 1);
  return m;
}

// Where the hook would come down.
export function dropRing() {
  const m = new Mesh();
  for (let k = 0; k < 16; k++) m.box(Math.sin(k / 16 * Math.PI * 2) * 0.62, 0, Math.cos(k / 16 * Math.PI * 2) * 0.62, 0.14, 0.05, 0.14, COL.red, 0, 1);
  return m;
}
export const dropDash = () => new Mesh().box(0, 0, 0, 0.09, 0.2, 0.09, COL.red, 0, 1);

export function reachRing(r) {
  const m = new Mesh();
  for (let k = 0; k < 48; k += 2) {
    const a = k / 48 * Math.PI * 2;
    m.box(Math.sin(a) * r, 0.04, Math.cos(a) * r, 0.22, 0.05, 0.22, COL.dark);
  }
  return m;
}

export function heapMesh() {
  const m = new Mesh();
  m.tube(0, 0, 0, 0.9, 1.5, 0.15, SOIL, 14);
  return m;
}
export const clodMesh = () => new Mesh().ball(0, 0, 0, 0.11, 0.1, 0.11, SOIL, 6, 4);
