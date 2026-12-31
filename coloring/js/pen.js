// The pen every drawn page shares. Each shape is a closed outline filled with
// paper first, so overlaps never leave loose ends.
import { one } from '../../js/engine/random.js';

export const W = 1200, H = 900;
export const INK = '#2b2118', WHITE = '#ffffff', TAU = Math.PI * 2;

// The coloured example draws a page again with a painter set. Nothing else ever sets one.
let painter = null;
export function tinted(next, draw) { const before = painter; painter = next; try { draw(); } finally { painter = before; } }
export const hue = fill => fill === WHITE && painter ? painter.next() : fill;
// A named part counts its own shapes, so the painter knows which one is being filled.
export const part = (name, fn) => (...args) => {
  if (!painter) return fn(...args);
  const outer = painter.enter(name);
  try { return fn(...args); } finally { painter.leave(outer); }
};
// Says outright what colour the coloured example gives what `fn` draws.
export const tint = (colour, fn) => part(colour, fn)();
export function named(set, before = '') { for (const k of Object.keys(set)) set[k] = part(before + k, set[k]); return set; }
export const shape = (g, path, fill = WHITE) => { g.beginPath(); path(g); g.closePath(); g.fillStyle = hue(fill); g.fill(); g.stroke(); };
export const line = (g, path) => { g.beginPath(); path(g); g.stroke(); };
export const round = (g, x, y, rx, ry = rx, turn = 0) => shape(g, p => p.ellipse(x, y, rx, ry, turn, 0, TAU));
// The glint in an eye: bare paper on the page, and very nearly white in the coloured example.
export const glint = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = painter ? '#fffefb' : WHITE; g.fill(); };
export const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = INK; g.fill(); };
export const at = (g, x, y, s, turn, fn) => { g.save(); g.translate(x, y); g.rotate(turn); fn(s); g.restore(); };
export const box = (g, x, y, w, h, r = 14) => shape(g, p => {
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
});
// The ground stops short of the paper's edge: a shape that ran off it would count as paper.
export const hill = part('hill', (g, y, bend) => shape(g, p => { p.moveTo(24, y + bend); p.quadraticCurveTo(W / 2, y - bend, W - 24, y + bend); p.lineTo(W - 24, H - 24); p.lineTo(24, H - 24); }));

/** Ways to place a box of motifs, each drawn around 0,0 and about `s` from middle to edge. */
export function placer(M) {
  const put = (g, name, x, y, s, rng, tilt = 0.12) => at(g, x, y, s, (rng() - 0.5) * 2 * tilt, () => M[name](g, s, rng));
  // n things across, big enough to fill the row, each nudged a little.
  function across(g, names, n, y, s, rng, { from = 60, to = W - 60, tilt } = {}) {
    const step = (to - from) / n;
    const size = Math.min(s, step * 0.46);
    for (let i = 0; i < n; i++) put(g, typeof names === 'string' ? names : one(rng, names), from + step * (i + 0.5), y + (rng() - 0.5) * size * 0.3, size * (0.9 + rng() * 0.1), rng, tilt);
  }
  return { put, across };
}
// Says which part of a vehicle page is being drawn, so the drive can lift the vehicle
// out of its scenery: 'body' or 'wheel', and no name to go back.
export const layer = (g, name, joint) => g.layer?.(name, joint);
