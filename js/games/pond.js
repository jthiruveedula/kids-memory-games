// Skill: noticing that some things float and some go to the bottom. Exploring only, never scored.
// Core loop: tap a thing, it drops into the pond, then watch where it goes.
// Machine: a pond seen from the side, water above and sand below.
// Feedback: the same ripple and gentle loudness for all; sinkers slow down once they are in the water.
// Endless free play: level 0 has two things, level 1 has three; nothing is ever right or wrong.
import { h, button, pic, nudge } from '../engine/dom.js';
import { int, shuffle, sample } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { wiggle } from './basket.js';
import { land, machine, move, rest, sky, still, weather } from './drop.js';

export const FLOATS = ['duck', 'leaf', 'boat', 'apple'];
export const SINKS = ['key', 'spoon', 'bell'];
const XS = { 2: [105, 215], 3: [80, 160, 240] };
const SIZE = 0.62;
const SURFACE = 130, BED = 278, ABOVE = 68;
// Back of the pond: sky, deep water, sand bed. Front: see-through water, the surface line and the bank.
const BACK = land(SURFACE, 'f-sea') + `<rect x="-900" y="${BED}" width="2100" height="1200" class="f-sand"/>`
  // The jetty where things wait.
  + `<path d="M54 100V${BED}M272 100V${BED}" fill="none" class="s-wood" stroke-width="10"/>`
  + '<rect x="42" y="96" width="248" height="12" rx="6" class="f-wood"/>';
const FRONT = `<rect x="-900" y="${SURFACE}" width="2100" height="${BED - SURFACE}" class="f-sky" opacity=".35"/>`
  + `<rect x="-900" y="${SURFACE - 3}" width="2100" height="6" class="f-foam"/>`
  + `<path d="M-900 ${SURFACE - 26}H-4Q22 ${SURFACE - 22} 14 ${SURFACE + 16}Q6 ${BED - 40} 26 ${BED + 8}H-900Z" class="f-moss"/>`
  + `<path d="M12 ${SURFACE - 24}v-44M20 ${SURFACE - 20}l5-34" fill="none" class="s-moss" stroke-width="5" stroke-linecap="round"/>`;
const shown = (name, x, y, k) => `<g transform="translate(${x} ${y})">${place(name, 0, 0, k)}</g>`;

export default {
  id: 'pond',
  title: 'The Pond',
  place: 'The Pond',
  skill: 'Free play with no end: watch some things stay on top of water and some go down. No right answers.',
  tip: 'At bath time, try a cup, a spoon and a toy, and just watch together.',
  free: true,
  top: 1,
  voice: 'physics',
  paper: 'physics',
  family: 'physics',
  css: ['physics', 'maths'],
  close: 'What a lot of splashing.',
  ask: 'What stayed on top?',

  make(level, rng) {
    const sinks = level && rng() < 0.5 ? 2 : 1;
    return {
      sky: sky(rng),
      shift: (int(rng, 0, 2) - 1) * 16,
      things: shuffle(rng, [...sample(rng, SINKS, sinks).map(name => ({ name, floats: false })),
        ...sample(rng, FLOATS, (level ? 3 : 2) - sinks).map(name => ({ name, floats: true }))]),
    };
  },

  verify({ things, shift = 0 }, level) {
    if (![-16, 0, 16].includes(shift)) throw new Error('bad layout');
    if (things?.length !== (level ? 3 : 2)) throw new Error('wrong number of things');
    if (things.some(t => !(t.floats ? FLOATS : SINKS).includes(t.name))) throw new Error('bad thing');
    if (new Set(things.map(t => t.name)).size !== things.length) throw new Error('same thing twice');
    if (!things.some(t => t.floats) || things.every(t => t.floats)) throw new Error('need one of each');
    return true;
  },

  art: () => frame(BACK + shown('duck', 90, SURFACE - 8, 1.6) + shown('key', 215, 235, 1.3) + FRONT, 300, 300),
  scene: () => frame(BACK + shown('boat', 80, SURFACE - 8, 1.4) + shown('duck', 220, SURFACE - 8, 1.4)
    + shown('bell', 150, 240, 1.3) + FRONT, 300, 300),

  mount(ctx, { things, sky: today, shift = 0 }) {
    const { scope, audio } = ctx;
    const xs = XS[things.length].map(x => x + shift);
    const box = machine(BACK + weather(today, 16)
      + things.map((t, i) => `<g class="thing thing-${i}"><g class="face">${place(t.name, 0, 0, SIZE)}</g></g>`).join('')
      + FRONT
      + things.map((t, i) => `<g class="ripple ripple-${i} away"><g transform="translate(${xs[i]} ${SURFACE})">`
        + '<ellipse rx="36" ry="8" fill="none" class="s-foam" stroke-width="5"/></g></g>').join(''), 300, 300);
    const moving = new Set();
    const picks = things.map((t, i) =>
      button(scope, { class: 'pick', 'aria-label': t.name }, el => plop(i, el), pic(t.name)));
    const done = button(scope, { class: 'pick done', 'aria-label': 'All done' }, () => ctx.win(done), pic('check'));
    ctx.stage.append(h('div', { class: 'g g-pond' },
      h('div', { class: 'exit' }, done), box, h('div', { class: 'row' }, picks)));
    things.forEach((t, i) => rest(box.querySelector(`.thing-${i}`), xs[i], ABOVE));
    ctx.tell('Tap one. Watch it in the pond.');
    ctx.guide(() => { nudge(scope, picks[0], 'point', 1000); return picks[0]; });

    async function plop(i, el) {
      if (moving.has(i)) return wiggle(ctx, el);
      moving.add(i);
      const thing = box.querySelector(`.thing-${i}`), ripple = box.querySelector(`.ripple-${i}`);
      const x = xs[i];
      ripple.classList.add('away');
      audio.tap();
      await move(scope, thing, [[x, ABOVE], [x, SURFACE]], 600, 'ease-in');
      const floats = things[i].floats;
      if (floats) audio.splash(); else audio.thud();
      // With reduced motion there is no spreading ring.
      if (!still()) {
        ripple.classList.remove('away');
        ripple.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
      }
      // Floaters bob at the top; sinkers are slowed by the water and drift down to the sand.
      await move(scope, thing, floats ? [[x, SURFACE], [x, SURFACE + 24], [x, SURFACE - 18], [x, SURFACE - 6]]
        : [[x, SURFACE], [x + 8, 180, 10], [x - 6, 222, -8], [x, BED - 22]], floats ? 900 : 1800, floats ? 'ease-in-out' : 'ease-out');
      moving.delete(i);
    }
  },
};
