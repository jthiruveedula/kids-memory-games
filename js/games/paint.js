// Skill: colour mixing and colour names; two puddles make a new colour. A sandbox with no goal.
// Core loop: tap one puddle, tap the other, the bowl floods with the new colour.
// Level 1: guess what two paints will make, then watch. Level 2: choose two paints to make a colour, with white and black.
// Machine: two puddles pouring into one bowl.
// Feedback: colour floods at once with a chime and its name is said.
// Difficulty ramp: level 0 is only mixing; a calm button brings another pair or colour.
import { h, button, draw, pic } from '../engine/dom.js';
import { int, one, sample, shuffle } from '../engine/random.js';
import { art as frame } from '../pals.js';
import { machine, point, still, thump } from './drop.js';
import { busy, nearTap } from './park.js';

export const MIX = { 'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple' };
// White makes a paint lighter and black makes it darker.
const SHADES = { 'red+white': 'light-red', 'blue+white': 'light-blue', 'black+red': 'dark-red', 'black+blue': 'dark-blue' };
export const mix = (a, b) => { const key = [a, b].sort().join('+'); return MIX[key] ?? SHADES[key]; };
export const RECIPES = [...Object.entries(MIX), ...Object.entries(SHADES)].map(([key, c]) => [c, key.split('+')]);
const BASICS = ['red', 'yellow', 'blue', 'white', 'black'];
const name = c => c === 'light-red' ? 'pink' : c.replace('-', ' ');
const Name = c => name(c)[0].toUpperCase() + name(c).slice(1);
const told = (a, b, c) => c.startsWith('light') ? `White makes ${a === 'white' ? b : a} lighter: ${name(c)}!`
  : c.startsWith('dark') ? `Black makes ${a === 'black' ? b : a} darker: ${name(c)}!` : `${Name(a)} and ${b} mix into ${c}!`;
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
// Something kind to say about every colour.
const LIKE = {
  red: 'Red, like a strawberry!', yellow: 'Yellow, like the sunshine!', blue: 'Blue, like the sea!',
  orange: 'Orange, like a carrot!', green: 'Green, like a leaf!', purple: 'Purple, like a plum!',
};
// Room round the dish, so it sits fully inside its panel with today's splashes.
const inPanel = inner => `<g transform="translate(24 32)">${inner}</g>`;
// The two colours as curled halves of one disc; turning it swirls them.
const HALF = 'M0 -90A90 90 0 0 1 0 90A45 45 0 0 1 0 0A45 45 0 0 0 0 -90Z';

export default {
  id: 'paint',
  title: 'Mixing Puddles',
  family: 'colour',
  place: 'The Puddles',
  skill: 'Free play that never ends by itself: hears colour names and mixes paint. Later the child guesses a mix, then makes a colour, lighter or darker.',
  tip: 'Mix two colours of washable paint on paper and name what you see.',
  free: true,
  top: 2,
  voice: 'colour',
  paper: 'colour',
  close: 'What lovely puddles.',
  ask: 'What colours did you make?',

  make(level, rng) {
    const splats = [int(rng, 0, 7), int(rng, 0, 7)];
    if (!level) return { pairs: shuffle(rng, PAIRS).map(p => shuffle(rng, p)), splats };
    if (level === 1) {
      const made = shuffle(rng, ['orange', 'green', 'purple']);
      const rounds = made.map(c => ({
        pair: shuffle(rng, RECIPES.find(r => r[0] === c)[1]),
        choices: shuffle(rng, [c, ...sample(rng, COLOURS.filter(o => o !== c), 2)]),
      }));
      return { rounds, splats };
    }
    const targets = sample(rng, RECIPES, 4).map(([want, pair]) => ({
      want, paints: shuffle(rng, [...pair, one(rng, BASICS.filter(c => !pair.includes(c)))]),
    }));
    return { targets, splats };
  },

  verify({ pairs, rounds, targets }, level) {
    if (!level) {
      if (pairs?.length !== PAIRS.length) throw new Error('wrong number of pairs');
      const made = new Set(pairs.map(([a, b]) => mix(a, b)));
      if (made.size !== PAIRS.length || made.has(undefined)) throw new Error('pairs do not mix');
    } else if (level === 1) {
      if (rounds?.length !== 3 || rounds.some(({ pair, choices }) => !mix(...pair) || new Set(choices).size !== 3 || !choices.includes(mix(...pair)))) throw new Error('bad guess round');
    } else {
      const fits = ({ want, paints }) => new Set(paints).size === 3 && paints.every(c => BASICS.includes(c))
        && paints.some((a, i) => paints.slice(i + 1).some(b => mix(a, b) === want));
      if (targets?.length !== 4 || !targets.every(fits) || new Set(targets.map(t => t.want)).size !== 4) throw new Error('bad colour to make');
    }
    return true;
  },

  art: () => frame(`${bowl('<circle cx="100" cy="100" r="70" class="paint-orange"/>')}`
    + `<path d="${BLOB}" transform="translate(0 130) scale(.7)" class="paint-red"/>`
    + `<path d="${BLOB}" transform="translate(130 130) scale(.7)" class="paint-yellow"/>`, 200, 200),
  scene: () => frame(COLOURS.map((c, i) =>
    `<path d="${BLOB}" transform="translate(${(i % 3) * 100} ${Math.floor(i / 3) * 100})" class="paint-${c}"/>`).join(''), 300, 200),

  mount(ctx, puzzle) {
    const { pairs, rounds, targets, splats } = puzzle;
    const tier = targets ? 2 : rounds ? 1 : 0;
    const list = targets ?? rounds ?? pairs;
    const first = targets ? targets[0].paints : rounds ? rounds[0].pair : pairs[0];
    const { scope, audio } = ctx;
    const box = machine(inPanel(bowl(splash(first, splats) + '<g transform="translate(100 100)"><circle class="flood under" r="90"/><circle class="flood over" r="90"/>'
      + `<g class="swirl away"><path class="one" d="${HALF}"/><path class="two" d="${HALF}" transform="rotate(180)"/></g></g>`)), 248, 264);
    const under = box.querySelector('.under'), over = box.querySelector('.over');
    const swirl = box.querySelector('.swirl'), one = box.querySelector('.one'), two = box.querySelector('.two');
    let turn = 0, inBowl = null, mixed = null, pouring = false;
    const puddles = h('div', { class: 'row puddles' });
    const guesses = h('div', { class: 'row guesses' });
    const card = h('p', { class: 'want' });
    const spread = els => {
      // New puddles spread out slowly enough to watch.
      for (const el of els) {
        el.animate?.(still() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 700, easing: 'ease-out' });
      }
    };
    const puddle = c => button(scope, { class: 'puddle', 'aria-label': name(c) }, el => pour(c, el), draw(blob(c)));
    let revealed = false;
    const show = () => {
      revealed = false;
      if (tier === 1) {
        const { pair, choices } = rounds[turn];
        puddles.replaceChildren(...pair.map(c => h('span', { class: 'drop' }, draw(blob(c)))));
        guesses.replaceChildren(...choices.map(c => button(scope, { class: 'puddle guess', 'aria-label': name(c) }, el => guess(c, el), draw(blob(c)))));
      } else {
        puddles.replaceChildren(...(tier ? targets[turn].paints : pairs[turn]).map(puddle));
        if (tier) card.replaceChildren(draw(blob(targets[turn].want)), h('b', {}, `Make ${name(targets[turn].want)}`));
      }
      spread(puddles.children);
    };
    const opening = () => tier === 1 ? `${Name(rounds[turn].pair[0])} and ${rounds[turn].pair[1]}. Tap what they will make.`
      : tier ? `Make ${name(targets[turn].want)}. Tap two puddles to mix.` : 'Tap one puddle, then the other.';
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
    const next = button(scope, { class: 'btn quiet next' }, el => {
      if (pouring) return busy(ctx, el);
      turn = (turn + 1) % list.length;
      audio.tap();
      empty();
      show();
      ctx.tell(tier ? opening() : 'New puddles!');
    }, pic('replay'), h('span', {}, 'Another puddle'));
    // Kept up in the corner, well away from the puddles, so a small hand does not end play by accident.
    const done = button(scope, { class: 'btn quiet done', 'data-far': '' }, () => ctx.win(done), pic('check'), h('span', {}, 'All done'));
    const root = h('div', { class: 'g g-paint' }, h('div', { class: 'row top' }, done), tier === 2 ? card : null, box,
      h('div', { class: 'trays' }, puddles, tier === 1 ? guesses : null), h('div', { class: 'row' }, next));
    root.classList.add(`tier-${tier}`);
    ctx.stage.append(root);
    nearTap(scope, root);
    scope.on(box, 'click', () => busy(ctx, box));
    show();
    ctx.tell(opening());
    ctx.guide(step => {
      const row = tier === 1 ? guesses : puddles;
      // A later hint points at paint that makes the colour. Paint that cannot help is poured away first.
      const recipe = tier === 2 && step > 1 ? RECIPES.find(r => r[0] === targets[turn].want)[1] : null;
      if (recipe && inBowl && !recipe.includes(inBowl)) empty();
      const good = recipe?.filter(c => c !== inBowl);
      const el = good ? row.children[targets[turn].paints.indexOf(good[0])] : row.children[0];
      point(scope, el);
      return el;
    });

    // A guess is only ever looked at, never marked.
    async function guess(c, el) {
      if (pouring || revealed) return busy(ctx, el);
      pouring = revealed = true;
      const [a, b] = rounds[turn].pair, made = mix(a, b);
      fill(a);
      await scope.wait(500);
      mixed = a;
      fill(made);
      stir(a, b);
      thump(ctx, 'splash');
      ctx.tell(`${c === made ? 'You guessed it!' : 'Look!'} ${Name(a)} and ${b} make ${made}.`);
      await scope.wait(400);
      pouring = false;
    }

    async function pour(c, el) {
      if (pouring) return busy(ctx, el);
      pouring = true;
      if (inBowl && inBowl !== c) {
        const a = inBowl, made = mix(a, c);
        inBowl = null;
        // Two paints that make nothing new here, such as yellow with white.
        if (!made) { empty(); fill(c); inBowl = c; ctx.tell(`That is ${name(c)}. Add one more.`); }
        else {
          fill(made);
          stir(a, c);
          if (tier === 2 && made !== targets[turn].want) {
            audio.note(2, 0.3);
            ctx.slip?.(el);
            ctx.tell(`That made ${name(made)}. We want ${name(targets[turn].want)}.`);
          } else {
            thump(ctx, 'splash');
            audio.good();
            ctx.tell(told(a, c, made));
          }
        }
      } else {
        // A second tap on the same puddle only says its name again; after a mix, start fresh.
        if (inBowl !== c) { empty(); fill(c); inBowl = c; }
        audio.note(COLOURS.indexOf(c) + 1, 0.4);
        ctx.tell(LIKE[c] ?? `${Name(c)} paint.`);
      }
      await scope.wait(400);
      pouring = false;
    }
  },
};
