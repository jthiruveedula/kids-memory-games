import { h, draw, pic, button, nudge } from '../engine/dom.js';
import { at, int, shuffle } from '../engine/random.js';

// span: spots along the body. depth: spots out from the body. A wing is span x depth.
const SPAN = [3, 3, 4, 3, 4, 4, 4, 5, 4, 5];
// Never deeper than 3, so two open wings fit a small phone with 44px spots.
const DEPTH = [2, 2, 2, 3, 3, 3, 3, 3, 3, 3];
const PAINTS = [1, 2, 2, 2, 2, 3, 3, 3, 3, 3];
const AXIS = ['lr', 'lr', 'lr', 'lr', 'lr', 'lr', 'tb', 'lr', 'tb', 'tb'];
const NAMES = ['empty', 'yellow dot', 'pink stripes', 'blue star'];
const MARKS = [
  '',
  '<circle cx="12" cy="12" r="6"/>',
  '<rect x="4" y="6" width="16" height="4" rx="2"/><rect x="4" y="14" width="16" height="4" rx="2"/>',
  '<path d="M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/>',
];
const mark = v => draw(v ? `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${MARKS[v]}</svg>` : '', 'mo-mark');

// cells are stored by distance from the body, so the answer for the other wing is the same list.
function make(level, rng) {
  const span = at(SPAN, level), depth = at(DEPTH, level), paints = at(PAINTS, level);
  const total = span * depth;
  // Level 0 has just two spots to copy.
  const filled = level === 0 ? 2 : Math.max(paints + 1, Math.min(total - 2, Math.round(total * 0.45) + int(rng, 0, 1)));
  const values = Array.from({ length: total }, (_, i) =>
    i >= filled ? 0 : i < paints ? i + 1 : int(rng, 1, paints));
  return { span, depth, paints, axis: at(AXIS, level), cells: shuffle(rng, values) };
}

function verify(puzzle, level) {
  const { span, depth, paints, axis, cells } = puzzle ?? {};
  if (span !== at(SPAN, level) || depth !== at(DEPTH, level)) throw new Error('wing size does not suit the level');
  if (paints !== at(PAINTS, level)) throw new Error('wrong number of paints');
  if (axis !== at(AXIS, level)) throw new Error('wrong mirror direction');
  if (!Array.isArray(cells) || cells.length !== span * depth) throw new Error('wing has the wrong number of spots');
  if (!cells.every(v => Number.isInteger(v) && v >= 0 && v <= paints)) throw new Error('unknown paint');
  for (let p = 1; p <= paints; p++) if (!cells.includes(p)) throw new Error('a paint is never used');
  if (cells.filter(Boolean).length < 2 || !cells.includes(0)) throw new Error('pattern is too plain');
  return true;
}

// Wing outline for the side right of the body. The 0..100 square is the box of spots: the line stays outside it.
const WING = 'M0 9C20 -4 70 -17 96 -14C108 -12 107 6 105 22C104 36 101 45 96 50C103 56 107 66 105 80C102 100 92 114 74 109C62 116 46 111 38 104C26 108 10 102 0 92Z';
const wingShape = () => draw(
  `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${WING}"/>` +
  '<circle class="mo-dot" cx="98" cy="-6" r="3.5"/><circle class="mo-dot" cx="94" cy="104" r="3"/></svg>', 'mo-shape');
const BODY = () => draw('<svg viewBox="0 0 40 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
  '<path class="mo-belly" d="M20 84C41 84 43 118 38 148C34 174 28 192 20 195C12 192 6 174 2 148C-3 118 -1 84 20 84Z"/>' +
  '<path class="mo-rings" d="M3 122q17 9 34 0M4 146q16 9 32 0M8 169q12 8 24 0"/>' +
  '<path class="mo-belly" d="M20 16Q31 14 33 26Q43 31 39 44Q45 55 38 65Q42 79 33 85Q29 99 20 96Q11 99 7 85Q-2 79 2 65Q-5 55 1 44Q-3 31 7 26Q9 14 20 16Z"/>' +
  '</svg>', 'mo-belly-box');
const HEAD = () => draw('<svg viewBox="0 0 80 60" aria-hidden="true" focusable="false">' +
  '<path class="mo-feeler" d="M32 26C28 12 18 5 6 6M48 26C52 12 62 5 74 6"/>' +
  '<path class="mo-fluff" d="M9 1l2 11M17 3l0 11M25 8l-3 10M71 1l-2 11M63 3l0 11M55 8l3 10"/>' +
  '<circle class="mo-head" cx="40" cy="40" r="19"/>' +
  '<ellipse class="mo-cheek" cx="28" cy="46" rx="4" ry="3"/><ellipse class="mo-cheek" cx="52" cy="46" rx="4" ry="3"/>' +
  '<circle class="mo-eye" cx="33" cy="38" r="5"/><circle class="mo-eye" cx="47" cy="38" r="5"/>' +
  '<circle class="mo-glint" cx="34.6" cy="36.4" r="1.8"/><circle class="mo-glint" cx="48.6" cy="36.4" r="1.8"/>' +
  '<path class="mo-smile" d="M34 48q6 5 12 0"/></svg>', 'mo-head-box');

function mount(ctx, puzzle) {
  const { scope, level, audio } = ctx;
  const { span, depth, paints, cells } = puzzle;
  const memory = level >= 5;
  const painted = Array(cells.length).fill(0);
  let brush = 1, open = true, waiting = memory, checks = 0, done = false;

  const where = i => ({ s: Math.floor(i / depth), d: i % depth });
  const place = (el, i) => {
    const { s, d } = where(i);
    el.style.setProperty('--s', s);
    el.style.setProperty('--d', d);
    // Rounded outer corners turn a block of squares into a wing tip.
    if (d === depth - 1 && s === 0) el.classList.add('is-tip');
    if (d === depth - 1 && s === span - 1) el.classList.add('is-tail');
    return el;
  };
  const label = (i, v) => {
    const { s, d } = where(i);
    return `spot ${s + 1} down, ${d + 1} out: ${NAMES[v]}`;
  };

  const given = cells.map((v, i) => place(h('span', { class: `mo-cell v${v}` }, mark(v)), i));
  const spots = cells.map((v, i) => place(button(scope, { class: 'mo-cell v0', 'aria-label': label(i, 0) }, () => tap(i), mark(0)), i));
  const summary = `Pattern: ${cells.map((v, i) => v ? label(i, v) : '').filter(Boolean).join('; ')}`;
  const left = h('div', { class: 'mo-wing mo-given', role: 'img', 'aria-label': summary }, wingShape(), h('div', { class: 'mo-grid' }, given));
  const right = h('div', { class: 'mo-wing mo-paint', role: 'group', 'aria-label': 'Your wing' }, wingShape(), h('div', { class: 'mo-grid' }, spots));
  const moth = h('div', { class: 'mo-moth' }, left, h('div', { class: 'mo-body', 'aria-hidden': 'true' }, BODY(), HEAD()), right);
  const pool = h('div', { class: 'mo-pool' }, moth);

  const pots = Array.from({ length: paints }, (_, k) => button(scope,
    { class: `tile mo-pot v${k + 1}`, 'aria-label': `${NAMES[k + 1]} paint` }, () => dip(k + 1), mark(k + 1)));
  const ready = button(scope, { class: 'btn mo-ready' }, (b, e) => fold(e.detail === 0), 'Ready');
  const peek = button(scope, { class: 'icon-btn mo-peek', 'aria-label': 'Peek at the pattern' }, (b, e) => unfold(e.detail === 0), pic('eye'));
  const check = button(scope, { class: 'btn quiet mo-check' }, () => look(), pic('check'), 'Look!');
  const bar = h('div', { class: 'mo-bar' },
    h('div', { class: 'mo-pots', role: 'group', 'aria-label': 'Paints' }, pots),
    ready, h('div', { class: 'mo-acts' }, memory && peek, check));
  const root = h('div', { class: `g g-moth${ctx.baby ? ' is-baby' : ''}` }, h('div', { class: 'mo' }, pool, bar));
  ctx.stage.append(root);

  // The same puzzle reads correctly either way up, so turn the moth if a small screen needs it.
  // A folded wing gives its room to the other one, which makes the spots to paint bigger.
  function size() {
    const W = pool.clientWidth, H = pool.clientHeight;
    if (!W || !H) return;
    const wings = open ? 2 : 1, sliver = open ? 0 : 24;
    const fits = axis => axis === 'lr'
      ? Math.min((W - 32 - sliver) / (wings * depth), (H - 36) / span)
      : Math.min((W - 60) / span, (H - 52 - sliver) / (wings * depth));
    const other = puzzle.axis === 'lr' ? 'tb' : 'lr';
    const axis = fits(puzzle.axis) >= 44 || fits(puzzle.axis) >= fits(other) ? puzzle.axis : other;
    const lr = axis === 'lr';
    // The body sits between the wings, never over a spot: it takes its room from the spots while they stay 44px or more.
    const room = (lr ? W - 32 : H - 52) - sliver + 12;
    const cell = Math.floor(Math.max(44, Math.min(110, fits(axis), (room - (lr ? 30 : 46)) / (wings * depth))));
    const body = Math.floor(Math.max(12, Math.min(lr ? 30 : 46, room - wings * depth * cell)));
    moth.style.setProperty('--body', `${body}px`);
    moth.classList.toggle('is-tb', !lr);
    moth.classList.toggle('is-lr', lr);
    moth.style.setProperty('--cell', `${cell}px`);
    moth.style.setProperty('--span', span);
    moth.style.setProperty('--depth', depth);
    const spare = lr ? (H - span * cell - 6) / 2 : (W - span * cell - 60) / 2;
    moth.style.setProperty('--head', `${Math.floor(Math.max(16, Math.min(34, lr ? spare + 8 : 34)))}px`);
  }
  const ro = new ResizeObserver(size);
  ro.observe(pool);
  scope.add(() => ro.disconnect());

  function state() {
    root.classList.toggle('is-waiting', waiting);
    root.classList.toggle('is-folded', !open);
    ready.hidden = !waiting;
    check.hidden = waiting;
    peek.hidden = waiting;
    left.setAttribute('aria-label', open ? summary : 'Pattern is folded away');
    pots.forEach((p, k) => p.setAttribute('aria-pressed', String(brush === k + 1)));
    size();
  }

  const unguide = () => [ready, peek, check, ...pots, ...spots].forEach(el => el.classList.remove('is-call', 'is-dim'));

  // Show what belongs in a spot and pick up the brush that makes one tap enough.
  function showHow(i) {
    const want = cells[i];
    const hint = mark(want);
    if (!want) hint.textContent = '×';
    spots[i].firstChild.replaceWith(hint);
    spots[i].classList.add('is-hint');
    brush = want || painted[i];
    state();
    ctx.tell(want ? 'Tap the glowing spot.' : 'Tap the crossed spot to wipe it.');
  }

  // Every tap gets an answer.
  const busy = el => {
    if (ctx.busy) return ctx.busy(el);
    audio.tap();
    nudge(scope, el, 'busy-tap', 300);
  };

  // 1 shows the tapping gesture (never which spot or paint), 2 fades the rest, 3 shows how.
  function guide(step) {
    unguide();
    if (done) return;
    const i = waiting ? -1 : cells.findIndex((v, k) => painted[k] !== v);
    const need = i < 0 ? 0 : cells[i] || painted[i];
    const target = waiting ? ready : i < 0 ? check : brush === need ? spots[i] : pots[need - 1];
    if (step === 1) {
      const el = waiting ? ready : i < 0 ? check : pots[Math.max(brush, 1) - 1];
      el.classList.add('is-call');
      return el;
    }
    if (step > 2 && i >= 0) {
      showHow(i);
      spots[i].classList.add('is-call');
    } else target.classList.add('is-call');
    if (step > 1) [peek, check, ...pots, ...spots].forEach(el => el.classList.toggle('is-dim', el !== target && el !== spots[i]));
    return waiting || i < 0 ? target : { el: target, answer: true };
  }

  function set(i, v) {
    painted[i] = v;
    const el = spots[i];
    el.classList.remove('v0', 'v1', 'v2', 'v3', 'is-off', 'is-hint', 'is-pop');
    el.classList.add(`v${v}`);
    el.firstChild.replaceWith(mark(v));
    el.setAttribute('aria-label', label(i, v));
    given[i].classList.remove('is-twin');
    nudge(scope, el, 'is-pop', 300);
  }

  function dip(v) {
    if (done) return busy(pots[v - 1]);
    unguide();
    brush = v;
    audio.note(v);
    state();
  }

  function tap(i) {
    if (done) return busy(spots[i]);
    if (waiting) {
      audio.tap();
      nudge(scope, ready, 'is-call', 1000);
      ctx.tell('Look at the wing first. Then tap Ready.');
      return;
    }
    unguide();
    const v = painted[i] === brush ? 0 : brush;
    set(i, v);
    // From memory, only Look! answers, or each chime would give the pattern away.
    if (memory) { audio.tap(); return; }
    if (v) audio.note(v + (where(i).s % 3)); else audio.tap();
    if (painted.every((p, k) => p === cells[k])) finish();
    else if (v && v === cells[i]) ctx.good(spots[i]);
  }

  // The board takes its new shape unseen and fades in, so nothing is seen to jump.
  const turn = () => nudge(scope, moth, 'is-turn', 400);

  function fold(byKey) {
    if (done) return;
    waiting = false;
    open = false;
    audio.tap();
    unguide();
    state();
    turn();
    ctx.guide(guide);
    ctx.tell(paints > 1 ? 'Pick a paint, tap the spots, then tap Look!' : 'Tap the spots from memory, then tap Look!');
    if (byKey) spots[0].focus();
  }

  function unfold(byKey) {
    if (done) return;
    waiting = true;
    open = true;
    audio.tap();
    unguide();
    state();
    turn();
    ctx.guide(guide);
    ctx.tell('Have a good look. Then tap Ready.');
    if (byKey) ready.focus();
  }

  function look() {
    if (done) return;
    const wrong = cells.map((v, i) => i).filter(i => painted[i] !== cells[i]);
    if (!painted.some(Boolean)) {
      audio.tap();
      spots.forEach(s => nudge(scope, s, 'is-pop', 300));
      ctx.tell('Tap a spot on the empty wing to paint it.');
      return;
    }
    if (!wrong.length) { finish(); return; }
    checks++;
    unguide();
    unhint();
    spots.forEach(s => s.classList.remove('is-off'));
    given.forEach(g => g.classList.remove('is-twin'));
    wrong.forEach(i => spots[i].classList.add('is-off'));
    // Show one spot with its twin across the middle, which is the whole idea of a mirror.
    const first = wrong.find(i => painted[i]) ?? wrong[0];
    if (open) given[first].classList.add('is-twin');
    // The slip comes after the marks are redrawn, so the hint it may start is not wiped.
    ctx.slip(check);
    if (checks < 2) ctx.tell('Not matching yet. Tap the marked spots again.');
    else showHow(first);
  }

  // A hint shows the right colour's mark; put back the mark of what is painted.
  function unhint() {
    spots.forEach((s, i) => {
      if (!s.classList.contains('is-hint')) return;
      s.classList.remove('is-hint');
      s.firstChild.replaceWith(mark(painted[i]));
    });
  }

  async function finish() {
    done = true;
    ctx.guide(null);
    unguide();
    waiting = false;
    open = true;
    state();
    unhint();
    spots.forEach(s => { s.classList.remove('is-off'); s.setAttribute('aria-disabled', 'true'); });
    root.classList.add('is-done');
    ctx.good(right);
    ctx.tell('Both wings match. Away she flutters!');
    await scope.wait(1600);
    ctx.win(moth);
  }

  const STEP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  scope.on(window, 'keydown', e => {
    if (done || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-3]$/.test(e.key)) {
      if (+e.key <= paints) dip(+e.key);
      return;
    }
    const step = STEP[e.key];
    const here = document.activeElement;
    // Arrows belong to the wing only while focus is in the game or nowhere.
    if (!step || (here && here !== document.body && !root.contains(here))) return;
    e.preventDefault();
    const i = spots.indexOf(here);
    if (i < 0) { spots[0].focus(); return; }
    const [x, y] = step;
    let { s, d } = where(i);
    if (moth.classList.contains('is-tb')) { s += x; d += y; } else { d += x; s += y; }
    if (s >= 0 && s < span && d >= 0 && d < depth) spots[s * depth + d].focus();
  });

  state();
  if (memory) ctx.tell('Remember this wing. Then tap Ready.');
  else ctx.tell(paints > 1 ? 'Pick a paint, then tap spots to mirror the wing.' : 'Tap the empty spots to mirror the other wing.');
  ctx.guide(guide);
}

export default {
  id: 'moth',
  title: 'Mirror Moth',
  place: 'Mirror Pool',
  skill: 'Seeing symmetry: mirroring a pattern across a line, later from memory and with more spots and paints.',
  tip: 'Fold a sheet of paper, dab paint on one half, guess where it will appear, then press and open it.',
  make, verify, mount,
};
