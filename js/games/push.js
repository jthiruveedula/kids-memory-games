// Skill: push strength; a gentle push rolls a little way, a big push rolls a long way.
// Core loop: tap a small or a big hand, Pip rolls, stop beside the friend.
// Machine: Pip on a leaf-lane with a friend waiting near or far.
// Feedback: short or long roll; short stays put for another push, too far rolls gently home.
// Difficulty ramp: levels 0 and 1 both offer two hands; the friend is near or far.
import { h, button, draw } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, palArt, pipArt } from '../pals.js';
import { land, machine, move, point, rest, still, sky, weather } from './drop.js';

const FRIENDS = ['lion', 'elephant', 'owl', 'giraffe', 'turtle'];
const XS = [0, 90, 180];
const STEP = { gentle: 1, big: 2 };
const ROAD = land(215) + '<rect x="-900" y="236" width="2100" height="44" class="f-sand"/>';
const Y = 182, K = 0.75;
// The friend waits behind the road, above the very spot where Pip should stop.
const pal = (friend, at) => `<ellipse cx="${XS[at] + 60}" cy="262" rx="62" ry="11" class="f-foam"/>`
  + `<g transform="translate(${XS[at]} 46) scale(1.25)">${palArt(friend)}</g>`;
const parked = x => `<g transform="translate(${x} ${Y}) scale(${K})">${pipArt()}</g>`;
const car = `<g class="car"><g class="face"><g transform="scale(${K})">${pipArt()}</g></g></g>`;
const hand = k => frame(`<g transform="translate(50 54) scale(${k})" class="f-sand s-ink" stroke-width="4" stroke-linejoin="round">`
  + '<path d="M-24 6V-28a7 7 0 0 1 14 0v22-32a7 7 0 0 1 14 0v32-28a7 7 0 0 1 14 0v34l8-10a7 7 0 0 1 11 9L20 30Q10 42-4 42-24 40-24 6Z"/></g>', 100, 100);

export default {
  id: 'push',
  title: 'Push Pip!',
  place: 'The Leaf Lanes',
  skill: 'Practises choosing how hard to push: a little for near, a lot for far.',
  tip: 'Take turns rolling a toy car to each other, gently and then big.',
  top: 1,
  voice: 'physics',
  paper: 'physics',
  close: 'Pip got to every friend.',
  ask: 'Was it a little push or a big push?',

  make(level, rng) {
    return { friend: one(rng, FRIENDS), target: one(rng, [1, 2]), hands: shuffle(rng, ['gentle', 'big']), sky: sky(rng) };
  },

  verify({ friend, target, hands }) {
    if (!FRIENDS.includes(friend) || ![1, 2].includes(target)) throw new Error('bad road');
    if ([...(hands ?? [])].sort().join() !== 'big,gentle') throw new Error('need both hands');
    return true;
  },

  art: () => frame(ROAD + pal('lion', 2) + parked(0), 300, 290),
  scene: () => frame(ROAD + pal('turtle', 1) + parked(XS[1]), 300, 290),

  mount(ctx, { friend, target, hands, sky: today }) {
    const { scope, audio } = ctx;
    const box = machine(ROAD + weather(today, 36) + pal(friend, target) + car, 300, 290);
    const el = box.querySelector('.car'), face = box.querySelector('.face');
    let pos = 0, busy = false;
    const picks = hands.map(size => button(scope, { class: `pick ${size}`, 'aria-label': size === 'big' ? 'Big push' : 'Little push' },
      () => push(size), draw(hand(size === 'big' ? 1 : 0.6))));
    const want = () => picks[hands.indexOf(target - pos > 1 ? 'big' : 'gentle')];
    ctx.stage.append(h('div', { class: 'g g-push' }, box, h('div', { class: 'row' }, picks)));
    rest(el, XS[0], Y);
    ctx.tell(`Push Pip to the ${friend}.`);
    const hint = step => {
      if (step > 1) picks.forEach(p => p !== want() && p.classList.add('faded'));
      point(scope, want());
      if (step > 2) { point(scope, face); ctx.tell('This hand. Tap it.'); }
    };
    ctx.guide(hint);

    async function roll(to, ms) {
      const turns = Math.sign(to - pos) * Math.ceil(Math.abs(to - pos) * 0.8) * 360;
      if (!still()) for (const w of box.querySelectorAll('.pip-wheel')) {
        w.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${turns}deg)` }], { duration: ms, easing: 'ease-out' });
      }
      const from = XS[pos];
      pos = to;
      await move(scope, el, [[from, Y], [XS[to], Y]], ms, 'ease-out');
    }

    async function push(size) {
      if (busy) return;
      busy = true;
      ctx.guide(null);
      for (const p of picks) p.classList.remove('faded');
      audio.vroom(size === 'big' ? 0.9 : 0.6);
      await roll(Math.min(2, pos + STEP[size]), size === 'big' ? 1300 : 900);
      if (pos === target) return ctx.win(box);
      if (pos > target) {
        ctx.slip(picks[hands.indexOf(size)]);
        ctx.tell('Too far! Back he comes.');
        await scope.wait(600);
        await roll(0, 1300);
      } else ctx.tell('A little more.');
      busy = false;
      ctx.guide(hint);
    }
  },
};
