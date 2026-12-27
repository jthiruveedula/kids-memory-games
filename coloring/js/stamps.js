// Little pictures to press onto a page. Each is drawn on a 100 by 100 square, and
// the same shapes make the button and the print, so what you tap is what you get.
//
// Roles: colour takes the chosen colour, light is paper white, ink is solid, line is an outline only.
import { GLOW, GOLD, bow } from './brushes.js';

const INK = '#2b2118';
const PALE = '#fffef8';
const WIDE = 5;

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
};

export const EASY = ['apple', 'eyes', 'hat'];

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
