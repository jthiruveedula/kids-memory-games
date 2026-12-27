// Picture-book scenes as pure SVG strings. No inline styles: colours are f-*/s-*/sc-* classes.
import { place } from './art.js';
import { STORY, INTRO } from './story.js';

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

const PUFF = 'M-52 10C-70 10-68-12-48-10C-46-28-16-32-6-16C8-30 34-24 34-8C62-12 66 10 46 10Z';
// Oona asleep on the night sea, for the goodnight page.
export const sleepingOona = () => `<svg class="art sleeper" viewBox="0 0 400 260" aria-hidden="true" focusable="false">${
  oona(200, 150, 1.5, { eye: 'closed' })}${zed(296, 84, 1.6)}${zed(326, 52, 2.2)}${L('foam', 'M30 222q30-16 60 0t60 0t60 0t60 0t60 0t60 0', 7)}</svg>`;

// One place on its own, for a picture tile.
export const spotArt = id => `<svg class="art spot-pic" viewBox="-75 -75 150 145" aria-hidden="true" focusable="false">${SPOT_ART[id]()}</svg>`;

function spot(id, [x, y], s, foggy) {
  return `<g class="spot spot-${id}${foggy ? ' is-foggy' : ''}" transform="translate(${x} ${y}) scale(${s})">` +
    `<g class="fog-back">${G('translate(0 6) scale(1.350 1.900)', P('foam', PUFF))}</g>` +
    `<g class="spot-art"><g class="bob">${SPOT_ART[id]()}</g></g>` +
    `<g class="fog">${at(-18, 34, 1, P('foam', PUFF))}${at(30, 8, 0.800, P('foam', PUFF))}${zed(32, -34, 1.200)}${zed(50, -54, 1.700)}</g></g>`;
}

// ---------------------------------------------------------------- map
export const MAP = { land: [1240, 760], port: [400, 720] };
export const SPOTS = {
  shells: { land: [285, 425], port: [112, 492] },
  frogs: { land: [368, 250], port: [288, 408] },
  fireflies: { land: [550, 182], port: [112, 130] },
  magpie: { land: [736, 196], port: [288, 160] },
  bridge: { land: [908, 280], port: [112, 250] },
  crab: { land: [470, 430], port: [288, 530] },
  bottles: { land: [848, 432], port: [112, 372] },
  moth: { land: [662, 410], port: [288, 284] },
};

// Oona on the map, in landscape coordinates. The eye sits at (170,470).
function mapWhale() {
  const lid = 'M-30-26H30V6Q0 46-30 6Z';
  return P('navy', 'M60 470C60 400 160 372 300 372H900C972 372 1060 330 1090 262C1060 250 1030 225 1025 190C1070 195 1105 215 1122 240C1135 205 1170 180 1210 178C1210 220 1180 255 1148 268C1140 380 1080 600 860 620H320C150 620 60 560 60 470Z') +
    P('sky', 'M63 500C110 545 200 540 300 556C480 586 700 576 830 560C920 548 990 505 1040 470C1000 560 940 612 860 620H320C190 620 90 578 63 500Z') +
    L('sea', 'M140 572Q300 596 520 596M200 596Q340 612 500 612M600 596Q740 596 860 578', 6) +
    `<g class="oona-eye">${E('foam', 170, 470, 25, 23)}${C('ink', 168, 472, 14)}${C('foam', 174, 465, 5)}` +
    `<g transform="translate(170 470)"><g class="oona-lid">${P('navy', lid)}${L('sky', 'M-24 8Q0 32 24 8', 5)}</g></g></g>` +
    L('stone', 'M136 438Q168 418 206 434', 9) +
    E('pink', 190, 510, 17, 10) + L('ink', 'M66 505Q130 545 232 522', 7) +
    many([[86, 428, 6], [100, 414, 4], [1040, 372, 7], [1056, 352, 4], [1022, 396, 4]], (x, y, r) => C('stone', x, y, r)) +
    P('sky', 'M116 392C112 366 96 350 78 356C66 360 62 346 76 338C96 328 114 342 120 360C126 342 144 328 164 338C178 346 174 360 162 356C144 350 128 366 124 392Z') +
    C('sky', 66, 376, 7) + C('sky', 176, 374, 7);
}

const trail = pts => `<path class="s-sand" d="M${pts.join('L')}" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 22"/>`;
const ORDER = ['shells', 'frogs', 'fireflies', 'magpie', 'bridge', 'bottles', 'moth', 'crab'];

function landscape() {
  return `<rect class="sc-sky-top" x="-3000" y="-3000" width="7240" height="3480"/>` +
    C('amber', 640, 330, 340) + C('sun', 640, 330, 270) +
    K('sky-low', wave(330, 36, 620, -3000, 4240, 480)) +
    cloud(150, 130, 1.300) + cloud(1080, 100, 1) + cloud(370, 60, 0.700) +
    P('pink', 'M-3000 470V410C-200 390-60 300 90 350C160 370 190 330 290 340C380 350 400 440 520 470ZM720 470C840 440 880 360 970 370C1040 380 1080 330 1180 340C1280 350 1340 420 1500 400C2400 390 4240 420 4240 420V470Z') +
    K('sea', wave(432, 10, 150, -3000, 4240, 3000)) +
    L('sky', 'M20 470h50M1150 480h60M1185 520h34M22 660h46', 6) +
    mapWhale() +
    // island: far hill, near hill, beach fringe
    P('moss', 'M232 420C222 330 282 252 372 222C404 122 512 92 578 132C640 92 738 104 774 160C866 150 968 214 980 320C990 372 978 410 950 430Z') +
    P('sand', 'M222 420C240 372 300 372 380 372H900C956 374 1000 380 986 430C990 470 950 494 912 482C884 514 834 508 806 490C770 516 720 510 690 492C650 520 596 514 566 494C530 518 470 516 444 492C408 516 352 510 328 486C292 506 224 480 222 420Z') +
    P('leaf', 'M226 414C224 340 300 306 382 318C440 258 560 264 622 306C692 250 800 250 858 312C928 296 984 344 978 414C970 466 936 472 908 458C876 488 832 484 806 464C768 492 724 488 692 468C654 498 598 494 566 470C530 492 476 492 448 468C412 494 356 488 332 462C290 480 232 466 226 414Z') +
    many([[300, 320, 0.700], [462, 190, 0.800], [640, 160, 0.900], [690, 290, 0.620], [462, 310, 0.660], [820, 190, 0.720], [952, 380, 0.600], [590, 300, 0.500], [375, 370, 0.500], [755, 370, 0.640]], (x, y, s) => place('tree', x, y, s)) +
    many([[560, 440, 0.400], [760, 455, 0.300], [240, 385, 0.450]], (x, y, s) => place('rock', x, y, s)) +
    many([[380, 420, 0.240], [590, 360, 0.220], [930, 440, 0.260], [810, 345, 0.200]], (x, y, s) => place('flower', x, y, s)) +
    trail(ORDER.map(id => SPOTS[id].land.join(' ')));
}

function portrait() {
  return `<rect class="sc-sky-top" x="-3000" y="-3000" width="6400" height="3420"/>` +
    C('amber', 200, 170, 205) + C('sun', 200, 170, 165) +
    K('sky-low', wave(300, 24, 320, -3000, 3400, 560)) +
    cloud(20, 80, 0.800) + cloud(385, 260, 0.700) + cloud(372, 50, 0.500) +
    P('pink', 'M-3000 560V500C-100 470-40 420 40 450C90 470 120 560 200 560ZM260 560C310 520 330 450 390 460C440 468 500 520 3400 500V560Z') +
    K('sea', wave(548, 7, 90, -3000, 3400, 3000)) +
    G('translate(-16 512) scale(0.330)', mapWhale()) +
    G('translate(0 -22)', P('moss', 'M40 624C36 540 58 480 46 420C30 350 70 300 56 230C46 170 66 100 108 96C136 90 150 40 196 36C244 36 252 92 290 100C338 104 356 170 340 230C330 300 376 340 356 410C340 480 368 560 362 624Z') +
    P('leaf', 'M40 624C50 520 30 460 70 430C60 350 100 320 160 326C180 250 260 244 300 300C356 300 366 370 340 420C378 470 362 560 362 624Z') +
    P('moss', 'M44 624C40 560 66 520 112 524C150 462 232 466 262 514C318 496 366 540 358 624Z') +
    P('sand', 'M36 616C66 596 104 612 140 604C184 594 224 614 272 602C312 594 340 610 368 612C364 644 334 646 316 632C298 654 260 652 242 634C220 658 180 654 162 634C142 654 104 652 86 632C68 648 38 640 36 616Z')) +
    many([[200, 96, 0.640], [262, 236, 0.500], [120, 200, 0.480], [200, 330, 0.560], [205, 452, 0.500], [52, 310, 0.420], [350, 345, 0.420], [200, 575, 0.700], [345, 588, 0.460], [46, 580, 0.460]], (x, y, s) => place('tree', x, y, s)) +
    many([[215, 190, 0.200], [190, 400, 0.240], [185, 520, 0.200]], (x, y, s) => place('flower', x, y, s)) +
    trail(['shells', 'crab', 'frogs', 'bottles', 'bridge', 'moth', 'magpie', 'fireflies']
      .sort((a, b) => SPOTS[b].port[1] - SPOTS[a].port[1]).map(id => SPOTS[id].port.join(' ')));
}

export function mapScene(isPortrait = false, { eye = 3, foggy = [] } = {}) {
  const key = isPortrait ? 'port' : 'land';
  const [w, h] = MAP[key];
  const spots = Object.entries(SPOTS).map(([id, p]) => spot(id, p[key], isPortrait ? 0.780 : 1, foggy.includes(id))).join('');
  const front = isPortrait
    ? K('sea2', wave(690, 7, 80, -3000, 3400, 3000)) + K('sea', wave(712, 6, 100, -3040, 3400, 3000))
    : K('sea2', wave(596, 14, 170, -3000, 4240, 3000)) + K('sea', wave(668, 12, 210, -3070, 4240, 3000)) +
      K('sea2', wave(722, 12, 180, -3020, 4240, 3000)) + L('sky', 'M120 640q18-10 36 0M900 650q18-10 36 0M560 700q18-10 36 0', 6) +
      at(1150, 600, 1, `<g class="bob">${place('boat', 0, 0, 0.800)}</g>`);
  return `<svg class="map-art eye-${Math.min(3, Math.max(0, eye | 0))}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">` +
    (isPortrait ? portrait() : landscape()) + front + spots + '</svg>';
}

// ---------------------------------------------------------------- story pages (400x260)
const paper = id => `<rect class="sc-paper-${id}" width="400" height="260"/>`;
const sky = () => `<rect class="sc-sky-top" width="400" height="260"/>` + K('sky-low', wave(105, 14, 200, 0, 400, 260));
const water = (y, c = 'sea') => K(c, wave(y, 6, 80, 0, 400, 260));

function book(label, shown, bg, pieces) {
  const groups = pieces.map((p, i) => `<g class="piece piece-${i + 1}${i >= shown ? ' is-missing' : ''}">${p}</g>`).join('');
  return `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="${label.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${bg}${groups}</svg>`;
}

// One clear picture per game: a flat background and three solid parts that never cover each other
// by accident. Parts not found yet are not drawn at all (css/art.css).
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
  maths: x => place('rock', x, 566, 0.5) + L('wood', 'M24 520H200M40 500v40M110 500v40M180 500v40', 7),
  physics: x => P('sand', 'M520 600Q640 500 800 470V600Z') + many([0, 1, 2], i => place('rock', x + i * 62, 552 + (i % 2) * 10, 0.5)),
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
    R('sea', 0, 350, 800, 250) + L('foam', `M${60 + nudge(80)} 380h70M${540 + nudge(80)} 398h90`, 5) +
    P('leaf', 'M0 600V430Q120 372 280 458Q340 490 420 600Z') +
    P('moss', 'M430 600Q560 420 700 436Q760 444 800 424V600Z') +
    place('tree', 70 + nudge(40), 424, 1.3) + place('tree', 704 + nudge(40), 418, 1.05) +
    P('leaf', 'M0 600V494Q200 458 400 492T800 482V600Z') + GROUND[key](230 + nudge(120))
  }</svg>`;
}
