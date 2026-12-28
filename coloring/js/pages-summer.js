// Pages for summer.
import { int } from '../../js/engine/random.js';
import { H, TAU, W, at, dot, line } from './pen.js';
import { page, fill, flat, sides, form, smile, star, petal, bloom, leaf, ground, cloud, sunny, slice, ball,
  daisy, bee, pine, palm, crab, flowerRings } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86';
const sky = '#d9efff', dusk = '#9a93cf', night = '#6f76b5';
const MIX = [rose, sun, teal, violet, orange, blue];

// ---- shared shapes ----
// A band of water or land with a wavy top, down to `foot`.
const swell = (colour, g, y, foot, n = 6, rise = 34) => form(colour, g, p => {
  const step = (W - 48) / n;
  p.moveTo(24, y);
  for (let i = 0; i < n; i++) p.quadraticCurveTo(24 + (i + 0.5) * step, y - rise, 24 + (i + 1) * step, y);
  p.lineTo(W - 24, foot); p.lineTo(24, foot);
});
// A rounded tree crown of bumps, on a trunk that reaches `foot`.
function tree(g, x, y, r, foot, colour = green) {
  form(brown, g, p => { p.moveTo(x - r * 0.3, foot); p.quadraticCurveTo(x - r * 0.12, (foot + y) / 2, x - r * 0.16, y); p.lineTo(x + r * 0.16, y); p.quadraticCurveTo(x + r * 0.12, (foot + y) / 2, x + r * 0.3, foot); });
  form(colour, g, p => {
    const n = 9;
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, m = a - TAU / n / 2; if (!i) p.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85); else p.quadraticCurveTo(x + Math.cos(m) * r * 1.28, y + Math.sin(m) * r * 1.1, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85); }
  });
}
const tri = (colour, g, x, y, w, h) => sides(colour, g, x - w / 2, y, x + w / 2, y, x, y + h);
function bunting(g, y, n, dip = 60) {
  line(g, p => { p.moveTo(30, y); p.quadraticCurveTo(W / 2, y + dip * 2, W - 30, y); });
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; tri(MIX[i % 6], g, 30 + t * 1140, y + 4 * dip * t * (1 - t), 1140 / n * 0.7, 1140 / n * 0.6); }
}
// A striped shade with a scalloped hem.
function awning(g, x, y, w, h, n, a, b) {
  const step = w / n;
  for (let i = 0; i < n; i++) form(i % 2 ? b : a, g, p => {
    const l = x + i * step;
    p.moveTo(l + step * 0.12, y); p.lineTo(l + step * 1.0 - step * 0.12 * (i === n - 1), y); p.lineTo(l + step, y + h);
    p.quadraticCurveTo(l + step / 2, y + h + step * 0.7, l, y + h);
  });
}
function lolly(g, x, y, s, colour) {
  flat(wood, g, x - s * 0.16, y + s * 0.7, s * 0.32, s * 0.8, s * 0.14);
  form(colour, g, p => { p.moveTo(x - s * 0.6, y + s * 0.8); p.lineTo(x - s * 0.6, y - s * 0.4); p.bezierCurveTo(x - s * 0.6, y - s * 1.2, x + s * 0.6, y - s * 1.2, x + s * 0.6, y - s * 0.4); p.lineTo(x + s * 0.6, y + s * 0.8); });
}
function cone(g, x, y, s, a, b) {
  sides(wood, g, x - s * 0.62, y, x + s * 0.62, y, x, y + s * 1.6);
  line(g, p => { p.moveTo(x - s * 0.4, y + s * 0.55); p.lineTo(x + s * 0.2, y + s * 1.1); p.moveTo(x + s * 0.4, y + s * 0.55); p.lineTo(x - s * 0.2, y + s * 1.1); });
  fill(b, g, x, y - s * 0.72, s * 0.54);
  fill(a, g, x, y - s * 0.14, s * 0.72, s * 0.48);
  fill(red, g, x, y - s * 1.26, s * 0.18);
}
function wheel(g, x, y, r) { fill(coal, g, x, y, r); fill(grey, g, x, y, r * 0.55); fill(snow, g, x, y, r * 0.2); }
function shell(g, x, y, s, colour) {
  form(colour, g, p => { p.moveTo(x - s * 0.3, y + s * 0.6); p.bezierCurveTo(x - s * 1.5, y - s * 0.6, x - s * 0.4, y - s, x, y - s * 0.85); p.bezierCurveTo(x + s * 0.4, y - s, x + s * 1.5, y - s * 0.6, x + s * 0.3, y + s * 0.6); });
  for (const d of [-0.55, 0, 0.55]) line(g, p => { p.moveTo(x, y + s * 0.6); p.lineTo(x + d * s, y - s * 0.55); });
}
// A small fish facing `d`.
function fishy(g, x, y, s, colour, d = 1) {
  sides(colour, g, x - d * s * 0.7, y, x - d * s * 1.5, y - s * 0.6, x - d * s * 1.5, y + s * 0.6);
  fill(colour, g, x, y, s, s * 0.6); dot(g, x + d * s * 0.5, y - s * 0.12, s * 0.1);
}
function butterfly(g, x, y, s, a, b) {
  for (const d of [-1, 1]) { fill(a, g, x + d * s * 0.58, y - s * 0.3, s * 0.56, s * 0.7, d * 0.55); fill(b, g, x + d * s * 0.46, y + s * 0.56, s * 0.4, s * 0.44, d * -0.5); fill(sun, g, x + d * s * 0.6, y - s * 0.36, s * 0.2); }
  fill(brown, g, x, y, s * 0.18, s * 0.9);
  for (const d of [-1, 1]) line(g, p => { p.moveTo(x, y - s * 0.85); p.quadraticCurveTo(x + d * s * 0.1, y - s * 1.3, x + d * s * 0.4, y - s * 1.35); });
}
function house(g, x, y, s, wall, roof) {
  flat(wall, g, x - s, y - s * 1.3, s * 2, s * 1.3, 4);
  sides(roof, g, x - s * 1.25, y - s * 1.25, x, y - s * 2.3, x + s * 1.25, y - s * 1.25);
  flat(brown, g, x - s * 0.25, y - s * 0.7, s * 0.5, s * 0.7, 6);
  for (const d of [-1, 1]) flat(pale, g, x + d * s * 0.62 - s * 0.2, y - s * 1.05, s * 0.4, s * 0.4, 4);
}
function duck(g, x, y, s) {
  form(sun, g, p => { p.moveTo(x - s * 1.25, y - s * 0.5); p.quadraticCurveTo(x - s * 0.6, y - s * 0.1, x - s * 0.2, y - s * 0.25); p.bezierCurveTo(x + s * 1.3, y - s * 0.5, x + s * 1.3, y + s * 0.8, x, y + s * 0.8); p.bezierCurveTo(x - s * 1.1, y + s * 0.8, x - s * 1.35, y + s * 0.1, x - s * 1.25, y - s * 0.5); });
  fill(sun, g, x + s * 0.55, y - s * 0.75, s * 0.62);
  form(orange, g, p => { p.moveTo(x + s * 1.08, y - s * 0.9); p.quadraticCurveTo(x + s * 1.75, y - s * 0.72, x + s * 1.62, y - s * 0.5); p.quadraticCurveTo(x + s * 1.3, y - s * 0.4, x + s * 1.06, y - s * 0.55); });
  dot(g, x + s * 0.72, y - s * 0.95, s * 0.09);
  form(amber, g, p => { p.moveTo(x - s * 0.55, y + s * 0.05); p.bezierCurveTo(x, y - s * 0.3, x + s * 0.6, y, x + s * 0.3, y + s * 0.35); p.quadraticCurveTo(x - s * 0.2, y + s * 0.55, x - s * 0.55, y + s * 0.05); });
}
function lemon(g, x, y, s, turn = 0) {
  at(g, x, y, s, turn, r => form(sun, g, p => { p.moveTo(-r * 1.2, 0); p.quadraticCurveTo(-r * 0.9, -r, 0, -r * 0.82); p.quadraticCurveTo(r * 0.9, -r, r * 1.2, 0); p.quadraticCurveTo(r * 0.9, r, 0, r * 0.82); p.quadraticCurveTo(-r * 0.9, r, -r * 1.2, 0); }));
}
function melon(g, x, y, r, seeds = true) {
  const half = (colour, k) => form(colour, g, p => p.arc(x, y, r * k, 0, Math.PI));
  half(forest, 1); half(cream, 0.86); half(red, 0.74);
  if (seeds) for (const [dx, dy] of [[-0.42, 0.18], [-0.15, 0.4], [0.18, 0.2], [0.44, 0.34], [0, 0.14]]) dot(g, x + dx * r, y + dy * r, r * 0.04);
}
const flower = (g, x, y, r, colour) => bloom(g, x, y, r, colour, sun, 6);
// Marigolds strung along a sagging cord.

// ---- summer days ----
function icecreamvan(g, rng, big, fine) {
  const c = int(rng, 0, 2), body = [pink, aqua, lilac][c], trim = [teal, rose, amber][c];
  ground(grass, g, 670, 30);
  flat(grey, g, 24, 760, W - 48, 100, 6);
  if (!big) {
    sunny(g, 105, 110, 56); cloud(g, 330, 120, 85);
    house(g, 1085, 705, 66, cream, red); tree(g, 120, 500, 70, 720);
    if (fine) { bunting(g, 40, 12, 24); for (let x = 90; x < W; x += 170) flat(snow, g, x, 800, 80, 22, 6); }
  }
  // body, then the cab with its sloping nose
  flat(body, g, 190, 350, 560, 400, 34);
  form(body, g, p => { p.moveTo(750, 420); p.lineTo(880, 420); p.quadraticCurveTo(930, 430, 955, 540); p.quadraticCurveTo(1030, 560, 1030, 640); p.lineTo(1030, 750); p.lineTo(750, 750); });
  form(pale, g, p => { p.moveTo(780, 450); p.lineTo(875, 450); p.quadraticCurveTo(905, 465, 925, 555); p.lineTo(780, 555); });
  if (!big) flat(trim, g, 190, 650, 840, 50, 4);
  flat(cream, g, 250, 440, 420, 180, 10);
  awning(g, 230, 390, 460, 60, big ? 3 : 7, red, snow);
  if (!big) { lolly(g, 330, 540, 40, orange); cone(g, 460, 530, 38, rose, cream); lolly(g, 590, 540, 40, violet); }
  else { lolly(g, 370, 535, 56, orange); lolly(g, 550, 535, 56, violet); }
  if (!big) flat(trim, g, 230, 610, 460, 34, 10);
  cone(g, big ? 800 : 500, big ? 250 : 240, big ? 105 : 78, pink, cream);
  wheel(g, 350, 755, 82); wheel(g, 880, 755, 82);
  fill(sun, g, 1005, 625, 24, 30);
  if (big) { sunny(g, 190, 180, 100); return; }
  flat(snow, g, 800, 590, 70, 20, 8);
  if (fine) { for (const x of [720, 790, 860]) star(sun, g, x, 390 - (x % 3) * 8, 24); for (let i = 0; i < 5; i++) fill(MIX[i], g, 262 + i * 96, 675, 16); daisy(g, 1140, 730, 30, rose); daisy(g, 62, 750, 26, violet); }
}
function sandcastle(g, rng, big, fine) {
  swell(blue, g, 420, 560, 6, 34);
  ground(sand, g, 520, 14);
  if (!big) {
    sunny(g, 125, 120, 66); cloud(g, 420, 115, 90); cloud(g, 930, 140, 75);
    sides(snow, g, 990, 390, 990, 240, 1090, 385); sides(red, g, 930, 400, 1130, 400, 1090, 450, 965, 450);
  }
  const flag = (x, y, h, c) => { line(g, p => { p.moveTo(x, y); p.lineTo(x, y - h); }); sides(c, g, x, y - h, x + h * 0.7, y - h * 0.75, x, y - h * 0.5); };
  const tower = (x, top, w, foot) => {
    flat(sand, g, x - w / 2, top, w, foot - top, 6);
    for (let i = 0; i < 3; i++) flat(sand, g, x - w / 2 - 8 + i * (w + 16) * 0.37, top - 36, (w + 16) * 0.26, 44, 4);
    if (!big) flat(brown, g, x - w * 0.12, top + 40, w * 0.24, w * 0.36, w * 0.12);
  };
  flag(600, 300, 130, red); tower(600, 330, 190, 720);
  tower(400, 440, 150, 750); tower(800, 440, 150, 750);
  flag(400, 405, 90, teal); flag(800, 405, 90, violet);
  flat(amber, g, 420, 570, 360, 200, 8);
  for (let i = 0; i < 4; i++) flat(amber, g, 432 + i * 96, 530, 48, 50, 4);
  form(brown, g, p => { p.moveTo(545, 770); p.lineTo(545, 690); p.arc(600, 690, 55, Math.PI, 0); p.lineTo(655, 770); });
  // bucket and spade
  form(red, g, p => { p.moveTo(130, 650); p.lineTo(300, 650); p.lineTo(275, 830); p.lineTo(155, 830); });
  flat(sun, g, 118, 630, 194, 40, 12); line(g, p => p.arc(215, 640, 92, Math.PI, 0));
  at(g, 1040, 700, 1, 0.45, () => { flat(wood, g, -16, -150, 32, 180, 12); flat(wood, g, -44, -172, 88, 34, 14); flat(blue, g, -52, 20, 104, 120, 36); });
  if (big) { star(orange, g, 880, 815, 60); return; }
  crab(g, 900, 800, 52); star(orange, g, 385, 820, 44); shell(g, 750, 830, 34, blush);
  ball(g, 90, 540, 55);
  if (fine) {
    for (let i = 0; i < 6; i++) fill(MIX[i], g, 450 + i * 60, 625, 18);
    for (const x of [500, 700]) flat(brown, g, x - 18, 660, 36, 46, 16);
    for (const [x, y, c] of [[80, 800, pink], [520, 840, violet], [1135, 820, teal], [320, 570, rose]]) shell(g, x, y, 28, c);
    for (const [x, d] of [[180, 1], [760, -1]]) fishy(g, x, 470, 30, orange, d);
    flat(snow, g, 141, 720, 148, 26, 6);
  }
}
function camping(g, rng, big, fine) {
  const c = int(rng, 0, 2), cloth = [orange, teal, red][c];
  form(violet, g, p => { p.moveTo(24, 640); p.lineTo(24, 470); p.lineTo(270, 240); p.lineTo(470, 430); p.lineTo(760, 190); p.lineTo(W - 24, 520); p.lineTo(W - 24, 640); });
  sides(snow, g, 196, 310, 270, 240, 342, 309, 305, 295, 270, 325, 232, 293);
  sides(snow, g, 668, 266, 760, 190, 856, 259, 810, 250, 765, 285, 720, 250);
  moon(g, 1060, 130, big ? 90 : 68);
  ground(grass, g, 600, 26);
  if (!big) { pine(g, 90, 640, 170); pine(g, 1120, 690, 190); if (fine) { pine(g, 640, 600, 90); pine(g, 720, 620, 70); } }
  // tent with its flaps tied back
  sides(cloth, g, 80, 790, 400, 300, 720, 790);
  sides(coal, g, 270, 790, 400, 430, 530, 790);
  sides(sun, g, 270, 790, 400, 430, 320, 790); sides(sun, g, 530, 790, 400, 430, 480, 790);
  line(g, p => { p.moveTo(400, 300); p.lineTo(400, 240); });
  sides(red, g, 400, 240, 480, 265, 400, 290);
  // fire on two logs, ringed with stones
  for (const d of [-1, 1]) at(g, 920, 790, 1, d * 0.25, () => flat(brown, g, -130, -28, 260, 56, 26));
  petal(red, g, 920, 780, 230, 100, 0); petal(orange, g, 920, 780, 170, 72, -0.15); petal(sun, g, 920, 780, 105, 46, 0.1);
  for (let i = 0; i < (big ? 3 : 5); i++) fill(grey, g, 920 + (i - (big ? 1 : 2)) * (big ? 100 : 66), 832, big ? 50 : 34, big ? 32 : 26);
  if (big) return;
  for (const [x, y] of [[120, 100], [330, 130], [520, 80], [640, 160], [890, 80]]) star(sun, g, x, y, 28 + int(rng, 0, 8));
  line(g, p => { p.moveTo(1060, 790); p.lineTo(760, 620); });
  fill(brown, g, 760, 622, 30, 24, 0.5); fill(cream, g, 746, 612, 20, 16, 0.5);
  if (fine) {
    for (const [x, y] of [[220, 60], [430, 190], [780, 70], [960, 260], [90, 240], [580, 250]]) star(sun, g, x, y, 22);
    for (const x of [180, 620]) sides(sun, g, x - 30, 790, x, 743, x + 30, 790);
    flat(red, g, 690, 790, 90, 60, 10); flat(snow, g, 690, 790, 90, 18, 4); line(g, p => p.arc(735, 790, 30, Math.PI, 0));
    for (const [x, y] of [[560, 850], [1100, 840], [70, 840]]) flower(g, x, y, 24, pink);
  }
}
function picnic(g, rng, big, fine) {
  ground(grass, g, 540, 30);
  tree(g, 260, 250, big ? 195 : 185, 640);
  if (!big) {
    sunny(g, 1060, 120, 66); cloud(g, 720, 130, 100);
    for (const [x, y] of [[160, 230], [300, 160], [350, 290], [220, 320], ...(fine ? [[400, 210], [130, 320], [250, 230]] : [])]) fill(red, g, x, y, 24);
  }
  // blanket in squares, wider at the front
  const rows = fine ? 4 : big ? 2 : 3, cols = fine ? 8 : big ? 3 : 6;
  const corner = (i, j) => { const t = j / rows, l = 260 - 200 * t, r = 1020 + 120 * t; return [l + (r - l) * i / cols, 600 + 250 * t]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) sides((i + j) % 2 ? snow : red, g, ...corner(i, j), ...corner(i + 1, j), ...corner(i + 1, j + 1), ...corner(i, j + 1));
  // basket
  line(g, p => p.ellipse(830, 560, 120, 130, 0, Math.PI, 0));
  if (!big) { fill(wood, g, 780, 560, 34, 60, -0.4); fill(amber, g, 850, 550, 34, 70, 0.3); }
  form(wood, g, p => { p.moveTo(660, 570); p.lineTo(1000, 570); p.lineTo(960, 730); p.lineTo(700, 730); });
  flat(brown, g, 645, 545, 370, 50, 20);
  if (!big) for (let x = 735; x < 940; x += 65) flat(sand, g, x, 615, 36, 92, 14);
  fill(cream, g, 420, 780, 170, 46);
  melon(g, 420, 660, 130, !big);
  if (big) return;
  // jug of squash, a cup and fruit
  line(g, p => p.arc(645, 720, 42, -1.4, 1.4));
  form(orange, g, p => { p.moveTo(560, 660); p.lineTo(650, 660); p.quadraticCurveTo(685, 790, 605, 795); p.quadraticCurveTo(525, 790, 560, 660); });
  flat(teal, g, 550, 640, 112, 30, 10);
  flat(violet, g, 710, 750, 70, 80, 14);
  for (const [x, c] of [[900, red], [975, lime]]) { fill(c, g, x, 790, 42, 40); leaf(green, g, x, 752, 36, 0.7); }
  butterfly(g, 600, 300, 44, rose, violet);
  if (fine) {
    butterfly(g, 1070, 360, 38, orange, teal);
    for (const [x, y] of [[90, 620], [160, 700], [1110, 620], [1060, 690], [500, 570]]) flower(g, x, y, 26, pink);
    bee(g, 880, 260, 34);
  }
}
function sunflowers(g, rng, big, fine) {
  const bloom_ = (x, y, r) => {
    flat(forest, g, x - 17, y, 34, 800 - y, 8);
    if (r > 0) for (const d of [-1, 1]) leaf(green, g, x, y + (d < 0 ? 270 : 330), r * (big ? 0.95 : 1), d * 1.2);
    const n = fine ? 16 : big ? 7 : 13, spin = rng() * 0.4;
    for (let i = 0; i < n; i++) petal(sun, g, x, y, r, r * (big ? 0.45 : 0.26), spin + i / n * TAU);
    if (fine) for (let i = 0; i < n; i++) petal(amber, g, x, y, r * 0.72, r * 0.16, spin + (i + 0.5) / n * TAU);
    fill(brown, g, x, y, r * 0.48);
    if (fine) fill(wood, g, x, y, r * 0.34);
    smile(g, x, y, r * (fine ? 0.34 : 0.45));
  };
  ground(grass, g, 610, 20);
  if (!big) {
    // picket fence behind
    for (const y of [590, 670]) flat(cream, g, 40, y, 1120, 30, 6);
    for (let i = 0, n = fine ? 14 : 9; i < n; i++) { const x = 55 + i * 1090 / n; form(snow, g, p => { p.moveTo(x, 720); p.lineTo(x, 560); p.lineTo(x + 28, 525); p.lineTo(x + 56, 560); p.lineTo(x + 56, 720); }); }
    cloud(g, 390, 110, 85); cloud(g, 860, 100, 75);
  }
  if (big) { bloom_(330, 300, 250); bloom_(880, 370, 230); return; }
  bloom_(250, 330 + int(rng, -20, 20), 170); bloom_(940, 350 + int(rng, -20, 20), 165); bloom_(600, 280, 215);
  bee(g, 420, 130, 40); butterfly(g, 1090, 120, 44, violet, pink);
  for (const x of [120, 430, 770, 1090]) flower(g, x, 800, 40, x % 2 ? violet : rose);
  if (fine) { bee(g, 800, 540, 30); butterfly(g, 110, 110, 40, orange, teal); for (const x of [200, 320, 530, 660, 880, 1000]) flower(g, x, 845, 24, snow); }
}
function sailing(g, rng, big, fine) {
  const c = int(rng, 0, 2), a = [red, violet, teal][c], b = [sun, pink, orange][c];
  sunny(g, 140, 135, big ? 92 : 68);
  if (!big) {
    cloud(g, 400, 130, 80); cloud(g, 930, 105, 75);
    form(grass, g, p => { p.moveTo(890, 640); p.quadraticCurveTo(1030, 440, 1176, 560); p.lineTo(1176, 640); });
    sides(snow, g, 1000, 540, 1015, 300, 1075, 300, 1090, 540);
    sides(red, g, 1008, 420, 1010, 380, 1080, 380, 1083, 420);
    flat(sun, g, 1012, 255, 66, 48, 6); sides(red, g, 1000, 258, 1045, 205, 1090, 258);
  }
  swell(blue, g, 620, H - 24, 5, 34);
  flat(brown, g, 556, 60, 24, 620, 8);
  sides(snow, g, 590, 110, 590, 600, 915, 600);
  sides(sun, g, 545, 160, 545, 600, 260, 600);
  if (!big) {
    // stripes across the big sail, following its slope
    for (const [t, col] of [[0.3, a], [0.62, b]]) { const y1 = 110 + t * 490, y2 = y1 + 80; sides(col, g, 590, y1, 590 + 325 * (y1 - 110) / 490, y1, 590 + 325 * (y2 - 110) / 490, y2, 590, y2); }
    star(a, g, 440, 500, 52);
  }
  sides(a, g, 580, 60, 680, 88, 580, 118);
  form(wood, g, p => { p.moveTo(200, 630); p.lineTo(980, 630); p.quadraticCurveTo(900, 800, 780, 800); p.lineTo(360, 800); p.quadraticCurveTo(250, 760, 200, 630); });
  flat(a, g, 190, 615, 800, 42, 14);
  for (const x of big ? [470, 690] : [390, 510, 630, 750]) { fill(snow, g, x, 710, big ? 48 : 34); if (!big) fill(pale, g, x, 710, 19); }
  swell(navy, g, 800, H - 24, big ? 4 : 7, 36);
  if (big) return;
  duck(g, 110, 700, 48);
  fishy(g, 1070, 735, 40, orange, -1); fishy(g, 140, 838, 30, pink);
  if (fine) {
    fishy(g, 420, 840, 30, sun); fishy(g, 720, 838, 30, lilac, -1); fishy(g, 970, 840, 26, rose);
    swell(teal, g, 850, H - 24, 12, 18);
    for (const [x, y] of [[270, 250], [760, 200], [840, 300]]) line(g, p => { p.moveTo(x - 34, y); p.quadraticCurveTo(x - 17, y - 24, x, y); p.quadraticCurveTo(x + 17, y - 24, x + 34, y); });
  }
}
function lemonade(g, rng, big, fine) {
  const a = [rose, teal, orange][int(rng, 0, 2)];
  ground(grass, g, 700, 20);
  if (!big) { tree(g, 120, 440, 74, 760, lime); tree(g, 1085, 450, 72, 760); sunny(g, 90, 110, 52); if (fine) bunting(g, 30, 14, 20); }
  for (const x of [250, 920]) flat(wood, g, x, 230, 30, 420, 8);
  awning(g, 200, 110, 800, 130, big ? 3 : fine ? 10 : 8, sun, snow);
  // the sign is a lemon, not words
  fill(cream, g, 600, big ? 100 : 120, big ? 100 : 82, big ? 74 : 64); lemon(g, 600, big ? 100 : 120, big ? 58 : 46, -0.3);
  // jug and glasses on the counter
  line(g, p => p.arc(515, 460, 62, -1.5, 1.5));
  form(sun, g, p => { p.moveTo(380, 370); p.lineTo(520, 370); p.quadraticCurveTo(565, 560, 450, 565); p.quadraticCurveTo(335, 560, 380, 370); });
  flat(pale, g, 370, 340, 160, 40, 14);
  for (const x of big ? [700] : [630, 740, 850]) {
    const k = big ? 1.7 : 1;
    sides(a, g, x + 8 * k, 560 - 170 * k, x + 30 * k, 560 - 170 * k, x + 8 * k, 560 - 80 * k, x - 14 * k, 560 - 80 * k);
    sides(sun, g, x - 42 * k, 560 - 115 * k, x + 42 * k, 560 - 115 * k, x + 30 * k, 560, x - 30 * k, 560);
  }
  flat(wood, g, 210, 560, 780, 46, 12);
  flat(a, g, 240, 606, 720, 220, 8);
  if (!big) for (let i = 0; i < (fine ? 8 : 5); i++) { const step = 720 / (fine ? 8 : 5); flat(snow, g, 240 + i * step + step * 0.3, 606, step * 0.4, 220, 4); }
  fill(cream, g, 600, 710, big ? 120 : 92); fill(sun, g, 600, 710, big ? 92 : 70);
  for (let i = 0; i < (big ? 3 : 6); i++) petal(snow, g, 600, 710, big ? 80 : 60, big ? 30 : 20, i / (big ? 3 : 6) * TAU);
  if (big) return;
  form(wood, g, p => { p.moveTo(990, 730); p.lineTo(1170, 730); p.lineTo(1150, 840); p.lineTo(1010, 840); });
  for (const [x, y] of [[1030, 715], [1110, 712], [1070, 670]]) lemon(g, x, y, 36, rng() - 0.5);
  flat(brown, g, 980, 725, 200, 30, 8);
  lemon(g, 110, 820, 44, 0.4); lemon(g, 190, 850, 30, -0.3);
  if (fine) { for (const [x, y] of [[420, 450], [465, 500], [430, 530]]) { fill(cream, g, x, y, 26); fill(sun, g, x, y, 17); } butterfly(g, 1080, 130, 40, violet, pink); for (const x of [70, 150, 960]) flower(g, x, 750, 24, pink); }
}
function airballoons(g, rng, big, fine) {
  const t = int(rng, 0, 5), C = i => MIX[(i + t) % 6];
  const hot = (x, y, r, k, detail) => {
    const skin = w => p => { p.moveTo(x - w * 0.28, y + r * 1.15); p.bezierCurveTo(x - w * 0.6, y + r * 0.75, x - w, y + r * 0.55, x - w, y); p.bezierCurveTo(x - w, y - r * 1.3, x + w, y - r * 1.3, x + w, y); p.bezierCurveTo(x + w, y + r * 0.55, x + w * 0.6, y + r * 0.75, x + w * 0.28, y + r * 1.15); };
    for (const d of [-1, 1]) line(g, p => { p.moveTo(x + d * r * 0.24, y + r * 1.15); p.lineTo(x + d * r * 0.2, y + r * 1.55); });
    [1, 0.68, 0.34].slice(0, detail).forEach((w, i) => form(C(k + i * 2), g, skin(r * w)));
    flat(C(k + 1), g, x - r * 0.32, y + r * 1.08, r * 0.64, r * 0.16, 6);
    flat(wood, g, x - r * 0.28, y + r * 1.5, r * 0.56, r * 0.42, 10);
    if (fine && r > 150) { flat(brown, g, x - r * 0.32, y + r * 1.46, r * 0.64, r * 0.1, 5); for (let i = -2; i <= 2; i++) fill(sun, g, x + i * r * 0.36, y - r * 0.08 + Math.abs(i) * r * 0.02, r * 0.11); }
  };
  ground(grass, g, 700, 34);
  form(green, g, p => { p.moveTo(24, 790); p.quadraticCurveTo(350, 690, 760, 790); p.quadraticCurveTo(980, 840, W - 24, 770); p.lineTo(W - 24, H - 24); p.lineTo(24, H - 24); });
  if (big) { hot(420, 300, 240, 0, 3); hot(960, 260, 150, 3, 2); cloud(g, 930, 600, 130); return; }
  cloud(g, 140, 140, 90); cloud(g, 830, 90, 80); cloud(g, 1050, 540, 80); cloud(g, 190, 560, 90);
  hot(480, 290, 215, 0, 3); hot(960, 250, 130, 3, fine ? 3 : 2); hot(150, 340, 85, 2, 2);
  house(g, 850, 810, 56, cream, red); tree(g, 1060, 720, 62, 815); tree(g, 150, 740, 56, 830);
  if (fine) { house(g, 340, 850, 40, pink, violet); hot(740, 520, 62, 5, 2); sunny(g, 690, 90, 44); for (const x of [520, 600, 680, 960, 1140]) flower(g, x, 845, 24, x % 3 ? snow : rose); }
}
function fruits(g, rng, big, fine) {
  const cloth = [teal, blue, violet][int(rng, 0, 2)];
  if (!big) { // a window on the garden
    flat(pale, g, 90, 60, 1020, 470, 20);
    form(grass, g, p => { p.moveTo(90, 450); p.quadraticCurveTo(600, 330, 1110, 450); p.lineTo(1110, 530); p.lineTo(90, 530); });
    sunny(g, 460, 165, 56); cloud(g, 810, 120, 60); cloud(g, 960, 200, 65);
    flat(wood, g, 585, 60, 30, 470, 4);
    for (const x of [40, 1070]) { flat(rose, g, x, 40, 90, 500, 30); if (fine) for (let y = 100; y < 500; y += 90) fill(snow, g, x + 45, y, 18); }
  }
  flat(wood, g, 24, 530, W - 48, 70, 8);
  flat(cloth, g, 24, 600, W - 48, 276, 8);
  if (!big) for (let i = 0; i < (fine ? 12 : 7); i++) { const step = 1152 / (fine ? 12 : 7); tri(snow, g, 24 + (i + 0.5) * step, 600, step * 0.9, fine ? 70 : 100); }
  // pineapple
  for (const [a, h] of [[-0.7, 150], [0.7, 150], [-0.3, 200], [0.3, 200], [0, 230]]) petal(green, g, 230, 340, h, 40, a);
  fill(amber, g, 230, 480, 120, 170);
  if (!big) { // the criss-cross skin, kept inside the fruit
    g.save(); g.beginPath(); g.ellipse(230, 480, 120, 170, 0, 0, TAU); g.clip();
    const gap = fine ? 62 : 90;
    for (let k = -360; k <= 360; k += gap) for (const d of [-1, 1]) line(g, p => { p.moveTo(90, 480 + k - d * 140); p.lineTo(370, 480 + k + d * 140); });
    g.restore();
  }
  // big slice of watermelon
  melon(g, 690, 420, 290, !big);
  // bunch of bananas
  for (const k of big ? [1] : [0, 1, 2]) form(sun, g, p => { const y = 660 + k * 45; p.moveTo(880 + k * 10, y - 130); p.quadraticCurveTo(920 + k * 10, y, 1130, y - 45); p.lineTo(1150, y - 10); p.quadraticCurveTo(940, y + 90, 845 + k * 10, y - 105); });
  if (big) { fill(red, g, 290, 740, 100, 95); leaf(green, g, 290, 650, 90, 0.8); return; }
  for (const [x, y, c] of [[380, 700, red], [470, 740, orange], [290, 750, lime]]) { fill(c, g, x, y, 68, 66); leaf(green, g, x, y - 60, 54, 0.8); }
  for (const [x, y] of [[620, 790], [690, 775], [760, 800], [655, 740], [725, 735], [690, 700], ...(fine ? [[585, 745], [795, 750]] : [])]) fill(violet, g, x, y, 38);
  leaf(green, g, 690, 672, 80, 0.9);
  for (const x of [880, 990]) { form(red, g, p => { p.moveTo(x, 850); p.bezierCurveTo(x - 75, 795, x - 55, 745, x, 768); p.bezierCurveTo(x + 55, 745, x + 75, 795, x, 850); }); star(green, g, x, 766, 30, 5, 0.45); if (fine) for (const [dx, dy] of [[-22, 795], [20, 795], [0, 822]]) dot(g, x + dx, dy, 4); }
}
function paddling(g, rng, big, fine) {
  const c = int(rng, 0, 2), a = [rose, violet, orange][c], b = [sun, aqua, lime][c];
  ground(grass, g, 330, 24);
  if (!big) {
    for (let i = 0, n = fine ? 16 : 10; i < n; i++) { const x = 40 + i * 1120 / n, w = 1120 / n * 0.8; form(cream, g, p => { p.moveTo(x, 340); p.lineTo(x, 200); p.quadraticCurveTo(x + w / 2, 150, x + w, 200); p.lineTo(x + w, 340); }); }
    sunny(g, 120, 100, 52); cloud(g, 690, 90, 75); tree(g, 1060, 150, 82, 420);
  } else sunny(g, 600, 160, 100);
  // two soft rings and the water
  fill(a, g, 600, 690, 550, 175);
  fill(b, g, 600, 620, 540, 170);
  fill(blue, g, 600, 610, 450, 115);
  duck(g, 440, big ? 570 : 560, big ? 125 : 105);
  if (big) { ball(g, 850, 560, 100); return; }
  ball(g, 850, 565, 80); duck(g, 690, 640, 46);
  for (const [x, y] of [[250, 640], [960, 620], [580, 690]]) line(g, p => p.ellipse(x, y, 46, 14, 0, 0, TAU));
  for (let i = 0; i < (fine ? 11 : 7); i++) { const n = fine ? 11 : 7, x = 140 + i * 920 / (n - 1), y = 735 + Math.sin(i / (n - 1) * Math.PI) * 70; if (fine) star(snow, g, x, y, 28); else fill(snow, g, x, y, 28); }
  // ring hanging on the fence, and a towel
  fill(red, g, 330, 250, 92); fill(cream, g, 330, 250, 42);
  for (let i = 0; i < 4; i++) at(g, 330, 250, 1, i * TAU / 4 + 0.4, () => sides(snow, g, -18, -90, 18, -90, 10, -43, -10, -43));
  butterfly(g, 850, 290, 42, violet, pink);
  if (fine) {
    flat(teal, g, 510, 200, 150, 190, 10); for (const y of [230, 290, 350]) flat(snow, g, 510, y, 150, 22, 4);
    for (const [x, y] of [[80, 440], [180, 400], [1110, 470], [970, 420], [90, 840], [1120, 840]]) flower(g, x, y, 28, pink);
    for (const [x, y, r] of [[240, 470, 30], [300, 420, 22], [780, 430, 26], [720, 370, 18]]) fill(pale, g, x, y, r);
  }
}
function fireflies(g, rng, big, fine) {
  ground(forest, g, 660, 34);
  moon(g, big ? 180 : 140, big ? 180 : 140, big ? 120 : 85);
  const fly = (x, y, s) => {
    fill(sun, g, x, y + s * 0.5, s);
    for (const d of [-1, 1]) fill(pale, g, x + d * s * 0.8, y - s * 0.55, s * 0.75, s * 0.42, d * -0.5);
    fill(brown, g, x, y - s * 0.45, s * 0.5); dot(g, x - s * 0.18, y - s * 0.55, s * 0.09); dot(g, x + s * 0.18, y - s * 0.55, s * 0.09);
  };
  // the jar
  form(aqua, g, p => { p.moveTo(470, 300); p.lineTo(730, 300); p.quadraticCurveTo(730, 360, 800, 410); p.quadraticCurveTo(830, 440, 830, 500); p.lineTo(830, 740); p.quadraticCurveTo(830, 800, 750, 800); p.lineTo(450, 800); p.quadraticCurveTo(370, 800, 370, 740); p.lineTo(370, 500); p.quadraticCurveTo(370, 440, 400, 410); p.quadraticCurveTo(470, 360, 470, 300); });
  flat(wood, g, 445, 225, 310, 85, 18);
  if (!big) { flat(cream, g, 445, 290, 310, 30, 10); line(g, p => { p.moveTo(520, 250); p.lineTo(560, 250); p.moveTo(640, 250); p.lineTo(680, 250); }); }
  for (const [x, y] of big ? [[520, 470], [690, 640]] : [[500, 475], [700, 465], [500, 680], [700, 665]]) fly(x + int(rng, -14, 14), y, big ? 70 : 52);
  if (big) { fly(990, 300, 75); fly(180, 520, 65); return; }
  for (const [x, y] of (fine ? [[370, 130], [930, 170], [1070, 410], [210, 440], [670, 110]] : [[280, 320], [940, 190], [1060, 430]])) fly(x + int(rng, -12, 12), y + int(rng, -12, 12), 54);
  for (const x of [120, 230, 960, 1090]) for (const [d, h] of [[-0.45, 120], [0, 180], [0.45, 130]]) petal(grass, g, x, 850, h, 24, d);
  // a frog keeping watch
  fill(green, g, 990, 770, 105, 70);
  for (const d of [-1, 1]) { fill(green, g, 990 + d * 55, 700, 38); fill(snow, g, 990 + d * 55, 698, 24); dot(g, 990 + d * 55, 700, 11); fill(lime, g, 990 + d * 75, 835, 52, 22); }
  line(g, p => p.arc(990, 750, 48, 0.35, Math.PI - 0.35));
  if (fine) { for (const x of [200, 290]) { flat(cream, g, x - 16, 770, 32, 80, 10); form(red, g, p => { p.moveTo(x - 50, 785); p.bezierCurveTo(x - 45, 715, x + 45, 715, x + 50, 785); }); } for (const [x, y] of [[260, 615], [930, 570]]) flower(g, x, y, 56, lilac); }
}
function dolphins(g, rng, big, fine) {
  // nose to the right; `turn` tips the leap
  const dolphin = (x, y, s, turn, flip, colour) => at(g, x, y, 1, turn, () => { g.scale(flip, 1);
    form(colour, g, p => { p.moveTo(-s * 0.85, s * 0.12); p.quadraticCurveTo(-s * 1.15, -s * 0.05, -s * 1.35, -s * 0.2); p.quadraticCurveTo(-s * 1.2, s * 0.1, -s * 1.28, s * 0.5); p.quadraticCurveTo(-s, s * 0.22, -s * 0.8, s * 0.24); });
    form(colour, g, p => { p.moveTo(-s * 0.2, -s * 0.3); p.quadraticCurveTo(-s * 0.15, -s * 0.72, -s * 0.42, -s * 0.8); p.quadraticCurveTo(s * 0.12, -s * 0.76, s * 0.3, -s * 0.34); });
    form(colour, g, p => { p.moveTo(-s * 0.9, s * 0.15); p.bezierCurveTo(-s * 0.4, -s * 0.5, s * 0.5, -s * 0.55, s * 0.82, -s * 0.12); p.quadraticCurveTo(s * 1.2, -s * 0.08, s * 1.22, s * 0.06); p.quadraticCurveTo(s * 1.1, s * 0.16, s * 0.8, s * 0.14); p.bezierCurveTo(s * 0.4, s * 0.48, -s * 0.4, s * 0.38, -s * 0.9, s * 0.15); });
    form(snow, g, p => { p.moveTo(-s * 0.5, s * 0.25); p.quadraticCurveTo(s * 0.2, s * 0.12, s * 0.8, s * 0.14); p.bezierCurveTo(s * 0.4, s * 0.45, -s * 0.1, s * 0.42, -s * 0.5, s * 0.25); });
    form(colour, g, p => { p.moveTo(s * 0.18, s * 0.16); p.quadraticCurveTo(s * 0.18, s * 0.6, -s * 0.18, s * 0.66); p.quadraticCurveTo(-s * 0.04, s * 0.36, -s * 0.08, s * 0.2); });
    dot(g, s * 0.7, -s * 0.1, s * 0.05); line(g, p => { p.moveTo(s * 1.18, s * 0.07); p.quadraticCurveTo(s, s * 0.08, s * 0.82, s * 0.02); });
  });
  sunny(g, big ? 150 : 1060, big ? 145 : 130, big ? 80 : 68);
  if (!big) { cloud(g, 180, 120, 90); cloud(g, 760, 100, 70); form(sand, g, p => { p.moveTo(830, 600); p.quadraticCurveTo(990, 500, 1150, 600); }); palm(g, 970, 560, 110); }
  swell(blue, g, 580, H - 24, 5, 40);
  if (big) { dolphin(530, 360, 320, -0.3, 1, grey); }
  else { dolphin(450, 330, 260, -0.28, 1, grey); dolphin(860, 530, 160, 0.3, 1, '#a9b8d8'); }
  swell(teal, g, 690, H - 24, 4, 46);
  swell(navy, g, 800, H - 24, big ? 3 : 7, 40);
  if (big) return;
  for (const [x, y, r] of [[190, 560, 22], [240, 520, 16], [150, 505, 14], [690, 590, 18]]) fill(pale, g, x, y, r);
  fishy(g, 180, 745, 40, orange); fishy(g, 620, 755, 36, sun, -1); fishy(g, 1020, 740, 40, pink, -1);
  star(orange, g, 100, 845, 34);
  if (fine) { fishy(g, 400, 760, 30, lilac); fishy(g, 830, 765, 28, lime); for (const [x, c] of [[330, pink], [540, violet], [760, rose], [1090, sun]]) shell(g, x, 845, 28, c); for (const x of [230, 450, 920]) for (const d of [-0.3, 0.3]) petal(green, g, x, 874, 90, 18, d); }
}
function peacock(g, rng, big, fine) {
  const n = big ? 7 : fine ? 11 : 9, spin = int(rng, 0, 2), R = 530;
  ground(grass, g, 720, 20);
  if (!big) {
    for (const [x, y, s] of [[150, 110, 100], [1040, 100, 110]]) { cloud(g, x, y, s); for (const [dx, dy] of [[-60, 90], [10, 120], [70, 85], ...(fine ? [[-30, 180], [50, 190]] : [])]) petal(blue, g, x + dx, y + dy + 34, 44, 18, 0.15); }
    swell(pale, g, 810, H - 24, 6, 20);
  }
  // the fan: long feathers, then an inner row
  const eye = (a, r, k) => { const x = 600 + Math.sin(a) * r, y = 600 - Math.cos(a) * r; fill(amber, g, x, y, 36 * k, 46 * k, a); if (k >= 1) fill(navy, g, x, y + 4 * k, 20 * k, 25 * k, a); };
  const feather = (i, m, r, colour) => { const a = -1.85 + i * 3.7 / (m - 1); petal(colour, g, 600, 600, r, Math.min(r * 0.3, r * 3.7 / m * 0.75), a); eye(a, r * 0.8, big ? 1.4 : r > 400 ? 1.1 : 0.8); };
  for (let i = 0; i < n; i++) feather(i, n, R + (i % 2) * 14, spin === 1 ? teal : green);
  if (!big) for (let i = 0; i < n - 1; i++) feather(i + 0.5, n, 330, spin === 2 ? teal : lime);
  // body, neck and head
  for (const d of [-1, 1]) line(g, p => { p.moveTo(600 + d * 40, 700); p.lineTo(600 + d * 45, 790); p.moveTo(600 + d * 15, 795); p.lineTo(600 + d * 45, 778); p.lineTo(600 + d * 80, 795); });
  fill(blue, g, 600, 640, 105, 120);
  for (const d of [-1, 1]) fill(teal, g, 600 + d * 70, 650, 44, 82, d * -0.35);
  form(blue, g, p => { p.moveTo(545, 580); p.quadraticCurveTo(595, 500, 558, 420); p.lineTo(642, 420); p.quadraticCurveTo(605, 500, 655, 580); p.quadraticCurveTo(600, 620, 545, 580); });
  for (const d of [-1, 0, 1]) { line(g, p => { p.moveTo(600 + d * 14, 325); p.lineTo(600 + d * 44, 280); }); fill(sun, g, 600 + d * 48, 270 - (d ? 0 : 8), 22); }
  fill(blue, g, 600, 385, 72, 68);
  for (const d of [-1, 1]) { fill(snow, g, 600 + d * 30, 375, 20, 24); dot(g, 600 + d * 28, 377, 11); }
  sides(orange, g, 578, 405, 622, 405, 600, 448);
  if (fine) { for (const [x, y] of [[90, 760], [180, 790], [1030, 770], [1125, 790], [300, 760], [900, 760]]) flower(g, x, y, 30, pink); for (const [x, y] of [[560, 620], [640, 620], [600, 660], [570, 700], [630, 700]]) petal(teal, g, x, y, 34, 18, Math.PI); for (const x of [200, 1000]) { fill(green, g, x, 850, 60, 20); flower(g, x, 838, 22, snow); } }
}

// ---- more summer days ----
function fishingtrip(g, rng, big, fine) {
  const c = int(rng, 0, 2), big_ = [teal, navy, red][c], small = [orange, rose, violet][c];
  sunny(g, big ? 540 : 150, big ? 140 : 120, big ? 90 : 64);
  if (!big) {
    cloud(g, 470, 110, 85); cloud(g, 940, 130, 95);
    ground(green, g, 340, 30);
    for (const [x, y, s] of [[120, 380, 105], [230, 390, 78], [1075, 380, 110], [975, 390, 78]]) pine(g, x, y, s);
  }
  swell(blue, g, 450, H - 24, 6, 22);
  // the jetty
  for (const x of [120, 610]) flat(brown, g, x, 640, 46, 220, 8);
  flat(wood, g, 24, 640, 690, 56, 8);
  if (!big) for (let x = 140; x < 660; x += 130) line(g, p => { p.moveTo(x, 640); p.lineTo(x, 696); });
  // two sitting side by side, seen from behind
  const sitter = (x, s, shirt) => {
    fill(cream, g, x, 640 - s * 2.25, s * 0.55);
    form(brown, g, p => p.arc(x, 640 - s * 2.3, s * 0.57, Math.PI * 0.85, Math.PI * 2.15));
    form(shirt, g, p => { p.moveTo(x - s, 645); p.quadraticCurveTo(x - s * 0.95, 640 - s * 1.9, x, 640 - s * 1.85); p.quadraticCurveTo(x + s * 0.95, 640 - s * 1.9, x + s, 645); });
    fill(sun, g, x, 640 - s * 2.65, s * 0.88, s * 0.24);
    form(sun, g, p => p.arc(x, 640 - s * 2.7, s * 0.52, Math.PI, 0));
    if (!big) flat(red, g, x - s * 0.52, 640 - s * 2.82, s * 1.04, s * 0.14, 3);
  };
  const rod = (x, y, tx, ty, fy) => { line(g, p => { p.moveTo(x, y); p.lineTo(tx, ty); p.lineTo(tx, fy); }); fill(red, g, tx, fy, 24); fill(snow, g, tx, fy - 14, 12); };
  sitter(230, big ? 135 : 115, big_); sitter(470, big ? 95 : 80, small);
  rod(280, 560, 760, 220, 700); rod(505, 580, 980, 330, big ? 760 : 620);
  fishy(g, 940, 780, big ? 90 : 55, orange, -1);
  if (big) return;
  fishy(g, 1090, 680, 40, pink, -1); fishy(g, 330, 790, 46, sun);
  form(red, g, p => { p.moveTo(590, 570); p.lineTo(690, 570); p.lineTo(678, 640); p.lineTo(602, 640); }); line(g, p => p.arc(640, 570, 46, Math.PI, 0));
  duck(g, 860, 500, 40);
  if (fine) {
    fishy(g, 760, 830, 34, lilac, 1); fishy(g, 500, 760, 30, lime, -1);
    for (const x of [1020, 1130, 70]) { fill(green, g, x, 850, 60, 22); flower(g, x, 836, 24, pink); }
    for (const x of [850, 1070]) line(g, p => p.ellipse(x, 570, 60, 14, 0, 0, TAU));
    for (const x of [810, 850]) { flat(forest, g, x - 5, 430, 10, 80, 4); fill(brown, g, x, 430, 14, 34); }
    butterfly(g, 700, 340, 36, orange, violet);
  }
}
function elephant(g, rng, big, fine) {
  const skin = '#c3cbe0', up = int(rng, -20, 20);
  ground(grass, g, 640, 24);
  sunny(g, 130, 135, big ? 80 : 68);
  if (!big) for (const x of [110, 1090]) palm(g, x, 700, 115);
  // ears, legs, head and a raised trunk
  for (const d of [-1, 1]) {
    form(skin, g, p => { p.moveTo(600 + d * 120, 260); p.bezierCurveTo(600 + d * 330, 130, 600 + d * 440, 290, 600 + d * 370, 440); p.bezierCurveTo(600 + d * 330, 540, 600 + d * 200, 500, 600 + d * 130, 440); });
    form(blush, g, p => { p.moveTo(600 + d * 170, 290); p.bezierCurveTo(600 + d * 300, 210, 600 + d * 385, 310, 600 + d * 330, 420); p.bezierCurveTo(600 + d * 295, 490, 600 + d * 220, 460, 600 + d * 170, 420); });
  }
  fill(skin, g, 600, 590, 215, 170);
  for (const d of [-1, 1]) flat(skin, g, 600 + d * 130 - 62, 620, 124, 190, 34);
  fill(skin, g, 600, 340, 165, 175);
  for (const d of [-1, 1]) { fill(snow, g, 600 + d * 80, 325, 30, 34); dot(g, 600 + d * 76, 330, 17); fill(blush, g, 600 + d * 115, 405, 26, 18); }
  form(skin, g, p => { p.moveTo(545, 390); p.bezierCurveTo(520, 660, 800, 700, 915, 400); p.lineTo(850, 375); p.bezierCurveTo(790, 560, 650, 580, 655, 390); });
  for (const y of [455, 515]) line(g, p => { p.moveTo(570, y); p.quadraticCurveTo(605, y + 18, 645, y - 6); });
  // water thrown from the trunk
  for (const [x, y, t] of big ? [[930, 280, 0.5], [1050, 240, 1.2]] : [[910, 300, 0.3], [975, 215, 0.8], [1070, 220, 1.5], [1125, 320, 2.4]])
    at(g, x, y + up, 1, t, () => form(pale, g, p => { p.moveTo(0, -48); p.bezierCurveTo(12, -20, 34, -8, 34, 12); p.bezierCurveTo(34, 56, -34, 56, -34, 12); p.bezierCurveTo(-34, -8, -12, -20, 0, -48); }));
  // the water hole, with splashes round the legs
  swell(blue, g, 735, H - 24, big ? 4 : 6, 34);
  for (const d of [-1, 1]) for (const [dx, h, t] of [[215, 100, 0.5], [275, 75, 1]]) petal(pale, g, 600 + d * dx, 760, h, 30, d * t);
  if (big) return;
  duck(g, 180, 800, 62);
  for (const [x, y] of [[500, 840], [760, 835]]) fill(green, g, x, y, 80, 28);
  fishy(g, 1010, 820, 42, orange, -1);
  if (fine) {
    flower(g, 510, 815, 44, pink); flower(g, 750, 812, 44, snow);
    fishy(g, 360, 845, 34, sun); butterfly(g, 330, 110, 46, orange, violet);
    cloud(g, 800, 100, 70);
  }
}
function flowerwheel(g, rng, big, fine) {
  const t = int(rng, 0, 5), seq = [orange, sun, red, snow, violet, green, pink, amber].map((_, i, a) => a[(i + t) % a.length]);
  flat(pale, g, 24, 24, W - 48, H - 48, 30);
  const n = big ? 7 : fine ? 16 : 10;
  for (let i = 0; i < n; i++) petal(seq[i % 2], g, 600, 450, 415, big ? 120 : 1150 / n, i / n * TAU);
  fill(seq[5], g, 600, 450, 305);
  flowerRings(g, 600, 450, 290, big ? 5 : n, fine ? 3 : big ? 1 : 2, seq);
  fill(seq[3], g, 600, 450, big ? 110 : 100);
  for (let i = 0; i < (big ? 5 : 8); i++) petal(seq[0], g, 600, 450, big ? 105 : 95, big ? 50 : 34, i / (big ? 5 : 8) * TAU);
  fill(sun, g, 600, 450, big ? 46 : 34);
  // leaves and little flowers in the corners
  for (const [x, y] of [[130, 140], [1070, 140], [130, 760], [1070, 760]]) {
    if (big) { fill(pink, g, x, y, 70); continue; }
    flower(g, x, y, 80, pink); fill(sun, g, x, y, 30);
  }
  if (fine) for (const [x, y] of [[90, 450], [1110, 450], [290, 80], [910, 80], [290, 820], [910, 820]]) flower(g, x, y, 46, orange);
}
function rowingrace(g, rng, big, fine) {
  const t = int(rng, 0, 2), hull = [red, violet, teal][t], other = [orange, sun, orange][t];
  sunny(g, 600, 110, big ? 80 : 60);
  ground(green, g, 330, 30);
  for (const x of big ? [150, 1040] : [120, 270, 930, 1080]) palm(g, x, 390, big ? 140 : 100);
  if (!big) { cloud(g, 320, 100, 80); cloud(g, 890, 90, 75); }
  swell(blue, g, 380, H - 24, 6, 20);
  // two crews racing, each rower pulling an oar
  const crew = (xs, y, r, colour, shirt) => {
    for (const x of xs) {
      flat(shirt, g, x - r, y - r, r * 2, r * 1.8, r * 0.7);
      fill(cream, g, x, y - r * 1.6, r * 0.85);
      form(snow, g, p => p.arc(x, y - r * 1.75, r * 0.9, Math.PI, TAU));
      dot(g, x - r * 0.3, y - r * 1.5, r * 0.1); dot(g, x + r * 0.3, y - r * 1.5, r * 0.1);
    }
    const a = xs[0] - r * 2.4, b = xs[xs.length - 1] + r * 2.2;
    form(colour, g, p => { p.moveTo(a, y); p.lineTo(b, y); p.quadraticCurveTo(b + 110, y - 5, b + 150, y - 40); p.quadraticCurveTo(b + 70, y + 110, b - 40, y + 105); p.lineTo(a + 60, y + 105); p.quadraticCurveTo(a - 30, y + 80, a, y); });
    for (const x of xs) at(g, x, y + 35, 1, 0.55, () => { flat(wood, g, -9, 0, 18, 100, 6); fill(wood, g, 0, 130, r * 0.5, r * 0.8); });
  };
  crew(big ? [330, 540] : fine ? [250, 370, 490, 610] : [280, 430, 580], 465, big ? 50 : 36, other, sun);
  crew(big ? [520, 760] : fine ? [440, 570, 700, 830] : [500, 660, 820], 655, big ? 66 : 46, hull, pink);
  // a buoy to race for
  fill(amber, g, big ? 110 : 120, 790, big ? 60 : 50);
  swell(navy, g, 825, H - 24, big ? 4 : 8, 24);
  if (big) return;
  fishy(g, 1060, 850, 30, orange, -1); fishy(g, 300, 855, 28, lilac);
  if (fine) for (const [x, y] of [[180, 180], [420, 210], [790, 200], [1000, 190]]) line(g, p => { p.moveTo(x - 30, y); p.quadraticCurveTo(x - 15, y - 20, x, y); p.quadraticCurveTo(x + 15, y - 20, x + 30, y); });
}
function lighthouse(g, rng, big, fine) {
  const t = int(rng, 0, 2), band = [red, blue, teal][t];
  sunny(g, 180, 160, big ? 85 : 70);
  if (!big) { cloud(g, 930, 140, 95); cloud(g, 340, 330, 70); }
  swell(blue, g, 610, H - 24, 6, 26);
  // the rock and the tower
  form('#b9bccb', g, p => { p.moveTo(280, 800); p.quadraticCurveTo(300, 650, 450, 660); p.quadraticCurveTo(600, 610, 760, 660); p.quadraticCurveTo(910, 660, 930, 800); });
  const n = big ? 4 : fine ? 8 : 6, top = 290, foot = 670, half = y => 80 + (y - top) / (foot - top) * 60;
  for (let i = 0; i < n; i++) { const a = top + i * (foot - top) / n, b = top + (i + 1) * (foot - top) / n; sides(i % 2 ? snow : band, g, 600 - half(a), a, 600 + half(a), a, 600 + half(b), b, 600 - half(b), b); }
  form(wood, g, p => { p.moveTo(560, 670); p.lineTo(560, 610); p.quadraticCurveTo(600, 550, 640, 610); p.lineTo(640, 670); });
  flat(sun, g, 535, 180, 130, 100, 6);
  flat(coal, g, 490, 265, 220, 36, 10);
  form(band, g, p => { p.moveTo(515, 185); p.quadraticCurveTo(600, 60, 685, 185); });
  fill(amber, g, 600, 100, 22);
  if (!big) { for (const x of [578, 622]) line(g, p => { p.moveTo(x, 185); p.lineTo(x, 265); }); fill(pale, g, 600, 450, 34); }
  swell(teal, g, 770, H - 24, big ? 4 : 7, 34);
  if (big) return;
  // a little boat and gulls
  sides(snow, g, 1000, 560, 1000, 690, 900, 690); form(orange, g, p => { p.moveTo(890, 700); p.lineTo(1100, 700); p.lineTo(1055, 755); p.lineTo(930, 755); });
  fishy(g, 150, 830, 42, orange); fishy(g, 1050, 835, 38, pink, -1);
  for (const [x, y] of [[370, 150], [830, 300], ...(fine ? [[1090, 270], [200, 420]] : [])]) line(g, p => { p.moveTo(x - 38, y); p.quadraticCurveTo(x - 18, y - 24, x, y); p.quadraticCurveTo(x + 18, y - 24, x + 38, y); });
  if (fine) { for (const [x, c] of [[360, sun], [600, rose], [840, violet]]) shell(g, x, 760, 40, c); star(orange, g, 470, 750, 40); star(orange, g, 730, 752, 40); fishy(g, 500, 840, 34, sun); fishy(g, 720, 845, 34, lilac, -1); }
}
function treehouse(g, rng, big, fine) {
  const t = int(rng, 0, 2), roof = [red, violet, teal][t];
  sunny(g, 1070, 130, big ? 80 : 68);
  ground(grass, g, 750, 22);
  // trunk, leafy crown, then the little house
  form(brown, g, p => { p.moveTo(450, 800); p.quadraticCurveTo(530, 700, 510, 480); p.lineTo(690, 480); p.quadraticCurveTo(670, 700, 750, 800); });
  for (const [x, y, r] of [[350, 330, 170], [850, 330, 170], [480, 190, 160], [720, 190, 160], [600, 320, 200]]) fill(green, g, x, y, r);
  flat(wood, g, 360, 495, 480, 42, 10);
  flat(cream, g, 450, 300, 300, 195, 8);
  if (fine) for (let i = 0; i < 4; i++) for (const x of [455, 690]) flat(wood, g, x, 310 + i * 46, 55, 40, 6);
  sides(roof, g, 405, 310, 600, 150, 795, 310);
  form(blue, g, p => { p.moveTo(560, 495); p.lineTo(560, 410); p.quadraticCurveTo(600, 355, 640, 410); p.lineTo(640, 495); });
  for (const x of big ? [500] : [500, 700]) { fill(sun, g, x, 390, 36); line(g, p => { p.moveTo(x - 36, 390); p.lineTo(x + 36, 390); }); }
  // ladder and swing
  for (const x of [770, 835]) flat(wood, g, x - 10, 535, 20, 275, 8);
  for (let y = 585; y < 790; y += big ? 100 : 60) flat(sand, g, 770, y, 65, 22, 8);
  for (const x of [270, 360]) line(g, p => { p.moveTo(x, 440); p.lineTo(x, 680); });
  flat(orange, g, 245, 680, 140, 34, 12);
  if (big) return;
  cloud(g, 150, 120, 80);
  for (const x of [120, 210, 960, 1080]) flower(g, x, 800, 40, x % 2 ? pink : violet);
  butterfly(g, 1040, 420, 50, orange, violet);
  if (fine) { for (const [x, y] of [[300, 280], [430, 130], [740, 130], [920, 280], [380, 400], [840, 420]]) fill(red, g, x, y, 26); butterfly(g, 140, 420, 46, pink, sun); for (const x of [320, 940, 1140]) flower(g, x, 840, 34, sun); sides(amber, g, 600, 190, 625, 235, 600, 270, 575, 235); for (const x of [560, 690]) { fill(amber, g, x, 850, 55, 30); flower(g, x, 830, 30, snow); } }
}
const moon = (g, x, y, r) => { fill(sun, g, x, y, r); for (const [dx, dy, k] of [[-0.35, -0.25, 0.27], [0.35, 0.1, 0.3], [-0.2, 0.45, 0.25]]) fill(amber, g, x + dx * r, y + dy * r, r * k); };
const S = { when: ['summer'] };
export const SUMMER = [
  page('icecreamvan', 'Ice Cream Van', 'An ice cream van!', ['vehicles', 'food', 'seasons'], sky, icecreamvan, S),
  page('sandcastle', 'Sandcastle', 'A sandcastle!', ['seasons'], sky, sandcastle, S),
  page('camping', 'Camping', 'Camping under the stars.', ['seasons', 'nature'], night, camping, S),
  page('picnic', 'Picnic', 'A picnic under a tree!', ['seasons', 'food'], sky, picnic, S),
  page('sunflowers', 'Sunflowers', 'Tall sunflowers!', ['nature', 'seasons'], sky, sunflowers, S),
  page('sailing', 'Sailing Boat', 'A sailing boat!', ['vehicles', 'seasons'], sky, sailing, S),
  page('lemonade', 'Lemonade Stall', 'Cool lemonade!', ['seasons', 'food'], sky, lemonade, S),
  page('airballoons', 'Hot Air Balloons', 'Up, up and away!', ['vehicles', 'seasons'], sky, airballoons, S),
  page('fruits', 'Summer Fruits', 'Juicy summer fruits!', ['seasons', 'food'], cream, fruits, S),
  page('paddling', 'Paddling Pool', 'Splash in the pool!', ['seasons', 'animals'], sky, paddling, S),
  page('fireflies', 'Fireflies', 'Fireflies are glowing.', ['nature', 'animals', 'seasons'], night, fireflies, S),
  page('dolphins', 'Dolphins', 'Leaping dolphins!', ['animals', 'nature', 'seasons'], sky, dolphins, S),
  page('peacock', 'Peacock in the Rain', 'A peacock dances in the rain.', ['birds', 'nature', 'seasons'], '#c9d4ee', peacock, S),
  page('lighthouse', 'Lighthouse', 'A lighthouse by the sea!', ['seasons'], sky, lighthouse, S),
  page('fishingtrip', 'Fishing Trip', 'Fishing together.', ['festivals', 'seasons'], sky, fishingtrip, { when: ['fathers', 'summer'] }),
  page('treehouse', 'Tree House', 'Up to the tree house!', ['seasons', 'nature'], sky, treehouse, S),
  page('elephant', 'Water Hole', 'Splash, elephant!', ['animals', 'nature'], sky, elephant, S),
  page('flowerwheel', 'Big Flower', 'A big round flower.', ['patterns', 'nature'], pale, flowerwheel, S),
  page('rowingrace', 'Rowing Race', 'Row, row, row!', ['vehicles', 'seasons'], sky, rowingrace, S),
];
