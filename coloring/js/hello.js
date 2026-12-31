// The way in. Always the same four choices, so it is soon known by heart.
import { button, draw, h, hold, pic } from '../../js/engine/dom.js';
import { agePicker, HOW_OLD } from '../../js/ages.js';
import { AVATARS } from '../../js/engine/store.js';
import { dayOf } from '../../js/today.js';
import { allowed, blankId, fresh, kaleidoId, rightNow, todaysPage } from './catalog.js';
import { grownups } from './grownups.js';
import { icon } from './icons.js';
import { card, house, preview, sheet } from './parts.js';
import { ownId } from './own.js';
import { petId } from './pages-pet.js';
import { pixelIds } from './pixels.js';
import { scene } from './studio.js';
import { welcomeBack } from './voice.js';

export const parentButton = (app, scope, host) => hold(scope, { class: 'big parents', 'aria-label': 'Grown-ups: press and hold for three seconds' }, 3000,
  () => grownups(app, scope, host()), pic('gear'));

// Sound starts off, so the way to switch it on is always in sight, unless a grown-up hid it.
function soundButton({ store, audio }, scope) {
  if (store.settings.lockSound) return null;
  const paint = b => {
    b.replaceChildren(pic(store.settings.sound ? 'speaker' : 'mute'));
    b.setAttribute('aria-pressed', String(store.settings.sound));
  };
  const b = button(scope, { class: 'big parents', 'aria-label': 'Sound on or off' }, () => {
    store.set('sound', !store.settings.sound);
    if (store.settings.sound) { audio.unlock(); audio.tap(); } else audio.hush();
    paint(b);
  });
  paint(b);
  return b;
}

export function hello(app, scope) {
  const { kit: band, spooky } = app.prefs;
  const today = app.catalog.page(todaysPage(dayOf(), band, app.catalog.starters, spooky));
  const first = h('div', { class: 'stand' });
  const go = (words, where) => () => { app.audio.tap(); app.say(words); app.go(where()); };
  const el = h('main', { class: 'screen studio' },
    scene(app, scope),
    h('header', { class: 'top' }, house('../', 'Back to all the games'), faces(app, scope, () => el), soundButton(app, scope), parentButton(app, scope, () => el)),
    h('h1', { tabindex: '-1' }, 'Colouring'),
    h('div', { class: 'desk' },
      first,
      button(scope, { class: 'card' }, go('Pick a page!', () => 'pick'), h('span', { class: 'fan', 'aria-hidden': 'true' }, peeks(app, today.id)), h('span', { class: 'card-name' }, 'Pick a page')),
      button(scope, { class: 'card' }, go('Your own page!', () => `page/${blankId(Math.random() * 1e6)}`), draw(PAD, 'pad'), h('span', { class: 'card-name' }, 'Blank page')),
      button(scope, { class: 'card kaleido' }, go('Kaleidoscope!', () => `page/${kaleidoId(6, Math.random() * 1e6)}`), draw(BURST, 'pad'), h('span', { class: 'card-name' }, 'Kaleido\u00adscope'))));
  const pegs = button(scope, { class: 'pegs' }, go('My pictures!', () => 'gallery'), icon('frame'), h('span', {}, 'My Pictures'));
  const byWhat = band === 'A' ? 'Match the colours' : 'Colour by number';
  const byNumber = button(scope, { class: 'pegs numbers' }, go(`${byWhat}!`, () => 'pick/numbers'),
    preview(app.catalog.page(pixelIds(band)[0])), h('span', {}, byWhat));
  // Not for ages 2-3: a first scribble rarely makes a shape that holds colour. Their blank page is for that.
  const drawOwn = app.prefs.kit === 'A' ? null : button(scope, { class: 'pegs' }, go('Draw your own page!', () => `sketch/${ownId()}`), icon('crayon'), h('span', {}, 'Draw a page'));
  el.append(h('div', { class: 'line-up' }, byNumber, myCreature(app, scope), drawOwn, pegs));
  return {
    el, title: 'Hello',
    async ready() {
      const [mine, done] = await Promise.all([app.gallery.unfinished(app.who), app.gallery.pictures(app.who)]);
      const last = mine.find(w => allowed(app.catalog.page(w.pageId), app.prefs));
      if (last) {
        const page = app.catalog.page(last.pageId);
        first.replaceChildren(card(app, scope, { ...page, say: welcomeBack(page.title) }, { thumb: last.thumb, words: 'Keep going' }));
      } else first.replaceChildren(card(app, scope, today, { words: "Today's page" }));
      const shown = done.filter(a => a.thumb).slice(0, 2);
      if (shown.length) pegs.replaceChildren(...shown.map(a => h('img', { src: a.thumb, alt: '' })), h('span', {}, 'My Pictures'));
    },
  };
}

// The child's own creature to colour, or an egg that leads to where one hatches.
function myCreature(app, scope) {
  const creature = app.store.profile?.nest?.[0];
  const page = creature && app.catalog.page(petId(creature, app.prefs.kit === 'A'));
  // Coming back from My Creature with the Back button may show this screen as it was left.
  if (globalThis.window) scope.on(window, 'pageshow', e => { if (e.persisted) location.reload(); });
  return button(scope, { class: `pegs pet${page ? '' : ' egg'}`, 'aria-label': page ? 'Colour my creature' : 'My Creature: hatch an egg first' }, () => {
    app.audio.tap();
    if (page) { app.say(page.say); app.go(`page/${page.id}`); return; }
    app.say('Hatch your egg first!');
    location.assign('../#/nest');
  }, page ? preview(page) : draw(EGG, 'thumb'), h('span', {}, 'My Creature'));
}

// Three pages peeping out: two for this time of year, and always a car on top.
function peeks(app, not) {
  const { kit: band, spooky } = app.prefs;
  const now = rightNow(dayOf(), band, { spooky }).ids.filter(id => id !== not).slice(0, 2);
  const cars = fresh(dayOf(), band, { theme: 'cars', spooky }).filter(id => id !== not).slice(0, 3 - now.length);
  return [...now, ...cars].map(id => preview(app.catalog.page(id)));
}
const PAD = `<svg viewBox="0 0 200 130" aria-hidden="true"><path class="f-foam s-navy" stroke-width="4" stroke-linejoin="round" d="M44 14h112v104H44Z"/><path class="s-pink" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M62 88q14 -40 26 -8t24 -6"/><g transform="rotate(38 128 60)"><path class="f-sun s-navy" stroke-width="4" stroke-linejoin="round" d="M118 20h22v58h-22Z"/><path class="f-sand s-navy" stroke-width="4" stroke-linejoin="round" d="M118 78h22l-11 22Z"/></g></svg>`;
const EGG = `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="f-foam s-navy" stroke-width="5" stroke-linejoin="round" d="M50 8c20 0 34 34 34 52a34 32 0 0 1-68 0C16 42 30 8 50 8Z"/><circle class="f-sun" cx="40" cy="40" r="8"/><circle class="f-pink" cx="64" cy="57" r="10"/><circle class="f-sea" cx="38" cy="72" r="7"/></svg>`;
// Six spokes of dots and petals, the same all the way round.
const BURST = `<svg viewBox="0 0 200 130" aria-hidden="true"><circle class="f-foam s-navy" stroke-width="4" cx="100" cy="65" r="60"/>${[0, 60, 120, 180, 240, 300].map((turn, i) =>
  `<g transform="rotate(${turn} 100 65)"><path class="${i % 2 ? 'f-pink' : 'f-sun'} s-navy" stroke-width="3" stroke-linejoin="round" d="M100 59q-14 -16 0 -34q14 18 0 34Z"/><circle class="${i % 2 ? 'f-sea' : 'f-leaf'}" cx="100" cy="15" r="6"/></g>`).join('')}<circle class="f-plum s-navy" stroke-width="3" cx="100" cy="65" r="8"/></svg>`;

// Nobody chosen yet: ask by picture and voice before anything is kept, so work does not pile up on a
// shelf that everyone shares. A picture, then an age; the backdrop and Escape leave the gentlest pages.
export function whoFirst(app, scope, host) {
  if (app.store.profile) return;
  const choose = async (avatar, size = 'two') => {
    if (app.store.profile) return;
    const id = app.store.create({ name: 'Explorer', avatar, size });
    // Anything painted before anyone was chosen goes to this painter, tool settings included.
    try {
      const saved = app.disk.getItem(`coloring:v1:${app.who}`);
      if (saved) app.disk.setItem(`coloring:v1:${id}`, saved);
      await app.gallery.adopt(app.who, id);
    } catch (e) { console.warn(e); }
    app.meet();
    app.go(location.hash.slice(1));
  };
  app.say('Who is painting? Tap your picture!');
  sheet(scope, host, 'Who is painting?', (sc, close) => {
    const body = h('div', { class: 'grown' });
    const pick = avatar => {
      app.audio.tap();
      app.say(HOW_OLD);
      body.replaceChildren(h('h2', {}, HOW_OLD), agePicker(sc, size => { close(); app.audio.tap(); choose(avatar, size); }));
      body.querySelector('button').focus();
    };
    body.append(h('h2', {}, 'Who is painting?'),
      h('div', { class: 'options faces' }, AVATARS.map(a => button(sc, { class: 'face', 'aria-label': a }, () => pick(a), pic(a)))),
      button(sc, { class: 'big done', 'aria-label': 'Just paint' }, () => pick(AVATARS[0]), pic('check')));
    return [body];
  }, { cls: 'settings', leave: () => choose(AVATARS[0]) });
}

// Only the child who is painting shows. Holding brings the others, so a stray tap changes nothing.
function faces(app, scope, host) {
  const all = app.store.profiles;
  if (all.length < 2) return h('span', { class: 'gap' });
  const mine = all.find(p => p.id === app.who);
  return h('div', { class: 'faces', role: 'group', 'aria-label': 'Who is painting?' },
    mine ? face(app, scope, mine) : null,
    hold(scope, { class: 'face swap', 'aria-label': 'Press and hold to change who is painting' }, 800,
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
    const body = h('div', { class: 'options' }, app.store.profiles.map(p =>
      face(app, sc, p, () => { close(); app.store.select(p.id); app.meet(); app.go(''); })));
    return [h('h2', {}, 'Who is painting?'), body, button(sc, { class: 'btn quiet' }, close, 'Close')];
  }, { cls: 'settings' });
}
