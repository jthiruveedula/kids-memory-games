// The memory book: eight pages, and a last one once every piece is home.
import { button, draw, h } from '../engine/dom.js';
import { pieces, PIECES, totalPieces } from '../engine/keeper.js';
import { finale, page } from '../scenes.js';
import { FINALE, STORY } from '../story.js';

export function book(view, scope, app) {
  const { store, audio, games } = app;
  const state = store.state;
  const whole = totalPieces(state, games.map(g => g.id)) === games.length * PIECES;
  const count = games.length + (whole ? 1 : 0);
  let at = whole ? games.length : Math.max(0, games.findIndex(g => pieces(state, g.id) > 0));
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
    note.textContent = sound && voice && globalThis.speechSynthesis ? '' : 'Reading aloud is off. A grown-up can turn it on.';
    audio.say(words);
  }, 'Read to me');

  function paint() {
    const game = games[at];
    const n = game ? pieces(state, game.id) : 0;
    const title = game ? STORY[game.id].title : 'The whole memory';
    const lines = game ? STORY[game.id].lines.slice(0, n) : FINALE;
    const art = draw(game ? page(game.id, n) : finale(), 'memory-art');
    art.removeAttribute('aria-hidden');
    const missing = game && n < PIECES;
    const waiting = missing && `${PIECES - n} of ${PIECES} pieces still missing.`;
    words = [title, ...lines, waiting].filter(Boolean).join(' ');
    sheet.replaceChildren(
      h('h2', {}, title), art,
      h('div', { class: 'words' }, lines.map(t => h('p', {}, t)), waiting && h('p', { class: 'waiting' }, waiting),
        missing && button(scope, { class: 'btn quiet' }, () => app.go(`#/play/${game.id}`), `Go to ${game.place}`)));
    where.textContent = `Page ${at + 1} of ${count}`;
    prev.disabled = at === 0;
    next.disabled = at === count - 1;
    note.textContent = '';
  }
  function turn(by) {
    const to = Math.min(count - 1, Math.max(0, at + by));
    if (to === at) return;
    at = to;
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
