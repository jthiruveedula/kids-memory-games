// Hash router. Every view gets a Scope that is disposed when the route changes.
import { Scope } from './engine/scope.js';
import { AVATARS, Store } from './engine/store.js';
import { Audio } from './engine/audio.js';
import { initFx } from './engine/fx.js';
import { button, buzzes, h, hold, pic } from './engine/dom.js';
import { isBaby, isCalm } from './engine/keeper.js';
import { GAMES, PLAYS } from './games/index.js';
import { island } from './views/island.js';
import { places } from './views/places.js';
import { book } from './views/book.js';
import { who } from './views/who.js';
import { grownups } from './views/grownups.js';
import { restView } from './views/rest.js';
import { resting } from './rest.js';
import { reloadOnUpdate } from './update.js';
import { adventure, allowed, chapterOf, dayOf, STOPS } from './today.js';
import { trip } from './trip.js';

// Reading the property itself throws where storage is blocked; the store then plays from memory.
let disk = null;
try { disk = globalThis.localStorage; } catch { /* blocked */ }
const store = new Store(disk);
const audio = new Audio(store.settings);
const root = document.getElementById('app');

// Test hooks: ?seed=7&level=3 (before or after the hash). Only on a developer's own machine.
const local = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/.test(location.hostname);
const params = new URLSearchParams(local ? location.search || location.hash.split('?')[1] || '' : '');
const number = name => (params.has(name) && Number.isFinite(+params.get(name)) ? +params.get(name) : null);

let scope = new Scope();
// Each game's own stylesheet arrives with the game. `game.css` (a name or a list) wins over this table.
const SHEETS = {
  cars: ['park', 'wash', 'wheels', 'flag'], colour: ['paint'],
  maths: ['basket', 'picnic', 'same', 'roll', 'steps'], physics: ['drop', 'ramp', 'pond', 'seesaw', 'push'],
};
const sheets = new Map(); // file name -> promise that settles once the sheet is in (or has failed: play anyway)
function sheet(name) {
  if (!sheets.has(name)) {
    sheets.set(name, new Promise(done => {
      const link = h('link', { rel: 'stylesheet', href: `css/games/${name}.css` });
      link.addEventListener('load', done, { once: true });
      link.addEventListener('error', () => { link.remove(); sheets.delete(name); done(); }, { once: true });
      document.head.append(link);
    }));
  }
  return sheets.get(name);
}

const app = {
  store, audio, games: GAMES, plays: PLAYS, recent: [],
  css: game => Promise.all([game.css ?? Object.keys(SHEETS).find(k => SHEETS[k].includes(game.id)) ?? game.id].flat().map(sheet)),
  seed: number('seed'),
  level: number('level'),
  trips: 0, // finished in this sitting
  flow: false, // a story place was just finished: the island walks on to the next one by itself
  go(hash) {
    if (location.hash === hash) render(true); else location.hash = hash;
  },
  render: () => render(true),
  title(text) { document.title = text ? `${text} - The Whale Who Forgot` : 'The Whale Who Forgot'; },
  // Shared topbar pieces.
  // For ages 2 and 3 the ways out are held, so a resting palm does not end a game.
  iconButton(sc, glyph, label, fn, cls = '') {
    const ms = store.profile && isBaby(store.state.size) && { back: 800, gear: 1500 }[glyph];
    const props = { class: `icon-btn ${cls}`, 'aria-label': ms ? `${label}: press and hold` : label, title: label };
    return ms ? hold(sc, props, ms, fn, pic(glyph)) : button(sc, props, fn, pic(glyph));
  },
  // Buzzing follows the sound unless a grown-up set it apart.
  feel() { document.documentElement.classList.toggle('still', !buzzes(store.settings)); },
  offline: true, // false when this browser could not keep a copy for playing without a network
  soundButton(sc) {
    // A grown-up can lock the sound: then there is no speaker to tap anywhere.
    if (store.settings.lockSound) return h('span', { class: 'sound-locked', hidden: true });
    const paint = b => {
      const on = store.settings.sound;
      b.replaceChildren(pic(on ? 'speaker' : 'mute'));
      b.setAttribute('aria-label', 'Sound');
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? 'Sound is on' : 'Sound is off';
    };
    const b = button(sc, { class: 'icon-btn' }, el => {
      store.set('sound', !store.settings.sound);
      if (store.settings.sound) { audio.unlock(); audio.tap(); } else audio.hush();
      app.feel();
      paint(el);
    });
    paint(b);
    return b;
  },
};

// The island is the one landing screen, with or without a hash.
function render(focus) {
  scope.dispose();
  scope = new Scope();
  audio.hush();
  store.refresh();
  const html = document.documentElement;
  const size = store.profile ? store.state.size : null;
  html.classList.toggle('baby', isBaby(size));
  html.classList.toggle('calm', Boolean(isCalm(store.settings, size)));
  const [, name = '', id] = location.hash.split('?')[0].split('/');
  const view = h('div', { class: 'view' });
  root.replaceChildren(view);
  scrollTo(0, 0);
  // Play comes first: a name and an age can be set later by a grown-up.
  if (!store.profile) {
    store.create({ name: 'Explorer', avatar: AVATARS[0], size: 'two' });
    html.classList.add('baby');
    html.classList.toggle('calm', Boolean(isCalm(store.settings, 'two')));
  }
  app.feel();
  audio.gentle = html.classList.contains('baby') || html.classList.contains('calm');
  const day = dayOf(), n = Number(id ?? 0);
  const stop = name === 'today' && n in Array(STOPS).fill(0) ? { day, n, chapter: chapterOf(store.current, day) } : null;
  const found = stop ? adventure(day, store.state.size, GAMES, PLAYS, stop.chapter)[n]
    : name === 'play' ? [...GAMES, ...PLAYS].find(g => g.id === id) : null;
  const game = found && allowed(store.state.size)(found.id) ? found : null;
  // Enough for one sitting: the island is asleep until a grown-up says otherwise, or a while has passed.
  const asleep = name === 'rest' || (game && resting(store.current, Date.now(), store.settings));
  if (asleep) {
    if (name !== 'rest') history.replaceState(null, '', `${location.pathname}${location.search}#/rest`);
    restView(view, scope, app);
  } else if (game) trip(view, scope, app, game, stop);
  else if (name === 'book') book(view, scope, app);
  else if (name === 'who') who(view, scope, app);
  else if (name === 'grownups') grownups(view, scope, app);
  else if (name === 'places') places(view, scope, app);
  else {
    if (name) history.replaceState(null, '', `${location.pathname}${location.search}#/`);
    island(view, scope, app);
  }
  watch(scope);
  if (focus) view.querySelector('h1')?.focus({ preventScroll: true });
}

// A looping friend that has scrolled out of sight rests until it is back.
function watch(scope) {
  if (!('IntersectionObserver' in globalThis)) return;
  const io = new IntersectionObserver(seen => {
    for (const e of seen) e.target.classList.toggle('unseen', !e.isIntersecting);
  });
  for (const el of view.querySelectorAll('.sleeper-art, .bob, svg:has(.pip-lid)')) io.observe(el);
  scope.add(() => io.disconnect());
}

initFx(document.getElementById('fx'));
addEventListener('hashchange', () => render(true));
// Another tab changed something. A trip in progress is left alone unless its child was deleted.
addEventListener('storage', e => {
  if (e.key !== null && !e.key.startsWith('oona:v1')) return;
  if (store.refresh() || location.hash.length < 3) render(false);
});
// Browsers only start audio after a gesture.
addEventListener('pointerdown', () => audio.unlock(), { capture: true });
addEventListener('keydown', () => audio.unlock(), { capture: true });
render(false);

// Nothing moves while nobody can see it: a hidden tab, or a sleeping friend scrolled away.
const away = () => document.documentElement.classList.toggle('away', document.hidden);
document.addEventListener('visibilitychange', away);
away();

// Published copies only: the offline list is filled in by scripts/site.mjs.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  reloadOnUpdate({
    container: navigator.serviceWorker, win: window, doc: document,
    busy: () => /^#\/(play|today|grownups)/.test(location.hash),
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { app.offline = false; }); // the game works without it; grown-ups are told
} else if (location.protocol === 'https:') app.offline = false;
