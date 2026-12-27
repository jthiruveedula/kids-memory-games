// Skill: rolling; a ball put at the top of a slope rolls, and a steeper one carries it further.
// Core loop: tap a lane, the ball goes to the top, rolls down and along toward the friend.
// Machine: leaf-lane ramps with a friend waiting at the far end.
// Feedback: the steep lane reaches the friend; the flat one stops short and the ball goes back.
// Difficulty ramp: level 0 is one lane to enjoy, level 1 chooses steep or flat.
import { h, button } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, palArt } from '../pals.js';
import { BALL, land, machine, move, point, rest, sky, weather } from './drop.js';

const FRIENDS = ['lion', 'elephant', 'owl', 'giraffe', 'turtle'];
// Ball centres: at the top, at the foot of the slope, and where it comes to rest.
const LANES = {
  steep: { top: [42, 14], foot: [115, 98], end: [180, 98], slope: 'M0 30 100 140H0Z' },
  flat: { top: [44, 63], foot: [122, 98], end: [138, 98], slope: 'M0 90 120 140H0Z' },
};
const lane = (kind, friend, today) => `<g transform="translate(0 30)">${land(140)}`
  + weather(today, -8)
  + `<path d="${LANES[kind].slope}" class="f-leaf"/><g transform="translate(180 -10) scale(1.25)">${palArt(friend)}</g>`
  + `<g class="ball"><g class="face"><g transform="scale(2.6)">${BALL}</g></g></g></g>`;
const turn = dx => Math.round(dx * 1.8);

export default {
  id: 'ramp',
  title: 'Leaf-Lane Ramps',
  place: 'The Leaf Lanes',
  skill: 'Practises watching things roll. At level 1 the child picks the steep or the flat lane to reach a friend.',
  tip: 'Lean a tray on a cushion, then on two, and let a ball roll off each.',
  top: 1,
  voice: 'physics',
  paper: 'physics',
  close: 'The ball rolled all the way.',
  ask: 'Which way did the ball roll?',

  make(level, rng) {
    return { friend: one(rng, FRIENDS), lanes: level ? shuffle(rng, ['steep', 'flat']) : ['steep'], sky: sky(rng) };
  },

  verify({ friend, lanes }, level) {
    if (!FRIENDS.includes(friend)) throw new Error('unknown friend');
    if (lanes?.length !== (level ? 2 : 1) || new Set(lanes).size !== lanes.length) throw new Error('wrong lanes');
    if (lanes.some(k => !LANES[k]) || !lanes.includes('steep')) throw new Error('no way to reach the friend');
    return true;
  },

  art: () => frame(lane('steep', 'owl'), 300, 180),
  scene: () => frame(lane('steep', 'turtle'), 300, 180),

  mount(ctx, { friend, lanes, sky: today }) {
    const { scope, audio } = ctx;
    let busy = false;
    const made = lanes.map((kind, i) => {
      const box = machine(lane(kind, friend, today), 300, 180);
      const el = button(scope, { class: 'lane', 'aria-label': kind === 'steep' ? 'High ramp' : 'Low ramp' }, () => roll(i), box);
      return { kind, el, ball: box.querySelector('.ball'), face: box.querySelector('.face') };
    });
    ctx.stage.append(h('div', { class: 'g g-ramp' }, made.map(m => m.el)));
    const wait = m => { rest(m.ball, ...LANES[m.kind].top); };
    made.forEach(wait);
    const good = made.find(m => m.kind === 'steep');
    ctx.tell(lanes.length > 1 ? `Which ramp gets to the ${friend}?` : 'Tap. Put the ball on top.');
    const hint = step => {
      if (step > 1) for (const m of made) if (m !== good) m.el.classList.add('faded');
      point(scope, good.face);
      if (step > 2) ctx.tell('This high one. Tap it.');
    };
    ctx.guide(hint);

    async function roll(i) {
      if (busy) return;
      busy = true;
      ctx.guide(null);
      for (const m of made) m.el.classList.remove('faded');
      const m = made[i], { top, foot, end } = LANES[m.kind];
      audio.roll(1.1);
      await move(scope, m.ball, [[...top, 0, 'ease-in'], [...foot, turn(foot[0] - top[0]), 'ease-out'], [...end, turn(end[0] - top[0])]], 1100);
      if (m === good) return ctx.win(m.el);
      ctx.slip(m.el);
      ctx.tell('Not quite there. Try again.');
      await scope.wait(700);
      wait(m);
      busy = false;
      ctx.guide(hint);
    }
  },
};
