// Who is playing: the opening story, making a player, and switching players.
import { button, draw, h, pic } from '../engine/dom.js';
import { AVATARS } from '../engine/store.js';
import { introScene } from '../scenes.js';
import { INTRO } from '../story.js';

const SIZES = [['little', 'Little', '4 to 5'], ['middle', 'Middle', '6 to 7'], ['big', 'Big', '8 to 10']];

function choices(name, legend, options) {
  return h('fieldset', { class: `choices ${name}` }, h('legend', {}, legend), h('div', { class: 'row' }, options));
}
const radio = (name, value, checked, label, ...kids) => h('label', { class: 'choice' },
  h('input', { type: 'radio', name, value, checked, 'aria-label': label }), h('span', { class: 'face' }, kids));

// A div, not a <form>: the page policy forbids form submission.
export function profileForm(scope, app, onDone) {
  const nameBox = h('input', { type: 'text', id: 'player-name', maxlength: '12', autocomplete: 'off', placeholder: 'Explorer', enterkeyhint: 'done' });
  const root = h('div', { class: 'profile-form' },
    choices('animals', 'Pick your animal', AVATARS.map((a, i) => radio('avatar', a, i === 0, a, pic(a)))),
    choices('sizes', 'How big are you?', SIZES.map(([v, word, ages], i) =>
      radio('size', v, i === 0, `${word}, ${ages}`, h('span', { class: 'size-word' }, word), h('span', {}, ages)))),
    h('div', { class: 'field' },
      h('label', { for: 'player-name' }, 'Nickname, if you like'), nameBox,
      h('p', { class: 'hint' }, 'Use a nickname. It stays on this device.')));
  const done = () => {
    const chosen = n => root.querySelector(`input[name="${n}"]:checked`).value;
    app.store.create({ name: nameBox.value.trim().slice(0, 12) || 'Explorer', avatar: chosen('avatar'), size: chosen('size') });
    app.audio.good();
    onDone();
  };
  scope.on(nameBox, 'keydown', e => { if (e.key === 'Enter') done(); });
  root.append(button(scope, { class: 'btn' }, done, 'Start exploring'));
  return root;
}

export function firstRun(view, scope, app) {
  view.classList.add('intro-view');
  app.title('Welcome');
  let at = 0, shown = 0;
  const step = () => {
    const art = draw(introScene(at), 'memory-art');
    art.removeAttribute('aria-hidden');
    const next = button(scope, { class: 'btn' }, () => {
      // A fast double tap must not skip a story page.
      if (performance.now() - shown < 400) return;
      app.audio.tap();
      if (++at < INTRO.length) { step(); view.querySelector('.btn').focus(); }
      else create();
    }, 'Next');
    view.replaceChildren(h('section', { class: 'intro' },
      h('h1', { tabindex: '-1' }, 'The Whale Who Forgot'),
      art,
      h('p', { class: 'memory-line', 'aria-live': 'polite' }, INTRO[at]),
      h('div', { class: 'row' }, next, button(scope, { class: 'btn quiet' }, create, 'Skip'))));
    app.audio.say(INTRO[at]);
    shown = performance.now();
  };
  const create = () => {
    app.audio.hush();
    const heading = h('h1', { tabindex: '-1' }, 'Who is exploring?');
    view.replaceChildren(h('section', { class: 'intro make' }, heading,
      profileForm(scope, app, () => app.go(location.hash.startsWith('#/play/') ? location.hash : '#/'))));
    heading.focus({ preventScroll: true });
    app.audio.say('Who is exploring? Pick your animal.');
  };
  step();
}

export function who(view, scope, app) {
  const { store } = app;
  view.classList.add('who-view');
  app.title('Who is playing');
  const current = store.profile.id;
  const body = h('section', { class: 'who' });
  const list = () => body.replaceChildren(
    h('div', { class: 'row players' }, store.profiles.map(p => button(scope,
      { class: 'player', 'aria-pressed': String(p.id === current) },
      () => { store.select(p.id); app.audio.tap(); app.go('#/'); },
      pic(p.avatar), h('span', { class: 'player-name' }, p.name), p.id === current && h('span', {}, 'playing now')))),
    button(scope, { class: 'btn quiet' }, () => {
      body.replaceChildren(profileForm(scope, app, () => app.go('#/')), button(scope, { class: 'btn quiet' }, list, 'Cancel'));
      body.querySelector('input').focus();
    }, 'New player'));
  view.append(
    h('header', { class: 'topbar' },
      app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')),
      h('h1', { tabindex: '-1' }, 'Who is playing?')),
    body);
  list();
  app.audio.say('Who is playing?');
}
