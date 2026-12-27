// The way in. Always the same three choices, so it is soon known by heart.
import { button, h, hold, pic } from '../../js/engine/dom.js';
import { dayOf } from '../../js/today.js';
import { blankId, todaysPage, wanted } from './catalog.js';
import { grownups } from './grownups.js';
import { icon } from './icons.js';
import { card, house } from './parts.js';
import { welcomeBack } from './voice.js';

export const parentButton = (app, scope, host) => hold(scope, { class: 'big parents', 'aria-label': 'Grown-ups: press and hold for three seconds' }, 3000,
  () => grownups(app, scope, host()), pic('gear'));

export function hello(app, scope) {
  const first = h('div', { class: 'first' });
  const el = h('main', { class: 'screen hello' },
    h('header', { class: 'top' }, house('../', 'Back to all the games'), faces(app, scope), parentButton(app, scope, () => el)),
    h('h1', { tabindex: '-1' }, 'Colouring'),
    h('div', { class: 'choices' },
      first,
      button(scope, { class: 'card' }, () => { app.audio.tap(); app.say('Pick a page!'); app.go('pick'); }, icon('pages', 'thumb'), h('span', { class: 'card-name' }, 'Pick a page')),
      button(scope, { class: 'card' }, () => { app.audio.tap(); app.say('Your own page!'); app.go(`page/${blankId(Math.random() * 1e6)}`); }, icon('paper', 'thumb'), h('span', { class: 'card-name' }, 'Blank page'))),
    button(scope, { class: 'btn wide' }, () => { app.audio.tap(); app.say('My pictures!'); app.go('gallery'); }, icon('frame'), 'My Pictures'));
  return {
    el, title: 'Hello',
    async ready() {
      const mine = await app.gallery.unfinished(app.who);
      const last = mine.find(w => { const p = app.catalog.page(w.pageId); return p && wanted(p, app.prefs.spooky); });
      if (last) {
        const page = app.catalog.page(last.pageId);
        first.replaceChildren(card(app, scope, { ...page, say: welcomeBack(page.title) }, { thumb: last.thumb, words: 'Keep going' }));
      } else {
        const today = app.catalog.page(todaysPage(dayOf(), app.prefs.band, app.catalog.starters, app.prefs.spooky));
        first.replaceChildren(card(app, scope, today, { words: "Today's page" }));
      }
    },
  };
}

function faces(app, scope) {
  const all = app.store.profiles;
  if (all.length < 2) return h('span', { class: 'gap' });
  return h('div', { class: 'faces', role: 'group', 'aria-label': 'Who is painting?' }, all.map(p =>
    button(scope, { class: 'face', 'aria-label': p.name, 'aria-pressed': String(p.id === app.who) }, () => {
      app.store.select(p.id);
      app.meet();
      app.audio.tap();
      app.say(`Hello, ${p.name}!`);
      app.go('');
    }, pic(p.avatar))));
}
