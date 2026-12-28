// Little pictures to press onto a page. Each is drawn on a 100 by 100 square, and
// the same shapes make the button and the print, so what you tap is what you get.
//
// Roles: colour takes the chosen colour, light is paper white, ink is solid, line is an outline only.
import { GLOW, GOLD, bow } from './brushes.js';

const INK = '#2b2118';
const PALE = '#fffef8';
const WIDE = 5;

const o = (x, y, r, tall = r) => `M${x} ${y - tall}a${r} ${tall} 0 1 0 .1 0Z`;
const wheel = (x, y, r) => [['ink', o(x, y, r)], ['light', o(x, y, r * 0.45)]];

export const STAMPS = {
  apple: { name: 'Apple', shapes: [
    ['colour', 'M50 34C38 22 12 26 12 54C12 78 30 94 42 92C47 91 53 91 58 92C70 94 88 78 88 54C88 26 62 22 50 34Z'],
    ['line', 'M50 34C49 24 52 14 60 8'],
    ['light', 'M54 22C60 10 74 8 84 12C80 24 66 30 54 22Z'],
  ] },
  eyes: { name: 'Eyes', shapes: [
    ['light', 'M28 22a22 27 0 1 0 .1 0Z'],
    ['light', 'M72 22a22 27 0 1 0 .1 0Z'],
    ['colour', 'M32 40a13 15 0 1 0 .1 0Z'],
    ['colour', 'M76 40a13 15 0 1 0 .1 0Z'],
    ['ink', 'M33 48a6 8 0 1 0 .1 0Z'],
    ['ink', 'M77 48a6 8 0 1 0 .1 0Z'],
  ] },
  hat: { name: 'Hat', shapes: [
    ['colour', 'M24 70C24 34 34 16 50 16C66 16 76 34 76 70Z'],
    ['light', 'M24 70L25 56C40 62 60 62 75 56L76 70Z'],
    ['colour', 'M6 72C20 64 80 64 94 72C98 84 72 90 50 90C28 90 2 84 6 72Z'],
  ] },
  okra: { name: 'Okra slice', shapes: [
    ['colour', 'M50 6L71 21L92 38L84 62L76 88L50 88L24 88L16 62L8 38L29 21Z'],
    ['light', 'M50 18L79 41L68 77L32 77L21 41Z'],
    ['ink', 'M50 28a5 7 0 1 0 .1 0Z M68 42a5 7 0 1 0 .1 0Z M61 62a5 7 0 1 0 .1 0Z M39 62a5 7 0 1 0 .1 0Z M32 42a5 7 0 1 0 .1 0Z'],
  ] },
  onion: { name: 'Onion ring', shapes: [
    ['colour', 'M50 6a44 44 0 1 0 .1 0Z'],
    ['light', 'M50 17a33 33 0 1 0 .1 0Z'],
    ['colour', 'M50 29a21 21 0 1 0 .1 0Z'],
    ['light', 'M50 40a10 10 0 1 0 .1 0Z'],
  ] },
  cat: { name: 'Cat', shapes: [
    ['colour', 'M16 50L18 10L42 24Z'], ['colour', 'M84 50L82 10L58 24Z'], ['colour', o(50, 56, 38, 36)],
    ['ink', o(36, 50, 5, 7)], ['ink', o(64, 50, 5, 7)], ['ink', 'M43 62L57 62L50 70Z'],
    ['line', 'M38 74Q45 80 50 71Q55 80 62 74M22 62L4 58M22 70L5 74M78 62L96 58M78 70L95 74'],
  ] },
  dog: { name: 'Dog', shapes: [
    ['colour', 'M22 18Q50 4 78 18L82 62Q78 92 50 92Q22 92 18 62Z'],
    ['ink', 'M24 18Q4 18 5 44Q6 66 17 64Q26 50 24 18Z'], ['ink', 'M76 18Q96 18 95 44Q94 66 83 64Q74 50 76 18Z'],
    ['light', o(50, 68, 22, 18)], ['ink', o(37, 40, 5, 6)], ['ink', o(63, 40, 5, 6)], ['ink', o(50, 58, 9, 6)], ['line', 'M50 64V72Q43 80 37 74M50 72Q57 80 63 74'],
  ] },
  rabbit: { name: 'Rabbit', shapes: [
    ['colour', o(35, 28, 11, 25)], ['colour', o(65, 28, 11, 25)], ['light', o(35, 30, 4, 14)], ['light', o(65, 30, 4, 14)],
    ['colour', o(50, 67, 32, 28)], ['ink', o(38, 61, 5, 6)], ['ink', o(62, 61, 5, 6)], ['ink', 'M44 70L56 70L50 77Z'], ['line', 'M50 77Q45 86 39 81M50 77Q55 86 61 81'],
  ] },
  elephant: { name: 'Elephant', shapes: [
    ['colour', 'M10 88V48Q12 22 42 22H66V88H50V70H28V88Z'], ['colour', 'M58 18Q92 14 92 46V74Q92 84 82 84Q78 84 78 76V60Q58 62 54 44Z'],
    ['colour', 'M62 26C36 18 30 66 60 62Z'], ['ink', o(76, 38, 5)], ['line', 'M10 50Q3 56 5 66'],
  ] },
  turtle: { name: 'Turtle', shapes: [
    ['light', 'M20 62H36V82H20ZM56 62H72V82H56Z'], ['light', o(84, 50, 12)], ['colour', 'M8 66Q10 22 44 22Q76 22 80 66Z'],
    ['light', 'M44 32L58 42L54 57H34L30 42Z'], ['ink', o(87, 47, 3)],
  ] },
  fish: { name: 'Fish', shapes: [
    ['colour', 'M34 50L6 24V76Z'], ['colour', o(58, 50, 36, 27)], ['light', o(76, 43, 7)], ['ink', o(77, 43, 3.5)], ['line', 'M52 32Q62 50 52 68M38 40Q46 50 38 60M80 60Q76 64 72 62'],
  ] },
  duck: { name: 'Duck', shapes: [
    ['light', 'M80 26L96 34L80 42Z'], ['colour', 'M6 44Q20 56 44 50Q50 44 46 32A20 20 0 1 1 80 44Q90 86 48 86Q8 86 6 44Z'], ['light', 'M26 60Q44 56 58 60Q54 76 40 76Q28 74 26 60Z'], ['ink', o(68, 28, 4)],
  ] },
  chick: { name: 'Chick', shapes: [
    ['line', 'M40 84V95M60 84V95M33 95H46M54 95H67M50 14L44 4M50 14L56 5'], ['colour', o(50, 50, 36)], ['light', 'M40 50L50 42L60 50L50 60Z'], ['ink', o(36, 42, 5)], ['ink', o(64, 42, 5)], ['line', 'M15 54Q22 66 30 62M85 54Q78 66 70 62'],
  ] },
  owl: { name: 'Owl', shapes: [
    ['colour', 'M16 8L36 18H64L84 8L86 60Q82 92 50 92Q18 92 14 60Z'], ['light', o(34, 40, 16)], ['light', o(66, 40, 16)], ['ink', o(34, 40, 7)], ['ink', o(66, 40, 7)], ['ink', 'M43 52H57L50 65Z'], ['line', 'M34 72Q39 79 44 72Q50 79 56 72Q61 79 66 72'],
  ] },
  parrot: { name: 'Parrot', shapes: [
    ['light', 'M30 62L8 94L24 96L48 76Z'], ['colour', 'M40 12L34 3L52 8L56 2L60 12Z'], ['colour', 'M24 66V36Q24 10 50 10Q74 10 74 36Q78 80 48 82Q24 84 24 66Z'],
    ['light', o(54, 30, 12)], ['ink', o(56, 30, 5)], ['light', 'M68 18Q96 18 94 46Q93 58 84 62Q86 46 68 46Z'], ['light', 'M28 42Q56 42 52 74Q30 72 28 42Z'], ['line', 'M16 85H88'],
  ] },
  car: { name: 'Car', shapes: [
    ['colour', 'M6 70V52L22 46L34 26H66L82 46L95 52V70Z'], ['light', 'M31 46L39 33H48V46Z'], ['light', 'M54 46V33H62L70 46Z'], ...wheel(28, 70, 13), ...wheel(73, 70, 13),
  ] },
  racer: { name: 'Racing car', shapes: [
    ['colour', 'M4 34H24V42H18V52H6V42H4Z'], ['light', o(48, 40, 11)], ['colour', 'M8 66V52H36Q48 60 58 48L96 62V70H8Z'], ...wheel(24, 68, 14), ...wheel(76, 68, 14),
  ] },
  police: { name: 'Police car', shapes: [
    ['light', 'M38 28Q38 10 50 10Q62 10 62 28Z'], ['line', 'M29 17L20 12M71 17L80 12'], ['light', 'M20 50L32 27H68L82 50Z'], ['colour', 'M5 72V50H95V72Z'], ['light', 'M50 51L53 58L61 59L55 63L57 70L50 66L43 70L45 63L39 59L47 58Z'], ['line', 'M50 28V48'], ...wheel(24, 72, 12), ...wheel(77, 72, 12),
  ] },
  truck: { name: 'Monster truck', shapes: [
    ['colour', 'M8 50V34H40V14H70L78 34H94V50Z'], ['light', 'M47 34V21H66L71 34Z'], ['line', 'M24 50V62M76 50V62'], ...wheel(26, 72, 22), ...wheel(75, 72, 22),
  ] },
  bus: { name: 'Bus', shapes: [
    ['colour', 'M6 26Q6 18 14 18H86Q94 18 94 28V74H6Z'], ['light', 'M14 30H32V48H14ZM38 30H56V48H38ZM62 30H86V62H62Z'], ...wheel(27, 75, 12), ...wheel(73, 75, 12),
  ] },
  lorry: { name: 'Lorry', shapes: [
    ['light', 'M4 22H60V70H4Z'], ['colour', 'M60 34H80L95 52V70H60Z'], ['light', 'M67 42H77L85 53H67Z'], ['colour', o(32, 44, 13)], ...wheel(22, 72, 12), ...wheel(78, 72, 12),
  ] },
  tractor: { name: 'Tractor', shapes: [
    ['colour', 'M18 14H56V20H52V42H90V68H20V20H18Z'], ['light', 'M27 24H45V42H27Z'], ['line', 'M76 42V22M62 50H82M62 58H82'], ...wheel(30, 68, 23), ...wheel(80, 77, 14),
  ] },
  train: { name: 'Train', shapes: [
    ['colour', 'M8 20H42V44H64V24H78V44H92V72H8Z'], ['light', 'M16 28H34V44H16Z'], ['colour', 'M87 73L96 86H82Z'], ...wheel(22, 76, 12), ...wheel(48, 76, 12), ...wheel(72, 76, 12),
  ] },
  plane: { name: 'Plane', shapes: [
    ['colour', 'M8 20H22L36 44H16Z'], ['colour', 'M44 42L36 14H48L68 42Z'], ['light', 'M10 42H78Q95 44 95 53Q95 62 78 63H26Q10 60 10 42Z'], ['colour', 'M40 56H66L46 90H34Z'], ['ink', o(78, 51, 4)], ['ink', o(66, 49, 3)], ['ink', o(28, 50, 3)],
  ] },
  boat: { name: 'Boat', shapes: [
    ['line', 'M50 6V66'], ['colour', 'M44 12V60H12Z'], ['light', 'M56 20V60H84Z'], ['colour', 'M6 66H94L80 90H20Z'],
  ] },
  rocket: { name: 'Rocket', shapes: [
    ['light', 'M40 74H60L50 97Z'], ['colour', 'M32 50L12 78L36 74ZM68 50L88 78L64 74Z'], ['light', 'M50 4Q74 26 66 76H34Q26 26 50 4Z'], ['colour', 'M50 4Q62 14 66 30H34Q38 14 50 4Z'], ['colour', o(50, 48, 9)],
  ] },
};

// The youngest have no strip: each tap of the stamp brings the next of these.
export const EASY = ['apple', 'car', 'cat', 'bus', 'duck', 'eyes', 'truck', 'fish', 'hat'];

const flat = colour => ({ glitter: GOLD, glow: GLOW[1] })[colour] ?? colour;
const paint = (role, colour) => ({ colour, light: PALE, ink: INK })[role] ?? 'none';

// The picture on a button, in the colour now chosen.
export function face(id, colour) {
  const over = colour === 'rainbow'
    ? `<linearGradient id="stamp-${id}">${[0, .25, .5, .75, 1].map(t => `<stop offset="${t}" stop-color="${bow(t * 320)}"/>`).join('')}</linearGradient>` : '';
  const fill = over ? `url(#stamp-${id})` : flat(colour);
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${over}${STAMPS[id].shapes.map(([role, d]) =>
    `<path d="${d}" fill="${paint(role, fill)}" stroke="${INK}" stroke-width="${role === 'ink' ? 0 : WIDE}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}</svg>`;
}

// Always upright and always whole, with its middle at x, y.
export function press(g, id, x, y, size, colour) {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 100, size / 100);
  let fill = flat(colour);
  if (colour === 'rainbow') {
    fill = g.createLinearGradient(0, 0, 100, 0);
    for (const t of [0, .25, .5, .75, 1]) fill.addColorStop(t, bow(t * 320));
  }
  g.strokeStyle = INK; g.lineWidth = WIDE; g.lineJoin = g.lineCap = 'round';
  for (const [role, d] of STAMPS[id].shapes) {
    const shape = new Path2D(d);
    if (role !== 'line') { g.fillStyle = paint(role, fill); g.fill(shape); }
    if (role !== 'ink') g.stroke(shape);
  }
  g.restore();
}
