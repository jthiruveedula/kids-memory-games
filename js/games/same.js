// Same Picnic, Different Picnic. Skill: see same and different, then early kinds.
// Core loop: one window shows a picture, tap the friend for the empty window.
// Machine: a matching box; the two windows light and join only for a pair.
// Feedback: a pair joins and rings; anything else sits there a moment and goes back.
// Ramp: age two matches identical pictures; age three also matches food with food, friend with friend.
import { h, draw, pic, button } from '../engine/dom.js';
import { one, sample } from '../engine/random.js';
import { place } from '../art.js';
import { palArt, art as frame } from '../pals.js';
import { hints, unhint, hop, heard, unlike } from './basket.js';

export const KINDS = {
  friend: ['lion', 'elephant', 'owl', 'giraffe', 'turtle'],
  food: ['apple', 'carrot', 'mushroom'],
};
export const kindOf = name => Object.keys(KINDS).find(k => KINDS[k].includes(name));
const picture = name => kindOf(name) === 'friend' ? draw(frame(palArt(name), 100, 120), 'thing') : pic(name, 'thing');

export default {
  id: 'same',
  title: 'Same Picnic, Different Picnic',
  place: 'The Matching Box',
  skill: 'Practises spotting the same picture, and later things of the same kind.',
  tip: 'Pair up socks together, and say which are the same and which are different.',
  free: false,
  top: 1,
  voice: 'maths',
  paper: 'maths',
  close: 'Every window found its partner.',
  ask: 'Can you find two things that are the same?',
  scene: () => frame(place('apple', 27, 60, 0.4) + place('apple', 73, 60, 0.4)
    + '<path d="M42 92H58" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>', 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'same', () => {
      const type = level >= 1 && rng() < 0.5 ? 'kind' : 'same';
      const [a, b] = sample(rng, Object.keys(KINDS), 2);
      let target, answer, other;
      if (type === 'same') {
        [target, other] = sample(rng, [...KINDS.friend, ...KINDS.food], 2);
        answer = target;
      } else {
        [target, answer] = sample(rng, KINDS[a], 2);
        other = one(rng, KINDS[b]);
      }
      const choices = rng() < 0.5 ? [answer, other] : [other, answer];
      return { type, target, answer, choices };
    });
  },

  verify({ type, target, answer, choices }, level) {
    if (!['same', 'kind'].includes(type) || (level < 1 && type !== 'same')) throw new Error('same: wrong type');
    if (!kindOf(target) || choices.length !== 2 || choices.some(c => !kindOf(c))) throw new Error('same: unknown picture');
    if (choices[0] === choices[1] || !choices.includes(answer)) throw new Error('same: choices are wrong');
    const other = choices.find(c => c !== answer);
    if (type === 'same' && (answer !== target || other === target)) throw new Error('same: not identical');
    if (type === 'kind' && (answer === target || kindOf(answer) !== kindOf(target) || kindOf(other) === kindOf(target))) {
      throw new Error('same: kinds are unclear');
    }
    return true;
  },

  mount(ctx, { type, target, answer, choices }) {
    const { scope, audio } = ctx;
    let busy = false, done = false;
    const socket = h('span', { class: 'window socket' });
    const machine = h('div', { class: 'matcher' },
      h('span', { class: 'lamp', 'aria-hidden': 'true' }),
      h('span', { class: 'window shown' }, picture(target)), socket);
    const buttons = choices.map(name => button(scope, { class: 'choice', 'aria-label': name }, el => choose(name, el), picture(name)));
    const root = h('div', { class: 'g g-same' }, machine, h('div', { class: 'choices' }, buttons));
    ctx.stage.append(root);
    ctx.tell(type === 'same' ? `Find the same ${target}.`
      : kindOf(target) === 'food' ? `Find more food, to go with the ${target}.` : `Find a friend for the ${target}.`);
    hints(ctx, () => ({
      target: done ? null : buttons[choices.indexOf(answer)], others: [buttons[1 - choices.indexOf(answer)]],
      say: `Tap the ${answer}.`,
    }));

    function choose(name, el) {
      if (busy || done) return;
      const shown = picture(name);
      socket.replaceChildren(shown);
      // The picture travels from the button into the empty window.
      hop(el.children[0], shown);
      if (name === answer) {
        done = true;
        ctx.guide(null);
        unhint(buttons);
        root.classList.add('joined');
        audio.note(4, 0.4);
        ctx.tell(type === 'same' ? `The same! Two of the ${target}.` : `They go together. The ${target} and the ${answer}.`);
        ctx.good(machine);
        heard(scope, 1100).then(() => ctx.win(machine));
        return;
      }
      busy = true;
      ctx.slip(el);
      ctx.tell(type === 'same' ? 'That one is different. Try the other.' : 'Those do not go together. Try the other.');
      scope.after(900, () => { socket.replaceChildren(); busy = false; });
    }
  },
};
