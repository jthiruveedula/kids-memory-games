// The building site without any picture: the earth, the digger, the tipper, the crane and the jobs. Pure.
// The same levers a child holds drive the autopilot, so a job it finishes is a job a child can finish.

export const L = { base: 1.4, lead: 0.4, boom: 3.2, stick: 2.4, bucket: 0.8 };
export const CAP = 0.5; // one bucketful of earth, cubic metres
export const GRID = { n: 25, cell: 0.6, half: 7.2 };
export const FLOOR = -1.2, DEEP = -1.3;
export const HOME = 1, SPOT = 10, END = 12; // where the tipper loads and where it tips
export const BED = { x: 4.6, r: 1.7, top: 1.2 }; // the tipper's bed sits BED.x to one side of the digger
export const BLOCK = 1, CLEAR = 3.6, HIGH = 5;
export const HEAVY_REACH = 4.2;
export const SHAPES = ['cube', 'drum', 'beam', 'roof'];
// Blocks are drawn SIZE times wider than these half sizes (across and along the jib; the drum is round).
export const SIZE = 1.2;
const FOOT = { cube: [0.475, 0.475], drum: [0.55], beam: [0.65, 0.375], roof: [0.65, 0.5] };
export const RING = 0.69; // the outer edge of the ring drawn under the hook
export const LIMITS = { a: [-0.1, 1.1], b: [-2.2, -0.6], q: [0, 1], r: [2.5, 5.5], y: [0.2, HIGH] };
const RATE = { swing: 1, a: 0.55, b: 0.7, q: 1.3, trolley: 1.5, hoist: 1.8, drive: 3 };
const FIXED_STICK = -1.35;
const STEP_TILT = 0.45; // loose earth slides when a neighbour is this much lower

export const tierOf = (level, baby) => (baby || level <= 1 ? 'one' : level <= 3 ? 'two' : level <= 5 ? 'arm' : 'full');

/* ---- jobs a child can plan ---- */
export const CARDS = {
  fence: 'Put up the fence', dig: 'Dig the hole', haul: 'Cart the earth away',
  slab: 'Lay the floor', walls: 'Build the walls', roof: 'Put the roof on',
};
export const ORDER = ['fence', 'dig', 'haul', 'slab', 'walls', 'roof'];
const WHY = {
  fence: 'The fence goes up first, so everyone is safe.',
  dig: 'We need to dig the hole first.',
  haul: 'The earth has to be carted away first.',
  slab: 'The floor has to be laid first.',
  walls: 'The roof needs walls to sit on.',
};

/* ---- shapes of the arm ---- */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const bucketAngle = q => -0.7 - 2 * q; // 0 open and tipping, 1 curled and holding

// The arm seen from the side: distance out and height of each joint and of the teeth.
export function armPoints({ a, b, q }) {
  const boom = [L.lead, L.base];
  const stick = [boom[0] + L.boom * Math.cos(a), boom[1] + L.boom * Math.sin(a)];
  const hinge = [stick[0] + L.stick * Math.cos(a + b), stick[1] + L.stick * Math.sin(a + b)];
  const t = bucketAngle(q);
  const teeth = [hinge[0] + L.bucket * Math.cos(t), hinge[1] + L.bucket * Math.sin(t)];
  return { boom, stick, hinge, teeth };
}
export function teethAt(arm) {
  const [r, y] = armPoints(arm).teeth;
  return [Math.sin(arm.swing) * r, y, Math.cos(arm.swing) * r];
}

/* ---- the earth ---- */
export const nodeAt = (i, j) => [i * GRID.cell - GRID.half, j * GRID.cell - GRID.half];

export function heightAt(h, x, z) {
  const u = clamp((x + GRID.half) / GRID.cell, 0, GRID.n - 1.001), v = clamp((z + GRID.half) / GRID.cell, 0, GRID.n - 1.001);
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const at = (a, b) => h[b * GRID.n + a];
  return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
}

const AREA = GRID.cell * GRID.cell;
export const volume = h => h.reduce((sum, v) => sum + v, 0) * AREA;

function near(x, z, radius, fn) {
  const span = Math.ceil(radius / GRID.cell);
  const ci = Math.round((x + GRID.half) / GRID.cell), cj = Math.round((z + GRID.half) / GRID.cell);
  for (let j = Math.max(1, cj - span); j <= Math.min(GRID.n - 2, cj + span); j++) {
    for (let i = Math.max(1, ci - span); i <= Math.min(GRID.n - 2, ci + span); i++) {
      const [px, pz] = nodeAt(i, j);
      const d = Math.hypot(px - x, pz - z);
      if (d < radius) fn(j * GRID.n + i, 1 - d / radius);
    }
  }
}

// Takes up to `want` cubic metres from around a point, never below `down` or the floor. Returns what came.
export function scoopOut(h, x, z, down, want) {
  const floor = Math.max(FLOOR, down);
  const found = [];
  let total = 0;
  near(x, z, 0.9, (k, w) => {
    const room = (h[k] - floor) * AREA;
    if (room > 1e-6) { found.push([k, room * w]); total += room * w; }
  });
  if (!total) return 0;
  const take = Math.min(want, total);
  for (const [k, room] of found) h[k] -= room * (take / total) / AREA;
  return take;
}

// Pours earth at a point and lets it slide into a heap. Nothing is lost.
export function pourOn(h, x, z, amount) {
  const found = [];
  let total = 0;
  near(clamp(x, -6, 6), clamp(z, -6, 6), 0.9, (k, w) => { found.push([k, w]); total += w; });
  if (!total) return;
  for (const [k, w] of found) h[k] += amount * (w / total) / AREA;
  slide(h, x, z);
}
function slide(h, x, z) {
  const n = GRID.n;
  for (let pass = 0; pass < 3; pass++) {
    near(clamp(x, -6, 6), clamp(z, -6, 6), 2.4, k => {
      for (const m of [k - 1, k + 1, k - n, k + n]) {
        const i = m % n, j = Math.floor(m / n);
        if (i < 1 || j < 1 || i > n - 2 || j > n - 2) continue;
        const extra = h[k] - h[m] - STEP_TILT;
        if (extra > 0 && h[k] > 0) { h[k] -= extra / 2; h[m] += extra / 2; }
      }
    });
  }
}

const HEAP_R = 4.3;
function firstGround(heap) {
  const h = new Array(GRID.n * GRID.n).fill(0);
  const hx = Math.sin(heap) * HEAP_R, hz = Math.cos(heap) * HEAP_R;
  near(hx, hz, 1.9, (k, w) => { h[k] = 1.25 * Math.min(1, w * 1.5); });
  return h;
}

/* ---- where things are on the crane's ground ---- */
export const flat = (t, r) => [Math.sin(t) * r, Math.cos(t) * r];
export const apart = (p, q) => {
  const a = flat(p.t, p.r), b = flat(q.t, q.r);
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
};

// Whether the ring under the hook lies over any part of a block, as the two are drawn.
export function underRing(hook, b) {
  const a = flat(hook.t, hook.r), at = flat(b.t, b.r), dx = a[0] - at[0], dz = a[1] - at[1];
  const [w, d] = FOOT[b.shape].map(v => v * SIZE);
  if (b.shape === 'drum') return Math.hypot(dx, dz) <= w + RING;
  const x = dx * Math.cos(b.t) - dz * Math.sin(b.t), z = dx * Math.sin(b.t) + dz * Math.cos(b.t);
  return Math.hypot(Math.max(0, Math.abs(x) - w), Math.max(0, Math.abs(z) - d)) <= RING;
}

/* ---- the game state ---- */
export function createSite(puzzle, { baby = false, calm = false } = {}) {
  const tier = tierOf(puzzle.level, baby);
  const pace = calm ? 0.8 : 1;
  const firstDig = puzzle.steps.find(s => s.kind === 'dig');
  const s = {
    puzzle, tier, at: -1, done: false, events: [],
    h: firstGround(firstDig?.heap ?? 0), ground: 0, // ground counts every change to the earth
    arm: { swing: 0, a: 0.6, b: tier === 'arm' ? FIXED_STICK : -1.2, q: 0.5, load: 0 },
    truck: { z: HOME, tip: 0, load: 0, need: 0 },
    tipped: 0,
    crane: { t: 0, r: 4, y: CLEAR, held: -1 },
    blocks: [],
    plan: { picked: [], answered: false },
    pilot: null, run: null, coach: null,
  };
  const start = volume(s.h);
  s.total = () => volume(s.h) + s.arm.load + s.truck.load + s.tipped - start;

  const emit = (type, more = {}) => s.events.push({ type, ...more });
  const current = () => s.puzzle.steps[s.at];
  s.current = current;

  function enter(i) {
    s.at = i;
    s.pilot = s.run = s.coach = null;
    const step = current();
    if (!step) { s.done = true; emit('done'); return; }
    if (step.kind === 'dig') s.truck.need = s.truck.load + step.scoops * CAP;
    if (step.kind === 'lift') {
      s.blocks = step.loads.map(o => ({ ...o, t: o.from[0], r: o.from[1], y: 0, placed: false }));
      s.crane = { t: 0, r: step.loads[0].from[1], y: CLEAR, held: -1 };
      if (tier === 'full') s.crane.r = 4;
    }
    emit('step', { kind: step.kind, index: i });
  }
  const finish = () => { emit('stepdone', { kind: current().kind }); enter(s.at + 1); };

  /* ---- planning ---- */
  s.answer = n => {
    const step = current();
    if (step?.kind !== 'plan' || !step.ask || s.plan.answered) return false;
    if (n !== step.ask.hole / step.ask.holds) { emit('wrong', { why: 'Count again, one lorry load at a time.' }); return false; }
    s.plan.answered = true;
    emit('answered', { trips: n });
    if (s.plan.picked.length === step.cards.length) finish();
    return true;
  };
  s.choose = card => {
    const step = current();
    if (step?.kind !== 'plan' || !step.cards.includes(card) || s.plan.picked.includes(card)) return false;
    const next = ORDER.filter(c => step.cards.includes(c))[s.plan.picked.length];
    if (card !== next) { emit('wrong', { why: WHY[next], card }); return false; }
    s.plan.picked.push(card);
    emit('picked', { card });
    if (s.plan.picked.length === step.cards.length && (!step.ask || s.plan.answered)) finish();
    return true;
  };

  /* ---- digger ---- */
  const overBed = p => s.truck.z <= HOME + 0.2 && p[1] > BED.top && Math.hypot(p[0] - s.puzzle.side * BED.x, p[2]) < BED.r;

  // Turns the levers into movement, then lets the bucket meet the earth.
  function moveArm(inp, dt) {
    const arm = s.arm;
    let moved = false;
    const turn = (key, dir, rate, limit) => {
      if (!dir) return;
      const old = arm[key], low = teethAt(arm)[1];
      arm[key] += clamp(dir, -1, 1) * rate * pace * dt;
      if (limit) arm[key] = clamp(arm[key], limit[0], limit[1]);
      const now = teethAt(arm)[1];
      // The ground under the pit floor is rock: the arm just stops there.
      if (key !== 'swing' && now < DEEP && now < low) arm[key] = old;
      if (Math.abs(arm[key] - old) > 1e-6) moved = true;
    };
    turn('swing', inp.swing, RATE.swing);
    arm.swing = Math.atan2(Math.sin(arm.swing), Math.cos(arm.swing));
    turn('a', inp.boom, RATE.a, LIMITS.a);
    turn('b', inp.stick, RATE.b, LIMITS.b);
    turn('q', inp.bucket, RATE.q, LIMITS.q);

    const p = teethAt(arm);
    const surface = heightAt(s.h, p[0], p[2]);
    if (p[1] < surface - 0.04) {
      if (moved && arm.load < CAP - 1e-6) {
        const got = scoopOut(s.h, p[0], p[2], p[1], Math.min(CAP - arm.load, 1.4 * dt));
        if (got) {
          arm.load += got;
          s.ground++;
          if (arm.load >= CAP - 1e-6) { arm.load = CAP; emit('scoop'); }
        }
      }
    } else if (arm.q < 0.3 && arm.load > 0) {
      const amt = Math.min(arm.load, 1.6 * dt);
      const into = overBed(p);
      arm.load -= amt;
      if (arm.load < 1e-6) arm.load = 0;
      if (into) s.truck.load += amt;
      else { pourOn(s.h, p[0], p[2], amt); s.ground++; }
      // A full truck ends the job at once; what is still in the bucket goes in with it.
      if (into && s.truck.load >= s.truck.need - 0.02) {
        s.truck.load += arm.load;
        arm.load = 0;
        emit('into');
        finish();
      } else if (!arm.load) emit(into ? 'into' : 'spilt');
    }
    return moved;
  }

  // The digger working by itself, one stage at a time, using the levers above.
  function pose(want, dt) {
    const arm = s.arm, stick = s.tier === 'arm' ? arm.b : want.b;
    const to = (now, goal, rate) => clamp((goal - now) / (rate * pace * dt), -1, 1);
    const swing = want.swing === undefined ? 0 : to(0, Math.atan2(Math.sin(want.swing - arm.swing), Math.cos(want.swing - arm.swing)), RATE.swing);
    const inp = { swing, boom: to(arm.a, want.a ?? arm.a, RATE.a), stick: to(arm.b, stick ?? arm.b, RATE.b), bucket: to(arm.q, want.q ?? arm.q, RATE.q) };
    for (const k in inp) if (Math.abs(inp[k]) < 1e-3) inp[k] = 0;
    return inp;
  }
  // Where the most earth is, in front of the digger.
  function bestSpot() {
    const heap = s.puzzle.steps.find(x => x.kind === 'dig')?.heap ?? 0;
    let best = heap, high = -9;
    for (let k = -6; k <= 6; k++) {
      const t = heap + k * 0.11;
      const v = [3.6, 4.1, 4.6].reduce((sum, r) => sum + heightAt(s.h, Math.sin(t) * r, Math.cos(t) * r), 0) - Math.abs(k) * 0.02;
      if (v > high) { high = v; best = t; }
    }
    return best;
  }
  const SCOOP = [{ a: 0.8, b: -1, q: 0.5 }, { a: -0.1, b: -1.2, q: 0.5 }, { a: 0.1, b: -1.8, q: 1 }, { a: 0.9, b: -1.2, q: 1 }];
  const POUR = [{ a: 0.9, b: -1.2 }, { q: 0 }, { q: 0.5 }];
  // Returns the next lever setting of a stage list, or null when it is through.
  function follow(job, dt) {
    for (;;) {
      const list = job.kind === 'scoop' ? SCOOP : POUR;
      if (job.i >= list.length) return null;
      const want = { ...list[job.i] };
      if (job.kind === 'scoop') {
        // The bucket fills in the earth, so the low stages end as soon as it is full.
        if (s.arm.load >= CAP && (job.i === 1 || job.i === 2)) { job.i = 3; continue; }
        if (job.i === 0 && job.spot !== undefined) want.swing = job.spot;
      } else if (job.i === 0 && job.spot !== undefined) want.swing = job.spot;
      const inp = pose(want, dt);
      if (job.i === 1 && job.kind === 'pour' && s.arm.load > 0) return inp; // wait while it pours
      if (inp.swing || inp.boom || inp.stick || inp.bucket) {
        // A lever held against the rock goes nowhere: take that as arrived.
        const key = JSON.stringify([s.arm.a, s.arm.b, s.arm.q, s.arm.swing]);
        if (key !== job.seen) { job.seen = key; return inp; }
      }
      job.i++;
      job.seen = null;
    }
  }
  const truckSide = () => s.puzzle.side * Math.PI / 2;
  const newJob = (kind, turn) => ({ kind, i: 0, spot: turn ? (kind === 'scoop' ? bestSpot() : truckSide()) : undefined, seen: null });

  /* ---- tipper ---- */
  function moveTruck(inp, dt) {
    const t = s.truck;
    const tol = tier === 'full' ? 0.8 : 1.2;
    const drive = (inp.go ? 1 : 0) - (inp.back ? 1 : 0);
    if (drive && t.tip < 0.05) {
      const was = t.z;
      t.z = clamp(t.z + drive * RATE.drive * pace * dt, HOME, END);
      // The youngest drivers are stopped on the spot for them.
      if (tier !== 'full' && drive > 0 && was < SPOT && t.z >= SPOT) t.z = SPOT;
      if (was !== t.z && Math.abs(t.z - SPOT) <= tol && Math.abs(was - SPOT) > tol) emit('atspot');
    }
    const atSpot = Math.abs(t.z - SPOT) <= tol;
    if (inp.tip && !atSpot && t.tip < 0.05) emit('far', { past: t.z > SPOT });
    if (inp.tip && atSpot) t.tip = Math.min(1, t.tip + dt * 0.7 * pace);
    if (t.tip > 0.5 && t.load > 0) {
      const amt = Math.min(t.load, 1.5 * dt);
      t.load -= amt;
      s.tipped += amt;
      if (t.load < 1e-6) { t.load = 0; emit('tipped'); finish(); }
    }
  }

  /* ---- crane ---- */
  const top = (p, skip) => s.blocks.reduce((y, b, i) => (i !== skip && i !== s.crane.held && apart(p, b) < 0.9 ? Math.max(y, b.y + BLOCK) : y), 0);
  // The block under the ring: the highest, then the nearest.
  s.reached = () => {
    const c = s.crane;
    let found = -1;
    s.blocks.forEach((b, i) => {
      if (b.placed || !underRing(c, b)) return;
      const was = s.blocks[found];
      if (!was || b.y > was.y || (b.y === was.y && apart(c, b) < apart(c, was))) found = i;
    });
    return found;
  };
  s.canGrab = () => {
    const i = s.reached();
    return i >= 0 && s.crane.y - (s.blocks[i].y + BLOCK) < 0.45 ? i : -1;
  };
  // How far down the hook goes to take, or to set down.
  const lowest = () => {
    const c = s.crane;
    if (c.held >= 0) return top(c, c.held) + BLOCK;
    const i = s.reached();
    return Math.max(top(c, -1), i < 0 ? 0 : s.blocks[i].y + BLOCK) || LIMITS.y[0];
  };
  function grab() {
    const c = s.crane;
    if (c.held < 0) {
      const i = s.canGrab();
      if (i < 0) { emit('nothing', { over: s.reached() >= 0 }); return; }
      if (s.blocks[i].heavy && c.r > HEAVY_REACH + 0.01) { emit('heavy'); return; }
      c.held = i;
      c.y = s.blocks[i].y + BLOCK;
      emit('grab', { shape: s.blocks[i].shape });
      return;
    }
    const b = s.blocks[c.held];
    const rest = top(c, c.held);
    if (c.y - BLOCK - rest > 0.4) { emit('high'); return; }
    Object.assign(b, { t: c.t, r: c.r, y: rest });
    const i = c.held;
    c.held = -1;
    c.y = rest + BLOCK;
    const pad = { t: b.to[0], r: b.to[1] };
    if (apart(b, pad) < 0.75 && Math.abs(rest - b.level * BLOCK) < 0.05) {
      Object.assign(b, { t: pad.t, r: pad.r, placed: true });
      emit('placed', { shape: b.shape, left: s.blocks.filter(x => !x.placed).length });
      if (s.blocks.every(x => x.placed)) finish();
      return;
    }
    const other = s.blocks.find((x, k) => k !== i && !x.placed && apart(b, { t: x.to[0], r: x.to[1] }) < 0.75);
    emit(other ? 'misfit' : apart(b, pad) < 0.75 ? 'order' : 'rest', { shape: b.shape });
  }
  function moveCrane(inp, dt) {
    const c = s.crane;
    const held = s.blocks[c.held];
    const move = (dir, rate) => clamp(dir || 0, -1, 1) * rate * pace * dt;
    c.t = clamp(c.t + move(inp.swing, RATE.swing), -2.4, 2.4);
    if (tier === 'full') {
      const max = held?.heavy ? HEAVY_REACH : LIMITS.r[1];
      if (held?.heavy && inp.trolley > 0 && c.r >= max - 0.01) emit('heavy');
      c.r = clamp(c.r + move(inp.trolley, RATE.trolley), LIMITS.r[0], Math.max(max, Math.min(c.r, LIMITS.r[1])));
    }
    c.y = clamp(c.y + move(inp.hoist, RATE.hoist), LIMITS.y[0], HIGH);
    // Nothing goes through anything: the hook and its load ride up and over.
    c.y = Math.max(c.y, top(c, c.held) + (held ? BLOCK : 0));
    if (held) Object.assign(held, { t: c.t, r: c.r, y: c.y - BLOCK });
    if (inp.grab) grab();
  }

  function craneGoal() {
    const c = s.crane;
    if (c.held >= 0) {
      const b = s.blocks[c.held];
      const free = b.level === 0 || s.blocks.some(x => x.placed && x.to[0] === b.to[0] && x.to[1] === b.to[1] && x.level === b.level - 1);
      const inTheWay = s.blocks.some((x, i) => i !== c.held && !x.placed && apart(x, { t: b.to[0], r: b.to[1] }) < 0.9);
      // Set it down somewhere free while something else still has to go underneath.
      return free && !inTheWay ? { t: b.to[0], r: b.to[1] } : spare();
    }
    const open = s.blocks.filter(b => !b.placed);
    const ready = b => b.level === 0 || s.blocks.some(x => x.placed && x.to[0] === b.to[0] && x.to[1] === b.to[1] && x.level === b.level - 1);
    const next = open.find(ready) ?? open[0];
    if (!next) return null;
    // Anything sitting on the wanted pad, or on the wanted block, goes first.
    const blocker = open.find(x => x !== next && (apart(x, { t: next.to[0], r: next.to[1] }) < 0.9 || (apart(x, next) < 0.9 && x.y > next.y)));
    const b = blocker ?? next;
    return { t: b.t, r: b.r };
  }
  function spare() {
    for (const r of tier === 'full' ? [4, 3, 2.5] : [s.crane.r]) {
      for (const t of [0, 0.4, -0.4, 1.1, -1.1, 1.85, -1.85, 2.4, -2.4]) {
        const p = { t, r };
        if (s.blocks.every((b, i) => i === s.crane.held || (apart(p, b) > 1.1 && apart(p, { t: b.to[0], r: b.to[1] }) > 1.1))) return p;
      }
    }
    return { t: 0, r: s.crane.r };
  }
  // The levers that bring the crane to its next move.
  function craneLevers(dt, goal) {
    const c = s.crane;
    const to = (now, want, rate) => clamp((want - now) / (rate * pace * dt), -1, 1);
    const dr = tier === 'full' ? goal.r - c.r : 0;
    const over = Math.abs(goal.t - c.t) < 0.02 && Math.abs(dr) < 0.02;
    if (!over) {
      if (c.y < CLEAR - 0.05) return { hoist: 1 };
      return { swing: to(c.t, goal.t, RATE.swing), trolley: tier === 'full' ? to(c.r, goal.r, RATE.trolley) : 0 };
    }
    const low = lowest();
    if (c.y > low + 0.05) return { hoist: -1 };
    return { grab: true };
  }

  /* ---- hints ---- */
  // A child's press moves a lever a fair step, so a hint counts "near enough" as there.
  const NEAR = { a: 0.05, swing: 0.09, b: 0.065, q: 0.11 };
  const HINTS = [['a', 'up', 'down'], ['swing', 'left', 'right'], ['b', 'out', 'in'], ['q', 'scoop', 'pour']];
  const turnBy = (want, now) => Math.atan2(Math.sin(want - now), Math.cos(want - now));
  // Whether the rock under the pit would stop this lever.
  function rock(key, dir) {
    const arm = s.arm, old = arm[key], low = teethAt(arm)[1];
    arm[key] += Math.sign(dir) * 0.02;
    const y = teethAt(arm)[1];
    arm[key] = old;
    return y < DEEP && y < low;
  }
  function armHint() {
    const arm = s.arm;
    const open = arm.q < 0.3 && arm.load > 0;
    // Stay on it until the last of the earth is in the bed; close up if it is falling elsewhere.
    if (open) return overBed(teethAt(arm)) ? 'pour' : 'scoop';
    for (let tries = 0; tries < 12; tries++) {
      const full = arm.load >= CAP * 0.4;
      let job = s.coach;
      if (!job || (job.kind === 'pour' && !full) || (job.kind === 'scoop' && job.i === 0 && full)) job = s.coach = newJob(full ? 'pour' : 'scoop', true);
      if (job.kind === 'scoop' && job.i < 3 && arm.load >= CAP - 1e-6) job.i = 3;
      if (job.kind === 'pour' && job.i === 1 && !overBed(teethAt(arm))) { job.i = 0; job.way = null; }
      const stage = (job.kind === 'scoop' ? SCOOP : POUR)[job.i];
      if (!stage) { s.coach = null; continue; }
      const want = job.i === 0 ? { ...stage, swing: job.spot } : stage;
      for (const [key, plus, minus] of HINTS) {
        if (want[key] === undefined || (key === 'b' && tier === 'arm')) continue;
        const d = key === 'swing' ? turnBy(want[key], arm[key]) : want[key] - arm[key];
        // A press longer than the gap carries the lever past the mark; that is near enough, not a reason to go back.
        const way = Math.sign(d), was = job.way?.[key];
        if (was && was !== way && Math.abs(d) < 0.3) continue;
        if (Math.abs(d) > NEAR[key] && !(key !== 'swing' && rock(key, d))) {
          (job.way ??= {})[key] = way;
          return d > 0 ? plus : minus;
        }
      }
      job.i++;
      job.way = null;
    }
    return null;
  }
  function craneHint() {
    if (s.run) return 'hook';
    const c = s.crane, goal = craneGoal();
    if (!goal) return null;
    // Near enough for the hook to take or set a block, and wider than one short press.
    const d = goal.t - c.t, dr = tier === 'full' ? goal.r - c.r : 0;
    const turn = Math.abs(d) > 0.55 / Math.max(goal.r, c.r);
    const reach = Math.abs(dr) > 0.35 || (tier === 'full' && c.r > HEAVY_REACH && goal.r <= HEAVY_REACH);
    const side = d > 0 ? 'left' : 'right';
    if (tier === 'two') return turn ? side : 'hook';
    if (turn || reach) {
      if (c.y < CLEAR - 0.05) return 'up';
      if (turn) return side;
      return dr > 0 ? 'out' : 'in';
    }
    return c.y > lowest() + 0.05 ? 'down' : 'grab';
  }
  // The name of the lever a child should try next.
  s.next = () => {
    const kind = current()?.kind;
    if (s.done || kind === 'plan') return null;
    if (tier === 'one') return 'work';
    if (kind === 'haul') {
      if (s.truck.z < SPOT - 0.6 && s.truck.tip < 0.05) return 'go';
      return s.truck.z > SPOT + 0.6 ? 'back' : 'tip';
    }
    if (kind === 'lift') return craneHint();
    if (tier !== 'two') return armHint();
    const d = turnBy(s.arm.load < CAP * 0.4 ? bestSpot() : truckSide(), s.arm.swing);
    return !s.run && Math.abs(d) > 0.12 ? (d > 0 ? 'left' : 'right') : 'dig';
  };

  // Runs one whole piece of work from a single press, for the big lever and the two-lever tiers.
  function runner(inp, dt) {
    const kind = current().kind;
    if (kind === 'dig') {
      if (!s.run && (inp.work || inp.dig)) {
        const fill = s.arm.load < CAP * 0.4;
        s.run = { jobs: inp.work ? [newJob('scoop', true), newJob('pour', true)] : [newJob(fill ? 'scoop' : 'pour', false)] };
      }
      if (!s.run) return moveArm(inp, dt);
      const job = s.run.jobs[0];
      const levers = follow(job, dt);
      if (levers) moveArm(levers, dt);
      else {
        s.run.jobs.shift();
        if (!s.run.jobs.length) s.run = null;
      }
    } else if (kind === 'haul') {
      if (inp.work) s.run = { haul: true };
      if (!s.run) return moveTruck(inp, dt);
      moveTruck({ go: s.truck.z < SPOT, tip: s.truck.z >= SPOT - 0.01 }, dt);
    } else {
      if (!s.run && (inp.work || inp.hook)) s.run = inp.work ? { block: true } : { hook: true, stage: 0 };
      if (!s.run) return moveCrane(inp, dt);
      if (s.run.block) {
        const left = s.blocks.filter(b => !b.placed).length;
        const goal = craneGoal();
        if (goal) moveCrane(craneLevers(dt, goal), dt);
        if (!s.run) return;
        if (s.blocks.filter(b => !b.placed).length < left) s.run = null;
      } else if (s.run.stage === 0) {
        // Down, take or set, and up again.
        const low = lowest();
        if (s.crane.y > low + 0.05) moveCrane({ hoist: -1 }, dt);
        else { const run = s.run; run.stage = 1; moveCrane({ grab: true }, dt); }
      } else if (s.crane.y < CLEAR - 0.05) moveCrane({ hoist: 1 }, dt);
      else s.run = null;
    }
    return undefined;
  }

  s.step = (dt, input = {}) => {
    s.events = [];
    if (s.done) return s.events;
    const kind = current().kind;
    // The tipper comes home by itself when there is digging to do again.
    if (kind !== 'haul' && s.truck.z > HOME) {
      s.truck.z = Math.max(HOME, s.truck.z - RATE.drive * 2 * dt);
      s.truck.tip = Math.max(0, s.truck.tip - dt * 2);
    } else if (kind !== 'haul') s.truck.tip = 0;
    if (kind !== 'plan') runner(input, dt);
    return s.events;
  };

  // The levers an able driver would hold now, using only the controls this tier has.
  s.auto = dt => {
    const kind = current()?.kind;
    if (kind === 'haul') {
      if (tier === 'one') return { work: true };
      if (s.truck.z < SPOT - 0.6 && s.truck.tip < 0.05) return { go: true };
      return s.truck.z > SPOT + 0.6 ? { back: true } : { tip: true };
    }
    if (tier === 'one') return { work: true };
    if (kind === 'lift') {
      if (s.run) return {};
      const goal = craneGoal();
      const levers = goal ? craneLevers(dt, goal) : {};
      if (tier !== 'two') return levers;
      return levers.swing ? { swing: levers.swing } : { hook: true };
    }
    if (kind !== 'dig') return {};
    if (s.run) return {};
    if (tier === 'two') {
      const want = s.arm.load < CAP * 0.4 ? bestSpot() : truckSide();
      const d = want - s.arm.swing;
      return Math.abs(d) > 0.03 ? { swing: clamp(d / (RATE.swing * pace * dt), -1, 1) } : { dig: true };
    }
    if (!s.pilot) s.pilot = newJob(s.arm.load < CAP * 0.4 ? 'scoop' : 'pour', true);
    const levers = follow(s.pilot, dt);
    if (levers) return levers;
    s.pilot = null;
    return {};
  };

  enter(0);
  s.events = [];
  return s;
}

// Plays a whole job with the autopilot and says whether it ends.
export function playThrough(puzzle, { baby = false, dt = 0.1, limit = 6000 } = {}) {
  const s = createSite(puzzle, { baby });
  for (let i = 0; i < limit && !s.done; i++) {
    const step = s.current();
    if (step.kind === 'plan') {
      if (step.ask && !s.plan.answered) s.answer(step.ask.hole / step.ask.holds);
      else s.choose(ORDER.filter(c => step.cards.includes(c))[s.plan.picked.length]);
    } else s.step(dt, s.auto(dt));
  }
  return s;
}
