// A trip is a few rounds of one game, then one piece of memory comes back.
import { svg } from './art.js';
import { button, draw, h, hold, nudge, pic } from './engine/dom.js';
import { burst } from './engine/fx.js';
import { gameOf, isBaby, pickItems, pieces, PIECES, TODDLER, totalPieces } from './engine/keeper.js';
import { one, seeded } from './engine/random.js';
import { page } from './scenes.js';
import { STORY } from './story.js';

const SITTING = 3; // trips before the calm end of a sitting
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

// How many trips this sitting, for the youngest. Kept per tab.
const SAT = 'whale:sat';
function sittings() {
  try { return Number(sessionStorage.getItem(SAT)) || 0; } catch { return 0; }
}
function sit(n = sittings() + 1) {
  try { sessionStorage.setItem(SAT, String(n)); } catch { /* no storage: no limit */ }
  return n;
}

const moreButton = (scope, app) => hold(scope, { class: 'btn quiet' }, 3000, () => { sit(0); app.render(); },
  'Grown-ups: hold for more play');

function goodnight(view, scope, app) {
  app.title('All done for today');
  view.classList.add('trip-view', 'done', 'night');
  view.append(h('section', { class: 'ending' },
    h('h1', { tabindex: '-1' }, 'All done for today'),
    draw(svg('whale'), 'memory-art resting'),
    h('p', { class: 'memory-line' }, 'Oona is sleepy. The games will be here tomorrow.'),
    h('div', { class: 'row' },
      button(scope, { class: 'btn' }, () => app.go(''), 'Night night'),
      moreButton(scope, app))));
  app.audio.whale();
}

export function trip(view, scope, app, game) {
  const { store, audio } = app;
  const { id } = game;
  const story = STORY[id];
  // The youngest get shorter trips, earlier help and a proper end to the sitting.
  const baby = app.level === 0 || isBaby(store.state.size);
  const ROUNDS = game.free ? 1 : baby ? 3 : 4;
  if (baby && sittings() >= SITTING) return goodnight(view, scope, app);
  audio.use(game.voice ?? id);
  scope.add(() => audio.use());
  const test = app.level != null; // test hook: play at a set level, record nothing
  const log = ev => { if (!test) store.log({ ...ev, t: Date.now() }); };
  const rng = seeded(app.seed ?? Date.now());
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
  const resumeKey = `whale:trip:${store.current}:${id}`;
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
  // Leaving mid-round still counts the slips, so a hard round can step down.
  let slips = 0, won = false, helped = false;
  let guiding = null; // restarts the wait before the next hint
  const outcome = () => ({ k: 'round', g: id, s: slips, ...(helped && { h: 1 }) });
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
    const level = app.level == null && ROUNDS > 1 && n + 1 === ROUNDS ? Math.max(Math.min(own, baby && TODDLER.has(id) ? 0 : 1), own - 1) : own;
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
        if (n === 0 && (first || !audio.canSay)) waits.after(1200, () => hint(1));
      },
      good(el) { audio.good(); if (el) burst(el, 10); },
      mark(i, ok) { log({ k: 'item', i, ok: !!ok }); },
      win(el) {
        if (won || sc.dead) return;
        won = true;
        waits?.dispose();
        again.classList.remove('cue');
        log(outcome());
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
        sc.after(2400, () => (last ? finish(before) : round(n + 1)));
      },
    };
    game.mount(ctx, game.make(level, rng, pick));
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
    const done = baby && sit() >= SITTING;
    const heading = h('h1', { tabindex: '-1' }, done ? 'All done for today' : !story ? 'You did it together' : fresh ? 'A memory came back' : 'You visited again');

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
        button(scope, { class: 'btn' }, () => app.go('#/'), 'Back to the island'),
        done ? moreButton(scope, app) : button(scope, { class: 'btn quiet' }, () => app.render(), 'Play again'),
        story && total === app.games.length * PIECES && button(scope, { class: 'btn quiet' }, () => app.go('#/book'), 'See the whole story'))));
    heading.focus({ preventScroll: true });
    audio.win();
    audio.say(`${line} ${prompt}`);
    // Oona hums once, then everything is still.
    scope.after(1600, () => audio.whale());
  }

  round(resume());
}
