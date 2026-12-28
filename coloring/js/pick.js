// Choosing a page. The shelf is drawn afresh as often as anyone likes, so it never runs out.
import { gate } from '../../js/gate.js';
import { button, h, pic } from '../../js/engine/dom.js';
import { one } from '../../js/engine/random.js';
import { dayOf, mix } from '../../js/today.js';
import { allowed, fresh, shelfOrder, THEMES, themesOf, todaysPage } from './catalog.js';
import { icon } from './icons.js';
import { MODELS } from './models.js';
import { card, house, sheet } from './parts.js';
import { photoPanel } from './photo.js';
import { turnCard } from './turn.js';

export function pick(app, scope) {
  const { kit: band, spooky } = app.prefs;
  const starters = app.catalog.starters.filter(p => allowed(p, app.prefs));
  let theme = null;
  let roll = app.seed;
  const going = h('section', { hidden: true });
  const made = h('div', { class: 'shelf' });
  const madeBox = h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, 'New pages'),
    button(scope, { class: 'big', 'aria-label': 'Draw me some more new pages' }, () => { app.audio.tap(); app.say('New ones!'); app.seed = roll = mix(roll, 1); fill(); }, icon('dice'))), made);
  const kept = h('div', { class: 'shelf' });
  const keptBox = h('section', {}, h('h2', {}, 'Favourite pages'), kept);
  // Pages made from this player's own photos. Making one and taking one away are for grown-ups.
  const photos = h('div', { class: 'shelf' });
  const remove = button(scope, { class: 'big', 'aria-label': 'Remove photo pages', hidden: true }, () => askRemove(), pic('trash'));
  const make = button(scope, { class: 'card', 'aria-label': 'Make a page from a photo' }, () => {
    app.audio.tap();
    photoPanel(scope, el, { prefs: app.prefs, onUse: keepPhoto });
  }, icon('camera', 'thumb'), h('span', { class: 'card-name', 'aria-hidden': 'true' }, 'From a photo'));
  const photoNote = h('p', { class: 'note', role: 'status' });
  async function keepPhoto({ stored, thumb }) {
    const id = `photo-${Date.now().toString(36)}`;
    try { await app.gallery.keepPhoto(app.who, { id, stored, thumb, created: Date.now() }); }
    catch (error) { console.warn(error); photoNote.textContent = 'This device will not keep pictures just now.'; return; }
    app.go(`page/${id}`);
  }
  async function showPhotos() {
    const kept = await app.gallery.photos(app.who);
    photos.replaceChildren(make, ...kept.map((p, i) => card(app, scope, meta(p.id), { thumb: p.thumb, words: photoName(i, kept.length) })));
    remove.hidden = !kept.length;
  }
  // Photo pages share a title, so each is told apart by a number. The shelf has the newest first; counting from the oldest means a new one does not renumber the rest.
  const photoName = (i, n) => `My Picture ${n - i}`;
  async function showGoing() {
    const order = (await app.gallery.photos(app.who)).map(p => p.id);
    const mine = (await app.gallery.unfinished(app.who)).map(w => [w, meta(w.pageId)]).filter(([, p]) => allowed(p, app.prefs)).slice(0, 6);
    going.replaceChildren(h('h2', {}, 'Keep going'), h('div', { class: 'shelf' },
      mine.map(([w, p]) => card(app, scope, p, { thumb: w.thumb, words: p.photo ? photoName(order.indexOf(p.id), order.length) : p.title }))));
    going.hidden = !mine.length;
  }
  function askRemove() {
    app.audio.tap();
    sheet(scope, el, 'Remove photo pages', (sc, close) => {
      const body = h('div', { class: 'grown' });
      // The focus stays in the sheet: redrawing the list takes away the card that had it.
      const list = async (at = 0) => {
        const kept = await app.gallery.photos(app.who);
        if (!kept.length) { close(); make.focus({ preventScroll: true }); return; }
        body.replaceChildren(h('p', {}, 'Tap a page to remove it.'), h('div', { class: 'shelf two' }, kept.map((p, i) =>
          button(sc, { class: 'card', 'aria-label': `Remove ${photoName(i, kept.length)}` }, async () => {
            try { await app.gallery.dropPhoto(app.who, p.id); } catch (error) { console.warn(error); close(); return; }
            await showPhotos(); await showGoing(); await list(i);
          }, h('img', { class: 'thumb', src: p.thumb, alt: '' }), h('span', { class: 'card-name', 'aria-hidden': 'true' }, 'Remove')))));
        body.querySelectorAll('button')[Math.min(at, kept.length - 1)].focus({ preventScroll: true });
      };
      gate(body, sc, () => list());
      return [h('h2', {}, 'Remove photo pages'), body, button(sc, { class: 'btn quiet' }, () => close(), 'Done')];
    }, { cls: 'settings' });
  }
  photos.append(make);
  const newIds = () => fresh(roll, band, { spooky, theme, n: theme && band !== 'C' ? 3 : 6 });
  const meta = id => app.catalog.page(id);

  function fill() {
    const ids = newIds();
    made.replaceChildren(...ids.map(id => card(app, scope, meta(id))));
    madeBox.hidden = !ids.length;
    const own = shelfOrder(starters, app.seed, band).filter(p => !theme || themesOf(p).includes(theme));
    kept.replaceChildren(...own.map(p => card(app, scope, p)));
    keptBox.hidden = !own.length;
  }
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Kinds of page' });
  // Each chip is a picture and its word, so neither has to be read alone.
  const tab = (id, say, art) => button(scope, { class: 'big tab', 'aria-label': say, 'aria-pressed': String(theme === id) }, b => {
    theme = id;
    app.audio.tap(); app.say(say);
    for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === b));
    fill();
  }, art, h('span', { class: 'tab-word', 'aria-hidden': 'true' }, say));
  const stocked = THEMES.filter(t => (band !== 'A' || t.few)
    && (starters.some(p => themesOf(p).includes(t.id)) || fresh(1, band, { theme: t.id, spooky, n: 1 }).length));
  tabs.append(tab(null, 'All', icon('pages')), ...stocked.map(t => tab(t.id, t.say, pic(t.art))));

  const today = meta(todaysPage(dayOf(), band, starters, spooky));
  const surprise = button(scope, { class: 'card surprise', 'aria-label': 'Surprise me!' }, () => {
    const pool = [...fresh(mix(roll, Math.floor(Math.random() * 1e6)), band, { spooky }), ...starters.map(p => p.id)];
    const page = meta(one(Math.random, pool));
    app.audio.good(); app.say(page.say);
    app.go(`page/${page.id}`);
  }, icon('box', 'thumb'), h('span', { class: 'card-name', 'aria-hidden': 'true' }, 'Surprise me!'));
  fill();

  const el = h('main', { class: 'screen pick' },
    h('header', { class: 'top' }, house('#', 'Back'), h('h1', { tabindex: '-1' }, 'Pick a page')),
    going,
    h('div', { class: 'shelf two' }, card(app, scope, today, { words: "Today's page", cls: 'today' }), surprise),
    h('section', {}, h('h2', {}, 'Turn and paint'), h('div', { class: 'shelf two' }, Object.values(MODELS).map(m => turnCard(app, scope, m)))),
    tabs, madeBox, keptBox,
    h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, 'My photo pages'), remove), photos, photoNote));
  return {
    el, title: 'Pick a page',
    async ready() {
      await showPhotos();
      await showGoing();
    },
  };
}
