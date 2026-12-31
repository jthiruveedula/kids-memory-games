// What each game adds to Oona's island once it has been finished. Pure strings, importable in Node.
// A piece is drawn standing on (0, 0), at most 72 wide and 66 tall. Every game has its own spot,
// so a piece never moves and two never cover each other.
import { place } from './art.js';

const P = (c, d) => `<path class="f-${c}" d="${d}"/>`;
const C = (c, x, y, r) => `<circle class="f-${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const E = (c, x, y, rx, ry) => `<ellipse class="f-${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const R = (c, x, y, w, h, r = 0) => `<rect class="f-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (c, d, w = 4) => `<path class="s-${c}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const many = (list, fn) => list.map(a => fn(...[].concat(a))).join('');
const plot = (c = 'sand') => E(c, 0, -2, 32, 7);
const wheel = (x, y, r) => C('ink', x, y, r) + C('stone', x, y, r * 0.4);

// Columns and rows on the island's back (the rows are 68 apart, the columns 78); the last two sit right of the back row, clear of the speech bubble.
// The hilltop row stands between the columns of the row below it.
const row = (y, x, n) => Array.from({ length: n }, (_, i) => [x + i * 78, y]);
export const SPOTS = [...row(216, 430, 5), ...row(284, 352, 8), ...row(352, 313, 9), ...row(420, 470, 7), [816, 230], [894, 230], [352, 216], [278, 288], [313, 420], [392, 420],
  ...row(160, 547, 4), [469, 160], [664, 106]];
const SKY_LEFT = 29, SKY_RIGHT = 30; // fixed, so spots added later never move the moth or the fireflies

// id: [spot, picture]
const PIECES = {
  // a great shell on the sand
  shells: [20, () => plot() + place('shell', 0, -30, 0.66)],
  // a lily pond with a frog
  frogs: [13, () => E('sea', 0, -8, 34, 12) + E('leaf', -16, -7, 11, 4) + place('frog', 6, -28, 0.48)],
  fireflies: [SKY_RIGHT, () => many([[-24, -20], [4, -44], [22, -14], [-8, -6], [30, -40]], (x, y) => C('sun', x, y, 6) + C('foam', x, y, 2.5))],
  // a tree with the magpie on top
  magpie: [6, () => plot('moss') + R('wood', -4, -28, 8, 26, 3) + C('moss', -12, -32, 15) + C('moss', 12, -32, 15) + place('magpie', 2, -48, 0.4)],
  // a plank bridge over a stream
  bridge: [23, () => E('sea', 0, -6, 34, 10) + P('wood', 'M-32-6Q0-44 32-6H20Q0-26-20-6Z') + L('sand', 'M-22-17l5 5M-8-24l2 7M8-24l-2 7M22-17l-5 5', 3) +
    L('wood', 'M-28-20Q0-54 28-20M-28-20v12M0-37v14M28-20v12', 4)],
  // the crab's own rock, with a flag
  crab: [27, () => plot() + place('rock', 10, -16, 0.5) + L('wood', 'M20-28V-58', 4) + P('red', 'M20-58L36-52L20-45Z') + place('crab', -12, -20, 0.46)],
  bottles: [8, () => plot() + place('bottle', 0, -31, 0.64)],
  moth: [SKY_LEFT, () => place('moth', 0, -30, 0.72)],
  // a barrier that lets the cars out
  jam: [15, () => plot('stone') + R('navy', -28, -34, 12, 32, 3) + C('sun', -22, -40, 6) + R('foam', -18, -30, 48, 10, 4) +
    R('red', -8, -30, 9, 10) + R('red', 12, -30, 9, 10) + R('navy', 26, -20, 5, 18, 2)],
  // a signpost that knows the way home
  road: [2, () => plot() + R('wood', -4, -58, 8, 56, 3) + P('foam', 'M-2-56H24L34-47L24-38H-2Z') + P('sun', 'M2-34H-24L-34-25L-24-16H2Z') +
    L('ink', 'M6-47h16M-22-25h16', 3)],
  // a small car park with one bay free
  parking: [36, () => plot('stone') + L('foam', 'M-26-4V-40M26-4V-40', 3) + R('sea', -18, -30, 36, 16, 6) + R('sea', -11, -40, 22, 13, 4) +
    C('ink', -10, -12, 5) + C('ink', 10, -12, 5)],
  // a digger with its arm up
  site: [37, () => plot() + R('ink', -26, -12, 30, 9, 4) + R('sun', -20, -28, 20, 17, 3) + L('amber', 'M-6-24 10-44 24-18', 6) +
    P('ink', 'M18-20h14l-3 12h-8z')],
  // a car up on the lift
  workshop: [38, () => plot('stone') + L('ink', 'M-26-2V-26M26-2V-26', 5) + R('stone', -30, -28, 60, 5, 2) + wheel(-15, -33, 6) + wheel(15, -33, 6) +
    R('red', -26, -48, 52, 13, 6) + R('red', -14, -60, 28, 14, 5)],
  town: [35, () => plot() + R('sand', -26, -34, 30, 34, 2) + P('red', 'M-30-32-11-52 8-32z') + R('foam', -18, -18, 12, 18, 2) +
    R('red', 6, -16, 28, 12, 6) + R('red', 11, -24, 17, 10, 4) + C('ink', 12, -3, 4) + C('ink', 28, -3, 4)],
  race: [17, () => plot() + R('wood', -22, -60, 6, 58, 3) + R('foam', -16, -58, 42, 30, 2) +
    many([0, 1, 2, 3, 4, 5], i => R('ink', -16 + i % 3 * 14 + (i > 2 ? 7 : 0), i > 2 ? -43 : -58, 7, 15))],
  bikes: [10, () => plot() + wheel(-19, -15, 13) + wheel(19, -15, 13) + L('red', 'M-19-15L-6-34H11L19-15M-6-34L2-15H-19M2-15L11-34', 4) +
    L('ink', 'M-10-39h9M11-34l-2-9h8', 4)],
  // bunting for the parade
  parade: [3, () => plot() + R('wood', -32, -50, 6, 48, 3) + R('wood', 26, -50, 6, 48, 3) + L('ink', 'M-29-48Q0-30 29-48', 2.5) +
    P('red', 'M-25-45l12 6-9 12Z') + P('sun', 'M-7-39h14l-7 14Z') + P('sea', 'M25-45l-12 6 9 12Z') + C('sun', -29, -53, 5) + C('sun', 29, -53, 5)],
  // two doors where friends park
  park: [25, () => plot('stone') + R('foam', -32, -40, 64, 38, 4) + P('navy', 'M-36-38L0-60L36-38Z') + R('sea', -25, -30, 22, 28, 3) +
    R('amber', 3, -30, 22, 28, 3) + L('ink', 'M-20-20h12M-20-11h12M8-20h12M8-11h12', 2.5) + C('sun', 0, -46, 5)],
  // the car wash, with bubbles
  wash: [11, () => plot('stone') + P('sea', 'M-30-2V-44Q-30-60-14-60H14Q30-60 30-44V-2H18V-40Q18-46 12-46H-12Q-18-46-18-40V-2Z') +
    R('pink', -16, -40, 7, 30, 3.5) + R('pink', 9, -40, 7, 30, 3.5) + C('foam', -22, -58, 8) + C('foam', -8, -62, 6) + C('foam', 24, -58, 7) + C('foam', 1, -26, 5)],
  wheels: [21, () => plot() + many([[-14, -13], [18, -13], [2, -36]], (x, y) => wheel(x, y, 14))],
  flag: [0, () => plot() + R('stone', -26, -62, 6, 60, 3) + C('sun', -23, -63, 5) + R('red', -20, -58, 44, 12) + R('foam', -20, -46, 44, 12) + R('sea', -20, -34, 44, 12)],
  garage: [18, () => plot('stone') + R('sand', -30, -40, 60, 38, 3) + P('red', 'M-36-38L-22-58H22L36-38Z') + R('navy', -21, -30, 42, 28, 3) +
    L('stone', 'M-16-23h32M-16-15h32M-16-7h32', 3) + C('sun', 0, -47, 5)],
  // paint pots
  paint: [5, () => plot() + many([[-20, 'red'], [2, 'sun'], [22, 'sea']], (x, c) => R('foam', x - 9, -24, 18, 22, 3) + E(c, x, -24, 9, 4.5) + R(c, x - 6, -24, 6, 11, 3)) +
    L('wood', 'M2-26L20-56', 5) + P('plum', 'M17-53l5-13 6 6Z')],
  // a house made of shapes
  fix: [9, () => plot() + R('amber', -24, -34, 48, 32) + P('plum', 'M-30-34L0-64L30-34Z') + C('sky', 0, -42, 7) + R('navy', -7, -20, 14, 18, 2) +
    R('foam', -20, -27, 9, 9) + R('foam', 11, -27, 9, 9)],
  basket: [28, () => plot() + place('apple', -13, -30, 0.34) + place('apple', 12, -33, 0.34) + P('wood', 'M-28-26H28L20-2H-20Z') +
    L('sand', 'M-24-18h48M-21-10h42M-9-24v20M9-24v20', 2.5) + L('wood', 'M-22-26Q0-62 22-26', 4)],
  picnic: [16, () => P('red', 'M-34-4L-20-22H22L34-4Z') + L('foam', 'M-27-13h54M-6-22l-5 18M10-22l6 18', 3) + place('apple', -12, -24, 0.3) +
    place('cup', 14, -23, 0.34)],
  // two cups just the same
  same: [24, () => plot() + R('wood', -32, -24, 64, 7, 3) + R('wood', -24, -18, 6, 16, 2) + R('wood', 18, -18, 6, 16, 2) +
    place('cup', -15, -38, 0.38) + place('cup', 17, -38, 0.38)],
  // two hoops rolled together
  roll: [19, () => plot() + many([[-15, 'sea'], [15, 'amber']], (x, c) => C(c, x, -20, 17) + C('foam', x, -20, 8) + C(c, x, -20, 3))],
  // a treehouse with its ladder
  steps: [7, () => plot('moss') + R('wood', -6, -36, 14, 34, 3) + C('leaf', -16, -46, 16) + C('leaf', 18, -46, 16) + R('sand', -12, -48, 26, 20, 2) +
    P('red', 'M-18-48L1-64L20-48Z') + R('navy', -4, -42, 9, 14, 2) + L('wood', 'M-28-2L-14-30M-16-2L-5-27M-25-9l11 3M-21-18l11 3', 3)],
  // a springy bed for dropping things on
  drop: [22, () => plot() + L('ink', 'M-24-18l-4 16M24-18l4 16M0-14v12', 4) + E('navy', 0, -18, 30, 8) + E('sea', 0, -20, 23, 5) +
    C('red', 4, -46, 11) + L('foam', 'M-2-50q4-5 9-3', 3)],
  ramp: [14, () => plot() + P('wood', 'M-34-4L30-44V-4Z') + L('sand', 'M-30-7L28-42', 5) + R('wood', 24, -48, 10, 46, 2) + C('sea', 4, -36, 10) + C('foam', 1, -39, 3)],
  // a fountain pool with a boat
  pond: [4, () => E('stone', 0, -9, 34, 13) + E('sea', 0, -11, 27, 8) + place('boat', 0, -30, 0.46)],
  seesaw: [26, () => plot() + P('navy', 'M-10-2L0-22L10-2Z') + L('wood', 'M-32-12L32-32', 7) + C('pink', -26, -24, 10) + C('sun', 25, -42, 10) +
    C('ink', -29, -26, 1.8) + C('ink', -22, -26, 1.8) + C('ink', 22, -44, 1.8) + C('ink', 29, -44, 1.8)],
  // a hand cart ready to be pushed
  push: [12, () => plot() + P('red', 'M-24-38H22L16-14H-18Z') + L('wood', 'M22-36L34-50', 5) + wheel(-12, -11, 9) + wheel(10, -11, 9) +
    R('sand', -18, -52, 18, 15, 2) + R('wood', 1, -48, 14, 11, 2)],
  // a tunnel through a little hill
  drive: [1, () => P('moss', 'M-36-2C-34-70 34-70 36-2Z') + P('stone', 'M-20-2V-24Q-20-42 0-42T20-24V-2Z') +
    P('ink', 'M-13-2V-23Q-13-34 0-34T13-23V-2Z') + L('sun', 'M0-6v-4M0-17v-3', 3)],
  // a bush with someone looking out
  seek: [31, () => C('moss', 0, -22, 22) + C('leaf', -18, -13, 13) + C('leaf', 18, -13, 13) + many([-7, 7], x => C('foam', x, -26, 6) + C('ink', x, -25, 3))],
  // two singers and a note
  choir: [32, () => E('plum', -14, -16, 15, 16) + E('sun', 16, -12, 13, 12) + C('ink', -14, -16, 5) + C('ink', 16, -12, 4) + C('navy', 8, -44, 6) + R('navy', 12, -64, 3, 20)],
  // a glowing beetle
  lanterns: [33, () => C('sun', 0, -24, 24) + E('navy', 0, -22, 14, 18) + C('ink', 0, -44, 8) + R('foam', -1, -38, 2, 34)],
  // a clipboard and a magnifying glass
  lab: [39, () => plot('stone') + R('wood', -28, -46, 34, 44, 4) + R('foam', -24, -40, 26, 34, 2) + L('ink', 'M-19-32H-3M-19-24H-3M-19-16H-9', 3) +
    C('sky', 14, -30, 16) + C('foam', 9, -35, 4) + L('navy', 'M24-19 34-4', 7) + C('leaf', 16, -28, 6)],
  // an observatory under two stars
  mirrors: [40, () => plot('stone') + R('stone', -20, -22, 40, 22, 3) + P('foam', 'M-20 -21C-20 -52 20 -52 20 -21Z') + R('navy', -4, -46, 8, 23, 3) +
    R('wood', -6, -12, 12, 12, 4) + C('sun', 24, -52, 5) + C('sun', -26, -44, 3)],
  // a little house
  habitat: [34, () => R('sand', -14, -30, 28, 30, 6) + P('red', 'M-32-28Q0-78 32-28Z') + C('foam', -11, -40, 5) + C('foam', 10, -46, 4) + R('wood', -6, -18, 12, 18, 5)],
};

const boulder = (d) => `<path class="f-stone s-ink" stroke-width="3" stroke-linejoin="round" d="${d}"/>`;
// The rock the My Creature nest sits on, so it never floats on the open sea.
export const PERCH = '<svg class="art" viewBox="0 0 160 70" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
  boulder('M1 63C0 44 4 24 17 20C30 15 41 28 43 44L45 63Z') + boulder('M115 63L117 42C121 26 132 12 145 17C158 23 160 44 159 63Z') +
  boulder('M14 65C14 50 28 42 46 45C58 34 76 40 84 43C96 36 112 39 120 46C136 44 147 53 147 65Z') +
  L('foam', 'M9 34q3-7 10-9M129 28q6-8 14-8M52 50q7-5 15-4', 3.5) + L('ink', 'M24 44l9 8M134 40l-7 11M96 47l6 9', 2.5) +
  P('moss', 'M5 30Q9 18 19 19Q31 19 36 29Q28 27 25 34Q20 28 16 33Q11 28 5 30Z') +
  L('foam', 'M3 64q9.6-7 19.25 0t19.25 0t19.25 0t19.25 0t19.25 0t19.25 0t19.25 0t19.25 0', 4.5) + '</svg>';
const EXTRA = () => plot() + R('wood', -3, -44, 6, 42, 2) + P('red', 'M3-44L26-36L3-28Z');

// A game without a picture of its own still has something to show, but no spot on the island (slot -1).
export function pieceFor(id) {
  const [slot, art] = PIECES[id] ?? [-1, EXTRA];
  return { kind: id, slot, svg: art() };
}
export const built = state => Object.entries(state?.games ?? {}).filter(([, g]) => g?.trips > 0).map(([id]) => id);
