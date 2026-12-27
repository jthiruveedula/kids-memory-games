// Skill: rolling; a ball put at the top of a slope rolls, and a steeper one rolls faster and further.
// Core loop: tap a lane, the ball goes to the top, rolls down and along, and stops where it stops.
// Machine: leaf-lane ramps of different heights with a friend waiting near or far.
// Feedback: the ball reaches the friend, stops short, or rolls past; it stays there to be looked at.
// Difficulty ramp: level 0 is one ramp to enjoy, level 1 chooses of two, level 2 of three.
import { h, button } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, palArt } from '../pals.js';
import { answer, BALL, land, LINE, machine, move, point, rest, sky, thump, weather, wiggle } from './drop.js';

const FRIENDS = ['lion', 'elephant', 'owl', 'giraffe', 'turtle'];
const LANES = [['steep'], ['flat', 'steep'], ['flat', 'mid', 'steep']];
// How high each ramp is beside the steepest. Roll distance on the flat follows height.
const HIGH = { flat: 0.4, mid: 0.7, steep: 1 };
const NAME = { flat: 'Low ramp', mid: 'Middle ramp', steep: 'High ramp' };
const R = 22, FOOT = 98, FAR = 120, G_UNITS = 600;

// Where the ball is and how long it takes, in view units, for a view `hgt` tall.
export function course(kind, hgt = 180, high = HIGH[kind], far = FAR) {
  const ground = hgt - 40, tall = Math.min(200, Math.round(ground * 0.7)), rise = tall * high;
  const length = Math.hypot(90, rise), ux = 90 / length, uy = rise / length;
  const s = Math.max(8, (R + 8 - uy * R) / ux);
  const top = [Math.round(ux * s + uy * R), Math.round(ground - rise + uy * s - ux * R)];
  const foot = [FOOT, ground - R], end = [Math.round(FOOT + far * high), ground - R];
  const slope = Math.hypot(foot[0] - top[0], foot[1] - top[1]), flat = end[0] - foot[0];
  const down = Math.sqrt(2 * slope / (G_UNITS * uy)), speed = 2 * slope / down, along = 2 * flat / speed;
  const turn = d => Math.round(d * 180 / (Math.PI * R));
  return { ground, rise, top, foot, end, speed, ms: Math.round((down + along) * 1000), at: down / (down + along),
    turns: [turn(slope), turn(slope + flat)] };
}

// Grass rubs the ball, so every ramp rolls less far on it.
const FARS = { smooth: FAR, grass: 95 };
// Heights sampled per round; the ranges stay far enough apart that only one ramp reaches.
const HEIGHTS = { flat: [0.3, 0.35, 0.4], mid: [0.64, 0.67, 0.7], steep: [0.95, 0.97, 1] };
const ALONE = [0.75, 0.82, 0.9, 1];
const tufts = ground => Array.from({ length: 9 }, (_, i) => `<path d="M${FOOT + 8 + i * 16} ${ground}l3 -8 3 8 3 -6 3 6" fill="none" class="s-moss" stroke-width="3"/>`).join('');
const lane = (kind, goal, friend, today, hgt = 180, ring = false, high = HIGH, surface = 'smooth') => {
  const c = course(kind, hgt, high[kind], FARS[surface]), stop = course(goal, hgt, high[goal], FARS[surface]).end[0];
  return land(c.ground) + weather(today, 22)
    + `<path d="M0 ${c.ground - c.rise} 90 ${c.ground}H0Z" class="f-leaf"/>`
    + `<ellipse cx="${stop}" cy="${c.ground + 5}" rx="26" ry="7" class="f-sand"/>`
    + `<g transform="translate(${stop - 2} ${c.ground - 94}) scale(.8)">${palArt(friend)}</g>`
    + (surface === 'grass' ? tufts(c.ground) : '')
    + `<g class="ball"><g class="face">${ring ? `<circle r="${R + 7}" class="ring" fill="none"/>` : ''}`
    + `<g transform="scale(${R / 16})">${BALL}</g></g></g>`;
};
const picture = (kind, friend) => {
  const c = course(kind);
  return frame(lane(kind, kind, friend) + '', 300, 180).replace('class="ball"', `class="ball" transform="translate(${c.top})"`);
};
// Why it rolled as it did, in a few words.
const WHY = { flat: 'A low ramp rolls slowly and stops soon.', mid: 'A middle slope. Not too fast!', steep: 'A steep ramp rolls fast and far.' };
const RUB = 'Grass rubs the ball and slows it down.';
const wide = () => Boolean(globalThis.matchMedia?.('(orientation: landscape)').matches);

export default {
  id: 'ramp',
  title: 'Leaf-Lane Ramps',
  place: 'The Leaf Lanes',
  skill: 'Practises watching things roll, then choosing a high or low ramp to reach a friend near or far.',
  tip: 'Lean a tray on a cushion, then on two, and let a ball roll off each.',
  top: 2,
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'The ball rolled and rolled.',
  ask: 'Which way did the ball roll?',

  make(level, rng) {
    const lanes = level ? shuffle(rng, LANES[level]) : ['steep'];
    const high = Object.fromEntries(LANES[level].map(k => [k, one(rng, level ? HEIGHTS[k] : ALONE)]));
    return { friend: one(rng, FRIENDS), lanes, goal: level ? one(rng, LANES[level]) : 'steep', high, surface: one(rng, ['smooth', 'grass']), sky: sky(rng) };
  },

  verify({ friend, lanes, goal, high, surface }, level) {
    if (!FRIENDS.includes(friend)) throw new Error('unknown friend');
    if ([...(lanes ?? [])].sort().join() !== LANES[level].join()) throw new Error('wrong lanes');
    if (!lanes.includes(goal)) throw new Error('no way to reach the friend');
    if (!FARS[surface] || lanes.some(k => !(level ? HEIGHTS[k] : ALONE).includes(high?.[k]))) throw new Error('bad slope');
    // Only the right ramp's ball may stop by the friend.
    const end = k => course(k, 180, high[k], FARS[surface]).end[0];
    if (lanes.some(k => k !== goal && Math.abs(end(k) - end(goal)) < R)) throw new Error('two ramps reach');
    return true;
  },

  art: () => picture('steep', 'owl'),
  scene: () => picture('steep', 'turtle'),

  mount(ctx, { friend, lanes, goal, high, surface, sky: today }) {
    const { scope, audio } = ctx;
    const many = lanes.length > 1;
    // A tall view in portrait, so the drawing fills the stage.
    const hgt = wide() ? 180 : [400, 240, 180][lanes.length - 1];
    let busy = false;
    const made = lanes.map((kind, i) => {
      const box = machine(lane(kind, goal, friend, today, hgt, !many, high, surface), 300, hgt);
      const el = button(scope, { class: 'lane', 'aria-label': NAME[kind] }, () => roll(i), box);
      return { kind, el, ball: box.querySelector('.ball'), face: box.querySelector('.face'), away: false, c: course(kind, hgt, high[kind], FARS[surface]) };
    });
    ctx.stage.append(h('div', { class: 'g g-ramp' }, made.map(m => m.el)));
    made.forEach(m => rest(m.ball, ...m.c.top));
    const good = made.find(m => m.kind === goal);
    const ask = many ? `${surface === 'grass' ? 'Grass slows it. ' : ''}Which ramp gets to the ${friend}?` : 'Tap the ball!';
    ctx.tell(ask);
    const hint = step => {
      if (!many || step === 1) {
        for (const m of made) point(scope, m.face);
        return made[0].el;
      }
      for (const m of made) if (m !== good) m.el.classList.add('faded');
      point(scope, good.face);
      if (step > 2) ctx.tell('This one. Tap it.');
      return answer(good.el);
    };
    ctx.guide(hint);

    async function roll(i) {
      const m = made[i];
      if (busy) return wiggle(ctx, m.el);
      busy = true;
      ctx.guide(null);
      audio.tap();
      for (const x of made) x.el.classList.remove('faded');
      const { top, foot, end, turns, ms, at } = m.c;
      // A ball that already rolled is carried back up first.
      if (m.away) await move(scope, m.ball, [[...end, turns[1]], [...top, 0]], 800);
      audio.roll(ms / 1000);
      await move(scope, m.ball, [[...top, 0, 'ease-in', 1, 0], [...foot, turns[0], 'ease-out', 1, at], [...end, turns[1], 'linear', 1, 1]], ms);
      m.away = true;
      if (m === good) {
        thump(ctx, 'thud');
        ctx.tell(surface === 'grass' ? RUB : WHY[m.kind]);
        await scope.wait(LINE);
        return ctx.win(m.el);
      }
      const short = m.c.end[0] < good.c.end[0];
      ctx.slip(m.el);
      ctx.tell(short ? 'Too short. Steeper ramps roll further.' : 'Too far. Lower ramps roll less far.');
      busy = false;
      ctx.guide(hint);
    }
  },
};
