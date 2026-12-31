// The whole drive without a picture: one car, the town, the rules and the places to reach. Pure.
import { buildNet, locate, onward, route, line, turnKind, edgeOf, allowed, linked, onRoad, point, angleOf, heading, HALF, STOPLINE, SPACING, TURN, MID, ZONE, LANE } from './net.js';
import { newCar, stepCar, NONE, CAR } from './physics.js';
import { follow, halt } from './drive.js';
import { barred, lights, axisOf, lightFor } from './rules.js';
import { newOther, stepOthers, newWalker, stepWalkers } from './traffic.js';
import { isStreet } from './town.js';
import { seeded } from '../engine/random.js';
import { clamp, wrap, towards } from './math.js';

const CAPS = { auto: 5, guide: 5.5, free: 7.5 };
export const COLOURS = ['red', 'sea', 'sun', 'leaf', 'plum', 'pink'];
const nose = car => [car.x + Math.sin(car.h) * CAR.length / 2, car.z + Math.cos(car.h) * CAR.length / 2];
const corners = car => {
  const s = Math.sin(car.h), c = Math.cos(car.h), l = CAR.length / 2 - 0.15, w = CAR.width / 2 - 0.05;
  return [[l, w], [l, -w], [-l, w], [-l, -w]].map(([f, r]) => [car.x + s * f - c * r, car.z + c * f + s * r]);
};
// Cars as two rounds each: how close the closest pair is.
const gap = (a, b) => {
  let best = Infinity;
  for (const i of [-1.1, 1.1]) for (const j of [-1.1, 1.1]) {
    best = Math.min(best, Math.hypot(a.x + Math.sin(a.h) * i - b.x - Math.sin(b.h) * j, a.z + Math.cos(a.h) * i - b.z - Math.cos(b.h) * j));
  }
  return best;
};

// mode: 'auto' steers and brakes by itself, 'guide' keeps the lane and takes turns when asked, 'free' is the child's.
export function createSim(town, { mode = 'free', calm = false, help = 0.4 } = {}) {
  const net = buildNet(town);
  const rng = seeded(town.seed);
  const s = town.start;
  const [sx, sz] = point(net, s.from, s.to, s.along);
  const world = {
    net, time: 0, lights: new Set(town.lights), others: [], walkers: [],
    car: newCar(sx, sz, angleOf(heading(net, s.from, s.to))),
  };
  world.walkers = town.zebras.map((e, i) => newWalker(net, e, i));
  for (let i = 0; i < town.others; i++) world.others.push(newOther(net, rng, [world.car, ...world.others], COLOURS[(i * 2 + 1) % 6]));

  const left = town.stops.map((stop, i) => ({ ...stop, i }));
  let street = { from: s.from, to: s.to, along: s.along }; // the last street the car was on
  let wish = null;          // 'left' or 'right', asked for before a junction
  let plan = null;          // the line being followed, and what it was built from
  let held = null;          // why the car is being held
  let pressed = 0;
  let bumped = 0;
  let asked = false;

  // Which places count now: the next on the list, or any of them.
  const goals = () => (town.order === 'any' ? left : left.slice(0, 1));
  const isGoal = (a, b) => goals().some(g => isStreet(a, b, g));
  // The junctions to the nearest place still wanted.
  const path = () => (left.length ? route(net, street.from, street.to, isGoal) : null);

  function nextJunction() {
    const { from, to } = street;
    const open = onward(net, from, to);
    const kind = n => turnKind(net, from, to, n);
    const chosen = wish && open.find(n => kind(n) === wish);
    if (chosen != null) return chosen;
    if (mode === 'auto') return path()?.[2] ?? open[0];
    return open.find(n => kind(n) === 'straight') ?? (open.length === 1 ? open[0] : null);
  }

  // Keep the line to follow up to date.
  function steering(where) {
    if (where && !where.inside && !(plan && plan.to === where.from && where.along < TURN + 0.5) && linked(net, where.from, where.to)) {
      const next = nextJunction();
      if (!plan || plan.from !== where.from || plan.to !== where.to || (plan.next !== next && where.along < SPACING - TURN)) {
        const nodes = next == null ? [where.from, where.to] : [where.from, where.to, next];
        plan = { from: where.from, to: where.to, next, pts: line(net, nodes, Math.max(0, where.along - 2)) };
      }
    }
    return plan;
  }

  // How far the nose may still go before the car must wait, and why.
  function stopAhead(where) {
    if (!where || where.inside || where.facing < 0.6) return null;
    const { from, to, along } = where;
    const reach = along + CAR.length / 2;
    const v = world.car.v;
    const list = [];
    const light = SPACING - STOPLINE;
    if (world.lights.has(to) && reach <= light + 0.3) {
      const colour = lightFor(net, from, to, world.time);
      if (colour === 'red' || (colour === 'amber' && light - reach > v * v / 8 + 1)) list.push({ why: 'red', dist: light - reach });
    }
    const zebra = MID - 2.6, edge = edgeOf(net, from, to).id;
    if (reach <= zebra + 0.3 && world.walkers.some(w => w.edge === edge && w.on)) list.push({ why: 'walker', dist: zebra - reach });
    return list.sort((a, b) => a.dist - b.dist)[0] ?? null;
  }

  function step(dt, input = NONE) {
    const events = [];
    const dtt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.05);
    world.time += dtt;
    stepWalkers(world, dtt);
    stepOthers(world, dtt, rng);
    if (!left.length) input = { ...NONE, stop: true };

    const car = world.car;
    const where = locate(net, car.x, car.z, car.h);
    if (where && !where.inside && linked(net, where.from, where.to) && where.facing > 0.5) {
      if (where.from !== street.from || where.to !== street.to) {
        // A turn has been made: the wish is spent.
        if (where.from === street.to) wish = null;
        asked = false;
      }
      street = { from: where.from, to: where.to, along: where.along };
    }

    const steer = clamp(Number(input.steer) || 0, -1, 1);
    const want = steer > 0.35 ? 1 : steer < -0.35 ? -1 : 0;
    if (mode === 'guide' && want && want !== pressed) {
      const asks = want > 0 ? 'right' : 'left';
      wish = wish && wish !== asks ? null : asks;
      asked = false;
      events.push({ type: 'turn', way: wish });
    }
    pressed = want;

    const c = { steer, go: Boolean(input.go), stop: Boolean(input.stop), back: Boolean(input.back) };
    const moving = c.go && !c.stop;

    // Keeping the lane.
    if (mode !== 'free') {
      const p = steering(where);
      c.back = false;
      if (p) c.steer = follow(car, p.pts, mode === 'guide' && where && !where.inside && where.along > TURN && where.along < SPACING - 12 ? steer * 0.8 : 0);
    } else if (!want && help && where && !where.inside && where.facing > 0.9 && where.along < SPACING - 11 && where.along > 6 && allowed(net, where.from, where.to)) {
      c.steer = clamp(steer + follow(car, line(net, [where.from, where.to], Math.max(0, where.along - 2))) * help, -1, 1);
    }

    // Waiting at lights and crossings.
    const stop = stopAhead(where);
    let why = null;
    if (stop && (moving || car.v > 0.2) && stop.dist < car.v * car.v / 5 + 1.6) {
      why = stop.why;
      const p = halt(car.v, stop.dist - 0.25, 3);
      c.go = c.go && p.go;
      c.stop = c.stop || p.stop;
      c.back = false;
    }

    // Where the child has no say in where to stop: at the place, or at a choice of ways.
    if (mode !== 'free' && where && !where.inside && linked(net, where.from, where.to)) {
      let dist = null;
      if (isGoal(where.from, where.to) && where.along < MID + 1.5) dist = MID - where.along;
      else if (mode === 'guide' && plan && plan.next == null && plan.to === where.to) {
        dist = SPACING - STOPLINE - 1 - where.along - CAR.length / 2;
        if (dist < 1 && !asked && car.v < 0.3) { asked = true; events.push({ type: 'ask', ways: onward(net, where.from, where.to).map(n => turnKind(net, where.from, where.to, n)) }); }
      }
      if (dist != null && dist < car.v * car.v / 4 + 2.5) {
        const p = halt(car.v, dist);
        c.go = c.go && p.go;
        c.stop = c.stop || p.stop;
      }
    }

    // An assisted car slows for its turns, as a driver would.
    const turning = mode !== 'free' && plan?.next != null && turnKind(net, plan.from, plan.to, plan.next) !== 'straight'
      && (!where || where.inside || (where.to === plan.to && where.along > SPACING - 18));

    let next = stepCar(car, c, dtt, { cap: turning ? 3 : CAPS[mode], calm });
    // The line a car may not pass.
    const bar = barred(world, nose(car), nose(next), next.h, world.time);
    let soft = null;
    if (bar) { soft = bar; why = bar; }
    else {
      for (const o of world.others) if (gap(next, o) < 1.9 && gap(next, o) < gap(car, o) - 1e-6) soft = 'car';
      for (const w of world.walkers) {
        if (!w.on) continue;
        const x = w.x + w.across[0] * w.offset, z = w.z + w.across[1] * w.offset;
        const near = p => Math.min(...corners(p).map(([a, b]) => Math.hypot(a - x, b - z)), Math.hypot(nose(p)[0] - x, nose(p)[1] - z));
        if (near(next) < 0.9 && near(next) < near(car)) soft = 'walker';
      }
      if (!soft && corners(next).some(([x, z]) => !onRoad(net, x, z))) soft = 'kerb';
    }
    if (soft) {
      // A soft stop: stay put. At a kerb, holding go eases the car round to face along the street.
      let h = car.h;
      if (soft === 'kerb' && (c.go || c.back)) {
        const way = heading(net, street.from, street.to);
        const aim = wrap(angleOf(way) + (c.back ? 0 : steer * -0.5));
        const turned = { ...car, h: wrap(car.h + clamp(wrap(aim - car.h), -0.8 * dtt, 0.8 * dtt)) };
        // Edge towards the middle of its own lane so it can never stay wedged.
        const [lx, lz] = point(net, street.from, street.to, clamp(where?.along ?? street.along, 0, SPACING), LANE * 0.6);
        const flat = way[0] !== 0;
        turned.x = flat ? car.x : towards(car.x, lx, 0.8 * dtt);
        turned.z = flat ? towards(car.z, lz, 0.8 * dtt) : car.z;
        next = { ...turned, v: 0, a: 0, steer: next.steer };
        h = turned.h;
      } else next = { ...car, h, v: 0, a: 0, steer: next.steer };
      if (soft !== 'red' && soft !== 'walker' && world.time - bumped > 2.5 && (car.v !== 0 || c.go)) {
        bumped = world.time;
        events.push({ type: soft === 'oneway' ? 'oneway' : 'bump', on: soft });
      }
    }
    next.braking = Boolean(c.stop) || next.braking;
    world.car = next;

    // The words for being held are said once, and once more when the way is free.
    if (why === 'red' || why === 'walker') {
      if (held !== why) { held = why; events.push({ type: why }); }
    } else if (held && !stop) {
      events.push({ type: 'go', was: held });
      held = null;
    }

    // Arriving: stopped beside the place.
    const now = locate(net, next.x, next.z, next.h);
    if (left.length && now && !now.inside && Math.abs(next.v) < 0.25 && Math.abs(now.along - MID) < ZONE) {
      const found = goals().find(g => isStreet(now.from, now.to, g));
      if (found) {
        left.splice(left.indexOf(found), 1);
        plan = null;
        wish = null;
        events.push({ type: 'arrived', kind: found.kind, stop: found.i, left: left.length });
        if (!left.length) events.push({ type: 'done' });
      }
    }
    return events;
  }

  return {
    net, town, mode, step, path,
    get car() { return world.car; },
    get others() { return world.others; },
    get walkers() { return world.walkers; },
    get time() { return world.time; },
    get left() { return left; },
    get goals() { return goals(); },
    get street() { return street; },
    get held() { return held; },
    get done() { return !left.length; },
    get indicator() {
      if (wish) return wish;
      if (mode === 'auto' && plan?.next != null) { const k = turnKind(net, plan.from, plan.to, plan.next); return k === 'straight' ? null : k; }
      if (mode === 'free') return world.car.steer > 0.25 ? 'right' : world.car.steer < -0.25 ? 'left' : null;
      return null;
    },
    lightAt: node => (world.lights.has(node) ? lights(node, world.time) : null),
  };
}
