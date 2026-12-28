// Fruit and vegetables: whole, cut open, and two places they are found.
// None of them has a face, and none is ever called by a colour.
import { int } from '../../js/engine/random.js';
import { H, INK, TAU, W, WHITE, at, box, dot, line, named, part, placer, round, shape } from './pen.js';
import { blob, both, curve, leaf, pip, polar, ring, tube, wedge } from './cuttings.js';
import { PLATES } from './plates.js';


const APPLE = both([[0, -0.55], [0.25, -0.85, 0.95, -0.8, 0.92, -0.1], [0.9, 0.5, 0.5, 0.98, 0.22, 0.92], [0.1, 0.84, 0, 0.84]]);
const ONION = both([[0, -0.95], [0.08, -0.55, 0.92, -0.45, 0.88, 0.2], [0.84, 0.72, 0.3, 0.84, 0, 0.84]]);
const sprig = (g, s, x, y, turn, long = 0.62) => leaf(g, x * s, y * s, long * s, turn);
const calyx = part('calyx', (g, s, y, n = 5, r = 0.46) => at(g, 0, y * s, s, 0, () => {
  g.scale(1, 0.62);
  shape(g, p => { for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, d = s * (i % 2 ? r * 0.36 : r); p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } });
}));

// Drawn around 0,0, about `s` from middle to edge. Below about 150 the small parts are left out.
const F = {
  apple(g, s) {
    if (s > 100) sprig(g, s, 0.06, -0.72, -0.42);
    blob(g, s, APPLE);
    tube(g, s, [[0, -0.5], [0, -0.78, 0.1, -0.98]], 0.15);
    curve(g, s, [[-0.68, -0.12], [-0.68, -0.42, -0.44, -0.5]]);
  },
  banana(g, s, rng, big) {
    const one = () => {
      blob(g, s, [[-0.95, -0.55], [-0.95, 0.5, 0.1, 1.05, 0.95, 0.3], [1.02, 0.2, 0.9, 0.08], [0.3, 0.45, -0.45, 0.2, -0.68, -0.62], [-0.72, -0.8, -0.92, -0.76, -0.95, -0.55]]);
      curve(g, s, [[-0.7, 0.02], [-0.35, 0.62, 0.25, 0.68, 0.72, 0.38]]);
    };
    g.translate(0, -s * 0.12);
    if (!big && s > 150) { g.save(); g.translate(s * 0.1, -s * 0.3); g.rotate(-0.24); one(); g.restore(); }
    one();
    if (s > 150) blob(g, s, [[-1, -0.5], [-1.02, -0.85], [-0.86, -0.98, -0.68, -0.85], [-0.62, -0.56], [-0.8, -0.44, -1, -0.5]]);
  },
  mango(g, s) {
    if (s > 100) sprig(g, s, -0.16, -0.78, -0.25, 0.75);
    blob(g, s, [[-0.18, -0.82], [0.42, -1.04, 0.92, -0.55, 0.84, 0.08], [0.76, 0.66, 0.16, 1.02, -0.46, 0.94], [-0.62, 0.91, -0.68, 0.76, -0.6, 0.64], [-0.56, 0.28, -1.06, -0.52, -0.18, -0.82]]);
    tube(g, s, [[-0.18, -0.74], [-0.26, -0.9, -0.22, -1.05]], 0.13);
    curve(g, s, [[0.6, 0.14], [0.52, 0.46, 0.28, 0.64]]);
  },
  orange(g, s, rng) {
    if (s > 100) { sprig(g, s, 0, -0.76, -0.35); sprig(g, s, 0, -0.76, Math.PI + 0.45, 0.5); }
    round(g, 0, s * 0.08, s * 0.86);
    tube(g, s, [[0, -0.72], [0, -0.88]], 0.14);
    for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.36 + rng() * 0.12, d = s * (0.42 + (i % 2) * 0.2); dot(g, Math.cos(a) * d, s * 0.08 + Math.sin(a) * d, Math.max(3, s * 0.016)); }
  },
  pear(g, s) {
    if (s > 100) sprig(g, s, 0.05, -0.84, -0.12, 0.6);
    blob(g, s, both([[0, -0.8], [0.34, -0.8, 0.3, -0.4, 0.42, -0.1], [0.6, 0.15, 0.78, 0.35, 0.72, 0.6], [0.64, 1, 0.3, 0.98, 0, 0.94]]));
    tube(g, s, [[0, -0.76], [-0.02, -0.95, -0.12, -1.08]], 0.13);
    curve(g, s, [[-0.46, 0.4], [-0.46, 0.22, -0.32, 0.08]]);
  },
  strawberry(g, s) {
    blob(g, s, both([[0, -0.55], [0.55, -0.85, 1.02, -0.4, 0.82, 0.1], [0.62, 0.55, 0.25, 0.95, 0, 0.98]]));
    for (const [x, y] of [[-0.5, 0], [0, 0.08], [0.5, 0], [-0.27, 0.32], [0.27, 0.32], [0, 0.6]]) { g.beginPath(); g.ellipse(x * s, y * s, s * 0.028 + 1, s * 0.05 + 1, 0, 0, TAU); g.fillStyle = INK; g.fill(); }
    tube(g, s, [[0, -0.6], [0, -0.8, 0.08, -1]], 0.14);
    blob(g, s, both([[0, -0.72], [0.35, -0.86, 0.72, -0.6], [0.5, -0.5, 0.46, -0.24], [0.28, -0.42, 0.18, -0.36], [0.08, -0.22, 0, -0.1]]));
  },
  carrot(g, s) {
    if (s > 100) for (const a of [-0.62, 0.62, 0]) leaf(g, 0, -s * 0.38, s * (a ? 0.6 : 0.68), a - Math.PI / 2, 0.36);
    blob(g, s, both([[0, -0.44], [0.56, -0.56, 0.52, -0.16, 0.4, 0.16], [0.26, 0.62, 0.12, 0.96, 0, 1.02]]));
    for (const [x, y, d] of [[-0.44, -0.12, 1], [0.38, 0.12, -1], [-0.3, 0.4, 1]]) curve(g, s, [[x, y], [x + d * 0.12, y + 0.05, x + d * 0.24, y + 0.02]]);
  },
  tomato(g, s) {
    blob(g, s, both([[0, -0.6], [0.5, -0.85, 1, -0.5, 0.95, 0.05], [0.9, 0.65, 0.4, 0.86, 0, 0.82]]));
    tube(g, s, [[0, -0.6], [0, -0.8, 0.1, -0.98]], 0.14);
    if (s > 100) calyx(g, s, -0.5, 5, 0.52);
    curve(g, s, [[-0.72, 0.1], [-0.68, 0.44, -0.44, 0.58]]);
  },
  brinjal(g, s) {
    blob(g, s, both([[0, -0.5], [0.42, -0.56, 0.46, -0.2, 0.6, 0.12], [0.88, 0.7, 0.42, 1, 0, 1]]));
    tube(g, s, [[0, -0.6], [0, -0.85, 0.16, -1.02]], 0.18);
    blob(g, s, both([[0, -0.74], [0.42, -0.72, 0.56, -0.18], [0.36, -0.34, 0.24, -0.02], [0.12, -0.26, 0, -0.02]]));
    curve(g, s, [[-0.5, 0.52], [-0.42, 0.78, -0.2, 0.84]]);
  },
  pumpkin(g, s, rng, big) {
    if (s > 100) sprig(g, s, 0.06, -0.56, -0.3, 0.6);
    if (!big) for (const d of [-1, 1]) round(g, d * s * 0.62, s * 0.16, s * 0.36, s * 0.52);
    for (const d of [-1, 1]) round(g, d * s * (big ? 0.5 : 0.36), s * 0.16, s * (big ? 0.48 : 0.36), s * 0.62);
    round(g, 0, s * 0.16, s * (big ? 0.4 : 0.28), s * 0.68);
    tube(g, s, [[0, -0.48], [0, -0.72, -0.14, -0.86]], 0.2);
  },
  watermelon(g, s) {
    const skin = p => p.ellipse(0, 0, s, s * 0.74, 0, 0, TAU);
    shape(g, skin);
    g.save(); g.beginPath(); skin(g); g.clip();
    for (const x of [-0.72, -0.27, 0.27, 0.72]) shape(g, p => {
      const w = 0.1 * s, bow = x * 0.35 * s;
      p.moveTo(x * s * 0.62 - w * 0.5, -s * 0.8);
      for (let i = 1; i <= 8; i++) p.lineTo(x * s * 0.62 + bow * Math.sin(i / 8 * Math.PI) - w * (i % 2 ? 1.2 : 0.7), s * (-0.8 + i * 0.2));
      for (let i = 8; i >= 0; i--) p.lineTo(x * s * 0.62 + bow * Math.sin(i / 8 * Math.PI) + w * (i % 2 ? 1.2 : 0.7), s * (-0.8 + i * 0.2));
    });
    g.restore();
    line(g, skin);
    tube(g, s, [[0, -0.72], [0.02, -0.9, 0.16, -0.96]], 0.12);
  },
  kiwi(g, s) {
    round(g, 0, 0, s * 0.92, s * 0.72);
    round(g, s * 0.76, 0, s * 0.1, s * 0.2);
    for (let i = 0; i < 12; i++) { const x = -0.6 + (i % 4) * 0.34, y = -0.34 + Math.floor(i / 4) * 0.32 + (i % 2) * 0.08; curve(g, s, [[x, y], [x + 0.08, y + 0.05]]); }
  },
  onion(g, s) {
    for (let i = -2; i <= 2; i++) curve(g, s, [[i * 0.05, 0.8], [i * 0.1, 0.95, i * 0.12, 1.02]]);
    blob(g, s, ONION);
    if (s > 100) for (const w of [0.6, 0.26]) blob(g, s, both([[0, -0.66], [w * 0.5, -0.42, w, -0.3, w, 0.2], [w, 0.55, w * 0.5, 0.74, 0, 0.82]]));
    blob(g, s, both([[0, -1.06], [0.2, -1.1], [0.08, -0.8, 0.2, -0.56], [0.1, -0.5, 0, -0.5]]));
  },
  capsicum(g, s) {
    blob(g, s, both([[0, -0.52], [0.4, -0.9, 0.98, -0.62, 0.86, 0], [0.78, 0.6, 0.62, 1.02, 0.3, 0.9], [0.1, 0.98, 0, 0.84]]));
    if (s > 100) blob(g, s, both([[0, -0.52], [0.4, -0.5, 0.36, 0.2], [0.34, 0.7, 0.2, 0.9], [0.08, 0.94, 0, 0.84]]));
    tube(g, s, [[0, -0.6], [0, -0.85, 0.16, -1.02]], 0.2);
    if (s > 100) calyx(g, s, -0.54, 6, 0.36);
  },
  pomegranate(g, s) {
    blob(g, s, [[-0.2, -0.5], [-0.38, -1.05], [-0.16, -0.88], [0, -1.1], [0.16, -0.88], [0.38, -1.05], [0.2, -0.5]]);
    polar(g, a => s * (0.84 + 0.025 * Math.cos(a * 6)));
    curve(g, s, [[-0.6, 0.12], [-0.54, 0.46, -0.24, 0.6]]);
    for (const [x, y] of [[0.4, -0.3], [0.52, -0.1], [0.34, -0.06]]) dot(g, x * s, y * s, Math.max(3, s * 0.018));
  },
  okra(g, s) {
    blob(g, s, both([[0, -0.6], [0.36, -0.62, 0.4, -0.3, 0.32, 0.1], [0.22, 0.6, 0.06, 0.95, 0, 1.06]]));
    if (s > 150) for (const d of [-1, 1]) curve(g, s, [[d * 0.12, -0.5], [d * 0.18, 0.2, 0, 1.02]]);
    tube(g, s, [[0, -0.7], [0, -0.92, 0.08, -1.04]], 0.17);
    blob(g, s, both([[0, -0.78], [0.3, -0.8, 0.4, -0.5], [0.2, -0.38, 0, -0.42]]));
  },
  peas(g, s) {
    tube(g, s, [[-0.88, 0], [-1.05, -0.06, -1.12, -0.26]], 0.1);
    blob(g, s, [[-0.95, 0], [-0.6, -0.42, 0.5, -0.5, 1.04, -0.12], [0.6, 0.48, -0.5, 0.5, -0.95, 0]]);
    if (s > 100) for (let i = 0; i < 5; i++) round(g, (-0.56 + i * 0.28) * s, 0, s * (i === 0 || i === 4 ? 0.12 : 0.145));
    blob(g, s, [[-1, 0.04], [-0.94, -0.24, -0.66, -0.3], [-0.78, -0.02, -0.62, 0.24], [-0.9, 0.26, -1, 0.04]]);
  },
  cabbage(g, s) {
    for (const d of [-1, 1]) at(g, d * s * 0.3, s * 0.12, s, d * 0.35, () => polar(g, a => s * (0.74 + 0.035 * Math.cos(a * 9))));
    polar(g, a => s * (0.72 + 0.02 * Math.cos(a * 11)));
    if (s > 100) {
      blob(g, s, [[-0.62, -0.34], [-0.1, -0.5, 0.42, 0, 0.3, 0.64], [-0.2, 0.78, -0.72, 0.4, -0.62, -0.34]]);
      curve(g, s, [[0.18, 0.56], [-0.02, 0.1, -0.42, -0.16]]);
      for (const [x, y, u, v] of [[0.06, 0.24, -0.26, 0.34], [-0.12, 0.03, -0.42, 0.08], [0.02, 0.18, 0.12, -0.02]]) curve(g, s, [[x, y], [u, v]]);
    }
  },
  // Only on the scenes.
  chilli(g, s) {
    blob(g, s, [[-0.3, -0.5], [0.3, -0.5], [0.36, 0.3, 0.05, 0.85, -0.42, 1], [0, 0.5, -0.34, 0.1, -0.3, -0.5]]);
    tube(g, s, [[0, -0.6], [0, -0.85, 0.16, -0.98]], 0.16);
    blob(g, s, both([[0, -0.72], [0.34, -0.7, 0.38, -0.42], [0.18, -0.34, 0, -0.38]]));
  },
  potato(g, s, rng) {
    polar(g, a => s * (0.78 + 0.1 * Math.cos(a * 2 + 0.6) + 0.04 * Math.sin(a * 3)));
    for (let i = 0; i < 4; i++) curve(g, s, [[-0.4 + i * 0.24, -0.2 + rng() * 0.4], [-0.34 + i * 0.24, 0.06, -0.28 + i * 0.24, -0.1]]);
  },
  radish(g, s) {
    for (const a of [-0.55, 0.55, 0]) leaf(g, 0, -s * 0.4, s * 0.72, a - Math.PI / 2, 0.36);
    blob(g, s, both([[0, -0.5], [0.62, -0.56, 0.72, 0.1, 0.36, 0.42], [0.14, 0.6, 0.06, 0.8, 0, 1.06]]));
  },
};
named(F, 'food-');
const { put, across } = placer(F);

// Cut open, about `s` from middle to edge. Every place can be tapped by a finger.
const CUT = {
  orange(g, s, rng) {
    const n = int(rng, 8, 10);
    round(g, 0, 0, s); round(g, 0, 0, s * 0.86);
    ring(g, n, () => wedge(g, s * 0.1, s * 0.79, Math.tan(Math.PI / n) * s * 0.52));
  },
  watermelon(g, s) {
    g.translate(0, -s * 0.46);
    const half = r => shape(g, p => { p.moveTo(-r * s, 0); p.arc(0, 0, r * s, Math.PI, 0, true); });
    half(1);
    for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI; line(g, p => { p.moveTo(Math.cos(a) * s * 0.86, Math.sin(a) * s * 0.86); p.lineTo(Math.cos(a) * s, Math.sin(a) * s); }); }
    half(0.86); half(0.74);
    for (const [x, y] of [[-0.42, 0.2], [0, 0.17], [0.42, 0.2], [-0.21, 0.46], [0.21, 0.46]]) pip(g, x * s, y * s, s * 0.068, -x * 0.5);
  },
  kiwi(g, s, rng) {
    const n = int(rng, 9, 11);
    g.scale(1, 0.92);
    round(g, 0, 0, s); round(g, 0, 0, s * 0.9);
    ring(g, n, () => wedge(g, s * 0.36, s * 0.82, s * 0.17));
    round(g, 0, 0, s * 0.26);
    ring(g, n, () => { g.rotate(Math.PI / n); g.beginPath(); g.ellipse(0, -s * 0.44, s * 0.022, s * 0.045, 0, 0, TAU); g.fillStyle = INK; g.fill(); });
  },
  apple(g, s) {
    sprig(g, s, 0.06, -0.72, -0.42);
    blob(g, s, APPLE);
    at(g, 0, s * 0.02, s, 0, () => blob(g, s * 0.87, APPLE));
    tube(g, s, [[0, -0.46], [0, -0.78, 0.1, -0.98]], 0.13);
    blob(g, s, both([[0, -0.3], [0.3, -0.42, 0.56, -0.1, 0.4, 0.2], [0.28, 0.42, 0.1, 0.46, 0, 0.6]]));
    for (const d of [-1, 1]) { at(g, d * s * 0.19, s * 0.06, s, d * 0.2, () => wedge(g, -s * 0.2, s * 0.22, s * 0.13)); pip(g, d * s * 0.19, s * 0.04, s * 0.066, d * 0.2); }
  },
  peas(g, s) {
    curve(g, s, [[-0.98, -0.06], [-1.1, -0.5, -0.8, -0.62, -0.78, -0.42], [-0.78, -0.3, -0.94, -0.34, -0.9, -0.46]]);
    tube(g, s, [[-0.9, 0], [-1.06, 0.06, -1.14, 0.22]], 0.09);
    blob(g, s, [[-0.95, 0], [-0.6, -0.52, 0.5, -0.56, 1.05, -0.06], [0.5, 0.3, -0.5, 0.3, -0.95, 0]]);
    blob(g, s, [[-0.8, 0], [-0.5, -0.38, 0.45, -0.42, 0.86, -0.06], [0.45, 0.3, -0.5, 0.3, -0.8, 0]]);
    for (const [x, r] of [[-0.55, 0.115], [-0.3, 0.14], [0, 0.155], [0.3, 0.14], [0.56, 0.115]]) round(g, x * s, -s * 0.03, r * s);
    blob(g, s, [[-0.95, 0], [-0.5, 0.18, 0.5, 0.16, 1.05, -0.06], [0.6, 0.62, -0.5, 0.62, -0.95, 0]]);
    blob(g, s, [[-1, 0.02], [-0.94, -0.22, -0.7, -0.26], [-0.8, 0, -0.68, 0.26], [-0.9, 0.24, -1, 0.02]]);
  },
  capsicum(g, s) {
    polar(g, a => s * (0.88 + 0.09 * Math.cos(a * 4)));
    ring(g, 4, () => wedge(g, s * 0.2, s * 0.82, s * 0.36));
    round(g, 0, 0, s * 0.24);
    ring(g, 4, () => { for (const x of [-0.07, 0.07]) pip(g, x * s * 1.5, -s * 0.38, s * 0.055, x * 3); });
  },
  okra(g, s) {
    const five = (r, k) => polar(g, a => s * r * (1 + k * Math.cos((a + Math.PI / 2) * 5)));
    five(0.92, 0.075); five(0.78, 0.07);
    ring(g, 5, () => { wedge(g, s * 0.2, s * 0.72, s * 0.24); round(g, 0, -s * 0.52, s * 0.11); });
    round(g, 0, 0, s * 0.13);
  },
  onion(g, s) {
    for (let i = -3; i <= 3; i++) curve(g, s, [[i * 0.05, 0.8], [i * 0.1, 0.95, i * 0.13, 1.04]]);
    for (const k of [1, 0.84, 0.68, 0.52, 0.36, 0.2]) at(g, 0, s * 0.5 * (1 - k), s, 0, () => blob(g, s * k, ONION));
    blob(g, s, both([[0, 0.62], [0.2, 0.64, 0.3, 0.84], [0, 0.94]]));
  },
  pomegranate(g, s) {
    blob(g, s, [[-0.2, -0.8], [-0.36, -1.16], [-0.15, -1.04], [0, -1.2], [0.15, -1.04], [0.36, -1.16], [0.2, -0.8]]);
    round(g, 0, 0, s * 0.94); round(g, 0, 0, s * 0.82);
    ring(g, 5, () => { wedge(g, s * 0.16, s * 0.76, s * 0.31); pip(g, -s * 0.12, -s * 0.57, s * 0.09, -0.3); pip(g, s * 0.12, -s * 0.57, s * 0.09, 0.3); });
    round(g, 0, 0, s * 0.11);
  },
  cabbage(g, s) {
    for (const [k, n] of [[0.96, 11], [0.82, 9], [0.67, 9], [0.52, 7], [0.37, 7]]) polar(g, a => s * k * (1 + 0.035 * Math.cos(a * n + k * 9)) * (1 + 0.04 * Math.sin(a)));
    blob(g, s, both([[0, -0.08], [0.1, 0.2, 0.12, 0.5], [0.18, 0.8, 0.24, 1.02], [0, 1.1]]));
    for (const d of [-1, 1]) curve(g, s, [[d * 0.06, 0.12], [d * 0.12, 0, d * 0.2, -0.04]]);
  },
};
named(CUT, 'cut-');

const LAYOUTS = [
  (g, name, rng) => { put(g, name, 360, 450, 300, rng, 0.2); put(g, name, 900, 235, 175, rng, 0.35); put(g, name, 900, 665, 175, rng, 0.35); },
  (g, name, rng) => { across(g, name, 2, 260, 215, rng, { from: 140, to: W - 140, tilt: 0.25 }); across(g, name, 3, 690, 165, rng, { from: 100, to: W - 100, tilt: 0.3 }); },
  (g, name, rng) => {
    // Two behind and three in front, all deep enough to sit in the bowl. A pod lies flat, so it is stood up.
    const up = name === 'peas' ? 1.15 : 0;
    for (const [x, y] of [[445, 335], [755, 335], [285, 425], [600, 425], [915, 425]]) at(g, x, y, 1, (x < 600 ? 1 : -1) * up + (rng() - 0.5) * 0.4, () => F[name](g, 178, rng));
    box(g, 460, 800, 280, 62, 12);
    shape(g, p => { p.moveTo(130, 520); p.lineTo(1070, 520); p.bezierCurveTo(1040, 720, 860, 820, 600, 820); p.bezierCurveTo(340, 820, 160, 720, 130, 520); });
    line(g, p => { p.moveTo(152, 600); p.quadraticCurveTo(600, 640, 1048, 600); });
    for (let i = 0; i < 5; i++) round(g, 320 + i * 140, 700 - Math.abs(i - 2) * 12, 34);
  },
];
function whole(name) {
  return (g, rng, big) => {
    if (!big) return LAYOUTS[int(rng, 0, LAYOUTS.length - 1)](g, name, rng);
    // One of them, as large as the paper allows. The seed turns it, flips it and stretches it a little.
    at(g, 600, 465, 1, (rng() - 0.5) * 0.4, () => { g.scale((rng() < 0.5 ? -1 : 1) * (0.94 + rng() * 0.14), 0.94 + rng() * 0.1); F[name](g, 365, rng, true); });
  };
}
const open = (name, s, y = 450) => (g, rng) => at(g, 600, y, 1, (rng() - 0.5) * 0.3, () => { if (rng() < 0.5) g.scale(-1, 1); CUT[name](g, s, rng); });

function market(g, rng) {
  for (const x of [70, W - 110]) box(g, x, 150, 40, 700, 4);
  const goods = ['okra', 'onion', 'mango', 'chilli'], from = int(rng, 0, 3);
  for (let i = 0; i < 4; i++) {
    const name = goods[(i + from) % 4], x = 165 + i * 290;
    for (const [dx, dy] of [[-62, 0], [62, 0], [0, 34]]) put(g, name, x + dx, 455 + dy, name === 'okra' || name === 'chilli' ? 125 : 92, rng, 0.25);
    shape(g, p => { p.moveTo(x - 132, 530); p.lineTo(x + 132, 530); p.lineTo(x + 104, 690); p.lineTo(x - 104, 690); });
    line(g, p => { p.moveTo(x - 118, 610); p.lineTo(x + 118, 610); });
  }
  box(g, 24, 690, W - 48, 66, 8);
  for (let i = 0; i < 6; i++) box(g, 60 + i * 180, 756, 180, 118, 4);
  const n = 8, w = (W - 60) / n;
  for (let i = 0; i < n; i++) shape(g, p => { const x = 30 + i * w; p.moveTo(x, 30); p.lineTo(x + w, 30); p.lineTo(x + w, 190); p.arc(x + w / 2, 190, w / 2, 0, Math.PI); });
}
function patch(g, rng) {
  round(g, rng() < 0.5 ? 130 : 600, 120, 78);
  shape(g, p => { p.moveTo(24, 450); p.quadraticCurveTo(W / 2, 410, W - 24, 450); p.lineTo(W - 24, H - 24); p.lineTo(24, H - 24); });
  const low = ['carrot', 'radish', 'carrot', 'radish'], turn = int(rng, 0, 1);
  for (let i = 0; i < 4; i++) put(g, low[(i + turn) % 4], 170 + i * 285, 560, 190, rng, 0.05);
  for (const x of [312, 600, 885]) put(g, 'potato', x, 780 + rng() * 20, 88, rng, 0.5);
  for (const [x, name] of [[320, 'tomato'], [890, 'chilli']]) {
    tube(g, 1, [[x, 425], [x - 12, 260, x, 120]], 34);
    for (const [y, d] of [[330, -1], [330, 1], [130, -1], [130, 1]]) leaf(g, x, y, 128, d > 0 ? -0.5 : Math.PI + 0.5);
    for (const d of [-1, 1]) put(g, name, x + d * 78, 215, name === 'tomato' ? 60 : 78, rng, 0.1);
  }
  put(g, 'pumpkin', 598, 385, 92, rng, 0.04);
}

const FOODS = [
  ['apple', 'Apple', 'An apple!'], ['banana', 'Banana', 'A banana!'], ['mango', 'Mango', 'A mango!'], ['orange', 'Orange', 'An orange!'], ['pear', 'Pear', 'A pear!'],
  ['strawberry', 'Strawberry', 'A strawberry!'], ['carrot', 'Carrot', 'A carrot!'], ['tomato', 'Tomato', 'A tomato!'], ['brinjal', 'Brinjal', 'A brinjal!'], ['pumpkin', 'Pumpkin', 'A pumpkin!'],
];
const LATER = [
  ['watermelon', 'Watermelon', 'A watermelon!'], ['kiwi', 'Kiwi', 'A kiwi!'], ['onion', 'Onion', 'An onion!'], ['capsicum', 'Capsicum', 'A capsicum!'],
  ['pomegranate', 'Pomegranate', 'A pomegranate!'], ['okra', 'Okra', 'Okra!'], ['peas', 'Peas', 'Peas in a pod!'], ['cabbage', 'Cabbage', 'A cabbage!'],
];
const OPENED = [
  ['orange', 'Orange, Cut Open', 'Inside an orange!', 405], ['watermelon', 'Watermelon Slice', 'A slice of watermelon!', 540], ['kiwi', 'Kiwi, Cut Open', 'Inside a kiwi!', 405],
  ['apple', 'Apple, Cut Open', 'Inside an apple!', 400, 465], ['peas', 'Open Pea Pod', 'Inside a pea pod!', 500], ['capsicum', 'Capsicum, Cut Open', 'Inside a capsicum!', 405],
  ['okra', 'Okra, Cut Open', 'Inside an okra!', 405], ['onion', 'Onion, Cut Open', 'Inside an onion!', 405, 445], ['pomegranate', 'Pomegranate, Cut Open', 'Inside a pomegranate!', 370, 495], ['cabbage', 'Cabbage, Cut Open', 'Inside a cabbage!', 390],
];
export const FOOD = [
  ...FOODS.map(([id, title, say]) => ({ id, title, say, set: 'food', draw: whole(id) })),
  ...LATER.map(([id, title, say]) => ({ id, title, say, set: 'food', from: 'B', draw: whole(id) })),
  ...OPENED.map(([id, title, say, s, y]) => ({ id: `${id}cut`, title, say, set: 'food', from: 'B', draw: open(id, s, y) })),
  { id: 'market', title: 'Market Stall', say: 'A market stall!', set: 'food', from: 'B', draw: market },
  { id: 'patch', title: 'Vegetable Patch', say: 'A vegetable patch!', set: 'food', from: 'B', draw: patch },
  ...PLATES,
];
