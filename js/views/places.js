// Everything there is to play at this age, in groups. The second screen: the story comes first.
import { button, draw, h, pic } from '../engine/dom.js';
import { isBaby, isMisty, suggest } from '../engine/keeper.js';
import { allowed } from '../today.js';
import { PLAYS } from '../games/index.js';
import { spotArt } from '../scenes.js';
import { topbar } from './island.js';

const FAMILIES = [['cars', 'Little cars'], ['colour', 'Colours'], ['maths', 'Counting'], ['physics', 'Push and roll']];
// The machine whose picture stands for its group in the jump row: the one that says it plainest.
const SIGN = { cars: 'wash', maths: 'basket' };
const OONA = ['oona', "Oona's places"];
// From eight, the games that need planning come first, on a shelf of their own.
const PUZZLES = ['jam', 'drive', 'road', 'ramp', 'fix', 'wash'];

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
  const shelf = (id, title, tiles) => tiles.length > 0 && h('section', { class: `shelf shelf-${id}` },
    h('h2', { tabindex: '-1' }, title), h('ul', { class: 'tiles' }, tiles));
  // With this many games the page is long, so a row of pictures stays at the top and jumps to each group.
  const jumps = groups => h('div', { class: 'jumps', role: 'group', 'aria-label': 'Jump to' }, groups.map(([id, title, art]) =>
    button(scope, { class: `jump jump-${id}`, 'aria-label': title, title }, () => {
      app.audio.tap();
      const head = view.querySelector(`.shelf-${id} h2`);
      head.scrollIntoView({ block: 'start' });
      head.focus({ preventScroll: true });
    }, draw(art, 'jump-art'), h('span', { class: 'jump-name' }, title))));

  view.classList.add('shelves-view');
  app.title('All the places');
  // The youngest get big pictures, two across, cars first. Colouring, with its page picker and its
  // mixing table, starts at four.
  const older = state.size === 'big' || state.size === 'teen';
  const shown = PLAYS.filter(p => fits(p.id));
  const puzzles = older ? PUZZLES.map(id => shown.find(p => p.id === id)).filter(Boolean) : [];
  const groups = FAMILIES.map(([id, title]) => [id, title, shown.filter(p => p.family === id && !puzzles.includes(p))]).filter(g => g[2].length);
  // Older children meet Oona's places last.
  if (puzzles.length) groups.unshift(['puzzles', 'Puzzles', puzzles]);
  const story = () => shelf(...OONA, spots.map(spot));
  const family = groups.map(([id, title, list]) => shelf(id, title, [...list.map(play), ...(id === 'colour' ? [colouring] : [])]));
  const cars = shown.filter(p => p.family === 'cars').sort((a, b) => (b.id === 'drive') - (a.id === 'drive'));
  const shelves = small
    ? h('ul', { class: 'tiles big' }, cars.map(play), [...spots].sort((a, b) => (b.id === next) - (a.id === next)).map(spot), shown.filter(p => p.family !== 'cars').map(play))
    : older ? [...family, story()] : [story(), ...family];
  const signs = groups.map(([id, title, list]) => [id, title, (list.find(game => game.id === SIGN[id]) || list[0]).art()]);
  const oona = !small && [...OONA, spotArt(spots[0].id)];
  const bar = !small && jumps(older ? [...signs, oona] : [oona, ...signs]);
  view.append(...topbar(scope, app, true), ...(bar ? [bar] : []), h('nav', { class: 'shelves', 'aria-label': 'Games' }, shelves));
}
