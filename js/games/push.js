// Skill: push strength; a gentle push rolls a little way, a big push rolls a long way.
// Core loop: tap a hand, the child's ride rolls toward the garage and stops where the push runs out.
// Machine: the ride on a lane of squares; the hand's dots say how many smooth squares it pushes for.
// Difficulty ramp: 0-1 little or big, as often as you like; 2-3 one exact push; 4 rough squares;
// 5-6 two pushes that add up; 7-8 bump a second car (yours stops, it goes on); 9-10 fewest pushes.
import { h, button, draw, nudge } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, palArt, pipArt } from '../pals.js';
import { answer, land, LINE, machine, move, point, rest, rolled, still, sky, thump, weather, wiggle, beside } from './drop.js';
import { cleanRide, rideArt } from '../vehicle.js';

const FRIENDS = ['lion', 'elephant', 'owl', 'giraffe', 'turtle'];
export const STEP = { gentle: 1, big: 2 };
const FLOOR = 270, LEFT = 46, WIDE = 212;
// One row per level: squares on the lane, the pushes offered, rough squares, and how the lane is played.
export const PLANS = [
  { mode: 'try', n: [4] },
  { mode: 'try', n: [6, 7] },
  { mode: 'once', n: [7, 8, 9], hands: [[1, 2, 3]], start: 3, dist: [1, 3] },
  { mode: 'once', n: 9, hands: [[2, 3, 4, 5]], start: 2, dist: [2, 5] },
  { mode: 'once', n: 10, hands: [[2, 3, 4, 5, 6]], start: 1, rough: 3 },
  { mode: 'two', n: 10, hands: [[1, 2, 3, 4], [1, 3, 4], [2, 3, 4], [1, 2, 4], [2, 3, 5]], start: 2 },
  { mode: 'two', n: 10, hands: [[2, 3, 5]], start: 1, rough: 2 },
  { mode: 'bump', n: 10, hands: [[3, 4, 5, 6], [2, 4, 5, 6], [2, 3, 5, 6], [2, 3, 4, 6]] },
  { mode: 'bump', n: 11, hands: [[3, 4, 5, 6, 7]], rough: 2 },
  { mode: 'few', n: 11, hands: [[1, 3, 4], [1, 4, 5], [1, 5, 6], [2, 5, 6]], start: 2 },
  { mode: 'few', n: 11, hands: [[1, 3, 4], [2, 3, 5], [1, 4, 5], [2, 4, 5]], start: 1, rough: 2 },
];

// Where one push of `e` leaves things: { pip, car }. In a bump, the ride (pip) stops behind the car and the car takes the rest.
export function shove({ start, car, n, rough }, e, from = start) {
  if (car === undefined) return { pip: rolled(from, e, rough, n - 1) };
  const pip = rolled(from, e, rough, car - 1);
  let left = e;
  for (let i = from + 1; i <= pip; i++) left -= rough.includes(i) ? 2 : 1;
  return { pip, car: pip === car - 1 ? rolled(car, left, rough, n - 1) : car };
}
// Fewest pushes from a square to the garage (Infinity if none).
export function fewest(p, from) {
  const seen = new Set([from]);
  for (let turn = 0, now = [from]; now.length; turn++) {
    if (now.includes(p.target)) return turn;
    now = now.flatMap(at => p.hands.map(e => shove(p, e, at).pip)).filter(to => to <= p.target && !seen.has(to) && seen.add(to));
  }
  return Infinity;
}
// Always taking the biggest push that does not overshoot: what a child tries first.
export function greedy(p) {
  let at = p.start, turns = 0;
  while (at !== p.target) {
    const next = [...p.hands].sort((a, b) => b - a).map(e => shove(p, e, at).pip).find(to => to > at && to <= p.target);
    if (next === undefined) return Infinity;
    at = next;
    turns++;
  }
  return turns;
}
export const budget = p => p.mode === 'two' ? 2 : p.mode === 'few' ? fewest(p, p.start) : 1;
// The pushes that are right from here, with `used` pushes already made.
export function good(p, pos, used) {
  if (p.mode === 'bump') return p.hands.filter(e => shove(p, e).car === p.target);
  const left = budget(p) - used - 1;
  return p.hands.filter(e => {
    const to = shove(p, e, pos).pip;
    if (p.mode === 'two') return left ? to < p.target && p.hands.some(f => shove(p, f, to).pip === p.target) : to === p.target;
    return to <= p.target && fewest(p, to) <= left;
  });
}
function proven(p) {
  if (p.mode === 'once' || p.mode === 'bump') return good(p, p.start, 0).length === 1;
  if (p.mode === 'two') return p.hands.every(e => shove(p, e).pip !== p.target) && good(p, p.start, 0).length > 0;
  const min = fewest(p, p.start);
  return Number.isFinite(min) && min >= 2 && greedy(p) > min;
}
function compose(rng, level) {
  const plan = PLANS[level];
  const n = Array.isArray(plan.n) ? one(rng, plan.n) : plan.n, hands = one(rng, plan.hands);
  const car = plan.mode === 'bump' ? int(rng, 2, 4) : undefined;
  const start = car === undefined ? int(rng, 0, plan.start) : 0;
  const free = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(i => i !== start && i !== car && i !== car - 1);
  const rough = shuffle(rng, free).slice(0, plan.rough ?? 0).sort((a, b) => a - b);
  const from = car ?? start;
  const target = int(rng, from + 1, n - 1);
  if (plan.dist && (target - start < plan.dist[0] || target - start > plan.dist[1])) return null;
  const p = { mode: plan.mode, friend: one(rng, FRIENDS), spots: n, n, start, target, rough, hands, sky: sky(rng), ...(car === undefined ? {} : { car }) };
  if (!proven(p)) return null;
  return p;
}

const at = (i, n) => LEFT + i * WIDE / (n - 1);
const size = (n, bump) => Math.min(bump ? 0.55 : 0.62, Math.max(bump ? 0.23 : 0.4, WIDE / (n - 1) * (bump ? 1.05 : 1.8) / 140));
const ROAD = land(215) + '<rect x="-900" y="232" width="2100" height="62" class="f-sand"/>';
const squares = (n, rough) => Array.from({ length: n }, (_, i) => {
  const x = at(i, n), w = WIDE / (n - 1) - 3;
  return `<rect x="${x - w / 2}" y="272" width="${w}" height="18" rx="4" class="f-foam s-ink" stroke-width="2"/>`
    + (rough.includes(i) ? [-0.28, 0, 0.28].map((d, k) => `<circle cx="${x + d * w}" cy="${k === 1 ? 277 : 284}" r="${Math.min(4, w / 6)}" class="f-stone s-ink" stroke-width="1.5"/>`).join('') : '');
}).join('');
// The garage is the goal: a house with an open door on its square, with the friend waiting on the roof.
const garage = (friend, x, w) => `<path d="M${x - w / 2} ${FLOOR}V222L${x} 190 ${x + w / 2} 222V${FLOOR}Z" class="f-wood s-ink" stroke-width="3" stroke-linejoin="round"/>`
  + `<rect x="${x - w * 0.36}" y="228" width="${w * 0.72}" height="42" class="f-foam s-ink" stroke-width="2"/>`
  + `<g transform="translate(${x - 26} 140) scale(.52)">${palArt(friend)}</g>`;
const bodyOf = k => `<g transform="translate(${-80 * k} ${-100 * k}) scale(${k})">${pipArt()}</g>`;
// The child's own ride, with its tyres on the point it is moved to.
const car = (k, ride) => `<g class="car"><g class="face">${ride ? `<g transform="scale(${k * 1.55}) translate(-50 -60)">${rideArt(ride)}</g>` : bodyOf(k)}</g></g>`;
const other = (k, paint = 'sea') => `<g class="other"><g transform="translate(${-80 * k} ${-100 * k}) scale(${k})">`
  + `<rect x="14" y="24" width="132" height="62" rx="12" class="f-${paint} s-ink" stroke-width="5"/><rect x="92" y="34" width="34" height="22" rx="6" class="f-foam"/>`
  + '<circle cx="46" cy="90" r="17" class="f-stone s-ink" stroke-width="5"/><circle cx="116" cy="90" r="17" class="f-stone s-ink" stroke-width="5"/></g></g>';
const PUFF = '<g class="puff">' + [[-9, 0, 9], [3, -11, 12], [13, 2, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="f-foam s-ink" stroke-width="2"/>`).join('') + '</g>';
const picture = (friend, pos) => frame(ROAD + squares(5, []) + garage(friend, at(3, 5), 80)
  + `<g transform="translate(${at(pos, 5)} ${FLOOR})">${bodyOf(0.55)}</g>`, 300, 300);
const dots = v => Array.from({ length: v }, (_, i) => `<circle cx="${50 + (i - (v - 1) / 2) * 13}" cy="86" r="5.5" class="f-ink"/>`).join('');
const hand = (k, v) => frame(`<g transform="translate(50 ${v ? 40 : 54}) scale(${k})" class="f-sand s-ink" stroke-width="4" stroke-linejoin="round">`
  + '<path d="M-24 6V-28a7 7 0 0 1 14 0v22-32a7 7 0 0 1 14 0v32-28a7 7 0 0 1 14 0v34l8-10a7 7 0 0 1 11 9L20 30Q10 42-4 42-24 40-24 6Z"/></g>' + (v ? dots(v) : ''), 100, 100);

export default {
  id: 'push',
  title: 'Push and Roll!',
  place: 'The Leaf Lanes',
  skill: 'Practises choosing how hard to push, then counting it, adding pushes and planning a bump.',
  tip: 'Take turns rolling a toy car to each other, gently and then big.',
  top: 10,
  css: ['physics', 'push'],
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'You got to every garage.',
  ask: 'Was it a little push or a big push?',

  make(level, rng) {
    const plan = PLANS[level];
    if (plan.mode !== 'try') {
      for (let i = 0; i < 3000; i++) {
        const p = compose(rng, level);
        if (p) return p;
      }
      throw new Error('push: no road');
    }
    const n = one(rng, plan.n);
    // Never at the very end of the road, so a push too far can be seen to go past.
    const target = one(rng, Array.from({ length: n - 2 }, (_, i) => i + 1));
    return { mode: 'try', friend: one(rng, FRIENDS), spots: n, n, start: 0, target, rough: [], hands: shuffle(rng, ['gentle', 'big']), sky: sky(rng) };
  },

  verify(p, level) {
    const plan = PLANS[level];
    const fail = why => { throw new Error(`push: ${why}`); };
    const { friend, spots, n, start, target, hands, rough } = p;
    if (p.mode !== plan.mode || spots !== n || !(Array.isArray(plan.n) ? plan.n.includes(n) : n === plan.n)) fail('bad road');
    if (!FRIENDS.includes(friend) || !Number.isInteger(start) || start < 0 || start >= n) fail('bad start');
    if (!Number.isInteger(target) || target <= start || target > n - 1) fail('bad stop');
    if (rough?.length !== (plan.rough ?? 0) || rough.includes(start)) fail('bad ground');
    if (plan.mode === 'try') {
      if (start !== 0 || target > n - 2 || [...(hands ?? [])].sort().join() !== 'big,gentle') fail('need both hands');
    } else {
      if (!plan.hands.some(h => h.join() === hands?.join())) fail('wrong hands');
      if ((plan.mode === 'bump') !== (p.car !== undefined) || !proven(p)) fail('no answer');
    }
    return true;
  },

  art: () => picture('lion', 0),
  scene: () => picture('turtle', 1),

  mount(ctx, p) {
    const { scope, audio } = ctx;
    const { friend, spots: n, start, target, hands, rough, mode, sky: today } = p;
    const bump = mode === 'bump';
    // On the shortest road the car and garage are kept narrower than one square, so a push too far shows both.
    const k = n === 4 ? Math.min(size(n, bump), WIDE / (n - 1) / 155) : size(n, bump);
    const ride = cleanRide(ctx.ride);
    const mine = ride.kind;
    const rival = ride.colour === 1 ? 'sun' : 'sea';
    const colour = rival === 'sun' ? 'yellow' : 'blue';
    const box = machine(ROAD + weather(today, 36) + garage(friend, at(target, n), Math.min(n === 4 ? 64 : 84, Math.max(46, WIDE / (n - 1) * 1.8))) + squares(n, rough)
      + (bump ? other(k, rival) : '') + car(k, ride) + PUFF, 300, 300);
    // Frame the lane and the garage, not the empty sky above them.
    // A long lane also gives up its side margins, so phones draw the cars bigger.
    box.querySelector('svg')?.setAttribute('viewBox', n >= 9 ? '14 112 272 186' : '0 112 300 186');
    const el = box.querySelector('.car');
    const them = bump ? box.querySelector('.other') : null;
    let pos = start, used = 0, busy = false;
    const exact = mode !== 'try';
    const picks = hands.map(v => button(scope, {
      class: exact ? 'pick dotted' : `pick ${v}`,
      'aria-label': exact ? `Push ${v} dots` : v === 'big' ? 'Big push' : 'Little push',
    }, () => push(v), draw(exact ? hand(0.62, v) : hand(v === 'big' ? 1 : 0.6))));
    const want = () => picks[hands.indexOf(exact ? good(p, pos, used)[0] : Math.abs(target - pos) > 1 ? 'big' : 'gentle')];
    const row = h('div', { class: 'row' }, picks);
    ctx.stage.append(h('div', { class: 'g g-push' }, box, row));
    beside(ctx, row, picks);
    // A little cloud where the two touch.
    const puff = x => {
      const cloud = box.querySelector('.puff');
      if (!cloud) return;
      cloud.setAttribute('transform', `translate(${x} ${FLOOR - 36})`);
      nudge(scope, cloud, 'on', 700);
    };
    const park = () => {
      rest(el, at(pos, n), FLOOR);
      if (them) rest(them, at(p.car, n), FLOOR);
    };
    park();
    const ask = {
      try: `Tap a hand. Push your ${mine} to the garage.`,
      once: `One push takes your ${mine} home.`,
      two: 'Reach the garage with two pushes.',
      bump: `Bump the ${colour} car into the garage.`,
      few: rough.length ? 'Reach the garage in few pushes.' : 'Reach the garage. Use as few pushes as you can.',
    }[mode] + (rough.length ? ' Stones cost two dots.' : bump ? ` Your ${mine} stops there.` : '');
    ctx.tell(ask);
    const hint = step => {
      if (step === 1) {
        picks.forEach(b => point(scope, b));
        return picks[0];
      }
      const next = want();
      picks.forEach(b => b !== next && b.classList.add('faded'));
      point(scope, next);
      if (step > 2) ctx.tell('This hand. Tap it.');
      return answer(next);
    };
    ctx.guide(hint);

    async function roll(thing, from, to, ms) {
      const a = at(from, n), b = at(to, n);
      // The wheels turn as far as the road goes by (wheel radius 18 before scaling).
      const turns = Math.round((b - a) * 180 / (Math.PI * 18 * k));
      if (!still()) for (const w of thing.querySelectorAll('.pip-wheel')) {
        w.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${turns}deg)` }], { duration: ms, easing: 'ease-out' });
      }
      await move(scope, thing, [[a, FLOOR], [b, FLOOR]], ms, 'ease-out');
    }

    async function again(pick, line) {
      ctx.slip(pick);
      ctx.tell(line);
      await scope.wait(LINE);
      pos = start;
      used = 0;
      park();
    }

    async function push(v) {
      const pick = picks[hands.indexOf(v)];
      if (busy) return wiggle(ctx, pick);
      busy = true;
      ctx.guide(null);
      audio.tap();
      for (const b of picks) b.classList.remove('faded');
      const big = v === 'big' || v > 3;
      audio.vroom(big ? 0.9 : 0.6);
      const way = exact ? 1 : Math.sign(target - pos);
      const from = pos;
      const to = exact ? shove(p, v, from) : { pip: Math.max(0, Math.min(n - 1, from + way * STEP[v])) };
      pos = to.pip;
      used++;
      await roll(el, from, pos, big ? 1400 : 1000);
      let at_ = pos;
      if (bump && to.car !== p.car) {
        thump(ctx, 'bounce');
        puff(at(p.car, n) - WIDE / (n - 1) / 2);
        await roll(them, p.car, to.car, 1000);
      }
      if (bump) at_ = to.car;
      if (at_ === target) {
        thump(ctx, 'thud');
        ctx.tell('The road rubs, so it slows and stops.');
        await scope.wait(LINE);
        return ctx.win(box);
      }
      if (mode === 'try') {
        if (Math.sign(target - pos) !== way) {
          ctx.slip(pick);
          ctx.tell(v === 'big' ? 'Too far! A big push goes a long way.' : 'Too far! Push back gently.');
        } else ctx.tell(v === 'big' ? 'A big push goes far. A bit more!' : 'A little push goes a little way.');
      } else if (bump) {
        await again(pick, to.pip < p.car - 1 ? `Your ${mine} did not reach the car. Pick more dots.`
          : to.car < target ? `The ${colour} car stopped short. Pick more dots.` : `The ${colour} car went past. Pick fewer dots.`);
      } else if (mode === 'once') {
        await again(pick, pos < target ? 'Too short. Pick a push with more dots.' : 'Too far. Pick a push with fewer dots.');
      } else if (used < budget(p) && good(p, pos, used).length) {
        ctx.tell('Good rolling. Now push again.');
      } else {
        await again(pick, pos > target ? 'Past the garage. Start again with smaller pushes.'
          : mode === 'two' ? 'Two pushes will not get there like that. Try again.' : 'That way takes more pushes. Try another first push.');
      }
      busy = false;
      ctx.guide(hint);
    }
  },
};
