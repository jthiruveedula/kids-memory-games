// Which jobs each level holds, drawn from a seeded chance. Pure and plain data.
import { int, one, shuffle } from '../engine/random.js';
import { CARDS, HEAVY_REACH, ORDER, SHAPES, apart, playThrough, tierOf } from './site-sim.js';

export const SLOTS = [-2.2, -1.5, -0.75, 0, 0.75, 1.5, 2.2];
const HEAPS = [-0.4, -0.2, 0, 0.2, 0.4];

const dig = (rng, scoops) => ({ kind: 'dig', scoops, heap: one(rng, HEAPS) });
const haul = () => ({ kind: 'haul' });

// `stacks` blocks stand on another one; `heavy` can only be carried close in.
function lift(rng, level, count, stacks = 0, heavy = 0) {
  const free = tierOf(level, false) === 'full';
  const slots = shuffle(rng, SLOTS);
  const shapes = shuffle(rng, SHAPES).slice(0, count);
  const radius = () => (free ? int(rng, 3, 5) : 4);
  const loads = shapes.map(shape => ({ shape, from: [slots.pop(), radius()], to: null, level: 0, heavy: false }));
  loads.forEach((load, i) => { if (i < count - stacks) load.to = [slots.pop(), radius()]; });
  for (let i = count - stacks; i < count; i++) Object.assign(loads[i], { to: [...loads[i - (count - stacks)].to], level: 1 });
  for (const load of shuffle(rng, loads).slice(0, heavy)) {
    load.heavy = true;
    load.from[1] = Math.min(load.from[1], 4);
    load.to[1] = Math.min(load.to[1], 4);
  }
  // Blocks that share a pad keep sharing it.
  for (const a of loads) for (const b of loads) if (a.to[0] === b.to[0]) a.to[1] = b.to[1] = Math.min(a.to[1], b.to[1]);
  return { kind: 'lift', loads: shuffle(rng, loads) };
}

function plan(rng, cards, ask) {
  let mixed = shuffle(rng, cards);
  if (mixed.every((c, i) => c === cards[i])) mixed = [...mixed.slice(1), mixed[0]];
  return { kind: 'plan', cards: mixed, ...(ask ? { ask } : {}) };
}
const trips = (rng, hole, holds) => Array.from({ length: hole / holds }, () => [dig(rng, holds), haul()]).flat();

const TABLE = [
  rng => (rng() < 0.5 ? [dig(rng, 2)] : [lift(rng, 0, 2)]),
  rng => (rng() < 0.5 ? [dig(rng, 2), haul()] : [lift(rng, 1, 3)]),
  rng => (rng() < 0.5 ? [dig(rng, int(rng, 2, 3))] : [lift(rng, 2, int(rng, 2, 3))]),
  rng => (rng() < 0.5 ? [dig(rng, 2), haul()] : [lift(rng, 3, 3)]),
  rng => (rng() < 0.5 ? [dig(rng, 3), haul()] : [lift(rng, 4, 3)]),
  rng => [dig(rng, 2), haul(), lift(rng, 5, 3, 1)],
  rng => [dig(rng, 3), haul(), lift(rng, 6, 3, 1)],
  rng => [dig(rng, 4), haul(), lift(rng, 7, 4, 2)],
  rng => [plan(rng, ['dig', 'haul', 'slab', 'walls']), dig(rng, 3), haul(), lift(rng, 8, 3, 1, 1)],
  rng => {
    const ask = one(rng, [{ hole: 6, holds: 3 }, { hole: 4, holds: 2 }]);
    return [plan(rng, ['dig', 'haul', 'slab', 'walls', 'roof'], ask), ...trips(rng, ask.hole, ask.holds), lift(rng, 9, 4, 1, 1)];
  },
  rng => {
    const ask = one(rng, [{ hole: 6, holds: 3 }, { hole: 6, holds: 2 }]);
    return [plan(rng, [...ORDER], ask), ...trips(rng, ask.hole, ask.holds), lift(rng, 10, 4, 2, 2)];
  },
];

export const makeSite = (level, rng) => ({
  level, side: rng() < 0.5 ? -1 : 1,
  steps: TABLE[Math.max(0, Math.min(10, level))](rng),
});

const slot = ([t, r]) => SLOTS.includes(t) && r >= 3 && r <= 5;

export function verifySite(site, level) {
  const fail = why => { throw new Error(why); };
  if (site.level !== level) fail('wrong level');
  if (Math.abs(site.side) !== 1) fail('no side for the tipper');
  if (!site.steps?.length) fail('nothing to do');
  for (const step of site.steps) {
    if (step.kind === 'dig') {
      if (!(step.scoops >= 1 && step.scoops <= 4 && Math.abs(step.heap) <= 0.5)) fail('a dig out of reach');
    } else if (step.kind === 'lift') {
      const { loads } = step;
      if (new Set(loads.map(o => o.shape)).size !== loads.length) fail('two blocks of one shape');
      for (const [i, o] of loads.entries()) {
        if (!SHAPES.includes(o.shape) || !slot(o.from) || !slot(o.to)) fail('a block out of reach');
        if (o.heavy && Math.max(o.from[1], o.to[1]) > HEAVY_REACH) fail('too heavy to reach');
        if (o.level && !loads.some(x => x.level === o.level - 1 && x.to[0] === o.to[0] && x.to[1] === o.to[1])) fail('nothing to stand on');
        const at = p => ({ t: p[0], r: p[1] });
        if (loads.some((x, k) => k !== i && (apart(at(o.from), at(x.from)) < 1.2 || apart(at(o.from), at(x.to)) < 1.2))) fail('blocks too close');
      }
    } else if (step.kind === 'plan') {
      if (new Set(step.cards).size !== step.cards.length || !step.cards.every(c => CARDS[c])) fail('a broken plan');
      if (step.ask && !Number.isInteger(step.ask.hole / step.ask.holds)) fail('half a lorry load');
    } else if (step.kind !== 'haul') fail('unknown job');
  }
  if (!playThrough(site).done) fail('the job cannot be finished');
  return true;
}
