// Switching players, and the grown-ups' form for adding or changing one.
import { button, h, pic } from '../engine/dom.js';
import { bandOf } from '../engine/keeper.js';
import { AVATARS } from '../engine/store.js';
import { gate } from '../gate.js';

const SIZES = [['two', '2', 'years'], ['three', '3', 'years'], ['little', 'Little', '4 to 5'], ['middle', 'Middle', '6 to 7'], ['big', 'Big', '8 to 10'], ['teen', 'Teen', '11 to 15']];
const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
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
  const born = h('input', { type: 'date', id: 'player-born', max: today(), autocomplete: 'off', 'aria-describedby': 'born-hint' });
  born.value = current?.born ?? '';
  const nameBox = h('input', { type: 'text', id: 'player-name', maxlength: '12', autocomplete: 'off', placeholder: 'Explorer', enterkeyhint: 'done' });
  nameBox.value = current?.name ?? '';
  const taken = app.store.profiles.map(p => p.avatar);
  const free = AVATARS.find(a => !taken.includes(a)) ?? AVATARS[0];
  const fixed = h('label', { class: 'switch-line' }, h('input', { type: 'checkbox', checked: current?.fixed === true }), ' Keep this age even after a birthday');
  const root = h('div', { class: 'profile-form' },
    choices('animals', 'Animal picture', AVATARS.map(a => radio('avatar', a, current ? a === current.avatar : a === free, a, pic(a)))),
    h('div', { class: 'field' },
      h('label', { for: 'player-born' }, 'Birthday'), born,
      h('p', { class: 'hint', id: 'born-hint' }, 'The games grow with the child from this date. It stays on this device.')),
    choices('sizes', 'Games for this age', SIZES.map(([v, word, ages]) =>
      radio('size', v, v === size, `${word}, ${ages}`, h('span', { class: 'size-word' }, word), h('span', {}, ages)))),
    h('div', { class: 'field' },
      h('label', { for: 'player-name' }, 'Nickname'), nameBox,
      h('div', { class: 'row nicknames' }, NICKNAMES.map(n => button(scope, { class: 'btn quiet' }, () => { nameBox.value = n; }, n))),
      h('p', { class: 'hint' }, 'Please use a nickname, not a real name. It stays on this device.')),
    current && h('p', { class: 'hint' }, 'A younger age starts each game again at that age’s level. An older one only moves games up. Shells and pictures are kept.'),
    fixed);
  // The date chooses the age until a grown-up picks a different one by hand.
  const follow = () => {
    const band = bandOf(born.value);
    if (band && !fixed.querySelector('input').checked) root.querySelector(`input[name="size"][value="${band}"]`).checked = true;
  };
  scope.on(born, 'change', follow);
  scope.on(fixed, 'change', follow);
  scope.on(root, 'change', e => {
    if (e.target.name === 'size') fixed.querySelector('input').checked = bandOf(born.value) !== null && bandOf(born.value) !== e.target.value;
  });
  const done = () => {
    const chosen = n => root.querySelector(`input[name="${n}"]:checked`).value;
    const player = { name: nameBox.value.trim().slice(0, 12) || 'Explorer', avatar: chosen('avatar'), size: chosen('size'),
      born: bandOf(born.value) ? born.value : '', fixed: fixed.querySelector('input').checked };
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
  const open = () => body.replaceChildren(
    h('div', { class: 'row players' }, store.profiles.map(p => {
      const playing = p.id === current;
      const face = [pic(p.avatar), h('span', { class: 'player-name' }, p.name), h('span', {}, playing ? 'playing now' : 'play as')];
      return playing
        ? button(scope, { class: 'player', 'aria-pressed': 'true' }, () => { app.audio.tap(); app.go('#/'); }, ...face)
        : button(scope, { class: 'player', 'aria-pressed': 'false' },
          () => { store.select(p.id); app.audio.good(); app.go('#/'); }, ...face);
    })),
    button(scope, { class: 'btn quiet' }, () => app.go('#/grownups'), 'Add or change players'));
  // An older child's games suit an older child, so a grown-up opens this door.
  gate(body, scope, open);
  view.append(
    h('header', { class: 'topbar' },
      app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')),
      h('h1', { tabindex: '-1' }, 'Who is playing?')),
    body);
  app.audio.say('Ask a grown-up to help.');
}
