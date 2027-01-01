// Pages drawn on the spot from a seed, so there is always a new one. Every shape
// is a closed outline filled with paper first, so overlaps never leave loose ends.
import { seeded, int, one, shuffle } from '../../js/engine/random.js';
import { findParts } from './mask.js';
import { FOOD } from './food.js';
import { SEASONS } from './season.js';
import { WINTER } from './pages-winter.js';
import { SPRING } from './pages-spring.js';
import { SUMMER } from './pages-summer.js';
import { AUTUMN } from './pages-autumn.js';
import { WONDERS } from './pages-wonders.js';
import { CARS } from './pages-cars.js';
import { GARAGE } from './pages-garage.js';
import { rigged } from './pages-rig.js';
import { petKind } from './pages-pet.js';
import { BIKES } from './pages-bikes.js';
import { SHAPES } from './pages-shapes.js';
import { FARM } from './pages-farm.js';
import { SAFARI } from './pages-safari.js';
import { WOODS } from './pages-woods.js';
import { OCEAN } from './pages-ocean.js';
import { BIRDS } from './pages-birds.js';
import { FESTIVE, newYear, yearKind, yearPage } from './pages-festive.js';
import { ACTIVITIES } from './activities.js';
import { MAKERS } from './pages-makers.js';
import { H, INK, TAU, W, WHITE, at, box, dot, hill, line, named, part, placer, round, shape } from './pen.js';

export { H, W };
export const DRAWN_VERSION = 1; // raise it when a drawing below changes: old half-done pages start fresh
// Pages drawn again since then. Only their half-done copies start fresh, as places there have new numbers.
const REDRAWN = new Set(['crocodile', 'gorilla', 'hummingbird', 'lions', 'orangutan', 'pig', 'pigeon', 'rhino', 'sloth', 'tiger']);

function face(g, x, y, s) {
  dot(g, x - s * 0.32, y - s * 0.08, s * 0.1); dot(g, x + s * 0.32, y - s * 0.08, s * 0.1);
  line(g, p => p.arc(x, y + s * 0.06, s * 0.26, 0.35, Math.PI - 0.35));
}
const star = (g, r, n = 5, inner = 0.5) => shape(g, p => {
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r * inner : r; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
});
const heart = (g, s) => shape(g, p => {
  p.moveTo(0, s * 0.9);
  p.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.7, -s * 1.2, 0, -s * 0.45);
  p.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.5, -s * 0.1, 0, s * 0.9);
});

// Motifs: drawn around 0,0, about `s` from middle to edge.
// Named only so the coloured example can tell them from what they sit on.
const fruit = part('fruit', round), middle = part('middle', round);
const M = {
  flower(g, s, rng) {
    const n = int(rng, 5, 7), long = 0.56 + rng() * 0.1;
    for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; round(g, Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6, s * 0.42, s * long * 0.58, a); }
    middle(g, 0, 0, s * 0.36);
    if (rng() < 0.5) face(g, 0, 0, s * 0.42);
  },
  balloon(g, s, rng) {
    line(g, p => { p.moveTo(0, s); p.bezierCurveTo(-s * 0.3, s * 1.4, s * 0.3, s * 1.6, 0, s * 2); });
    shape(g, p => { p.moveTo(0, s * 0.94); p.lineTo(-s * 0.16, s * 1.18); p.lineTo(s * 0.16, s * 1.18); });
    round(g, 0, 0, s * 0.8, s);
    const kind = int(rng, 0, 2);
    if (kind === 0) at(g, 0, -s * 0.05, s, 0, () => star(g, s * 0.44));
    else if (kind === 1) at(g, 0, 0, s, 0, () => heart(g, s * 0.36));
    else face(g, 0, 0, s * 0.8);
  },
  fish(g, s, rng) {
    if (rng() < 0.5) g.scale(-1, 1);
    shape(g, p => { p.moveTo(s * 0.6, 0); p.lineTo(s * 1.25, -s * 0.5); p.quadraticCurveTo(s * 1.02, 0, s * 1.25, s * 0.5); });
    shape(g, p => { p.moveTo(-s * 0.3, -s * 0.45); p.quadraticCurveTo(s * 0.1, -s * 1.05, s * 0.42, -s * 0.35); });
    round(g, 0, 0, s * 0.88, s * 0.58);
    const stripes = int(rng, 1, 2);
    g.save(); g.beginPath(); g.ellipse(0, 0, s * 0.88, s * 0.58, 0, 0, TAU); g.clip();
    for (let i = 0; i < stripes; i++) round(g, s * (0.98 - i * 0.08) + i * -s * 0.5, 0, s * 0.62, s * 0.8);
    line(g, p => p.arc(-s * 1.05, 0, s * 0.68, -1, 1));
    g.restore();
    line(g, p => p.ellipse(0, 0, s * 0.88, s * 0.58, 0, 0, TAU));
    dot(g, -s * 0.6, -s * 0.12, s * 0.07);
  },
  butterfly(g, s, rng) {
    const up = 0.5 + rng() * 0.12, spot = int(rng, 0, 1);
    for (const d of [-1, 1]) {
      line(g, p => { p.moveTo(0, -s * 0.5); p.quadraticCurveTo(d * s * 0.12, -s * 0.95, d * s * 0.32, -s * 0.95); });
      round(g, d * s * 0.48, s * 0.4, s * 0.38, s * 0.42, d * -0.5);
      round(g, d * s * 0.56, -s * 0.24, s * up, s * 0.44, d * -0.5);
      if (spot) at(g, d * s * 0.6, -s * 0.26, s, 0, () => heart(g, s * 0.17)); else round(g, d * s * 0.6, -s * 0.26, s * 0.2);
      round(g, d * s * 0.5, s * 0.42, s * 0.15);
    }
    round(g, 0, s * 0.08, s * 0.13, s * 0.6);
    round(g, 0, -s * 0.5, s * 0.2);
  },
  cupcake(g, s, rng) {
    shape(g, p => { p.moveTo(-s * 0.72, s * 0.12); p.lineTo(-s * 0.5, s * 0.95); p.lineTo(s * 0.5, s * 0.95); p.lineTo(s * 0.72, s * 0.12); });
    for (const x of [-0.24, 0.24]) line(g, p => { p.moveTo(x * s * 1.25, s * 0.14); p.lineTo(x * s * 0.8, s * 0.95); });
    round(g, 0, s * 0.02, s * 0.86, s * 0.3); round(g, 0, -s * 0.32, s * 0.62, s * 0.28); round(g, 0, -s * 0.62, s * 0.38, s * 0.22);
    if (rng() < 0.5) round(g, 0, -s * 0.9, s * 0.17); else at(g, 0, -s * 0.94, s, 0, () => star(g, s * 0.26));
  },
  snail(g, s, rng) {
    if (rng() < 0.5) g.scale(-1, 1);
    for (const x of [-0.98, -0.72]) { line(g, p => { p.moveTo(-s * 0.84, -s * 0.05); p.lineTo(x * s, -s * 0.55); }); dot(g, x * s, -s * 0.58, s * 0.07); }
    shape(g, p => { p.moveTo(-s * 1.1, s * 0.1); p.quadraticCurveTo(-s * 1.1, -s * 0.24, -s * 0.8, -s * 0.24); p.quadraticCurveTo(-s * 0.5, -s * 0.2, -s * 0.5, s * 0.3); p.lineTo(s * 0.7, s * 0.4); p.quadraticCurveTo(s * 1, s * 0.5, s * 1.1, s * 0.74); p.lineTo(-s * 0.7, s * 0.74); p.quadraticCurveTo(-s * 1.1, s * 0.7, -s * 1.1, s * 0.1); });
    round(g, s * 0.12, -s * 0.04, s * 0.62); round(g, s * 0.12, s * 0.02, s * 0.4); round(g, s * 0.12, s * 0.08, s * 0.18);
    dot(g, -s * 0.9, s * 0.02, s * 0.05);
    line(g, p => p.arc(-s * 0.88, s * 0.16, s * 0.12, 0.3, 2.4));
  },
  caterpillar(g, s, rng) {
    if (rng() < 0.5) g.scale(-1, 1);
    for (let i = 4; i > 0; i--) round(g, -s * 0.8 + i * s * 0.44, s * 0.2 + (i % 2 ? -1 : 1) * s * 0.1, s * 0.31);
    for (const d of [-1, 1]) { line(g, p => { p.moveTo(-s * 0.84 + d * s * 0.14, -s * 0.25); p.lineTo(-s * 0.84 + d * s * 0.26, -s * 0.72); }); round(g, -s * 0.84 + d * s * 0.26, -s * 0.76, s * 0.1); }
    round(g, -s * 0.84, 0, s * 0.42);
    face(g, -s * 0.84, 0, s * 0.42);
  },
  friend(g, s, rng) {
    const top = int(rng, 0, 2);
    if (top === 0) for (const d of [-1, 1]) round(g, d * s * 0.55, -s * 0.68, s * 0.26);
    if (top === 1) for (const d of [-1, 1]) shape(g, p => { p.moveTo(d * s * 0.2, -s * 0.6); p.lineTo(d * s * 0.72, -s * 1.05); p.lineTo(d * s * 0.7, -s * 0.3); });
    if (top === 2) for (const d of [-1, 1]) round(g, d * s * 0.32, -s * 0.85, s * 0.17, s * 0.44, d * 0.2);
    for (const d of [-1, 1]) round(g, d * s * 0.4, s * 0.88, s * 0.3, s * 0.17);
    round(g, 0, 0, s * 0.8, s * 0.86);
    round(g, 0, s * 0.42, s * 0.42, s * 0.32);
    for (const d of [-1, 1]) { round(g, d * s * 0.3, -s * 0.26, s * 0.18); dot(g, d * s * 0.28, -s * 0.24, s * 0.08); }
    line(g, p => p.arc(0, -s * 0.1, s * 0.22, 0.4, Math.PI - 0.4));
  },
  pumpkin(g, s) {
    shape(g, p => { p.moveTo(-s * 0.12, -s * 0.5); p.lineTo(-s * 0.04, -s * 0.98); p.lineTo(s * 0.24, -s * 0.94); p.lineTo(s * 0.14, -s * 0.5); });
    for (const x of [-0.6, 0.6]) round(g, x * s, 0, s * 0.42, s * 0.6);
    for (const x of [-0.32, 0.32]) round(g, x * s, 0, s * 0.42, s * 0.68);
    round(g, 0, s * 0.02, s * 0.4, s * 0.7);
    for (const d of [-1, 1]) dot(g, d * s * 0.17, -s * 0.12, s * 0.07);
    line(g, p => p.arc(0, s * 0.05, s * 0.2, 0.3, Math.PI - 0.3));
  },
  ghost(g, s) {
    for (const d of [-1, 1]) round(g, d * s * 0.68, s * 0.16, s * 0.26, s * 0.17, d * -0.5);
    shape(g, p => {
      p.moveTo(-s * 0.62, s * 0.78); p.lineTo(-s * 0.62, -s * 0.28); p.bezierCurveTo(-s * 0.62, -s * 1.16, s * 0.62, -s * 1.16, s * 0.62, -s * 0.28); p.lineTo(s * 0.62, s * 0.78);
      for (const x of [0.62, 0.2067, -0.2067]) p.quadraticCurveTo((x - 0.2067) * s, s * 1.14, (x - 0.4133) * s, s * 0.78);
    });
    at(g, 0, s * 0.36, s, 0, () => heart(g, s * 0.22));
    face(g, 0, -s * 0.3, s * 0.68);
  },
  bat(g, s) {
    for (const d of [-1, 1]) {
      shape(g, p => {
        p.moveTo(d * s * 0.2, -s * 0.22); p.quadraticCurveTo(d * s * 0.6, -s * 0.82, d * s * 1.12, -s * 0.5); p.quadraticCurveTo(d * s * 1.22, -s * 0.02, d * s * 1.1, s * 0.38);
        p.quadraticCurveTo(d * s * 0.9, s * 0.08, d * s * 0.7, s * 0.42); p.quadraticCurveTo(d * s * 0.5, s * 0.14, d * s * 0.2, s * 0.4);
      });
      shape(g, p => { p.moveTo(d * s * 0.08, -s * 0.44); p.quadraticCurveTo(d * s * 0.3, -s * 0.98, d * s * 0.44, -s * 0.86); p.quadraticCurveTo(d * s * 0.52, -s * 0.6, d * s * 0.4, -s * 0.2); });
      round(g, d * s * 0.16, s * 0.64, s * 0.13, s * 0.1);
    }
    round(g, 0, 0, s * 0.5, s * 0.62);
    round(g, 0, s * 0.32, s * 0.26, s * 0.22);
    face(g, 0, -s * 0.16, s * 0.6);
  },
  house(g, s, rng) {
    box(g, -s * 0.7, -s * 0.2, s * 1.4, s * 1.2, 6);
    if (rng() < 0.6) shape(g, p => { p.moveTo(-s * 0.9, -s * 0.2); p.lineTo(0, -s); p.lineTo(s * 0.9, -s * 0.2); });
    else shape(g, p => { p.moveTo(-s * 0.9, -s * 0.2); p.quadraticCurveTo(0, -s * 1.7, s * 0.9, -s * 0.2); });
    shape(g, p => { p.moveTo(-s * 0.2, s); p.lineTo(-s * 0.2, s * 0.5); p.arc(0, s * 0.5, s * 0.2, Math.PI, 0); p.lineTo(s * 0.2, s); });
    for (const d of [-1, 1]) box(g, d * s * 0.45 - s * 0.15, 0, s * 0.3, s * 0.3, 6);
    round(g, 0, -s * 0.5, s * 0.15);
  },
  tree(g, s, rng) {
    box(g, -s * 0.14, s * 0.2, s * 0.28, s * 0.8, 4);
    if (rng() < 0.5) { round(g, 0, -s * 0.25, s * 0.62, s * 0.7); for (const [x, y] of [[-0.25, -0.4], [0.22, -0.15], [-0.15, 0.12]]) fruit(g, x * s, y * s, s * 0.12); }
    else for (const y of [0.5, 0.05, -0.4]) shape(g, p => { p.moveTo(0, (y - 0.62) * s); p.lineTo(-s * (0.42 + y * 0.35), y * s); p.lineTo(s * (0.42 + y * 0.35), y * s); });
  },
  sun(g, s, rng) {
    star(g, s, int(rng, 8, 11), 0.72); round(g, 0, 0, s * 0.58); face(g, 0, 0, s * 0.6);
  },
  cloud(g, s) {
    shape(g, p => { p.moveTo(-s * 0.8, s * 0.35); p.bezierCurveTo(-s * 1.3, s * 0.3, -s * 1.1, -s * 0.35, -s * 0.62, -s * 0.2); p.bezierCurveTo(-s * 0.5, -s * 0.8, s * 0.3, -s * 0.8, s * 0.4, -s * 0.28); p.bezierCurveTo(s * 1, -s * 0.5, s * 1.3, s * 0.3, s * 0.8, s * 0.35); });
  },
  moon(g, s) {
    shape(g, p => { p.arc(0, 0, s * 0.9, 0.7, TAU - 0.7); p.quadraticCurveTo(-s * 0.1, 0, Math.cos(0.7) * s * 0.9, Math.sin(0.7) * s * 0.9); });
    dot(g, -s * 0.36, -s * 0.16, s * 0.07);
    line(g, p => p.arc(-s * 0.36, s * 0.12, s * 0.2, 0.2, 1.8));
  },
  star: (g, s) => { star(g, s, 5, 0.55); face(g, 0, 0, s * 0.5); },
  plainStar: (g, s) => star(g, s, 5, 0.5),
  heart: (g, s) => { heart(g, s * 0.85); at(g, 0, 0, s, 0, () => heart(g, s * 0.42)); },
  circle: (g, s) => { round(g, 0, 0, s * 0.85); round(g, 0, 0, s * 0.45); },
  square: (g, s) => { box(g, -s * 0.78, -s * 0.78, s * 1.56, s * 1.56); box(g, -s * 0.38, -s * 0.38, s * 0.76, s * 0.76); },
  triangle(g, s) { shape(g, p => { p.moveTo(0, -s * 0.9); p.lineTo(-s * 0.95, s * 0.7); p.lineTo(s * 0.95, s * 0.7); }); round(g, 0, s * 0.2, s * 0.32); },
  shell(g, s) {
    box(g, -s * 0.26, s * 0.55, s * 0.52, s * 0.26, 8);
    shape(g, p => { p.moveTo(-s * 0.2, s * 0.62); p.lineTo(-s * 0.95, -s * 0.05); p.arc(0, -s * 0.05, s * 0.95, Math.PI, 0); p.lineTo(s * 0.2, s * 0.62); });
    for (const x of [-0.36, 0.36]) line(g, p => { p.moveTo(x * s * 0.3, s * 0.6); p.lineTo(x * s * 1.1, -s * Math.sqrt(0.9 - x * x * 1.2) - s * 0.04); });
  },
};

named(M);
const { put, across } = placer(M);
const stems = (g, n, y, rng) => { const step = (W - 120) / n; for (let i = 0; i < n; i++) { const x = 60 + step * (i + 0.5); box(g, x - 20, y, 40, H - y - 70, 4); round(g, x + 74, y + 215 + rng() * 40, 60, 32, -0.5); } };
const mix2 = (big, few, many) => big ? few : many;

// `big` pages have fewer, larger places for the youngest hands.
// Whole vehicles come before badges on the shelf.
const badge = k => k.id.startsWith('badge');
const rides = [...CARS, ...GARAGE].filter(k => !badge(k)), badges = [...GARAGE, ...CARS].filter(badge);
export const KINDS = [
  { id: 'flowers', title: 'Flower Garden', say: 'Flowers!', set: 'nature', draw(g, rng, big) {
    put(g, 'sun', rng() < 0.5 ? 150 : W - 150, 140, 120, rng); put(g, 'cloud', 600 + (rng() - 0.5) * 200, 120, 110, rng, 0);
    const n = mix2(big, 3, int(rng, 4, 5)); hill(g, 780, 50); stems(g, n, 430, rng); across(g, 'flower', n, 440, 190, rng, { tilt: 0.3 }); } },
  { id: 'fish', title: 'Fish Pond', say: 'Fish!', set: 'nature', draw(g, rng, big) {
    hill(g, 830, 20); across(g, 'fish', mix2(big, 1, 2), 240, mix2(big, 240, 180), rng, { from: 120, to: W - 120 }); across(g, 'fish', mix2(big, 2, 3), 540, 190, rng);
    for (const x of [80, W - 90]) for (const y of [90, 200]) round(g, x + rng() * 20, y + rng() * 20, 30 + rng() * 10); across(g, 'shell', 2, 790, 95, rng, { from: 160, to: 1040 }); } },
  { id: 'balloons', title: 'Balloons', say: 'Balloons!', set: 'scenes', draw(g, rng, big) {
    put(g, 'cloud', 200, 740, 130, rng, 0); put(g, 'cloud', 960, 770, 140, rng, 0); if (big) across(g, 'balloon', 3, 330, 215, rng, { tilt: 0.1 }); else { across(g, 'balloon', 4, 210, 150, rng, { tilt: 0.1 }); across(g, 'balloon', 3, 500, 150, rng, { from: 210, to: W - 210, tilt: 0.1 }); } } },
  { id: 'butterflies', title: 'Butterflies', say: 'Butterflies!', set: 'nature', draw(g, rng, big) {
    if (big) { put(g, 'butterfly', 600, 440, 360, rng); put(g, 'flower', 140, 740, 120, rng); put(g, 'flower', 1060, 740, 120, rng); }
    else { across(g, 'butterfly', 2, 270, 240, rng); across(g, ['butterfly', 'flower'], 3, 680, 190, rng); } } },
  { id: 'treats', title: 'Cupcakes', say: 'Cupcakes!', set: 'scenes', draw(g, rng, big) {
    if (big) across(g, 'cupcake', 2, 450, 300, rng, { tilt: 0.05 }); else { across(g, 'cupcake', 3, 270, 210, rng, { tilt: 0.05 }); across(g, ['cupcake', 'heart'], 3, 690, 190, rng, { tilt: 0.05 }); } } },
  { id: 'crawlers', title: 'Garden Friends', say: 'A snail and a caterpillar!', set: 'nature', draw(g, rng, big) {
    put(g, 'sun', W - 150, 140, 115, rng); hill(g, 760, 50); const two = shuffle(rng, ['snail', 'caterpillar']);
    if (big) put(g, two[0], 560, 500, 350, rng, 0.04); else { put(g, two[0], 330, 330, 240, rng, 0.06); put(g, two[1], 800, 600, 280, rng, 0.06); put(g, 'flower', 190, 740, 110, rng); } } },
  { id: 'friends', title: 'Silly Friends', say: 'Silly friends!', set: 'cast', draw(g, rng, big) {
    if (big) across(g, 'friend', 2, 480, 320, rng, { tilt: 0.05 }); else { across(g, 'friend', 3, 520, 230, rng, { tilt: 0.05 }); across(g, 'plainStar', 4, 110, 70, rng); } } },
  { id: 'street', title: 'Little Street', say: 'Little houses!', set: 'scenes', draw(g, rng, big) {
    put(g, 'sun', 150, 130, 110, rng); put(g, 'cloud', 860, 120, 120, rng, 0); hill(g, 790, 15); across(g, big ? 'house' : ['house', 'house', 'tree'], mix2(big, 2, 3), mix2(big, 540, 600), 270, rng, { tilt: 0 }); } },
  { id: 'shapes', title: 'Shape Garden', say: 'Shapes!', set: 'shapes', draw(g, rng, big) {
    const all = ['star', 'heart', 'circle', 'square', 'triangle', 'flower', 'moon'], pickN = mix2(big, 2, 4), deck = shuffle(rng, all);
    for (const [r, y] of [[0, 240], [1, 660]]) for (let i = 0; i < pickN; i++) put(g, deck[(r * pickN + i) % deck.length], (W / pickN) * (i + 0.5), y, Math.min(195, W / pickN * 0.46), rng, 0.1); } },
  { id: 'wheel', title: 'Pattern Wheel', say: 'A big pattern!', set: 'shapes', draw(g, rng, big) {
    const n = mix2(big, 6, one(rng, [8, 10])), rings = mix2(big, 2, 3), R = 410;
    at(g, W / 2, H / 2, 1, 0, () => {
      round(g, 0, 0, R + 18);
      for (let k = rings; k > 0; k--) {
        const r = R * k / rings, w = Math.PI * r / n * 0.9, kind = int(rng, 0, 2), turn = k % 2 ? 0 : 0.5;
        for (let i = 0; i < n; i++) { g.save(); g.rotate((i + turn) / n * TAU);
          if (kind === 0) round(g, 0, -r * 0.7, w * 0.62, r * 0.3);
          else if (kind === 1) shape(g, p => { p.moveTo(0, -r); p.quadraticCurveTo(w * 1.1, -r * 0.7, 0, -r * 0.32); p.quadraticCurveTo(-w * 1.1, -r * 0.7, 0, -r); });
          else round(g, 0, -r * 0.74, Math.min(w * 0.72, r * 0.25));
          g.restore(); }
        if (k > 1) round(g, 0, 0, r * 0.52 + 10);
      }
      round(g, 0, 0, R * 0.17);
    });
    if (big) for (const [x, y] of [[90, 90], [1110, 90], [90, 810], [1110, 810]]) put(g, 'plainStar', x, y, 75, rng); } },
  { id: 'night', title: 'Sleepy Sky', say: 'Moon and stars!', set: 'nature', draw(g, rng, big) {
    put(g, 'moon', 600, 400, mix2(big, 310, 230), rng, 0.1); for (const [x, y] of shuffle(rng, [[160, 170], [1040, 170], [150, 520], [1050, 520]])) put(g, 'star', x, y, mix2(big, 110, 100), rng, 0.2);
    if (!big) for (const [x, y] of [[360, 90], [840, 90]]) put(g, 'plainStar', x, y, 60, rng); put(g, 'cloud', 330, 780, 130, rng, 0); put(g, 'cloud', 880, 790, 130, rng, 0); } },
  // Halloween, in the order the pages arrive. Everyone on them is smiling.
  { id: 'pumpkins', title: 'Friendly Pumpkins', say: 'Friendly pumpkins!', set: 'party', spooky: true, draw(g, rng, big) {
    put(g, 'moon', 180, 170, 120, rng); across(g, 'plainStar', 3, 120, 60, rng, { from: 380, to: W - 60 }); hill(g, 800, 20);
    if (big) put(g, 'pumpkin', 620, 540, 330, rng, 0.03); else across(g, 'pumpkin', 2, 540, 300, rng, { tilt: 0.05 }); } },
  { id: 'ghosts', title: 'Smiling Ghosts', say: 'A smiling ghost!', set: 'party', spooky: true, draw(g, rng, big) {
    if (big) { put(g, 'ghost', 600, 460, 380, rng, 0.05); for (const x of [150, 1050]) { put(g, 'star', x, 220, 120, rng); put(g, 'heart', x, 650, 120, rng); } }
    else { for (const x of [305, 895]) put(g, 'ghost', x, 360, 300, rng, 0.06); across(g, 'plainStar', 4, 800, 85, rng); } } },
  { id: 'bats', title: 'Little Bats', say: 'Little bats!', set: 'party', spooky: true, draw(g, rng, big) {
    if (big) { put(g, 'bat', 600, 450, 420, rng, 0.05); for (const [x, y] of [[130, 130], [1070, 130], [150, 780], [1050, 780]]) put(g, 'plainStar', x, y, 100, rng); }
    else { put(g, 'moon', 900, 190, 140, rng); for (const [x, y] of [[320, 250], [880, 630]]) put(g, 'bat', x, y, 255, rng); for (const [x, y] of [[180, 700], [440, 760]]) put(g, 'star', x, y, 115, rng); } } },
  { id: 'dressup', title: 'Halloween Friends', say: 'A Halloween party!', set: 'party', spooky: true, draw(g, rng, big) {
    if (big) { hill(g, 790, 20); put(g, 'ghost', 340, 420, 330, rng, 0.05); put(g, 'pumpkin', 850, 570, 270, rng, 0.04); put(g, 'star', 880, 160, 120, rng); }
    else { put(g, 'moon', 150, 160, 110, rng); put(g, 'star', 1050, 160, 105, rng); hill(g, 790, 20); for (const [name, x] of shuffle(rng, ['ghost', 'pumpkin']).map((n, i) => [n, 320 + i * 560])) put(g, name, x, 560, 280, rng, 0.05); } } },
  // Wonders of the world, drawn simply: big shapes a small hand can fill.
  { id: 'pyramids', title: 'Pyramids', say: 'Pyramids!', set: 'wonders', themes: ['wonders'], draw(g, rng, big) {
    put(g, 'sun', 150, 140, 120, rng); put(g, 'cloud', 900, 130, 120, rng, 0); hill(g, 800, 30);
    if (big) { put(g, 'triangle', 620, 560, 360, rng, 0); put(g, 'triangle', 260, 640, 200, rng, 0); }
    else { put(g, 'triangle', 400, 590, 300, rng, 0); put(g, 'triangle', 760, 560, 360, rng, 0); put(g, 'triangle', 1030, 660, 190, rng, 0); } } },
  { id: 'tower', title: 'Tall Tower', say: 'A tall tower!', set: 'wonders', themes: ['wonders'], draw(g, rng, big) {
    put(g, 'cloud', 220, 140, 120, rng, 0); put(g, 'cloud', 980, 170, 110, rng, 0); hill(g, 810, 25);
    shape(g, p => { p.moveTo(430, 300); p.lineTo(600, 130); p.lineTo(770, 300); });
    box(g, 460, 300, 280, 470, 6);
    round(g, 600, 215, 42); 
    for (const y of [390, 510, 630]) box(g, 555, y, 90, 90, 8);
    if (!big) { put(g, 'tree', 250, 660, 130, rng); put(g, 'tree', 950, 660, 130, rng); } } },
  { id: 'longbridge', title: 'Long Bridge', say: 'A long bridge!', set: 'wonders', themes: ['wonders'], draw(g, rng, big) {
    put(g, 'sun', W - 160, 140, 115, rng);
    // The great cable, then the ropes that hold the road, then the towers and road in front.
    line(g, p => { p.moveTo(24, 450); p.quadraticCurveTo(240, 420, 340, 210); p.quadraticCurveTo(600, 640, 860, 210); p.quadraticCurveTo(960, 420, W - 24, 450); });
    for (const x of big ? [600] : [440, 520, 600, 680, 760]) {
      const t = (x - 340) / 520;
      line(g, p => { p.moveTo(x, 210 + 860 * t * (1 - t)); p.lineTo(x, 500); });
    }
    for (const x of [340, 860]) box(g, x - 42, 180, 84, 580, 10);
    box(g, 24, 480, W - 48, 70, 8);
    hill(g, 690, 20);
    across(g, 'fish', mix2(big, 1, 2), 790, 80, rng, { from: 240, to: W - 240 }); } },
  ...FOOD,
  ...SEASONS, ...WINTER, ...SPRING, ...SUMMER, ...AUTUMN, ...WONDERS, ...rides, ...BIKES, ...badges, ...SHAPES, ...FARM, ...SAFARI, ...WOODS, ...OCEAN, ...BIRDS,
  // Too fiddly for the smallest hands.
  ...ACTIVITIES.map(k => ({ ...k, from: 'B' })),
  // Added at the end, so the pages before keep their places on the shelves.
  ...FESTIVE, yearPage(newYear(new Date())),
  // Car Makers.
  ...MAKERS,
];
const BY = new Map(KINDS.map(k => [k.id, k]));

// a: few large places, b: more of them, c: a garden plate at its finest.
// A steady page keeps one id all season, whatever seed is asked for.
export const drawnId = (kind, seed, big, fine = false) => `made-${kind}-${big ? 'a' : fine ? 'c' : 'b'}-${(BY.get(kind)?.steady ? 1 : seed >>> 0).toString(36)}`;
export function readId(id) {
  const m = /^made-([a-z]+)-([abc])-([0-9a-z]{1,7})$/.exec(id);
  const kind = m && (BY.get(m[1]) ?? rigged(m[1]) ?? petKind(m[1]) ?? yearKind(m[1]));
  if (!kind || (m[2] === 'c' && !kind.plate) || (m[2] === 'a' && kind.from)) return null;
  return { kind, big: m[2] === 'a', fine: m[2] === 'c', seed: parseInt(m[3], 36) >>> 0 };
}
export function drawnPage(id) {
  const r = readId(id);
  return r && { id, title: r.kind.title, say: r.kind.say, set: r.kind.set, tier: r.big ? 1 : 2, alt: r.kind.title, w: W, h: H, packVersion: DRAWN_VERSION + (REDRAWN.has(r.kind.id) ? 1 : 0), drawn: true, spooky: r.kind.spooky, from: r.kind.from, activity: r.kind.activity, swap: swapOf(id) };
}
/** The page on the other side of the swap button: whole or cut open, larger or finer. */
export function swapOf(id) {
  const r = readId(id);
  if (!r || r.big) return null;
  if (r.kind.plate) {
    const [less, finer] = { dots: ['Fewer dots', 'More dots'], maze: ['Smaller maze', 'Bigger maze'] }[r.kind.activity] ?? ['Larger shapes', 'Finer shapes'];
    return { id: drawnId(r.kind.id, r.seed, false, !r.fine), say: r.fine ? less : finer };
  }
  const cut = r.kind.id.endsWith('cut'), other = cut ? r.kind.id.slice(0, -3) : `${r.kind.id}cut`;
  return BY.has(other) ? { id: drawnId(other, r.seed, false), say: cut ? 'See it whole' : 'Look inside' } : null;
}

// Just the picture, for a small preview: `g` is a 2D context, k its size against W.
export function sketch(g, id, k = 1, paper = WHITE) {
  const { kind, big, fine, seed } = readId(id);
  g.save();
  g.scale(k, k);
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = INK; g.lineWidth = big ? 11 : fine ? 5 : kind.plate ? 7 : 9; g.lineJoin = g.lineCap = 'round';
  kind.draw(g, seeded(seed), big, fine);
  g.restore();
}

// Turns black on white into ink on clear paper, and answers with where the ink is.
function inkOnly(px) {
  const d = px.data, ink = new Uint8Array(px.width * px.height);
  for (let i = 0, j = 0; i < ink.length; i++, j += 4) {
    const dark = Math.max(0, Math.min(255, (255 - d[j]) * 255 / 212));
    ink[i] = dark > 110 ? 1 : 0;
    d[j] = 43; d[j + 1] = 33; d[j + 2] = 24; d[j + 3] = dark;
  }
  return ink;
}
// The same lines drawn again for a wider page, so they stay sharp. The map of places never changes.
function sharp(id, width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * H / W);
  const g = c.getContext('2d', { willReadFrequently: true });
  sketch(g, id, width / W);
  const px = g.getImageData(0, 0, c.width, c.height);
  inkOnly(px); g.putImageData(px, 0, 0);
  return c;
}

// The full page: ink on clear paper plus the map of places.
export function build(id) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  sketch(g, id);
  const px = g.getImageData(0, 0, W, H), ink = inkOnly(px);
  g.putImageData(px, 0, 0);
  const { map } = findParts(ink, W, H, { smallest: 0.0015, most: 250 });
  // A puzzle is drawn across, so a brush is never held to one place on it.
  return { w: W, h: H, map, lines: c, hd: width => sharp(id, width), free: !!readId(id).kind.activity };
}

// A page with nothing on it but a faint starter shape made of dots.
export function blankPaper(shapeId = 'none') {
  const paper = width => dotted(shapeId, width);
  return { w: W, h: H, map: new Uint8Array(W * H).fill(1), lines: paper(W), hd: paper };
}
function dotted(shapeId, width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * H / W);
  const g = c.getContext('2d');
  g.scale(width / W, width / W);
  g.globalAlpha = 0.2; g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.setLineDash([2, 34]);
  g.beginPath();
  if (shapeId === 'circle') g.arc(W / 2, H / 2, 310, 0, TAU);
  if (shapeId === 'sun') { g.arc(W / 2, H / 2, 200, 0, TAU); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.moveTo(W / 2 + Math.cos(a) * 260, H / 2 + Math.sin(a) * 260); g.lineTo(W / 2 + Math.cos(a) * 370, H / 2 + Math.sin(a) * 370); } }
  if (shapeId === 'fish') { g.ellipse(W / 2 - 60, H / 2, 310, 200, 0, 0, TAU); g.moveTo(W / 2 + 240, H / 2); g.lineTo(W / 2 + 430, H / 2 - 150); g.lineTo(W / 2 + 430, H / 2 + 150); g.closePath(); }
  g.stroke();
  return c;
}
