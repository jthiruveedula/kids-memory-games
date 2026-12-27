// Skill: noticing that some things float and some go to the bottom. Exploring only, never scored.
// Core loop: tap a thing, it drops into the pond, then watch where it goes.
// Machine: a pond seen from the side, water above and sand below.
// Feedback: the same ripple and the same gentle loudness for all; a splash on top, a thud below.
// Difficulty ramp: level 0 has two things, level 1 has three; nothing is ever right or wrong.
import { h, button, pic } from '../engine/dom.js';
import { shuffle, sample } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { land, machine, move, point, rest, sky, weather } from './drop.js';

const FLOATS = ['duck', 'leaf', 'boat', 'apple'];
const SINKS = ['key', 'spoon', 'bell'];
const XS = { 2: [85, 215], 3: [62, 150, 238] };
const SIZE = { 2: 1.5, 3: 1.1 };
const SURFACE = 130, BED = 278, ABOVE = 66;
// Back of the pond: sky, deep water, sand bed. Front: see-through water, the surface line and the bank.
const BACK = land(SURFACE, 'f-sea') + `<rect x="-900" y="${BED}" width="2100" height="1200" class="f-sand"/>`;
const FRONT = `<rect x="-900" y="${SURFACE}" width="2100" height="${BED - SURFACE}" class="f-sky" opacity=".35"/>`
  + `<rect x="-900" y="${SURFACE - 3}" width="2100" height="6" class="f-foam"/>`
  + `<path d="M-900 ${SURFACE - 26}H-4Q22 ${SURFACE - 22} 14 ${SURFACE + 16}Q6 ${BED - 40} 26 ${BED + 8}H-900Z" class="f-moss"/>`
  + `<path d="M-2 ${SURFACE - 24}v-44M8 ${SURFACE - 20}l6-34" fill="none" class="s-moss" stroke-width="5" stroke-linecap="round"/>`;
const still = (name, x, y, k) => `<g transform="translate(${x} ${y})">${place(name, 0, 0, k)}</g>`;

export default {
  id: 'pond',
  title: 'The Pond',
  place: 'The Pond',
  skill: 'Practises watching closely: some things stay on top of water and some go down. There are no right answers.',
  tip: 'At bath time, try a cup, a spoon and a toy, and just watch together.',
  free: true,
  top: 1,
  voice: 'physics',
  paper: 'physics',
  close: 'What a lot of splashing.',
  ask: 'What stayed on top?',

  make(level, rng) {
    const sinks = level && rng() < 0.5 ? 2 : 1;
    return {
      sky: sky(rng),
      things: shuffle(rng, [...sample(rng, SINKS, sinks).map(name => ({ name, floats: false })),
        ...sample(rng, FLOATS, (level ? 3 : 2) - sinks).map(name => ({ name, floats: true }))]),
    };
  },

  verify({ things }, level) {
    if (things?.length !== (level ? 3 : 2)) throw new Error('wrong number of things');
    if (things.some(t => !(t.floats ? FLOATS : SINKS).includes(t.name))) throw new Error('bad thing');
    if (new Set(things.map(t => t.name)).size !== things.length) throw new Error('same thing twice');
    if (!things.some(t => t.floats) || things.every(t => t.floats)) throw new Error('need one of each');
    return true;
  },

  art: () => frame(BACK + still('duck', 90, SURFACE - 8, 1.6) + still('key', 215, 235, 1.3) + FRONT, 300, 300),
  scene: () => frame(BACK + still('boat', 80, SURFACE - 8, 1.4) + still('duck', 220, SURFACE - 8, 1.4)
    + still('bell', 150, 240, 1.3) + FRONT, 300, 300),

  mount(ctx, { things, sky: today }) {
    const { scope, audio } = ctx;
    const xs = XS[things.length];
    const size = SIZE[things.length];
    const box = machine(BACK + weather(today, 16)
      + things.map((t, i) => `<g class="thing thing-${i}"><g class="face">${place(t.name, 0, 0, size)}</g></g>`).join('')
      + FRONT
      + things.map((t, i) => `<g class="ripple ripple-${i} away"><g transform="translate(${xs[i]} ${SURFACE})">`
        + '<ellipse rx="52" ry="11" fill="none" class="s-foam" stroke-width="6"/></g></g>').join(''), 300, 300);
    let busy = false;
    const picks = things.map((t, i) =>
      button(scope, { class: 'pick', 'aria-label': t.name }, () => plop(i), pic(t.name)));
    const done = button(scope, { class: 'pick done', 'aria-label': 'All done' }, () => ctx.win(done), pic('check'));
    ctx.stage.append(h('div', { class: 'g g-pond' }, box, h('div', { class: 'row' }, picks, done)));
    things.forEach((t, i) => rest(box.querySelector(`.thing-${i}`), xs[i], ABOVE));
    ctx.tell('Tap one. Watch it in the pond.');
    ctx.guide(() => point(scope, picks[0]));

    async function plop(i) {
      if (busy) return;
      busy = true;
      const thing = box.querySelector(`.thing-${i}`), ripple = box.querySelector(`.ripple-${i}`);
      const x = xs[i];
      ripple.classList.add('away');
      audio.tap();
      await move(scope, thing, [[x, ABOVE], [x, SURFACE]], 450, 'ease-in');
      const floats = things[i].floats;
      if (floats) audio.splash(); else audio.thud();
      ripple.classList.remove('away');
      ripple.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
      // Floaters bob at the top with most of themselves above water; sinkers go all the way down.
      await move(scope, thing, floats ? [[x, SURFACE], [x, SURFACE + 24], [x, SURFACE - 18], [x, SURFACE - 6]]
        : [[x, SURFACE], [x, 170], [x, 215], [x, BED - 20]], 900);
      busy = false;
    }
  },
};
