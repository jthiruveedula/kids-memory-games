// A trip is one game whose rounds never run out. After each short set one piece of memory comes back,
// and play flows on: into the next set, or in today's adventure to the next place.
import { button, draw, h, nearest, nudge, pic, touch } from './engine/dom.js';
import { goalCard } from './goal.js';
import { forgive, scrolls } from './touch.js';
import { built, pieceFor } from './island-pieces.js';
import { creatureSvg, frame as frameCreature, stageFor } from './creature.js';
import { burst, setCalm } from './engine/fx.js';
import { baseOf, climbs, gameOf, isBaby, isCalm, pickItems, pieces, reachOf, riseOf, score, spanOf } from './engine/keeper.js';
import { seeded } from './engine/random.js';
import { hoard, shellWords } from './hoard.js';
import { limit, rest, sit } from './rest.js';
import * as scenes from './scenes.js';
import { OONA_ONWARD, STORY } from './story.js';
import { beat, bloom, freshSeed, mix, wave } from './today.js';
import { nameOf, painted } from './views/island.js';

const WAIT = [[3, 7, 12], [12, 24, 38], [20, 40, 60]]; // seconds of quiet before each hint: level 0, small, older
const CHEER = 2000, STORY_TIME = 4200; // how long the praise stays, alone and with a line of the story
const MEMORY = 60; // rounds of this visit kept to avoid repeats
// Praise names what the child just did, in five words at most.
export const PRAISE = {
  shells: 'Pairs found!', frogs: 'You sang it back!', fireflies: 'Lights followed!', magpie: 'You found it!',
  bridge: 'Bridge built!', crab: 'Crab is there!', bottles: 'Word filled!', moth: 'Wings matched!',
  park: 'Pip is parked!', wash: 'Pip is clean!', wheels: 'Wheels are on!', flag: 'Flags are up!',
  basket: 'Basket is full!', picnic: 'Picnic picked!', same: 'Partners matched!', roll: 'They rolled down!',
  steps: 'Up to the treehouse!', drop: 'Down it came!', ramp: 'Down it rolled!', pond: 'Splash!',
  seesaw: 'Up and down!', push: 'Pip got there!', paint: 'Lovely puddles!',
  jam: 'The way is clear!', road: 'The road is whole!', race: 'What a race!', bikes: 'What a ride!', parade: 'What a parade!',
  garage: 'All parked!', fix: 'Good as new!', drive: 'You got home!',
  seek: 'You found them!', choir: 'What a song!', habitat: 'What a home!', lanterns: 'Every patch glows!',
  lab: 'Well spotted!', mirrors: 'The stars are all awake!',
  town: 'Lovely driving!', parking: 'Neatly parked!', workshop: 'Car all fixed!', site: 'Job done!',
};
// Where a finished set leaves a game: one higher, as far as the game goes.
export const stepUp = (game, played) => Math.min(game.top ?? 10, played + 1);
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

// A round the game itself can vouch for, not seen lately. After eight tries it moves a level down, never up
// past what an age is offered, and failing that takes the one seen longest ago, so the same seed always gives the same answer.
export function compose(game, level, seed, pickWith, old) {
  const sound = (puzzle, lv) => { try { return game.verify?.(puzzle, lv) !== false; } catch { return false; } };
  let stale = null;
  for (const [k, lv] of (level > 0 ? [level, level - 1] : [level]).entries()) {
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

// The ground a finished set is celebrated on: sea, a little beach and a grass top.
const GROUND = '<svg xmlns="http://www.w3.org/2000/svg" class="art" viewBox="0 0 320 200" focusable="false">'
  + '<ellipse class="f-sea" cx="160" cy="170" rx="160" ry="30"/>'
  + '<path class="s-foam" d="M24 185q14-7 28 0t28 0M236 190q14-7 28 0t28 0" fill="none" stroke-width="4" stroke-linecap="round"/>'
  + '<ellipse class="f-sand" cx="160" cy="161" rx="146" ry="29"/>'
  + '<ellipse class="f-moss" cx="160" cy="151" rx="128" ry="22"/>'
  + '<ellipse class="f-leaf" cx="160" cy="146" rx="128" ry="20"/>'
  + '<path class="s-moss" d="M40 146l3-8 3 8M262 152l3-8 3 8M150 162l3-7 3 7" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
  + '<circle class="f-foam" cx="56" cy="153" r="4"/><circle class="f-sun" cx="56" cy="153" r="1.8"/>'
  + '<circle class="f-pink" cx="275" cy="142" r="4"/><circle class="f-sun" cx="275" cy="142" r="1.8"/></svg>';

// Something a child can see: a picture, a control, words, or a box with a face of its own.
function paints(el) {
  if (/^(button|input|canvas|img|svg)$/i.test(el.tagName)) return true;
  if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return true;
  const s = getComputedStyle(el);
  return s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0;
}

// The spot for a w by h picture that covers the least of what is on the board, the answer above all;
// among equally clear spots, the one nearest `near`, or else a bottom corner. Boxes are { x, y, w, h, weight }.
export function clearSpot(room, size, boxes, edge = 6, near = null) {
  let best = null;
  for (let i = 0; i <= 24; i++) {
    for (let j = 0; j <= 24; j++) {
      const x = edge + Math.max(0, room.w - size.w - 2 * edge) * i / 24;
      const y = edge + Math.max(0, room.h - size.h - 2 * edge) * j / 24;
      let cost = 0;
      for (const b of boxes) {
        cost += b.weight * Math.max(0, Math.min(x + size.w, b.x + b.w) - Math.max(x, b.x))
          * Math.max(0, Math.min(y + size.h, b.y + b.h) - Math.max(y, b.y));
      }
      const far = near ? Math.hypot(x + size.w / 2 - near.x, y + size.h / 2 - near.y)
        : room.h - size.h - y + 0.6 * Math.min(x, room.w - size.w - x);
      if (!best || cost < best.cost || (cost === best.cost && far < best.far)) best = { x, y, cost, far };
    }
  }
  return best;
}

// A friend that starts at `top` and would hang below `foot` gets smaller, down to `least`, then moves up.
// Its shell and shadow reach a little past its own box.
export function tuck(top, size, foot, least = 60) {
  const reach = s => s * 1.04 + 6;
  const fit = Math.min(size, Math.max(least, Math.floor((foot - top - 6) / 1.04)));
  return { size: fit, y: Math.min(top, foot - reach(fit)) };
}

// The cheer sits where the board is empty, so nothing is ever half covered.
function perch(cheer, wrap, stage, answer) {
  const room = wrap.getBoundingClientRect();
  if (!room.width) return;
  const box = (el, weight) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - room.left, y: r.top - room.top, w: r.width, h: r.height, weight };
  };
  const boxes = [];
  for (const el of stage.querySelectorAll('*')) {
    if (el.ownerSVGElement) continue;
    const b = box(el, el.closest('button') ? 4 : 1);
    // A scene that fills the board is its background.
    if (b.w && b.h && b.w * b.h < room.width * room.height / 2 && paints(el)) boxes.push(b);
  }
  // The friend comes to the answer it is cheering, as large as there is room for.
  let near = null;
  if (answer?.getBoundingClientRect && answer !== stage) {
    const b = box(answer, 20);
    boxes.push(b);
    near = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }
  const spot = () => clearSpot({ w: room.width, h: room.height }, { w: cheer.offsetWidth, h: cheer.offsetHeight }, boxes, 12, near);
  cheer.classList.remove('mid', 'small', 'beside');
  cheer.style.removeProperty('width');
  cheer.style.removeProperty('height');
  let at = spot();
  for (const size of ['mid', 'small']) {
    if (!at.cost) break;
    cheer.classList.remove('mid');
    cheer.classList.add(size);
    at = spot();
  }
  // A full board has no room at all: the cheer stands in Oona's place beside the praise instead.
  const oona = at.cost && wrap.parentElement?.querySelector('.bubble > .pim')?.getBoundingClientRect();
  if (oona && oona.width) {
    cheer.classList.add('beside');
    // A bigger friend hangs downwards, clear of the words above, but never off the screen.
    const full = cheer.offsetHeight;
    const { size, y } = tuck(oona.top + Math.max(-8, (oona.height - full) / 2), full, innerHeight);
    cheer.style.setProperty('width', `${size}px`);
    cheer.style.setProperty('height', `${size}px`);
    at = { x: oona.left + (oona.width - size) / 2 - room.left, y: y - room.top };
  }
  cheer.style.setProperty('left', `${at.x}px`);
  cheer.style.setProperty('top', `${at.y}px`);
}

// stop: the place in today's adventure, or null in free play.
export function trip(view, scope, app, game, stop = null) {
  const { store, audio } = app;
  const { id } = game;
  const story = STORY[id];
  // The youngest get shorter sets and earlier help.
  const baby = app.level === 0 || isBaby(store.state.size);
  const ROUNDS = game.free ? 1 : baby ? 3 : 4;
  audio.use(game.voice ?? game.family ?? id);
  setCalm(isCalm(store.settings, baby ? 'two' : store.state.size));
  scope.add(() => audio.use());
  const test = app.level != null; // test hook: play at a set level, record nothing
  const log = ev => { if (!test) store.log({ ...ev, t: Date.now() }); };
  // The same day gives the same adventure; free play starts somewhere new each time.
  const fixed = app.seed != null || stop != null;
  const base = app.seed ?? (stop ? mix(mix(stop.day, stop.n), stop.chapter) : freshSeed());
  const seen = [];
  const first = !gameOf(store.state, id).trips;
  lately ??= loadLately();
  view.classList.add('trip-view');
  if (baby) view.classList.add('baby');
  view.style.setProperty('--paper', `var(--p-${game.paper ?? id})`);
  view.classList.toggle('dark', id === 'fireflies');
  app.title(game.title);

  let said = '', tells = 0, mute = false, demoNow = null;
  const bubble = h('p', { class: 'bubble-text', 'aria-live': 'polite' });
  const tell = (text, { say = true } = {}) => {
    if (mute) return; // a demonstration only points: the goal stays on screen
    said = text;
    tells++;
    bubble.textContent = text;
    if (say) audio.say(text);
  };
  const dots = h('ol', { class: 'rounds' }, Array.from({ length: ROUNDS }, () => h('li', { class: 'round-pip' })));
  // at = rounds finished in this set. The dot being played is lit from the moment its round starts.
  const paintDots = at => {
    dots.setAttribute('aria-label', `Round ${Math.min(at + 1, ROUNDS)} of ${ROUNDS}`);
    [...dots.children].forEach((li, i) => {
      li.className = `round-pip${i < at ? ' done' : i === at ? ' now' : ''}`;
    });
  };
  // The shells so far. A test trip records nothing, so it counts its own.
  let trial = 0;
  const count = () => test ? trial : score(store.state);
  const shells = hoard(count());
  const again = app.iconButton(scope, 'replay', 'Say the instruction again', () => {
    again.classList.remove('cue');
    guiding?.();
    bubble.textContent = '';
    scope.after(30, () => { bubble.textContent = said; audio.say(said, { asked: true }); });
    if (!audio.canSay) demoNow?.();
  }, 'listen');
  // A child who cannot read yet needs to see which button talks.
  again.classList.toggle('cue', first && audio.canSay);
  const stage = h('div', { class: 'stage', tabindex: '-1' });
  const cheer = h('p', { class: 'cheer', role: 'status' });
  const wrap = h('div', { class: 'stage-wrap' }, stage, cheer);
  if (game.family && game.family !== 'wild' && scenes.backdrop) {
    const holder = h('div');
    try { holder.innerHTML = scenes.backdrop(game.family, seeded(mix(base, 99))); } catch (e) { console.warn(e); } // scenery never stops play
    if (holder.firstElementChild) wrap.prepend(holder.firstElementChild);
  }
  // A game opened from All the places goes back there.
  const listed = !stop && app.from === `#/play/${id}`;
  const leave = () => app.go(listed ? '#/places' : '#/');
  view.append(
    h('header', { class: 'topbar trip-bar' },
      app.iconButton(scope, 'back', listed ? 'Back to the places' : 'Back to the island', leave),
      h('h1', { tabindex: '-1', class: 'trip-title' }, game.title),
      game.free ? null : dots, baby || store.settings.lockSound ? null : app.soundButton(scope), again),
    h('div', { class: 'bubble' }, pic('puffin', 'pim'), bubble, shells.el),
    wrap);

  // The place in the trip is kept per tab, so two tabs never overwrite each other.
  const resumeKey = `whale:trip:${store.current}:${stop ? `${stop.day}:${stop.chapter}:${stop.n}:` : ''}${id}`;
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
  let slips = 0, won = false; // slips choose the words of this one cheer and are then forgotten
  let guiding = null; // restarts the wait before the next hint
  scope.on(document, 'keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) leave(); });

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

  // After each set the child chooses: keep going, one level higher, or see another place. Nothing moves until they tap.
  function between(n, played) {
    const rng = seeded(freshSeed());
    app.recent = [...app.recent, id].slice(-6);
    const next = stop ? null : bloom(id, store.state.size, app.games, app.plays, app.recent, rng);
    const { size } = store.state;
    const [lo] = spanOf(size, game);
    const base = baseOf(store.state, game);
    roundScope?.dispose();
    roundScope = scope.child();
    guiding = null;
    cheer.textContent = '';
    cheer.classList.remove('show');
    goal?.remove();
    // The youngest get pictures; the words stay as names for a screen reader.
    const named = (name, props) => baby ? { ...props, 'aria-label': name } : props;
    const more = button(roundScope, named('Keep going', { class: 'btn onward' }), () => round(n + 1), pic('play'), !baby && h('span', { class: 'onward-word' },
      'Keep going', climbs(size, game) && h('span', { class: 'onward-level' }, `Level ${base}`)));
    const easier = climbs(size, game) && played > lo && button(roundScope, named('Easier ones', { class: 'btn quiet' }), () => {
      log({ k: 'step', g: id, v: Math.max(lo, played - 1) });
      round(n + 1);
    }, baby ? pic('down') : 'Easier ones');
    const elsewhere = stop
      ? button(roundScope, named('Next stop', { class: 'btn quiet' }), () => { app.flow = true; app.go('#/'); }, baby ? pic('right') : 'Next stop')
      : next && next.id !== id && button(roundScope, { class: 'go-place', 'aria-label': `Go to ${nameOf(next)}` }, () => app.go(`#/play/${next.id}`),
        painted(next), h('span', { class: 'go-word' }, h('span', {}, nameOf(next))));
    const piece = built(store.state).includes(id) && newPiece();
    // One tableau: the new piece comes to rest on the island while the child's friend, or Oona, looks on.
    const mine = store.profile.nest?.[0];
    let friend = null;
    try {
      if (mine) friend = draw(creatureSvg(mine, { mood: 'proud', stage: stageFor(count()) }), 'ending-friend');
    } catch (e) { console.warn(e); } // a drawing never stops play
    const scene = h('div', { class: 'ending-scene' }, draw(GROUND, 'ending-ground'), piece,
      friend ?? pic('whale', 'ending-friend oona'),
      h('span', { class: 'ending-shells', 'aria-hidden': 'true' }, Array.from({ length: ROUNDS }, () => pic('shell'))));
    stage.replaceChildren(h('div', { class: 'g between' }, h('div', { class: 'ending-room' }, scene), h('div', { class: 'between-on' }, more, easier, elsewhere)));
    if (piece) frame(piece.querySelector('svg'));
    if (mine) frameCreature(friend, 'xMidYMax');
    tell(stop ? 'Shall we keep going, or walk on?' : OONA_ONWARD);
    more.focus({ preventScroll: true });
  }

  let roundScope = null, goal = null;

  // What this game has just added to the island.
  const newPiece = () => h('div', { class: 'new-piece', role: 'img', 'aria-label': 'New on your island' },
    draw(`<svg xmlns="http://www.w3.org/2000/svg">${pieceFor(id).svg}</svg>`));
  // A piece is drawn around its own spot, so the view is fitted to what was drawn.
  function frame(art) {
    const { x, y, width, height } = art.getBBox?.() ?? {};
    if (!width || !height) return;
    art.setAttribute('viewBox', `${x - 4} ${y - 4} ${width + 8} ${height + 8}`);
    art.setAttribute('preserveAspectRatio', 'xMidYMax meet'); // it stands on the ground
  }
  function round(n) {
    roundScope?.dispose();
    // A finished round can leave focus on a control that is now disabled or gone.
    const hadFocus = stage.contains(document.activeElement) || (n > 0 && won && document.activeElement === document.body);
    roundScope = scope.child();
    stage.replaceChildren();
    goal?.remove();
    goal = null;
    demoNow = null;
    cheer.textContent = '';
    cheer.classList.remove('show');
    const k = n % ROUNDS; // place in this set
    paintDots(k);
    slips = 0;
    won = false;
    guiding = null;
    // Rounds are made as they are played.
    const at = mix(base, n);
    // Age sets where a game starts; every finished set starts the next one higher. The youngest stay in gentle waves.
    const wanted = app.level != null ? Math.min(app.level, game.top ?? 10)
      : climbs(store.state.size, game) ? riseOf(baseOf(store.state, game), k, ROUNDS, reachOf(store.state.size, game))
      : wave({ span: spanOf(store.state.size, game), n: k, rounds: ROUNDS, swing: seeded(mix(at, 7))() });
    const pickWith = from => (pool, count, prefix) => pickItems(store.state, pool, count, `${prefix}:`, from, Date.now());
    const { puzzle, print, level, rng } = compose(game, wanted, at, pickWith, fixed ? seen : [...seen, ...(lately.get(id) ?? [])]);
    seen.push(print);
    if (seen.length > MEMORY) seen.shift();
    remember(id, print);
    const sc = roundScope;
    let waits = null, show = null, pawed = false, sendOff = null;
    const pointAt = step => {
      // Only the last step, showing how, may bring its own words.
      mute = step < 3;
      try { return aim(show(Math.min(step, 3))).ends; } finally { mute = false; }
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
    demoNow = () => { sendOff?.(); demo(); };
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
    let brief = '';
    const ctx = {
      stage, scope: sc, level, rng, audio, first, baby,
      // The goal in pictures. A tap on it says the goal again and shows the move.
      goal(pics) {
        goal?.remove();
        goal = goalCard(sc, pics, () => {
          audio.say(brief || said, { asked: true });
          guiding?.();
          demoNow?.();
        });
        if (goal) bubble.parentNode.insertBefore(goal, shells.el);
      },
      // The child's own car or bike, for games that draw one.
      ride: store.profile.ride,
      // The child's first creature, if they have one. Looks only: it never changes a puzzle.
      creature: store.profile.nest?.[0],
      tell,
      // Every tap gets an answer, even one made while something is still moving.
      busy(el) {
        if (el) nudge(sc, el, 'busy-tap', 300);
        touch('tap');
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
      // Things that land, hop or splash are heard and felt. Only ever for what the world does, never for a slip.
      thud(kind = 'thud') { touch(kind); audio[kind]?.(); },
      good(el) { touch('good'); audio.good(); if (el) burst(el, 10); },
      mark(i, ok, aided = false) { log({ k: 'item', i, ok: !!ok, ...(aided ? { aided: 1 } : {}) }); },
      win(el, friend = store.profile.nest?.[0]) {
        if (won || sc.dead) return;
        won = true;
        waits?.dispose();
        again.classList.remove('cue');
        log({ k: 'round', g: id });
        trial++;
        shells.show(count(), true);
        const last = k + 1 === ROUNDS;
        const before = pieces(store.state, id);
        const played = baseOf(store.state, game);
        // Saved at once, not after the cheer: a child who leaves early keeps the memory they earned.
        keep(last ? 0 : k + 1);
        if (last) {
          log({ k: 'trip', g: id });
          if (climbs(store.state.size, game)) log({ k: 'step', g: id, v: stepUp(game, played) });
          app.trips++;
          if (stop && !test) beat(player, stop.day, stop.n, undefined, stop.chapter);
        }
        audio.win();
        touch(last ? 'win' : 'good');
        // The big shower is for a finished set, so it stays special.
        burst(el ?? stage, last ? 30 : 8);
        paintDots(k + 1);
        const praise = el?.dataset?.praise ?? PRAISE[id] ?? 'You did it!';   // a game may name what was just done
        const line = slips && !baby ? `${praise} You kept going.` : praise;
        // A piece of memory comes home quietly: Oona says its line while play goes on.
        const now = last && !test ? pieces(store.state, id) : before;
        const memory = now > before && story ? story.lines[(now - 1) % story.lines.length] : null;
        // The child's creature, or the friend the game is about, or else a star, holding the new shell. The words are
        // heard, and the game's own line is already in Oona's bubble, so no card of words lies over the board.
        let art = null;
        try {
          if (friend) art = draw(creatureSvg(friend, { mood: 'proud', stage: stageFor(count()), live: !isCalm(store.settings, store.state.size) }), 'cheer-art');
        } catch (e) { console.warn(e); } // a drawing never stops play
        cheer.replaceChildren(art ?? pic('star', 'cheer-art'), pic('shell', 'cheer-shell'), h('span', { class: 'sr-only' }, line));
        frameCreature(art);
        perch(cheer, wrap, stage, el);
        cheer.classList.add('show');
        if (memory) bubble.textContent = memory;
        audio.say([line, `You have ${shellWords(count())}!`, memory].filter(Boolean).join(' '));
        // A sitting has an end of its own; only a grown-up can take it away.
        const max = limit(store.settings);
        const tired = last && !test && max > 0 && sit(player, id, Date.now()) >= max;
        if (tired) rest(player, Date.now());
        // A tap skips the wait, but not the tap that won.
        let gone = false;
        const on = () => {
          if (gone) return;
          gone = true;
          if (tired) app.go('#/rest');
          else if (last && stop && (baby || test || game.free)) { app.flow = true; app.go('#/'); }
          else if (last && !test) between(n, played);
          else round(n + 1);
        };
        sc.after(memory ? STORY_TIME : CHEER, on);
        sc.after(700, () => sc.on(wrap, 'click', on));
      },
    };
    game.mount(ctx, puzzle);
    brief = said;
    // The new board comes in whole, so a child sees that a new puzzle has arrived.
    nudge(sc, stage, 'enter', 600);
    // A slid finger must not become a scroll, unless the board needs scrolling.
    if (baby) stage.classList.toggle('steady', !scrolls(stage));
    if (hadFocus) focusFirst(sc);
  }

  // A game's own stylesheet comes first, so its first round is never shown bare.
  forgive(scope, view, baby);

  const start = () => { if (!scope.dead) round(resume()); };
  const sheet = app.css?.(game);
  if (sheet?.then) sheet.then(start, start);
  else start();
}
