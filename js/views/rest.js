// Goodnight: the island is asleep. No clock and no lock, only a grown-up's held button to carry on.
import { button, draw, h, hold, pic } from '../engine/dom.js';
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

  view.append(
    h('h1', { tabindex: '-1' }, 'Night night'),
    button(scope, { class: 'sleeper-tap', 'aria-label': 'Say goodnight to Oona' }, () => audio.soft(), draw(sleepingOona(), 'sleeper-art')),
    ...(asleep.length ? [h('ul', { class: 'friends', 'aria-label': 'Friends asleep' }, asleep)] : []),
    h('p', { class: 'rest-line' }, 'Oona and her friends are fast asleep.'),
    hold(scope, { class: 'btn quiet wake', 'aria-label': 'Grown-ups: press and hold to carry on' }, 1500, () => {
      wake(player, Date.now());
      app.go('#/');
    }, pic('gear'), 'Grown-ups: hold to carry on'));

  audio.say('Night night. Oona is asleep.');
  scope.after(1200, () => audio.whale());
}
