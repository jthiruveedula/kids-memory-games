// Parking: the car park, how the car creeps round it, and a way into every bay. Pure.
// A round is built backwards: the car starts parked and is driven out with the controls a child has.
// Driving those moves in reverse order is then a way in, so there is always one.
// Metres and radians as in ROAD3D.md. Steering is in notches: above 0 is to the right.
import { footprint, touching } from './physics.js';
import { int, one } from '../engine/random.js';
import { wrap, towards } from './math.js';

export const BODY = Object.freeze({ length: 4.1, width: 1.8 });
const WHEELBASE = 2.6, AXLE = 1.3, TRACK = 0.8;
const PI = Math.PI;
export const PAINTS = ['red', 'sea', 'sun', 'leaf', 'plum', 'pink'];
// The player's paint, and the paint a parked car wears instead so that nobody shares it.
export function paints(colour) {
  const mine = PAINTS.includes(colour) ? colour : 'red';
  const spare = mine === 'sea' ? 'leaf' : 'sea';
  return { mine, of: paint => (paint === mine ? spare : paint) };
}
export const KINDS = [['forward'], ['forward'], ['forward'], ['forward'], ['forward'], ['reverse'], ['reverse'], ['angle'], ['reverse'], ['parallel'], ['parallel', 'angle-back', 'reverse']];

// How much the car turns for each metre it rolls.
export const bend = angle => Math.cos(Math.atan(0.5 * Math.tan(angle))) * Math.tan(angle) / WHEELBASE;

// The exact pose after rolling `s` metres (below 0 backs up) with the wheels held at `angle`.
export function advance(car, angle, s) {
  const slip = Math.atan(0.5 * Math.tan(angle)), k = bend(angle), a = car.h - slip;
  if (Math.abs(k) < 1e-6) return { x: car.x + Math.sin(a) * s, z: car.z + Math.cos(a) * s, h: car.h };
  return { x: car.x + (Math.cos(a - k * s) - Math.cos(a)) / k, z: car.z - (Math.sin(a - k * s) - Math.sin(a)) / k, h: wrap(car.h - k * s) };
}

// Is the shape clear of everything that stands there? `spare` asks for extra room.
export function blocker(pose, things, spare = 0) {
  const mine = footprint(pose, { length: BODY.length + spare * 2, width: BODY.width + spare * 2 });
  return things.find(t => Math.hypot(t.x - pose.x, t.z - pose.z) < (t.l + t.w) / 2 + 3 && touching(mine, footprint(t, { length: t.l, width: t.w }))) ?? null;
}

// Every corner inside the bay (give or take `slack`), pointing the way the bay asks.
export function parked(car, round) {
  const { bay, tol } = round;
  if (Math.abs(wrap(car.h - bay.h)) > tol.ang) return false;
  const f = [Math.sin(bay.h), Math.cos(bay.h)], s = [Math.cos(bay.h), -Math.sin(bay.h)];
  return footprint(car, BODY).every(([x, z]) => {
    const dx = x - bay.x, dz = z - bay.z;
    return Math.abs(dx * s[0] + dz * s[1]) <= bay.w / 2 + tol.pos && Math.abs(dx * f[0] + dz * f[1]) <= bay.l / 2 + tol.pos;
  });
}

// Where the leading wheels will roll: two lines in the car's own frame, as [x, z] points.
export function wheelTracks(angle, dir, length = 4.5, step = 0.25) {
  const lines = [[], []];
  for (let s = 0; s <= length + 1e-6; s += step) {
    const p = advance({ x: 0, z: 0, h: 0 }, angle, s * dir);
    const f = [Math.sin(p.h), Math.cos(p.h)], side = [Math.cos(p.h), -Math.sin(p.h)];
    [TRACK, -TRACK].forEach((t, i) => lines[i].push([p.x + f[0] * AXLE * dir + side[0] * t, p.z + f[1] * AXLE * dir + side[1] * t]));
  }
  return lines;
}

// The way in, as points every `step` metres, each with the wheel and pedal that lead on from it.
export function wayIn(round, step = 0.25) {
  const out = [];
  let pose = { ...round.start };
  for (const move of round.moves) {
    const angle = move.n * round.unit, dir = Math.sign(move.s), len = Math.abs(move.s);
    for (let done = 0; done < len - 1e-6; done += step) out.push({ ...advance(pose, angle, dir * done), n: move.n, dir });
    pose = advance(pose, angle, move.s);
  }
  const last = round.moves.at(-1);
  out.push({ ...pose, n: last.n, dir: Math.sign(last.s) });
  return out;
}

// What to do from here, or null when the car has wandered too far from the way in to say.
export function nextMove(way, car, ahead = 1) {
  let best = -1, score = 1;
  way.forEach((p, i) => {
    const d = Math.hypot(p.x - car.x, p.z - car.z) / 1.1 + Math.abs(wrap(p.h - car.h)) / 0.45;
    if (d < score) { score = d; best = i; }
  });
  if (best < 0) return null;
  const at = way[Math.min(way.length - 1, best + ahead)];
  return { n: at.n, dir: at.dir, i: best };
}

// ---- helping ----

// What would help now, and when to stop the car for a child who is being shown the way.
// Answers are a control: 'left', 'right', 'go', 'back' or 'again'; or 'stop' once the car is in.
export function createCoach(round, drive) {
  // Fine points, read as far ahead as the car rolls while stopping, so a change comes on the spot.
  const way = wayIn(round, 0.05);
  const end = way.at(-1);
  const pedal = dir => (dir > 0 ? 'go' : 'back');
  let spot = null; // where it last bumped, which way, how often there, and whether it has backed off
  let onTrack = false;
  const far = () => Math.hypot(drive.car.x - spot.x, drive.car.z - spot.z);
  const coach = {
    helping: false, // the car stops itself at each change once help has been shown or needed
    reset() { spot = null; onTrack = false; },
    bumped() {
      const same = spot && far() < 1.5;
      spot = { x: drive.car.x, z: drive.car.z, dir: drive.dir, times: same ? spot.times + 1 : 1, clear: false };
      coach.helping = true;
    },
    next() {
      const car = drive.car;
      if (parked(car, round)) return 'stop';
      // Never back into what was just bumped: first the other way, a fair way.
      if (spot && !spot.clear) {
        if (far() < 0.9) return spot.times > 1 ? 'again' : pedal(-spot.dir);
        spot.clear = true;
      }
      const move = nextMove(way, car, 3);
      if (!move || move.i >= way.length - 4) {
        const dx = car.x - end.x, dz = car.z - end.z, fx = Math.sin(end.h), fz = Math.cos(end.h);
        const along = (dx * fx + dz * fz) * end.dir;
        const lined = Math.abs(dx * fz - dz * fx) < round.bay.w / 2 && Math.abs(wrap(car.h - end.h)) < 0.5;
        if (!lined || along > 4 || (!move && along <= 0.2)) return 'again';
        // Rolled past: back the other way. At the very end and still not in: start over.
        if (Math.abs(along) <= 0.2) return 'again';
        const dir = along > 0 ? -end.dir : end.dir;
        return drive.n ? (drive.n > 0 ? 'left' : 'right') : pedal(dir);
      }
      if (drive.n !== move.n) return drive.n < move.n ? 'right' : 'left';
      return pedal(move.dir);
    },
    // Called while a pedal is down: true at the moment the advice stops being "keep going".
    halt(dir) {
      const keep = coach.next() === pedal(dir);
      const stop = onTrack && !keep && coach.helping;
      onTrack = keep;
      return stop;
    },
    rest() { onTrack = false; },
  };
  return coach;
}

// ---- driving ----

export const SPEED = 1.7;
export function createDrive(round, { auto = false } = {}) {
  const car = { x: 0, z: 0, h: 0, v: 0, spin: 0, steer: 0 };
  const way = wayIn(round, 0.05);
  let along = 0, held = false; // how far down the way in; the car waits after a bump
  const drive = {
    car, way, n: 0, dir: 1,
    reset() {
      Object.assign(car, round.start, { v: 0, spin: 0 });
      drive.dir = Math.sign(round.moves[0].s);
      drive.n = 0;
      along = 0;
      held = false;
    },
    turn(by) { drive.n = Math.max(-round.max, Math.min(round.max, drive.n + by)); return drive.n; },
    get done() { return auto && along >= way.length - 1; },
    // go and back are the two pedals; in auto, go alone follows the way in. Returns events.
    step(dt, { go = false, back = false } = {}) {
      const want = auto ? (go ? 1 : 0) : (go ? 1 : 0) - (back ? 1 : 0);
      if (!want) held = false;
      if (want && !auto) drive.dir = want;
      const goal = held ? 0 : want * SPEED;
      car.v = towards(car.v, goal, (Math.abs(goal) > Math.abs(car.v) && goal * car.v >= 0 ? 3 : 9) * dt);
      const ds = car.v * dt;
      if (auto) {
        along = Math.min(way.length - 1, along + Math.abs(ds) / 0.05);
        const p = way[Math.floor(along)];
        Object.assign(car, { x: p.x, z: p.z, h: p.h });
        car.spin += ds * p.dir / 0.36;
        car.steer = p.n * round.unit;
        drive.dir = p.dir;
        if (drive.done) car.v = 0;
        return [];
      }
      car.steer = drive.n * round.unit;
      const parts = Math.ceil(Math.abs(ds) / 0.03);
      for (let i = 0; i < parts; i++) {
        const next = advance(car, car.steer, ds / parts);
        const hit = blocker(next, round.things);
        if (hit) { // it simply stops, and stays where it was
          car.v = 0;
          held = true;
          return [{ type: 'bump', on: hit.kind }];
        }
        Object.assign(car, next);
        car.spin += ds / parts / 0.36;
      }
      return [];
    },
  };
  drive.reset();
  return drive;
}

// ---- building a round ----

const bit = (rng, lo, hi) => int(rng, Math.round(lo * 10), Math.round(hi * 10)) / 10;
const straight = s => ({ n: 0, s });
const turnFor = (angle, n, unit) => angle / Math.abs(bend(n * unit));
const parkedCar = (rng, x, z, h) => ({ kind: 'car', x, z, h, w: BODY.width, l: BODY.length, paint: one(rng, PAINTS) });

// Each plan: the bay, what stands about, and the moves that drive the parked car out (n, metres).
function plan(kind, level, rng, max, unit) {
  const n = max;
  if (kind === 'parallel') {
    const gap = level >= 10 ? bit(rng, 6.8, 7.3) : bit(rng, 7.5, 8.2);
    const d0 = bit(rng, 0.6, gap / 2 - 2.2), turn = turnFor(bit(rng, 0.75, 0.9), n, unit);
    const h = -PI / 2;
    return {
      bay: { x: 0, z: 0, h, w: 2.4, l: gap, face: 'in' },
      things: [parkedCar(rng, -(gap / 2 + 2.1), 0, h), parkedCar(rng, gap / 2 + 2.1, 0, h),
        { kind: 'kerb', x: 0, z: -1.45, h: PI / 2, w: 0.3, l: gap + 9 }],
      out: [straight(-d0), { n: -n, s: turn }, { n, s: turn }, straight(bit(rng, 1, 3.5))],
    };
  }
  const angled = kind.startsWith('angle');
  const backIn = kind === 'reverse' || kind === 'angle-back'; // parked nose out
  const way = backIn ? 1 : -1;
  const lean = angled ? PI / 4 : 0;
  const h = backIn ? -lean : wrap(PI + lean);
  const w = [4.4, 4.2, 4.1, 3.8, 3.4, 3.7, 3.5, 3.2, 3.0, 3, 3][level];
  const bay = { x: 0, z: 0, h, w: angled ? 3.1 : w, l: angled ? 5.4 : 5, face: backIn ? 'out' : 'in' };
  const step = bay.w / Math.cos(lean);
  const things = [];
  if (level >= 3) for (const side of [-1, 1]) things.push(parkedCar(rng, side * step, 0, h));
  if (level >= 8 && !angled) for (const side of [-2, 2]) things.push(parkedCar(rng, side * step, 0, h));
  if (!angled) things.push({ kind: 'kerb', x: 0, z: -bay.l / 2 - 0.15, h: PI / 2, w: 0.3, l: step * 5 });
  let out;
  if (level === 0) out = [straight(-bit(rng, 4.5, 9))];
  else if (level === 1 || (level === 5 && backIn)) {
    // Just to line up: a little way over to one side and straight again.
    const k = level === 1 ? n : 1, turn = bit(rng, 1.6, 2.8);
    out = [straight(way * bit(rng, 1, 2)), { n: k, s: way * turn }, { n: -k, s: way * turn }, straight(way * bit(rng, 1, 2.5))];
  } else {
    const k = angled || level < 6 ? n : int(rng, Math.max(1, n - 1), n);
    out = [straight(way * (angled && backIn ? bit(rng, 2.4, 4.2) : bit(rng, angled ? 1 : 0.6, angled ? 3 : 4))), { n: k, s: way * turnFor(angled ? lean : PI / 2, k, unit) }, straight(way * bit(rng, 1, 4))];
  }
  return { bay, things, out };
}

const round3 = v => Math.round(v * 1000) / 1000;

// Flips the whole park left to right.
function mirror(p) {
  const flip = o => ({ ...o, x: -o.x, ...(o.h === undefined ? {} : { h: wrap(-o.h) }) });
  return { bay: flip(p.bay), things: p.things.map(flip), out: p.out.map(m => ({ n: -m.n, s: m.s })) };
}

function build(kind, level, rng) {
  const max = level <= 4 ? 1 : 2;
  const unit = max === 1 ? 0.5 : 0.3;
  let p = plan(kind, level, rng, max, unit);
  const side = rng() < 0.5 ? 1 : -1;
  if (side < 0) p = mirror(p);

  let pose = { x: p.bay.x, z: p.bay.z, h: p.bay.h };
  const poses = [pose];
  for (const m of p.out) {
    const parts = Math.ceil(Math.abs(m.s) / 0.2);
    for (let i = 1; i <= parts; i++) poses.push(advance(pose, m.n * unit, m.s * i / parts));
    pose = poses.at(-1);
  }
  // Room to spare round the way out, or this is not a fair round.
  const spare = level >= 9 ? 0.08 : level >= 6 ? 0.12 : 0.18;
  if (poses.slice(1).some(q => blocker(q, p.things.filter(t => t.kind !== 'kerb'), spare) || blocker(q, p.things, 0.02))) return null;

  // Low walls all round, so the car cannot leave the car park.
  const corners = poses.flatMap(q => footprint(q, BODY))
    .concat(p.things.filter(t => t.kind === 'car').flatMap(t => footprint(t, BODY)), footprint(p.bay, { length: p.bay.l, width: p.bay.w }));
  const xs = corners.map(c => c[0]), zs = corners.map(c => c[1]);
  const edge = level <= 2 ? 2.2 : 1.6;
  const bounds = { x0: round3(Math.min(...xs) - edge), x1: round3(Math.max(...xs) + edge), z0: round3(Math.min(...zs) - 0.9), z1: round3(Math.max(...zs) + edge) };
  const mx = (bounds.x0 + bounds.x1) / 2, mz = (bounds.z0 + bounds.z1) / 2;
  const things = p.things.filter(t => t.kind !== 'kerb');
  // The kerb beside the bay, cut to the walls.
  for (const k of p.things.filter(t => t.kind === 'kerb')) {
    const half = k.l / 2, lo = Math.max(k.x - half, bounds.x0), hi = Math.min(k.x + half, bounds.x1);
    things.push({ ...k, x: (lo + hi) / 2, l: hi - lo });
  }
  const wide = bounds.x1 - bounds.x0, deep = bounds.z1 - bounds.z0;
  things.push(
    { kind: 'kerb', x: mx, z: bounds.z0 - 0.2, h: PI / 2, w: 0.4, l: wide + 0.8 }, { kind: 'kerb', x: mx, z: bounds.z1 + 0.2, h: PI / 2, w: 0.4, l: wide + 0.8 },
    { kind: 'kerb', x: bounds.x0 - 0.2, z: mz, h: 0, w: 0.4, l: deep }, { kind: 'kerb', x: bounds.x1 + 0.2, z: mz, h: 0, w: 0.4, l: deep });

  // A few cones, well out of the way.
  for (let i = 0, put = 0; i < 40 && put < (level ? int(rng, 2, 4) : 2); i++) {
    const cone = { kind: 'cone', x: bit(rng, bounds.x0 + 0.6, bounds.x1 - 0.6), z: bit(rng, bounds.z0 + 0.6, bounds.z1 - 0.6), h: 0, w: 0.45, l: 0.45 };
    if (poses.some(q => blocker(q, [cone], 0.5))) continue;
    if (things.some(t => t.kind !== 'kerb' && Math.hypot(t.x - cone.x, t.z - cone.z) < 2.6)) continue;
    if (Math.hypot(cone.x - p.bay.x, cone.z - p.bay.z) < 3.6) continue;
    things.push(cone);
    put++;
  }

  const tidy = o => Object.fromEntries(Object.entries(o).map(([key, v]) => [key, typeof v === 'number' ? round3(v) : v]));
  const end = poses.at(-1);
  return {
    level, kind, side, max, unit,
    tol: { pos: level <= 4 ? 0.4 : level <= 7 ? 0.3 : 0.22, ang: level <= 2 ? 0.32 : level <= 4 ? 0.24 : level <= 7 ? 0.18 : 0.14 },
    bay: tidy(p.bay),
    start: tidy(end),
    moves: [...p.out].reverse().map(m => ({ n: m.n, s: round3(-m.s) })),
    things: things.map(tidy),
    bounds,
  };
}

export function makeRound(level, rng) {
  const l = Math.max(0, Math.min(10, level | 0));
  const kind = one(rng, KINDS[l]);
  for (let i = 0; i < 300; i++) {
    const round = build(kind, l, rng);
    // Through JSON once, so a saved round reads back exactly as made (no minus zero).
    if (round) return JSON.parse(JSON.stringify(round));
  }
  throw new Error(`no room found at level ${l} (${kind})`);
}

// Only a bay dead ahead is in sight from behind the car; a turn into one is seen from above.
export const startsBehind = round => round.kind === 'forward' && round.level <= 1;

// Drives the way in: nothing is touched and it ends parked.
export function checkRound(round, level) {
  if (round.level !== level) throw new Error('wrong level');
  if (!KINDS[level]?.includes(round.kind)) throw new Error('wrong sort of bay for this level');
  if (!round.moves.length || round.moves.some(m => Math.abs(m.n) > round.max || !m.s)) throw new Error('a move no control can make');
  if (parked(round.start, round)) throw new Error('parked before starting');
  const way = wayIn(round, 0.1);
  for (const p of way) {
    const hit = blocker(p, round.things);
    if (hit) throw new Error(`the way in meets a ${hit.kind}`);
  }
  if (!parked(way.at(-1), round)) throw new Error('the way in misses the bay');
  return true;
}
