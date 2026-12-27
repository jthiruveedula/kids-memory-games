// A trip is a few rounds of one game, then one piece of memory comes back.
import { svg } from './art.js';
import { button, draw, h, hold, nudge, pic } from './engine/dom.js';
import { burst } from './engine/fx.js';
import { gameOf, isBaby, pickItems, pieces, PIECES, TODDLER, totalPieces } from './engine/keeper.js';
import { one, seeded } from './engine/random.js';
import { GAMES, PLAYS } from './games/index.js';
import { page } from './scenes.js';
import { STORY } from './story.js';
import { adventure, bloom, freshSeed, mix, STOPS, wave } from './today.js';

const SITTING = 3; // trips before the youngest are offered a rest
const WAIT = [[8, 16, 26], [12, 24, 38], [20, 40, 60]]; // seconds of quiet before each hint
const BREAK_EVERY = 4;
const CLEAN = ['You looked carefully. That worked.', 'You took your time, and it paid off.', 'You held it in your mind. Nice work.', 'Good plan, and you stuck with it.'];
const TRIED = ['You kept going until it fit.', 'You tried another way. That is how it is done.', 'Tricky one, and you did not give up.', 'Every try taught you something.'];
const THINK = {
  shells: 'How did you find the pairs?',
  frogs: 'How did you remember the song?',
  fireflies: 'Which way did the lights go?',
  magpie: 'How did you know what was gone?',
  bridge: 'Which numbers did you add?',
  crab: 'How did you plan the walk?',
  bottles: 'How did you remember the word?',
  moth: 'How did you match the wings?',
};

const ICON = { shells: 'shell', frogs: 'frog', fireflies: 'firefly', magpie: 'magpie', bridge: 'apple', crab: 'crab', bottles: 'bottle', moth: 'moth' };
const icon = g => (g.art ? draw(g.art(), 'next-art') : pic(ICON[g.id], 'next-art'));

// How many trips this sitting, for the youngest. Kept per tab.
const SAT = 'whale:sat';
function sittings() {
  try { return Number(sessionStorage.getItem(SAT)) || 0; } catch { return 0; }
}
function sit(n = sittings() + 1) {
  try { sessionStorage.setItem(SAT, String(n)); } catch { /* no storage: no limit */ }
  return n;
}

// Rounds seen lately, per game, so free play does not hand out the same one again.
const lately = new Map();
const LATELY = 12;
const TRIES = 8;
const played = []; // games finished lately, oldest first

// stop: the place in today's adventure, or null in free play.
export function trip(view, scope, app, game, stop = null) {
  const { store, audio } = app;
  const { id } = game;
  const story = STORY[id];
  // The youngest get shorter trips, earlier help and a proper end to the sitting.
  const baby = app.level === 0 || isBaby(store.state.size);
  const ROUNDS = game.free ? 1 : baby ? 3 : 4;
  audio.use(game.voice ?? id);
  scope.add(() => audio.use());
  const test = app.level != null; // test hook: play at a set level, record nothing
  const log = ev => { if (!test) store.log({ ...ev, t: Date.now() }); };
  // The same day gives the same adventure; free play starts somewhere new each time.
  const fixed = app.seed != null || stop != null;
  const base = app.seed ?? (stop ? mix(stop.day, stop.n) : freshSeed());
  const seen = [];
  let smooth = 0; // rounds in a row without a slip or help
  const first = !gameOf(store.state, id).trips;
  view.classList.add('trip-view');
  if (baby) view.classList.add('baby');
  view.style.setProperty('--paper', `var(--p-${game.paper ?? id})`);
  view.classList.toggle('dark', id === 'fireflies');
  app.title(game.title);

  let said = '';
  const bubble = h('p', { class: 'bubble-text', 'aria-live': 'polite' });
  const tell = (text, { say = true } = {}) => {
    said = text;
    bubble.textContent = text;
    if (say) audio.say(text);
  };
  const dots = h('ol', { class: 'rounds' }, Array.from({ length: ROUNDS }, () => h('li', { class: 'round-pip' })));
  const paintDots = at => {
    dots.setAttribute('aria-label', `Round ${Math.min(at + 1, ROUNDS)} of ${ROUNDS}`);
    [...dots.children].forEach((li, i) => {
      li.className = `round-pip${i < at ? ' done' : i === at ? ' now' : ''}`;
    });
  };
  const again = app.iconButton(scope, 'replay', 'Say the instruction again', () => {
    again.classList.remove('cue');
    guiding?.();
    bubble.textContent = '';
    scope.after(30, () => { bubble.textContent = said; audio.say(said); });
  }, 'listen');
  // A child who cannot read yet needs to see which button talks.
  again.classList.toggle('cue', first && audio.canSay);
  const stage = h('div', { class: 'stage', tabindex: '-1' });
  const cheer = h('p', { class: 'cheer', role: 'status' });
  view.append(
    h('header', { class: 'topbar trip-bar' },
      app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')),
      h('h1', { tabindex: '-1', class: 'trip-title' }, game.title),
      game.free ? null : dots, app.soundButton(scope), again),
    h('div', { class: 'bubble' }, pic('puffin', 'pim'), bubble),
    h('div', { class: 'stage-wrap' }, stage, cheer));

  // The place in the trip is kept per tab, so two tabs never overwrite each other.
  const resumeKey = `whale:trip:${store.current}:${stop ? `${stop.day}:${stop.n}:` : ''}${id}`;
  const player = store.current;
  const keep = n => {
    if (test) return;
    try {
      if (n > 0 && n < ROUNDS) sessionStorage.setItem(resumeKey, String(n));
      else sessionStorage.removeItem(resumeKey);
    } catch { /* no storage: the trip just starts again */ }
  };
  const resume = () => {
    if (test) return 0;
    try {
      const n = Number(sessionStorage.getItem(resumeKey));
      return Number.isInteger(n) && n > 0 && n < ROUNDS ? n : 0;
    } catch { return 0; }
  };
  // Leaving mid-round still counts the slips, so a hard round can step down. A round that reached higher never does.
  let slips = 0, won = false, helped = false, reach = false;
  let guiding = null; // restarts the wait before the next hint
  const outcome = () => ({ k: 'round', g: id, s: reach ? Math.min(slips, 1) : slips, ...(helped && { h: 1 }) });
  const leave = () => {
    if (won || !slips || store.current !== player) return;
    log(outcome());
    slips = 0;
  };
  scope.add(leave);
  scope.on(window, 'pagehide', leave);
  scope.on(document, 'keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) app.go('#/'); });

  const controls = 'button:not(:disabled), input:not(:disabled), [tabindex="0"]';
  // Games may unlock their buttons only after showing something, so wait for one.
  function focusFirst(sc) {
    const first = stage.querySelector(controls);
    if (first) return first.focus({ preventScroll: true });
    stage.focus({ preventScroll: true });
    const watch = new MutationObserver(() => {
      const el = stage.querySelector(controls);
      if (!el) return;
      watch.disconnect();
      if (document.activeElement === stage) el.focus({ preventScroll: true });
    });
    watch.observe(stage, { subtree: true, childList: true, attributes: true });
    sc.add(() => watch.disconnect());
  }

  let roundScope = null;
  function round(n) {
    roundScope?.dispose();
    // A finished round can leave focus on a control that is now disabled or gone.
    const hadFocus = stage.contains(document.activeElement) || (n > 0 && won && document.activeElement === document.body);
    roundScope = scope.child();
    stage.replaceChildren();
    cheer.textContent = '';
    cheer.classList.remove('show');
    paintDots(n);
    slips = 0;
    won = false;
    helped = false;
    guiding = null;
    const own = Math.min(app.level ?? gameOf(store.state, id).level, game.top ?? 10);
    // The last round is the easy one, so every trip ends on a round that goes well.
    const level = app.level == null
      ? wave({ own, n, rounds: ROUNDS, smooth, top: game.top ?? 10, baby, floor: baby && TODDLER.has(id) ? 0 : 1 }) : own;
    reach = level > own;
    let rng = seeded(mix(base, n));
    const pick = (pool, count, prefix) => pickItems(store.state, pool, count, `${prefix}:`, rng, Date.now());
    const sc = roundScope;
    let waits = null, show = null;
    const hint = step => {
      if (!show || won || sc.dead || step < 1) return;
      if (step > 1) helped = true;
      show(Math.min(step, 3));
    };
    sc.on(stage, 'pointerdown', () => { again.classList.remove('cue'); guiding?.(); });
    sc.on(stage, 'keydown', () => guiding?.());
    // Rounds are made as they are played. One that looks like a recent round is made again.
    let puzzle, print;
    const old = fixed ? seen : [...seen, ...(lately.get(id) ?? [])];
    for (let i = 0; i < TRIES; i++) {
      if (i) rng = seeded(mix(base, n + i * 101));
      puzzle = game.make(level, rng, pick);
      print = JSON.stringify(puzzle);
      if (!old.includes(print)) break;
    }
    seen.push(print);
    lately.set(id, [...(lately.get(id) ?? []), print].slice(-LATELY));
    const ctx = {
      stage, scope: sc, level, rng, audio, first, baby,
      tell,
      slip(el) {
        slips++;
        audio.soft();
        if (el) nudge(sc, el, 'try-again');
        hint(baby ? slips : slips - 1);
      },
      // Asking for help is good sense, never a mistake.
      helped() { helped = true; },
      // guide(fn) starts the wait for a hint: fn(1) points, fn(2) narrows, fn(3) shows how. guide(null) stops it.
      guide(fn) {
        guiding = null;
        waits?.dispose();
        waits = null;
        show = fn;
        if (!fn) return;
        guiding = () => {
          waits?.dispose();
          waits = sc.child();
          (WAIT[level === 0 ? 0 : baby ? 1 : 2]).forEach((s, i) => waits.after(s * 1000, () => {
            again.classList.add('cue');
            hint(i + 1);
          }));
        };
        guiding();
        // No voice, or a very first go: show where to touch straight away.
        if (n === 0 && (first || !audio.canSay)) waits.after(1200, () => hint(audio.canSay ? 1 : 3));
      },
      good(el) { audio.good(); if (el) burst(el, 10); },
      mark(i, ok) { log({ k: 'item', i, ok: !!ok }); },
      win(el) {
        if (won || sc.dead) return;
        won = true;
        waits?.dispose();
        again.classList.remove('cue');
        log(outcome());
        smooth = slips || helped ? 0 : smooth + 1;
        const last = n + 1 === ROUNDS;
        const before = pieces(store.state, id);
        // Saved at once, not after the cheer: a child who leaves early keeps the memory they earned.
        keep(last ? 0 : n + 1);
        if (last) log({ k: 'trip', g: id });
        audio.win();
        burst(el ?? stage, 30);
        paintDots(n + 1);
        const line = one(rng, slips && !baby ? TRIED : CLEAN);
        cheer.textContent = line;
        cheer.classList.add('show');
        audio.say(line);
        // A tap skips the wait, but not the tap that won.
        let gone = false;
        const on = () => {
          if (gone) return;
          gone = true;
          if (last) finish(before); else round(n + 1);
        };
        sc.after(2000, on);
        sc.after(700, () => sc.on(view.querySelector('.stage-wrap'), 'click', on));
      },
    };
    game.mount(ctx, puzzle);
    if (hadFocus) focusFirst(sc);
  }

  function finish(before) {
    roundScope?.dispose();
    app.trips++;
    const n = test ? Math.max(1, before) : pieces(store.state, id);
    const fresh = n > before || test;
    const line = !story ? game.close : fresh ? STORY[id].lines[n - 1] : 'This memory is already whole. Thank you for looking after it.';
    const total = totalPieces(store.state, app.games.map(g => g.id));
    const art = draw(story ? page(id, n) : game.scene(), 'memory-art');
    art.removeAttribute('aria-hidden');
    if (fresh) art.querySelector(`.piece-${n}`)?.classList.add('is-new');
    const tired = baby && sit() >= SITTING;
    // There is always a next game: the next stop today, or another one to try.
    played.push(id);
    const size = baby ? 'two' : store.state.size;
    const ahead = stop && stop.n + 1 < STOPS;
    const next = ahead ? adventure(stop.day, size, GAMES, PLAYS)[stop.n + 1]
      : bloom(id, size, GAMES, PLAYS, played.slice(-4), seeded(freshSeed()));
    const onward = (cls, words) => button(scope, { class: `btn ${cls}` }, () => {
      if (tired) sit(0);
      app.go(ahead ? `#/today/${stop.n + 1}` : `#/play/${next.id}`);
    }, icon(next), h('span', {}, words));
    const heading = h('h1', { tabindex: '-1' }, tired ? 'Oona is sleepy' : !story ? 'You did it together' : fresh ? 'A memory came back' : 'You visited again');

    const rest = !baby && app.trips % BREAK_EVERY === 0 && h('div', { class: 'rest' },
      h('p', {}, 'Pim says: that was lots of thinking. Time for a stretch or a drink?'),
      button(scope, { class: 'btn quiet' }, () => rest.remove(), 'Okay'));

    const prompt = `Tell someone: ${THINK[id] ?? game.ask}`;
    view.classList.add('done', 'night');
    view.classList.remove('dark');
    view.replaceChildren(h('section', { class: 'ending' },
      heading, art,
      h('p', { class: 'memory-line' }, line),
      h('p', { class: 'think' }, prompt),
      rest,
      h('div', { class: 'row' },
        tired ? button(scope, { class: 'btn' }, () => app.go(''), 'Night night') : onward('next-game', `Next: ${next.title}`),
        tired ? onward('quiet next-game', 'Play some more') : button(scope, { class: 'btn quiet' }, () => app.render(), 'Play again'),
        button(scope, { class: 'btn quiet' }, () => app.go('#/'), 'Back to the island'),
        story && total === app.games.length * PIECES && button(scope, { class: 'btn quiet' }, () => app.go('#/book'), 'See the whole story'))));
    heading.focus({ preventScroll: true });
    // Oona hums once, then everything is still.
    audio.whale();
    scope.after(1200, () => audio.say(`${line} ${prompt}`));
  }

  round(resume());
}
