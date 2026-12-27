// A trip is a few rounds of one game, then one piece of memory comes back.
import { svg } from './art.js';
import { button, draw, h, nearest, nudge, pic } from './engine/dom.js';
import { burst, setCalm } from './engine/fx.js';
import { gameOf, isBaby, isCalm, pickItems, pieces, PIECES, TODDLER, totalPieces } from './engine/keeper.js';
import { seeded } from './engine/random.js';
import { GAMES, PLAYS } from './games/index.js';
import { limit, rest, sit } from './rest.js';
import * as scenes from './scenes.js';
import { page } from './scenes.js';
import { STORY } from './story.js';
import { adventure, bloom, freshSeed, mix, STOPS, wave } from './today.js';

const WAIT = [[3, 7, 12], [12, 24, 38], [20, 40, 60]]; // seconds of quiet before each hint: level 0, small, older
const SETTLE = 1500; // an ending ignores taps this long, so a hand still playing does not leave it
// Praise names what the child just did, in five words at most.
export const PRAISE = {
  shells: 'Pairs found!', frogs: 'You sang it back!', fireflies: 'Lights followed!', magpie: 'You found it!',
  bridge: 'Bridge built!', crab: 'Crab is there!', bottles: 'Word filled!', moth: 'Wings matched!',
  park: 'Pip is parked!', wash: 'Pip is clean!', wheels: 'Wheels are on!', flag: 'Flags are up!',
  basket: 'Basket is full!', picnic: 'Picnic picked!', same: 'Partners matched!', roll: 'They rolled down!',
  steps: 'Up to the treehouse!', drop: 'Down it came!', ramp: 'Down it rolled!', pond: 'Splash!',
  seesaw: 'Up and down!', push: 'Pip got there!', paint: 'Lovely puddles!',
};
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

// Rounds seen lately, per game, kept for this tab so a reload does not bring them straight back.
const LATELY = 12;
const TRIES = 8;
const SEEN = 'whale:lately';
function loadLately() {
  try { return new Map(JSON.parse(sessionStorage.getItem(SEEN))); } catch { return new Map(); }
}
let lately = null;
function remember(id, print) {
  lately.set(id, [...(lately.get(id) ?? []), print].slice(-LATELY));
  try { sessionStorage.setItem(SEEN, JSON.stringify([...lately])); } catch { /* no storage: memory only */ }
}
const played = []; // games finished lately, oldest first

// A round the game itself can vouch for, not seen lately. After eight tries it moves a level over, and
// failing that takes the one seen longest ago, so the same seed always gives the same answer.
export function compose(game, level, seed, pickWith, old) {
  const sound = (puzzle, lv) => { try { return game.verify?.(puzzle, lv) !== false; } catch { return false; } };
  let stale = null;
  for (const [k, lv] of [level, level > 0 ? level - 1 : level + 1].entries()) {
    for (let i = 0; i < TRIES; i++) {
      const rng = seeded(i || k ? mix(seed, k * TRIES + i) : seed);
      let puzzle;
      try { puzzle = game.make(lv, rng, pickWith(rng)); } catch { continue; }
      if (!sound(puzzle, lv)) continue;
      const made = { puzzle, print: JSON.stringify(puzzle), level: lv, rng };
      const at = old.lastIndexOf(made.print);
      if (at < 0) return made;
      if (!stale || at < stale.at) stale = { ...made, at };
    }
  }
  if (stale) return stale;
  const rng = seeded(seed);
  const puzzle = game.make(level, rng, pickWith(rng));
  return { puzzle, print: JSON.stringify(puzzle), level, rng };
}

// Where a guide() return value points: { ends: [element] or [from, to], answer }.
export function aim(what) {
  if (!what) return { ends: [], answer: false };
  if (what.el) return { ends: aim(what.el).ends, answer: Boolean(what.answer) };
  return { ends: (Array.isArray(what) ? what.slice(0, 2) : [what]).filter(el => el?.getBoundingClientRect), answer: false };
}

// The ghost paw travels to the thing (or carries from one to the other), taps once and leaves.
// It only shows; it never touches the game. Returns the way to send it off early.
function ghostPaw(scope, [from, to]) {
  const paw = h('span', { class: 'ghost-paw', 'aria-hidden': 'true' }, pic('paw'));
  const style = { position: 'fixed', left: '0', top: '0', width: '64px', height: '64px', 'pointer-events': 'none', 'z-index': '40' };
  for (const [k, v] of Object.entries(style)) paw.style.setProperty(k, v);
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - 24, r.top + r.height / 2 - 12]; };
  const at = ([x, y], size = 1) => ({ transform: `translate(${x}px, ${y}px) scale(${size})` });
  const a = mid(from), b = to ? mid(to) : null;
  const start = [a[0] + 40, Math.min(innerHeight - 70, a[1] + 140)];
  const gone = () => paw.remove();
  document.body.append(paw);
  scope.add(gone);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !paw.animate) {
    // Still pictures, slowly: the paw on the thing, then where it goes.
    paw.style.setProperty('transform', at(a).transform);
    if (b) scope.after(1000, () => paw.style.setProperty('transform', at(b).transform));
    scope.after(b ? 2200 : 1400, gone);
    return gone;
  }
  const frames = b
    ? [{ ...at(start), opacity: 0, offset: 0 }, { ...at(a), opacity: 1, offset: 0.25 }, { ...at(a, 0.82), opacity: 1, offset: 0.4 },
      { ...at(b, 0.82), opacity: 1, offset: 0.75 }, { ...at(b), opacity: 1, offset: 0.85 }, { ...at(b), opacity: 0, offset: 1 }]
    : [{ ...at(start), opacity: 0, offset: 0 }, { ...at(a), opacity: 1, offset: 0.45 }, { ...at(a, 0.78), opacity: 1, offset: 0.6 },
      { ...at(a), opacity: 1, offset: 0.75 }, { ...at(a), opacity: 0, offset: 1 }];
  const run = paw.animate(frames, { duration: b ? 2800 : 2100, easing: 'ease-in-out', fill: 'forwards' });
  run.onfinish = gone;
  return gone;
}

// stop: the place in today's adventure, or null in free play.
export function trip(view, scope, app, game, stop = null) {
  const { store, audio } = app;
  const { id } = game;
  const story = STORY[id];
  // The youngest get shorter trips, earlier help and a proper end to the sitting.
  const baby = app.level === 0 || isBaby(store.state.size);
  const ROUNDS = game.free ? 1 : baby ? 3 : 4;
  audio.use(game.voice ?? game.family ?? id);
  setCalm(isCalm(store.settings, baby ? 'two' : store.state.size));
  scope.add(() => audio.use());
  const test = app.level != null; // test hook: play at a set level, record nothing
  const log = ev => { if (!test) store.log({ ...ev, t: Date.now() }); };
  // The same day gives the same adventure; free play starts somewhere new each time.
  const fixed = app.seed != null || stop != null;
  const base = app.seed ?? (stop ? mix(stop.day, stop.n) : freshSeed());
  const seen = [];
  let smooth = 0; // rounds in a row without a slip or help
  const first = !gameOf(store.state, id).trips;
  lately ??= loadLately();
  view.classList.add('trip-view');
  if (baby) view.classList.add('baby');
  view.style.setProperty('--paper', `var(--p-${game.paper ?? id})`);
  view.classList.toggle('dark', id === 'fireflies');
  app.title(game.title);

  let said = '', tells = 0;
  const bubble = h('p', { class: 'bubble-text', 'aria-live': 'polite' });
  const tell = (text, { say = true } = {}) => {
    said = text;
    tells++;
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
  const wrap = h('div', { class: 'stage-wrap' }, stage, cheer);
  if (game.family && scenes.backdrop) {
    const holder = h('div');
    try { holder.innerHTML = scenes.backdrop(game.family, seeded(mix(base, 99))); } catch (e) { console.warn(e); } // scenery never stops play
    if (holder.firstElementChild) wrap.prepend(holder.firstElementChild);
  }
  view.append(
    h('header', { class: 'topbar trip-bar' },
      app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')),
      h('h1', { tabindex: '-1', class: 'trip-title' }, game.title),
      game.free ? null : dots, baby || store.settings.lockSound ? null : app.soundButton(scope), again),
    h('div', { class: 'bubble' }, pic('puffin', 'pim'), bubble),
    wrap);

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
  const outcome = () => ({
    k: 'round', g: id, s: reach ? Math.min(slips, 1) : slips, ...(helped && { h: 1 }), ...(game.top != null && { top: game.top }),
  });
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
    const tiny = app.level == null && store.state.size === 'two'; // two stays at the gentlest level
    const own = Math.min(app.level ?? (tiny ? 0 : gameOf(store.state, id).level), game.top ?? 10);
    // The last round is the easy one, so every trip ends on a round that goes well.
    const wanted = app.level == null && !tiny
      ? wave({ own, n, rounds: ROUNDS, smooth, top: game.top ?? 10, baby, floor: baby && TODDLER.has(id) ? 0 : 1 }) : own;
    // Rounds are made as they are played.
    let at = mix(base, n);
    const pickWith = from => (pool, count, prefix) => pickItems(store.state, pool, count, `${prefix}:`, from, Date.now());
    const { puzzle, print, level, rng } = compose(game, wanted, at, pickWith, fixed ? seen : [...seen, ...(lately.get(id) ?? [])]);
    reach = level > own;
    seen.push(print);
    remember(id, print);
    const sc = roundScope;
    let waits = null, show = null, pawed = false, sendOff = null;
    const pointAt = step => {
      const what = aim(show(Math.min(step, 3)));
      if (step > 1 || what.answer) helped = true;
      return what.ends;
    };
    const hint = step => {
      if (!show || won || sc.dead || step < 1) return;
      pointAt(step);
    };
    const demo = () => {
      if (!show || won || sc.dead) return;
      pawed = true;
      let ends = pointAt(1);
      if (!ends.length) ends = [stage.querySelector('.hint, .hint-still')].filter(Boolean);
      if (ends.length) sendOff = ghostPaw(sc, ends);
    };
    // Only a tap on something that can be used restarts the wait; taps on the background do not.
    const touched = e => {
      sendOff?.();
      again.classList.remove('cue');
      if (e.target.closest?.(`${controls}, [role="button"], [data-drag]`)) guiding?.();
    };
    sc.on(stage, 'pointerdown', touched);
    sc.on(stage, 'keydown', touched);
    // A tap that lands just beside a choice is a tap on it for small fingers: the choice stirs and answers.
    // It is not chosen for the child; games that do choose it mark the click as handled.
    sc.on(stage, 'click', e => {
      if (e.defaultPrevented || !e.isTrusted || e.target.closest?.(`${controls}, [role="button"], [data-drag]`)) return;
      const near = nearest(stage, e.clientX, e.clientY);
      if (near) ctx.busy(near);
    });
    const ctx = {
      stage, scope: sc, level, rng, audio, first, baby,
      tell,
      // Every tap gets an answer, even one made while something is still moving.
      busy(el) {
        if (el) nudge(sc, el, 'busy-tap', 300);
        audio.busy();
      },
      slip(el) {
        slips++;
        // The youngest hear what to do again, unless the game has something new to say.
        const before = tells;
        if (baby) sc.after(600, () => { if (tells === before && !won) audio.say(said); });
        audio.soft();
        if (el) nudge(sc, el, 'try-again');
        hint(baby ? slips : slips - 1);
      },
      // Asking for help is good sense, never a mistake.
      helped() { helped = true; },
      // guide(fn) starts the wait for a hint: fn(1) points, fn(2) narrows, fn(3) shows how. guide(null) stops it.
      // fn returns what to touch: an element, [from, to] to carry, or { el, answer: true } if it gives the answer away.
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
        // The youngest are shown the movement every round; others on a first go or with no voice.
        if (!pawed && (baby || (n === 0 && (first || !audio.canSay)))) waits.after(400, demo);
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
        const praise = PRAISE[id] ?? 'You did it!';
        const line = slips && !baby ? `${praise} You kept going.` : praise;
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
    const now = Date.now();
    const size = store.state.size;
    const max = limit(store.settings, size);
    const tired = !test && max > 0 && sit(player, id, now) >= max;
    if (tired) rest(player, now);
    // An adventure ends after its last stop: nothing new starts from there with one tap.
    played.push(id);
    const ahead = stop && stop.n + 1 < STOPS;
    const next = stop
      ? ahead && adventure(stop.day, baby ? 'two' : size, GAMES, PLAYS)[stop.n + 1]
      : bloom(id, baby ? 'two' : size, GAMES, PLAYS, played.slice(-4), seeded(freshSeed()));
    const heading = h('h1', { tabindex: '-1' }, tired ? 'Oona is sleepy' : stop && !ahead ? 'All done for today'
      : !story ? 'You did it together' : fresh ? 'A memory came back' : 'You visited again');

    let settled = false;
    const choice = (cls, picture, words, fn) =>
      button(scope, { class: `btn pic-btn ${cls}` }, () => { if (settled) fn(); }, picture, h('span', {}, words));
    const row = h('div', { class: 'row settling' }, tired
      ? choice('primary night', pic('moon'), 'Night night', () => app.go('#/rest'))
      : [
        choice('primary', pic('home'), 'Back to the island', () => app.go('#/')),
        next && choice('quiet next-game', icon(next), `Next: ${next.title}`,
          () => app.go(ahead ? `#/today/${stop.n + 1}` : `#/play/${next.id}`)),
        choice('quiet', pic('replay'), 'Play again', () => app.render()),
        story && total === app.games.length * PIECES && button(scope, { class: 'btn quiet' }, () => { if (settled) app.go('#/book'); }, 'See the whole story'),
      ].filter(Boolean));
    scope.after(SETTLE, () => { settled = true; row.classList.remove('settling'); });

    const prompt = baby ? '' : `Tell someone: ${THINK[id] ?? game.ask}`;
    view.classList.add('done', 'night');
    view.classList.remove('dark');
    view.replaceChildren(h('section', { class: 'ending' },
      heading, art,
      h('p', { class: 'memory-line' }, line),
      prompt ? h('p', { class: 'think' }, prompt) : null,
      row));
    heading.focus({ preventScroll: true });
    // Oona hums once, then everything is still.
    audio.whale();
    const choices = tired ? 'Night night.' : next ? 'Home, next game, or again.' : 'Home, or again.';
    scope.after(1200, () => audio.say([line, prompt, choices].filter(Boolean).join(' ')));
  }

  // A game's own stylesheet comes first, so its first round is never shown bare.
  const start = () => { if (!scope.dead) round(resume()); };
  const sheet = app.css?.(game);
  if (sheet?.then) sheet.then(start, start);
  else start();
}
