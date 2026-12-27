// Everything there is to play at this age, in groups. The second screen: the story comes first.
import { draw, h, pic } from '../engine/dom.js';
import { isBaby, isMisty, suggest } from '../engine/keeper.js';
import { allowed } from '../today.js';
import { PLAYS } from '../games/index.js';
import { spotArt } from '../scenes.js';
import { topbar } from './island.js';

const FAMILIES = [['cars', 'Little cars'], ['colour', 'Colours'], ['maths', 'Counting'], ['physics', 'Push and roll']];

export function places(view, scope, app) {
  const { state } = app.store, now = Date.now();
  const fits = allowed(state.size);
  const small = state.size == null || isBaby(state.size);
  const spots = app.games.filter(g => fits(g.id));
  const next = suggest(state, spots.map(g => g.id), now);
  const tile = ({ href, name, art, label = name, cls = '', extra }) => {
    const link = h('a', { class: `tile ${cls}`, href, 'aria-label': label }, art, h('span', { class: 'tile-name' }, name), extra);
    scope.on(link, 'click', () => app.audio.tap());
    return h('li', {}, link);
  };
  const spot = g => {
    const misty = isMisty(state, g.id, now), here = g.id === next;
    return tile({
      href: `#/play/${g.id}`, name: g.place, art: draw(spotArt(g.id), 'tile-art'), cls: `${misty ? 'misty' : ''}${here ? ' next' : ''}`,
      label: `${g.place}. ${g.title}.${misty ? ' Foggy, visit again.' : ''}${here ? ' Pim says: go here.' : ''}`,
      extra: here && pic('puffin', 'perch'),
    });
  };
  const play = p => tile({ href: `#/play/${p.id}`, name: p.title, art: draw(p.art(), 'tile-art') });
  const colouring = tile({ href: 'coloring/', name: 'Colouring',
    art: h('img', { class: 'tile-art', src: 'images/home/game-colouring.webp', alt: '', width: 560, height: 420, loading: 'lazy', decoding: 'async' }) });
  const shelf = (title, tiles) => tiles.length > 0 && h('section', { class: 'shelf' }, h('h2', {}, title), h('ul', { class: 'tiles' }, tiles));

  view.classList.add('shelves-view');
  app.title('All the places');
  // The youngest get one row of pictures to push sideways, with the place to go first. Colouring, with
  // its page picker and its mixing table, starts at four.
  const shelves = small
    ? h('ul', { class: 'tiles row' }, [...spots].sort((a, b) => (b.id === next) - (a.id === next)).map(spot), PLAYS.filter(p => fits(p.id)).map(play))
    : [shelf("Oona's places", spots.map(spot)), ...FAMILIES.map(([family, title]) => shelf(title,
      [...PLAYS.filter(p => p.family === family && fits(p.id)).map(play), ...(family === 'colour' ? [colouring] : [])]))];
  view.append(...topbar(scope, app, true), h('nav', { class: 'shelves', 'aria-label': 'Games' }, shelves));
}
