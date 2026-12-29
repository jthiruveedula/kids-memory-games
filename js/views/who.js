// Switching players, and the grown-ups' form for adding or changing one.
import { button, draw, h, hold, pic } from '../engine/dom.js';
import { bandOf, isBaby } from '../engine/keeper.js';
import { AVATARS } from '../engine/store.js';
import { agePicker, HOW_OLD } from '../ages.js';
import { resting } from '../rest.js';
import { built } from '../island-pieces.js';
import { homeScene, skyOf } from '../scenes.js';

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
    current && h('p', { class: 'hint' }, 'The age sets how hard the rounds are. Shells and pictures are always kept.'),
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

const MOST = 8; // one animal each

// Any child can say who is here and how old they are. Nothing to solve: only taking a player away, and the
// grown-up settings, sit behind the question. Ages are never shown side by side.
export function who(view, scope, app) {
  const { store, audio } = app;
  view.classList.add('who-view');
  app.title('Who is playing');
  const body = h('section', { class: 'who' });
  const title = h('h1', { tabindex: '-1' });
  const show = (text, ...kids) => { view.classList[text === 'Who is playing?' ? 'add' : 'remove']('who-home'); title.textContent = text; body.replaceChildren(...kids); title.focus({ preventScroll: true }); audio.say(text); };
  const home = () => { audio.good(); app.go('#/'); };
  // Under four, a new player or a new age takes a held button: a stray tap changes nothing.
  const grown = (props, fn, ...kids) => {
    const run = () => { audio.tap(); fn(); };
    return isBaby(store.state.size) ? hold(scope, props, 1200, run, ...kids) : button(scope, props, run, ...kids);
  };

  const age = (onPick, current) => show(HOW_OLD, agePicker(scope, onPick, current));
  const animal = () => show('Pick your animal', h('div', { class: 'row players' },
    AVATARS.filter(a => !store.profiles.some(p => p.avatar === a)).map(a =>
      button(scope, { class: 'player', 'aria-label': a }, () => {
        audio.tap();
        age(size => { store.create({ name: 'Explorer', avatar: a, size }); home(); });
      }, pic(a)))));

  const { id, born } = store.profile;
  // Enough for one sitting stays enough: a new player or a new age is not a way round it.
  const free = !resting(store.current, Date.now(), store.settings);
  const room = store.profiles.length < MOST && AVATARS.some(a => !store.profiles.some(p => p.avatar === a));
  // The same sea and island as the start page, under the faces.
  const now = new Date(), sky = skyOf(now);
  view.classList.add(`sky-${sky.time}`);
  const sea = draw(homeScene(sky, { eye: 2, pieces: built(store.state), ride: store.profile.ride }), 'home-scene');

  show('Who is playing?',
    h('div', { class: 'row players' },
      store.profiles.map(p => button(scope, { class: 'player', 'aria-pressed': String(p.id === id) }, () => {
        if (p.id !== id) store.select(p.id);
        home();
      }, pic(p.avatar), h('span', { class: 'player-name' }, p.name))),
      free && room && grown({ class: 'player new-player', 'aria-label': 'New player', 'aria-description': isBaby(store.state.size) && 'Grown-ups: hold' }, animal, h('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), h('span', { class: 'player-name' }, 'New'))),
    free && !born ? grown({ class: 'btn quiet', 'aria-label': 'Change my age', 'aria-description': isBaby(store.state.size) && 'Grown-ups: hold' }, () => age(size => { store.edit({ size }); home(); }, store.state.size), 'Change my age') : '');
  view.append(h('header', { class: 'topbar' }, app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')), title), body, sea);
}
