// Skill: balance; the side with more friends goes down, the same on both sides sits flat.
// Core loop: tap friends, they sit on an end, the beam moves.
// Machine: a seesaw with two fixed end spots and a dashed line showing flat.
// Feedback: the beam creaks and tips, or comes to rest level.
// Difficulty ramp: level 0 puts three friends on to explore, level 1 makes one flat, level 2 two or three.
import { h, button, draw } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, palArt } from '../pals.js';
import { answer, land, machine, move, point, rest, sky, weather, wiggle, beside } from './drop.js';

// All friends in a round are the same kind, so "more" is the only difference.
const FRIENDS = ['lion', 'owl', 'turtle'];
const SIGN = { left: -1, right: 1 };
// About six degrees for each friend more on one side, never past eighteen.
export const tilt = (l, r) => Math.max(-18, Math.min(18, (r - l) * 6));
const WORD = ['', 'One', 'Two', 'Three'];
const BASE = land(270) + '<path d="M150 232 184 272H116Z" class="f-wood"/>'
  + '<path d="M4 228H296" fill="none" class="s-ink" stroke-width="3" stroke-dasharray="8 10" opacity=".45"/>';
const sitter = (friend, side, seat, cls, k = 0.9) => `<g transform="translate(${SIGN[side] * 90} ${-9 - seat * k * 98})"><g class="${cls}">`
  + `<g transform="translate(${-50 * k} ${-120 * k}) scale(${k})">${palArt(friend)}</g></g></g>`;
const beam = (inner, deg = 0) => `<g transform="translate(150 228)"><g class="beam" transform="rotate(${deg})">`
  + `<rect x="-146" y="-9" width="292" height="18" rx="9" class="f-amber"/>${inner}</g></g>`;
const figure = (friend, n) => frame(Array.from({ length: n }, (_, i) =>
  `<g transform="translate(${i * 70} 0) scale(.7)">${palArt(friend)}</g>`).join(''), n * 70, 84);

export default {
  id: 'seesaw',
  title: 'Friend Seesaw',
  place: 'The Meadow',
  skill: 'Practises balance: more on one side tips it down. Later the child makes both sides the same.',
  tip: 'Balance a ruler on a crayon and put one block, then two, on each end.',
  top: 2,
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'The friends had a lovely ride.',
  ask: 'Which side went down?',

  make(level, rng) {
    const friend = one(rng, FRIENDS), first = one(rng, ['left', 'right']);
    const start = level === 2 ? one(rng, [2, 3]) : level;
    return { friend, first, start, choices: level ? shuffle(rng, level === 2 ? [1, 2, 3] : [1, 2]) : [1, 1, 1], sky: sky(rng) };
  },

  verify({ friend, first, start, choices }, level) {
    if (!FRIENDS.includes(friend) || !SIGN[first]) throw new Error('bad seesaw');
    const want = ['1,1,1', '1,2', '1,2,3'][level];
    if (!(level === 2 ? [2, 3] : [level]).includes(start)) throw new Error('bad start');
    if ([...(choices ?? [])].sort().join() !== want) throw new Error('wrong choices');
    return true;
  },

  art: () => frame(BASE + beam(sitter('owl', 'left', 0, 'a') + sitter('owl', 'right', 0, 'b') + sitter('owl', 'right', 1, 'c'), 6), 300, 300),
  scene: () => frame(BASE + beam(sitter('lion', 'left', 0, 'a') + sitter('lion', 'right', 0, 'b')), 300, 300),

  mount(ctx, { friend, first, start, choices, sky: today }) {
    const { scope, audio, level } = ctx;
    const other = first === 'left' ? 'right' : 'left';
    const count = { left: 0, right: 0 };
    const size = level === 2 ? 0.65 : 0.9;
    // Every sitter is drawn once, hidden until its turn.
    let seats = '';
    for (let k = 0; k < start; k++) seats += sitter(friend, first, k, 'sit start', size);
    const plan = choices.map((n, i) => Array.from({ length: n }, (_, k) => {
      const side = level ? other : i % 2 ? other : first;
      const seat = level ? k : Math.floor(i / 2);
      seats += sitter(friend, side, seat, `sit s-${i}-${k} away`, size);
      return side;
    }));
    const box = machine(BASE + weather(today, 36) + beam(seats), 300, 300);
    const bar = box.querySelector('.beam');
    let busy = false, angle = 0;
    const used = new Set();
    const tipTo = deg => {
      const from = angle;
      angle = deg;
      return move(scope, bar, [[0, 0, from], [0, 0, deg]], 800);
    };
    const picks = choices.map((n, i) => button(scope,
      { class: 'pick', 'aria-label': `${WORD[n]} ${friend}${n > 1 ? 's' : ''}` }, () => hop(i), draw(figure(friend, n))));
    const row = h('div', { class: 'row' }, picks);
    ctx.stage.append(h('div', { class: 'g g-seesaw' }, box, row));
    beside(ctx, row, picks);
    if (level) { count[first] = start; angle = tilt(count.left, count.right); }
    rest(bar, 0, 0, angle);
    const good = () => picks[level ? choices.indexOf(start) : picks.findIndex((_, i) => !used.has(i))];
    const ask = level ? 'Make the seesaw flat.' : 'Tap a friend. Up and down!';
    const hint = step => {
      if (!level) { point(scope, good()); return good(); }
      if (step === 1) { picks.forEach(p => point(scope, p)); return picks[0]; }
      picks.forEach(p => p !== good() && p.classList.add('faded'));
      point(scope, good());
      if (step > 2) ctx.tell('Just as many on this side.');
      return answer(good());
    };
    ctx.tell(ask);
    ctx.guide(hint);

    async function hop(i) {
      if (busy || used.has(i)) return wiggle(ctx, picks[i]);
      busy = true;
      ctx.guide(null);
      for (const p of picks) p.classList.remove('faded');
      const sitters = plan[i].map((side, k) => box.querySelector(`.s-${i}-${k}`));
      audio.tap();
      picks[i].classList.add('gone');
      for (const s of sitters) { s.classList.remove('away'); move(scope, s, [[0, -60], [0, 0]], 600, 'ease-in'); }
      await scope.wait(600);
      for (const side of plan[i]) count[side]++;
      audio.creak(plan[i].length > 1);
      await tipTo(tilt(count.left, count.right));
      if (!level) {
        used.add(i);
        if (used.size === choices.length) return ctx.win(box);
      } else if (angle === 0) return ctx.win(box);
      else {
        ctx.slip(picks[i]);
        ctx.tell(ask);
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
