// Colouring: hello, choosing a page, painting, and the child's own gallery.
import { Scope } from '../../js/engine/scope.js';
import { Audio } from '../../js/engine/audio.js';
import { Store } from '../../js/engine/store.js';
import { isBaby } from '../../js/engine/keeper.js';
import { mood } from './parts.js';
import { freshSeed } from '../../js/today.js';
import { h } from '../../js/engine/dom.js';
import { Catalog, route } from './catalog.js';
import { Gallery, GUEST, settle } from './gallery.js';
import { Prefs } from './prefs.js';
import { hello } from './hello.js';
import { pick } from './pick.js';
import { build } from './build.js';
import { painting } from './painting.js';
import { sketch } from './sketch.js';
import { isOwnId } from './own.js';
import { gallery } from './wall.js';
import { numbers } from './numbers.js';

const noDisk = { getItem: () => null, setItem() {}, removeItem() {} };
const disk = (() => { try { return window.localStorage ?? noDisk; } catch { return noDisk; } })();
const store = new Store(disk);
const root = document.getElementById('coloring');

const app = {
  store, disk,
  audio: new Audio(store.settings),
  catalog: new Catalog(),
  gallery: new Gallery(),
  who: '', prefs: null,
  seed: freshSeed(),   // a new order and new drawings on every visit
  go(where) { if (location.hash.slice(1) === where) show(); else location.hash = where; },
  say(text) { if (text) app.audio.say(text); },
  /** Settings and saved colours belong to whoever is painting. */
  met: null,
  meet() {
    const p = store.profile;
    app.who = p?.id ?? GUEST;
    mood(store);
    app.prefs = new Prefs(disk, app.who, !p || isBaby(store.state.size), p ? store.state.size : undefined);
    // Saved colours follow in a moment. Without storage there simply are none.
    app.met = Promise.all([
      app.prefs.load(app.gallery),
      app.gallery.meet({ id: app.who, name: p?.name ?? '', avatarId: p?.avatar ?? null, bandOverride: app.prefs.band }),
    ]).catch(error => console.warn(error));
  },
};
app.meet();
settle();
// A player removed from the site takes everything of theirs with them. Only a record that is really
// gone counts: one that cannot be read is left alone.
app.gallery.sweepPlayer(who => who !== GUEST && !store.profiles.some(p => p.id === who)
  && disk.getItem('oona:v1') !== null && disk.getItem(`oona:v1:${who}`) === null);

let screen = null;
let queue = app.catalog.open();

async function change() {
  const where = location.hash.slice(1);
  await app.met;
  const old = screen;
  screen = null;
  if (old) { app.audio.hush(); await old.close?.(); old.scope.dispose(); }
  const scope = new Scope();
  const { name, id, page, refused } = route(where, app.catalog, app.prefs);
  if (refused) history.replaceState(null, '', '#');
  const view = page ? (page.pixels ? numbers : painting)(app, scope, page) : name === 'sketch' && isOwnId(id) && app.prefs.kit !== 'A' ? sketch(app, scope, id) : name === 'pick' ? pick(app, scope, id) : name === 'gallery' ? gallery(app, scope) : name === 'build' ? build(app, scope, id) : hello(app, scope);
  screen = { scope, close: view.close };
  root.replaceChildren(view.el);
  document.title = `${view.title} · Colouring · The Whale Who Forgot`;
  window.scrollTo(0, 0);
  view.el.querySelector('h1')?.focus({ preventScroll: true });
  await view.ready?.();
}
// One screen at a time: the picture being left is saved before the next screen looks for it.
function show() {
  queue = queue.then(change).catch(error => {
    console.error(error);
    root.replaceChildren(h('main', { class: 'screen' }, h('h1', { tabindex: '-1' }, 'Let us try that again'), h('a', { class: 'btn', href: './' }, 'Try again')));
  });
}

window.addEventListener('hashchange', show);
// Browsers allow sound only after a touch or a key.
for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => app.audio.unlock(), { capture: true, passive: true });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('../sw.js').catch(() => { /* colouring works without it */ });
}
show();
