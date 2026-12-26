import { svg } from '../art.js';
import { h, draw, button, fit } from '../engine/dom.js';
import { at, int, one } from '../engine/random.js';

const FROGS = [3, 3, 3, 4, 4, 5, 4, 5, 5, 6];
// One more note per level. Backwards starts shorter, then grows again.
const LENGTH = [2, 3, 3, 4, 5, 6, 4, 5, 6, 7];
const BACKWARDS_FROM = 7;
const NAMES = ['frog1', 'frog2', 'frog3', 'frog4', 'frog5', 'frog6'];

function make(level, rng) {
  const frogs = NAMES.slice(0, at(FROGS, level));
  const all = frogs.map((_, i) => i);
  const seq = [];
  for (let i = 0; i < at(LENGTH, level); i++) {
    // Little ones never get the same frog twice running; older ones never three times.
    const last = seq[i - 1];
    const banned = level <= 4 || last === seq[i - 2] ? last : undefined;
    seq.push(one(rng, all.filter(f => f !== banned)));
  }
  if (seq.every(f => f === seq[0])) seq[int(rng, 1, seq.length - 1)] = (seq[0] + 1) % frogs.length;
  return { frogs, seq, backwards: level >= BACKWARDS_FROM };
}

const answer = p => p.backwards ? [...p.seq].reverse() : p.seq;

function verify(puzzle, level) {
  const fail = why => { throw new Error(`frogs: ${why}`); };
  const { frogs, seq, backwards } = puzzle;
  if (frogs?.length !== at(FROGS, level)) fail('wrong number of frogs');
  if (new Set(frogs).size !== frogs.length || !frogs.every(f => NAMES.includes(f))) fail('unknown or repeated frog');
  if (seq?.length !== at(LENGTH, level)) fail('wrong song length');
  if (!seq.every(i => Number.isInteger(i) && i >= 0 && i < frogs.length)) fail('the song names a missing frog');
  if (new Set(seq).size < 2) fail('the song needs at least two frogs');
  if (backwards !== level >= BACKWARDS_FROM) fail('wrong direction for this level');
  return true;
}

const NOTE = '<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
  + '<circle class="f-foam s-ink" stroke-width="5" cx="50" cy="50" r="46"/>'
  + '<path class="s-ink" stroke-width="7" stroke-linecap="round" fill="none" d="M46 68V24l24 8"/>'
  + '<ellipse class="f-ink" cx="36" cy="68" rx="13" ry="10"/></svg>';

function mount(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { frogs, seq, backwards } = puzzle;
  const want = answer(puzzle);
  let step = 0, slips = 0, singing = true, done = false, song = scope.child();
  let lastFrog = -1, lastAt = 0;

  const signPic = h('span', { class: 'frogs-sign-pic' });
  const signText = h('span', {});
  const sign = h('p', { class: 'frogs-sign' }, signPic, signText);
  // One dot per note. It fills left to right, or right to left when singing backwards.
  const dots = seq.map(() => h('span', { class: 'frogs-dot' }));
  const trail = h('div', { class: `frogs-trail${backwards ? ' is-back' : ''}`, role: 'img' },
    backwards && draw(svg('left'), 'frogs-arrow'),
    h('span', { class: 'frogs-dots' }, dots),
    !backwards && draw(svg('right'), 'frogs-arrow'));
  const again = button(scope, { class: 'btn quiet frogs-again' }, () => {
    if (singing || done) { bounce(sign); audio.tap(); return; }
    sing(300);
  }, draw(svg('replay'), 'frogs-again-pic'), h('span', {}, 'Hear it again'));

  // The board is measured; the lilies inside it wrap to the columns that fit chose.
  const board = h('div', { class: 'frogs-board' });
  const lilies = h('div', { class: 'frogs-lilies' });
  const pads = frogs.map((name, i) => button(scope, {
    class: `frogs-pad is-${name}`, 'aria-label': `Frog ${i + 1} of ${frogs.length}`,
  }, () => tap(i),
    h('span', { class: 'frogs-lily' }),
    h('span', { class: 'frogs-body' }, draw(svg(name), 'frogs-art')),
    draw(NOTE, 'frogs-note'),
    h('span', { class: 'frogs-paw' }, draw(svg('paw')))));
  const root = h('div', { class: 'g g-frogs' },
    h('div', { class: 'frogs-top' }, sign, trail), board, again);

  // Restart a one-shot class even when the same thing is tapped very fast.
  const timers = new Map();
  function bounce(el, cls = 'is-on', ms = 480) {
    timers.get(el)?.();
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    timers.set(el, scope.after(ms, () => el.classList.remove(cls)));
  }
  const croak = i => {
    audio.note(NAMES.indexOf(frogs[i]), 0.45);
    bounce(pads[i]);
  };

  function turn(isSinging) {
    singing = isSinging;
    root.classList.toggle('is-singing', singing);
    signPic.replaceChildren(draw(svg(singing ? 'eye' : 'paw')));
    signText.textContent = singing ? (backwards ? 'Listen, then backwards' : 'Listen and look') : backwards ? 'Your turn: backwards' : 'Your turn';
    for (const el of [...pads, again]) el.setAttribute('aria-disabled', String(singing));
  }

  function progress() {
    dots.forEach((d, i) => {
      // k is how many taps fill this dot.
      const k = backwards ? dots.length - 1 - i : i;
      const filled = k < step;
      d.classList.toggle('is-filled', filled);
      d.classList.toggle('is-next', !singing && k === step);
      d.replaceChildren(...(filled ? [draw(svg(frogs[want[k]]))] : []));
    });
    trail.setAttribute('aria-label', `${backwards ? 'Backwards' : 'Same order'}: ${step} of ${seq.length} frogs`);
    pads.forEach((p, i) => p.classList.toggle('is-hint', !singing && !done && slips >= 2 && want[step] === i));
  }

  async function sing(lead) {
    song.dispose();
    song = scope.child();
    const mine = song;
    step = 0;
    lastFrog = -1;
    turn(true);
    progress();
    await mine.wait(lead);
    for (let i = 0; i < seq.length; i++) {
      dots[i].classList.add('is-heard');
      croak(seq[i]);
      await mine.wait(720);
    }
    dots.forEach(d => d.classList.remove('is-heard'));
    turn(false);
    progress();
    ctx.tell(slips >= 2 ? 'Tap the frog with the paw.'
      : backwards ? 'Your turn. Last frog first!' : 'Your turn. Sing it back!');
  }

  function tap(i) {
    if (done) { croak(i); return; }
    if (singing) { bounce(sign); bounce(pads[i], 'is-shy'); return; }
    croak(i);
    // Small fingers often tap twice. A quick repeat that does not fit is not an answer.
    const now = performance.now();
    const repeat = i === lastFrog && now - lastAt < 600;
    lastFrog = i;
    lastAt = now;
    if (i !== want[step]) {
      if (repeat) return;
      slips++;
      ctx.slip(pads[i]);
      turn(true);
      progress();
      ctx.tell('Listen to the song once more.');
      song.dispose();
      song = scope.child();
      song.after(900, () => sing(500));
      return;
    }
    step++;
    progress();
    if (step === want.length) finish();
  }

  function finish() {
    done = true;
    turn(false);
    progress();
    signText.textContent = 'What a choir!';
    ctx.good(trail);
    ctx.tell('You sang the whole song!');
    pads.forEach((_, i) => scope.after(600 + i * 130, () => croak(i)));
    scope.after(600 + pads.length * 130 + 600, () => ctx.win(board));
  }

  board.append(lilies);
  lilies.append(...pads);
  ctx.stage.append(root);
  fit(scope, board, { n: pads.length, gap: 10, max: 180 });
  turn(true);
  progress();
  const newTrick = ctx.level === BACKWARDS_FROM;
  ctx.tell(backwards
    ? (newTrick ? 'New trick! Sing it backwards: last frog first.' : 'Sing it backwards: last frog first.')
    : ctx.first ? 'Watch the frogs sing. Then tap them the same way.' : 'Watch, then sing it back.');
  // Give the spoken sentence room before the first note.
  sing(newTrick ? 4000 : backwards || ctx.first ? 2800 : 1800);
  // The app moves focus to the stage between rounds; hand it on to a real control.
  scope.after(0, () => { if (document.activeElement === ctx.stage) pads[0].focus({ preventScroll: true }); });
}

export default {
  id: 'frogs',
  title: 'Frog Choir',
  place: 'Frog Pond',
  skill: 'Holding a sequence in mind: the song grows longer, and later must be repeated backwards.',
  tip: 'Clap a short pattern for your child to copy, then swap and copy theirs.',
  make,
  verify,
  mount,
};
