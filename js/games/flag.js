// Copy That Flag!  Skill: copying a short pattern, left to right.
// Core loop: watch bunting go up, then tap the shapes to hang the same line.
// Machine: two washing-line pulleys, one for the pattern and one for the child's copy.
// Feedback: each shape has its own note; a mismatch stays off the line and nothing is lost.
// Ramp: level 0 = match 2 flags to their shapes; level 1 = copy 3 covered flags;
// level 2 = copy 3 flags with a fourth shape in the tray that may not be needed.
import { h, draw, button } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, crewArt, palArt, sceneArt, at2, point, unpoint, fresh } from '../pals.js';
import { busy, host, nearTap } from './park.js';

export const KINDS = {
  circle: { colour: 'coral', d: 'M50 24a30 30 0 1 1-.1 0Z' },
  triangle: { colour: 'blue', d: 'M50 22 84 82H16Z' },
  square: { colour: 'amber', d: 'M22 26h56v56H22Z' },
  star: { colour: 'purple', d: 'M50 18l10 22 24 3-18 16 5 25-21-13-21 13 5-25-18-16 24-3Z' },
  heart: { colour: 'leaf', d: 'M50 84C8 56 14 22 34 22q11 0 16 11 5-11 16-11c20 0 26 34-16 62Z' },
  diamond: { colour: 'sea', d: 'M50 18 80 52 50 86 20 52Z' },
};
const NAMES = Object.keys(KINDS);
const shape = (k, ghost) => `<path d="${KINDS[k].d}" class="${ghost ? 'ghost s-ink' : `f-${KINDS[k].colour}`}"${ghost ? ' stroke-width="4" stroke-dasharray="8 7"' : ''}/>`;
const top = svg => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMin meet" ');
const flag = k => top(frame(`<rect x="43" y="0" width="14" height="30" rx="5" class="f-wood"/>${shape(k)}`, 100, 90));
const peg = k => top(frame(`<rect x="43" y="0" width="14" height="30" rx="5" class="f-wood"/>${k ? shape(k, true) : ''}`, 100, 90));
const WORD = { leaf: 'green', sea: 'teal' };
const label = k => `${WORD[KINDS[k].colour] ?? KINDS[k].colour} ${k}`;
const bunting = list => list.map((k, i) => `<g transform="translate(${70 + i * 90} 30)">${shape(k)}</g>`).join('');

export default {
  id: 'flag',
  title: 'Copy That Flag!',
  family: 'cars',
  place: 'Turtle\'s Washing Line',
  skill: 'At first, matching flags to shapes. Next, copying a short pattern from memory, then picking it out from more shapes.',
  tip: 'Make a row of spoon, sock, spoon and ask your child to make the same row.',
  free: false,
  top: 2,
  voice: 'cars',
  paper: 'cars',
  close: 'The bunting is up. What a street!',
  ask: 'Can you see a pattern on your clothes?',

  make(level, rng) {
    const n = level >= 1 ? 3 : 2;
    const choices = level >= 2 ? 4 : n;
    return fresh(`flag${level}`, () => {
      const kinds = shuffle(rng, NAMES).slice(0, choices);
      const used = kinds.slice(0, n);
      let pattern;
      if (level < 1) pattern = shuffle(rng, used);
      else do pattern = [one(rng, used), one(rng, used), one(rng, used)]; while (new Set(pattern).size < 2);
      return { kinds: shuffle(rng, kinds), pattern, ghost: level < 1 };
    });
  },

  verify({ kinds, pattern, ghost }, level) {
    const n = level >= 1 ? 3 : 2;
    const choices = level >= 2 ? 4 : n;
    if (kinds?.length !== choices || new Set(kinds).size !== choices || kinds.some(k => !KINDS[k])) throw new Error('flag: wrong kinds');
    if (pattern?.length !== n || pattern.some(k => !kinds.includes(k))) throw new Error('flag: wrong pattern');
    if (new Set(pattern).size < 2) throw new Error('flag: no pattern to copy');
    if (ghost !== level < 1) throw new Error('flag: wrong ghost');
    return true;
  },

  mount(ctx, { kinds, pattern, ghost }) {
    const { scope, audio } = ctx;
    let at = 0, phase = 'watch';
    const models = pattern.map(k => h('li', { class: 'peg unseen', 'aria-label': label(k) }, draw(flag(k))));
    const copies = pattern.map(k => h('li', { class: 'peg', 'aria-label': 'Empty peg' }, draw(peg(ghost ? k : null))));
    const choices = kinds.map(k => button(scope, { class: 'choice', 'aria-label': label(k), 'data-kind': k, 'aria-disabled': 'true' }, el => choose(k, el), draw(flag(k))));
    const tray = h('div', { class: 'choices' }, choices);
    const pip = host(scope, el => replay(el));
    const root = h('div', { class: `g g-flag flags-${pattern.length} kinds-${kinds.length}` },
      h('div', { class: 'yard' }, h('ol', { class: 'line model' }, models), draw(frame(palArt('turtle'), 100, 120), 'hanger')),
      h('div', { class: 'yard' }, h('ol', { class: 'line copy' }, copies)),
      tray, pip);
    ctx.stage.append(root);
    nearTap(scope, root, () => { if (phase === 'watch') busy(ctx, models[0]); });
    const ask = () => ghost ? 'Tap the flag that fits the peg.' : 'Now you hang the same flags.';
    ctx.guide(null);
    play();

    // The flags go up one at a time and stay in view; taps cannot hurry them.
    async function watch() {
      phase = 'watch';
      models.forEach(m => m.classList.add('unseen'));
      choices.forEach(c => c.setAttribute('aria-disabled', 'true'));
      for (let i = 0; i < pattern.length; i++) {
        await scope.wait(700);
        models[i].classList.remove('unseen');
        audio.note(NAMES.indexOf(pattern[i]), 0.45);
      }
      await scope.wait(ghost ? 1500 : 2600);
      if (!ghost) models.forEach(m => m.classList.add('unseen'));
      phase = 'hang';
      choices.forEach(c => c.removeAttribute('aria-disabled'));
      ctx.tell(ask());
      guide();
    }
    function play() {
      ctx.tell('Watch the flags go up.');
      return watch();
    }
    function replay(el) {
      if (phase !== 'hang') return busy(ctx, el);
      if (!ghost) ctx.helped();
      ctx.guide(null);
      unpoint([...choices, tray]);
      ctx.tell('Watch again.');
      watch();
    }

    function guide() {
      // First only "tap a flag down here"; the matching one is marked when more help is wanted.
      ctx.guide(step => {
        if (step < 2) { point(scope, step, tray); return tray; }
        const target = choices.find(c => c.dataset.kind === pattern[at]);
        point(scope, step, target, choices);
        if (step > 2 && !ghost) models[at].classList.remove('unseen');
        return { el: target, answer: true };
      });
    }

    function choose(k, el) {
      if (phase !== 'hang') return busy(ctx, el);
      if (k !== pattern[at]) {
        ctx.slip(el);
        ctx.tell(ghost ? 'Find the shape on the peg.' : 'Hang the same flags. Tap Watch again to see.');
        return;
      }
      unpoint([...choices, tray]);
      copies[at].replaceChildren(draw(flag(k)));
      copies[at].setAttribute('aria-label', label(k));
      audio.note(NAMES.indexOf(k), 0.45);
      at++;
      if (at < pattern.length) return guide();
      phase = 'done';
      ctx.guide(null);
      models.forEach(m => m.classList.remove('unseen'));
      // the parade walks in above the two lines, clear of the praise bubble at the bottom
      const parade = draw(frame(crewArt(['turtle', 'giraffe']), 360, 120), 'parade');
      tray.remove();
      pip.remove();
      root.prepend(parade);
      root.classList.add('won');
      ctx.good(copies[at - 1]);
      ctx.tell('The same! Here comes the parade.');
      scope.after(1400, () => ctx.win(parade));
    }
  },

  art: () => frame(`<path d="M0 24h270" class="s-wood" stroke-width="5"/>${at2(bunting(['circle', 'triangle']), -55, -10)}`, 210, 110),
  scene: () => sceneArt('A bunting parade with Pip and friends',
    `<path d="M20 52h360" class="s-sand" stroke-width="5"/>${at2(bunting(['circle', 'triangle', 'circle', 'triangle']), -28, 22)}${at2(crewArt(['turtle', 'owl']), 20, 104)}`),
};
