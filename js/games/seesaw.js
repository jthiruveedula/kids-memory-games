// Skill: balance; the side with more friends goes down, the same on both sides sits flat.
// Core loop: tap friends, they sit on an end, the beam moves.
// Machine: a seesaw with two fixed end spots and a dashed line showing flat.
// Feedback: the beam creaks and tips, or comes to rest level.
// Difficulty ramp: level 0 puts three friends on to explore, level 1 chooses one or two to make it flat.
import { h, button, draw } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, palArt } from '../pals.js';
import { land, machine, move, point, rest, sky, weather } from './drop.js';

// All friends in a round are the same kind, so "more" is the only difference.
const FRIENDS = ['lion', 'owl', 'turtle'];
const SIGN = { left: -1, right: 1 };
export const tilt = (l, r) => Math.sign(r - l) * 12;
const BASE = land(270) + '<path d="M150 232 184 272H116Z" class="f-wood"/>'
  + '<path d="M4 228H296" fill="none" class="s-ink" stroke-width="3" stroke-dasharray="8 10" opacity=".45"/>';
const sitter = (friend, side, seat, cls) => `<g transform="translate(${SIGN[side] * 90} ${-9 - seat * 105})"><g class="${cls}">`
  + `<g transform="translate(-55 -132) scale(1.1)">${palArt(friend)}</g></g></g>`;
const beam = (inner, deg = 0) => `<g transform="translate(150 228)"><g class="beam" transform="rotate(${deg})">`
  + `<rect x="-146" y="-9" width="292" height="18" rx="9" class="f-amber"/>${inner}</g></g>`;
const figure = (friend, n) => frame(Array.from({ length: n }, (_, i) =>
  `<g transform="translate(${i * 70} 0) scale(.7)">${palArt(friend)}</g>`).join(''), n * 70, 84);

export default {
  id: 'seesaw',
  title: 'Friend Seesaw',
  place: 'The Meadow',
  skill: 'Practises balance: more on one side tips it down. At level 1 the child makes both sides the same.',
  tip: 'Balance a ruler on a crayon and put one block, then two, on each end.',
  top: 1,
  voice: 'physics',
  paper: 'physics',
  close: 'The friends had a lovely ride.',
  ask: 'Which side went down?',

  make(level, rng) {
    const friend = one(rng, FRIENDS), first = one(rng, ['left', 'right']);
    return { friend, first, choices: level ? shuffle(rng, [1, 2]) : [1, 1, 1], sky: sky(rng) };
  },

  verify({ friend, first, choices }, level) {
    if (!FRIENDS.includes(friend) || !SIGN[first]) throw new Error('bad seesaw');
    const want = level ? '1,2' : '1,1,1';
    if ([...(choices ?? [])].sort().join() !== want) throw new Error('wrong choices');
    return true;
  },

  art: () => frame(BASE + beam(sitter('owl', 'left', 0, 'a') + sitter('owl', 'right', 0, 'b') + sitter('owl', 'right', 1, 'c'), 12), 300, 300),
  scene: () => frame(BASE + beam(sitter('lion', 'left', 0, 'a') + sitter('lion', 'right', 0, 'b')), 300, 300),

  mount(ctx, { friend, first, choices, sky: today }) {
    const { scope, audio, level } = ctx;
    const other = first === 'left' ? 'right' : 'left';
    const count = { left: 0, right: 0 };
    // Every sitter is drawn once, hidden until its turn.
    let seats = '';
    if (level) seats += sitter(friend, first, 0, 'sit start');
    const plan = choices.map((n, i) => Array.from({ length: n }, (_, k) => {
      const side = level ? other : i % 2 ? other : first;
      const seat = level ? k : Math.floor(i / 2);
      seats += sitter(friend, side, seat, `sit s-${i}-${k} away`);
      return side;
    }));
    const box = machine(BASE + weather(today, 36) + beam(seats), 300, 300);
    const bar = box.querySelector('.beam');
    let busy = false, used = 0, angle = 0;
    const tipTo = deg => {
      const from = angle;
      angle = deg;
      return move(scope, bar, [[0, 0, from], [0, 0, deg]], 600);
    };
    const picks = choices.map((n, i) => button(scope,
      { class: 'pick', 'aria-label': n > 1 ? `Two ${friend}s` : `One ${friend}` }, () => hop(i), draw(figure(friend, n))));
    ctx.stage.append(h('div', { class: 'g g-seesaw' }, box, h('div', { class: 'row' }, picks)));
    if (level) { count[first] = 1; angle = tilt(count.left, count.right); }
    rest(bar, 0, 0, angle);
    const right = () => picks[Math.max(0, level ? choices.indexOf(1) : picks.findIndex(p => !p.disabled))];
    const hint = step => {
      if (level && step > 1) picks.forEach(p => p !== right() && p.classList.add('faded'));
      point(scope, right());
      if (step > 2) ctx.tell(level ? 'One friend on each side.' : 'Tap a friend to sit.');
    };
    ctx.tell(level ? 'Make the seesaw flat.' : 'Tap a friend. Up and down!');
    ctx.guide(hint);

    async function hop(i) {
      if (busy || picks[i].disabled) return;
      busy = true;
      ctx.guide(null);
      for (const p of picks) p.classList.remove('faded');
      const sitters = plan[i].map((side, k) => box.querySelector(`.s-${i}-${k}`));
      audio.tap();
      picks[i].classList.add('gone');
      for (const s of sitters) { s.classList.remove('away'); move(scope, s, [[0, -60], [0, 0]], 450, 'ease-in'); }
      await scope.wait(450);
      for (const side of plan[i]) count[side]++;
      audio.creak(plan[i].length > 1);
      await tipTo(tilt(count.left, count.right));
      if (!level) {
        picks[i].disabled = true;
        if (++used === choices.length) return ctx.win(box);
      } else if (angle === 0) return ctx.win(box);
      else {
        ctx.slip(picks[i]);
        ctx.tell('Tip! Try again.');
        await scope.wait(900);
        for (const side of plan[i]) count[side]--;
        for (const s of sitters) s.classList.add('away');
        picks[i].classList.remove('gone');
        audio.creak();
        await tipTo(tilt(count.left, count.right));
      }
      busy = false;
      ctx.guide(hint);
    }
  },
};
