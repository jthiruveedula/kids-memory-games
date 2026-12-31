// The town that stands still: roads, pavements, buildings, trees and parked cars. Pure.
// It is built in squares so that squares out of sight can be left undrawn.
import { Mesh, GLOW } from './geom.js';
import { COL, PAINT } from './palette.js';
import { addCar, BODY_NAMES } from './car-model.js';
import { buildNet, nodeAt, linked, point, heading, angleOf, SPACING, HALF, CORNER, PAVEMENT, STOPLINE, MID } from './net.js';
import { move, rotY, rotZ, chain } from './math.js';
import { seeded, int, one } from '../engine/random.js';

const KERB_H = 0.13;
const EDGE = HALF + PAVEMENT;
const SIZE = SPACING;
const INK = { home: COL.door, school: COL.amber, bakery: COL.amber, toys: COL.red, park: COL.green, library: PAINT.sea, fire: COL.red, icecream: PAINT.pink };

// Where the red, amber and green lamps sit on a traffic light, from the top.
export const LAMP_Y = [3.68, 3.2, 2.72];
function signalPost(o) {
  o.tube(0, 0, 0, 2.5, 0.09, 0.07, COL.dark, 8);
  o.box(0, 3.2, 0, 0.66, 1.62, 0.3, COL.dark, 0.4);
  // A pale rim, so the head stands out against trees and houses.
  o.box(0, 3.2, -0.05, 0.76, 1.72, 0.14, COL.lineY, 0.3);
  for (const y of LAMP_Y) {
    o.box(0, y + 0.23, 0.24, 0.46, 0.05, 0.2, COL.dark, 0.3);
    o.ball(0, y, 0.15, 0.18, 0.18, 0.03, COL.seat, 12, 6, 0.7);
  }
}

export function buildWorld(town) {
  const net = buildNet(town);
  const rng = seeded(town.seed + 7);
  const chunks = new Map();
  const at = (x, z) => {
    const key = `${Math.round(x / SIZE)},${Math.round(z / SIZE)}`;
    if (!chunks.has(key)) chunks.set(key, new Mesh());
    return chunks.get(key);
  };
  const flat = (x0, z0, x1, z1, y, colour, glow = GLOW.ground) => at((x0 + x1) / 2, (z0 + z1) / 2).slab(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y, colour, 0, glow);
  const w = (town.cols - 1) * SPACING, d = (town.rows - 1) * SPACING;

  // Grass under everything, far enough out to meet the haze.
  for (let x = -SIZE * 2; x < w + SIZE * 2; x += SIZE / 2) for (let z = -SIZE * 2; z < d + SIZE * 2; z += SIZE / 2) {
    flat(x, z, x + SIZE / 2, z + SIZE / 2, -0.02, rng() < 0.3 ? COL.grass2 : COL.grass);
  }

  // A box of pavement with a lighter kerb stone along the named sides.
  const pave = (x0, z0, x1, z1) => {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    const m = at((x0 + x1) / 2, (z0 + z1) / 2);
    const along = x1 - x0 > z1 - z0;
    const n = Math.max(1, Math.round((along ? x1 - x0 : z1 - z0) / 2.6));
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      const colour = i % 2 ? COL.pave : COL.pave2;
      m.slab(along ? x0 + (x1 - x0) * a : x0, along ? z0 : z0 + (z1 - z0) * a, along ? x0 + (x1 - x0) * b : x1, along ? z1 : z0 + (z1 - z0) * b, KERB_H, colour, 0, GLOW.ground);
    }
  };
  const kerb = (ax, az, bx, bz, ox, oz) => {
    // The face of the kerb and its stone lip; (ox, oz) points away from the road.
    const m = at((ax + bx) / 2, (az + bz) / 2);
    const face = [[ax, 0, az], [bx, 0, bz], [bx, KERB_H, bz], [ax, KERB_H, az]];
    const out = (bx - ax) * oz - (bz - az) * ox > 0;
    m.quad(...(out ? face.slice().reverse() : face), COL.kerb);
    const lip = [[ax, KERB_H + 0.004, az], [bx, KERB_H + 0.004, bz], [bx + ox * 0.22, KERB_H + 0.004, bz + oz * 0.22], [ax + ox * 0.22, KERB_H + 0.004, az + oz * 0.22]];
    m.quad(...(out ? lip.slice().reverse() : lip), COL.kerb);
  };

  const far = HALF + CORNER;
  for (const node of net.nodes) {
    const open = (dx, dz) => { const o = nodeAt(net, node.i + dx, node.j + dz); return Boolean(o) && linked(net, node.id, o.id); };
    const { x, z } = node;
    flat(x - HALF, z - HALF, x + HALF, z + HALF, 0, COL.asphalt);
    // Each corner: a rounded kerb where two streets meet, a square one otherwise.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = open(sx, 0), b = open(0, sz);
      if (a && b) {
        const cx = x + sx * far, cz = z + sz * far;
        const arc = Array.from({ length: 7 }, (_, i) => { const t = i / 6 * Math.PI / 2; return [cx - sx * Math.sin(t) * CORNER, cz - sz * Math.cos(t) * CORNER]; });
        const up = (p, y) => [p[0], y, p[1]];
        const tri = (hub, p, q, y, colour) => {
          const nUp = (q[1] - hub[1]) * (p[0] - hub[0]) - (q[0] - hub[0]) * (p[1] - hub[1]);
          // Anticlockwise from above, or the piece is lit from underneath.
          if (nUp < 0) at(x, z).tri(up(hub, y), up(p, y), up(q, y), colour, 0, GLOW.ground);
          else at(x, z).tri(up(hub, y), up(q, y), up(p, y), colour, 0, GLOW.ground);
        };
        const hub = [x + sx * HALF, z + sz * HALF];
        for (let i = 0; i < 6; i++) {
          tri(hub, arc[i], arc[i + 1], 0.001, COL.asphalt);
          tri([x + sx * EDGE, z + sz * EDGE], arc[i], arc[i + 1], KERB_H, COL.pave);
          kerb(arc[i][0], arc[i][1], arc[i + 1][0], arc[i + 1][1], (cx - arc[i][0]) / CORNER, (cz - arc[i][1]) / CORNER);
        }
        // The straight ends between the arms and the arc.
        flat(x + sx * HALF, z + sz * HALF, x + sx * far, z + sz * HALF, 0, COL.asphalt);
        pave(x + sx * far, z + sz * HALF, x + sx * EDGE, z + sz * EDGE);
        pave(x + sx * HALF, z + sz * far, x + sx * far, z + sz * EDGE);
      } else {
        // Along a closed side the pavement runs straight past.
        pave(x + sx * HALF, z + sz * HALF, x + sx * EDGE, z + sz * EDGE);
        if (a) pave(x + sx * HALF, z + sz * HALF, x + sx * far, z + sz * EDGE);
        if (b) pave(x + sx * HALF, z + sz * HALF, x + sx * EDGE, z + sz * far);
      }
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (open(dx, dz)) continue;
      const px = x + dx * HALF, pz = z + dz * HALF, rx = -dz, rz = dx;
      pave(px - rx * HALF, pz - rz * HALF, px + rx * HALF + dx * PAVEMENT, pz + rz * HALF + dz * PAVEMENT);
      kerb(px - rx * HALF, pz - rz * HALF, px + rx * HALF, pz + rz * HALF, dx, dz);
    }
  }

  for (const e of net.edges) {
    const dir = heading(net, e.a, e.b), r = [-dir[1], dir[0]];
    const P = (s, c) => point(net, e.a, e.b, s, c);
    const strip = (s0, s1, c0, c1, y, colour) => { const p = P(s0, c0), q = P(s1, c1); flat(p[0], p[1], q[0], q[1], y, colour); };
    strip(HALF, SPACING - HALF, -HALF, HALF, 0, COL.asphalt);
    for (const side of [-1, 1]) {
      const p = P(far, side * HALF), q = P(SPACING - far, side * HALF), u = P(SPACING - far, side * EDGE);
      pave(p[0], p[1], u[0], u[1]);
      kerb(p[0], p[1], q[0], q[1], r[0] * side, r[1] * side);
      strip(far, SPACING - far, side * (HALF - 0.35), side * (HALF - 0.23), 0.006, COL.line);
    }
    const zebra = town.zebras.includes(e.id);
    // Dashes down the middle, or one unbroken line near junctions.
    for (let s = far + 1; s < SPACING - far - 2; s += 4) {
      if (zebra && s > MID - 5 && s < MID + 3) continue;
      if (!e.dir) strip(s, s + 2, -0.07, 0.07, 0.007, COL.line);
    }
    if (e.dir) {
      // One way: big white arrows on the road and a blue sign at each end.
      const from = e.dir === 1 ? e.a : e.b, to = e.dir === 1 ? e.b : e.a;
      for (const s of [MID - 9, MID + 9]) {
        const m = at(...point(net, from, to, s, 0));
        const Q = (ds, c) => { const p = point(net, from, to, s + ds, c); return [p[0], 0.008, p[1]]; };
        for (const lane of [-2.2, 2.2]) {
          m.quad(Q(-1.6, lane - 0.14), Q(-1.6, lane + 0.14), Q(0.2, lane + 0.14), Q(0.2, lane - 0.14), COL.line, 0, GLOW.ground);
          m.tri(Q(0.2, lane - 0.5), Q(0.2, lane + 0.5), Q(1.5, lane), COL.line, 0, GLOW.ground);
        }
      }
      for (const [s, ok] of [[far + 1, true], [SPACING - far - 1, false]]) {
        const [sx, sz] = point(net, from, to, s, HALF + 0.6);
        const m = at(sx, sz);
        m.put(chain(move(sx, 0, sz), rotY(angleOf(heading(net, from, to)) + Math.PI)), o => {
          o.tube(0, 0, 0, 2.3, 0.05, 0.05, COL.stone, 6);
          if (ok) {
            o.box(0, 2.55, 0, 0.62, 0.62, 0.06, PAINT.sea, 0.3);
            o.box(0, 2.47, 0.04, 0.1, 0.3, 0.02, COL.white);
            o.tri([-0.18, 2.6, 0.05], [0.18, 2.6, 0.05], [0, 2.8, 0.05], COL.white);
          } else {
            o.box(0, 2.55, 0, 0.62, 0.62, 0.06, COL.red, 0.3);
            o.box(0, 2.55, 0.04, 0.42, 0.11, 0.02, COL.white);
          }
        });
      }
    }
    if (zebra) {
      for (let c = -HALF + 0.55; c < HALF - 0.5; c += 1.1) strip(MID - 1.4, MID + 1.4, c, c + 0.55, 0.009, COL.white);
      for (const [s, side] of [[MID - 2.6, 1], [MID + 2.6, -1]]) strip(s - 0.12, s + 0.12, side * 0.1, side * (HALF - 0.4), 0.008, COL.line);
      // A lamp post with a yellow globe marks the crossing.
      for (const side of [-1, 1]) {
        const [bx, bz] = point(net, e.a, e.b, MID + side * 1.9, side * (HALF + 0.55));
        const m = at(bx, bz);
        m.tube(bx, bz, 0, 2.4, 0.07, 0.06, COL.dark, 8);
        for (let k = 0; k < 4; k++) m.tube(bx, bz, 0.3 + k * 0.5, 0.55 + k * 0.5, 0.08, 0.08, COL.white, 8);
        m.ball(bx, 2.62, bz, 0.24, 0.24, 0.24, COL.lineY, 10, 7, 0.5, GLOW.on);
      }
    }
  }

  // Traffic lights: a post on the near right of each way in, and a line to stop at.
  const signals = [];
  for (const id of town.lights) {
    const node = net.nodes[id];
    for (const from of node.next) {
      const e = net.byPair.get(`${from},${id}`);
      if (e.dir && (e.dir === 1 ? e.b : e.a) !== id) continue;
      const q = (s, c) => point(net, from, id, s, c);
      const a = q(SPACING - STOPLINE - 0.1, 0.15), b = q(SPACING - STOPLINE + 0.25, HALF - 0.4);
      flat(a[0], a[1], b[0], b[1], 0.01, COL.white);
      const yaw = angleOf(heading(net, from, id)) + Math.PI; // the face looks back at the driver
      // One head at the line and a second across the junction, still in view when the car has stopped.
      for (const along of [SPACING - STOPLINE + 0.4, SPACING + HALF + 0.7]) {
        const [px, pz] = q(along, HALF + 0.6);
        at(px, pz).put(chain(move(px, 0, pz), rotY(yaw)), signalPost);
        signals.push({ node: id, from, x: px, z: pz, yaw });
      }
    }
  }

  // Places to drive to, then homes, then green things in whatever room is left.
  const taken = [];
  const free = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r);
  const clear = (x, z, r) => free(x, z, r) && net.edges.every(e => {
    const p = net.nodes[e.a], q = net.nodes[e.b];
    const dx = Math.max(Math.min(p.x, q.x) - x, 0, x - Math.max(p.x, q.x));
    const dz = Math.max(Math.min(p.z, q.z) - z, 0, z - Math.max(p.z, q.z));
    return Math.hypot(dx, dz) > EDGE + r - 0.4;
  });
  const places = town.stops.map((stop, i) => {
    // Beside the middle of the street, on whichever side has room.
    const sides = [1, -1].map(side => ({ side, p: point(net, stop.a, stop.b, MID, side * (EDGE + 5.4)) }));
    const pick = sides.find(s => free(s.p[0], s.p[1], 6)) ?? sides[0];
    const [x, z] = pick.p;
    const out = heading(net, stop.a, stop.b), r = [-out[1], out[0]];
    const yaw = angleOf([-r[0] * pick.side, -r[1] * pick.side]); // the front faces the street
    at(x, z).put(chain(move(x, 0, z), rotY(yaw)), m => placeBuilding(m, stop.kind, rng));
    taken.push([x, z, 6.2]);
    const bay = point(net, stop.a, stop.b, MID, pick.side * (HALF - 0.9));
    return { i, kind: stop.kind, x, z, bay: { x: bay[0], z: bay[1], h: angleOf(out) } };
  });

  // Painted bays in front of each place.
  for (const p of places) {
    at(p.bay.x, p.bay.z).put(chain(move(p.bay.x, 0.011, p.bay.z), rotY(p.bay.h)), m => {
      for (const x of [-0.75, 0.75]) m.slab(x - 0.06, -3, x + 0.06, 3, 0, COL.lineY, 0, GLOW.ground);
      for (const z of [-3, 3]) m.slab(-0.75, z - 0.06, 0.75, z + 0.06, 0, COL.lineY, 0, GLOW.ground);
    });
  }

  let parked = 0;
  const houses = [];
  for (const e of net.edges) {
    const dir = heading(net, e.a, e.b), r = [-dir[1], dir[0]];
    for (const side of [1, -1]) for (const s of [12, 24]) {
      const [x, z] = point(net, e.a, e.b, s, side * (EDGE + 4.6));
      if (!clear(x, z, 3.8)) continue;
      taken.push([x, z, 3.9]);
      const yaw = angleOf([-r[0] * side, -r[1] * side]);
      const shop = rng() < 0.22;
      houses.push([x, z]);
      at(x, z).put(chain(move(x, 0, z), rotY(yaw)), m => (shop ? shopFront(m, rng) : house(m, rng)));
      // Some keep a car on the drive.
      const [cx, cz] = point(net, e.a, e.b, s + 5, side * (EDGE + 3));
      if (parked < 6 && rng() < 0.22 && clear(cx, cz, 1.5)) {
        parked++;
        taken.push([cx, cz, 1.8]);
        const paint = PAINT[one(rng, Object.keys(PAINT))];
        const m = at(cx, cz);
        m.slab(cx - 1.7, cz - 1.7, cx + 1.7, cz + 1.7, 0.01, COL.pave2, 0, GLOW.ground);
        const start = m.data.length;
        addCar(m, one(rng, BODY_NAMES), chain(move(cx, 0, cz), rotY(yaw + (rng() < 0.5 ? 0 : Math.PI))));
        for (let k = start; k < m.data.length; k += 11) {
          if (m.data[k + 10] === GLOW.paint) { m.data[k + 6] = paint[0]; m.data[k + 7] = paint[1]; m.data[k + 8] = paint[2]; m.data[k + 10] = 0; }
          else if (m.data[k + 10] !== GLOW.glass) m.data[k + 10] = 0;
        }
      }
    }
    // Trees and lamp posts along the pavement.
    for (const [s, side, lampPost] of [[10, 1, false], [27, 1, true], [15, -1, true], [30, -1, false]]) {
      const [x, z] = point(net, e.a, e.b, s, side * (EDGE - 0.6));
      if (Math.abs(s - MID) < 4) continue;
      const m = at(x, z);
      if (lampPost) {
        const [tx, tz] = point(net, e.a, e.b, s, side * (EDGE - 1.5));
        m.tube(x, z, KERB_H, 4.2, 0.08, 0.05, COL.dark, 6);
        m.box((x + tx) / 2, 4.2, (z + tz) / 2, Math.abs(tx - x) + 0.1, 0.08, Math.abs(tz - z) + 0.1, COL.dark);
        m.ball(tx, 4.1, tz, 0.2, 0.12, 0.2, COL.lamp, 8, 5, 0.6);
      } else if (rng() < 0.85) tree(m, x, z, 0.75 + rng() * 0.25, rng);
    }
  }
  // Gardens, parks and the edge of town.
  for (let x = -SIZE * 1.5; x < w + SIZE * 1.5; x += 7) for (let z = -SIZE * 1.5; z < d + SIZE * 1.5; z += 7) {
    const px = x + rng() * 3, pz = z + rng() * 3;
    if (rng() < 0.45 && clear(px, pz, 2)) {
      taken.push([px, pz, 1.6]);
      tree(at(px, pz), px, pz, 0.9 + rng() * 0.7, rng);
    } else if (rng() < 0.2 && clear(px, pz, 1)) {
      const m = at(px, pz);
      for (let k = 0; k < 4; k++) m.ball(px + rng() * 2, 0.08, pz + rng() * 2, 0.12, 0.12, 0.12, one(rng, [COL.lineY, COL.red, COL.white, PAINT.pink]), 5, 3);
      m.ball(px, 0.25, pz, 0.7, 0.45, 0.7, COL.leaf2, 8, 5);
    }
  }
  // Low hills all round, so the town sits in the country.
  const cx = w / 2, cz = d / 2, ring = Math.max(w, d) / 2 + SIZE * 2.3;
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2 + rng() * 0.2;
    const x = cx + Math.cos(a) * ring, z = cz + Math.sin(a) * ring;
    at(x, z).ball(x, -2, z, 18 + rng() * 14, 7 + rng() * 9, 18 + rng() * 14, COL.hill, 12, 6, 0, GLOW.ground);
  }

  const out = [...chunks.values()].map(m => {
    const data = m.array();
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < data.length; i += 11) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], data[i + k]); hi[k] = Math.max(hi[k], data[i + k]); }
    const center = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2);
    return { data, center, radius: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 };
  });
  return { chunks: out, signals, places, bounds: { x: cx, z: cz, half: Math.max(w, d) / 2 + 26 }, houses: houses.length };
}

function tree(m, x, z, k, rng) {
  if (rng() < 0.2) {
    m.tube(x, z, 0, 1.1 * k, 0.14 * k, 0.12 * k, COL.trunk, 6);
    for (let i = 0; i < 3; i++) m.tube(x, z, (0.9 + i * 0.8) * k, (2.2 + i * 0.8) * k, (1.3 - i * 0.3) * k, 0.05, COL.pine, 9);
    return;
  }
  m.tube(x, z, 0, 2 * k, 0.17 * k, 0.1 * k, COL.trunk, 6);
  const colour = rng() < 0.5 ? COL.leaf : COL.leaf2;
  // Many small leafy clumps make a ragged crown: darker underneath, lighter on top.
  const low = colour.map(v => v * 0.72), high = colour.map(v => Math.min(1, v * 1.16));
  m.ball(x, 2.85 * k, z, 1.0 * k, 0.95 * k, 1.0 * k, colour, 8, 5);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + rng(), up = i < 3 ? -0.45 : i < 7 ? 0.15 : 0.8;
    const out = (up > 0.5 ? 0.35 : 0.9) * k, r = (0.45 + rng() * 0.2) * k;
    m.ball(x + Math.cos(a) * out, (2.85 + up * 0.9) * k, z + Math.sin(a) * out, r, r * 0.85, r, up < 0 ? low : up > 0.5 ? high : colour, 7, 4);
  }
}

// Buildings face +z, towards their street.
function windowAt(m, x, y, z, wide = 1, tall = 1.1, side = false) {
  const put = side ? chain(move(x, y, z), rotY(Math.sign(x) * Math.PI / 2)) : move(x, y, z);
  m.put(put, o => {
    o.box(0, 0, 0.03, wide + 0.18, tall + 0.18, 0.06, COL.frame);
    o.box(0, 0, 0.07, wide, tall, 0.03, COL.pane, 1, GLOW.glass);
    o.box(0, 0, 0.095, 0.06, tall, 0.02, COL.frame);
    o.box(0, 0.08, 0.095, wide, 0.05, 0.02, COL.frame);
    o.box(0, -tall / 2 - 0.13, 0.12, wide + 0.3, 0.09, 0.2, COL.stone);
  });
}
function doorAt(m, x, z, colour) {
  m.box(x, 1.12, z + 0.03, 1.15, 2.24, 0.06, COL.frame);
  m.box(x, 1.05, z + 0.08, 0.95, 2.05, 0.04, colour, 0.4);
  m.ball(x + 0.3, 1.05, z + 0.13, 0.05, 0.05, 0.05, COL.chrome, 6, 4, 1);
  m.box(x, 0.06, z + 0.45, 1.5, 0.12, 0.8, COL.stone);
  m.box(x, 2.45, z + 0.3, 1.5, 0.1, 0.6, COL.frame);
}
// A pitched roof with its ridge along x.
function gable(m, w, d, y, rise, colour, wall) {
  const x = w / 2 + 0.3, z = d / 2 + 0.35;
  m.quad([-x, y, z], [x, y, z], [x, y + rise, 0], [-x, y + rise, 0], colour, 0.1);
  m.quad([x, y, -z], [-x, y, -z], [-x, y + rise, 0], [x, y + rise, 0], colour, 0.1);
  m.quad([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], COL.frame);
  m.tri([w / 2, y, d / 2], [w / 2, y, -d / 2], [w / 2, y + rise - 0.2, 0], wall);
  m.tri([-w / 2, y, -d / 2], [-w / 2, y, d / 2], [-w / 2, y + rise - 0.2, 0], wall);
  // Rows of tiles.
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    for (const s of [1, -1]) m.box(0, y + rise * t + 0.02, s * z * (1 - t), x * 2, 0.05, 0.08, colour);
  }
}
function house(m, rng) {
  const wall = one(rng, COL.walls), roof = one(rng, COL.roofs);
  const w = 5.2 + rng() * 1.4, d = 4.4 + rng(), floors = rng() < 0.7 ? 2 : 1;
  const h = floors * 2.7 + 0.2;
  m.box(0, h / 2, 0, w, h, d, wall);
  m.box(0, 0.2, 0, w + 0.1, 0.4, d + 0.1, COL.stone);
  gable(m, w, d, h, 1.5 + rng() * 0.6, roof, wall);
  m.box(w * 0.28, h + 1.3, -d * 0.18, 0.55, 1.3, 0.55, COL.walls[6]);
  const doorX = (rng() < 0.5 ? -1 : 1) * w * 0.22;
  doorAt(m, doorX, d / 2, one(rng, [COL.door, PAINT.sea, PAINT.leaf, PAINT.plum]));
  windowAt(m, -doorX, 1.45, d / 2, 1.5);
  if (floors > 1) for (const x of [-w * 0.25, w * 0.25]) windowAt(m, x, 4.1, d / 2);
  for (const sx of [-1, 1]) for (let f = 0; f < floors; f++) windowAt(m, sx * w / 2, 1.45 + f * 2.7, -0.3, 1, 1.1, true);
  // A low garden wall with a gap for the path.
  for (const sx of [-1, 1]) m.box(sx * (w / 4 + 0.6), 0.35, d / 2 + 2, w / 2 - 0.6, 0.5, 0.18, rng() < 0.5 ? COL.walls[6] : COL.leaf);
  m.slab(-0.6 + doorX, d / 2 + 0.8, 0.6 + doorX, d / 2 + 2, 0.015, COL.pave, 0, GLOW.ground);
}
function awning(m, w, y, z, colour) {
  const n = Math.round(w / 0.55);
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + i * w / n, x1 = x0 + w / n;
    const c = i % 2 ? COL.white : colour;
    m.quad([x0, y - 0.45, z + 0.9], [x1, y - 0.45, z + 0.9], [x1, y, z], [x0, y, z], c);
    m.quad([x0, y, z], [x1, y, z], [x1, y - 0.45, z + 0.9], [x0, y - 0.45, z + 0.9], c);
    m.box((x0 + x1) / 2, y - 0.53, z + 0.9, w / n - 0.04, 0.16, 0.02, c);
  }
}
function shopFront(m, rng) {
  const wall = one(rng, COL.walls), trim = one(rng, [COL.red, PAINT.sea, PAINT.leaf, PAINT.plum]);
  const w = 6.2, d = 4.6, h = 5.6;
  m.box(0, h / 2, 0, w, h, d, wall);
  m.box(0, h + 0.15, 0, w + 0.3, 0.3, d + 0.3, COL.stone);
  m.box(0, 0.25, d / 2 + 0.05, w - 0.4, 0.5, 0.1, trim);
  m.box(-0.9, 1.5, d / 2 + 0.04, 3.4, 2.1, 0.06, COL.frame);
  m.box(-0.9, 1.5, d / 2 + 0.08, 3.15, 1.9, 0.03, COL.pane, 1, GLOW.glass);
  for (let i = 0; i < 4; i++) m.ball(-2.1 + i * 0.8, 0.85, d / 2 + 0.13, 0.22, 0.2, 0.05, one(rng, [COL.lineY, COL.red, COL.amber, COL.white]), 7, 4);
  doorAt(m, 1.9, d / 2, trim);
  m.box(0, 3.05, d / 2 + 0.07, w - 0.6, 0.5, 0.1, trim);
  awning(m, w - 0.8, 2.75, d / 2 + 0.1, trim);
  for (const x of [-1.8, 0, 1.8]) windowAt(m, x, 4.4, d / 2, 0.95, 1.05);
}

// The big picture on each place, so it can be told apart without reading.
export function emblem(m, kind) {
  const ink = INK[kind];
  if (kind === 'home') { m.box(0, -0.2, 0, 1, 0.8, 0.2, COL.walls[5]); m.tri([-0.75, 0.2, 0.12], [0.75, 0.2, 0.12], [0, 0.9, 0.12], COL.red); m.box(0, -0.35, 0.11, 0.3, 0.5, 0.02, ink); }
  else if (kind === 'school') { m.box(0, -0.1, 0, 0.16, 1.4, 0.16, COL.chrome, 1); m.tri([0.08, 0.6, 0], [0.08, 0.05, 0], [1, 0.33, 0], COL.red); m.ball(0, 0.68, 0, 0.14, 0.14, 0.14, ink); }
  else if (kind === 'bakery') { m.ball(0, 0, 0, 0.95, 0.55, 0.45, ink, 12, 8); for (const x of [-0.4, 0, 0.4]) m.put(chain(move(x, 0.3, 0.3), rotZ(-0.5)), o => o.box(0, 0, 0, 0.12, 0.42, 0.14, COL.walls[1])); }
  else if (kind === 'toys') { m.ball(0, 0, 0, 0.75, 0.75, 0.6, ink, 14, 10, 0.5); m.ball(0, 0.05, 0, 0.77, 0.2, 0.62, COL.white, 14, 4); m.ball(0, 0.05, 0.5, 0.18, 0.18, 0.18, COL.lineY); }
  else if (kind === 'park') { m.tube(0, 0, -0.8, 0.1, 0.14, 0.1, COL.trunk, 8); m.ball(0, 0.35, 0, 0.8, 0.7, 0.45, ink, 12, 8); }
  else if (kind === 'library') { for (const [i, c] of [COL.red, ink, COL.lineY].entries()) { m.box(-0.55 + i * 0.55, -0.05 + i * 0.06, 0, 0.46, 1.25, 0.5, c); m.box(-0.55 + i * 0.55, 0.3 + i * 0.06, 0.26, 0.4, 0.1, 0.02, COL.white); } }
  else if (kind === 'fire') { m.ball(0, -0.1, 0, 0.6, 0.7, 0.3, COL.red, 12, 8); m.tube(0, 0, 0.2, 1, 0.42, 0.02, COL.red, 10); m.ball(0, -0.25, 0.22, 0.33, 0.42, 0.14, COL.lineY, 10, 6, 0, GLOW.on); }
  else { m.tube(0, 0, -0.9, 0.1, 0.02, 0.45, COL.walls[1], 12); m.ball(0, 0.35, 0, 0.55, 0.45, 0.45, ink, 12, 8); m.ball(0, 0.85, 0, 0.38, 0.36, 0.34, COL.walls[5], 12, 8); m.ball(0, 1.25, 0, 0.13, 0.13, 0.13, COL.red); }
}

function placeBuilding(m, kind, rng) {
  const ink = INK[kind];
  if (kind === 'park') {
    m.slab(-5, -4, 5, 4.4, 0.012, COL.grass2, 0, GLOW.ground);
    for (const [x, z] of [[-3.8, -2.5], [3.6, -2.8], [-3.6, 1.5]]) tree(m, x, z, 1.1, rng);
    // A slide, a bench and a flower bed.
    m.box(1.2, 1.5, -1.8, 1, 0.1, 1, COL.lineY);
    for (const x of [0.75, 1.65]) m.box(x, 0.75, -1.4, 0.1, 1.5, 0.1, PAINT.sea);
    m.quad([0.85, 0.15, 1], [1.55, 0.15, 1], [1.55, 1.52, -1.3], [0.85, 1.52, -1.3], COL.red, 0.5);
    m.box(-1.2, 0.5, 2.2, 1.8, 0.1, 0.5, COL.door); m.box(-1.2, 0.85, 1.95, 1.8, 0.4, 0.08, COL.door);
    for (const x of [-2, -0.4]) m.box(x, 0.25, 2.2, 0.1, 0.5, 0.4, COL.dark);
    for (let k = 0; k < 14; k++) m.ball(2 + rng() * 2.4, 0.1, 1.4 + rng() * 2, 0.16, 0.16, 0.16, one(rng, [COL.red, COL.lineY, PAINT.pink, COL.white]), 6, 4);
    for (const x of [-1.5, 1.5]) m.tube(x, 4.4, 0, 3.1, 0.12, 0.12, COL.door, 8);
    m.box(0, 3.1, 4.4, 3.4, 0.25, 0.2, COL.door);
    m.put(move(0, 4.3, 4.4), o => emblem(o, kind));
    return;
  }
  const wall = { home: COL.walls[5], school: COL.walls[6], bakery: COL.walls[1], toys: COL.walls[3], library: COL.walls[0], fire: COL.walls[6], icecream: COL.walls[2] }[kind];
  const w = 9, d = 6, h = kind === 'home' ? 4.6 : 5.2;
  m.box(0, h / 2, 0, w, h, d, wall);
  m.box(0, 0.22, 0, w + 0.12, 0.44, d + 0.12, COL.stone);
  if (kind === 'home' || kind === 'school') gable(m, w, d, h, 1.8, COL.roofs[0], wall);
  else m.box(0, h + 0.16, 0, w + 0.4, 0.32, d + 0.4, COL.stone);
  if (kind === 'fire') {
    for (const x of [-2.2, 1.4]) {
      m.box(x, 1.7, d / 2 + 0.05, 3.1, 3.4, 0.08, COL.red, 0.4);
      for (let y = 0.7; y < 3; y += 0.7) m.box(x, y, d / 2 + 0.11, 2.9, 0.05, 0.02, COL.white);
      for (const k of [-0.9, 0, 0.9]) m.box(x + k, 2.95, d / 2 + 0.11, 0.6, 0.5, 0.02, COL.pane, 1, GLOW.glass);
    }
    doorAt(m, 3.75, d / 2, COL.dark);
  } else if (kind === 'bakery' || kind === 'toys' || kind === 'icecream') {
    m.box(-1.4, 1.55, d / 2 + 0.05, 4.8, 2.2, 0.08, COL.frame);
    m.box(-1.4, 1.55, d / 2 + 0.1, 4.55, 2, 0.03, COL.pane, 1, GLOW.glass);
    for (let i = 0; i < 6; i++) m.ball(-3.2 + i * 0.72, 0.85 + (i % 2) * 0.12, d / 2 + 0.16, 0.26, 0.22, 0.05, one(rng, [COL.lineY, ink, COL.amber, COL.white]), 7, 4);
    doorAt(m, 2.8, d / 2, ink);
    awning(m, w - 1, 3.1, d / 2 + 0.12, ink);
  } else {
    doorAt(m, 0, d / 2, ink);
    for (const x of [-3.2, -1.7, 1.7, 3.2]) windowAt(m, x, 1.6, d / 2, 1, 1.4);
    for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) windowAt(m, x, 3.9, d / 2, 0.9, 1);
    if (kind === 'library') for (const x of [-1, 1]) m.tube(x, d / 2 + 0.7, 0, 3, 0.2, 0.18, COL.frame, 10);
    if (kind === 'library') m.box(0, 3.1, d / 2 + 0.5, 2.8, 0.25, 1, COL.frame);
  }
  for (const sx of [-1, 1]) for (const z of [-1.5, 1.3]) windowAt(m, sx * w / 2, 1.8, z, 1, 1.2, true);
  // The picture stands high on the front, on a round board.
  const top = h + (kind === 'home' || kind === 'school' ? 1.3 : 1.5);
  m.put(move(0, top, d / 2 + 0.3), o => {
    o.box(0, 0, -0.18, 2.5, 2.3, 0.12, COL.white);
    o.box(0, 0, -0.26, 2.75, 2.55, 0.08, ink);
    emblem(o, kind);
  });
}
