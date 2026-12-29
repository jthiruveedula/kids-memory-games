// Copy That Flag!  Skill: copying a short pattern, left to right.
// Core loop: watch bunting go up, then tap the shapes to hang the same line.
// Machine: two washing-line pulleys, one for the pattern and one for the child's copy.
// Feedback: each shape has its own note; a mismatch stays off the line and nothing is lost.
// Ramp: match 2 -> copy 3, then 4 from memory -> flags with dots -> mirror -> repair -> two rows
// -> a rule shown by two examples -> mend a row under a two-part rule -> hang it yourself.
// A flag is "star" or "star.dot": the dot is the second thing to notice (never colour alone).
import { h, draw, button } from '../engine/dom.js';
import { one, shuffle, int } from '../engine/random.js';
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
const shape = (t, ghost) => {
  const [k, dot] = t.split('.');
  return `<path d="${KINDS[k].d}" class="${ghost ? 'ghost s-ink' : `f-${KINDS[k].colour}`}"${ghost ? ' stroke-width="4" stroke-dasharray="8 7"' : ''}/>`
    + (dot ? '<circle cx="50" cy="54" r="11" class="f-foam"/><circle cx="50" cy="54" r="5" class="f-ink"/>' : '');
};
const top = svg => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMin meet" ');
const flag = k => top(frame(`<rect x="43" y="0" width="14" height="30" rx="5" class="f-wood"/>${shape(k)}`, 100, 90));
const peg = k => top(frame(`<rect x="43" y="0" width="14" height="30" rx="5" class="f-wood"/>${k ? shape(k, true) : ''}`, 100, 90));
const WORD = { leaf: 'green', sea: 'teal' };
const label = t => {
  const [k, dot] = t.split('.');
  return `${WORD[KINDS[k].colour] ?? KINDS[k].colour} ${k}${dot ? ' with a dot' : ''}`;
};
const bunting = list => list.map((k, i) => `<g transform="translate(${70 + i * 90} 30)">${shape(k)}</g>`).join('');

// The changes a row can go through. The examples show one of them, or two after each other.
const flip = t => (t.endsWith('.dot') ? t.slice(0, -4) : `${t}.dot`);
const CHANGES = {
  back: r => [...r].reverse(),
  round: r => [r.at(-1), ...r.slice(0, -1)],
  ends: r => r.map((t, i) => (i === 0 ? r.at(-1) : i === r.length - 1 ? r[0] : t)),
  pairs: r => r.map((t, i) => r[i % 2 ? i - 1 : i + 1] ?? t),
  dots: r => r.map(flip),
};
const ONE = Object.values(CHANGES).map(f => [f]);
const TWO = Object.values(CHANGES).flatMap(f => Object.values(CHANGES).filter(g => g !== f).map(g => [f, g]));
const apply = (chain, row) => chain.reduce((r, f) => f(r), row);
const same = (a, b) => a.length === b.length && a.every((t, i) => t === b[i]);
// Every answer that some change fitting both examples would give. One entry means no doubt.
export function solve({ examples, pattern }) {
  const fits = [...ONE, ...TWO].filter(c => examples.every(([a, b]) => same(apply(c, a), b)));
  return [...new Set(fits.map(c => apply(c, pattern).join()))].map(s => s.split(','));
}

// mode, flags in the row, shapes, dotted or not, extra choices.
const PLAN = [
  { mode: 'copy', n: 2, tray: 2 },
  { mode: 'copy', n: 3, tray: 3 },
  { mode: 'copy', n: 3, tray: 4 },
  { mode: 'copy', n: 4, tray: 4 },
  { mode: 'copy', n: 4, tray: 4, dots: true },
  { mode: 'mirror', n: 5, tray: 4, dots: true },
  { mode: 'repair', n: 5, tray: 4, dots: true },
  { mode: 'copy', n: 6, tray: 4, dots: true, rows: 2 },
  { mode: 'rule', n: 4, tray: 4, dots: true, parts: 1 },
  { mode: 'mend', n: 4, tray: 6, dots: true, parts: 2 },
  { mode: 'rule', n: 5, tray: 6, dots: true, parts: 2 },
];
const planFor = level => PLAN[Math.min(level, 10)];
export const answerOf = p => (p.mode === 'mirror' ? [...p.pattern].reverse() : p.examples ? solve(p)[0] : p.pattern);

function compose(rng, level) {
  const { mode, n, tray, dots, parts } = planFor(level);
  const shapes = shuffle(rng, NAMES).slice(0, dots ? tray / 2 : tray);
  const kinds = shuffle(rng, dots ? shapes.flatMap(k => [k, `${k}.dot`]) : shapes);
  const used = level < 3 ? kinds.slice(0, n) : kinds;
  const row = () => {
    let r;
    do r = Array.from({ length: n }, () => one(rng, used)); while (new Set(r).size < Math.min(n, 3, used.length) - (n < 4 ? 1 : 0));
    return r;
  };
  const puzzle = { mode, kinds, pattern: level < 1 ? shuffle(rng, used) : row(), ghost: level < 1 };
  if (mode === 'mirror') while (same(puzzle.pattern, [...puzzle.pattern].reverse())) puzzle.pattern = row();
  if (parts) {
    const chain = one(rng, parts > 1 ? TWO : ONE);
    for (let i = 0; i < 500; i++) {
      puzzle.examples = [row(), row()].map(r => [r, apply(chain, r)]);
      puzzle.pattern = row();
      if (fairRule(puzzle, parts)) break;
    }
  }
  if (mode === 'repair' || mode === 'mend') {
    const right = answerOf(puzzle);
    const at = int(rng, 0, n - 1);
    puzzle.hung = right.map((t, i) => (i === at ? one(rng, kinds.filter(k => k !== t)) : t));
  }
  return puzzle;
}
// One answer only; it is not the row itself; a two-part rule cannot be explained by one part.
function fairRule(p, parts) {
  if (p.examples.some(([a, b]) => same(a, b))) return false;
  const answers = solve(p);
  if (answers.length !== 1 || same(answers[0], p.pattern)) return false;
  return parts < 2 || !ONE.some(c => p.examples.every(([a, b]) => same(apply(c, a), b)));
}

export default {
  id: 'flag',
  title: 'Copy That Flag!',
  family: 'cars',
  place: 'Turtle\'s Washing Line',
  skill: 'Copying a row of flags from memory, then mirroring it, mending it and working out how a row changes.',
  tip: 'Make a row of spoon, sock, spoon and ask your child to make the same row.',
  free: false,
  top: 10,
  css: ['cars', 'flag'],
  voice: 'cars',
  paper: 'cars',
  close: 'The bunting is up. What a street!',
  ask: 'Can you see a pattern on your clothes?',

  make(level, rng) {
    return fresh(`flag${level}`, () => compose(rng, level));
  },

  verify(p, level) {
    const { mode, n, tray, dots, parts } = planFor(level);
    const { kinds, pattern, ghost, hung, examples } = p;
    const fail = why => { throw new Error(`flag: ${why}`); };
    if (p.mode !== mode || ghost !== level < 1) fail('wrong kind of round');
    if (kinds?.length !== tray || new Set(kinds).size !== tray
      || kinds.some(t => !KINDS[t.split('.')[0]] || (t.includes('.') && !dots))) fail('wrong kinds');
    const known = r => r?.length === n && r.every(k => kinds.includes(k));
    if (!known(pattern)) fail('wrong pattern');
    if (new Set(pattern).size < 2) fail('no pattern to copy');
    if (parts && (examples?.length !== 2 || !examples.every(([a, b]) => known(a) && known(b)) || !fairRule(p, parts))) fail('the examples do not give one answer');
    if (mode === 'repair' || mode === 'mend') {
      const right = answerOf(p);
      if (!known(hung) || right.filter((t, i) => t !== hung[i]).length !== 1) fail('not exactly one wrong flag');
    }
    return true;
  },

  mount(ctx, puzzle) {
    const { scope, audio } = ctx;
    const { mode, kinds, pattern, ghost, examples, hung } = puzzle;
    const { rows = 1 } = planFor(ctx.level);
    const want = answerOf(puzzle);
    const memory = mode === 'copy';
    const mending = !!hung;
    const sound = t => NAMES.indexOf(t.split('.')[0]) + (t.includes('.') ? 2 : 0);
    const cols = pattern.length / rows;
    let at = 0, phase = 'watch';
    // where the wrong flag hangs, in the rows with one to mend
    const bad = mending ? hung.findIndex((t, i) => t !== want[i]) : -1;
    const item = (k, cls = '') => h('li', { class: `peg ${cls}`.trim(), 'aria-label': label(k) }, draw(flag(k)));
    const models = pattern.map(k => item(k, memory ? 'unseen' : ''));
    const copies = want.map((k, i) => {
      if (!mending) return h('li', { class: 'peg', 'aria-label': 'Empty peg' }, draw(peg(ghost ? k : null)));
      return h('li', { class: 'peg' }, button(scope, { class: 'hung', 'aria-label': label(hung[i]) }, el => pick(i, el), draw(flag(hung[i]))));
    });
    const lines = (list, cls) => Array.from({ length: rows }, (_, r) => h('ol', { class: `line ${cls}` }, list.slice(r * cols, (r + 1) * cols)));
    const choices = kinds.map(k => button(scope, { class: 'choice', 'aria-label': label(k), 'data-kind': k, 'aria-disabled': 'true' }, el => choose(k, el), draw(flag(k))));
    const tray = h('div', { class: `choices${kinds.length > 4 ? ' many' : ''}` }, choices);
    const pip = memory ? host(scope, el => replay(el)) : null;
    const shown = examples && h('div', { class: 'examples' }, examples.map(([a, b]) => h('div', { class: 'example', 'aria-label': 'Example: this row becomes that row' },
      h('ol', { class: 'line was' }, a.map(k => item(k))), h('span', { class: 'becomes', 'aria-hidden': 'true' }, '▶'), h('ol', { class: 'line now' }, b.map(k => item(k))))));
    const root = h('div', { class: `g g-flag mode-${mode} rows-${rows} flags-${pattern.length} kinds-${kinds.length}${ctx.level === 0 ? ' fl-little' : ''}` },
      shown,
      h('div', { class: 'yard top' }, lines(models, 'model'), memory && rows < 2 ? draw(frame(palArt('turtle'), 100, 120), 'hanger') : null),
      h('div', { class: 'yard low' }, lines(copies, 'copy')),
      tray, pip);
    ctx.stage.append(root);
    nearTap(scope, root, () => { if (phase === 'watch') busy(ctx, models[0]); });
    const ask = () => ({
      copy: ghost ? 'Tap the flag that fits the peg.' : rows > 1 ? 'Tap flags to hang the same. Top row first.' : 'Tap the flags below to hang the same row.',
      mirror: 'Tap flags to hang the row backwards, like a mirror.',
      repair: 'Tap the bottom flag that does not match.',
      rule: 'Change the big row the same way. Hang it below.',
      mend: 'Change the big row like above. Tap the mistake below.',
    })[mode];
    const miss = () => ({
      copy: ghost ? 'Find the shape on the peg.' : 'Not that one. Tap Watch again to see.',
      mirror: 'Start with the last flag at the top.',
      repair: 'Look at the flag above that peg.',
      rule: 'Look at both examples. What moved? What changed?',
      mend: 'Change the big row in your head, flag by flag.',
    })[mode];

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
        audio.note(sound(pattern[i]), 0.45);
      }
      await scope.wait(ghost ? 1500 : 2600 + 500 * Math.max(0, pattern.length - 3));
      if (!ghost) models.forEach(m => m.classList.add('unseen'));
      ready();
    }
    function ready() {
      phase = mending ? 'find' : 'hang';
      if (!mending) choices.forEach(c => c.removeAttribute('aria-disabled'));
      next();
      ctx.tell(ask());
      guide();
    }
    function play() {
      if (!memory) return ready();
      ctx.tell('Watch the flags go up.');
      return watch();
    }
    function replay(el) {
      if (phase !== 'hang') return busy(ctx, el);
      ctx.guide(null);
      unpoint([...choices, tray]);
      ctx.tell('Watch again.');
      watch();
    }
    // The peg to fill next wears a ring.
    function next() {
      if (!mending) copies.forEach((c, i) => c.classList.toggle('next', i === at));
    }

    function guide() {
      // First only "tap a flag down here"; the matching one is marked when more help is wanted.
      ctx.guide(step => {
        if (phase === 'find') {
          const all = copies.map(c => c.firstChild);
          if (step < 2) { point(scope, step, all[0].parentNode.parentNode); return all[0].parentNode.parentNode; }
          point(scope, step, all[bad], all);
          return { el: all[bad], answer: true };
        }
        if (step < 2) { point(scope, step, tray); return tray; }
        const target = choices.find(c => c.dataset.kind === want[mending ? bad : at]);
        point(scope, step, target, choices);
        if (step > 2 && memory && !ghost) models[at].classList.remove('unseen');
        return { el: target, answer: true };
      });
    }

    function pick(i, el) {
      if (phase !== 'find') return busy(ctx, el);
      if (i !== bad) {
        ctx.slip(el);
        ctx.tell(mode === 'mend' ? `That one is right. ${miss()}` : `That one matches. ${miss()}`);
        return;
      }
      unpoint([...copies.map(c => c.firstChild), copies[0].parentNode]);
      copies[i].classList.add('next');
      phase = 'hang';
      choices.forEach(c => c.removeAttribute('aria-disabled'));
      audio.tap();
      ctx.tell('Yes! Now tap the flag that belongs there.');
      guide();
    }

    function choose(k, el) {
      if (phase !== 'hang') return busy(ctx, el);
      const i = mending ? bad : at;
      if (k !== want[i]) {
        ctx.slip(el);
        ctx.tell(miss());
        return;
      }
      unpoint([...choices, tray]);
      copies[i].replaceChildren(draw(flag(k)));
      copies[i].setAttribute('aria-label', label(k));
      copies[i].classList.remove('next');
      audio.note(sound(k), 0.45);
      at++;
      if (!mending && at < want.length) { next(); return guide(); }
      phase = 'done';
      ctx.guide(null);
      models.forEach(m => m.classList.remove('unseen'));
      // the parade walks in above the lines, clear of the praise bubble at the bottom
      const parade = draw(frame(crewArt(['turtle', 'giraffe']), 360, 120), 'parade');
      tray.remove();
      pip?.remove();
      root.prepend(parade);
      root.classList.add('won');
      ctx.good(copies[i]);
      ctx.tell(memory ? 'The same! Here comes the parade.' : 'You did it! Here comes the parade.');
      scope.after(1400, () => ctx.win(parade));
    }
  },

  art: () => frame(`<path d="M0 24h270" class="s-wood" stroke-width="5"/>${at2(bunting(['circle', 'triangle']), -55, -10)}`, 210, 110),
  scene: () => sceneArt('A bunting parade with Pip and friends',
    `<path d="M20 52h360" class="s-sand" stroke-width="5"/>${at2(bunting(['circle', 'triangle', 'circle', 'triangle']), -28, 22)}${at2(crewArt(['turtle', 'owl']), 20, 104)}`),
};
