// Switching players, and the grown-ups' form for adding or changing one.
import { button, h, pic } from '../engine/dom.js';
import { AVATARS } from '../engine/store.js';

const SIZES = [['two', '2', 'years'], ['three', '3', 'years'], ['little', 'Little', '4 to 5'], ['middle', 'Middle', '6 to 7'], ['big', 'Big', '8 to 10']];
const NICKNAMES = ['Otter', 'Pebble', 'Acorn', 'Comet', 'Puddle', 'Bubble'];

function choices(name, legend, options) {
  return h('fieldset', { class: `choices ${name}` }, h('legend', {}, legend), h('div', { class: 'row' }, options));
}
const radio = (name, value, checked, label, ...kids) => h('label', { class: 'choice' },
  h('input', { type: 'radio', name, value, checked, 'aria-label': label }), h('span', { class: 'face' }, kids));

// A div, not a <form>: the page policy forbids form submission.
// Only the grown-ups page shows this, behind its question, so a child cannot type a real name alone.
// With `current` it changes the player who is playing now; without, it adds one.
export function profileForm(scope, app, onDone, current) {
  const size = current ? app.store.state.size : 'little';
  const nameBox = h('input', { type: 'text', id: 'player-name', maxlength: '12', autocomplete: 'off', placeholder: 'Explorer', enterkeyhint: 'done' });
  nameBox.value = current?.name ?? '';
  const root = h('div', { class: 'profile-form' },
    choices('animals', 'Animal picture', AVATARS.map((a, i) => radio('avatar', a, current ? a === current.avatar : i === 0, a, pic(a)))),
    choices('sizes', 'Age of the child', SIZES.map(([v, word, ages]) =>
      radio('size', v, v === size, `${word}, ${ages}`, h('span', { class: 'size-word' }, word), h('span', {}, ages)))),
    h('div', { class: 'field' },
      h('label', { for: 'player-name' }, 'Nickname'), nameBox,
      h('div', { class: 'row nicknames' }, NICKNAMES.map(n => button(scope, { class: 'btn quiet' }, () => { nameBox.value = n; }, n))),
      h('p', { class: 'hint' }, 'Please use a nickname, not a real name. It stays on this device.')),
    current && h('p', { class: 'hint' }, 'A new age starts each game again at that age’s level. Pictures found are kept.'));
  const done = () => {
    const chosen = n => root.querySelector(`input[name="${n}"]:checked`).value;
    const player = { name: nameBox.value.trim().slice(0, 12) || 'Explorer', avatar: chosen('avatar'), size: chosen('size') };
    if (current) app.store.edit(player); else app.store.create(player);
    app.audio.good();
    onDone();
  };
  scope.on(nameBox, 'keydown', e => { if (e.key === 'Enter') done(); });
  root.append(button(scope, { class: 'btn' }, done, current ? 'Save changes' : 'Add this player'));
  return root;
}

export function who(view, scope, app) {
  const { store } = app;
  view.classList.add('who-view');
  app.title('Who is playing');
  const current = store.profile.id;
  const body = h('section', { class: 'who' });
  body.append(
    h('div', { class: 'row players' }, store.profiles.map(p => button(scope,
      { class: 'player', 'aria-pressed': String(p.id === current) },
      () => { store.select(p.id); app.audio.tap(); app.go('#/'); },
      pic(p.avatar), h('span', { class: 'player-name' }, p.name), p.id === current && h('span', {}, 'playing now')))),
    button(scope, { class: 'btn quiet' }, () => app.go('#/grownups'), 'Grown-ups: add or change players'));
  view.append(
    h('header', { class: 'topbar' },
      app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')),
      h('h1', { tabindex: '-1' }, 'Who is playing?')),
    body);
  app.audio.say('Who is playing?');
}
