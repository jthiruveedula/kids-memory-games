import { svg } from '../art.js';
import { h, draw, button, fit, nudge } from '../engine/dom.js';
import { at, int, one, shuffle } from '../engine/random.js';

const FROGS = [3, 3, 3, 4, 4, 5, 4, 5, 5, 6];
// One more note per level. Backwards starts shorter, then grows again.
const LENGTH = [2, 3, 4, 4, 5, 6, 4, 5, 6, 7];
const BACKWARDS_FROM = 7;
const NAMES = ['frog1', 'frog2', 'frog3', 'frog4', 'frog5', 'frog6'];

// Level 0 is for the youngest: two frogs, two notes.
const frogsFor = level => level === 0 ? 2 : at(FROGS, level);
const lengthFor = level => level === 0 ? 2 : at(LENGTH, level);

function make(level, rng) {
  const chosen = new Set(shuffle(rng, NAMES).slice(0, frogsFor(level)));
  // Any of the six may turn up, always in the same order, so even a two-frog song varies.
  const frogs = NAMES.filter(f => chosen.has(f));
  const all = frogs.map((_, i) => i);
  const seq = [];
  for (let i = 0; i < lengthFor(level); i++) {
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
  if (frogs?.length !== frogsFor(level)) fail('wrong number of frogs');
  if (new Set(frogs).size !== frogs.length || !frogs.every(f => NAMES.includes(f))) fail('unknown or repeated frog');
  if (seq?.length !== lengthFor(level)) fail('wrong song length');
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
  let lastFrog = -1, lastAt = 0, hinted = 0, missed = 0, tapShown = false, opened = false;
  const little = ctx.level === 0;
  // The two youngest levels try again straight away; the song comes back after two misses.
  const gentle = ctx.level <= 1;
  // Every tap gets an answer, even while the frogs are singing. Watching is never skipped.
  const busy = el => {
    if (ctx.busy) return ctx.busy(el);
    audio.tap();
    nudge(scope, el, 'busy-tap', 300);
  };

  const signPic = h('span', { class: 'frogs-sign-pic' });
  const signText = h('span', { class: 'frogs-sign-text' });
  const sign = h('p', { class: 'frogs-sign' }, signPic, signText);
  // One dot per note. It fills left to right, or right to left when singing backwards.
  const dots = seq.map(() => h('span', { class: 'frogs-dot' }));
  const trail = h('div', { class: `frogs-trail${backwards ? ' is-back' : ''}`, role: 'img' },
    backwards && draw(svg('left'), 'frogs-arrow'),
    h('span', { class: 'frogs-dots' }, dots),
    !backwards && !little && draw(svg('right'), 'frogs-arrow'));
  const again = button(scope, { class: 'btn quiet frogs-again' }, () => {
    if (singing || done) { busy(again); return; }
    // Hearing it again is help: progress stays where it is.
    sing(300);
  }, draw(svg('replay'), 'frogs-again-pic'), h('span', { class: 'frogs-again-text' }, 'Hear it again'));

  // The board is measured; the lilies inside it wrap to the columns that fit chose.
  const board = h('div', { class: 'frogs-board' });
  const lilies = h('div', { class: 'frogs-lilies' });
  const pads = frogs.map((name, i) => button(scope, {
    class: `frogs-pad is-${name}`, 'aria-label': `Frog ${i + 1} of ${frogs.length}`,
  }, () => tap(i),
    h('span', { class: 'frogs-lily' }),
    h('span', { class: 'frogs-body' }, draw(svg(name), 'frogs-art'), draw(mouth(name), 'frogs-mouth')),
    draw(NOTE, 'frogs-note'),
    h('span', { class: 'frogs-paw' }, draw(svg('paw')))));
  const root = h('div', { class: `g g-frogs${little ? ' is-little' : ''}${ctx.baby ? ' is-baby' : ''}` },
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
    again.setAttribute('aria-disabled', String(singing));
    // No hints while the frogs are the ones singing.
    ctx.guide(singing || done ? null : hint);
  }

  // 1 shows the tapping gesture (not which frog), 2 offers the song again, 3 shows the next frog.
  function hint(stage) {
    if (singing || done) return;
    hinted = stage;
    tapShown = stage === 1;
    progress();
    if (stage === 1) return pads[0];
    if (stage === 2) return again;
    croak(want[step]);
    ctx.tell('This one comes next.');
    return { el: pads[want[step]], answer: true };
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
    const mine = !singing && !done;
    again.classList.toggle('is-call', mine && hinted === 2);
    pads.forEach((p, i) => {
      const next = want[step] === i;
      // The paw shows how to tap and sits on the same frog whatever the song; the ring names the next one.
      p.classList.toggle('is-hint', mine && tapShown && i === 0);
      p.classList.toggle('is-point', mine && next && (hinted >= 3 || (!gentle && slips >= 2)));
    });
  }

  const yourTurn = () => {
    dots.forEach(d => d.classList.remove('is-heard'));
    turn(false);
    if (little && !opened) tapShown = true;
    opened = true;
    progress();
    ctx.tell(backwards ? 'Your turn. Tap them backwards, last frog first.' : 'Your turn. Tap the frogs in the same order.');
  };

  // Plays the whole song. The frogs already sung back stay sung.
  async function sing(lead) {
    song.dispose();
    song = scope.child();
    const mine = song;
    lastFrog = -1;
    dots.forEach(d => d.classList.remove('is-heard'));
    turn(true);
    progress();
    await mine.wait(lead);
    for (let i = 0; i < seq.length; i++) {
      dots[i].classList.add('is-heard');
      croak(seq[i]);
      await mine.wait(720);
    }
    yourTurn();
  }

  function tap(i) {
    if (done) { croak(i); return; }
    if (singing) { busy(pads[i]); return; }
    croak(i);
    tapShown = false;
    // Small fingers often tap twice. A quick repeat that does not fit is not an answer.
    const now = performance.now();
    const repeat = i === lastFrog && now - lastAt < 600;
    lastFrog = i;
    lastAt = now;
    if (i !== want[step]) {
      if (repeat) return;
      slips++;
      ctx.slip(pads[i]);
      if (gentle && ++missed < 2) {
        progress();
        ctx.tell('Good try. Tap again, or tap Hear it again.');
        return;
      }
      missed = 0;
      turn(true);
      progress();
      ctx.tell('Listen to the song once more.');
      song.dispose();
      song = scope.child();
      song.after(900, () => sing(500));
      return;
    }
    step++;
    hinted = 0;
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
    pads.forEach((_, i) => scope.after(150 + i * 180, () => croak(i)));
    scope.after(1300, () => ctx.win(board));
  }

  board.append(lilies);
  lilies.append(...pads);
  scope.on(board, 'click', e => { if (singing && (e.target === board || e.target === lilies)) busy(sign); });
  ctx.stage.append(root);
  fit(scope, board, { n: pads.length, gap: 10, max: 280 });
  turn(true);
  progress();
  const newTrick = ctx.level === BACKWARDS_FROM;
  ctx.tell(backwards
    ? (newTrick ? 'New trick! Watch, then tap the frogs backwards.' : 'Watch, then tap the frogs backwards.')
    : ctx.first ? 'Watch the frogs sing. Then tap them the same way.' : 'Watch, then tap the frogs in the same order.');
  // Give the spoken sentence room before the first note.
  sing(newTrick ? 4000 : backwards || ctx.first ? 2800 : 1800);
  // The app moves focus to the stage between rounds; hand it on to a real control.
  scope.after(0, () => { if (document.activeElement === ctx.stage) pads[0].focus({ preventScroll: true }); });
}

// An open mouth laid over the smile while a frog sings; each frog's art is scaled, so this is too.
const SHAPE = { frog1: [1, 1], frog2: [0.74, 0.74], frog3: [0.9, 0.9], frog4: [0.82, 1.1], frog5: [1.04, 0.82], frog6: [0.62, 0.62] };
function mouth(name) {
  const [x, y] = SHAPE[name] ?? [1, 1];
  return '<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
    + `<g transform="translate(50 93) scale(${x} ${y}) translate(-50 -93)">`
    + '<path class="f-ink" d="M34 56q16 4 32 0c-2 13-9 18-16 18s-14-5-16-18Z"/><ellipse class="f-pink" cx="50" cy="69" rx="8" ry="4"/></g></svg>';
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
