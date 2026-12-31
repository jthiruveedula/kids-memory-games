// The 3D workshop: draws the job as it stands and says where on screen each part is.
import { createStage } from './stage.js';
import { orbitCamera } from './cameras.js';
import { project } from './pick.js';
import { carRig, pose, WHEELS } from './rig.js';
import { AXLE, TRACK, WHEEL_R } from './car-model.js';
import { chain, move, rotX, rotZ, grow, clamp, towards } from './math.js';
import { PAINT, COL } from './palette.js';
import * as shop from './workshop-shop.js';
import { FLUIDS } from './workshop-jobs.js';

const { NUT_R, BAY } = shop;
const LIFT = { down: 0, touch: 0.1, up: 0.9 };
const CAPS = { oil: [0.05, 0.56, 0.16], coolant: [-0.62, 0.54, -0.2], washer: [0.62, 0.5, 0.3] };
const CAP_COLOUR = { oil: COL.lineY, coolant: PAINT.pink, washer: PAINT.sea };
const DIP = [0.34, 0.38, 0.3];
const BATTERY = [0.55, 0.31, -0.3];
const HINGE = [0, 0.8, -0.68];
const at = (a, x = 0, y = 0, z = 0) => [a[0] + x, a[1] + y, a[2] + z];
const inBay = p => at(p, ...BAY);
const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Every moving thing as a number, read straight from the job's state.
function goals(job, s) {
  const g = {
    lift: LIFT[s.lift], chock: s.chock ? 1 : 0,
    off: s.wheel === 'off' || s.wheel === 'new' ? 1 : 0, on: s.wheel === 'new' ? 1 : 0,
    caliper: s.caliper === 'off' ? 1 : 0, out: s.pads === 'out' || s.pads === 'new' ? 1 : 0, fresh: s.pads === 'new' ? 1 : 0,
    bonnet: s.bonnet ? 1 : 0, dip: s.done.includes('dip') || (s.dipped && !s.bottle && s.cap.oil) ? 1 : 0,
    oldOut: s.battery === 'out' || s.battery === 'new' ? 1 : 0, newIn: s.battery === 'new' ? 1 : 0,
    negOff: s.clamp.neg ? 0 : 1, posOff: s.clamp.pos ? 0 : 1,
    // Step back while the new wheel waits on the floor, so it can be seen.
    wide: s.wheel === 'off' && job.faults.includes('tyre') ? 1 : 0,
  };
  s.nuts.forEach((n, i) => {
    g[`away${i}`] = n === 'off' ? 1 : 0;
    g[`slack${i}`] = n === 'tight' ? 0 : n === 'hand' ? 0.5 : 1;
  });
  s.bolts.forEach((b, i) => { g[`bolt${i}`] = b === 'out' ? 1 : 0; });
  for (const f of FLUIDS) g[`cap-${f}`] = s.cap[f] ? 0 : 1;
  return g;
}

export function createShop(canvas, scope, job, { calm, tap = 56, onLost, onBack } = {}) {
  const stage = createStage(canvas, scope, { onLost, onBack });
  if (!stage) return null;
  const car = carRig(job.body).map(part => ({ ...part, mesh: stage.mesh(part.mesh) }));
  const up = m => stage.mesh(m);
  const M = {
    room: up(shop.room()), base: up(shop.liftBase()), deck: up(shop.liftDeck()), leg: up(shop.liftLeg()), tray: up(shop.tray()), stem: up(shop.stem()), bay: up(shop.bay()), chock: up(shop.chock()),
    wheel: up(shop.bigWheel()), nut: up(shop.nut()), hub: up(shop.hub()), stud: up(shop.stud()),
    caliper: up(shop.caliper()), bolt: up(shop.bolt()), worn: up(shop.pad(0.012)), pad: up(shop.pad(0.05)),
    neck: up(shop.neck()), dip: up(shop.dipstick()), bonnet: up(shop.bonnet()), puff: up(shop.puff()), wrench: up(shop.torqueWrench()),
    flat: up(shop.battery(true)), battery: up(shop.battery(false)), neg: up(shop.clamp(false)), pos: up(shop.clamp(true)),
  };
  for (const f of FLUIDS) {
    M[`cap-${f}`] = up(shop.fluidCap(CAP_COLOUR[f]));
    M[`bottle-${f}`] = up(shop.bottle(f));
    M[`stream-${f}`] = up(shop.stream(CAP_COLOUR[f]));
  }

  const paint = PAINT[job.paint];
  const [wx, wz] = [TRACK, job.wheel === 0 ? AXLE : -AXLE];
  const worked = WHEELS[job.wheel];
  let state = null, view = '', values = {}, target = {}, camera = null, frame = 0, last = 0, done = null, pouring = false, clock = 0;
  // The camera's way from one view to the next, and how far the fixed car has driven out.
  let travel = null, leaving = null, out = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fade = () => { if (!reduced) canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); };

  const size = () => ({ w: canvas.clientWidth || 300, h: canvas.clientHeight || 200 });
  const flat = () => state.wheel === 'flat';
  // The middle of the wheel on the car, sagging when the tyre is flat.
  const hubAt = (lift = values.lift) => [wx, WHEEL_R + lift - (flat() && lift < 0.05 ? 0.06 : 0), wz];
  const trayAt = i => at(hubAt(), 0.3, -0.46, (i - (state.nuts.length - 1) / 2) * -0.13);
  const studAt = (i, c = hubAt()) => {
    const a = i / state.nuts.length * Math.PI * 2;
    return at(c, 0.135, Math.cos(a) * NUT_R, -Math.sin(a) * NUT_R);
  };
  const boltAt = i => at(hubAt(), 0.09, i ? -0.13 : 0.13, -0.24);
  // Off, it hangs above the middle of the disc, clear of the pads and inside the picture.
  const caliperAt = () => at(hubAt(), 0.01 + values.caliper * 0.06, values.caliper * 0.22, -0.24 + values.caliper * 0.2);
  const padSeat = () => at(hubAt(), 0.075, 0, -0.22);
  const padRest = () => at(padSeat(), 0.08, -0.24, 0.17);
  const oldWheelAt = () => mix(hubAt(), [wx + 0.75, WHEEL_R, wz + 0.95], values.off);
  const newWheelAt = () => mix([wx + 0.1, WHEEL_R, wz - 0.75], hubAt(), values.on);
  const capAt = f => inBay(at(CAPS[f], values[`cap-${f}`] * 0.02, values[`cap-${f}`] * 0.16, values[`cap-${f}`] * -0.2));
  const clampAt = which => {
    const off = values[`${which}Off`];
    return inBay(at(BATTERY, which === 'neg' ? -0.17 : 0.17, 0.33 + off * 0.14, off * -0.16));
  };
  const batteryAt = () => inBay(at(BATTERY, values.oldOut * 1.0, values.oldOut * 0.05, values.oldOut * 0.1));
  // The new battery waits in front of the tray, where the close-up can still see it.
  const newBatteryAt = () => inBay(at(BATTERY, (1 - values.newIn) * 0.26, (1 - values.newIn) * 0.14, (1 - values.newIn) * 0.42));

  function aim() {
    const { w, h } = size(), aspect = w / h, fov = 0.7, t = Math.tan(fov / 2);
    if (view === 'wheel') {
      // As big as fits the whole tyre, but never so small that the targets on neighbouring nuts overlap.
      const apart = (tap + 2) / (2 * Math.sin(Math.PI / Math.max(3, state.nuts.length)));
      const px = Math.max(apart, Math.min(125, Math.min(w, h) * 0.23));
      const c = hubAt(target.lift), wide = smooth(values.wide);
      const near = h / 2 * NUT_R / (t * px), far = Math.max(0.85 / (t * aspect), 0.95 / t);
      return orbitCamera({ target: mix(at(c, 0.15, 0, 0), [wx + 0.15, 0.82, wz - 0.37], wide), yaw: Math.PI / 2, pitch: 0.07, dist: near + (Math.max(near, far) - near) * wide, fov });
    }
    if (view === 'bay') return orbitCamera({ target: inBay([0, 0.45, -0.05]), yaw: 0, pitch: 0.98, dist: Math.max(1.32 / (t * aspect), 0.95 / t), fov });
    if (view === 'battery') return orbitCamera({ target: inBay([0.55, 0.55, -0.28]), yaw: 0, pitch: 0.85, dist: Math.max(0.55 / (t * aspect), 0.5 / t), fov });
    return orbitCamera({ target: [0, 0.95, 0], yaw: Math.PI / 2 - 0.7, pitch: 0.2, dist: Math.max(2.55 / (t * aspect), 1.95 / t), fov });
  }

  // Where the camera is now: on its way there, or there.
  function looking() {
    const to = aim();
    if (!travel) return to;
    const k = smooth(travel.t), from = travel.from;
    return { ...to, eye: mix(from.eye, to.eye, k), target: mix(from.target, to.target, k) };
  }

  // The deck stands at the car's height on two pairs of crossed legs.
  function scissors(draws) {
    const high = values.lift + 0.2, open = Math.asin(Math.min(1, high / shop.LEG));
    for (const x of [-shop.LIFT_X, shop.LIFT_X]) {
      for (const side of [1, -1]) draws.push({ mesh: M.leg, model: chain(move(x + side * 0.05, 0.05 + high / 2, 0), rotX(side * open)) });
    }
    draws.push({ mesh: M.deck, model: move(0, values.lift, 0) });
  }

  function chockAt(draws) {
    draws.push({ mesh: M.chock, model: chain(move(...mix([wx + 0.85, 0, -wz + 0.6], [wx, 0, -wz + 0.47], values.chock)), grow(1.25)) });
  }

  // The job is done: all four wheels on and the car rolls forward out of the bay.
  function away(draws, blobs) {
    const rolled = Object.fromEntries(WHEELS.map(name => [name, { rx: out / WHEEL_R }]));
    for (const d of pose(car, move(0, 0, out), rolled)) draws.push({ mesh: d.mesh, model: d.model, paint });
    scissors(draws);
    chockAt(draws);
    blobs.push({ x: 0, z: out, w: 1.15, l: 2.3, dark: 0.55 });
  }

  function lift(draws, blobs) {
    if (leaving) return away(draws, blobs);
    const y = values.lift, sag = flat() && y < 0.05 ? (job.wheel === 0 ? 1 : -1) : 0;
    const hidden = { [worked]: { hidden: true } };
    for (const d of pose(car, chain(move(0, y, 0), rotX(sag * 0.012), rotZ(sag * -0.015)), hidden)) draws.push({ mesh: d.mesh, model: d.model, paint });
    scissors(draws);
    chockAt(draws);
    blobs.push({ x: 0, z: 0, w: 1.15, l: 2.3, dark: 0.55 - y * 0.3 });

    // The tray comes out once there is something to put in it.
    const parked = state.nuts.some((_, i) => values[`away${i}`] > 0) || state.bolts.some((_, i) => values[`bolt${i}`] > 0);
    if (parked && y > 0.4) {
      const t = at(trayAt((state.nuts.length - 1) / 2), 0.02, -0.062, -0.04);
      draws.push({ mesh: M.tray, model: move(...t) });
      draws.push({ mesh: M.stem, model: chain(move(t[0], 0, t[2]), grow(1, t[1] - 0.03, 1)) });
      blobs.push({ x: t[0], z: t[2], w: 0.3, l: 0.5, dark: 0.45 });
    }

    const hub = hubAt();
    draws.push({ mesh: M.hub, model: move(...hub) });
    for (let i = 0; i < state.nuts.length; i++) draws.push({ mesh: M.stud, model: move(...at(studAt(i), -0.1, 0, 0)) });
    const squash = flat() ? grow(1, 0.82, 1.06) : grow(1);
    const hasTyreJob = job.faults.includes('tyre');
    if (values.off < 1 || !hasTyreJob) {
      const c = hasTyreJob ? oldWheelAt() : mix(mix(hubAt(), [wx + 0.75, WHEEL_R, wz + 0.95], values.off), hubAt(), values.on);
      draws.push({ mesh: M.wheel, model: chain(move(...c), squash) });
    } else if (hasTyreJob) {
      draws.push({ mesh: M.wheel, model: chain(move(wx + 0.75, 0.16, wz + 0.95), rotZ(Math.PI / 2), squash) });
      draws.push({ mesh: M.wheel, model: move(...newWheelAt()) });
      // Shade under both wheels, so neither seems to hang in the air.
      blobs.push({ x: wx + 0.75, z: wz + 0.95, w: 0.8, l: 0.8, dark: 0.5 });
      if (values.on < 0.5) blobs.push({ x: wx + 0.1, z: wz - 0.75, w: 0.42, l: 0.8, dark: 0.6 * (1 - values.on) });
    }
    for (let i = 0; i < state.nuts.length; i++) {
      const away = values[`away${i}`], slack = values[`slack${i}`];
      const seat = at(studAt(i), slack * 0.035, 0, 0);
      const fixed = values.off > 0 && values.on < 1 && !away;
      if (!fixed) draws.push({ mesh: M.nut, model: chain(move(...mix(seat, trayAt(i), away)), rotX(slack * 0.5 + away * 3)) });
    }
    if (state.wrench) draws.push({ mesh: M.wrench, model: move(...at(hubAt(), 0.22, -0.32, -0.3)) });
    if (job.faults.includes('brakes')) {
      for (let i = 0; i < 2; i++) draws.push({ mesh: M.bolt, model: move(...mix(boltAt(i), at(trayAt(0), 0, 0, i ? -0.5 : -0.42), values[`bolt${i}`])) });
      draws.push({ mesh: M.caliper, model: move(...caliperAt()) });
      if (values.caliper > 0.05) {
        if (values.fresh > 0) draws.push({ mesh: M.pad, model: move(...mix(padRest(), padSeat(), values.fresh)) });
        else draws.push({ mesh: M.worn, model: move(...mix(padSeat(), padRest(), values.out)) });
      }
    }
  }

  function bay(draws) {
    draws.push({ mesh: M.bonnet, model: chain(move(...inBay(HINGE)), rotX(values.bonnet * -1.55)), paint });
    for (const f of FLUIDS) {
      draws.push({ mesh: M.neck, model: move(...inBay(CAPS[f])) });
      draws.push({ mesh: M[`cap-${f}`], model: move(...capAt(f)) });
    }
    draws.push({ mesh: M.dip, model: move(...inBay(at(DIP, 0, values.dip * 0.34, 0))) });
    if (values.oldOut < 1) draws.push({ mesh: state.battery === 'good' ? M.battery : M.flat, model: move(...batteryAt()) });
    else draws.push({ mesh: M.flat, model: move(...inBay(at(BATTERY, 1.0, 0.05, 0.45))) });
    if (values.oldOut > 0.5) draws.push({ mesh: M.battery, model: move(...newBatteryAt()) });
    draws.push({ mesh: M.neg, model: move(...clampAt('neg')) }, { mesh: M.pos, model: move(...clampAt('pos')) });
    const f = state.bottle;
    if (f) {
      // It pours from the middle of the bay, so it never hangs off the side of the picture.
      const c = inBay(CAPS[f]), side = CAPS[f][0] > 0.3 ? -1 : 1;
      draws.push({ mesh: M[`bottle-${f}`], model: chain(move(...at(c, side * 0.34, 0.3, 0)), rotZ(side * (pouring ? 1.25 : 0.35))) });
      if (pouring) draws.push({ mesh: M[`stream-${f}`], model: chain(move(...at(c, 0, 0.3, 0)), grow(1, 1.05, 1)) });
    }
    if (job.faults.includes('coolant') && !state.cool && state.cap.coolant) {
      for (let i = 0; i < 3; i++) {
        const t = calm ? (i + 0.5) / 3 : (clock * 0.45 + i / 3) % 1;
        draws.push({ mesh: M.puff, model: chain(move(...inBay(at(CAPS.coolant, (i - 1) * 0.09, 0.14 + t * 0.34, 0))), grow(0.5 + t * 0.6)) });
      }
    }
  }

  function draw() {
    if (!state || stage.lost) return;
    camera = looking();
    const draws = [], blobs = [];
    if (view === 'bay' || view === 'battery') bay(draws);
    else lift(draws, blobs);
    stage.render({ camera, draws, blobs });
  }

  const RATE = { lift: 0.85, bonnet: 1.4, wide: 1.5 };
  const OUT = { far: 6.5, seconds: 2.4 };
  const steaming = () => !calm && (view === 'bay') && job.faults.includes('coolant') && !state.cool && state.cap.coolant;
  function tick(now) {
    frame = 0;
    const ms = last ? Math.min(100, now - last) : 16;
    last = now;
    const dt = ms / 1000;
    clock += dt;
    let moving = false;
    for (const key of Object.keys(target)) {
      values[key] = towards(values[key] ?? target[key], target[key], (RATE[key] ?? 2.2) * dt);
      if (values[key] !== target[key]) moving = true;
    }
    if (travel) {
      travel.t = Math.min(1, travel.t + dt / 0.6);
      if (travel.t >= 1) travel = null;
      moving = true;
    }
    // The chocks come away first, then the car pulls out gently and gathers speed.
    if (leaving && leaving.t < 1 && values.chock === 0) {
      leaving.t = Math.min(1, leaving.t + dt / OUT.seconds);
      out = OUT.far * leaving.t ** 2 * (2 - leaving.t);
      moving = true;
    }
    draw();
    if (moving) stage.pace(ms);
    else if (done) { const fn = done; done = null; fn(); }
    if (moving || pouring || steaming()) run();
    else last = 0;
  }
  function run() { if (!frame) frame = requestAnimationFrame(tick); }
  scope.add(() => cancelAnimationFrame(frame));
  const watch = new ResizeObserver(() => { if (state) { draw(); api.onResize?.(); } });
  watch.observe(canvas);
  scope.add(() => watch.disconnect());

  const api = {
    kind: '3d',
    onResize: null,
    // Show the job as `next` says, from `where`. `settled` runs once nothing is moving.
    show(next, where, settled) {
      const first = !state;
      // Cuts to a new scene and calm changes of view are cross-faded; otherwise the camera glides.
      if (!first && where !== view) {
        const same = (where === 'bay' || where === 'battery') === (view === 'bay' || view === 'battery');
        if (same && !calm && camera) travel = { from: camera, t: 0 };
        else { travel = null; fade(); }
      }
      state = next;
      target = goals(job, next);
      if (first || calm) values = { ...target };
      else for (const key of Object.keys(target)) values[key] ??= target[key];
      if (where !== view) {
        view = where;
        const close = view === 'bay' || view === 'battery';
        stage.setStill(close ? [M.bay] : [M.room, M.base], close ? { x: BAY[0], z: 0, half: 2.5 } : { x: 0, z: 0, half: 6 });
      }
      done = settled ?? null;
      last = 0;
      run();
    },
    pouring(on) { pouring = on; run(); },
    // The ending. Says how long it takes to watch, in milliseconds.
    leave() {
      leaving = { t: 0 };
      target.chock = 0;
      // Calmer play shows it already nosed out of the bay, standing still.
      if (calm) { leaving.t = 1; out = 2.4; values.chock = 0; fade(); }
      last = 0;
      run();
      return calm ? 900 : OUT.seconds * 1000 + 600;
    },
    // Where a part is on screen, in CSS pixels from the canvas's top left.
    spot(id) {
      if (!camera) return null;
      const [verb, arg] = id.split(':');
      const i = Number(arg);
      const where = {
        chock: () => (state.chock ? [wx, 0.15, -wz + 0.47] : [wx + 0.85, 0.15, -wz + 0.6]),
        up: () => [0.8, 1.0 + values.lift, 0], down: () => [0.8, 1.0 + values.lift, 0], touch: () => [0.8, 1.0 + values.lift, 0],
        loosen: () => studAt(i), off: () => at(studAt(i), 0.03, 0, 0), on: () => studAt(i), tight: () => studAt(i),
        'wheel-off': () => hubAt(), 'wheel-on': () => hubAt(),
        'bolt-off': () => boltAt(i), 'bolt-on': () => boltAt(i),
        'caliper-off': () => caliperAt(), 'caliper-on': () => caliperAt(),
        'pads-out': padSeat, 'pads-in': padSeat,
        'bonnet-open': () => inBay([0, 0.82, 0.3]), 'bonnet-close': () => inBay([0, 1.0, -0.66]),
        cool: () => capAt('coolant'), dip: () => inBay(at(DIP, 0, 0.3, 0)),
        'cap-off': () => capAt(arg), 'cap-on': () => capAt(arg), pour: () => capAt(arg),
        'clamp-off': () => clampAt(arg), 'clamp-on': () => clampAt(arg),
        'battery-out': () => at(batteryAt(), 0, 0.2, 0.1), 'battery-in': () => at(newBatteryAt(), 0, 0.2, 0.1),
      }[verb];
      if (!where) return null;
      const { w, h } = size();
      const p = project(camera, where(), w, h);
      return p && { x: p.x, y: p.y };
    },
    stats: stage.stats,
  };
  return api;
}
