// The other cars and the people at the zebra crossings. They keep the rules. Pure.
import { MID, HALF, STOPLINE, SPACING, TURN, point, heading, angleOf, onward, curve, edgeOf, allowed } from './net.js';
import { lights, axisOf } from './rules.js';
import { one, int } from '../engine/random.js';
import { towards } from './math.js';

const SPEED = 4.2;
const WALK = 1.3;
export const KERB = HALF + 1.2;

// A car runs on rails: the lane of a to b, then the curve into b to c.
function rail(net, a, b, c, from) {
  const pts = [];
  for (let s = from; s < SPACING - TURN; s += 1) pts.push(point(net, a, b, s));
  pts.push(point(net, a, b, SPACING - TURN), ...curve(net, a, b, c).slice(1));
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { a, b, c, from, pts, len, total: len[len.length - 1] };
}
export function onRail(r, s) {
  let i = 1;
  while (i < r.len.length - 1 && r.len[i] < s) i++;
  const span = r.len[i] - r.len[i - 1] || 1, t = Math.min(1, Math.max(0, (s - r.len[i - 1]) / span));
  const p = r.pts[i - 1], q = r.pts[i];
  return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, h: Math.atan2(q[0] - p[0], q[1] - p[1]) };
}

export function newOther(net, rng, keep, colour) {
  const streets = net.edges.flatMap(e => [[e.a, e.b], [e.b, e.a]]).filter(([a, b]) => allowed(net, a, b) && onward(net, a, b).length);
  let a, b, at;
  for (let n = 0; n < 40; n++) {
    [a, b] = one(rng, streets);
    at = point(net, a, b, MID - 4);
    if (keep.every(k => Math.hypot(k.x - at[0], k.z - at[1]) > 14)) break;
  }
  const r = rail(net, a, b, one(rng, onward(net, a, b)), MID - 4);
  return { ...onRail(r, 0), rail: r, s: 0, v: 0, spin: 0, stuck: 0, backing: 0, braking: false, colour, body: int(rng, 0, 3) };
}

// How far along its own rail a car may still go: to a red light, someone walking, or a car in the way.
function room(world, me, others) {
  const { net } = world, r = me.rail;
  const along = r.from + me.s;
  let free = 30;
  const line = SPACING - STOPLINE - 2.1; // where the middle of the car rests
  if (along <= line + 0.6) {
    const node = net.nodes[r.b];
    const red = world.lights.has(r.b) && lights(r.b, world.time)[axisOf(net, r.a, r.b)] !== 'green';
    const taken = !world.lights.has(r.b) && [world.car, ...others].some(o => o !== me && o.rail !== r && Math.max(Math.abs(o.x - node.x), Math.abs(o.z - node.z)) < HALF + 1);
    if (red || taken) free = Math.min(free, line - along);
  }
  const edge = edgeOf(net, r.a, r.b).id;
  if (along <= MID - 4.4 && world.walkers.some(w => w.edge === edge && w.on)) free = Math.min(free, MID - 4.6 - along);
  const block = [world.car, ...others.filter(o => o !== me)];
  for (let d = 2; d <= 10; d += 1) {
    const p = onRail(r, me.s + d);
    if (me.s + d > r.total) break;
    if (block.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 2.2)) { free = Math.min(free, d - 4.6); break; }
  }
  return free;
}

export function stepOthers(world, dt, rng) {
  for (let i = 0; i < world.others.length; i++) {
    const o = world.others[i];
    // Nose to nose with the child's car: give way by backing up a little.
    if (o.stuck > 4 && Math.hypot(o.x - world.car.x, o.z - world.car.z) < 7 && Math.abs(world.car.v) < 0.3) { o.backing = 2.5; o.stuck = 0; }
    if (o.backing > 0) {
      o.backing -= dt;
      o.v = 0;
      o.s = Math.max(0, o.s - 1.2 * dt);
      o.braking = true;
      Object.assign(o, onRail(o.rail, o.s));
      continue;
    }
    const free = room(world, o, world.others);
    const want = free <= 0.2 ? 0 : Math.min(SPEED, Math.sqrt(2 * 2.5 * free));
    const v = towards(o.v, want, (want < o.v ? 8 : 1.8) * dt);
    o.braking = v < o.v - 0.001 || v < 0.1;
    o.v = v;
    o.s += v * dt;
    o.spin = (o.spin + v * dt / 0.35) % (Math.PI * 2);
    if (o.s >= o.rail.total) {
      const { b, c } = o.rail;
      o.s -= o.rail.total;
      o.rail = rail(world.net, b, c, one(rng, onward(world.net, b, c)), TURN);
    }
    Object.assign(o, onRail(o.rail, o.s));
    // Two cars waiting for each other: the one out of the child's sight starts again elsewhere.
    o.stuck = v < 0.1 ? o.stuck + dt : 0;
    if (o.stuck > 16 && Math.hypot(o.x - world.car.x, o.z - world.car.z) > 28) world.others[i] = newOther(world.net, rng, [world.car, ...world.others], o.colour);
  }
}

// One person for each crossing street, waiting on the pavement.
export function newWalker(net, edge, i) {
  const e = net.edges[edge], d = heading(net, e.a, e.b), [x, z] = point(net, e.a, e.b, MID, 0);
  return { edge, x, z, across: [-d[1], d[0]], h: angleOf([-d[1], d[0]]), offset: -KERB, way: 1, on: false, going: false, rest: 1 + i * 2, step: 0 };
}
export const walkerAt = w => [w.x + w.across[0] * w.offset, w.z + w.across[1] * w.offset];

export function stepWalkers(world, dt) {
  const cars = [world.car, ...world.others];
  for (const w of world.walkers) {
    if (w.going) {
      w.offset += w.way * WALK * dt;
      w.step += dt * 7;
      if (Math.abs(w.offset) >= KERB) { w.offset = KERB * w.way; w.way = -w.way; w.going = false; w.rest = 6; }
    } else {
      w.rest -= dt;
      // Only step out when every car is well away, or has room and time to stop.
      const clear = cars.every(c => { const d = Math.hypot(c.x - w.x, c.z - w.z); return d > 10 || (d > 4.3 && Math.abs(c.v) < 0.3); });
      const d = Math.hypot(world.car.x - w.x, world.car.z - w.z);
      const coming = d > 10 && d < 17 && world.car.v > 0.5 && w.rest <= 3;
      if (clear && (w.rest <= 0 || coming)) w.going = true;
    }
    w.on = w.going && Math.abs(w.offset) < HALF + 0.8;
    w.h = angleOf(w.across) + (w.way > 0 ? 0 : Math.PI);
  }
}
