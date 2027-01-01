// Picture-book scenes as pure SVG strings. No inline styles: colours are f-*/s-*/sc-* classes.
import { place } from './art.js';
import { SPOTS as SPOTS_ISLE, pieceFor } from './island-pieces.js';
import { rideArt } from './vehicle.js';
import { STORY, INTRO } from './story.js';
import { seasonOf } from '../coloring/js/calendar.js';

const P = (c, d) => `<path class="f-${c}" d="${d}"/>`;
const K = (c, d) => `<path class="sc-${c}" d="${d}"/>`;
const C = (c, x, y, r) => `<circle class="f-${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const E = (c, x, y, rx, ry, a = 0) => `<ellipse class="f-${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${a ? ` transform="rotate(${a} ${x} ${y})"` : ''}/>`;
const R = (c, x, y, w, h, r = 0) => `<rect class="f-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (c, d, w = 5) => `<path class="s-${c}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const G = (t, ...s) => `<g transform="${t}">${s.join('')}</g>`;
const at = (x, y, s = 1, ...kids) => G(`translate(${x} ${y}) scale(${s})`, ...kids);
const many = (list, fn) => list.map(a => fn(...[].concat(a))).join('');

// A wavy cut-paper edge from x0 to x1 at height y, filled down to `bottom`.
function wave(y, amp, len, x0, x1, bottom) {
  let d = `M${x0} ${y}q${len / 4} ${-amp} ${len / 2} 0`;
  for (let x = x0 + len / 2; x < x1; x += len / 2) d += `t${len / 2} 0`;
  return `${d}V${bottom}H${x0}Z`;
}
const cloud = (x, y, s = 1) => at(x, y, s,
  P('foam', 'M-60 14C-84 14-80-14-54-12C-52-36-14-42-2-20C12-36 42-28 40-8C74-14 80 14 54 14Z'));
const notes = (x, y, s = 1, c = 'ink') => at(x, y, s,
  E(c, -16, 14, 8, 6, -20), L(c, 'M-9 12V-18l14 6', 4), E(c, 20, -4, 8, 6, -20), L(c, 'M27 -6V-34l12 8', 4));
const sparkle = (x, y, s = 1, c = 'foam') => at(x, y, s, P(c, 'M0-11Q2-2 11 0Q2 2 0 11Q-2 2-11 0Q-2-2 0-11Z'));
const zed = (x, y, s) => at(x, y, s, L('navy', 'M-7-7H7L-7 7H7', 3.5));

// Oona, facing left, about 210 wide, origin in the middle of her body.
function oona(x, y, s = 1, { eye = 'open', flip = false, old = true, smile = true, spout = false } = {}) {
  const lids = {
    open: C('foam', -66, -2, 11) + C('ink', -67, -1, 7) + C('foam', -64.500, -4, 2.400),
    closed: L('sky', 'M-78 -2q12 11 24 0', 4),
    sad: C('foam', -66, -1, 10) + C('ink', -66, 2, 6.500) + C('foam', -64, 0, 2) + P('navy', 'M-80-14H-52V-6Q-66-1-80 2Z'),
  };
  return G(`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`,
    spout ? L('foam', 'M-40 -42V-62M-40 -58q-6 -20 -24 -8M-40 -58q6 -20 24 -8', 6) : '',
    P('navy', 'M-100 8C-100-28-68-42-25-42C22-42 52-22 68-6C76-14 80-24 78-34C66-34 56-44 58-57C72-56 82-49 85-40C89-51 99-58 112-55C112-42 103-31 93-31C98 6 68 44 4 45C-62 47-100 30-100 8Z'),
    P('sky', 'M-97 20C-72 30-42 20-14 28C10 35 34 36 52 29C36 42 18 45 0 45C-52 46-86 38-97 20Z'),
    L('sea', 'M-72 35Q-40 40-6 38M-60 41Q-36 44-14 43', 2.500),
    P('ink', 'M-34 14C-12 8 10 20 14 40C-10 42-30 32-34 14Z'),
    lids[eye],
    old ? L('stone', 'M-82 -15Q-68 -25 -52 -17', 5) + C('stone', 10, -30, 4) + C('stone', 22, -26, 3) + C('stone', 14, -20, 2.500) : '',
    E('pink', -62, 14, 8, 5),
    smile ? L('ink', 'M-99 13Q-78 24-52 19', 3) : L('ink', 'M-97 18Q-78 13-56 19', 3));
}

// A small island (hill, trees) to sit on a whale's back; origin at its base centre.
const islet = (x, y, s = 1) => at(x, y, s,
  P('moss', 'M-62 6C-54-30-30-46-8-34C8-58 48-48 62 6Z'),
  P('leaf', 'M-68 8C-52-16-24-22-4-10C20-24 54-14 68 8C30 18-34 18-68 8Z'),
  place('tree', -30, -30, 0.420), place('tree', 22, -40, 0.520), place('house', -4, -14, 0.260));

// ---------------------------------------------------------------- places
// Each is drawn around (0,0), about 140 wide, standing on a paper patch.
const patch = (top, side) =>
  P(side, 'M-70 26C-70 6-38-4 0-4S70 6 70 26C70 52 40 64 0 64S-70 52-70 26Z') +
  P(top, 'M-68 22C-68 4-38-6 0-6S68 4 68 22C68 40 40 50 0 50S-68 40-68 22Z');

const SPOT_ART = {
  shells: () => // Shell Beach
    patch('sand', 'amber') + L('sea', 'M-58 38q14-9 28 0t28 0', 6) + L('foam', 'M-56 30q14-9 28 0t28 0', 4) +
    place('shell', 2, -16, 0.920) + place('shell5', 44, 24, 0.400) + place('shell2', -46, 8, 0.360),
  frogs: () => // Frog Pond
    patch('leaf', 'moss') + E('sea', 0, 22, 56, 22) + E('sky', -10, 16, 30, 8) +
    E('moss', -28, 28, 18, 8) + E('moss', 34, 30, 14, 6) + L('moss', 'M50 16V-36M60 18V-18', 5) + E('wood', 50, -36, 6, 13) + E('wood', 60, -18, 5, 10) +
    place('frog', -6, -12, 0.780) + place('flower', 34, 17, 0.280),
  fireflies: () => // Firefly Wood
    patch('moss', 'navy') +
    E('navy', 0, -12, 58, 50) +
    P('ink', 'M-40-56L-16-6H-64ZM38-52L64 2H14ZM0-66L30 4H-30Z') + P('ink', 'M-40-34L-10 22H-68ZM40-30L68 26H12ZM0-38L36 24H-36Z') +
    R('wood', -44, 20, 8, 16) + R('wood', -4, 22, 8, 18) + R('wood', 36, 24, 8, 14) +
    many([[-30, -14], [18, -30], [46, 2], [-48, 8], [-4, 6], [28, 30], [-16, -44]], (x, y) => C('amber', x, y, 8) + C('sun', x, y, 5) + C('foam', x, y, 2)),
  magpie: () => // Magpie's Nest
    patch('leaf', 'moss') + P('wood', 'M-10 34L-6-20H8L14 34Z') + L('wood', 'M-2 2L-42-20M4-6L40-26', 9) +
    C('moss', -46, -26, 20) + C('leaf', 46, -30, 22) + C('moss', 40, -16, 12) +
    place('magpie', 0, -36, 0.660) +
    P('wood', 'M-40-14Q0-2 40-14Q34 16 0 16T-40-14Z') + L('amber', 'M-38-10Q0 4 38-10M-30 0Q0 12 30 0M-20 8l34-14M-6-6l28 16', 3) +
    place('key', -46, 22, 0.340) + place('spoon', 44, 22, 0.340),
  bridge: () => // Plank Bridge
    patch('sea', 'navy') + L('sky', 'M-28 34q9-6 18 0t18 0t18 0', 4) +
    P('leaf', 'M-70 24C-70 4-52-6-32-4L-26 50C-52 50-70 40-70 24ZM70 24C70 4 52-6 32-4L26 50C52 50 70 40 70 24Z') +
    P('wood', 'M-28-4L-32 50L-20 52L-22-4ZM28-4L32 50L20 52L22-4Z') +
    L('wood', 'M-46 6V-30M46 6V-30', 8) + L('sand', 'M-46-26Q0-4 46-26', 4) + L('sand', 'M-24-17V6M0-15V10M24-17V6', 3) +
    many([[-50, 0], [-33, 4], [-16, 6], [1, 6], [18, 4], [35, 0]], (x, y) => R('amber', x, y, 15, 14, 3)) + L('wood', 'M-46 14Q0 28 46 14', 5) +
    place('flower', -56, 6, 0.280),
  crab: () => // Crab Cove
    patch('sand', 'amber') +
    P('stone', 'M-62 24C-66-20-40-58 0-58S66-20 62 24H36C38-6 22-28 0-28S-38-6-36 24Z') +
    P('navy', 'M0-58C40-58 66-20 62 24H48C52-14 30-46 0-58Z') + P('ink', 'M-36 24C-38-6-22-28 0-28S38-6 36 24Z') +
    E('leaf', -40, -34, 16, 8, -30) + place('crab', 0, 8, 0.800) + place('shell4', -48, 34, 0.240),
  bottles: () => // Bottle Post
    patch('sand', 'amber') + L('sea', 'M14 40q12-8 24 0t24 0', 5) +
    R('wood', -34, -48, 12, 82, 4) + P('red', 'M-62-56H4L18-42L4-28H-62Z') + P('foam', 'M-48-50H-10V-34H-48Z') +
    L('red', 'M-48-50L-29-40L-10-50', 3) + place('bottle', 28, -2, 0.800) + place('bottle', -48, 16, 0.400),
  moth: () => // Mirror Pool
    patch('leaf', 'moss') + E('stone', 0, 22, 60, 26) + E('sky', 0, 21, 52, 21) + E('foam', -18, 14, 18, 5) +
    G('translate(0 26) scale(0.500 -0.280) translate(-50 -50)', P('plum', 'M48 36C34 16 4 18 5 38C6 58 30 60 48 52ZM52 36C66 16 96 18 95 38C94 58 70 60 52 52Z')) +
    place('moth', 2, -28, 0.740) + place('flower', -54, 2, 0.320) + place('flower', 54, 8, 0.260),
};

// Oona asleep on the night sea, for the goodnight page.
export const sleepingOona = () => `<svg class="art sleeper" viewBox="0 0 400 260" aria-hidden="true" focusable="false">${
  oona(200, 150, 1.5, { eye: 'closed' })}${zed(296, 84, 1.6)}${zed(326, 52, 2.2)}${L('foam', 'M30 222q30-16 60 0t60 0t60 0t60 0t60 0t60 0', 7)}</svg>`;

// One place on its own, for a picture tile.
export const spotArt = id => `<svg class="art spot-pic" viewBox="-75 -75 150 145" aria-hidden="true" focusable="false">${SPOT_ART[id]()}</svg>`;


// The way into Colouring: a fan of pages (an animal, the season, a wonder) with a car half coloured in
// on top, and the crayon still on the paper.
const sheet = (turn, x, y, ...kids) => G(`rotate(${turn} ${x + 39} ${y + 48})`,
  R('stone', x + 3, y + 4, 78, 96, 6), R('foam', x, y, 78, 96, 6), at(x + 39, y + 34, 1, ...kids));
const LION = [C('amber', 0, 0, 28), C('sand', -16, -16, 7), C('sand', 16, -16, 7), C('sand', 0, 2, 19),
  C('ink', -7, -3, 3), C('ink', 7, -3, 3), P('ink', 'M-5 6H5L0 12Z'), L('ink', 'M-8 15q8 6 16 0', 2.5)];
const ROCKET = [P('red', 'M-13 8L-24 26H-9ZM13 8L24 26H9Z'), P('sky', 'M0-30C16-16 16 8 10 22H-10C-16 8-16-16 0-30Z'),
  C('foam', 0, -6, 7), C('navy', 0, -6, 4), P('amber', 'M-7 22H7L0 36Z')];
const SEASON_ART = {
  spring: [0, 72, 144, 216, 288].map(a => E('pink', 0, -13, 9, 13).replace('/>', ` transform="rotate(${a})"/>`)).join('') + C('sun', 0, 0, 8),
  summer: C('sun', 0, 0, 16) + L('amber', 'M0-27V-22M0 22V27M-27 0H-22M22 0H27M-19-19L-16-16M16 16L19 19M19-19L16-16M-16 16L-19 19', 5),
  autumn: P('red', 'M-22 22C-28-6-8-26 24-26C26 4 6 26-22 22Z') + L('sand', 'M-18 18Q0 2 14-16', 3),
  winter: L('sea', 'M0-26V26M-22-13L22 13M22-13L-22 13M-8-22L0-15L8-22M-8 22L0 15L8 22', 4),
};
export const colourArt = (season = 'summer') => `<svg class="art colour-pic" viewBox="0 0 200 150" aria-hidden="true" focusable="false">${
  sheet(-16, 8, 8, ...LION)}${sheet(15, 114, 8, ...ROCKET)}${sheet(0, 61, 2, SEASON_ART[season] ?? SEASON_ART.summer)}${
  G('translate(100 98) scale(0.82) translate(-95 -80)',
  G('rotate(-4 100 75)', R('stone', 23, 17, 150, 120, 6), R('foam', 20, 12, 150, 120, 6),
    C('sun', 46, 36, 11), L('ink', 'M46 18V20M28 36H30M33 23L35 25M59 23L57 25M62 36H64', 3),
    P('foam', 'M34 82L52 78L66 54H112L128 78Q152 80 152 94V106H34Z'),
    P('red', 'M34 82L52 78L66 54H88V106H34Z'), P('sky', 'M61 76L71 60H85V76Z'),
    L('ink', 'M34 82L52 78L66 54H112L128 78Q152 80 152 94V106H34ZM61 76L71 60H85V76ZM93 76V60H109L119 76ZM89 54V106', 3.5),
    C('navy', 60, 106, 14), C('foam', 60, 106, 6), C('foam', 124, 106, 14), `<circle class="s-ink" cx="124" cy="106" r="14" fill="none" stroke-width="3.5"/><circle class="s-ink" cx="124" cy="106" r="6" fill="none" stroke-width="3.5"/>`)
  , G('translate(98 92) rotate(38)', P('red', 'M0 0L-9-20H9Z'), P('sand', 'M-9-20H9L5-11H-5Z'), R('red', -9, -78, 18, 58, 3), R('plum', -9, -66, 18, 6), R('plum', -9, -36, 18, 6))
  )}</svg>`;

// The way out to Real World Games: a car on a road by the sea, with a plane going over and a rocket going up.
export const worldArt = () => `<svg class="art world-pic" viewBox="0 0 170 150" aria-hidden="true" focusable="false">${
  R('sky', 6, 6, 158, 138, 22)}${C('sun', 34, 34, 13)}${
  G('translate(96 34) rotate(-8)', R('foam', -30, -7, 56, 14, 7), P('red', 'M-8-2L-18-24H-6L10-2ZM-8 3L-18 22H-6L10 3ZM-28-5L-34-18H-26L-18-5Z'),
    C('navy', 15, 0, 3.5))}${
  G('translate(138 62) rotate(18) scale(0.72)', ...ROCKET)}${
  P('sea', 'M6 78Q30 72 54 78T102 78T164 76V122H6Z')}${L('foam', 'M18 88q8-5 16 0M122 86q8-5 16 0', 3.5)}${
  P('leaf', 'M6 100Q52 82 104 100T164 100V122Q164 144 142 144H28Q6 144 6 122Z')}${
  P('stone', 'M6 112Q60 104 164 114V138Q80 128 7 136Z')}${L('foam', 'M16 124h14M48 122h14M122 123h14M150 125h8', 3)}${
  G('translate(88 112)', P('red', 'M-36 12V-4L-22-7L-12-24H18L30-7L40-3V12Z'), P('foam', 'M-14-7L-7-19H3V-7ZM9-19H15L23-7H9Z'),
    C('navy', -20, 13, 10), C('foam', -20, 13, 4), C('navy', 24, 13, 10), C('foam', 24, 13, 4))}</svg>`;

// ---------------------------------------------------------------- map
// Oona on the map, in landscape coordinates. The eye sits at (170,470).
function mapWhale(big = false) {
  const lid = 'M-30-26H30V6Q0 46-30 6Z';
  return P('navy', 'M60 470C60 400 160 372 300 372H900C972 372 1060 330 1090 262C1060 250 1030 225 1025 190C1070 195 1105 215 1122 240C1135 205 1170 180 1210 178C1210 220 1180 255 1148 268C1140 380 1080 600 860 620H320C150 620 60 560 60 470Z') +
    P('sky', 'M63 500C110 545 200 540 300 556C480 586 700 576 830 560C920 548 990 505 1040 470C1000 560 940 612 860 620H320C190 620 90 578 63 500Z') +
    L('sea', 'M140 572Q300 596 520 596M200 596Q340 612 500 612M600 596Q740 596 860 578', 6) +
    (big ? '<g transform="translate(170 470) scale(1.9) translate(-170 -470)">' : '') +
    `<g class="oona-eye">${E('foam', 170, 470, 25, 23)}${C('ink', 168, 472, 14)}${C('foam', 174, 465, 5)}` +
    `<g transform="translate(170 470)"><g class="oona-lid">${P('navy', lid)}${L('sky', 'M-24 8Q0 32 24 8', 5)}</g></g></g>` +
    (big ? '</g>' : '') +
    L('stone', big ? 'M126 392Q170 356 222 384' : 'M136 438Q168 418 206 434', 9) +
    E('pink', big ? 248 : 190, big ? 516 : 510, big ? 30 : 17, big ? 17 : 10) + L('ink', big ? 'M64 512Q138 584 250 544' : 'M66 505Q130 545 232 522', big ? 11 : 7) +
    many([[86, 428, 6], [100, 414, 4], [1040, 372, 7], [1056, 352, 4], [1022, 396, 4]], (x, y, r) => C('stone', x, y, r)) +
    P('sky', 'M116 392C112 366 96 350 78 356C66 360 62 346 76 338C96 328 114 342 120 360C126 342 144 328 164 338C178 346 174 360 162 356C144 350 128 366 124 392Z') +
    C('sky', 66, 376, 7) + C('sky', 176, 374, 7);
}

function landscape() {
  return `<rect class="sc-sky-top" x="-3000" y="-3000" width="7240" height="3480"/>` +
    C('amber', 640, 330, 340) + C('sun', 640, 330, 270) +
    K('sky-low', wave(330, 36, 620, -3000, 4240, 480)) +
    cloud(150, 130, 1.300) + cloud(1080, 100, 1) + cloud(370, 60, 0.700) +
    P('pink', 'M-3000 470V410C-200 390-60 300 90 350C160 370 190 330 290 340C380 350 400 440 520 470ZM720 470C840 440 880 360 970 370C1040 380 1080 330 1180 340C1280 350 1340 420 1500 400C2400 390 4240 420 4240 420V470Z') +
    K('sea', wave(432, 10, 150, -3000, 4240, 3000)) +
    L('sky', 'M20 470h50M1150 480h60M1185 520h34M22 660h46', 6) +
    mapWhale() +
    islandBack();
}

function islandShape() {
  return P('moss', 'M232 420C222 330 282 252 372 222C404 122 512 92 578 132C640 92 738 104 774 160C866 150 968 214 980 320C990 372 978 410 950 430Z') +
    P('sand', 'M222 420C240 372 300 372 380 372H900C956 374 1000 380 986 430C990 470 950 494 912 482C884 514 834 508 806 490C770 516 720 510 690 492C650 520 596 514 566 494C530 518 470 516 444 492C408 516 352 510 328 486C292 506 224 480 222 420Z') +
    P('leaf', 'M226 414C224 340 300 306 382 318C440 258 560 264 622 306C692 250 800 250 858 312C928 296 984 344 978 414C970 466 936 472 908 458C876 488 832 484 806 464C768 492 724 488 692 468C654 498 598 494 566 470C530 492 476 492 448 468C412 494 356 488 332 462C290 480 232 466 226 414Z');
}

function islandBack() {
  return islandShape() +
    many([[300, 320, 0.700], [462, 190, 0.800], [640, 160, 0.900], [690, 290, 0.620], [462, 310, 0.660], [820, 190, 0.720], [952, 380, 0.600], [590, 300, 0.500], [375, 370, 0.500], [755, 370, 0.640]], (x, y, s) => place('tree', x, y, s)) +
    many([[560, 440, 0.400], [760, 455, 0.300], [240, 385, 0.450]], (x, y, s) => place('rock', x, y, s)) +
    many([[380, 420, 0.240], [590, 360, 0.220], [930, 440, 0.260], [810, 345, 0.200]], (x, y, s) => place('flower', x, y, s));
}

// On the home island plants and rocks only fill the spots no game has built on yet.
const GREEN = { 1: ['tree', 0.8], 3: ['tree', 0.9], 6: ['tree', 0.66], 8: ['flower', 0.24], 9: ['tree', 0.7], 11: ['tree', 0.72], 13: ['flower', 0.22], 15: ['rock', 0.45],
  17: ['tree', 0.5], 19: ['tree', 0.64], 20: ['rock', 0.4], 22: ['flower', 0.26], 24: ['rock', 0.3], 26: ['tree', 0.6] };

function homeIsland(ids, ride) {
  const taken = new Map(ids.map(pieceFor).filter(p => p.slot >= 0).map(p => [p.slot, p]));
  return islandShape() +
    '<g class="road">' + L('stone', 'M262 456C360 490 500 484 610 472S860 466 966 446', 34) +
    '<path class="s-foam" d="M262 456C360 490 500 484 610 472S860 466 966 446" fill="none" stroke-width="4" stroke-dasharray="18 20"/></g>' +
    // Back to front, so a nearer piece stands before the one behind it.
    SPOTS_ISLE.map(([x, y], i) => [x, y, i]).sort((a, b) => a[1] - b[1]).map(([x, y, i]) => {
      const piece = taken.get(i), [name, s] = GREEN[i] ?? [];
      if (piece) return `<g class="home-piece" data-piece="${piece.kind}" transform="translate(${x} ${y})">${piece.svg}</g>`;
      return name ? place(name, x, y - 40 * s, s) : '';
    }).join('') +
    (ride ? `<g class="home-ride" transform="translate(272 ${470 - 60 * 1.6}) scale(1.6)">${rideArt(ride)}</g>` : '');
}

// The cover: Oona, large and close, with no places on her. The window's shape chooses how much of her shows.
// Each ends below the front wave's crest (y 722), so a band of the same deep sea can carry on beneath it.
const COVER = { port: '40 70 760 700', land: '40 -110 1200 850', low: '40 -20 1200 760' };
export const HOLE = [122, 340]; // where her spout leaves the water
export const coverShape = (w, h) => (w < h * 1.1 ? 'port' : h <= 520 ? 'low' : 'land');
export function coverScene(shape = 'land', { eye = 0 } = {}) {
  const front = K('sea2', wave(596, 14, 170, -3000, 4240, 3000)) + K('sea', wave(668, 12, 210, -3070, 4240, 3000)) +
    K('sea2', wave(722, 12, 180, -3020, 4240, 3000)) + L('sky', 'M120 640q18-10 36 0M900 650q18-10 36 0M560 700q18-10 36 0', 6);
  return `<svg class="map-art cover-art eye-${Math.min(3, Math.max(0, eye | 0))}" viewBox="${COVER[shape]}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">` +
    landscape() + '<g class="spout"></g>' + front + '</svg>';
}

// ---------------------------------------------------------------- home
// The start page follows the device's own date: its season and its time of day.
export function skyOf(date = new Date(), where) {
  const h = date.getHours();
  return { season: seasonOf(date, where), time: h < 5 || h >= 20 ? 'night' : h < 10 ? 'morning' : h < 17 ? 'day' : 'dusk' };
}

// What drifts in the sky each season: blossom, birds, leaves, snow. All of it holds still.
const DRIFT = {
  spring: (x, y, i) => at(x, y, 1.3, E('pink', -7, 0, 9, 6, 30), E('pink', 7, -3, 9, 6, -40), C('sun', 0, -1, 3)),
  summer: (x, y, i) => i % 2 ? '' : at(x, y, 1.2, L('navy', 'M-18 0q9-12 18 0q9-12 18 0', 4)),
  autumn: (x, y, i) => at(x, y, 1.4, G(`rotate(${i * 55})`, P(i % 2 ? 'red' : 'wood', 'M-12 10C-14-4-2-14 14-12C14 4 4 14-12 10Z'))),
  winter: (x, y) => C('foam', x, y, 8) + C('foam', x + 34, y + 40, 5),
};
const SPOTS = [[96, 128], [236, 190], [330, 72], [820, 96], [1020, 210], [1130, 130], [-90, 260], [1280, 290]];

// The home sea has its own richer paint for each time of day: far water, middle, near, and the foam.
const SEAS = {
  morning: ['#4fc3d9', '#139fbe', '#0a6f98', '#f08fb0', '#d9709a'],
  day: ['#3fc6e0', '#0f9ec6', '#0868a0', '#59b7a4', '#2f9483'],
  dusk: ['#3aa6b8', '#117f9b', '#0a557c', '#c9638c', '#97477d'],
  night: ['#2b5c8f', '#1c4576', '#122f58', '#3a4f86', '#2b3c6c'],
};
const paint = (hex, d) => `<path fill="${hex}" d="${d}"/>`;
const ink = (d, w) => `<path class="s-ink" fill="none" stroke-width="${w}" stroke-linejoin="round" d="${d}"/>`;
// The same outline mapWhale draws, so a thick ink edge can sit behind it.
const WHALE = 'M60 470C60 400 160 372 300 372H900C972 372 1060 330 1090 262C1060 250 1030 225 1025 190C1070 195 1105 215 1122 240C1135 205 1170 180 1210 178C1210 220 1180 255 1148 268C1140 380 1080 600 860 620H320C150 620 60 560 60 470Z';
const foamLine = (y, len, x0, x1, w = 7) => {
  let d = `M${x0} ${y}q${len / 4} -14 ${len / 2} 0`;
  for (let x = x0 + len; x < x1; x += len) d += `m${len / 2} 0q${len / 4} -14 ${len / 2} 0`;
  return `<path class="s-foam" fill="none" stroke-width="${w}" stroke-linecap="round" d="${d}"/>`;
};

// Oona close up, with the sea around her. The box it is given frames her face and island; the sky,
// the far islands and the water carry on past the box to the edges of the screen.
export function homeScene({ season = 'summer', time = 'dusk' } = {}, { eye = 1, pieces = [], ride = null } = {}) {
  const night = time === 'night';
  const [far, mid, near, hill, hill2] = SEAS[time] ?? SEAS.dusk;
  const rays = many([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], a =>
    `<path class="f-foam" fill-opacity="0.16" transform="rotate(${a} 480 300)" d="M480 300L440-620H520Z"/>`);
  const light = night
    ? P('foam', 'M180 170A75 75 0 1 0 250 262A60 60 0 0 1 180 170Z') +
      many([[30, 90], [150, 330], [880, 60], [1000, 250], [520, 30], [1180, 80], [700, 190], [-120, 200], [400, 120]], (x, y) => sparkle(x, y, 1.6))
    : rays + `<circle class="f-sun" cx="480" cy="310" r="230" fill-opacity="0.35"/>` + C('sun', 480, 310, 180);
  const lighthouse = at(1258, 396, 1, paint('#ffffff', 'M-20 0L-13-92H13L20 0Z'), P('red', 'M-18-24L-16-48H16L18-24ZM-14-70L-13-92H13L14-70Z'),
    R('navy', -17, -106, 34, 14, 3), R('sun', -10, -122, 20, 16, 3), P('red', 'M-18-122L0-142L18-122Z'), ink('M-20 0L-13-92H13L20 0Z', 4));
  const isle = (x, y, s) => at(x, y, s,
    ink('M-90 0C-70-58 50-70 90 0ZM-104 0Q0-16 104 0Z', 10),
    P('moss', 'M-90 0C-70-58 50-70 90 0Z'), P('sand', 'M-104 0Q0-16 104 0Z'), place('tree', 0, -58, 0.7));
  const glints = many([[410, 446, 140], [440, 468, 90], [180, 452, 60], [760, 458, 70]], (x, y, w) =>
    `<rect class="f-${night ? 'foam' : 'sun'}" x="${x}" y="${y}" width="${w}" height="7" rx="3.5"/>`);
  return `<svg class="map-art home-draw eye-${Math.min(3, Math.max(0, eye | 0))}" viewBox="50 180 860 470" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">` +
    light + (night ? '' : cloud(110, 150, 1.5) + cloud(940, 110, 1.25) + cloud(1400, 220, 0.9) + cloud(-260, 230, 1)) +
    many(SPOTS.map((p, i) => [...p, i]), DRIFT[season] ?? DRIFT.summer) +
    paint(hill2, 'M-3000 470V390C-800 300-500 420-300 360C-160 310-40 330 90 400C200 440 400 430 520 450H760C860 380 1000 320 1120 370C1240 420 1330 300 1500 320C2000 340 3000 420 4240 380V470Z') +
    paint(hill, 'M-3000 470V430C-700 390-200 450-20 400C60 380 140 390 220 430C320 460 620 440 900 446C980 400 1090 380 1190 400C1300 420 1380 440 1520 420C2200 390 3000 450 4240 420V470Z') +
    lighthouse + paint(far, wave(432, 10, 150, -3000, 4240, 3000)) + isle(-60, 440, 1) + isle(1394, 440, 0.85) +
    glints + foamLine(500, 120, -700, -20, 6) + foamLine(496, 120, 1240, 1900, 6) +
    ink(WHALE, 18) + mapWhale(true) +
    `<g class="home-isle">${homeIsland(pieces, ride)}</g>` + place('puffin', 236, 352, 0.95) + place('crab', 690, 512, 0.6) +
    '<g class="spray">' + L('sky', 'M122 340V250M122 272q-20-52-72-26M122 272q20-52 72-26', 16) +
    many([[40, 270, 11], [206, 270, 11], [78, 214, 8], [168, 214, 8], [122, 222, 10]], (x, y, r) => C('foam', x, y, r)) + '</g>' +
    paint(mid, wave(586, 16, 170, -3000, 4240, 3000)) + foamLine(582, 170, -3000, 4240, 8) +
    paint(near, wave(668, 14, 210, -3070, 4240, 3000)) + foamLine(664, 210, -3070, 4240, 6) +
    L('sky', 'M120 628q18-10 36 0M760 630q18-10 36 0M-160 720q18-10 36 0M1100 716q18-10 36 0M430 760q18-10 36 0', 6) + '</svg>';
}

// A fish that leaps out of its splash when the water is touched.
export const fishArt = () => `<svg class="art" viewBox="0 0 120 90" aria-hidden="true" focusable="false"><g class="leaper">${
  at(60, 42, 1, ink('M-28 0C-14-24 18-22 28 0C18 22-14 24-28 0ZM26 0L46-18V18Z', 7), P('amber', 'M26 0L46-18V18Z'),
    P('sun', 'M-28 0C-14-24 18-22 28 0C18 22-14 24-28 0Z'), P('amber', 'M-2-16Q14 0-2 16Q8 0-2-16Z'),
    C('foam', -14, -5, 6), C('ink', -15, -5, 3.5), L('ink', 'M-25 5q6 5 12 1', 2.5))}</g>${
  L('foam', 'M22 76q10-9 19 0t19 0t19 0t19 0', 6)}${C('foam', 30, 62, 3.5)}${C('foam', 92, 60, 4.5)}</svg>`;

// The near shore, at the foot of the screen.
const SHORE = {
  spring: (x, y) => place('flower', x, y, 0.42),
  summer: (x, y) => place('shell5', x, y, 0.36),
  autumn: (x, y) => place('leaf', x, y, 0.36),
  winter: (x, y) => C('foam', x, y + 10, 13) + C('foam', x, y - 9, 9) + C('ink', x - 3, y - 11, 2) + C('ink', x + 3, y - 11, 2) + P('red', `M${x - 9} ${y - 2}h18v5h-18z`),
};
export const shoreArt = (season = 'summer') =>
  `<svg class="map-art" viewBox="0 0 1200 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">` +
  P('amber', 'M-20 58C120 20 260 34 380 62C520 94 700 92 840 62C960 32 1100 24 1220 52V140H-20Z') +
  P('sand', 'M-20 76C120 42 260 52 380 78C520 108 700 108 840 80C960 52 1100 44 1220 70V140H-20Z') +
  many([[70, 46], [240, 52], [470, 90], [760, 92], [960, 54], [1130, 46]], SHORE[season] ?? SHORE.summer) +
  place('rock', 150, 58, 0.5) + place('rock', 1050, 56, 0.42, true) + '</svg>';

// Two things to find by touching: a cloud with a rainbow behind it, and a rock with a crab.
export const rainbowArt = () => `<svg class="art" viewBox="0 0 120 90" aria-hidden="true" focusable="false"><g class="hidden-thing">${
  L('red', 'M18 66a42 42 0 0 1 84 0', 9) + L('sun', 'M27 66a33 33 0 0 1 66 0', 9) + L('leaf', 'M36 66a24 24 0 0 1 48 0', 9)}</g>${
  cloud(60, 68, 0.9)}</svg>`;
export const crabArt = () => `<svg class="art" viewBox="0 0 120 90" aria-hidden="true" focusable="false"><g class="hidden-thing">${
  place('crab', 60, 30, 0.62)}</g>${place('rock', 60, 56, 0.8)}${L('foam', 'M14 80q12-7 23 0t23 0t23 0t23 0', 5)}</svg>`;

// ---------------------------------------------------------------- story pages (400x260)
const paper = id => `<rect class="sc-paper-${id}" width="400" height="260"/>`;
const sky = () => `<rect class="sc-sky-top" width="400" height="260"/>` + K('sky-low', wave(105, 14, 200, 0, 400, 260));
const water = (y, c = 'sea') => K(c, wave(y, 6, 80, 0, 400, 260));

function book(label, shown, bg, pieces) {
  const groups = pieces.map((p, i) => `<g class="piece piece-${i + 1}${i >= shown ? ' is-missing' : ''}">${p}</g>`).join('');
  return `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="${label.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${bg}${groups}</svg>`;
}

// One clear picture per game: a flat background and three solid parts that never cover each other
// by accident. Parts not found yet are drawn as uncoloured paper shapes (css/scenes.css), so a page is never bare.
const ground = (c, y = 214) => P(c, `M0 ${y}Q200 ${y - 20} 400 ${y}V260H0Z`);
const gift = (x, y, w, h) => R('red', x, y, w, h, 5) + R('sun', x + w / 2 - 6, y, 12, h) + R('sun', x - 3, y + 8, w + 6, 10, 4) +
  L('ink', `M${x + w / 2} ${y}q-20-22-16-2M${x + w / 2} ${y}q20-22 16-2`, 5);

const PAGES = {
  shells: () => ({
    bg: paper('shells') + ground('sand'),
    pieces: [
      // little Oona and her shells
      oona(92, 172, 0.660, { old: false, flip: true }) + place('shell5', 64, 232, 0.480) + place('shell2', 118, 232, 0.480),
      // the crab
      place('crab', 290, 180, 1.700),
      // wearing the best one as a hat
      place('shell', 290, 98, 1.100),
    ],
  }),
  frogs: () => ({
    bg: paper('frogs') + water(204),
    pieces: [
      // two frogs on her back
      oona(196, 188, 1.150) + place('frog', 160, 114, 0.640) + place('frog2', 236, 116, 0.640),
      // land, far behind
      P('sand', 'M312 206Q350 170 396 206Z') + place('tree', 356, 164, 0.560),
      // the sea song
      notes(64, 66, 1.600) + notes(322, 58, 1.300),
    ],
  }),
  fireflies: () => ({
    bg: paper('fireflies') + water(188, 'sea2'),
    pieces: [
      // Oona against a big pale moon, so the dark whale reads on the night sky
      C('foam', 108, 156, 84) + oona(110, 190, 0.880, { flip: true }),
      // the line of light
      many([[186, 132], [214, 108], [246, 94], [280, 88]], (x, y) => C('amber', x, y, 13) + C('sun', x, y, 9) + C('foam', x, y, 4)),
      // home
      P('leaf', 'M278 214Q340 134 404 176V214Z') + place('house', 348, 140, 0.900),
    ],
  }),
  magpie: () => ({
    bg: paper('magpie') + ground('leaf', 230),
    pieces: [
      // off with the spoon
      place('magpie', 78, 80, 1.300, true) + place('spoon', 158, 92, 0.700),
      // a hat, a key and a bell
      place('hat', 214, 62, 0.660) + place('key', 286, 62, 0.660) + place('bell', 356, 62, 0.660),
      // the birthday: all given back, wrapped
      oona(176, 196, 0.920) + gift(312, 168, 66, 56),
    ],
  }),
  bridge: () => ({
    bg: paper('bridge') + water(200) +
      P('leaf', 'M0 180H128L112 260H0Z') + P('leaf', 'M400 180H272L288 260H400Z'),
    pieces: [
      // the storm
      P('navy', 'M150 72C122 72 126 36 156 40C160 10 210 4 224 28C242 14 284 24 278 48C308 46 308 72 282 72Z') +
        P('sun', 'M208 58L186 104H206L194 140L238 88H216L232 58Z'),
      // planks across
      many([[120], [153], [186], [219], [252]], x => R('wood', x, 180, 28, 20, 4)),
      // soup to share
      P('red', 'M168 148H232Q228 180 200 180T168 148Z') + E('amber', 200, 148, 32, 7) +
        place('frog', 62, 150, 0.740) + place('crab', 338, 154, 0.740),
    ],
  }),
  crab: () => ({
    bg: paper('crab') + ground('sand', 224),
    pieces: [
      // a crab, lost
      place('crab', 102, 180, 1.500),
      // left, left, forward
      R('navy', 18, 28, 180, 66, 14) + R('foam', 24, 34, 168, 54, 10) +
        place('turn-left', 52, 61, 0.460) + place('turn-left', 108, 61, 0.460) + place('up', 164, 61, 0.460),
      // the first map
      R('wood', 228, 54, 156, 134, 10) + R('foam', 236, 62, 140, 118, 6) +
        P('sea', 'M250 128C250 92 310 88 340 112C354 104 356 92 354 82L364 92L374 82C378 106 368 124 354 126C346 156 256 164 250 128Z') +
        L('red', 'M270 130h36v-22M306 108h22', 5) + L('red', 'M328 98l18 18m0-18l-18 18', 6),
    ],
  }),
  bottles: () => ({
    bg: paper('bottles') + water(208),
    pieces: [
      // no hands to write with
      oona(108, 188, 0.900, { flip: true }),
      // a hummed letter in a bottle
      notes(214, 92, 1.300) + G('rotate(18 250 184)', place('bottle', 250, 184, 1.100)),
      // HELLO from far away
      R('navy', 254, 26, 134, 70, 18) + R('foam', 259, 31, 124, 60, 14) + P('navy', 'M326 92L352 124L354 92Z') +
        '<text class="sc-word" x="321" y="74" font-size="36" text-anchor="middle">HELLO</text>' +
        P('sand', 'M304 210Q350 168 400 204V210Z') + place('tree', 362, 168, 0.560),
    ],
  }),
  moth: () => ({
    bg: paper('moth') + E('sky', 156, 206, 148, 48),
    pieces: [
      // a moth by the water
      place('moth', 156, 90, 1.450) + place('rock', 36, 178, 0.640),
      // only her reflection
      G('translate(156 206) scale(0.950 -0.620)', place('moth', 0, 0, 1)),
      // Oona holds very still
      oona(326, 208, 0.600) + sparkle(266, 60, 1.700, 'plum') + sparkle(44, 68, 1.400, 'plum'),
    ],
  }),
};

// After the third trip the picture keeps changing: each new trip brings another visitor to another spot.
const VISITORS = ['snail', 'duck', 'crab', 'frog', 'kite', 'puffin', 'flower', 'boat', 'mushroom', 'star', 'apple'];
const RESTS = [[34, 228], [366, 228], [34, 34], [200, 236], [366, 34]];
const visitor = n => {
  const [x, y] = RESTS[n % RESTS.length];
  return C('foam', x, y, 25) + place(VISITORS[n % VISITORS.length], x, y, 0.300) + sparkle(x + (x > 200 ? -34 : 34), y - 10, 0.700);
};

export function page(id, shown = 3) {
  if (!Object.hasOwn(PAGES, id)) throw new Error(`Unknown page: ${id}`);
  const { bg, pieces } = PAGES[id]();
  const { title, lines } = STORY[id];
  const all = shown > pieces.length ? [...pieces, visitor(shown - pieces.length - 1)] : pieces;
  return book([title, ...lines.slice(0, Math.max(0, shown))].join('. ').replace(/\.\./g, '.'), shown, bg, all);
}

// ---------------------------------------------------------------- opening
const INTRO_ART = [
  // a very old whale
  () => sky() + C('sun', 270, 130, 90) + water(180) + oona(196, 168, 1.480) +
    many([[236, 118, 5], [250, 126, 3], [226, 130, 3.500], [262, 150, 4]], (x, y, r) => C('stone', x, y, r)) +
    L('stone', 'M62 150q-4 8 2 16M128 142q6 8 2 18', 3) + water(226, 'sea2'),
  // an island grew on her back
  () => sky() + C('sun', 200, 96, 80) + cloud(60, 50, 0.700) + water(188) + oona(200, 186, 1.440) +
    islet(186, 126, 1.280) + water(232, 'sea2'),
  // she is forgetting: memories float away
  () => paper('bridge') + water(184) + oona(136, 186, 1.160, { eye: 'sad', smile: false }) + islet(126, 140, 0.800) +
    many([[232, 112, 26, 'shell'], [284, 76, 30, 'key'], [342, 50, 24, 'bell'], [362, 128, 20, 'frog'], [204, 44, 18, 'spoon']], (x, y, r, n) =>
      C('foam', x, y, r) + place(n, x, y, r / 70)) +
    C('foam', 210, 144, 7) + C('foam', 320, 106, 5) + water(228, 'sea2'),
  // will you help
  () => sky() + C('sun', 130, 100, 74) + water(176) + oona(284, 180, 0.980) + islet(276, 140, 0.700) +
    P('wood', 'M26 196H166Q152 232 120 232H66Q40 232 26 196Z') + place('puffin', 66, 164, 0.860) +
    P('red', 'M108 200Q108 160 130 160T152 200Z') + C('wood', 130, 142, 19) +
    P('ink', 'M110 142C106 116 154 116 150 142C140 130 124 132 110 142Z') +
    C('ink', 126, 144, 2.400) + C('ink', 140, 144, 2.400) + L('ink', 'M127 152q6 6 12 0', 2) + E('pink', 119, 151, 4, 3) +
    L('red', 'M142 174Q158 170 168 148', 8) + C('wood', 169, 146, 5) +
    C('sun', 178, 124, 23) + place('star', 178, 124, 0.460) + sparkle(208, 104, 0.800) +
    water(224, 'sea2'),
];

export const introScene = n =>
  `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="${INTRO[n]}">${INTRO_ART[n]()}</svg>`;

// ---------------------------------------------------------------- game backdrops
// One island behind every game: sky, the sea on the horizon, hills and two trees. The ground says which family it is.
const GROUND = {
  cars: x => R('stone', 0, 520, 800, 44) + many([0, 1, 2, 3, 4, 5, 6], i => R('foam', 30 + i * 118, 540, 52, 6, 3)) + place('rock', x, 506, 0.6),
  // A meadow with no water, fence or rock: only flowers along the bottom edge.
  maths: () => many([[40, 562, 'foam'], [150, 584, 'pink'], [252, 588, 'sun'], [546, 586, 'foam'], [656, 566, 'pink'], [768, 586, 'sun']], (fx, fy, c) =>
    L('moss', `M${fx} ${fy}v14`, 4) + C(c, fx, fy, 7) + C('amber', fx, fy, 3)),
  // The rocks lie to the right, clear of the buttons a game puts along the bottom middle.
  physics: x => P('sand', 'M520 600Q640 500 800 470V600Z') + many([0, 1, 2], i => place('rock', x + 300 + i * 62, 552 + (i % 2) * 10, 0.5)),
  colour: x => many([['red', 0], ['sun', 1], ['pink', 2], ['plum', 3], ['amber', 4]], (c, i) =>
    L('moss', `M${x + i * 64} 566v-26`, 4) + C(c, x + i * 64, 536, 11) + C('foam', x + i * 64, 536, 4)),
};
export function backdrop(family, rng) {
  const luck = typeof rng === 'function' ? rng : () => 0.5;
  const key = Object.hasOwn(GROUND, family) ? family : 'colour';
  const nudge = span => Math.round(luck() * span);
  return `<svg class="art backdrop ${key}" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${
    '<rect class="sc-sky-top" width="800" height="600"/>' + K('sky-low', wave(240, 22, 400, 0, 800, 600)) +
    C('sun', 90 + nudge(120), 90, 42) + cloud(470 + nudge(180), 80 + nudge(40), 0.9) +
    (key === 'maths' ? meadow(nudge) + GROUND.maths() : island(key, nudge))
  }</svg>`;
}

// The maths games play on open grass: far hills on the horizon, and solid ground under everything.
const meadow = nudge =>
  P('moss', 'M0 340Q110 250 250 322Q340 268 450 320Q570 244 690 312Q750 282 800 296V600H0Z') +
  place('tree', 262 + nudge(16), 296, 0.55) + place('tree', 556 + nudge(16), 284, 0.62) +
  place('tree', 66 + nudge(40), 300, 1.1) + place('tree', 724 + nudge(30), 292, 1) +
  P('leaf', 'M0 362Q200 316 400 346T800 336V600H0Z') +
  L('moss', 'M262 420q8-14 16 0M520 404q8-14 16 0M300 540q8-14 16 0M486 512q8-14 16 0M96 450q8-14 16 0M690 452q8-14 16 0', 4);

function island(key, nudge) {
  return R('sea', 0, 350, 800, 250) + L('foam', `M${60 + nudge(80)} 380h70M${540 + nudge(80)} 398h90`, 5) +
    P('leaf', 'M0 600V430Q120 372 280 458Q340 490 420 600Z') +
    P('moss', 'M430 600Q560 420 700 436Q760 444 800 424V600Z') +
    place('tree', 70 + nudge(40), 424, 1.3) + place('tree', 704 + nudge(40), 418, 1.05) +
    P('leaf', 'M0 600V494Q200 458 400 492T800 482V600Z') + GROUND[key](230 + nudge(120));
}
