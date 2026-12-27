// Choosing a page. The shelf is drawn afresh as often as anyone likes, so it never runs out.
import { button, h, pic } from '../../js/engine/dom.js';
import { one } from '../../js/engine/random.js';
import { dayOf, mix } from '../../js/today.js';
import { allowed, fresh, SETS, shelfOrder, todaysPage } from './catalog.js';
import { icon } from './icons.js';
import { MODELS } from './models.js';
import { card, house } from './parts.js';
import { turnCard } from './turn.js';

export function pick(app, scope) {
  const { kit: band, spooky } = app.prefs;
  const starters = app.catalog.starters.filter(p => allowed(p, app.prefs));
  let set = null;
  let roll = app.seed;
  const going = h('section', { hidden: true });
  const made = h('div', { class: 'shelf' });
  const madeBox = h('section', {}, h('div', { class: 'shelf-head' }, h('h2', {}, 'New pages'),
    button(scope, { class: 'big', 'aria-label': 'Draw me some more new pages' }, () => { app.audio.tap(); app.say('New ones!'); app.seed = roll = mix(roll, 1); fill(); }, icon('dice'))), made);
  const kept = h('div', { class: 'shelf' });
  const keptBox = h('section', {}, h('h2', {}, 'Favourite pages'), kept);
  const newIds = () => fresh(roll, band, { spooky, set, n: set && band !== 'C' ? 3 : 6 });
  const meta = id => app.catalog.page(id);

  function fill() {
    const ids = newIds();
    made.replaceChildren(...ids.map(id => card(app, scope, meta(id))));
    madeBox.hidden = !ids.length;
    const own = shelfOrder(starters, app.seed, band).filter(p => !set || p.set === set);
    kept.replaceChildren(...own.map(p => card(app, scope, p)));
    keptBox.hidden = !own.length;
  }
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Kinds of page' });
  const tab = (id, say, art) => button(scope, { class: 'big tab', 'aria-label': say, 'aria-pressed': String(set === id) }, b => {
    set = id;
    app.audio.tap(); app.say(say);
    for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === b));
    fill();
  }, art);
  const stocked = SETS.filter(s => starters.some(p => p.set === s.id) || fresh(1, band, { set: s.id, spooky, n: 1 }).length);
  tabs.append(tab(null, 'Everything', icon('pages')), ...stocked.map(s => tab(s.id, s.say, s.icon ? icon(s.icon) : pic(s.art))));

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
    tabs, madeBox, keptBox);
  return {
    el, title: 'Pick a page',
    async ready() {
      const mine = (await app.gallery.unfinished(app.who)).map(w => [w, meta(w.pageId)]).filter(([, p]) => allowed(p, app.prefs)).slice(0, 6);
      if (!mine.length) return;
      going.append(h('h2', {}, 'Keep going'), h('div', { class: 'shelf' }, mine.map(([w, p]) => card(app, scope, p, { thumb: w.thumb }))));
      going.hidden = false;
    },
  };
}
