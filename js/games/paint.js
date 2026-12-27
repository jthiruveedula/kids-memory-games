// Skill: colour mixing and colour names; two puddles make a new colour. A sandbox with no goal.
// Core loop: tap one puddle, tap the other, the bowl floods with the new colour.
// Machine: two puddles pouring into one bowl.
// Feedback: colour floods at once with a chime and its name is said.
// Difficulty ramp: none; levels are the same, and a calm button brings another pair.
import { h, button, draw, pic } from '../engine/dom.js';
import { int, shuffle } from '../engine/random.js';
import { art as frame } from '../pals.js';
import { machine, point, still } from './drop.js';

export const MIX = { 'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple' };
export const mix = (a, b) => MIX[[a, b].sort().join('+')];
const PAIRS = [['red', 'yellow'], ['yellow', 'blue'], ['red', 'blue']];
const COLOURS = ['red', 'yellow', 'blue', 'orange', 'green', 'purple'];
const BLOB = 'M50 8C74 6 94 26 90 50 96 76 74 94 50 90 24 96 6 76 10 52 4 26 26 6 50 8Z';
const blob = c => frame(`<path d="${BLOB}" class="paint-${c}"/>`, 100, 100);
// A big dish on a table that runs to every edge.
// Two little splashes of today's colours on the table, somewhere new each time.
const splash = (pair, [a, b] = [1, 6]) => `<circle cx="${16 + a * 24}" cy="-16" r="11" class="paint-${pair[0]}"/>`
  + `<circle cx="${16 + b * 24}" cy="216" r="11" class="paint-${pair[1]}"/>`;
const bowl = (inner = '') => '<rect x="-900" y="-900" width="2000" height="2000" class="f-sand"/>'
  + `<circle cx="100" cy="100" r="98" class="f-foam s-stone" stroke-width="4"/>${inner}`;
// The two colours as curled halves of one disc; turning it swirls them.
const HALF = 'M0 -90A90 90 0 0 1 0 90A45 45 0 0 1 0 0A45 45 0 0 0 0 -90Z';
const say = c => `${c[0].toUpperCase()}${c.slice(1)}!`;

export default {
  id: 'paint',
  title: 'Mixing Puddles',
  place: 'The Puddles',
  skill: 'Hears colour names and sees two colours make a new one. There is nothing to get right.',
  tip: 'Mix two colours of washable paint on paper and name what you see.',
  free: true,
  top: 0,
  voice: 'colour',
  paper: 'colour',
  close: 'What lovely puddles.',
  ask: 'What colours did you make?',

  make(level, rng) {
    return { pairs: shuffle(rng, PAIRS).map(p => shuffle(rng, p)), splats: [int(rng, 0, 7), int(rng, 0, 7)] };
  },

  verify({ pairs }) {
    if (pairs?.length !== PAIRS.length) throw new Error('wrong number of pairs');
    const made = new Set(pairs.map(([a, b]) => mix(a, b)));
    if (made.size !== PAIRS.length || made.has(undefined)) throw new Error('pairs do not mix');
    return true;
  },

  art: () => frame(`${bowl('<circle cx="100" cy="100" r="70" class="paint-orange"/>')}`
    + `<path d="${BLOB}" transform="translate(0 130) scale(.7)" class="paint-red"/>`
    + `<path d="${BLOB}" transform="translate(130 130) scale(.7)" class="paint-yellow"/>`, 200, 200),
  scene: () => frame(COLOURS.map((c, i) =>
    `<path d="${BLOB}" transform="translate(${(i % 3) * 100} ${Math.floor(i / 3) * 100})" class="paint-${c}"/>`).join(''), 300, 200),

  mount(ctx, { pairs, splats }) {
    const { scope, audio } = ctx;
    const box = machine(bowl(splash(pairs[0], splats) + '<g transform="translate(100 100)"><circle class="flood under" r="90"/><circle class="flood over" r="90"/>'
      + `<g class="swirl away"><path class="one" d="${HALF}"/><path class="two" d="${HALF}" transform="rotate(180)"/></g></g>`), 200, 200);
    const under = box.querySelector('.under'), over = box.querySelector('.over');
    const swirl = box.querySelector('.swirl'), one = box.querySelector('.one'), two = box.querySelector('.two');
    let turn = 0, inBowl = null, mixed = null, busy = false;
    const puddles = h('div', { class: 'row puddles' });
    const show = () => {
      puddles.replaceChildren(...pairs[turn].map(c =>
        button(scope, { class: 'puddle', 'aria-label': c }, () => pour(c), draw(blob(c)))));
    };
    const empty = () => {
      inBowl = mixed = null;
      for (const c of [under, over]) c.setAttribute('class', `flood ${c === under ? 'under' : 'over'}`);
    };
    const fill = c => {
      under.setAttribute('class', `flood under ${mixed ? `paint-${mixed}` : ''}`);
      over.setAttribute('class', `flood over paint-${c}`);
      over.animate(still() ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ transform: 'scale(.15)' }, { transform: 'scale(1)' }], { duration: still() ? 150 : 400, easing: 'ease-out' });
      mixed = c;
    };
    // Both colours turn round each other and melt away, showing the new colour underneath.
    const stir = (a, b) => {
      one.setAttribute('class', `one paint-${a}`);
      two.setAttribute('class', `two paint-${b}`);
      swirl.animate(still() ? [{ opacity: 1 }, { opacity: 0 }]
        : [{ opacity: 1, transform: 'rotate(0deg)' }, { opacity: 1, transform: 'rotate(300deg)', offset: 0.6 },
          { opacity: 0, transform: 'rotate(420deg)' }], { duration: still() ? 150 : 1200, easing: 'ease-out' });
    };
    const next = button(scope, { class: 'pick next', 'aria-label': 'Another puddle' }, () => {
      if (busy) return;
      turn = (turn + 1) % pairs.length;
      audio.tap();
      empty();
      show();
      ctx.tell('New puddles!');
    }, pic('replay'));
    const done = button(scope, { class: 'pick done', 'aria-label': 'All done' }, () => ctx.win(done), pic('check'));
    ctx.stage.append(h('div', { class: 'g g-paint' }, box, puddles, h('div', { class: 'row' }, next, done)));
    show();
    ctx.tell('Tap one puddle, then the other.');
    ctx.guide(() => point(scope, puddles.children[0]));

    async function pour(c) {
      if (busy) return;
      busy = true;
      if (inBowl && inBowl !== c) {
        const made = mix(inBowl, c);
        audio.good();
        fill(made);
        stir(inBowl, c);
        ctx.tell(say(made));
        inBowl = null;
      } else {
        // A second tap on the same puddle only says its name again; after a mix, start fresh.
        if (inBowl !== c) { empty(); fill(c); inBowl = c; }
        audio.note(COLOURS.indexOf(c), 0.4);
        ctx.tell(say(c));
      }
      await scope.wait(400);
      busy = false;
    }
  },
};
