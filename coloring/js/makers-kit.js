// What the Car Makers pages share: the pens, paints and scenery of the other car pages, and a few
// pieces that make a car seen from the side look like a real one. Real model names and body shapes
// are welcome there. A maker's logo, badge or lettering never is: leave the spot plain, or use a star or heart.
// pages-cars.js must not import this file: this file imports it.
import { TAU, layer, line } from './pen.js';
import { page, fill, flat, sides, form } from './season.js';
import { grey, coal, pale, red, snow, sun } from './pages-cars.js';

export { int } from '../../js/engine/random.js';
export { H, TAU, W, at, box, dot, layer, line, round, shape, tint } from './pen.js';
export { poly, fill, flat, sides, form, smile, star, leaf, ground, cloud, sunny, pine, palm } from './season.js';
export { sun, amber, orange, red, deep, blue, navy, pale, teal, violet, grass, green, forest, brown, wood, sand, cream, snow, grey,
  blush, coal, sky, night, PAINT, paint, scaled, road, weather, trees, bolt, chequer, driver, face, cone, house, littlecar } from './pages-cars.js';

/**
 * A page on the Car Makers, Cars and Vehicles shelves. `id` is lowercase letters only and unlike any other page's.
 * `wheels(big)` gives [[x, y, r], ...], the same places as the wheels drawn, so the car drives off after Finished.
 */
export const maker = (id, title, say, behind, draw, wheels) => page(id, title, say, ['makers', 'cars', 'vehicles'], behind, draw, wheels && { wheels });

/**
 * One wheel: tyre, alloy rim and hub. Big pages keep three round places; others have openings between the
 * spokes, and fine pages a rim lip as well. Call it inside layer(g, 'body') or out of it, never inside 'wheel'.
 */
export function alloy(g, x, y, r, big, fine, { spokes = 5, rim = grey, hub = sun, tyre = coal, turn = 0 } = {}) {
  layer(g, 'wheel');
  fill(tyre, g, x, y, r);
  fill(rim, g, x, y, r * (big ? 0.62 : 0.72));
  if (!big) {
    if (fine) fill(rim, g, x, y, r * 0.63);
    for (let i = 0; i < spokes; i++) {
      // The opening between two spokes: wide at the rim, narrow by the hub.
      const a = (i + 0.5) / spokes * TAU - TAU / 4 + turn, wide = TAU / spokes * 0.34, thin = TAU / spokes * 0.18;
      form(tyre, g, p => { p.arc(x, y, r * 0.57, a - wide, a + wide); p.arc(x, y, r * 0.28, a + thin, a - thin, true); });
    }
  }
  fill(hub, g, x, y, r * (big ? 0.27 : 0.18));
  layer(g);
}
/** The dark half rounds the wheels sit in. Draw the body first, with its lower edge near y. */
export function arches(g, xs, y, r) {
  for (const x of xs) form(coal, g, p => p.arc(x, y, r * 1.18, Math.PI, 0));
}
/** Arches and their wheels together. Goes with `wheels: () => xs.map(x => [x, y, r])`. */
export function alloys(g, xs, y, r, big, fine, options) {
  arches(g, xs, y, r);
  for (const x of xs) alloy(g, x, y, r, big, fine, options);
}
/**
 * Window glass in the outline `path` draws. Each pillar is [topX, topY, bottomX, bottomY]: run it from
 * edge to edge of the glass, so that it parts one window from the next.
 */
export function glass(g, path, pillars = [], colour = pale) {
  form(colour, g, path);
  for (const [a, b, c, d] of pillars) line(g, p => { p.moveTo(a, b); p.lineTo(c, d); });
}
/** A door edge from (x, top) down to (x + lean, bottom), bowed a little. Touch the window and the sill to close the door. */
export function doorline(g, x, top, bottom, lean = 0, bow = 10) {
  line(g, p => { p.moveTo(x, top); p.quadraticCurveTo(x + lean / 2 - bow, (top + bottom) / 2, x + lean, bottom); });
}
/** A door handle with its left end at x, 64 by 20 at s = 1. */
export const handle = (g, x, y, s = 1, colour = grey) => flat(colour, g, x, y, 64 * s, 20 * s, 9 * s);
/** A head lamp centred on x, y. `turn` tilts it to follow the nose; a lamp big enough has a bulb. */
export function headlamp(g, x, y, rx, ry, turn = 0, colour = snow) {
  fill(colour, g, x, y, rx, ry, turn);
  if (ry >= 24) fill(sun, g, x, y, ry * 0.55);
}
/** A tail lamp with its top left corner at x, y. Taller than 60 it is split into two lights. */
export function taillamp(g, x, y, w, h, colour = red) {
  flat(colour, g, x, y, w, h, Math.min(w, h) * 0.35);
  if (h > 60) flat(sun, g, x, y + h * 0.55, w, h * 0.45, Math.min(w, h) * 0.25);
}
/** A wing mirror whose foot is at x, y, on a car pointing right (`way` 1) or left (-1). */
export function mirror(g, x, y, colour, s = 1, way = 1) {
  sides(coal, g, x - 14 * s, y, x - way * 4 * s - 8 * s, y - 24 * s, x - way * 4 * s + 12 * s, y - 24 * s, x + 14 * s, y);
  form(colour, g, p => {
    p.moveTo(x - way * 34 * s, y - 22 * s); p.quadraticCurveTo(x - way * 30 * s, y - 60 * s, x + way * 6 * s, y - 62 * s);
    p.quadraticCurveTo(x + way * 40 * s, y - 58 * s, x + way * 34 * s, y - 22 * s);
  });
}
