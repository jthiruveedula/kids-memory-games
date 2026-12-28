// Garden plates: larger drawings for an unhurried hour. Each comes with larger shapes or finer ones.
import { int } from '../../js/engine/random.js';
import { H, W, at, dot, line, part, round, shape } from './pen.js';
import { blob, both, curve, pip, polar, ring, tube, wedge } from './cuttings.js';

// A leaf whose middle line runs right through it, so each side is a place of its own. Finer ones have side veins too.
const blade = part('blade', (g, x, y, long, turn, fine, fat = 0.36) => at(g, x, y, long, turn, l => {
  const edge = p => { p.moveTo(0, 0); p.bezierCurveTo(l * 0.2, -l * fat * 1.3, l * 0.75, -l * fat * 1.1, l, 0); p.bezierCurveTo(l * 0.75, l * fat * 1.1, l * 0.2, l * fat * 1.3, 0, 0); };
  shape(g, edge);
  g.save(); g.beginPath(); edge(g); g.clip();
  line(g, p => { p.moveTo(0, 0); p.lineTo(l, 0); });
  if (fine) for (const d of [-1, 1]) for (const k of l > 210 ? [0.24, 0.5] : [0.36]) line(g, p => { p.moveTo(l * k, 0); p.quadraticCurveTo(l * (k + 0.1), d * l * 0.14, l * (k + 0.24), d * l * 0.5); });
  g.restore();
  line(g, edge);
}));
const tilt = rng => (rng() - 0.5) * 0.16;
// The whole plate may be turned to face the other way.
const facing = (g, rng, fn) => { g.save(); if (rng() < 0.5) { g.translate(W, 0); g.scale(-1, 1); } fn(); g.restore(); };

const FIG = both([[0, -0.95], [0.16, -0.95, 0.12, -0.6, 0.34, -0.36], [0.72, -0.05, 0.86, 0.2, 0.78, 0.5], [0.66, 0.92, 0.3, 0.95, 0, 0.95]]);
function fig(g, s, fine) {
  blob(g, s, FIG);
  for (const x of fine ? [-0.46, 0.46] : [-0.3]) curve(g, s, fine ? [[x * 0.16, -0.95], [x * 0.7, -0.3, x * 1.7, 0.2, x * 0.5, 0.94]] : [[x, -0.1], [x * 1.7, 0.2, x * 1.5, 0.5]]);
}
fig = part('fig', fig);
function figOpen(g, s, fine) {
  blob(g, s, FIG);
  at(g, 0, s * 0.1, s, 0, () => blob(g, s * 0.82, FIG));
  at(g, 0, s * 0.32, s, 0, () => {
    const n = fine ? 9 : 6;
    round(g, 0, 0, s * 0.47);
    ring(g, n, () => pip(g, 0, -s * 0.32, s * (fine ? 0.08 : 0.095)));
    round(g, 0, 0, s * 0.14);
  });
}
figOpen = part('figOpen', figOpen);
// A fig leaf has five fingers.
const hand = part('hand', (g, x, y, s, turn, fine) => at(g, x, y, s, turn, () => {
  const tips = [[-0.62, 0.02], [-0.78, -0.62], [0, -1.12], [0.78, -0.62], [0.62, 0.02]];
  const edge = p => {
    p.moveTo(0, 0.12 * s);
    p.bezierCurveTo(-0.2 * s, 0.34 * s, -0.66 * s, 0.34 * s, -0.62 * s, 0.02 * s);
    p.quadraticCurveTo(-0.56 * s, -0.16 * s, -0.36 * s, -0.22 * s); p.bezierCurveTo(-0.6 * s, -0.24 * s, -0.96 * s, -0.4 * s, -0.78 * s, -0.62 * s);
    p.bezierCurveTo(-0.6 * s, -0.8 * s, -0.32 * s, -0.62 * s, -0.22 * s, -0.46 * s); p.bezierCurveTo(-0.36 * s, -0.8 * s, -0.24 * s, -1.12 * s, 0, -1.12 * s);
    p.bezierCurveTo(0.24 * s, -1.12 * s, 0.36 * s, -0.8 * s, 0.22 * s, -0.46 * s); p.bezierCurveTo(0.32 * s, -0.62 * s, 0.6 * s, -0.8 * s, 0.78 * s, -0.62 * s);
    p.bezierCurveTo(0.96 * s, -0.4 * s, 0.6 * s, -0.24 * s, 0.36 * s, -0.22 * s); p.quadraticCurveTo(0.56 * s, -0.16 * s, 0.62 * s, 0.02 * s);
    p.bezierCurveTo(0.66 * s, 0.34 * s, 0.2 * s, 0.34 * s, 0, 0.12 * s);
  };
  shape(g, edge);
  for (const [tx, ty] of tips) { const k = fine ? 1 : 0.7; line(g, p => { p.moveTo(0, 0.1 * s); p.lineTo(tx * k * s, (0.1 + (ty - 0.1) * k) * s); }); }
}));
function figs(g, rng, big, fine) {
  facing(g, rng, () => {
    tube(g, 1, [[24, 250], [420, 120, 760, 330, 1150, 170]], 46);
    hand(g, 260, 235, 215, Math.PI - 0.25 + tilt(rng), fine); hand(g, 1010, 270, 225, Math.PI + 0.2 + tilt(rng), fine);
    blade(g, 420, 185, 200, -0.7, fine); blade(g, 820, 215, 190, -0.55, fine); blade(g, 180, 190, 160, -0.9, false);
    for (const [x, y, s] of [[480, 385, 165], [720, 420, 170]]) { tube(g, 1, [[x, 215], [x, 280]], 30); at(g, x, y, s, tilt(rng), r => fig(g, r, fine)); }
    at(g, 330, 700, 175, -0.25 + tilt(rng), r => figOpen(g, r, fine)); at(g, 860, 700, 175, 0.25 + tilt(rng), r => figOpen(g, r, fine));
    if (fine) at(g, 595, 730, 125, tilt(rng), r => fig(g, r, false));
  });
}

const star = part('calyx', (g, s, n = 5) => shape(g, p => { for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, d = s * (i % 2 ? 0.36 : 1); p.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.7); } }));
function tomato(g, s, fine) {
  polar(g, a => s * (0.96 + 0.03 * Math.cos(a * 5)));
  if (fine) for (const d of [-1, 1]) curve(g, s, [[d * 0.1, -0.6], [d * 0.72, -0.1, d * 0.12, 0.96]]);
  else curve(g, s, [[-0.68, 0.1], [-0.62, 0.42, -0.36, 0.6]]);
  at(g, 0, -s * 0.66, s, 0, () => star(g, s * 0.5));
}
tomato = part('vine-tomato', tomato);
function blossom(g, s) {
  ring(g, 5, () => shape(g, p => { p.moveTo(0, 0); p.bezierCurveTo(-s * 0.5, -s * 0.5, -s * 0.3, -s, 0, -s); p.bezierCurveTo(s * 0.3, -s, s * 0.5, -s * 0.5, 0, 0); }));
  round(g, 0, 0, s * 0.32);
}
blossom = part('blossom', blossom);
function vine(g, rng, big, fine) {
  facing(g, rng, () => {
    tube(g, 1, [[150, H - 24], [90, 500, 260, 110, 620, 120], [900, 130, 1060, 60, 1150, 60]], 42);
    for (const [x, y, l, t] of [[135, 640, 230, 0.15], [150, 460, 210, -2.4], [270, 250, 215, -2.2], [470, 135, 200, -0.55], [900, 125, 215, -0.35], [760, 130, 200, -2.6]]) blade(g, x, y, l, t + tilt(rng), fine);
    tube(g, 1, [[620, 125], [600, 400, 690, 800]], 32); tube(g, 1, [[990, 105], [1050, 260, 1010, 420]], 32);
    for (const [x, y, s] of [[505, 330, 118], [735, 385, 122], [530, 590, 124], [785, 660, 128], [1010, 450, 120]]) at(g, x, y, s, tilt(rng), r => tomato(g, r, fine));
    at(g, 330, 420, 72, rng(), r => blossom(g, r)); at(g, 1060, 740, 80, rng(), r => blossom(g, r));
    if (fine) { at(g, 350, 775, 72, rng(), r => blossom(g, r)); at(g, 590, 800, 62, 0, r => tomato(g, r, false)); }
  });
}

function pod(g, s, fine) {
  const body = [[-0.24, -0.6], [0.24, -0.6], [0.36, 0.2, 0.1, 0.75, -0.24, 1.05], [0.02, 0.5, -0.3, 0.1, -0.24, -0.6]];
  blob(g, s, body);
  if (fine) curve(g, s, [[0, -0.56], [0.1, 0.3, -0.24, 1.05]]); else curve(g, s, [[0.08, -0.3], [0.12, 0, 0.06, 0.24]]);
  tube(g, s, [[0, -0.66], [0, -0.9, 0.08, -1.05]], 0.13);
  blob(g, s, both([[0, -0.82], [0.32, -0.8, 0.34, -0.5], [0.16, -0.42, 0, -0.44]]));
}
pod = part('pod', pod);
function chillies(g, rng, big, fine) {
  facing(g, rng, () => {
    shape(g, p => { p.moveTo(400, 720); p.lineTo(800, 720); p.lineTo(755, H - 26); p.lineTo(445, H - 26); });
    shape(g, p => { p.rect(375, 670, 450, 62); });
    if (fine) for (let i = 1; i < 6; i++) line(g, p => { p.moveTo(375 + i * 75, 670); p.lineTo(375 + i * 75, 732); });
    line(g, p => { p.moveTo(428, 810); p.lineTo(772, 810); });
    tube(g, 1, [[600, 670], [580, 400, 610, 130]], 44);
    for (const [ex, ey] of [[260, 330], [940, 330], [300, 130], [900, 130]]) tube(g, 1, [[600, ey + 170], [600 + (ex - 600) * 0.4, ey + 20, ex, ey]], 28);
    for (const [x, y, l, t] of [[270, 330, 220, 2.75], [930, 330, 220, 0.4], [310, 135, 210, 3.3], [890, 135, 210, -0.15], [600, 170, 170, -1.9], [605, 170, 170, -1.2], [470, 180, 170, -2], [730, 180, 170, -1.1]]) blade(g, x, y, l, t + tilt(rng), fine);
    for (const [x, y] of [[385, 400], [815, 400], [500, 400], [700, 400], [225, 640], [975, 640]]) at(g, x, y, 145, tilt(rng), r => pod(g, r, fine));
    if (fine) for (const [x, y] of [[90, 640], [1110, 640]]) at(g, x, y, 78, rng(), r => blossom(g, r));
  });
}

function halved(g, rng, big, fine) {
  facing(g, rng, () => {
    for (const [x, y, l, t] of [[250, 230, 215, -2.3], [180, 440, 160, 3.1], [860, 250, 250, -0.75], [960, 370, 215, -0.1], [230, 700, 200, 2.4]]) blade(g, x, y, l, t + tilt(rng), fine);
    at(g, 470, 470, 1, tilt(rng), () => {
      const s = 345, n = 6;
      blob(g, s, [[-0.2, -0.85], [-0.34, -1.2], [-0.14, -1.08], [0, -1.24], [0.14, -1.08], [0.34, -1.2], [0.2, -0.85]]);
      round(g, 0, 0, s); round(g, 0, 0, s * 0.89);
      ring(g, n, () => {
        wedge(g, s * 0.15, s * 0.83, s * 0.33);
        const seeds = fine ? [[-0.15, -0.66, 0.085], [0.15, -0.66, 0.085], [0, -0.5, 0.085], [0, -0.74, 0.07]] : [[-0.13, -0.62, 0.105], [0.13, -0.62, 0.105]];
        for (const [x, y, r] of seeds) pip(g, x * s, y * s, r * s, x * 1.6);
      });
      round(g, 0, 0, s * 0.12);
    });
    at(g, 960, 660, 165, 0.2 + tilt(rng), s => {
      blob(g, s, [[-0.2, -0.8], [-0.38, -1.25], [-0.16, -1.1], [0, -1.3], [0.16, -1.1], [0.38, -1.25], [0.2, -0.8]]);
      polar(g, a => s * (0.98 + 0.03 * Math.cos(a * 6)));
      if (fine) for (const d of [-1, 1]) curve(g, s, [[d * 0.1, -0.9], [d * 0.8, 0, d * 0.1, 0.95]]);
      else curve(g, s, [[-0.68, 0.1], [-0.6, 0.46, -0.3, 0.64]]);
    });
  });
}

function rosette(g, rng, big, fine) {
  const n = int(rng, 4, 5) * 2;
  const okra = part('ring-okra', s => {
    const five = r => polar(g, a => s * r * (1 + 0.07 * Math.cos((a + Math.PI / 2) * 5)));
    five(0.95);
    if (s > 80) { ring(g, 5, () => wedge(g, s * 0.2, s * 0.78, s * 0.26)); ring(g, 5, () => dot(g, 0, -s * 0.54, s * 0.07)); }
    else ring(g, 5, () => dot(g, 0, -s * 0.5, s * 0.11));
  });
  at(g, W / 2, H / 2, 1, tilt(rng), () => {
    const petal = part('petal', shape);
    ring(g, n, () => petal(g, p => { p.moveTo(0, -230); p.bezierCurveTo(-120, -300, -80, -400, 0, -422); p.bezierCurveTo(80, -400, 120, -300, 0, -230); }));
    if (fine) ring(g, n, () => line(g, p => { p.moveTo(0, -230); p.lineTo(0, -422); }));
    round(g, 0, 0, 272); round(g, 0, 0, 240);
    ring(g, n, () => wedge(g, 78, 226, Math.tan(Math.PI / n) * 150));
    if (fine) ring(g, n, () => line(g, p => { p.moveTo(0, -78); p.lineTo(0, -226); }));
    round(g, 0, 0, 68);
    ring(g, 5, () => dot(g, 0, -40, 7));
  });
  for (const x of [145, W - 145]) for (const y of [150, H - 150]) at(g, x, y, 112, rng(), okra);
  for (const x of [120, W - 120]) at(g, x, H / 2, 74, rng(), okra);
}

export const PLATES = [
  { id: 'figs', title: 'Fig Branch', say: 'A fig branch.', draw: figs },
  { id: 'vine', title: 'Tomato Vine', say: 'A tomato vine.', draw: vine },
  { id: 'chillies', title: 'Chilli Plant', say: 'A chilli plant.', draw: chillies },
  { id: 'halved', title: 'Halved Pomegranate', say: 'A halved pomegranate.', draw: halved },
  { id: 'rosette', title: 'Okra and Citrus', say: 'Okra and citrus.', draw: rosette },
].map(k => ({ ...k, set: 'food', from: 'C', plate: true }));
