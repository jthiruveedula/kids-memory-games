// Everything there is to play at this age, in groups. The second screen: the story comes first.
import { button, draw, h, pic } from '../engine/dom.js';
import { isBaby, isMisty, suggest } from '../engine/keeper.js';
import { allowed } from '../today.js';
import { PLAYS } from '../games/index.js';
import { spotArt } from '../scenes.js';
import { topbar } from './island.js';

const FAMILIES = [['wild', 'Creature friends'], ['cars', 'Little cars'], ['colour', 'Colours'], ['maths', 'Counting'], ['physics', 'Push and roll']];
// The machine whose picture stands for its group in the jump row: the one that says it plainest.
const SIGN = { wild: 'seek', cars: 'wash', colour: 'paint', maths: 'basket' };
// A sign has room for one word.
const SHORT = { wild: 'Friends', cars: 'Cars', physics: 'Push', oona: 'Oona' };
// The tile last opened from here, so that coming back from it finds the same spot.
let left = null;
const OONA = ['oona', "Oona's places"];
// From eight, the games that need planning come first, on a shelf of their own.
const PUZZLES = ['mirrors', 'lab', 'lanterns', 'jam', 'drive', 'road', 'ramp', 'fix', 'wash'];

// Each shelf is a land, known by the shape of its skyline as much as by its name. The middle of a strip
// holds it on a narrow screen. Scenery repeats every 400 so a wide screen has it to the edges, while
// ground, and whatever there is only one of, is drawn once.
const land = (sky, under, scene, over = '') => `<svg viewBox="0 0 400 48" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><rect class="f-${sky}" x="-400" y="-20" width="1200" height="80"/><g stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${under}${[-400, 0, 400].map(x => `<g transform="translate(${x} 0)">${scene}</g>`).join('')}${over}</g></svg>`;
// One stretch of ground 400 long that ends as high as it began, laid three times as a single shape.
const ground = (cls, y, stretch) => `<path class="${cls}" d="M-404 60V${y}h4${stretch.repeat(3)}h4V60Z"/>`;
const LAND = {
  // pointed pines and round bushes
  wild: land('sky', '',
    '<path class="f-moss s-ink" d="M84 44 102 8 120 44ZM236 44 251 14 266 44ZM24 44 40 12 56 44Z"/>'
    + '<path class="f-leaf s-ink" d="M136 44c-4-14 12-22 20-13 4-14 28-13 29 2 11-5 20 3 17 11ZM284 44c-3-12 10-18 18-11 5-12 26-9 24 4 10-2 14 3 13 7ZM360 44c0-13 22-17 30-2Z"/>',
    ground('f-leaf s-ink', 42, 'h400')),
  // a full round moon, sparkles and rooftops of hills
  puzzles: land('navy', '',
    '<path class="f-sun" d="M112 8q2 10 12 12-10 2-12 12-2-10-12-12 10-2 12-12ZM289 14q1.5 7.500 9 9-7.500 1.500-9 9-1.500-7.500-9-9 7.500-1.500 9-9ZM166 10q1 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5ZM44 12q2 8 10 10-8 2-10 10-2-8-10-10 8-2 10-10Z"/>',
    ground('f-plum s-ink', 35, 'l34-9 30 12 26-9 38 11 30-8 32 7 34-4 30 6 34-14 36 12 34-8 42 14')
    + '<circle class="f-foam s-ink" cx="208" cy="26" r="16"/><g class="f-stone"><circle cx="201" cy="21" r="4.500"/><circle cx="216" cy="29" r="3.500"/><circle cx="204" cy="35" r="2.500"/></g>'),
  // box houses with round windows along a road
  cars: land('sky', '',
    '<path class="f-amber s-ink" d="M92 40V14h38v26ZM222 40V18h46v22ZM330 40V16h34v24Z"/><path class="f-red s-ink" d="M140 40V22h44v18ZM30 40V20h40v20Z"/><path class="f-pink s-ink" d="M280 40V8h34v32Z"/>'
    + '<g class="f-foam s-ink"><circle cx="111" cy="25" r="6"/><circle cx="153" cy="31" r="4.500"/><circle cx="171" cy="31" r="4.500"/><circle cx="236" cy="29" r="5"/><circle cx="254" cy="29" r="5"/><circle cx="297" cy="19" r="6"/><circle cx="50" cy="29" r="5"/><circle cx="347" cy="27" r="5"/></g>',
    ground('f-stone s-ink', 39, 'h400') + '<path class="s-foam" fill="none" stroke-dasharray="12 8" d="M-400 44h1200"/>'),
  // rolling hills and flowers with round petals
  colour: land('sky',
    ground('f-moss s-ink', 30, 'c40-24 82-22 122 0 34-28 100-30 142-2 40-22 96-20 136 2')
    + ground('f-leaf s-ink', 40, 'c60-16 120-6 170 2 66-22 140-18 230-2'),
    [[108, 22], [206, 28], [300, 20], [44, 28]].map(([x, y]) => `<path class="s-ink" fill="none" d="M${x} ${y + 8}v14"/><g class="f-pink s-ink">${[[0, -7], [7, -2], [4, 6], [-4, 6], [-7, -2]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="5"/>`).join('')}</g><circle class="f-sun s-ink" cx="${x}" cy="${y}" r="4.5"/>`).join('')),
  // dunes, a cactus and half a sun
  maths: land('sand',
    '<path class="f-sun s-ink" d="M184 33a24 24 0 0 1 48 0q-12 5-24 2t-24-2Z"/><path class="s-amber" fill="none" stroke-width="3" d="M186 16l-4-4M230 16l4-4"/>'
    + ground('f-amber s-ink', 36, 'q48-18 108 0 40 12 76 2 26-8 60 2 56-30 116-8 24 8 40 4'),
    '<path class="f-moss s-ink" d="M116 44V13a6 6 0 0 1 12 0v13h4v-7a4.500 4.500 0 0 1 9 0v11q0 4-4 4h-9v10ZM116 34h-9q-4 0-4-4v-9a4.500 4.500 0 0 1 9 0v5h4ZM292 40V20a5 5 0 0 1 10 0v5h5v-5a3.500 3.500 0 0 1 7 0v8q0 4-4 4h-8v8Z"/>'),
  // a ringed planet, small moons and ground full of craters
  physics: land('ink', ground('f-stone s-foam', 38, 'q40-7 90 0t108-1 112 1 90 0'),
    '<g class="f-foam"><circle cx="118" cy="18" r="7"/><circle cx="288" cy="13" r="5"/><circle cx="42" cy="22" r="4"/><circle cx="154" cy="8" r="2"/><circle cx="256" cy="28" r="2"/><circle cx="344" cy="10" r="2"/></g>'
    + '<g class="f-navy"><ellipse cx="112" cy="43" rx="13" ry="3.500"/><ellipse cx="172" cy="45" rx="7" ry="2.500"/><ellipse cx="248" cy="42" rx="15" ry="4"/><ellipse cx="320" cy="44" rx="9" ry="3"/><ellipse cx="40" cy="44" rx="10" ry="3"/></g>',
    '<circle class="f-sea s-foam" cx="204" cy="23" r="13"/><path class="s-sun" fill="none" stroke-width="3.500" d="M191 19c-16 5-20 12-9 13 11 2 35-5 44-12 8-7 2-10-9-8"/>'),
  // waves and a small island with a palm
  oona: land('sky', ground('f-sea s-ink', 36, 'q12.500-16 25 0'.repeat(16)),
    '<path class="s-foam" fill="none" d="M20 44q8-5 16 0M112 43q8-5 16 0M262 44q8-5 16 0M340 43q8-5 16 0"/>',
    '<path class="f-sand s-ink" d="M174 40q10-9 20-7 13-7 25-1 12-1 19 8-10 5-32 4t-32-4Z"/><path class="s-wood" fill="none" stroke-width="4" d="M206 32q-3-12 3-21"/><path class="f-leaf s-ink" d="M209 11q-13-9-23 3 13-4 23-3ZM209 11q11-11 24-1-13-2-24 1ZM209 11q-2-9-13-9 9 3 13 9ZM209 11q10 1 12 12-6-9-12-12Z"/>'),
};

export function places(view, scope, app) {
  const { state } = app.store, now = Date.now();
  const fits = allowed(state.size);
  const small = state.size == null || isBaby(state.size);
  const spots = app.games.filter(g => fits(g.id));
  const next = suggest(state, spots.map(g => g.id), now);
  const tile = ({ href, name, art, label = name, cls = '', lead, extra }) => {
    const link = h('a', { class: `tile ${cls}`, href, 'aria-label': label }, art, h('span', { class: 'tile-name' }, lead, name), extra);
    scope.on(link, 'click', () => {
      app.audio.tap();
      app.from = href;
      left = { href, player: app.store.current, top: Boolean(link.closest('.go-first')) };
    });
    // A key still held from the way back must not open the game again.
    scope.on(link, 'keydown', e => { if (e.repeat) e.preventDefault(); });
    return h('li', {}, link);
  };
  // `here` is for the one card at the top; in its own land a place looks like any other.
  const spot = (g, here = false) => {
    const misty = isMisty(state, g.id, now);
    return tile({
      href: `#/play/${g.id}`, name: g.place, art: draw(spotArt(g.id), 'tile-art'), cls: `${misty ? 'misty' : ''}${here ? ' next' : ''}`,
      label: `${g.place}. ${g.title}.${misty ? ' Foggy, visit again.' : ''}${here ? ' Pim says: go here.' : ''}`,
      lead: here && h('span', { class: 'go-lead' }, 'Go here'),
      extra: here && pic('puffin', 'perch'),
    });
  };
  const play = p => tile({ href: `#/play/${p.id}`, name: p.title, art: draw(p.art(), 'tile-art') });
  const picture = src => h('span', { class: 'pic tile-art' }, h('img', { src, alt: '', width: 560, height: 420, loading: 'lazy', decoding: 'async' }));
  const colouring = tile({ href: 'coloring/', name: 'Colouring', art: picture('images/home/game-colouring.webp') });
  // The six driving, sailing and flying games are a site of their own, published beside this one.
  const realWorld = tile({ href: '../real-world-games/', name: 'Real World Games', art: picture('images/home/game-real-world.webp') });
  const shelf = (id, title, tiles) => tiles.length > 0 && h('section', { class: `shelf shelf-${id}` },
    draw(LAND[id], 'land'), h('h2', { tabindex: '-1' }, title),
    // Where the row of signs does not stay in sight, every land has a way back up to it.
    button(scope, { class: 'shelf-up', 'aria-label': 'Back to the signs' }, () => {
      app.audio.tap();
      scrollTo(0, 0);
      view.querySelector(`.jump-${id}`).focus({ preventScroll: true });
    }, pic('up')),
    h('ul', { class: 'tiles' }, tiles));
  // With this many games the page is long, so a row of pictures stays at the top and jumps to each group.
  const jumps = groups => h('div', { class: 'jumps', role: 'group', 'aria-label': 'Jump to' }, groups.map(([id, title, art]) =>
    button(scope, { class: `jump jump-${id}`, 'aria-label': title, title }, () => {
      app.audio.tap();
      const head = view.querySelector(`.shelf-${id} h2`);
      head.scrollIntoView({ block: 'start' });
      head.focus({ preventScroll: true });
    }, draw(art, 'jump-art'), h('span', { class: 'jump-name' }, SHORT[id] ?? title))));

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
  const story = () => shelf(...OONA, spots.map(g => spot(g)));
  const family = groups.map(([id, title, list]) => shelf(id, title, [...(id === 'cars' ? [realWorld] : []), ...list.map(play), ...(id === 'colour' ? [colouring] : [])]));
  const cars = shown.filter(p => p.family === 'cars').sort((a, b) => (b.id === 'drive') - (a.id === 'drive'));
  // Creature friends come right after Drive Home for the youngest, and first of the lands until eight.
  const wild = shown.filter(p => p.family === 'wild');
  cars.splice(1, 0, ...wild);
  const w = groups[0]?.[0] === 'wild' ? 1 : 0;
  const shelves = small
    ? h('ul', { class: 'tiles big' }, cars.map(play), realWorld, [...spots].sort((a, b) => (b.id === next) - (a.id === next)).map(g => spot(g)), shown.filter(p => p.family !== 'cars' && p.family !== 'wild').map(play))
    : older ? [...family, story()] : [...family.slice(0, w), story(), ...family.slice(w)];
  const signs = groups.map(([id, title, list]) => [id, title, (list.find(game => game.id === SIGN[id]) || list[0]).art()]);
  const oona = !small && [...OONA, spotArt(spots[0].id)];
  const bar = !small && jumps(older ? [...signs, oona] : [...signs.slice(0, w), oona, ...signs.slice(w)]);
  // Wherever its land is, the place to go next is also the first thing on the screen.
  const first = spots.find(g => g.id === next);
  const go = first && h('ul', { class: 'tiles go-first', 'aria-label': 'Go here' }, spot(first, true));
  view.append(...topbar(scope, app, true), ...(bar ? [bar] : []), ...(go ? [go] : []), h('nav', { class: 'shelves', 'aria-label': 'Games' }, shelves));
  // The shape of each drawing, for the styles that size it.
  view.querySelectorAll('.tile-art > svg').forEach(s => s.style.setProperty('--ratio', s.viewBox.baseVal.width / s.viewBox.baseVal.height));

  const was = left?.player === app.store.current ? left : null;
  left = null;
  const find = from => was && view.querySelector(`${from} a[href="${was.href}"]`);
  const back = (was?.top && find('.go-first')) || find('.shelves');
  // After the screen has put the focus on its name.
  if (back) scope.after(0, () => {
    back.scrollIntoView({ block: 'center' });
    back.focus({ preventScroll: true });
  });
}
