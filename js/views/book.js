// The memory book: a page for each place, going round and round. Every page can always be read, and every trip
// adds to its picture, so there is no last page and no page is ever finished.
import { button, draw, h } from '../engine/dom.js';
import { pieces } from '../engine/keeper.js';
import { page } from '../scenes.js';
import { STORY } from '../story.js';

export function book(view, scope, app) {
  const { store, audio, games } = app;
  const state = store.state;
  let at = Math.max(0, games.findIndex(g => pieces(state, g.id) > 0));
  view.classList.add('book-view');
  app.title('Memory book');

  const sheet = h('section', { class: 'sheet' });
  const where = h('p', { class: 'where', 'aria-live': 'polite' });
  const prev = app.iconButton(scope, 'left', 'Page back', () => turn(-1));
  const next = app.iconButton(scope, 'right', 'Next page', () => turn(1));
  let words = '';
  const note = h('p', { class: 'note', role: 'status' });
  const read = button(scope, { class: 'btn' }, () => {
    const { sound, voice } = store.settings;
    note.textContent = !sound ? 'Sound is off. A grown-up can turn it on.'
      : voice && globalThis.speechSynthesis ? '' : 'Reading aloud is off. A grown-up can turn it on.';
    audio.say(words);
  }, 'Read to me');

  function paint() {
    const game = games[at];
    const { title, lines } = STORY[game.id];
    const art = draw(page(game.id, pieces(state, game.id)), 'memory-art');
    art.removeAttribute('aria-hidden');
    words = [title, ...lines].join(' ');
    sheet.replaceChildren(
      h('h2', {}, title), art,
      h('div', { class: 'words' }, lines.map(t => h('p', {}, t)),
        button(scope, { class: 'btn quiet' }, () => app.go(`#/play/${game.id}`), `Go to ${game.place}`)));
    where.textContent = game.place;
    note.textContent = '';
  }
  function turn(by) {
    at = (at + by + games.length) % games.length;
    audio.hush();
    audio.tap();
    paint();
  }
  scope.on(document, 'keydown', e => {
    if (e.key === 'ArrowLeft') turn(-1);
    else if (e.key === 'ArrowRight') turn(1);
  });

  view.append(
    h('header', { class: 'topbar' },
      app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')),
      h('h1', { tabindex: '-1' }, 'Memory book'),
      app.soundButton(scope)),
    sheet,
    h('div', { class: 'turner' }, prev, read, next),
    where, note);
  paint();
}
