// The repair jobs: which steps a car needs, in the real order, and what each action does to the car. Pure.

export const PAINTS = ['red', 'sea', 'sun', 'leaf', 'plum', 'pink'];
export const BODIES = ['racer', 'pickup', 'van', 'beetle'];
export const FLUIDS = ['oil', 'coolant', 'washer'];
// Fluid levels run from 0 to 1. A top-up is right anywhere from MIN to MAX, and the pouring stops itself at MAX.
export const MIN = 0.55, MAX = 0.85, LOW = 0.2;
export const TORQUES = [90, 100, 110, 120], TORQUE_START = 70;

export const SYSTEMS = {
  tyre: { name: 'Tyre', clue: 'The car leans and goes flap, flap.', bad: '9 psi. Low!', good: '32 psi. Good.' },
  battery: { name: 'Battery', clue: 'Turn the key: click, click. Lights are dim.', bad: '9 volts. Flat!', good: '12 volts. Good.' },
  coolant: { name: 'Coolant', clue: 'The heat needle is high. A little steam.', bad: 'Under MIN.', good: 'Full. Good.' },
  oil: { name: 'Engine oil', clue: 'The red oil can light is on.', bad: 'Dipstick low.', good: 'Dipstick good.' },
  washer: { name: 'Washer', clue: 'The wipers smear and no water squirts.', bad: 'Empty.', good: 'Full. Good.' },
  brakes: { name: 'Brakes', clue: 'It squeals every time the car stops.', bad: 'Pads 1 mm. Thin!', good: 'Pads 8 mm. Good.' },
};
export const SYSTEM_IDS = Object.keys(SYSTEMS);

// What each level asks. `jobs` are chosen from `pool`; levels with `find` ask the child to name the fault first.
export const LEVELS = [
  { nuts: 0, pool: ['tyre'] },
  { nuts: 3, pool: ['tyre'] },
  { nuts: 4, pool: ['tyre'], chock: true },
  { nuts: 4, pool: ['tyre'], chock: true, star: true, numbers: true },
  { nuts: 4, pool: ['oil', 'coolant', 'washer'] },
  { nuts: 5, pool: ['tyre', 'oil', 'washer'], chock: true, star: true, numbers: true, loosen: true, bottles: true },
  { nuts: 4, pool: ['tyre', 'battery', 'washer', 'coolant', 'oil'], find: 3, chock: true, star: true, numbers: true, bottles: true },
  { nuts: 5, pool: ['tyre', 'battery', 'washer', 'coolant', 'oil'], find: 4, chock: true, star: true, numbers: true, loosen: true, bottles: true },
  { nuts: 5, pool: ['tyre', 'battery', 'washer', 'coolant', 'oil'], find: 5, readings: true, chock: true, star: true, loosen: true, bottles: true, cool: true },
  { nuts: 5, pool: ['tyre', 'battery', 'coolant', 'oil', 'brakes'], find: 6, readings: true, chock: true, star: true, loosen: true, bottles: true, cool: true, torque: true },
  { nuts: 5, pool: ['tyre', 'battery', 'coolant', 'oil', 'brakes'], find: 6, readings: true, faults: 2, chock: true, star: true, loosen: true, bottles: true, cool: true, torque: true },
];

export const starOrder = n => (n === 5 ? [0, 2, 4, 1, 3] : n === 4 ? [0, 2, 1, 3] : Array.from({ length: n }, (_, i) => i));

const shuffled = (rng, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const one = (rng, list) => list[Math.floor(rng() * list.length)];

export function makeJob(level, rng) {
  const L = LEVELS[level];
  const faults = shuffled(rng, L.pool).slice(0, L.faults ?? 1);
  // Two jobs that both take the wheel off would be the same job twice over.
  if (faults.length > 1 && faults.includes('tyre') && faults.includes('brakes')) faults[1] = one(rng, L.pool.filter(s => s !== 'tyre' && s !== 'brakes'));
  const options = L.find
    ? shuffled(rng, [...faults, ...shuffled(rng, SYSTEM_IDS.filter(s => !faults.includes(s))).slice(0, L.find - faults.length)])
    : [];
  return {
    level, faults, options,
    paint: one(rng, PAINTS), body: one(rng, BODIES),
    wheel: one(rng, [0, 2]), // front or back, on the driver's side
    nuts: L.nuts, torque: L.torque ? one(rng, TORQUES) : 0,
    bottles: L.bottles ? shuffled(rng, FLUIDS) : [],
  };
}

const step = (ids, view, say, more) => ({ ids: [].concat(ids), view, say, kind: 'press', ...more });
const each = (verb, n) => Array.from({ length: n }, (_, i) => `${verb}:${i}`);

// Taking the wheel off and putting it back, with the brake work in between when asked.
function wheelSteps(p, brakes) {
  const L = LEVELS[p.level], n = p.nuts, steps = [];
  const nuts = (verb, say, more) => step(each(verb, n), 'wheel', say, { kind: 'spot', ...more });
  if (L.chock) steps.push(step('chock', 'car', 'Put a chock by a wheel so the car cannot roll.'));
  if (L.loosen) steps.push(nuts('loosen', 'Loosen each nut a little while the car is down.'));
  steps.push(step('up', 'car', 'Raise the car on the lift.'));
  if (n) steps.push(nuts('off', brakes ? 'Undo the nuts. The brakes are behind.' : 'Undo the wheel nuts.'));
  steps.push(step('wheel-off', 'wheel', brakes ? 'Pull the wheel off.' : 'Pull off the flat wheel.'));
  if (brakes) {
    steps.push(
      step(each('bolt-off', 2), 'wheel', 'Take out the two caliper bolts.', { kind: 'spot' }),
      step('caliper-off', 'wheel', 'Lift the brake caliper off the disc.'),
      step('pads-out', 'wheel', 'Pull out the thin, worn pads.'),
      step('pads-in', 'wheel', 'Slide in the thick new pads.'),
      step('caliper-on', 'wheel', 'Fit the caliper back over the disc.'),
      step(each('bolt-on', 2), 'wheel', 'Put both caliper bolts back.', { kind: 'spot' }),
    );
  }
  steps.push(step('wheel-on', 'wheel', brakes ? 'Put the wheel back on.' : 'Slide on the new wheel.'));
  if (n) steps.push(nuts('on', L.star ? 'Spin the nuts on by hand.' : 'Spin the nuts back on, good and tight.'));
  if (L.star) {
    steps.push(step('touch', 'car', 'Lower until the tyre just touches.'));
    if (p.torque) steps.push(step('torque:set', 'wheel', `Set the torque wrench to ${p.torque}.`, { kind: 'torque' }));
    steps.push(step(starOrder(n).map(i => `tight:${i}`), 'wheel', 'Tighten across the middle, like a star.', { kind: 'spot', ordered: true }));
  }
  steps.push(step('down', 'car', L.star ? 'Lower the car to the floor.' : 'Lower the car.'));
  return steps;
}

function fluidSteps(p, f) {
  const L = LEVELS[p.level], cap = `${SYSTEMS[f].name.toLowerCase()} cap`;
  const steps = [step('bonnet-open', 'bay', 'Open the bonnet.')];
  if (f === 'coolant' && L.cool) steps.push(step('cool', 'bay', 'Never open a hot engine. Let it cool.'));
  if (f === 'oil' && L.bottles) steps.push(step('dip', 'bay', 'Pull out the dipstick and look.'));
  steps.push(step(`cap-off:${f}`, 'bay', `Unscrew the ${cap}.`));
  if (L.bottles) steps.push(step(`bottle:${f}`, 'bay', `Which bottle is for the ${SYSTEMS[f].name.toLowerCase()}?`, { kind: 'bottle', fluid: f }));
  steps.push(
    step(`pour:${f}`, 'bay', 'Hold POUR. Stop between MIN and MAX.', { kind: 'pour', fluid: f }),
    step(`cap-on:${f}`, 'bay', `Screw the ${cap} back on.`),
    step('bonnet-close', 'bay', 'Close the bonnet.'),
  );
  return steps;
}

const batterySteps = () => [
  step('bonnet-open', 'bay', 'Open the bonnet.'),
  step(['clamp-off:neg', 'clamp-off:pos'], 'battery', 'Black clamp off first, then red.', { kind: 'spot', ordered: true }),
  step('battery-out', 'battery', 'Lift out the old battery.'),
  step('battery-in', 'battery', 'Set the new battery in.'),
  step(['clamp-on:pos', 'clamp-on:neg'], 'battery', 'Red clamp on first, then black.', { kind: 'spot', ordered: true }),
  step('bonnet-close', 'bay', 'Close the bonnet.'),
];

export function stepsFor(p) {
  const steps = [];
  if (p.options.length) {
    steps.push(step(p.faults.map(f => `find:${f}`), 'car', p.faults.length > 1 ? 'Two things are wrong. Find both.' : 'What is wrong with the car?', { kind: 'find' }));
  }
  for (const f of p.faults) {
    steps.push(...(f === 'tyre' ? wheelSteps(p, false) : f === 'brakes' ? wheelSteps(p, true) : f === 'battery' ? batterySteps() : fluidSteps(p, f)));
  }
  return steps;
}

// The car as the job starts.
export function startState(p) {
  const bad = f => p.faults.includes(f);
  return {
    step: 0, done: [],
    lift: 'down', chock: false, nuts: Array(p.nuts).fill('tight'), wheel: bad('tyre') ? 'flat' : 'old',
    bolts: ['in', 'in'], caliper: 'on', pads: bad('brakes') ? 'worn' : 'good',
    bonnet: false, cool: false, dipped: false, cap: Object.fromEntries(FLUIDS.map(f => [f, true])),
    level: Object.fromEntries(FLUIDS.map(f => [f, bad(f) ? LOW : 0.75])), bottle: '',
    battery: bad('battery') ? 'flat' : 'good', clamp: { neg: true, pos: true }, torque: TORQUE_START, checked: [],
  };
}

export const currentStep = (p, s, steps = stepsFor(p)) => steps[s.step] ?? null;
export const finished = (p, s, steps = stepsFor(p)) => s.step >= steps.length;

// Pouring is its own thing: it only ever adds, and it stops at MAX.
export function pour(s, fluid, amount) {
  return { ...s, level: { ...s.level, [fluid]: Math.min(MAX, s.level[fluid] + Math.max(0, amount)) } };
}
export const turnTorque = (s, by) => ({ ...s, torque: Math.min(150, Math.max(50, s.torque + by)) });
export const check = (s, system) => (s.checked.includes(system) ? s : { ...s, checked: [...s.checked, system] });

function effect(p, s, id) {
  const [verb, arg] = id.split(':');
  const nut = state => ({ ...s, nuts: s.nuts.map((v, i) => (i === Number(arg) ? state : v)) });
  const bolt = state => ({ ...s, bolts: s.bolts.map((v, i) => (i === Number(arg) ? state : v)) });
  switch (verb) {
    case 'chock': return { ...s, chock: true };
    case 'up': return { ...s, lift: 'up' };
    case 'touch': return { ...s, lift: 'touch' };
    case 'down': return { ...s, lift: 'down' };
    case 'loosen': return nut('loose');
    case 'off': return nut('off');
    case 'on': return nut(LEVELS[p.level].star ? 'hand' : 'tight');
    case 'tight': return nut('tight');
    case 'wheel-off': return { ...s, wheel: 'off' };
    case 'wheel-on': return { ...s, wheel: 'new' };
    case 'bolt-off': return bolt('out');
    case 'bolt-on': return bolt('in');
    case 'caliper-off': return { ...s, caliper: 'off' };
    case 'caliper-on': return { ...s, caliper: 'on' };
    case 'pads-out': return { ...s, pads: 'out' };
    case 'pads-in': return { ...s, pads: 'new' };
    case 'bonnet-open': return { ...s, bonnet: true };
    case 'bonnet-close': return { ...s, bonnet: false };
    case 'cool': return { ...s, cool: true };
    case 'dip': return { ...s, dipped: true };
    case 'cap-off': return { ...s, cap: { ...s.cap, [arg]: false } };
    case 'cap-on': return { ...s, cap: { ...s.cap, [arg]: true }, bottle: '' };
    case 'bottle': return { ...s, bottle: arg };
    case 'clamp-off': return { ...s, clamp: { ...s.clamp, [arg]: false } };
    case 'clamp-on': return { ...s, clamp: { ...s.clamp, [arg]: true } };
    case 'battery-out': return { ...s, battery: 'out' };
    case 'battery-in': return { ...s, battery: 'new' };
    default: return { ...s };
  }
}

// One action on the car. Returns { state, ok, ended }: `ok` false means it did not fit now and nothing changed.
export function act(p, s, id, steps = stepsFor(p)) {
  const now = steps[s.step];
  const no = { state: s, ok: false, ended: false };
  if (!now || s.done.includes(id)) return no;
  const left = now.ids.filter(x => !s.done.includes(x));
  if (now.ordered ? left[0] !== id : !left.includes(id)) return no;
  if (now.kind === 'pour' && s.level[now.fluid] < MIN - 1e-9) return no;
  if (now.kind === 'torque' && s.torque !== p.torque) return no;
  const next = effect(p, s, id);
  const ended = left.length === 1;
  return { state: { ...next, done: ended ? [] : [...s.done, id], step: ended ? s.step + 1 : s.step }, ok: true, ended };
}

// Plays the whole job the right way. Used to prove a round can be finished.
export function solve(p) {
  const steps = stepsFor(p);
  let s = startState(p);
  while (s.step < steps.length) {
    const now = steps[s.step];
    const id = now.ordered ? now.ids.find(x => !s.done.includes(x)) : now.ids.filter(x => !s.done.includes(x)).at(-1);
    if (now.kind === 'pour') s = pour(s, now.fluid, 1);
    if (now.kind === 'torque') s = turnTorque(s, p.torque - s.torque);
    const r = act(p, s, id, steps);
    if (!r.ok) throw new Error(`stuck at ${id}`);
    s = r.state;
  }
  return s;
}

export function checkJob(p, level) {
  const L = LEVELS[level];
  const fail = why => { throw new Error(why); };
  if (!p || p.level !== level || !L) fail('wrong level');
  if (!PAINTS.includes(p.paint) || !BODIES.includes(p.body) || ![0, 2].includes(p.wheel)) fail('no such car');
  if (p.nuts !== L.nuts) fail('wrong number of nuts');
  if (p.faults.length !== (L.faults ?? 1) || new Set(p.faults).size !== p.faults.length) fail('wrong faults');
  if (p.faults.some(f => !L.pool.includes(f))) fail('fault not taught at this level');
  if (p.options.length !== (L.find ?? 0) || (L.find && p.faults.some(f => !p.options.includes(f)))) fail('the fault is not among the choices');
  if (Boolean(p.torque) !== Boolean(L.torque) || (p.torque && !TORQUES.includes(p.torque))) fail('wrong torque');
  const end = solve(p);
  if (end.lift !== 'down' || end.bonnet || end.caliper !== 'on' || end.bolts.includes('out')) fail('car left in pieces');
  if (end.nuts.some(n => n === 'off' || n === 'loose')) fail('a nut is loose');
  if (end.wheel === 'flat' || end.wheel === 'off' || end.pads === 'worn' || end.battery === 'flat') fail('fault not fixed');
  if (!end.clamp.neg || !end.clamp.pos || FLUIDS.some(f => !end.cap[f] || end.level[f] < MIN)) fail('left unfinished');
  return true;
}
