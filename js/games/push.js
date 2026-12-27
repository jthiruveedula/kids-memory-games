// Skill: push strength; a gentle push rolls a little way, a big push rolls a long way.
// Core loop: tap a small or a big hand, Pip rolls toward the friend and stays where the push ends.
// Machine: Pip on a leaf-lane with a friend standing at the place to stop.
// Feedback: short stays for another push; too far rolls past, stops, and the next push comes back.
// Difficulty ramp: level 0 near or far, level 1 a longer road, level 2 from anywhere on it.
import { h, button, draw } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, palArt, pipArt } from '../pals.js';
import { answer, land, LINE, machine, move, point, rest, still, sky, thump, weather, wiggle, beside } from './drop.js';

const FRIENDS = ['lion', 'elephant', 'owl', 'giraffe', 'turtle'];
export const STEP = { gentle: 1, big: 2 };
export const SPOTS = [[4], [5, 6], [6, 7]];
const K = 0.55, Y = 227;
const xs = (i, n) => Math.round(i * (300 - 84) / (n - 1));
const ROAD = land(215) + '<rect x="-900" y="232" width="2100" height="62" class="f-sand"/>';
// The friend's feet are on the road, right where Pip should stop.
const pal = (friend, x) => `<ellipse cx="${x + 42}" cy="288" rx="44" ry="7" class="f-foam"/>`
  + `<ellipse cx="${x + 42}" cy="240" rx="30" ry="6" class="f-foam"/>`
  + `<g transform="translate(${x} 138) scale(.85)">${palArt(friend)}</g>`;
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
  top: 2,
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'Pip got to every friend.',
  ask: 'Was it a little push or a big push?',

  make(level, rng) {
    const n = one(rng, SPOTS[level]);
    const start = level === 2 ? int(rng, 0, n - 1) : 0;
    // Never at the very end of the road, so a push too far can be seen to go past.
    const target = one(rng, Array.from({ length: n - 2 }, (_, i) => i + 1).filter(t => t !== start));
    return { friend: one(rng, FRIENDS), spots: n, start, target, hands: shuffle(rng, ['gentle', 'big']), sky: sky(rng) };
  },

  verify({ friend, spots, start, target, hands }, level) {
    if (!FRIENDS.includes(friend) || !SPOTS[level].includes(spots)) throw new Error('bad road');
    if (!Number.isInteger(start) || start < 0 || start >= spots || (level < 2 && start !== 0)) throw new Error('bad start');
    if (!Number.isInteger(target) || target < 1 || target > spots - 2 || target === start) throw new Error('bad stop');
    if ([...(hands ?? [])].sort().join() !== 'big,gentle') throw new Error('need both hands');
    return true;
  },

  art: () => frame(ROAD + pal('lion', xs(2, 4)) + parked(0), 300, 300),
  scene: () => frame(ROAD + pal('turtle', xs(2, 4)) + parked(xs(1, 4)), 300, 300),

  mount(ctx, { friend, spots: n, start, target, hands, sky: today }) {
    const { scope, audio } = ctx;
    const box = machine(ROAD + weather(today, 36) + pal(friend, xs(target, n)) + car, 300, 300);
    const el = box.querySelector('.car');
    let pos = start, busy = false;
    const picks = hands.map(size => button(scope, { class: `pick ${size}`, 'aria-label': size === 'big' ? 'Big push' : 'Little push' },
      () => push(size), draw(hand(size === 'big' ? 1 : 0.6))));
    const want = () => picks[hands.indexOf(Math.abs(target - pos) > 1 ? 'big' : 'gentle')];
    const row = h('div', { class: 'row' }, picks);
    ctx.stage.append(h('div', { class: 'g g-push' }, box, row));
    beside(ctx, row, picks);
    rest(el, xs(pos, n), Y);
    const ask = `Push Pip to the ${friend}.`;
    ctx.tell(ask);
    const hint = step => {
      if (step === 1) {
        picks.forEach(p => point(scope, p));
        return picks[0];
      }
      picks.forEach(p => p !== want() && p.classList.add('faded'));
      point(scope, want());
      if (step > 2) ctx.tell('This hand. Tap it.');
      return answer(want());
    };
    ctx.guide(hint);

    async function push(size) {
      const pick = picks[hands.indexOf(size)];
      if (busy) return wiggle(ctx, pick);
      busy = true;
      ctx.guide(null);
      audio.tap();
      for (const p of picks) p.classList.remove('faded');
      audio.vroom(size === 'big' ? 0.9 : 0.6);
      const way = Math.sign(target - pos);
      const to = Math.max(0, Math.min(n - 1, pos + way * STEP[size]));
      const from = xs(pos, n), next = xs(to, n), ms = size === 'big' ? 1400 : 1000;
      // The wheels turn as far as the road goes by (wheel radius 18 before scaling).
      const turns = Math.round((next - from) * 180 / (Math.PI * 18 * K));
      if (!still()) for (const w of box.querySelectorAll('.pip-wheel')) {
        w.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${turns}deg)` }], { duration: ms, easing: 'ease-out' });
      }
      pos = to;
      await move(scope, el, [[from, Y], [next, Y]], ms, 'ease-out');
      if (pos === target) {
        thump(ctx, 'thud');
        ctx.tell('The road rubs, so Pip slows and stops.');
        await scope.wait(LINE);
        return ctx.win(box);
      }
      if (Math.sign(target - pos) !== way) {
        ctx.slip(pick);
        ctx.tell(size === 'big' ? 'Too far! A big push goes a long way.' : 'Too far! Push back gently.');
      } else ctx.tell(size === 'big' ? 'A big push goes far. A bit more!' : 'A little push goes a little way.');
      busy = false;
      ctx.guide(hint);
    }
  },
};
