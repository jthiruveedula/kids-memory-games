// Copy That Flag!  Skill: copying a short pattern, left to right.
// Core loop: watch bunting go up, then tap the shapes to hang the same line.
// Machine: two washing-line pulleys, one for the pattern and one for the child's copy.
// Feedback: each shape has its own note; a mismatch stays off the line and nothing is lost.
// Ramp: level 0 = 2 flags, 2 kinds, ghosts stay; level 1 = 3 flags, 3 kinds, pattern covered.
import { h, draw, button, pic } from '../engine/dom.js';
import { one, shuffle } from '../engine/random.js';
import { art as frame, crewArt, palArt, pipArt, sceneArt, at2, point, unpoint, fresh } from '../pals.js';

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
  place: 'Turtle\'s Washing Line',
  skill: 'Practises copying a short pattern in order. Longer, more shapes and covered up as it gets harder.',
  tip: 'Make a row of spoon, sock, spoon and ask your child to make the same row.',
  free: false,
  top: 1,
  voice: 'cars',
  paper: 'cars',
  close: 'The bunting is up. What a street!',
  ask: 'Can you see a pattern on your clothes?',

  make(level, rng) {
    const n = level >= 1 ? 3 : 2;
    return fresh(`flag${level}`, () => {
      const kinds = shuffle(rng, NAMES).slice(0, n);
      let pattern;
      if (level < 1) pattern = shuffle(rng, kinds);
      else do pattern = [one(rng, kinds), one(rng, kinds), one(rng, kinds)]; while (new Set(pattern).size < 2);
      return { kinds, pattern, ghost: level < 1 };
    });
  },

  verify({ kinds, pattern, ghost }, level) {
    const n = level >= 1 ? 3 : 2;
    if (kinds?.length !== n || new Set(kinds).size !== n || kinds.some(k => !KINDS[k])) throw new Error('flag: wrong kinds');
    if (pattern?.length !== n || pattern.some(k => !kinds.includes(k))) throw new Error('flag: wrong pattern');
    if (new Set(pattern).size < 2) throw new Error('flag: no pattern to copy');
    if (ghost !== level < 1) throw new Error('flag: wrong ghost');
    return true;
  },

  mount(ctx, { kinds, pattern, ghost }) {
    const { scope, audio } = ctx;
    let at = 0, phase = 'watch', skip = null, showing = 0;
    const rest = ms => new Promise(done => { skip = done; scope.after(ms, done); });
    const models = pattern.map(k => h('li', { class: 'peg unseen', 'aria-label': label(k) }, draw(flag(k))));
    const copies = pattern.map(k => h('li', { class: 'peg', 'aria-label': 'Empty peg' }, draw(peg(ghost ? k : null))));
    const choices = kinds.map(k => button(scope, { class: 'choice', 'aria-label': label(k), 'data-kind': k, 'aria-disabled': 'true' }, el => choose(k, el), draw(flag(k))));
    const look = ghost ? null : button(scope, { class: 'btn quiet look', 'aria-label': 'Show the pattern again' }, () => {
      if (phase !== 'hang') return;
      ctx.helped();
      reveal();
    }, pic('eye'), h('span', {}, 'Look'));
    const tray = h('div', { class: 'choices' }, choices);
    const root = h('div', { class: `g g-flag flags-${pattern.length}` },
      h('div', { class: 'yard' }, h('ol', { class: 'line model' }, models), draw(frame(palArt('turtle'), 100, 120), 'hanger')),
      h('div', { class: 'yard' }, h('ol', { class: 'line copy' }, copies), draw(frame(pipArt(), 160, 112), 'hanger')),
      tray, look);
    ctx.stage.append(root);
    scope.on(root, 'click', () => skip?.());
    ctx.guide(null);
    play();

    function show(on) { models.forEach(m => m.classList.toggle('unseen', !on)); }
    function reveal() {
      const turn = ++showing;
      show(true);
      scope.after(3000, () => { if (turn === showing && phase === 'hang') show(false); });
    }

    async function play() {
      ctx.tell('Watch the flags go up.');
      for (let i = 0; i < pattern.length; i++) {
        await rest(650);
        models[i].classList.remove('unseen');
        audio.note(NAMES.indexOf(pattern[i]), 0.45);
      }
      await rest(ghost ? 800 : 2400);
      skip = null;
      if (!ghost) show(false);
      phase = 'hang';
      choices.forEach(c => c.removeAttribute('aria-disabled'));
      ctx.tell('Now you hang the same flags.');
      guide();
    }

    function guide() {
      const target = choices.find(c => c.dataset.kind === pattern[at]);
      ctx.guide(step => point(scope, step, target, choices, () => { if (!ghost) reveal(); }));
    }

    function choose(k, el) {
      if (phase !== 'hang') return;
      if (k !== pattern[at]) {
        ctx.slip(el);
        ctx.tell(ghost ? 'Look at the shape on the peg.' : 'Not that one. Tap Look to peek.');
        return;
      }
      unpoint(choices);
      copies[at].replaceChildren(draw(flag(k)));
      copies[at].setAttribute('aria-label', label(k));
      audio.note(NAMES.indexOf(k), 0.45);
      at++;
      if (at < pattern.length) return guide();
      phase = 'done';
      ctx.guide(null);
      show(true);
      look?.remove();
      // the parade walks in above the two lines, clear of the praise bubble at the bottom
      const parade = draw(frame(crewArt(['turtle', 'giraffe']), 360, 120), 'parade');
      tray.remove();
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
