// Picture-book scenes as pure SVG strings. No inline styles: colours are f-*/s-*/sc-* classes.
import { place } from './art.js';
import { STORY, INTRO, FINALE } from './story.js';

const P = (c, d) => `<path class="f-${c}" d="${d}"/>`;
const K = (c, d) => `<path class="sc-${c}" d="${d}"/>`;
const C = (c, x, y, r) => `<circle class="f-${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const E = (c, x, y, rx, ry, a = 0) => `<ellipse class="f-${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${a ? ` transform="rotate(${a} ${x} ${y})"` : ''}/>`;
const R = (c, x, y, w, h, r = 0) => `<rect class="f-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (c, d, w = 5) => `<path class="s-${c}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const G = (t, ...s) => `<g transform="${t}">${s.join('')}</g>`;
const at = (x, y, s = 1, ...kids) => G(`translate(${x} ${y}) scale(${s})`, ...kids);
const many = (list, fn) => list.map(a => fn(...a)).join('');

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

const PAGES = {
  shells: () => ({
    bg: paper('shells') + C('sun', 200, 70, 46) + water(130) +
      P('sand', 'M0 200C70 178 130 206 200 196C270 186 320 160 400 176V260H0Z'),
    pieces: [
      // little Oona with her heap of shells
      oona(78, 120, 0.620, { old: false }) +
        many([['shell3', 26, 204, 0.360], ['shell5', 56, 222, 0.400], ['shell2', 90, 204, 0.400], ['shell4', 118, 226, 0.340], ['shell6', 34, 238, 0.320], ['shell', 74, 188, 0.380]], (n, x, y, s) => place(n, x, y, s)),
      // the best one, handed over
      L('foam', 'M122 100Q182 56 196 118', 5) + sparkle(158, 136, 1.200) + sparkle(236, 140, 0.900) + sparkle(204, 100, 0.700) +
        place('shell', 197, 150, 0.580) + place('crab', 196, 204, 0.660),
      // the crab, much later, wearing it
      E('wood', 322, 228, 62, 10) + place('crab', 320, 186, 1.140) + G('rotate(8 320 122)', place('shell', 320, 126, 0.900)) +
        sparkle(266, 110, 1) + sparkle(378, 130, 1.200),
    ],
  }),
  frogs: () => ({
    bg: paper('frogs') + C('sun', 205, 46, 30) + water(160),
    pieces: [
      // spring: asleep on her back
      oona(76, 172, 0.660, { eye: 'closed' }) +
        many([[52, 130, 0.400], [96, 134, 0.340]], (x, y, s) => place('frog', x, y, s) + L('leaf', `M${x - 9} ${y - 6}h6M${x + 3} ${y - 6}h6`, 3)) +
        zed(108, 100, 0.900) + zed(124, 82, 1.300) +
        many([[24, 34, 0.300], [66, 58, 0.220], [26, 86, 0.200], [112, 30, 0.240]], (x, y, s) => place('flower', x, y, s)),
      // awake, far out: nothing but sea, a speck of land behind
      P('plum', 'M136 160q12-14 26-8q10-8 22 8Z') + L('plum', 'M160 152v-14M160 138l-9 4M160 138l9 4', 3) + L('sea', 'M158 118q8-8 16 0q8-8 16 0M214 96q7-7 14 0q7-7 14 0', 3) +
        E('moss', 204, 218, 44, 12) + place('frog', 204, 184, 0.780) + place('frog2', 160, 214, 0.480) +
        L('ink', 'M204 138v-18M180 144l-10-14M228 144l10-14', 4),
      // the sea song
      oona(326, 180, 0.720, { spout: true }) + notes(300, 84, 1.100) + notes(362, 56, 0.900, 'red') + notes(262, 46, 0.800, 'plum') +
        place('frog3', 318, 138, 0.440) + place('frog', 356, 138, 0.460),
    ],
  }),
  fireflies: () => ({
    bg: paper('fireflies') + water(176, 'sea2') +
      many([[30, 30], [92, 56], [176, 24], [250, 44], [372, 28], [134, 90], [316, 76]], (x, y) => C('foam', x, y, 2)),
    pieces: [
      // no moon: only dark clouds and a worried Oona
      `<g>${P('navy', 'M10 66C-6 66-2 42 18 44C20 22 56 18 66 36C80 24 108 32 104 48C128 46 130 68 110 68Z')}${P('navy', 'M84 104C70 104 72 88 88 88C92 72 118 72 124 88C142 86 144 104 130 104Z')}</g>` +
        oona(72, 186, 0.640, { eye: 'sad', smile: false, flip: true }),
      // the line of light
      many([[136, 188], [158, 168], [184, 158], [212, 154], [238, 140], [256, 118], [278, 104]], (x, y) => C('amber', x, y, 10) + C('sun', x, y, 6.500) + C('foam', x, y, 3)) +
        place('firefly', 168, 122, 0.460) + place('firefly', 232, 90, 0.400, true) +
        L('amber', 'M140 206h20M188 188h24M232 176h18', 4),
      // home
      P('moss', 'M262 196C272 144 302 120 336 130C366 110 396 130 400 140V200Z') + P('leaf', 'M250 200C290 172 350 178 400 166V206Z') +
        place('tree', 376, 118, 0.520) + place('house', 326, 118, 0.800) + place('lantern', 280, 160, 0.340) +
        C('sun', 318, 130, 7) + oona(292, 216, 0.460, { flip: true }),
    ],
  }),
  magpie: () => ({
    bg: paper('magpie') + C('sun', 200, 130, 92) + water(196) ,
    pieces: [
      // off with the spoon
      place('magpie', 68, 66, 0.940, true) + G('rotate(70 110 86)', place('spoon', 110, 92, 0.560)) +
        L('wood', 'M14 108q22 6 40-6M8 86q10 2 18-2M30 126q16 2 30-10', 4),
      // hat, key, bell in the nest
      L('wood', 'M150 144H256', 9) + place('hat', 170, 84, 0.560) + place('key', 214, 90, 0.500) + place('bell', 246, 80, 0.480) +
        P('wood', 'M150 100Q204 118 260 100Q252 144 204 144T150 100Z') + L('amber', 'M154 108Q204 128 256 108M168 124Q204 140 242 122M180 134l40-18M196 112l36 24', 3.500),
      // birthday: everything back, wrapped
      oona(298, 204, 0.860) +
        many([[268, 134, 34, 32, 'red', 'sun'], [306, 120, 38, 46, 'sea', 'pink'], [348, 138, 30, 28, 'plum', 'sun']], (x, y, w, h, c, r) =>
          R(c, x, y, w, h, 4) + R(r, x + w / 2 - 4, y, 8, h) + R(r, x - 2, y + 6, w + 4, 6, 3) +
          L(r, `M${x + w / 2} ${y}q-18-18-12-2M${x + w / 2} ${y}q18-18 12-2`, 5)) +
        place('candle', 325, 92, 0.440) + place('magpie', 372, 96, 0.580) + sparkle(276, 100, 1) + sparkle(366, 40, 1.200, 'red') +
        L('red', 'M272 62l8 12M296 40l2 14M346 66l-8 12', 5),
    ],
  }),
  bridge: () => ({
    bg: paper('bridge') + water(186) +
      P('leaf', 'M0 160C40 146 100 148 142 160L134 186L148 204L130 236V260H0Z') +
      P('leaf', 'M400 160C360 146 300 148 258 160L268 186L254 206L272 236V260H400Z') +
      P('moss', 'M0 226C50 214 100 232 130 236V260H0ZM400 226C350 214 300 232 272 236V260H400Z') +
      place('tree', 28, 130, 0.640) + place('tree', 376, 130, 0.640),
    pieces: [
      // the storm
      P('navy', 'M118 66C90 66 94 30 124 34C128 4 178-2 192 22C210 2 252 10 250 34C290 26 300 66 270 66Z') +
        P('stone', 'M140 70C120 70 126 50 146 52C152 36 184 38 188 52C206 44 224 58 214 70Z') +
        P('sun', 'M196 56L168 112H190L176 160L226 94H202L220 56Z') +
        L('sea', 'M118 84l-10 20M140 92l-8 16M252 82l-10 20M278 84l-8 16', 4) + L('ink', 'M200 176l-10 16l16 14l-14 18', 5),
      // everyone carries one plank
      place('frog', 58, 178, 0.480) + G('rotate(-8 58 148)', R('wood', 26, 144, 66, 11, 4)) +
        place('crab', 112, 182, 0.460) + G('rotate(6 112 154)', R('amber', 82, 150, 62, 11, 4)) +
        place('puffin', 326, 168, 0.620, true) + G('rotate(-5 326 134)', R('wood', 294, 132, 68, 11, 4)),
      // soup on the finished bridge
      many([[132], [156], [180], [204], [228], [252]], x => R('amber', x, 188, 21, 13, 3)) + L('wood', 'M134 201Q200 230 266 201', 8) +
        P('red', 'M170 160H232Q228 190 201 190T170 160Z') + E('foam', 201, 160, 31, 7) + E('amber', 201, 161, 25, 4.500) +
        L('foam', 'M188 148q-8-9 0-18M204 146q-8-9 0-18M220 148q-8-9 0-18', 5) +
        place('spoon', 242, 164, 0.340) + place('cup', 146, 172, 0.260) + place('cup', 260, 178, 0.260, true),
    ],
  }),
  crab: () => ({
    bg: paper('crab') + C('sun', 200, 54, 28) + water(150) +
      P('navy', 'M-30 260C-30 130 70 96 190 96C270 96 330 114 352 138C368 118 372 100 368 84C352 82 338 70 340 52C358 52 370 62 374 76C380 60 392 50 410 52C408 72 396 84 382 86C396 160 390 220 380 260Z') +
      P('leaf', 'M-10 260C-6 150 90 112 190 112C300 112 366 160 368 260Z') +
      P('sand', 'M0 228C90 192 170 232 250 206C300 192 350 204 366 224L368 260H0Z') +
      many([[20, 150], [384, 140], [392, 168]], (x, y) => C('stone', x, y, 3.500)),
    pieces: [
      // lost
      place('crab', 62, 208, 0.860) + L('red', 'M46 128C46 108 80 108 78 128C76 142 62 140 62 154', 8) + C('red', 62, 170, 5) +
        place('tree', 40, 130, 0.520) + place('tree', 120, 104, 0.600) + place('mushroom', 120, 168, 0.400),
      // left, left, forward
      `<g>${R('foam', 142, 92, 118, 46, 12)}</g>` +
        place('turn-left', 163, 115, 0.340) + place('turn-left', 201, 115, 0.340) + place('up', 239, 115, 0.340) +
        P('foam', 'M188 137L200 156L210 137Z') + place('puffin', 208, 190, 0.660, true) +
        L('wood', 'M118 232h14M148 236h14M178 232h12', 6),
      // the first map
      G('rotate(5 332 180)', R('wood', 270, 134, 124, 100, 8), R('foam', 270, 130, 124, 98, 8),
        P('sea', 'M284 190C284 160 330 156 354 174C362 168 366 160 366 154L376 160L384 152C386 170 376 180 366 184C360 206 290 214 284 190Z'),
        P('leaf', 'M300 174C308 146 350 148 356 176C338 170 318 170 300 174Z'), C('foam', 296, 188, 3.500),
        L('red', 'M298 214h24v-16M322 198h22', 3.500), L('red', 'M340 160l12 12m0-12l-12 12', 4.500)) +
        G('rotate(40 376 224)', R('amber', 370, 196, 12, 48, 3), P('ink', 'M370 244h12l-6 14Z')),
    ],
  }),
  bottles: () => ({
    bg: paper('bottles') + C('sun', 262, 70, 30) + water(166),
    pieces: [
      // no hands: paper and pencil float by
      oona(76, 168, 0.680, { eye: 'sad', smile: false, flip: true }) +
        G('rotate(-12 50 78)', R('foam', 26, 50, 48, 58, 4), L('stone', 'M34 64h32M34 76h32M34 88h18', 3.500)) +
        G('rotate(40 102 78)', R('amber', 96, 46, 12, 52, 3), R('pink', 96, 40, 12, 10, 4), P('ink', 'M96 98h12l-6 14Z')),
      // hummed into bottles
      notes(152, 96, 0.900) + notes(188, 130, 0.700, 'plum') + L('foam', 'M140 130Q180 66 212 138', 4) +
        G('rotate(14 214 178)', place('bottle', 214, 176, 0.880)) + notes(214, 190, 0.360, 'red') +
        L('sky', 'M178 214q12-8 24 0t24 0t24 0', 5),
      // HELLO from far away
      P('sand', 'M276 216C290 170 340 160 400 162V232H276Z') + place('tree', 386, 128, 0.520) +
        C('wood', 306, 138, 18) + P('red', 'M286 196Q290 154 308 154T328 196Z') + P('amber', 'M284 134Q306 100 330 134Z') +
        C('ink', 300, 140, 2.600) + C('ink', 314, 140, 2.600) + L('ink', 'M300 148q7 7 14 0', 2.500) + L('red', 'M324 168Q346 160 350 140', 8) +
        R('foam', 286, 46, 108, 46, 14) + P('foam', 'M314 90L318 112L338 90Z') +
        '<text class="sc-word" x="340" y="79" font-size="28" text-anchor="middle">HELLO</text>',
    ],
  }),
  moth: () => ({
    bg: paper('moth') + C('sun', 318, 56, 34) + water(150) + E('sky', 96, 206, 108, 46),
    pieces: [
      // lands by the water
      P('leaf', 'M0 150C40 128 90 140 120 156C90 170 30 172 0 180Z') + place('rock', 56, 144, 0.620) +
        place('moth', 74, 92, 0.920) + L('plum', 'M18 40q26-4 34 16', 3) + place('flower', 14, 134, 0.400),
      // only her reflection
      G('translate(98 205) scale(0.920 -0.680) translate(-50 -50)', P('plum', 'M48 36C34 16 4 18 5 38C6 58 30 60 48 52ZM52 36C66 16 96 18 95 38C94 58 70 60 52 52Z'),
        P('wood', 'M48 52C30 50 14 62 20 78C28 92 46 80 48 62ZM52 52C70 50 86 62 80 78C72 92 54 80 52 62Z'),
        E('sand', 50, 58, 10, 29), C('sand', 50, 36, 13), C('ink', 45, 35, 3.400), C('ink', 55, 35, 3.400)) +
        L('foam', 'M38 186h34M112 200h40M50 228h22M124 232h24', 4),
      // Oona holds still; two dance above her
      oona(300, 196, 0.940) + L('foam', 'M198 232h38M352 240h36', 4) +
        L('plum', 'M252 114C240 60 304 40 322 78S380 108 372 60', 3) +
        place('moth', 262, 100, 0.520) + G('rotate(16 352 72)', place('moth', 352, 72, 0.520)) +
        sparkle(306, 112, 0.900) + sparkle(232, 54, 1.100) + sparkle(386, 120, 0.800),
    ],
  }),
};

export function page(id, shown = 3) {
  if (!Object.hasOwn(PAGES, id)) throw new Error(`Unknown page: ${id}`);
  const { bg, pieces } = PAGES[id]();
  const { title, lines } = STORY[id];
  return book([title, ...lines.slice(0, Math.max(0, shown))].join('. ').replace(/\.\./g, '.'), shown, bg, pieces);
}

// ---------------------------------------------------------------- opening and ending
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

export const finale = () =>
  `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="${FINALE.join(' ')}">` +
  sky() + C('amber', 200, 150, 118) + C('sun', 200, 150, 94) +
  many([[34, 100, 'shell'], [62, 52, 'frog'], [126, 30, 'firefly'], [164, 52, 'magpie'], [236, 52, 'spoon'], [274, 30, 'crab'], [338, 52, 'bottle'], [366, 100, 'moth']], (x, y, n) =>
    C('foam', x, y, 23) + place(n, x, y, 0.350)) +
  water(192) + oona(200, 188, 1.320, { spout: false }) + islet(188, 136, 1) + place('puffin', 92, 130, 0.440) +
  sparkle(98, 80, 1) + sparkle(312, 92, 1.200) + water(234, 'sea2') + '</svg>';
