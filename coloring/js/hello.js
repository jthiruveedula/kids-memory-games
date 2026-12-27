// The way in. Always the same three choices, so it is soon known by heart.
import { button, h, hold, pic } from '../../js/engine/dom.js';
import { gate } from '../../js/gate.js';
import { dayOf } from '../../js/today.js';
import { allowed, blankId, todaysPage } from './catalog.js';
import { grownups } from './grownups.js';
import { icon } from './icons.js';
import { card, house, sheet } from './parts.js';
import { welcomeBack } from './voice.js';

export const parentButton = (app, scope, host) => hold(scope, { class: 'big parents', 'aria-label': 'Grown-ups: press and hold for three seconds' }, 3000,
  () => grownups(app, scope, host()), pic('gear'));

export function hello(app, scope) {
  const first = h('div', { class: 'first' });
  const el = h('main', { class: 'screen hello' },
    h('header', { class: 'top' }, house('../', 'Back to all the games'), faces(app, scope, () => el), parentButton(app, scope, () => el)),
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
      const last = mine.find(w => allowed(app.catalog.page(w.pageId), app.prefs));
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

// Only the child who is painting shows. Choosing another is for a grown-up.
function faces(app, scope, host) {
  const all = app.store.profiles;
  if (all.length < 2) return h('span', { class: 'gap' });
  const mine = all.find(p => p.id === app.who);
  return h('div', { class: 'faces', role: 'group', 'aria-label': 'Who is painting?' },
    mine ? face(app, scope, mine) : null,
    hold(scope, { class: 'face swap', 'aria-label': 'Grown-ups: press and hold for three seconds to change who is painting' }, 3000,
      () => others(app, scope, host()), 'Swap'));
}

// A nickname is never spoken: the browser's voice may be an online one.
const face = (app, scope, p, then) => button(scope, { class: 'face', 'aria-label': p.name, 'aria-pressed': String(p.id === app.who) }, () => {
  then?.();
  app.audio.tap();
  app.say('Hello!');
}, pic(p.avatar));

function others(app, scope, host) {
  sheet(scope, host, 'Who is painting?', (sc, close) => {
    const body = h('div', { class: 'grown' });
    gate(body, sc, () => body.replaceChildren(h('div', { class: 'options' }, app.store.profiles.map(p =>
      face(app, sc, p, () => { close(); app.store.select(p.id); app.meet(); app.go(''); })))));
    return [h('h2', {}, 'Who is painting?'), body, button(sc, { class: 'btn quiet' }, close, 'Close')];
  }, { cls: 'settings' });
}
