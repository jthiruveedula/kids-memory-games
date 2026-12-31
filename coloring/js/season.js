// Seasons, festivals, animals and calm patterns. Each comes with few large places,
// more of them, or finer ones, and says its own colours for the coloured example.
import { int } from '../../js/engine/random.js';
import { H, TAU, W, at, box, dot, line, round, shape, tint } from './pen.js';
import { both, blob, ring } from './cuttings.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86';
const sky = '#d9efff', dusk = '#9a93cf', night = '#6f76b5';
const BRIGHT = [rose, amber, teal, violet, blue, lime];

// ---- shapes ----
const poly = (g, ...xy) => shape(g, p => { for (let i = 0; i < xy.length; i += 2) p.lineTo(xy[i], xy[i + 1]); });
const fill = (colour, g, x, y, rx, ry = rx, turn = 0) => tint(colour, () => round(g, x, y, rx, ry, turn));
const flat = (colour, g, x, y, w, h, r = 12) => tint(colour, () => box(g, x, y, w, h, r));
const sides = (colour, g, ...xy) => tint(colour, () => poly(g, ...xy));
const form = (colour, g, path) => tint(colour, () => shape(g, path));
const smile = (g, x, y, s) => { dot(g, x - s * 0.34, y - s * 0.1, s * 0.11); dot(g, x + s * 0.34, y - s * 0.1, s * 0.11); line(g, p => p.arc(x, y + s * 0.04, s * 0.3, 0.4, Math.PI - 0.4)); };
const star = (colour, g, x, y, r, n = 5, inner = 0.5, turn = 0) => form(colour, g, p => {
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2 + turn, d = i % 2 ? r * inner : r; p.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
});
const petal = (colour, g, x, y, long, wide, turn) => tint(colour, () => at(g, x, y, 1, turn, () => shape(g, p => {
  p.moveTo(0, 0); p.bezierCurveTo(wide, -long * 0.2, wide * 0.9, -long * 0.85, 0, -long); p.bezierCurveTo(-wide * 0.9, -long * 0.85, -wide, -long * 0.2, 0, 0);
})));
function bloom(g, x, y, r, colour, centre = sun, n = 5, turn = 0) {
  for (let i = 0; i < n; i++) petal(colour, g, x, y, r, r * 0.62, turn + i / n * TAU);
  fill(centre, g, x, y, r * 0.32);
}
const leaf = (colour, g, x, y, long, turn) => { petal(colour, g, x, y, long, long * 0.42, turn); at(g, x, y, 1, turn, () => line(g, p => { p.moveTo(0, 0); p.lineTo(0, -long * 0.66); })); };
const ground = (colour, g, y, bend = 24) => form(colour, g, p => { p.moveTo(24, y + bend); p.quadraticCurveTo(W / 2, y - bend, W - 24, y + bend); p.lineTo(W - 24, H - 24); p.lineTo(24, H - 24); });
const cloud = (g, x, y, s) => form(snow, g, p => { p.moveTo(x - s * 0.8, y + s * 0.35); p.bezierCurveTo(x - s * 1.3, y + s * 0.3, x - s * 1.1, y - s * 0.35, x - s * 0.62, y - s * 0.2); p.bezierCurveTo(x - s * 0.5, y - s * 0.8, x + s * 0.3, y - s * 0.8, x + s * 0.4, y - s * 0.28); p.bezierCurveTo(x + s, y - s * 0.5, x + s * 1.3, y + s * 0.3, x + s * 0.8, y + s * 0.35); });
function sunny(g, x, y, r) { star(amber, g, x, y, r * 1.45, 11, 0.74); fill(sun, g, x, y, r); smile(g, x, y, r * 0.85); }
// A round thing cut into slices, for balls and parasols.
const slice = (colour, g, x, y, r, from, to) => form(colour, g, p => { p.moveTo(x, y); p.arc(x, y, r, from, to); });
function ball(g, x, y, r) { for (let i = 0; i < 6; i++) slice([red, snow, blue, sun, green, snow][i], g, x, y, r, i / 6 * TAU, (i + 1) / 6 * TAU); fill(sun, g, x, y, r * 0.2); }
function balloon(g, x, y, s, colour) {
  line(g, p => { p.moveTo(x, y + s); p.bezierCurveTo(x - s * 0.3, y + s * 1.4, x + s * 0.3, y + s * 1.6, x, y + s * 2); });
  sides(colour, g, x, y + s * 0.94, x - s * 0.16, y + s * 1.18, x + s * 0.16, y + s * 1.18);
  fill(colour, g, x, y, s * 0.8, s); fill(snow, g, x - s * 0.36, y - s * 0.42, s * 0.14, s * 0.24, 0.6);
}
function present(g, x, y, w, h, colour, bow) {
  flat(colour, g, x - w / 2, y - h, w, h, 8); flat(bow, g, x - w * 0.09, y - h, w * 0.18, h, 3);
  flat(colour, g, x - w * 0.57, y - h - h * 0.22, w * 1.14, h * 0.24, 8); flat(bow, g, x - w * 0.09, y - h - h * 0.22, w * 0.18, h * 0.24, 3);
  for (const d of [-1, 1]) petal(bow, g, x, y - h * 1.22, w * 0.34, w * 0.18, d * 1.05);
}

// ---- seasons ----
function tulip(g, x, y, s, colour) {
  flat(forest, g, x - s * 0.09, y, s * 0.18, s * 1.5, 4);
  for (const d of [-1, 1]) petal(green, g, x, y + s * 1.45, s * 1.15, s * 0.34, d * 0.62);
  form(colour, g, p => { p.moveTo(x - s * 0.62, y - s * 0.75); p.lineTo(x - s * 0.3, y - s * 0.35); p.lineTo(x, y - s * 0.9); p.lineTo(x + s * 0.3, y - s * 0.35); p.lineTo(x + s * 0.62, y - s * 0.75); p.bezierCurveTo(x + s * 0.75, y + s * 0.35, x - s * 0.75, y + s * 0.35, x - s * 0.62, y - s * 0.75); });
}
function chick(g, x, y, s) {
  for (const d of [-1, 1]) { line(g, p => { p.moveTo(x + d * s * 0.3, y + s * 0.8); p.lineTo(x + d * s * 0.3, y + s * 1.1); p.lineTo(x + d * s * 0.55, y + s * 1.15); }); }
  fill(sun, g, x, y, s, s * 0.9); fill(amber, g, x - s * 0.55, y + s * 0.15, s * 0.34, s * 0.45, 0.5);
  dot(g, x + s * 0.2, y - s * 0.3, s * 0.1); sides(orange, g, x + s * 0.62, y - s * 0.24, x + s * 1.35, y - s * 0.06, x + s * 0.66, y + s * 0.18);
}
function spring(g, rng, big, fine) {
  sunny(g, 150, 140, 80);
  if (big) { ground(grass, g, 700); for (const [x, c] of [[250, rose], [560, violet]]) tulip(g, x, 430, 160, c); chick(g, 920, 640, 150); cloud(g, 730, 170, 150); return; }
  cloud(g, 480, 120, 100);
  form(brown, g, p => { p.moveTo(880, 760); p.quadraticCurveTo(930, 600, 900, 400); p.lineTo(980, 400); p.quadraticCurveTo(960, 620, 1020, 760); });
  for (const [x, y, r] of [[820, 320, 150], [1040, 300, 130], [930, 200, 150]]) fill(grass, g, x, y, r, r * 0.9);
  for (const [x, y] of [[800, 300], [930, 170], [1060, 290], [920, 340], ...(fine ? [[850, 210], [1010, 200], [740, 350], [1100, 370]] : [])]) bloom(g, x, y, 46, pink, sun, 5, rng());
  ground(green, g, 750);
  (fine ? [110, 240, 370, 500] : [140, 320, 500]).forEach((x, i) => tulip(g, x, 520 + (i % 2) * 50, fine ? 78 : 95, [rose, violet, red, orange][i]));
  chick(g, 690, 730, 82);
  if (fine) { chick(g, 1110, 790, 44); for (const [d, c] of [[-1, orange], [1, amber]]) { fill(c, g, 560 + d * 52, 280, 50, 62, d * 0.5); fill(violet, g, 560 + d * 42, 366, 36, 40, d * -0.5); fill(sun, g, 560 + d * 52, 270, 18); } fill(brown, g, 560, 315, 16, 80); }
}
function castle(g, x, y, s, fine) {
  for (const d of [-1, 1]) {
    flat(sand, g, x + d * s * 0.85 - s * 0.28, y - s * 1.15, s * 0.56, s * 1.15, 4);
    for (let i = -1; i <= 1; i += 2) flat(sand, g, x + d * s * 0.85 + i * s * 0.17 - s * 0.11, y - s * 1.38, s * 0.22, s * 0.25, 3);
  }
  flat(amber, g, x - s * 0.6, y - s * 0.85, s * 1.2, s * 0.85, 4);
  form(brown, g, p => { p.moveTo(x - s * 0.2, y); p.lineTo(x - s * 0.2, y - s * 0.3); p.arc(x, y - s * 0.3, s * 0.2, Math.PI, 0); p.lineTo(x + s * 0.2, y); });
  line(g, p => { p.moveTo(x, y - s * 0.85); p.lineTo(x, y - s * 1.7); });
  sides(red, g, x, y - s * 1.7, x + s * 0.55, y - s * 1.52, x, y - s * 1.34);
  if (fine) for (const d of [-1, 1]) { fill(pale, g, x + d * s * 0.85, y - s * 0.75, s * 0.13, s * 0.19); fill(rose, g, x + d * s * 0.38, y - s * 0.6, s * 0.11); }
}
function summer(g, rng, big, fine) {
  sunny(g, big ? 180 : 140, big ? 170 : 130, big ? 105 : 78);
  form(blue, g, p => { p.moveTo(24, 500); for (let i = 0; i < 6; i++) p.quadraticCurveTo(24 + (i + 0.5) * 192, 440, 24 + (i + 1) * 192, 500); p.lineTo(W - 24, 640); p.lineTo(24, 640); });
  ground(sand, g, 610, 16);
  if (big) { castle(g, 770, 800, 250, false); ball(g, 260, 670, 165); return; }
  // a sail boat, then the parasol
  sides(red, g, 440, 450, 700, 450, 650, 520, 490, 520); sides(snow, g, 560, 440, 560, 220, 690, 420); sides(sun, g, 540, 440, 540, 260, 450, 420);
  line(g, p => { p.moveTo(960, 420); p.lineTo(1010, 800); });
  for (let i = 0; i < 5; i++) slice(i % 2 ? snow : rose, g, 955, 400, 210, Math.PI + i * Math.PI / 5 - 0.12, Math.PI + (i + 1) * Math.PI / 5 - 0.12);
  castle(g, 300, 800, 170, fine); ball(g, 650, 750, 95);
  form(teal, g, p => { p.moveTo(780, 720); p.lineTo(900, 720); p.lineTo(878, 840); p.lineTo(802, 840); });
  line(g, p => p.arc(840, 720, 60, Math.PI, 0));
  star(orange, g, 1100, 810, 56);
  if (fine) { cloud(g, 390, 120, 100); cloud(g, 800, 130, 80); for (const [x, y] of [[110, 800], [520, 840]]) star(rose, g, x, y, 34); fill(blush, g, 960, 850, 34, 22); }
}
const oak = (colour, g, x, y, s, turn) => tint(colour, () => at(g, x, y, s, turn, r => {
  blob(g, r, both([[0, -1], [0.3, -0.98, 0.34, -0.7], [0.8, -0.72, 0.62, -0.3], [1, -0.1, 0.62, 0.18], [0.72, 0.5, 0.2, 0.46], [0.12, 0.7, 0, 0.72]]));
  line(g, p => { p.moveTo(0, -r * 0.6); p.lineTo(0, r); });
}));
function acorn(g, x, y, s) { fill(wood, g, x, y + s * 0.3, s * 0.62, s * 0.78); form(brown, g, p => { p.moveTo(x - s * 0.82, y); p.bezierCurveTo(x - s * 0.7, y - s * 0.9, x + s * 0.7, y - s * 0.9, x + s * 0.82, y); p.quadraticCurveTo(x, y + s * 0.3, x - s * 0.82, y); }); line(g, p => { p.moveTo(x, y - s * 0.68); p.lineTo(x + s * 0.14, y - s); }); }
function hedgehog(g, x, y, s, fine) {
  const n = fine ? 17 : 11;
  form(brown, g, p => {
    p.moveTo(x - s, y + s * 0.5);
    for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI * 0.86, b = a - 0.06; p.lineTo(x + Math.cos(b) * s * 0.92, y + s * 0.3 + Math.sin(b) * s * 0.92); p.lineTo(x + Math.cos(a + 0.05) * s * 1.14, y + s * 0.3 + Math.sin(a + 0.05) * s * 1.14); }
    p.lineTo(x + s * 0.95, y + s * 0.5);
  });
  form(sand, g, p => { p.moveTo(x + s * 0.2, y + s * 0.5); p.bezierCurveTo(x + s * 0.2, y - s * 0.4, x + s * 0.9, y - s * 0.25, x + s * 1.5, y + s * 0.28); p.quadraticCurveTo(x + s * 1.2, y + s * 0.55, x + s * 0.2, y + s * 0.5); });
  fill(sand, g, x + s * 0.55, y - s * 0.16, s * 0.15); dot(g, x + s * 1.5, y + s * 0.28, s * 0.09); dot(g, x + s * 0.88, y + s * 0.06, s * 0.065);
  line(g, p => p.arc(x + s * 0.94, y + s * 0.22, s * 0.2, 0.5, 2.1));
  for (const d of [-0.55, 0.45]) fill(wood, g, x + d * s, y + s * 0.56, s * 0.22, s * 0.11);
  if (fine) for (let i = 0; i < 9; i++) { const a = Math.PI + 0.25 + i * 0.22, r = s * (i % 2 ? 0.62 : 0.4); line(g, p => { p.moveTo(x - s * 0.1 + Math.cos(a) * r, y + s * 0.4 + Math.sin(a) * r); p.lineTo(x - s * 0.1 + Math.cos(a) * (r + s * 0.18), y + s * 0.4 + Math.sin(a) * (r + s * 0.18)); }); }
}
function mushroom(g, x, y, s) {
  flat(cream, g, x - s * 0.28, y - s * 0.1, s * 0.56, s * 0.9, s * 0.2);
  form(red, g, p => { p.moveTo(x - s, y); p.bezierCurveTo(x - s * 0.9, y - s * 1.15, x + s * 0.9, y - s * 1.15, x + s, y); p.quadraticCurveTo(x, y + s * 0.25, x - s, y); });
  for (const [dx, dy, r] of [[-0.45, -0.3, 0.17], [0.1, -0.56, 0.14], [0.5, -0.22, 0.15]]) fill(snow, g, x + dx * s, y + dy * s, r * s);
}
function autumn(g, rng, big, fine) {
  ground(wood, g, 740, 20);
  if (big) { hedgehog(g, 520, 560, 310, false); oak(red, g, 170, 180, 140, -0.5); oak(amber, g, 1010, 200, 150, 0.6); return; }
  form(brown, g, p => { p.moveTo(90, 770); p.quadraticCurveTo(190, 560, 150, 300); p.lineTo(270, 300); p.quadraticCurveTo(240, 580, 340, 770); });
  for (const [x, y, r, c] of [[150, 290, 118, orange], [330, 270, 130, red], [230, 165, 132, amber]]) fill(c, g, x, y, r);
  const fall = [[520, 170, red], [700, 300, amber], [880, 130, orange], [1070, 270, red], [520, 420, orange], ...(fine ? [[690, 110, sun], [920, 370, sun], [1090, 100, amber], [380, 500, red]] : [])];
  for (const [x, y, c] of fall) oak(c, g, x, y, fine ? 56 : 70, (rng() - 0.5) * 2);
  hedgehog(g, 640, 640, 165, fine);
  mushroom(g, 1020, 700, 110);
  for (const [x, y] of [[420, 800], [495, 830], ...(fine ? [[900, 830], [1130, 820]] : [])]) acorn(g, x, y, 42);
  oak(lime, g, 140, 820, 48, 1.4);
}
function pine(g, x, y, s) {
  flat(brown, g, x - s * 0.13, y - s * 0.05, s * 0.26, s * 0.45, 4);
  for (const [dy, w] of [[0, 0.75], [-0.5, 0.62], [-1, 0.48]]) sides(forest, g, x, y + (dy - 0.85) * s, x + w * s, y + dy * s, x - w * s, y + dy * s);
}
function flake(g, x, y, r) { star(pale, g, x, y, r, 8, 0.42); fill(snow, g, x, y, r * 0.24); }
function snowman(g, x, y, s, fine) {
  for (const d of [-1, 1]) line(g, p => { p.moveTo(x + d * s * 0.6, y - s * 0.1); p.lineTo(x + d * s * 1.45, y - s * 0.55); p.lineTo(x + d * s * 1.55, y - s * 0.8); p.moveTo(x + d * s * 1.45, y - s * 0.55); p.lineTo(x + d * s * 1.7, y - s * 0.5); });
  fill(snow, g, x, y + s * 0.45, s); fill(snow, g, x, y - s * 0.95, s * 0.66);
  flat(violet, g, x - s * 0.42, y - s * 2.14, s * 0.84, s * 0.72, 10); flat(rose, g, x - s * 0.42, y - s * 1.68, s * 0.84, s * 0.2, 3); flat(violet, g, x - s * 0.68, y - s * 1.5, s * 1.36, s * 0.18, 10);
  dot(g, x - s * 0.24, y - s * 1.08, s * 0.08); dot(g, x + s * 0.24, y - s * 1.08, s * 0.08);
  sides(orange, g, x - s * 0.05, y - s * 0.98, x + s * 0.55, y - s * 0.83, x - s * 0.05, y - s * 0.74);
  line(g, p => p.arc(x, y - s * 0.82, s * 0.32, 0.6, Math.PI - 0.6));
  flat(red, g, x + s * 0.18, y - s * 0.46, s * 0.3, s * 0.82, 10); flat(red, g, x - s * 0.64, y - s * 0.52, s * 1.28, s * 0.26, 14);
  if (fine) for (const k of [-0.16, 0.06]) line(g, p => { p.moveTo(x + s * 0.18, y + k * s); p.lineTo(x + s * 0.48, y + k * s); });
  for (const k of fine ? [0.05, 0.4, 0.75] : [0.2, 0.65]) fill(blue, g, x - s * 0.16, y + k * s, s * 0.11);
}
function winter(g, rng, big, fine) {
  ground(grey, g, 760, 30);
  if (big) { snowman(g, 600, 560, 205, false); for (const x of [180, 1020]) { flake(g, x, 210, 140); pine(g, x, 720, 170); } return; }
  snowman(g, 600, 615, 165, fine);
  pine(g, 170, 750, 200); pine(g, 1040, 750, 220); if (fine) { pine(g, 350, 800, 100); pine(g, 870, 810, 90); }
  const flakes = [[150, 170, 80], [380, 290, 60], [820, 150, 75], [1050, 280, 55], ...(fine ? [[320, 100, 45], [930, 70, 40], [860, 370, 45], [140, 360, 40]] : [])];
  for (const [x, y, r] of flakes) flake(g, x + (rng() - 0.5) * 30, y, r);
}

// ---- outside and animals ----
function daisy(g, x, y, r, colour) { flat(forest, g, x - 11, y, 22, 800 - y, 4); leaf(green, g, x, Math.min(760, y + r * 2.4), r * 1.2, 1); bloom(g, x, y, r, colour, brown, 8); }
function ladybird(g, x, y, s) {
  fill(coal, g, x + s * 0.85, y, s * 0.45); fill(red, g, x, y, s, s * 0.82);
  line(g, p => { p.moveTo(x - s, y); p.lineTo(x + s * 0.7, y); });
  for (const [dx, dy] of [[-0.45, -0.38], [0.2, -0.42], [-0.45, 0.38], [0.2, 0.42]]) dot(g, x + dx * s, y + dy * s, s * 0.15);
}
function bee(g, x, y, s) {
  for (const d of [-0.35, 0.3]) fill(pale, g, x + d * s, y - s * 0.75, s * 0.36, s * 0.55, d);
  fill(sun, g, x, y, s, s * 0.66);
  for (const d of [-0.3, 0.25]) line(g, p => { p.moveTo(x + d * s, y - s * 0.62); p.quadraticCurveTo(x + (d + 0.18) * s, y, x + d * s, y + s * 0.62); });
  dot(g, x - s * 0.66, y - s * 0.1, s * 0.09); line(g, p => p.arc(x - s * 0.66, y + s * 0.12, s * 0.16, 0.3, 2));
}
function can(g, x, y, s, fine) {
  line(g, p => p.arc(x, y - s * 0.55, s * 0.62, Math.PI, 0));
  sides(teal, g, x + s * 0.6, y + s * 0.3, x + s * 1.35, y - s * 0.55, x + s * 1.5, y - s * 0.42, x + s * 0.62, y + s * 0.62);
  fill(aqua, g, x + s * 1.46, y - s * 0.52, s * 0.14, s * 0.3, -0.85);
  flat(teal, g, x - s * 0.75, y - s * 0.55, s * 1.5, s * 1.25, 26);
  bloom(g, x, y + s * 0.08, s * 0.36, sun, orange, 6);
  if (fine) for (const k of [-0.38, 0.52]) flat(aqua, g, x - s * 0.75, y + s * k, s * 1.5, s * 0.14, 3);
}
function garden(g, rng, big, fine) {
  sunny(g, 1050, 130, 70); cloud(g, 540, 130, 110);
  for (let x = 60; x < 1140; x += fine ? 90 : 135) sides(wood, g, x, 720, x, 470, x + (fine ? 30 : 46), 425, x + (fine ? 60 : 92), 470, x + (fine ? 60 : 92), 720);
  ground(grass, g, 720, 14);
  if (big) { daisy(g, 240, 390, 165, pink); daisy(g, 960, 420, 150, violet); can(g, 530, 660, 170, false); return; }
  daisy(g, 170, 360, 110, amber); daisy(g, 390, 480, 85, pink); daisy(g, 1040, 430, 105, violet);
  can(g, 640, 700, 125, fine);
  bee(g, 330, 180, 70); ladybird(g, 950, 820, 55);
  if (fine) { daisy(g, 870, 560, 62, rose); bee(g, 830, 300, 48); ladybird(g, 200, 830, 40); bloom(g, 480, 820, 46, blush); bloom(g, 760, 845, 40, lilac); }
}
// Legs behind, then tail and neck in one outline with the body, so the animal reads as one shape.
function stego(g, x, y, s, fine) {
  const X = k => x + k * s, Y = k => y + k * s;
  const n = fine ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), px = -0.62 + t * 1.18, py = -0.16 - Math.sin(t * Math.PI) * 0.34, r = (0.2 + Math.sin(t * Math.PI) * 0.12) * (fine ? 0.85 : 1);
    sides(i % 2 ? amber : orange, g, X(px - r * 0.8), Y(py + 0.08), X(px), Y(py - r * 1.25), X(px + r * 0.8), Y(py + 0.08));
  }
  for (const k of [-0.42, 0.36]) flat(forest, g, X(k), Y(0.2), s * 0.24, s * 0.55, s * 0.08);
  form(green, g, p => {
    p.moveTo(X(-1.45), Y(0.2)); p.bezierCurveTo(X(-1), Y(0.14), X(-0.8), Y(-0.45), X(-0.05), Y(-0.45));
    p.bezierCurveTo(X(0.55), Y(-0.45), X(0.72), Y(-0.1), X(0.85), Y(-0.06)); p.bezierCurveTo(X(1.02), Y(-0.42), X(1.55), Y(-0.34), X(1.52), Y(0.02));
    p.bezierCurveTo(X(1.5), Y(0.3), X(1.15), Y(0.24), X(0.96), Y(0.24)); p.bezierCurveTo(X(0.72), Y(0.55), X(0.2), Y(0.5), X(-0.25), Y(0.46));
    p.bezierCurveTo(X(-0.8), Y(0.4), X(-0.95), Y(0.24), X(-1.45), Y(0.2));
  });
  for (const k of [-0.18, 0.6]) flat(green, g, X(k), Y(0.3), s * 0.24, s * 0.5, s * 0.08);
  dot(g, X(1.22), Y(-0.1), s * 0.045); line(g, p => p.arc(X(1.26), Y(0.01), s * 0.13, 0.4, 1.9));
  if (fine) for (const [dx, dy, r] of [[-0.45, 0.02, 0.09], [-0.1, -0.16, 0.11], [0.26, 0.04, 0.1], [-0.12, 0.24, 0.08], [0.5, -0.1, 0.07]]) fill(lime, g, X(dx), Y(dy), r * s);
}
function eggBaby(g, x, y, s) {
  fill(lime, g, x, y - s * 0.35, s * 0.55); smile(g, x, y - s * 0.45, s * 0.55);
  form(cream, g, p => { p.moveTo(x - s * 0.72, y - s * 0.1); p.lineTo(x - s * 0.36, y + s * 0.16); p.lineTo(x, y - s * 0.14); p.lineTo(x + s * 0.36, y + s * 0.16); p.lineTo(x + s * 0.72, y - s * 0.1); p.bezierCurveTo(x + s * 0.8, y + s * 1.1, x - s * 0.8, y + s * 1.1, x - s * 0.72, y - s * 0.1); });
}
function palm(g, x, y, s) {
  form(brown, g, p => { p.moveTo(x - s * 0.22, y); p.quadraticCurveTo(x - s * 0.02, y - s, x + s * 0.12, y - s * 2); p.lineTo(x + s * 0.34, y - s * 2); p.quadraticCurveTo(x + s * 0.2, y - s, x + s * 0.24, y); });
  for (const [t, c] of [[-1.9, forest], [1.9, forest], [-0.9, green], [0.9, green], [0, forest]]) leaf(c, g, x + s * 0.23, y - s * 1.98, s * 0.95, t);
}
function dino(g, rng, big, fine) {
  sunny(g, big ? 160 : 400, 140, 72);
  if (big) { ground(sand, g, 760); stego(g, 570, 560, 350, false); cloud(g, 900, 150, 130); return; }
  sides(grey, g, 700, 640, 880, 260, 990, 260, 1170, 640);
  form(red, g, p => { p.moveTo(880, 260); p.quadraticCurveTo(875, 320, 910, 300); p.quadraticCurveTo(935, 360, 955, 300); p.quadraticCurveTo(995, 330, 990, 260); });
  for (const [x, y, r] of [[930, 195, 55], [1000, 130, 45], ...(fine ? [[880, 110, 34]] : [])]) fill(snow, g, x, y, r);
  ground(sand, g, 640, 20);
  palm(g, 110, 700, 180);
  stego(g, 560, 590, 225, fine);
  eggBaby(g, 1050, 700, 100);
  if (fine) { eggBaby(g, 890, 800, 58); palm(g, 370, 420, 85); cloud(g, 610, 130, 90); }
  for (const x of fine ? [90, 250, 430, 690] : [260, 680]) for (const t of [-0.7, 0, 0.7]) petal(green, g, x, 860, 75, 20, t);
}
function weed(g, x, y, h, colour, fat = 44) {
  form(colour, g, p => { p.moveTo(x - fat / 2, y); p.bezierCurveTo(x - fat * 1.6, y - h * 0.35, x + fat * 0.4, y - h * 0.65, x - fat * 0.2, y - h); p.bezierCurveTo(x + fat * 1.6, y - h * 0.65, x - fat * 0.4, y - h * 0.35, x + fat / 2, y); });
}
function octopus(g, x, y, s, fine) {
  for (const [a, b] of [[-1.35, -0.3], [-0.85, 0.35], [-0.3, -0.25], [0.3, 0.25], [0.85, -0.35], [1.35, 0.3]]) form(violet, g, p => {
    p.moveTo(x + a * s * 0.55 - s * 0.19, y + s * 0.2);
    p.quadraticCurveTo(x + a * s * 0.8 - s * 0.1, y + s * 0.9, x + (a + b) * s - s * 0.02, y + s * 1.3);
    p.quadraticCurveTo(x + (a + b) * s + s * 0.3, y + s * 1.3, x + a * s * 0.55 + s * 0.19, y + s * 0.2);
  });
  form(lilac, g, p => { p.moveTo(x - s, y + s * 0.4); p.bezierCurveTo(x - s * 1.25, y - s * 1.35, x + s * 1.25, y - s * 1.35, x + s, y + s * 0.4); p.quadraticCurveTo(x, y + s * 0.75, x - s, y + s * 0.4); });
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.34, y - s * 0.2, s * 0.22); dot(g, x + d * s * 0.34, y - s * 0.17, s * 0.1); fill(blush, g, x + d * s * 0.66, y + s * 0.12, s * 0.14, s * 0.09); }
  line(g, p => p.arc(x, y + s * 0.08, s * 0.22, 0.4, Math.PI - 0.4));
  if (fine) for (const [dx, dy] of [[-0.3, -0.65], [0.1, -0.75], [0.42, -0.55]]) fill(violet, g, x + dx * s, y + dy * s, s * 0.09);
}
function crab(g, x, y, s) {
  for (const d of [-1, 1]) {
    for (const k of [0.1, 0.4]) line(g, p => { p.moveTo(x + d * s * 0.7, y + k * s); p.lineTo(x + d * s * 1.15, y + (k + 0.1) * s); p.lineTo(x + d * s * 1.25, y + (k + 0.45) * s); });
    line(g, p => { p.moveTo(x + d * s * 0.6, y - s * 0.2); p.lineTo(x + d * s * 0.95, y - s * 0.7); });
    form(red, g, p => { p.moveTo(x + d * s * 1.02, y - s * 0.9); p.arc(x + d * s * 1.02, y - s * 0.9, s * 0.38, -Math.PI / 2 + d * 0.5, -Math.PI / 2 + d * 0.5 - 0.9 + TAU); });
  }
  fill(red, g, x, y, s * 0.88, s * 0.58); smile(g, x, y, s * 0.6);
}
function swimmer(g, x, y, s, colour, tail, d = 1) {
  sides(tail, g, x - d * s * 0.7, y, x - d * s * 1.4, y - s * 0.55, x - d * s * 1.2, y, x - d * s * 1.4, y + s * 0.55);
  form(tail, g, p => { p.moveTo(x - d * s * 0.3, y - s * 0.55); p.quadraticCurveTo(x, y - s * 1.1, x + d * s * 0.4, y - s * 0.5); });
  fill(colour, g, x, y, s * 0.95, s * 0.65);
  for (const k of [-0.42, 0.05]) line(g, p => { p.moveTo(x + d * k * s, y - s * 0.58); p.quadraticCurveTo(x + d * (k + 0.3) * s, y, x + d * k * s, y + s * 0.58); });
  dot(g, x + d * s * 0.55, y - s * 0.13, s * 0.1); line(g, p => p.arc(x + d * s * 0.62, y + s * 0.1, s * 0.18, 0.5, 2.2));
}
function sea(g, rng, big, fine) {
  ground(sand, g, 800, 24);
  const bubbles = (list) => { for (const [x, y, r] of list) fill(pale, g, x, y, r); };
  if (big) { weed(g, 130, 850, 470, green, 90); weed(g, 1070, 850, 420, forest, 90); octopus(g, 600, 390, 270, false); swimmer(g, 190, 180, 100, orange, amber); swimmer(g, 1010, 190, 100, rose, pink, -1); return; }
  for (const [x, h, c] of [[70, 420, green], [150, 280, forest], [1130, 390, forest], [1050, 250, green], ...(fine ? [[380, 190, green], [870, 230, forest]] : [])]) weed(g, x, 850, h, c, 52);
  octopus(g, 590, 370, 170, fine);
  swimmer(g, 220, 190, 90, orange, amber); swimmer(g, 960, 170, 100, teal, aqua, -1); swimmer(g, 250, 500, 70, sun, orange);
  crab(g, 920, 740, 95); star(orange, g, 300, 790, 75, 5, 0.5, 0.3);
  bubbles([[410, 130, 26], [460, 70, 18], [800, 330, 28], ...(fine ? [[850, 400, 18], [120, 340, 22], [1110, 320, 26], [770, 90, 20]] : [])]);
  if (fine) { swimmer(g, 990, 450, 56, rose, pink, -1); swimmer(g, 640, 110, 45, violet, lilac); fill(blush, g, 610, 830, 60, 36); for (const k of [-0.4, 0, 0.4]) line(g, p => { p.moveTo(610, 866); p.lineTo(610 + k * 120, 802); }); }
}
function rocket(g, x, y, s, fine) {
  form(orange, g, p => { p.moveTo(x - s * 0.34, y + s * 0.95); p.quadraticCurveTo(x - s * 0.5, y + s * 1.5, x, y + s * 1.95); p.quadraticCurveTo(x + s * 0.5, y + s * 1.5, x + s * 0.34, y + s * 0.95); });
  petal(sun, g, x, y + s * 0.95, s * 0.6, s * 0.2, Math.PI);
  for (const d of [-1, 1]) form(red, g, p => { p.moveTo(x + d * s * 0.5, y + s * 0.2); p.quadraticCurveTo(x + d * s * 1.1, y + s * 0.6, x + d * s * 0.95, y + s * 1.2); p.lineTo(x + d * s * 0.4, y + s * 0.85); });
  form(snow, g, p => { p.moveTo(x, y - s * 1.5); p.bezierCurveTo(x + s * 0.8, y - s * 0.8, x + s * 0.65, y + s * 0.4, x + s * 0.45, y + s); p.lineTo(x - s * 0.45, y + s); p.bezierCurveTo(x - s * 0.65, y + s * 0.4, x - s * 0.8, y - s * 0.8, x, y - s * 1.5); });
  form(red, g, p => { p.moveTo(x, y - s * 1.5); p.quadraticCurveTo(x + s * 0.34, y - s * 1.2, x + s * 0.45, y - s * 0.85); p.quadraticCurveTo(x, y - s * 0.72, x - s * 0.45, y - s * 0.85); p.quadraticCurveTo(x - s * 0.34, y - s * 1.2, x, y - s * 1.5); });
  fill(grey, g, x, y - s * 0.24, s * 0.4); fill(pale, g, x, y - s * 0.24, s * 0.28);
  flat(blue, g, x - s * 0.47, y + s * 0.55, s * 0.94, s * 0.24, 4);
  if (fine) for (const d of [-0.28, 0, 0.28]) dot(g, x + d * s, y + s * 0.34, s * 0.045);
}
function planet(g, x, y, r, colour, band) {
  const ringOf = () => { g.save(); g.translate(x, y); g.rotate(-0.3); tint(sun, () => shape(g, p => p.ellipse(0, 0, r * 1.75, r * 0.5, 0, 0, TAU))); g.restore(); };
  ringOf(); fill(colour, g, x, y, r);
  at(g, x, y, r, -0.3, () => { form(band, g, p => { p.ellipse(0, 0, r * 1.75, r * 0.5, 0, 0.05, Math.PI - 0.05); p.ellipse(0, 0, r * 1.35, r * 0.28, 0, Math.PI - 0.1, 0.1, true); }); });
}
function saucer(g, x, y, s) {
  form(aqua, g, p => { p.moveTo(x - s * 0.55, y); p.bezierCurveTo(x - s * 0.55, y - s, x + s * 0.55, y - s, x + s * 0.55, y); });
  fill(lime, g, x, y - s * 0.32, s * 0.25); smile(g, x, y - s * 0.34, s * 0.25);
  fill(violet, g, x, y + s * 0.08, s * 1.1, s * 0.34);
  for (const d of [-0.66, 0, 0.66]) fill(sun, g, x + d * s, y + s * 0.14, s * 0.11);
}
function space(g, rng, big, fine) {
  if (big) { rocket(g, 420, 380, 230, false); planet(g, 910, 250, 120, teal, aqua); star(sun, g, 900, 640, 140); star(sun, g, 140, 130, 90); return; }
  rocket(g, 310, 370, 190, fine);
  planet(g, 850, 230, 115, teal, aqua);
  saucer(g, 850, 560, 150);
  fill(grey, g, 570, 160, 75); for (const [dx, dy, r] of [[-25, -18, 20], [24, 10, 26], [-18, 34, 13]]) fill(snow, g, 570 + dx, 160 + dy, r);
  for (const [x, y, r] of [[100, 120, 55], [1090, 90, 45], [600, 420, 50], [1100, 760, 60], [90, 780, 50], ...(fine ? [[560, 760, 44], [760, 830, 34], [120, 440, 34], [1100, 400, 40], [420, 80, 30]] : [])]) star(sun, g, x + (rng() - 0.5) * 30, y, r);
  if (fine) { fill(red, g, 640, 610, 48); fill(rose, g, 624, 596, 14); saucer(g, 930, 790, 70); }
}

// ---- festivals and parties ----
function diya(g, x, y, s, fine) {
  petal(orange, g, x, y - s * 0.12, s * 1.15, s * 0.45, 0);
  petal(sun, g, x, y - s * 0.12, s * 0.66, s * 0.22, 0);
  form(wood, g, p => { p.moveTo(x - s, y - s * 0.12); p.quadraticCurveTo(x, y + s * 0.2, x + s, y - s * 0.12); p.bezierCurveTo(x + s * 0.75, y + s * 0.9, x - s * 0.75, y + s * 0.9, x - s, y - s * 0.12); });
  form(red, g, p => { p.moveTo(x - s * 0.84, y + s * 0.2); p.quadraticCurveTo(x, y + s * 0.5, x + s * 0.84, y + s * 0.2); p.quadraticCurveTo(x + s * 0.74, y + s * 0.42, x + s * 0.64, y + s * 0.48); p.quadraticCurveTo(x, y + s * 0.74, x - s * 0.64, y + s * 0.48); p.quadraticCurveTo(x - s * 0.74, y + s * 0.42, x - s * 0.84, y + s * 0.2); });
  if (fine) for (const d of [-0.4, 0, 0.4]) fill(sun, g, x + d * s, y + s * (0.47 - d * d * 0.3), s * 0.08);
}
// Rings of petals and drops, turned about the middle: rangoli and mandalas.
function flowerRings(g, x, y, R, n, bands, colours) {
  g.save(); g.translate(x, y);
  for (let k = 0; k < bands; k++) {
    const r = R * (1 - k / (bands + 0.35)), half = k % 2 ? 0.5 : 0, w = Math.min(r * 0.3, Math.PI * r / n * 0.9);
    for (let i = 0; i < n; i++) at(g, 0, 0, 1, (i + half) / n * TAU, () => petal(colours[(k * 2 + (i % 2)) % colours.length], g, 0, 0, r, w * 1.35, 0));
    fill(colours[(k * 2 + 4) % colours.length], g, 0, 0, r * 0.62);
  }
  fill(sun, g, 0, 0, R * 0.2); ring(g, n, () => dot(g, 0, -R * 0.12, R * 0.018));
  g.restore();
}
function diwali(g, rng, big, fine) {
  if (big) { flowerRings(g, 600, 300, 275, 8, 1, [rose, orange]); for (const x of [210, 600, 990]) diya(g, x, 710, 165, false); return; }
  flowerRings(g, 600, 420, fine ? 300 : 280, fine ? 12 : 8, fine ? 3 : 2, [rose, orange, teal, violet, amber, lime]);
  for (const [x, y] of [[155, 250], [1045, 250], [165, 730], [600, 800], [1035, 730]]) diya(g, x, y, y === 800 ? 88 : 105, fine);
  if (fine) for (const [x, y] of [[360, 800], [840, 800], [90, 470], [1110, 470]]) bloom(g, x, y, 56, orange, sun, 8);
  for (const [x, y] of [[330, 90], [870, 90]]) star(sun, g, x, y, 62, 8, 0.55);
}
function tree(g, x, y, s, rng, fine) {
  flat(brown, g, x - s * 0.16, y - s * 0.04, s * 0.32, s * 0.34, 4);
  const tiers = [[0, 1, -0.62], [-0.55, 0.82, -1.12], [-1.05, 0.62, -1.68]];
  for (const [base, w, tip] of tiers) form(forest, g, p => { p.moveTo(x, y + tip * s); p.quadraticCurveTo(x + w * s * 0.35, y + (base - 0.3) * s, x + w * s, y + base * s); p.quadraticCurveTo(x, y + (base + 0.16) * s, x - w * s, y + base * s); p.quadraticCurveTo(x - w * s * 0.35, y + (base - 0.3) * s, x, y + tip * s); });
  const balls = [[-0.5, -0.14], [0.08, -0.1], [0.56, -0.14], [-0.28, -0.63], [0.3, -0.66], [0, -1.18], ...(fine ? [[-0.22, -0.34], [0.34, -0.36], [0.02, -0.82], [-0.2, -1.36], [0.2, -1.38]] : [])];
  balls.forEach(([dx, dy], i) => fill([red, sun, blue, violet, orange][i % 5], g, x + dx * s, y + dy * s, s * (fine ? 0.09 : 0.11)));
  star(sun, g, x, y - s * 1.76, s * 0.24);
}
function christmas(g, rng, big, fine) {
  ground(wood, g, 790, 10);
  if (big) { tree(g, 600, 720, 320, rng, false); present(g, 170, 840, 200, 180, red, sun); present(g, 1030, 840, 200, 180, blue, rose); return; }
  tree(g, 600, 730, 310, rng, fine);
  present(g, 210, 830, 180, 140, red, sun); present(g, 380, 860, 110, 90, violet, lime); present(g, 950, 840, 200, 120, blue, rose);
  for (const [x, y, c] of [[190, 330, red], [1010, 330, teal]]) { line(g, p => { p.moveTo(x, 24); p.lineTo(x, y - 110); }); flat(sun, g, x - 26, y - 110, 52, 34, 6); fill(c, g, x, y, 80); form(snow, g, p => { p.moveTo(x - 78, y - 12); p.quadraticCurveTo(x, y + 12, x + 78, y - 12); p.lineTo(x + 78, y + 18); p.quadraticCurveTo(x, y + 44, x - 78, y + 18); }); }
  if (fine) for (const [x, y, r] of [[90, 130, 45], [350, 180, 36], [850, 170, 36], [1110, 140, 45], [120, 540, 40], [1080, 540, 40]]) star(pale, g, x, y, r, 8, 0.42);
}
function egg(g, x, y, s, kind, a, b, fine) {
  const edge = p => { p.moveTo(x, y - s * 1.25); p.bezierCurveTo(x + s * 0.7, y - s * 1.25, x + s * 1.05, y - s * 0.2, x + s, y + s * 0.2); p.bezierCurveTo(x + s * 0.95, y + s * 1.2, x - s * 0.95, y + s * 1.2, x - s, y + s * 0.2); p.bezierCurveTo(x - s * 1.05, y - s * 0.2, x - s * 0.7, y - s * 1.25, x, y - s * 1.25); };
  form(a, g, edge);
  g.save(); g.beginPath(); edge(g); g.clip();
  if (kind === 0) form(b, g, p => { for (let i = 0; i <= 6; i++) p.lineTo(x - s * 1.2 + i * s * 0.4, y - s * (i % 2 ? 0.45 : 0.1)); for (let i = 6; i >= 0; i--) p.lineTo(x - s * 1.2 + i * s * 0.4, y + s * (i % 2 ? 0.1 : 0.45)); });
  else if (kind === 1) for (const k of [-0.55, 0.4]) flat(b, g, x - s * 1.3, y + k * s, s * 2.6, s * 0.32, 2);
  else for (const [dx, dy] of [[-0.45, -0.3], [0.4, -0.45], [0, 0.15], [-0.55, 0.55], [0.55, 0.4]]) fill(b, g, x + dx * s, y + dy * s, s * 0.22);
  if (fine) for (const k of [-0.82, 0.78]) line(g, p => { p.moveTo(x - s, y + k * s); for (let i = 1; i <= 8; i++) p.quadraticCurveTo(x - s + (i - 0.5) * s / 4, y + (k - 0.16) * s, x - s + i * s / 4, y + k * s); });
  g.restore(); line(g, edge);
}
function bunny(g, x, y, s) {
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.34, y - s * 1.25, s * 0.26, s * 0.75, d * 0.16); fill(blush, g, x + d * s * 0.34, y - s * 1.25, s * 0.12, s * 0.52, d * 0.16); }
  fill(snow, g, x, y, s * 0.82, s * 0.72);
  dot(g, x - s * 0.3, y - s * 0.14, s * 0.09); dot(g, x + s * 0.3, y - s * 0.14, s * 0.09); fill(rose, g, x, y + s * 0.1, s * 0.13, s * 0.1);
  for (const d of [-1, 1]) line(g, p => { p.moveTo(x, y + s * 0.2); p.quadraticCurveTo(x + d * s * 0.12, y + s * 0.42, x + d * s * 0.3, y + s * 0.28); });
}
function easter(g, rng, big, fine) {
  if (big) { ground(grass, g, 720); [[230, 0, rose, sun], [600, 1, teal, sun], [970, 2, violet, lime]].forEach(([x, k, a, b]) => egg(g, x, 560, 165, k, a, b, false)); sunny(g, 600, 150, 80); return; }
  sunny(g, 1060, 130, 65); cloud(g, 170, 130, 100);
  ground(grass, g, 690);
  bunny(g, 260, 480, 125);
  line(g, p => p.arc(740, 520, 250, Math.PI, 0)); line(g, p => p.arc(740, 520, 216, Math.PI, 0));
  [[610, 490, 0, rose, sun], [740, 455, 1, teal, lime], [870, 490, 2, violet, pale]].forEach(([x, y, k, a, b]) => egg(g, x, y, 82, k, a, b, fine));
  form(wood, g, p => { p.moveTo(470, 520); p.lineTo(1010, 520); p.quadraticCurveTo(970, 790, 880, 790); p.lineTo(600, 790); p.quadraticCurveTo(510, 790, 470, 520); });
  for (const k of fine ? [580, 650, 720] : [620]) line(g, p => { p.moveTo(470 + (k - 520) * 0.3, k); p.lineTo(1010 - (k - 520) * 0.3, k); });
  if (fine) for (let x = 560; x <= 930; x += 92) line(g, p => { p.moveTo(x, 540); p.lineTo(x + (740 - x) * 0.14, 790); });
  flat(brown, g, 450, 505, 580, 46, 22);
  egg(g, 130, 760, 66, 1, orange, sun, fine); egg(g, 1100, 770, 60, 2, blue, snow, fine);
  for (const [x, c] of fine ? [[300, pink], [420, lilac], [990, amber], [220, sun]] : [[340, pink], [990, amber]]) bloom(g, x, 830, 44, c);
}
function moonAndStar(g, x, y, s) {
  form(sun, g, p => { p.arc(x, y, s, 0.55, TAU - 0.95); p.bezierCurveTo(x - s * 0.55, y - s * 0.6, x - s * 0.5, y + s * 0.75, x + Math.cos(0.55) * s, y + Math.sin(0.55) * s); });
  star(sun, g, x + s * 0.55, y - s * 0.1, s * 0.34);
}
function fanoos(g, x, top, s, glass, cap, fine) {
  line(g, p => { p.moveTo(x, 24); p.lineTo(x, top); });
  fill(cap, g, x, top + s * 0.12, s * 0.14);
  form(cap, g, p => { p.moveTo(x - s * 0.55, top + s * 0.75); p.quadraticCurveTo(x - s * 0.45, top + s * 0.2, x, top + s * 0.2); p.quadraticCurveTo(x + s * 0.45, top + s * 0.2, x + s * 0.55, top + s * 0.75); });
  form(glass, g, p => { p.moveTo(x - s * 0.55, top + s * 0.75); p.lineTo(x + s * 0.55, top + s * 0.75); p.lineTo(x + s * 0.72, top + s * 1.35); p.lineTo(x + s * 0.45, top + s * 2.05); p.lineTo(x - s * 0.45, top + s * 2.05); p.lineTo(x - s * 0.72, top + s * 1.35); });
  form(sun, g, p => { p.moveTo(x - s * 0.24, top + s * 1.9); p.lineTo(x - s * 0.24, top + s * 1.15); p.quadraticCurveTo(x, top + s * 0.78, x + s * 0.24, top + s * 1.15); p.lineTo(x + s * 0.24, top + s * 1.9); });
  if (fine) { for (const d of [-1, 1]) line(g, p => { p.moveTo(x + d * s * 0.24, top + s * 1.35); p.lineTo(x + d * s * 0.72, top + s * 1.35); }); fill(rose, g, x, top + s * 1.45, s * 0.12); }
  flat(cap, g, x - s * 0.55, top + s * 2.05, s * 1.1, s * 0.22, 4);
  sides(cap, g, x - s * 0.34, top + s * 2.27, x + s * 0.34, top + s * 2.27, x, top + s * 2.6);
}
function eid(g, rng, big, fine) {
  if (big) { moonAndStar(g, 600, 420, 250); fanoos(g, 170, 130, 150, teal, amber, false); fanoos(g, 1030, 130, 150, violet, amber, false); return; }
  moonAndStar(g, 600, 260, 165);
  fanoos(g, 150, 220, 120, teal, amber, fine); fanoos(g, 1050, 220, 120, violet, amber, fine); fanoos(g, 370, 440, 92, rose, orange, fine); fanoos(g, 830, 440, 92, blue, orange, fine);
  for (const [x, y, r] of [[265, 100, 52], [935, 100, 52], [600, 620, 62], ...(fine ? [[75, 75, 44], [1125, 75, 44], [110, 750, 48], [1090, 750, 48], [480, 545, 42], [720, 545, 42]] : [])]) star(sun, g, x, y, r, 8, 0.55);
  // a low table with a dish of dates
  flat(wood, g, 380, 800, 440, 44, 16);
  for (const [x, y] of [[520, 735], [600, 722], [680, 735], [560, 752], [640, 752]]) fill(brown, g, x, y, 44, 28, (x - 600) / 300);
  form(teal, g, p => { p.moveTo(440, 748); p.lineTo(760, 748); p.quadraticCurveTo(700, 816, 600, 816); p.quadraticCurveTo(500, 816, 440, 748); });
}
function redLantern(g, x, top, s, fine) {
  line(g, p => { p.moveTo(x, 24); p.lineTo(x, top); });
  flat(sun, g, x - s * 0.42, top, s * 0.84, s * 0.28, 6);
  fill(red, g, x, top + s * 1.05, s, s * 0.82);
  for (const k of fine ? [0.68, 0.34] : [0.48]) line(g, p => p.ellipse(x, top + s * 1.05, s * k, s * 0.82, 0, 0, TAU));
  flat(sun, g, x - s * 0.42, top + s * 1.82, s * 0.84, s * 0.28, 6);
  for (const d of [-0.24, 0, 0.24]) flat(amber, g, x + d * s - s * 0.08, top + s * 2.1, s * 0.16, s * 0.6, 4);
}
function koi(g, x, y, s, turn, a, b) {
  at(g, x, y, 1, turn, () => {
    for (const d of [-1, 1]) petal(b, g, -s * 0.8, 0, s * 0.8, s * 0.3, -Math.PI / 2 + d * 0.55);
    for (const d of [-1, 1]) petal(b, g, s * 0.2, d * s * 0.28, s * 0.6, s * 0.2, d > 0 ? -Math.PI * 0.75 : -Math.PI * 0.25);
    fill(a, g, 0, 0, s, s * 0.45); line(g, p => p.arc(s * 0.2, 0, s * 0.5, -0.8, 0.8));
    for (const [dx, r] of [[-0.45, 0.16], [-0.08, 0.2]]) fill(snow, g, dx * s, -s * 0.08, r * s, r * s * 0.7);
    dot(g, s * 0.66, -s * 0.12, s * 0.06);
  });
}
function lunar(g, rng, big, fine) {
  if (big) { redLantern(g, 300, 120, 210, false); redLantern(g, 900, 120, 210, false); for (const x of [170, 600, 1030]) bloom(g, x, 750, 110, pink); return; }
  redLantern(g, 170, 80, 125, fine); redLantern(g, 440, 160, 100, fine); redLantern(g, 1045, 55, 110, fine);
  // a blossom branch
  form(brown, g, p => { p.moveTo(1180, 440); p.quadraticCurveTo(940, 500, 780, 420); p.quadraticCurveTo(700, 380, 610, 260); p.quadraticCurveTo(720, 350, 790, 370); p.quadraticCurveTo(940, 440, 1180, 380); });
  for (const [x, y, r] of [[620, 260, 78], [760, 370, 74], [885, 490, 80], [1000, 405, 70], [1105, 480, 76], ...(fine ? [[730, 200, 58], [880, 300, 58], [710, 500, 58], [1110, 340, 56]] : [])]) bloom(g, x, y, r, pink, sun, 5, rng());
  form(aqua, g, p => p.ellipse(560, 740, 500, 135, 0, 0, TAU));
  koi(g, 380, 730, 130, -0.15, orange, amber); koi(g, 760, 750, 130, Math.PI + 0.12, red, orange);
  if (fine) { koi(g, 570, 670, 60, 0.3, sun, orange); for (const [x, y] of [[190, 760], [950, 760], [570, 830]]) fill(green, g, x, y, 50, 24); }
}
function splash(g, x, y, r, colour, turn = 0) {
  form(colour, g, p => {
    const n = 9, at_ = i => turn + i / n * TAU;
    p.moveTo(x + Math.cos(at_(0)) * r * 0.62, y + Math.sin(at_(0)) * r * 0.62);
    for (let i = 0; i < n; i++) { const far = r * (i % 2 ? 1.05 : 1.45), m = turn + (i + 0.5) / n * TAU; p.quadraticCurveTo(x + Math.cos(m) * far, y + Math.sin(m) * far, x + Math.cos(at_(i + 1)) * r * 0.62, y + Math.sin(at_(i + 1)) * r * 0.62); }
  });
}
function powder(g, x, y, s, colour) {
  form(colour, g, p => { p.moveTo(x - s * 0.85, y); p.quadraticCurveTo(x - s * 0.2, y - s * 1.5, x, y - s * 1.1); p.quadraticCurveTo(x + s * 0.2, y - s * 1.5, x + s * 0.85, y); });
  form(wood, g, p => { p.moveTo(x - s, y - s * 0.06); p.quadraticCurveTo(x, y + s * 0.14, x + s, y - s * 0.06); p.bezierCurveTo(x + s * 0.8, y + s * 0.9, x - s * 0.8, y + s * 0.9, x - s, y - s * 0.06); });
}
function pichkari(g, x, y, s, turn) {
  at(g, x, y, s, turn, r => {
    flat(blue, g, -r * 1.3, -r * 0.09, r * 0.6, r * 0.18, 4); flat(sun, g, -r * 1.45, -r * 0.34, r * 0.22, r * 0.68, 10);
    flat(teal, g, -r * 0.75, -r * 0.3, r * 1.35, r * 0.6, 16); for (const k of [-0.55, 0.3]) flat(rose, g, r * k, -r * 0.34, r * 0.18, r * 0.68, 4);
    sides(sun, g, r * 0.6, -r * 0.2, r * 1.05, -r * 0.08, r * 1.05, r * 0.08, r * 0.6, r * 0.2);
  });
}
function holi(g, rng, big, fine) {
  splash(g, 190, 200, big ? 130 : 105, rose, rng()); splash(g, 1010, 210, big ? 130 : 105, violet, rng());
  if (big) { [[220, pink], [600, sun], [980, teal]].forEach(([x, c]) => powder(g, x, 650, 175, c)); splash(g, 600, 230, 150, lime, rng()); return; }
  splash(g, 600, 140, 85, sun, rng());
  pichkari(g, 420, 420, 190, -0.35);
  for (const [x, y, r] of [[690, 330, 45], [770, 300, 32], [760, 390, 28]]) splash(g, x, y, r, lime, rng());
  [[160, rose], [380, sun], [600, teal], [820, violet], [1040, orange]].forEach(([x, c]) => powder(g, x, 700, 100, c));
  balloon(g, 900, 420, 80, blue); balloon(g, 1090, 450, 70, green);
  if (fine) { splash(g, 140, 450, 55, teal, rng()); splash(g, 600, 500, 50, orange, rng()); splash(g, 850, 100, 40, blue, rng()); splash(g, 370, 130, 40, pink, rng()); for (let x = 270; x < 1000; x += 220) splash(g, x, 830, 24, [rose, teal, sun, violet][(x - 270) / 220]); }
}
function cake(g, x, y, s, rng, fine) {
  fill(grey, g, x, y, s * 1.5, s * 0.22);
  flat(pink, g, x - s * 1.15, y - s * 0.85, s * 2.3, s * 0.85, 20);
  form(cream, g, p => { p.moveTo(x - s * 1.15, y - s * 0.85); p.lineTo(x + s * 1.15, y - s * 0.85); p.lineTo(x + s * 1.15, y - s * 0.6); for (let i = 5; i > 0; i--) p.quadraticCurveTo(x - s * 1.15 + (i - 0.5) * s * 0.46, y - s * 0.3, x - s * 1.15 + (i - 1) * s * 0.46, y - s * 0.6); });
  flat(lilac, g, x - s * 0.78, y - s * 1.5, s * 1.56, s * 0.65, 16);
  const n = fine ? 5 : 3;
  for (let i = 0; i < n; i++) { const cx = x - s * 0.55 + i * s * 1.1 / (n - 1); flat([blue, teal, rose][i % 3], g, cx - s * 0.08, y - s * 1.98, s * 0.16, s * 0.48, 4); petal(orange, g, cx, y - s * 2.02, s * 0.36, s * 0.14, 0); }
  for (let i = -2; i <= 2; i++) fill(i % 2 ? sun : red, g, x + i * s * 0.44, y - s * 0.19, s * 0.11);
  if (fine) for (let i = -1; i <= 1; i++) bloom(g, x + i * s * 0.45, y - s * 1.17, s * 0.19, sun, orange);
}
function birthday(g, rng, big, fine) {
  if (big) { cake(g, 600, 780, 280, rng, false); balloon(g, 130, 220, 130, red); balloon(g, 1070, 220, 130, blue); return; }
  const n = fine ? 9 : 6, step = 1140 / n;
  line(g, p => { p.moveTo(30, 40); p.quadraticCurveTo(600, 130, 1170, 40); });
  for (let i = 0; i < n; i++) { const t = (30 + step * (i + 0.5) - 30) / 1140, y = 40 + 180 * t * (1 - t); sides(BRIGHT[i % 6], g, 30 + t * 1140 - step * 0.36, y - 2, 30 + t * 1140 + step * 0.36, y + 2, 30 + t * 1140, y + step * 0.6); }
  cake(g, 600, 740, 200, rng, fine);
  balloon(g, 130, 300, 100, red); balloon(g, 290, 250, 85, sun); balloon(g, 1070, 300, 100, blue); balloon(g, 910, 250, 85, green);
  present(g, 160, 850, 170, 140, violet, sun); present(g, 1040, 850, 170, 140, teal, rose);
  if (fine) for (const [x, y] of [[90, 620], [1110, 620], [430, 840], [780, 840], [250, 640], [950, 640]]) star(sun, g, x, y, 30);
}

// ---- calm patterns ----
function mandala(g, rng, big, fine) {
  const n = fine ? 16 : int(rng, 10, 12), warm = [violet, lilac, teal, aqua, rose, blush, amber, sun];
  const turn = int(rng, 0, 3) * 2, colours = warm.map((_, i) => warm[(i + turn) % 8]);
  g.save(); g.translate(W / 2, H / 2);
  ring(g, n * 2, () => fill(colours[1], g, 0, -398, Math.PI * 398 / (n * 2) * 0.82));
  fill(colours[3], g, 0, 0, 366);
  ring(g, n, () => petal(colours[2], g, 0, -228, 138, Math.PI * 290 / n * 0.95, 0));
  if (fine) ring(g, n, () => { petal(colours[5], g, 0, -250, 88, Math.PI * 290 / n * 0.46, 0); at(g, 0, 0, 1, Math.PI / n, () => fill(colours[7], g, 0, -322, 24)); });
  fill(colours[7], g, 0, 0, 244); if (fine) fill(colours[5], g, 0, 0, 220);
  g.restore();
  flowerRings(g, W / 2, H / 2, fine ? 200 : 215, n / 2 | 0, fine ? 3 : 2, colours);
}
// Overlapping half rounds, row on row, like calm water.
function waves(g, rng, big, fine) {
  const r = fine ? 120 : 160, tones = [[navy, blue, pale], [teal, aqua, snow], [violet, lilac, cream]][int(rng, 0, 2)];
  g.save(); g.beginPath(); g.rect(30, 30, W - 60, H - 60); g.clip();
  for (let row = 0, y = 30 + r; y < H + r; row++, y += r * 0.66) for (let x = 30 + (row % 2) * r; x < W + r; x += r * 2) {
    for (const [k, c] of (fine ? [[1, 0], [0.7, 2], [0.4, 1]] : [[1, 0], [0.55, 2]])) form(tones[c], g, p => { p.arc(x, y, r * k, Math.PI, 0); p.lineTo(x + r * k, y + r * 0.34); p.lineTo(x - r * k, y + r * 0.34); });
  }
  g.restore(); line(g, p => p.rect(30, 30, W - 60, H - 60));
}
// A quilt of square tiles, each with a round flower or a four-point star.
function quilt(g, rng, big, fine) {
  const cols = fine ? 6 : 4, rows = fine ? 4 : 3, s = Math.min(1140 / cols, 840 / rows), left = (W - s * cols) / 2, top = (H - s * rows) / 2, shift = int(rng, 0, 1);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = left + s * (i + 0.5), y = top + s * (j + 0.5), odd = (i + j + shift) % 2, h = s / 2;
    flat(odd ? cream : pale, g, x - h, y - h, s, s, 4);
    if (odd) { for (let k = 0; k < 4; k++) petal(k % 2 ? rose : pink, g, x, y, h * 0.9, h * 0.34, k * TAU / 4 + TAU / 8); if (fine) for (let k = 0; k < 4; k++) petal(lime, g, x, y, h * 0.66, h * 0.2, k * TAU / 4); fill(sun, g, x, y, h * 0.24); }
    else { sides(teal, g, x, y - h, x + h * 0.3, y - h * 0.3, x + h, y, x + h * 0.3, y + h * 0.3, x, y + h, x - h * 0.3, y + h * 0.3, x - h, y, x - h * 0.3, y - h * 0.3); fill(amber, g, x, y, h * 0.34); if (fine) fill(violet, g, x, y, h * 0.16); }
  }
}

// `themes` puts a page on the picker's shelves; `behind` colours the paper in the example.
// `when` in `more` names the times of year it belongs to, as calendar.js knows them.
export const page = (id, title, say, themes, behind, draw, more) => ({ id, title, say, themes, behind, draw, set: themes[0], plate: true, ...more });
// The shapes the pages for each time of year share.
export { poly, fill, flat, sides, form, smile, star, petal, bloom, leaf, ground, cloud, sunny, slice, ball, balloon, present,
  tulip, chick, daisy, ladybird, bee, pine, flake, snowman, oak, acorn, hedgehog, mushroom, palm, crab, bunny, egg, diya, flowerRings, moonAndStar, redLantern, cake };
export const SEASONS = [
  page('spring', 'Spring', 'Spring is here!', ['seasons', 'nature'], sky, spring, { when: ['spring'] }),
  page('summer', 'Summer by the Sea', 'Off to the sea!', ['seasons'], sky, summer, { when: ['summer'] }),
  page('autumn', 'Autumn', 'Falling leaves!', ['seasons', 'nature', 'animals'], sky, autumn, { when: ['autumn'] }),
  page('winter', 'Winter', 'A snowman!', ['seasons'], '#b9c8f0', winter, { when: ['winter'] }),
  page('garden', 'In the Garden', 'In the garden!', ['nature'], sky, garden, { when: ['spring', 'summer'] }),
  page('dino', 'Dinosaurs', 'A dinosaur!', ['animals'], sky, dino),
  page('sealife', 'Under the Sea', 'Under the sea!', ['animals', 'nature'], aqua, sea, { when: ['summer'] }),
  page('space', 'Out in Space', 'Blast off!', ['vehicles', 'nature'], night, space),
  page('diwali', 'Diwali Lamps', 'Diwali lamps and rangoli.', ['festivals'], dusk, diwali),
  page('christmas', 'Christmas Tree', 'A Christmas tree!', ['festivals'], '#cfe0ff', christmas, { when: ['christmas'] }),
  page('easter', 'Easter Eggs', 'Easter eggs!', ['festivals'], sky, easter),
  page('eid', 'Eid Lanterns', 'Eid lanterns and the moon.', ['festivals'], dusk, eid),
  page('lunar', 'Lunar New Year', 'Lanterns for Lunar New Year.', ['festivals'], cream, lunar, { when: ['lunar'] }),
  page('holi', 'Holi', 'Holi colours!', ['festivals'], cream, holi),
  page('birthday', 'Birthday Party', 'A birthday party!', ['festivals'], cream, birthday),
  page('mandala', 'Flower Mandala', 'Round and round.', ['patterns'], cream, mandala, { from: 'B' }),
  page('waves', 'Quiet Waves', 'Quiet waves.', ['patterns'], cream, waves, { from: 'C' }),
  page('quilt', 'Patchwork', 'A patchwork.', ['patterns'], cream, quilt, { from: 'C' }),
];
