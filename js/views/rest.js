// Goodnight: the island is asleep. No clock, only a grown-up's question to carry on.
import { button, draw, h, hold, pic } from '../engine/dom.js';
import { gate } from '../gate.js';
import { GAMES, PLAYS } from '../games/index.js';
import { friends, rest, wake } from '../rest.js';
import { sleepingOona, spotArt } from '../scenes.js';

export function restView(view, scope, app) {
  const { store, audio } = app;
  const player = store.current;
  view.classList.add('rest-view');
  app.title('Goodnight');
  rest(player, Date.now());

  // The friends seen today are asleep too.
  const asleep = friends(player).slice(-4).map(id => {
    const place = GAMES.find(g => g.id === id);
    const toy = PLAYS.find(p => p.id === id);
    return (place || toy) && h('li', {}, draw(place ? spotArt(id) : toy.art(), 'friend-art'));
  }).filter(Boolean);

  // The hold keeps stray taps out; the question keeps the choice with a grown-up.
  const doors = h('div', { class: 'wake-gate' });
  const ask = () => {
    gate(doors, scope, () => { wake(player, Date.now()); app.go('#/'); });
    doors.querySelector('input')?.focus();
  };
  view.append(
    h('h1', { tabindex: '-1' }, 'Night night'),
    button(scope, { class: 'sleeper-tap', 'aria-label': 'Say goodnight to Oona' }, () => audio.soft(), draw(sleepingOona(), 'sleeper-art')),
    ...(asleep.length ? [h('ul', { class: 'friends', 'aria-label': 'Friends asleep' }, asleep)] : []),
    h('p', { class: 'rest-line' }, 'Oona and her friends are fast asleep.'),
    hold(scope, { class: 'btn quiet wake', 'aria-label': 'Grown-ups: press and hold to carry on' }, 1500, ask, pic('gear'), 'Grown-ups: hold to carry on'),
    doors);

  audio.say('Night night. Oona is asleep.');
  scope.after(1200, () => audio.whale());
}
