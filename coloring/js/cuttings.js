// Outlines, stalks, leaves and wedges shared by the fruit, the vegetables and the plates.
import { TAU, WHITE, at, line, shape, hue, part } from './pen.js';

// One closed outline from scaled points: 2 numbers a line, 4 one bend, 6 two.
const trace = (p, s, [first, ...rest]) => {
  p.moveTo(first[0] * s, first[1] * s);
  for (const seg of rest) { const n = seg.map(v => v * s); if (n.length === 2) p.lineTo(...n); else if (n.length === 4) p.quadraticCurveTo(...n); else p.bezierCurveTo(...n); }
};
export const blob = (g, s, points) => shape(g, p => trace(p, s, points));
export const curve = (g, s, points) => line(g, p => trace(p, s, points));
// The right half, top to bottom, and the same again coming back up the left.
export function both(half) {
  const back = [];
  for (let i = half.length - 1; i > 0; i--) {
    const seg = half[i], from = half[i - 1].slice(-2), turned = [];
    for (let k = seg.length - 4; k >= 0; k -= 2) turned.push(-seg[k], seg[k + 1]);
    back.push([...turned, -from[0], from[1]]);
  }
  return [...half, ...back];
}
// A stalk or a vine. Too thin to colour, it is solid ink instead.
export const tube = part('stalk', (g, s, points, wide) => {
  const edge = g.lineWidth, w = Math.max(wide * s, edge * 1.6);
  g.save();
  g.lineWidth = w; curve(g, s, points);
  if (w - edge * 2 > 22) { g.strokeStyle = hue(WHITE); g.lineWidth = w - edge * 2; curve(g, s, points); }
  g.restore();
});
/** A leaf from its stalk end at x,y. The middle line stops short, so the leaf stays one place. */
export const leaf = part('leaf', (g, x, y, long, turn, fat = 0.34) => at(g, x, y, long, turn, l => {
  shape(g, p => { p.moveTo(0, 0); p.bezierCurveTo(l * 0.2, -l * fat * 1.3, l * 0.75, -l * fat * 1.1, l, 0); p.bezierCurveTo(l * 0.75, l * fat * 1.1, l * 0.2, l * fat * 1.3, 0, 0); });
  if (l > 70) line(g, p => { p.moveTo(l * 0.12, 0); p.lineTo(l * 0.66, 0); });
}));
export const ring = (g, n, fn) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); fn(i); g.restore(); } };
export const polar = (g, r) => shape(g, p => { for (let i = 0; i < 90; i++) { const a = i / 90 * TAU - Math.PI / 2; p.lineTo(Math.cos(a) * r(a), Math.sin(a) * r(a)); } });
// A rounded wedge pointing at the middle, from `near` to `far`, `half` as wide at its widest.
export const wedge = part('wedge', (g, near, far, half) => shape(g, p => {
  const y = -(near + (far - near) * 0.72);
  p.moveTo(0, -near); p.quadraticCurveTo(half * 0.5, (y - near) / 2, half, y); p.quadraticCurveTo(half, -far, 0, -far); p.quadraticCurveTo(-half, -far, -half, y); p.quadraticCurveTo(-half * 0.5, (y - near) / 2, 0, -near);
}));
// A seed, pointed at the top.
export const pip = part('seed', (g, x, y, s, turn = 0) => at(g, x, y, s, turn, r => shape(g, p => { p.moveTo(0, -r * 1.3); p.bezierCurveTo(r * 0.9, -r * 0.2, r * 0.8, r, 0, r); p.bezierCurveTo(-r * 0.8, r, -r * 0.9, -r * 0.2, 0, -r * 1.3); })));
