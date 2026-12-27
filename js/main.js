// Hash router. Every view gets a Scope that is disposed when the route changes.
import { Scope } from './engine/scope.js';
import { AVATARS, Store } from './engine/store.js';
import { Audio } from './engine/audio.js';
import { initFx } from './engine/fx.js';
import { button, h, pic } from './engine/dom.js';
import { GAMES, PLAYS } from './games/index.js';
import { map } from './views/map.js';
import { book } from './views/book.js';
import { who } from './views/who.js';
import { grownups } from './views/grownups.js';
import { adventure, dayOf, STOPS } from './today.js';
import { trip } from './trip.js';
import { home } from './home.js';

// Reading the property itself throws where storage is blocked; the store then plays from memory.
let disk = null;
try { disk = globalThis.localStorage; } catch { /* blocked */ }
const store = new Store(disk);
const audio = new Audio(store.settings);
const root = document.getElementById('app');

// Test hooks: ?seed=7&level=3 (before or after the hash).
const params = new URLSearchParams(location.search || location.hash.split('?')[1] || '');
const number = name => (params.has(name) && Number.isFinite(+params.get(name)) ? +params.get(name) : null);

let scope = new Scope();
let homeTop = null; // where the front page was scrolled to; null until it has been left once
let atHome = false;
let leftAt = 0;
const app = {
  store, audio, games: GAMES,
  seed: number('seed'),
  level: number('level'),
  trips: 0, // finished in this sitting
  go(hash) {
    if (!hash) homeTop = 0;
    if (location.hash === hash) render(true); else location.hash = hash;
  },
  render: () => render(true),
  title(text) { document.title = text ? `${text} - The Whale Who Forgot` : 'The Whale Who Forgot'; },
  // Shared topbar pieces.
  iconButton(sc, glyph, label, fn, cls = '') {
    return button(sc, { class: `icon-btn ${cls}`, 'aria-label': label, title: label }, fn, pic(glyph));
  },
  soundButton(sc) {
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
      paint(el);
    });
    paint(b);
    return b;
  },
};

// No hash is the front page, which is plain markup in index.html. Everything else is the game.
function render(focus) {
  if (atHome) homeTop = leftAt;
  scope.dispose();
  scope = new Scope();
  audio.hush();
  store.refresh();
  atHome = location.hash.length < 2;
  document.documentElement.classList.toggle('in-app', !atHome);
  if (atHome) {
    root.replaceChildren();
    app.title('');
    home(scope, app);
    if (homeTop !== null) scrollTo(0, homeTop);
    if (focus) document.querySelector('#home h1').focus({ preventScroll: true });
    return;
  }
  const [, name = '', id] = location.hash.split('?')[0].split('/');
  const view = h('div', { class: 'view' });
  root.replaceChildren(view);
  scrollTo(0, 0);
  // Play comes first: a name and an age can be set later by a grown-up.
  if (!store.profile) store.create({ name: 'Explorer', avatar: AVATARS[0], size: 'two' });
  const day = dayOf(), n = Number(id ?? 0);
  const stop = name === 'today' && n in Array(STOPS).fill(0) ? { day, n } : null;
  const game = stop ? adventure(day, store.state.size, GAMES, PLAYS)[n]
    : name === 'play' ? [...GAMES, ...PLAYS].find(g => g.id === id) : null;
  if (game) trip(view, scope, app, game, stop);
  else if (name === 'book') book(view, scope, app);
  else if (name === 'who') who(view, scope, app);
  else if (name === 'grownups') grownups(view, scope, app);
  else {
    if (name) history.replaceState(null, '', `${location.pathname}${location.search}#/`);
    map(view, scope, app);
  }
  if (focus) view.querySelector('h1')?.focus({ preventScroll: true });
}

initFx(document.getElementById('fx'));
addEventListener('scroll', () => { if (atHome && location.hash.length < 2) leftAt = scrollY; }, { passive: true });
addEventListener('hashchange', () => render(true));
// Another tab changed something. A trip in progress is left alone unless its child was deleted.
addEventListener('storage', e => {
  if (e.key !== null && !e.key.startsWith('oona:v1')) return;
  if (atHome) return;
  if (store.refresh() || location.hash === '#/') render(false);
});
// Browsers only start audio after a gesture.
addEventListener('pointerdown', () => audio.unlock(), { capture: true });
addEventListener('keydown', () => audio.unlock(), { capture: true });
render(false);

// Published copies only: the offline list is filled in by scripts/site.mjs.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // Pictures shown before the worker took over have not passed through it yet: ask again so it keeps them.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    for (const { currentSrc } of document.images) if (currentSrc) fetch(currentSrc).catch(() => { /* next visit */ });
  }, { once: true });
  navigator.serviceWorker.register('sw.js').catch(() => { /* the game works without it */ });
}
