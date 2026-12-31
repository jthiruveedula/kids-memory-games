// The first thing anyone sees: Oona asleep, and one question. One tap picks an age, wakes her and starts the story.
import { button, draw, h, pic } from '../engine/dom.js';
import { AVATARS } from '../engine/store.js';
import { AGES, agePicker, HOW_OLD } from '../ages.js';
import { coverScene, coverShape } from '../scenes.js';

const WAKE = 1300; // long enough to see her eye open
const GUARD = 500; // a double tap on an age must not answer the sound card

// Asked once, of the grown-up, after a first pick of 2 or 3. Only the speaker turns sound on.
function soundCard(scope, app) {
  const { audio, store } = app;
  let ready = false, done = false;
  const answer = on => {
    if (!ready || done) return;
    done = true;
    store.set('sound', on);
    if (on) { audio.unlock(); audio.tap(); app.feel(); }
    app.go('#/');
  };
  scope.after(GUARD, () => { ready = true; });
  return h('section', { class: 'how-old sound-ask' },
    h('h2', { tabindex: '-1' }, 'Turn sound on?'),
    button(scope, { class: 'btn sound-yes', 'aria-label': 'Turn sound on' }, () => answer(true), pic('speaker')),
    button(scope, { class: 'btn quiet sound-no' }, () => answer(false), 'Not now'));
}

// Paints the big whale behind a view and again whenever the window changes. `after` gets the drawing each time.
export function coverArt(scope, view, options, after) {
  const box = h('div', { class: 'cover', 'aria-hidden': 'true' });
  let last;
  const paint = () => {
    // The shape of the space the drawing has, which may be less than the whole view.
    const fits = coverShape(box.clientWidth || view.clientWidth || innerWidth, box.clientHeight || view.clientHeight || innerHeight);
    const shape = fits === 'port' ? 'land' : fits; // the close-up would cut off her tail
    if (shape !== last) box.replaceChildren(draw(coverScene(last = shape, options), 'cover-draw'));
    after?.(box.querySelector('svg'));
  };
  scope.on(window, 'resize', paint);
  return { box, paint };
}

export function firstVisit(view, scope, app) {
  const { audio, store } = app;
  view.classList.add('ages-view');
  app.title('');
  const { box, paint } = coverArt(scope, view, { eye: 0 });
  let picked = false;
  const pick = (size, b) => {
    if (picked) return;
    picked = true;
    b.classList.add('picked');
    audio.good();
    const eye = box.querySelector('svg')?.classList;
    eye?.replace('eye-0', 'eye-2');
    scope.after(document.documentElement.classList.contains('calm') ? 400 : WAKE, () => {
      if (!store.profile) store.create({ name: 'Explorer', avatar: AVATARS[0], size });
      const { soundSet, lockSound } = store.settings;
      if (!['two', 'three'].includes(size) || soundSet || lockSound) return app.go('#/');
      const card = soundCard(scope, app);
      view.querySelector('.how-old').replaceWith(card);
      card.querySelector('h2').focus({ preventScroll: true });
    });
  };
  view.append(box,
    h('header', { class: 'topbar' }, h('h1', { class: 'map-title', tabindex: '-1' }, 'The Whale Who Forgot'), app.soundButton(scope)),
    h('section', { class: 'how-old' },
      h('h2', {}, HOW_OLD,
        app.iconButton(scope, 'speaker', 'Hear the ages', () => audio.say(`${HOW_OLD} ${AGES.map(([, , words]) => words).join('. ')}.`, { asked: true }))),
      agePicker(scope, pick)));
  paint();
  audio.say(HOW_OLD);
}
