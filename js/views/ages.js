// The first thing anyone sees: Oona asleep, and one question. One tap picks an age, wakes her and starts the story.
import { draw, h } from '../engine/dom.js';
import { AVATARS } from '../engine/store.js';
import { AGES, agePicker, HOW_OLD } from '../ages.js';
import { coverScene, coverShape } from '../scenes.js';

const WAKE = 1300; // long enough to see her eye open

// Paints the big whale behind a view and again whenever the window changes. `after` gets the drawing each time.
export function coverArt(scope, view, options, after) {
  const box = h('div', { class: 'cover', 'aria-hidden': 'true' });
  let last;
  const paint = () => {
    const shape = coverShape(view.clientWidth || innerWidth, view.clientHeight || innerHeight);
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
      app.go('#/');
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
