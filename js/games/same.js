// Same Picnic, Different Picnic. Skill: see same and different, then early kinds.
// Core loop: one window shows a picture, tap the friend for the empty window.
// Machine: a matching box; the two windows light and join only for a pair.
// Feedback: a pair joins and rings; anything else sits there a moment and glides back to its button.
// Ramp: 0 identical, two to choose from; 1 also food with food, friend with friend; 2 three to choose from.
// 3 to 9 match equal amounts: a sum in one window, three numbers or sums to choose from.
import { h, draw, pic, button } from '../engine/dom.js';
import { one, sample, shuffle } from '../engine/random.js';
import { place } from '../art.js';
import { palArt, art as frame } from '../pals.js';
import { hints, unhint, hop, heard, unlike, wiggle, TOP, value, text, say, express, amountFor, amount, near } from './basket.js';

export const KINDS = {
  friend: ['lion', 'elephant', 'owl', 'giraffe', 'turtle'],
  food: ['apple', 'carrot', 'mushroom'],
};
export const kindOf = name => Object.keys(KINDS).find(k => KINDS[k].includes(name));
const card = e => e.f === 'n' ? amount(e.a) : h('b', { class: 'sum-text' }, text(e));
const picture = name => typeof name === 'object' ? h('span', { class: 'thing' }, card(name)) : kindOf(name) === 'friend' ? draw(frame(palArt(name), 100, 120), 'thing') : pic(name, 'thing');

export default {
  id: 'same',
  title: 'Same Picnic, Different Picnic',
  place: 'The Matching Box',
  skill: 'Practises spotting the same picture, and later things of the same kind.',
  tip: 'Pair up socks together, and say which are the same and which are different.',
  free: false,
  top: TOP + 1,
  voice: 'maths',
  paper: 'maths',
  family: 'maths',
  close: 'Every window found its partner.',
  ask: 'Can you find two things that are the same?',
  scene: () => frame(place('apple', 27, 60, 0.4) + place('apple', 73, 60, 0.4)
    + '<path d="M42 92H58" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>', 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'same', () => {
      if (level >= 3) {
        // The top level: two tables taken apart, matched against two-step sums.
        const v = amountFor(Math.min(level, TOP), rng);
        // Plain numbers to choose from at first; later another sum, so both sides need working out.
        const choice = n => level < 7 ? { f: 'n', a: n } : express(rng, level > TOP ? 7 : 5, n);
        const choices = near(rng, v, 3, 2).map(choice);
        return { type: 'equal', target: express(rng, level, v), answer: choices.find(c => value(c) === v), choices };
      }
      const type = level >= 1 && rng() < 0.5 ? 'kind' : 'same';
      const [a, b] = sample(rng, Object.keys(KINDS), 2);
      const wrong = level < 2 ? 1 : 2;
      let target, answer, others;
      if (type === 'same') {
        [target, ...others] = sample(rng, [...KINDS.friend, ...KINDS.food], wrong + 1);
        answer = target;
      } else {
        [target, answer] = sample(rng, KINDS[a], 2);
        others = sample(rng, KINDS[b], wrong);
      }
      return { type, target, answer, choices: shuffle(rng, [answer, ...others]) };
    });
  },

  verify({ type, target, answer, choices }, level) {
    if (level >= 3) {
      const v = value(target), all = choices.map(value);
      if (type !== 'equal' || !Number.isInteger(v) || all.length !== 3 || all.some(n => !Number.isInteger(n)) || new Set(all).size !== 3
        || value(answer) !== v || !choices.some(c => text(c) === text(answer))) throw new Error('same: amounts are wrong');
      return true;
    }
    if (!['same', 'kind'].includes(type) || (level < 1 && type !== 'same')) throw new Error('same: wrong type');
    if (!kindOf(target) || choices.length !== (level < 2 ? 2 : 3) || choices.some(c => !kindOf(c))) throw new Error('same: unknown picture');
    if (new Set(choices).size !== choices.length || !choices.includes(answer)) throw new Error('same: choices are wrong');
    const others = choices.filter(c => c !== answer);
    if (type === 'same' && (answer !== target || others.includes(target))) throw new Error('same: not identical');
    if (type === 'kind' && (answer === target || kindOf(answer) !== kindOf(target) || others.some(c => kindOf(c) === kindOf(target)))) {
      throw new Error('same: kinds are unclear');
    }
    return true;
  },

  mount(ctx, { type, target, answer, choices }) {
    const { scope, audio } = ctx;
    let busy = false, done = false;
    const sums = type === 'equal';
    // A saved round comes back as copies, so sums are matched by how they are written.
    const right = sums ? choices.findIndex(c => text(c) === text(answer)) : choices.indexOf(answer);
    const socket = h('span', { class: 'window socket' });
    const machine = h('div', { class: 'matcher' },
      h('span', { class: 'lamp', 'aria-hidden': 'true' }),
      h('span', { class: 'window shown' }, picture(target)), socket);
    const buttons = choices.map(name => button(scope, { class: 'choice', 'aria-label': sums ? say(name) : name }, el => choose(name, el), picture(name)));
    const root = h('div', { class: `g g-same${sums ? ' sums' : ''}` }, machine, h('div', { class: `choices of-${choices.length}` }, buttons));
    ctx.stage.append(root);
    const ask = !sums ? type === 'same' ? `Tap the same ${target}.`
      : kindOf(target) === 'food' ? `Tap another food, like the ${target}.` : `Tap another friend, like the ${target}.`
      : ['bond', 'unk', 'ratio'].includes(target.f) ? 'Find the ? number. Tap its match.'
        : choices.every(c => c.f === 'n') ? 'Work out the sum. Tap that number.' : 'Work out the top one. Tap its match.';
    ctx.tell(ask);
    hints(ctx, () => ({
      // The paw always shows the first choice, so it gives nothing away.
      target: done ? null : buttons[right], gesture: buttons[0],
      others: buttons.filter((b, i) => i !== right),
      say: sums ? `Tap ${say(answer)}.` : `Tap the ${answer}.`,
    }));

    function choose(name, el) {
      if (done || busy) return wiggle(ctx, el);
      const shown = picture(name);
      socket.replaceChildren(shown);
      // The picture travels from the button into the empty window, leaving its place behind.
      el.classList.add('away');
      hop(el.children[0], shown);
      if (buttons.indexOf(el) === right) {
        done = true;
        ctx.guide(null);
        unhint(buttons);
        root.classList.add('joined');
        audio.note(4, 0.4);
        ctx.tell(sums ? `Yes! Both make ${value(answer)}.` : type === 'same' ? `The same! Two of the ${target}.` : `They go together. The ${target} and the ${answer}.`);
        ctx.good(machine);
        heard(scope, 1100).then(() => ctx.win(machine));
        return;
      }
      busy = true;
      ctx.slip(el);
      ctx.tell(`Not that one. ${ask}`);
      // It sits there a moment, then goes back the way it came.
      scope.after(650, () => shown.classList.add('back'));
      scope.after(1050, () => { socket.replaceChildren(); el.classList.remove('away'); busy = false; });
    }
  },
};
