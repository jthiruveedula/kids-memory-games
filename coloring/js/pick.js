// Choosing a page. The shelf is drawn afresh as often as anyone likes, so it never runs out.
import { gate } from '../../js/gate.js';
import { button, draw, h, pic } from '../../js/engine/dom.js';
import { rideSvg } from '../../js/vehicle.js';
import { one } from '../../js/engine/random.js';
import { dayOf, mix } from '../../js/today.js';
import { nameOf } from './calendar.js';
import { allowed, fresh, rightNow, shelfOrder, THEMES, themesOf, todaysPage, WHOLE } from './catalog.js';
import { W } from './draw.js';
import { colourSketch } from './example.js';
import { icon } from './icons.js';
import { card, house, sheet, tileWidth } from './parts.js';
import { photoPanel } from './photo.js';
import { isOwnId } from './own.js';

// Drawn thumbnails are painted only as they near the screen, one to a slice, so opening never waits.
function painter(scope) {
  const queue = [];
  let busy = false;
  const later = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 200 }) : fn => setTimeout(fn, 16);
  function next() {
    const c = queue.shift();
    busy = !!c && !scope.dead;
    if (!busy) return;
    if (c.isConnected) colourSketch(c.getContext('2d'), c.dataset.draw, c.width / W);
    later(next);
  }
  function start() { if (!busy && queue.length) { busy = true; later(next); } }
  const seen = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { seen.unobserve(e.target); queue.push(e.target); }
    start();
  }, { rootMargin: '300px' });
  scope.add(() => { seen?.disconnect(); queue.length = 0; });
  return id => {
    const wide = tileWidth(), c = h('canvas', { class: 'thumb', width: wide, height: wide * .75, 'aria-hidden': 'true', 'data-draw': id });
    if (seen) seen.observe(c);
    else queueMicrotask(() => { queue.push(c); start(); });
    return c;
  };
}

// The picture that stands for each time of year.
const ART = {
  spring: 'flower', summer: 'sun', autumn: 'leaf', winter: 'moon', newyear: 'star', christmas: 'tree', lunar: 'lantern',
  valentine: 'flower', earthday: 'leaf', mothers: 'flower', fathers: 'boat', school: 'book',
  midautumn: 'moon', halloween: 'moon', thanksgiving: 'apple',
};

/** `only` is 'numbers' for the colour by number way in: that shelf and nothing else. */
export function pick(app, scope, only) {
  const { kit: band, spooky } = app.prefs;
  const starters = app.catalog.starters.filter(p => allowed(p, app.prefs));
  let theme = null;
  let roll = app.seed;
  const going = h('section', { hidden: true });
  const made = h('div', { class: 'shelf' });
  const madeName = h('h2', {}, 'New pages');
  const dice = button(scope, { class: 'big', 'aria-label': 'Draw me some more new pages' }, () => { app.audio.tap(); app.say('New ones!'); app.seed = roll = mix(roll, 1); fill(); }, icon('dice'));
  const madeBox = h('section', {}, h('div', { class: 'shelf-head' }, madeName, dice), made);
  const thumb = painter(scope);
  // Like card(), but a drawn page's picture waits until it is wanted.
  function tile(page, { words = page.title, cls = '' } = {}) {
    if (!page.drawn) return card(app, scope, page, { words, cls });
    return button(scope, { class: `card ${cls}`, 'aria-label': words, 'data-page': page.id }, () => {
      app.audio.tap();
      app.say(page.say ?? page.title);
      app.go(`page/${page.id}`);
    }, thumb(page.id), h('span', { class: 'card-name', 'aria-hidden': 'true' }, words));
  }
  const kept = h('div', { class: 'shelf' });
  const keptBox = h('section', {}, h('h2', {}, 'Favourite pages'), kept);
  // Pages made from this player's own photos. Making one and taking one away are for grown-ups.
  const photos = h('div', { class: 'shelf' });
  const remove = button(scope, { class: 'big', 'aria-label': 'Remove my pages', hidden: true }, () => askRemove(), pic('trash'));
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
    photos.replaceChildren(make, ...kept.map((p, i) => card(app, scope, meta(p.id), { thumb: p.thumb, words: photoName(i, kept) })));
    remove.hidden = !kept.length;
  }
  // Photo pages share a title, so each is told apart by a number. The shelf has the newest first; counting from the oldest means a new one does not renumber the rest.
  const photoName = (i, all) => {
    const own = p => isOwnId(p.id), mine = all.filter(p => own(p) === own(all[i]));
    return `${own(all[i]) ? 'My Drawing' : 'My Picture'} ${mine.length - mine.indexOf(all[i])}`;
  };
  async function showGoing() {
    const kept = await app.gallery.photos(app.who);
    const mine = (await app.gallery.unfinished(app.who)).map(w => [w, meta(w.pageId)])
      .filter(([, p]) => allowed(p, app.prefs) && (only !== 'numbers' || p.pixels)).slice(0, 6);
    going.replaceChildren(h('h2', {}, 'Keep going'), h('div', { class: 'shelf' },
      mine.map(([w, p]) => card(app, scope, p, { thumb: w.thumb, words: p.photo || p.own ? photoName(kept.findIndex(k => k.id === p.id), kept) : p.title }))));
    going.hidden = !mine.length;
  }
  function askRemove() {
    app.audio.tap();
    sheet(scope, el, 'Remove my pages', (sc, close) => {
      const body = h('div', { class: 'grown' });
      // The focus stays in the sheet: redrawing the list takes away the card that had it.
      const list = async (at = 0) => {
        const kept = await app.gallery.photos(app.who);
        if (!kept.length) { close(); make.focus({ preventScroll: true }); return; }
        body.replaceChildren(h('p', {}, 'Tap a page to remove it.'), h('div', { class: 'shelf two' }, kept.map((p, i) =>
          button(sc, { class: 'card', 'aria-label': `Remove ${photoName(i, kept)}` }, async () => {
            try { await app.gallery.dropPhoto(app.who, p.id); } catch (error) { console.warn(error); close(); return; }
            await showPhotos(); await showGoing(); await list(i);
          }, h('img', { class: 'thumb', src: p.thumb, alt: '' }), h('span', { class: 'card-name', 'aria-hidden': 'true' }, 'Remove')))));
        body.querySelectorAll('button')[Math.min(at, kept.length - 1)].focus({ preventScroll: true });
      };
      gate(body, sc, () => list());
      return [h('h2', {}, 'Remove my pages'), body, button(sc, { class: 'btn quiet' }, () => close(), 'Done')];
    }, { cls: 'settings' });
  }
  photos.append(make);
  const newIds = () => fresh(roll, band, { spooky, theme, n: theme && band !== 'C' ? 3 : 6 });
  const meta = id => app.catalog.page(id);

  const BUILDS = { cars: ['car'], bikes: ['bike'], vehicles: ['car', 'bike'] };
  const build = h('div', { class: 'row build-row' });
  let days, nowBox;
  function fill() {
    const ids = newIds();
    made.replaceChildren(...ids.map(id => tile(meta(id))));
    // A shelf that shows every page has nothing to roll for, but a car comes back with new paint and a new number.
    const all = WHOLE.includes(theme);
    madeName.textContent = all ? THEMES.find(t => t.id === theme).say : 'New pages';
    dice.hidden = all && !['cars', 'makers', 'bikes'].includes(theme);
    // Picking a kind puts its pages straight under the chips.
    for (const el of [days, nowBox]) if (el) el.hidden = !!theme;
    build.hidden = !BUILDS[theme];
    build.replaceChildren(...(BUILDS[theme] ?? []).map(kind => button(scope, { class: 'btn build-go' }, () => { app.audio.tap(); app.go(`build/${kind}`); }, draw(rideSvg({ kind, body: kind === 'bike' ? 2 : 1 })), `Build a ${kind}`)));
    madeBox.hidden = !ids.length;
    const own = shelfOrder(starters, app.seed, band).filter(p => !theme || themesOf(p).includes(theme));
    kept.replaceChildren(...own.map(p => card(app, scope, p)));
    keptBox.hidden = !own.length;
  }
  if (only === 'numbers') {
    const byWhat = band === 'A' ? 'Match the colours' : 'Colour by number';
    const el = h('main', { class: 'screen pick' },
      h('header', { class: 'top' }, house('#', 'Back'), h('h1', { tabindex: '-1' }, byWhat)),
      going,
      h('div', { class: 'shelf' }, fresh(roll, band, { theme: 'numbers' }).map(id => tile(meta(id)))));
    return { el, title: byWhat, ready: showGoing };
  }
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Kinds of page' });
  // Each chip is a picture and its word, so neither has to be read alone.
  const tab = (id, say, art) => button(scope, { class: 'big tab', 'aria-label': say, 'aria-pressed': String(theme === id) }, b => {
    theme = id;
    app.audio.tap(); app.say(say);
    for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === b));
    fill();
    // The chips can fill a small screen: bring what was picked up into sight.
    if (id) (build.hidden ? madeBox : build).scrollIntoView({ block: 'start' });
  }, art, h('span', { class: 'tab-word', 'aria-hidden': 'true' }, say));
  const stocked = THEMES.filter(t => (band !== 'A' || t.few || t.id === 'seasons' || t.id === 'festivals')
    && (starters.some(p => themesOf(p).includes(t.id)) || fresh(1, band, { theme: t.id, spooky, n: 1 }).length));
  tabs.append(tab(null, 'All', icon('pages')), ...stocked.map(t => tab(t.id, t.id === 'numbers' && band === 'A' ? 'Colours' : t.say, t.ride ? draw(rideSvg(t.ride)) : pic(t.art))));

  const today = meta(todaysPage(dayOf(), band, starters, spooky));
  const surprise = button(scope, { class: 'card surprise', 'aria-label': 'Surprise me!' }, () => {
    const pool = [...fresh(mix(roll, Math.floor(Math.random() * 1e6)), band, { spooky }), ...starters.map(p => p.id)];
    const page = meta(one(Math.random, pool));
    app.audio.good(); app.say(page.say);
    app.go(`page/${page.id}`);
  }, icon('box', 'thumb'), h('span', { class: 'card-name', 'aria-hidden': 'true' }, 'Surprise me!'));

  // This time of year: its own picture and name, then its pages.
  const now = rightNow(dayOf(), band, { spooky });
  const when = nameOf(now.keys[0]);
  nowBox = now.ids.length ? h('section', { class: 'now' },
    h('div', { class: 'shelf-head' }, pic(ART[now.keys[0]]), h('h2', {}, when),
      button(scope, { class: 'big', 'aria-label': `Say ${when}` }, () => app.say(when), pic('speaker'))),
    h('div', { class: 'shelf' }, now.ids.map(id => tile(meta(id))))) : null;

  days = h('div', { class: 'shelf two' }, tile(today, { words: "Today's page", cls: 'today' }), surprise);
  fill();
  const el = h('main', { class: 'screen pick' },
    h('header', { class: 'top' }, house('#', 'Back'), h('h1', { tabindex: '-1' }, 'Pick a page')),
    going,
    tabs, build, nowBox, days, madeBox, keptBox,
    h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, 'My own pages'), remove), photos, photoNote));
  return {
    el, title: 'Pick a page',
    async ready() {
      await showPhotos();
      await showGoing();
    },
  };
}
