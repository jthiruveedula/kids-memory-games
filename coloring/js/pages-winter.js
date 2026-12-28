// Winter: snow, and the festivals that fall in it.
import { int } from '../../js/engine/random.js';
import { H, TAU, W, at, dot, line, tint } from './pen.js';
import { bloom, bunny, cloud, fill, flat, form, ground, leaf, page, petal, pine, poly, present, sides, smile, star } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86';

// ---- shared bits ----
// Six forked arms with a round heart, so it reads as snow. Spots are fixed clear places.
function snowflake(g, x, y, r) {
  const arm = [[0.3, -0.17], [0.52, -0.14], [0.6, -0.4], [0.8, -0.3], [0.73, -0.13], [1, -0.13], [1, 0.13], [0.73, 0.13], [0.8, 0.3], [0.6, 0.4], [0.52, 0.14], [0.3, 0.17]];
  form(pale, g, p => { for (let i = 0; i < 6; i++) { const t = i * TAU / 6 - Math.PI / 2, c = Math.cos(t), n = Math.sin(t); for (const [u, v] of arm) p.lineTo(x + (c * u - n * v) * r, y + (n * u + c * v) * r); } });
  fill(snow, g, x, y, r * 0.24);
}
const flakes = (g, spots, r) => { for (const [x, y] of spots) snowflake(g, x, y, r); };
// A soft rounded band of snow or icing: flat along the top, scalloped underneath.
const drip = (colour, g, x, y, w, deepness, n) => form(colour, g, p => {
  p.moveTo(x, y); p.lineTo(x + w, y);
  for (let i = n; i > 0; i--) p.quadraticCurveTo(x + (i - 0.5) * w / n, y + deepness * 2, x + (i - 1) * w / n, y);
});
const flame = (g, x, y, s) => {
  form(orange, g, p => { p.moveTo(x, y - s * 2); p.bezierCurveTo(x + s * 0.3, y - s * 1.3, x + s, y - s, x + s * 0.8, y - s * 0.45); p.bezierCurveTo(x + s * 0.6, y + s * 0.12, x - s * 0.6, y + s * 0.12, x - s * 0.8, y - s * 0.45); p.bezierCurveTo(x - s, y - s, x - s * 0.3, y - s * 1.3, x, y - s * 2); });
};
const inner = (g, x, y, s) => fill(sun, g, x, y - s * 0.6, s * 0.36, s * 0.48);
// A round soft body with two eyes, used by the animals.
const eyes = (g, x, y, gap, r) => { dot(g, x - gap, y, r); dot(g, x + gap, y, r); };

// ---- penguins on ice ----
function penguin(g, x, y, s, hat, fine) {
  for (const d of [-1, 1]) fill(orange, g, x + d * s * 0.36, y - s * 0.02, s * 0.32, s * 0.14, d * 0.12);
  for (const d of [-1, 1]) petal(coal, g, x + d * s * 0.62, y - s * 1.3, s * 1.05, s * 0.34, d * 2.45);
  fill(coal, g, x, y - s, s * 0.8, s);
  form(snow, g, p => { p.moveTo(x, y - s * 1.5); p.bezierCurveTo(x + s * 0.34, y - s * 1.82, x + s * 0.74, y - s * 1.36, x + s * 0.46, y - s * 1.08); p.bezierCurveTo(x + s * 0.78, y - s * 0.5, x + s * 0.55, y - s * 0.14, x, y - s * 0.14); p.bezierCurveTo(x - s * 0.55, y - s * 0.14, x - s * 0.78, y - s * 0.5, x - s * 0.46, y - s * 1.08); p.bezierCurveTo(x - s * 0.74, y - s * 1.36, x - s * 0.34, y - s * 1.82, x, y - s * 1.5); });
  eyes(g, x, y - s * 1.39, s * 0.22, s * 0.08);
  sides(amber, g, x - s * 0.18, y - s * 1.24, x + s * 0.18, y - s * 1.24, x, y - s * 0.98);
  if (!hat) return;
  form(hat, g, p => { p.moveTo(x - s * 0.62, y - s * 1.74); p.bezierCurveTo(x - s * 0.5, y - s * 2.36, x + s * 0.5, y - s * 2.36, x + s * 0.62, y - s * 1.74); });
  fill(snow, g, x, y - s * 2.25, s * 0.2);
  if (fine) { flat(hat, g, x - s * 0.6, y - s * 0.93, s * 1.2, s * 0.22, s * 0.1); flat(hat, g, x + s * 0.2, y - s * 0.84, s * 0.26, s * 0.6, s * 0.08); }
}
function penguins(g, rng, big, fine) {
  ground(aqua, g, 690, 20);
  const hats = [red, violet, teal, rose]; const k = int(rng, 0, 3);
  if (big) {
    penguin(g, 420, 800, 265, hats[k], false); penguin(g, 870, 830, 160, hats[(k + 1) % 4], false);
    snowflake(g, 960, 220, 140); return;
  }
  sides(pale, g, 24, 706, 110, 420, 200, 520, 300, 360, 420, 710);
  sides(snow, g, 250, 430, 300, 360, 352, 450, 322, 432, 300, 462, 280, 432);
  sides(pale, g, 830, 700, 940, 380, 1020, 500, 1080, 430, 1176, 706);
  sides(snow, g, 892, 520, 940, 380, 990, 454, 962, 446, 940, 486, 918, 452);
  penguin(g, 520, 790, 205, hats[k], fine); penguin(g, 870, 800, 130, hats[(k + 1) % 4], fine); penguin(g, 190, 830, 105, hats[(k + 2) % 4], fine);
  // a fish for tea
  sides(orange, g, 1060, 840, 1140, 796, 1130, 870); fill(amber, g, 1010, 835, 70, 34); dot(g, 975, 828, 7);
  cloud(g, 660, 120, 90);
  flakes(g, [[130, 140], [330, 190], [860, 180], [1080, 130]], 50);
  if (fine) { flakes(g, [[250, 80], [430, 90], [780, 310], [980, 250], [100, 300]], 34); for (const [x, y] of [[330, 850], [700, 858]]) sides(pale, g, x - 50, y, x - 18, y - 30, x + 40, y - 22, x + 55, y + 4); }
}

// ---- sledding hill ----
function sledge(g, x, y, s, coat, rng, fine) {
  // runners, deck, then a bunny in a scarf riding it
  for (const d of [-0.55, 0.5]) flat(wood, g, x + d * s - s * 0.07, y - s * 0.15, s * 0.14, s * 0.45, 4);
  form(red, g, p => { p.moveTo(x - s * 1.15, y + s * 0.24); p.lineTo(x + s * 0.9, y + s * 0.24); p.bezierCurveTo(x + s * 1.5, y + s * 0.24, x + s * 1.5, y - s * 0.3, x + s * 1.12, y - s * 0.3); p.lineTo(x + s * 1.1, y - s * 0.13); p.bezierCurveTo(x + s * 1.28, y - s * 0.12, x + s * 1.24, y + s * 0.08, x + s * 0.92, y + s * 0.08); p.lineTo(x - s * 1.15, y + s * 0.08); });
  fill(coat, g, x - s * 0.1, y - s * 0.66, s * 0.48, s * 0.55);
  bunny(g, x - s * 0.06, y - s * 1.38, s * 0.5);
  flat(amber, g, x - s * 0.48, y - s * 1.1, s * 0.84, s * 0.2, s * 0.08);
  fill(coat, g, x + s * 0.3, y - s * 0.62, s * 0.36, s * 0.15, 0.25);
  fill(snow, g, x + s * 0.64, y - s * 0.53, s * 0.13);
  flat(sun, g, x - s * 0.9, y - s * 0.3, s * 1.75, s * 0.18, s * 0.07);
  if (fine) for (let i = 0; i < 3; i++) fill(sun, g, x - s * 0.14, y - s * 0.95 + i * s * 0.2, s * 0.06);
}
function sledding(g, rng, big, fine) {
  if (!big) { pine(g, 1030, 520, 190); pine(g, 900, 420, 110); if (fine) { pine(g, 770, 360, 70); pine(g, 1112, 600, 80); } }
  form(snow, g, p => { p.moveTo(24, 300); p.bezierCurveTo(360, 330, 640, 640, 1176, 690); p.lineTo(1176, H - 24); p.lineTo(24, H - 24); });
  const coat = [blue, teal, violet, green][int(rng, 0, 3)];
  if (big) {
    at(g, 560, 665, 1, 0.2, () => sledge(g, 0, 0, 270, coat, rng, false));
    snowflake(g, 1010, 210, 135); return;
  }
  form(grey, g, p => { p.moveTo(24, 640); p.bezierCurveTo(350, 640, 640, 900, 920, H - 24); p.lineTo(24, H - 24); });
  at(g, 590, 600, 1, 0.3, () => sledge(g, 0, 0, fine ? 205 : 215, coat, rng, fine));
  // tracks in the snow behind the sledge
  for (const [x, y] of [[130, 360], [190, 420], [110, 440]]) line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(x + 90, y + 10, x + 160, y + 48); });
  cloud(g, 640, 130, 95); star(sun, g, 160, 140, 90, 11, 0.72); fill(amber, g, 160, 140, 50);
  present(g, 190, 830, 130, 100, rose, sun);
  flakes(g, [[330, 140], [450, 240], [880, 80]], 44);
  if (fine) {
    flakes(g, [[330, 80], [510, 80], [800, 60], [970, 60], [110, 280]], 32);
    for (let i = 0; i < 6; i++) fill(pale, g, 420 + i * 120, 800 + (i % 2) * 40 - (i > 3 ? 40 : 0), 34, 14, 0.3);
  }
}

// ---- cabin in the snow ----
const pane = (g, x, y, w, h) => { flat(wood, g, x - 12, y - 12, w + 24, h + 24, 8); for (const i of [0, 1]) for (const j of [0, 1]) flat(sun, g, x + i * w / 2 + 3, y + j * h / 2 + 3, w / 2 - 6, h / 2 - 6, 5); };
function cabin(g, rng, big, fine) {
  const door = [red, teal, blue, violet][int(rng, 0, 3)];
  if (!big) { pine(g, 214, 720, 250); pine(g, 1000, 730, 230); if (fine) { pine(g, 270, 660, 110); pine(g, 955, 660, 100); } }
  ground(snow, g, 730, 26);
  flat(brown, g, 760, 170, 100, 200, 6); flat(snow, g, 744, 150, 132, 40, 18);
  if (!big) for (const [x, y, r] of [[830, 112, 34], [880, 76, 42]]) fill(grey, g, x, y, r, r * 0.8);
  flat(wood, g, 310, 420, 580, 350, 8);
  if (!big) for (let y = 470; y < 760; y += fine ? 50 : 88) line(g, p => { p.moveTo(310, y); p.lineTo(890, y); });
  sides(deep, g, 240, 440, 600, 170, 960, 440);
  form(snow, g, p => { p.moveTo(600, 135); p.lineTo(990, 432); p.quadraticCurveTo(940, 480, 900, 420); p.quadraticCurveTo(850, 440, 800, 345); p.quadraticCurveTo(750, 370, 700, 270); p.quadraticCurveTo(650, 300, 600, 215); p.quadraticCurveTo(550, 300, 500, 270); p.quadraticCurveTo(450, 370, 400, 345); p.quadraticCurveTo(350, 440, 300, 420); p.quadraticCurveTo(260, 480, 210, 432); });
  form(door, g, p => { p.moveTo(520, 770); p.lineTo(520, 600); p.arc(600, 600, 80, Math.PI, 0); p.lineTo(680, 770); });
  fill(sun, g, 652, 670, big ? 22 : 15);
  if (big) { for (const x of [350, 720]) { flat(wood, g, x - 12, 508, 154, 164, 8); flat(sun, g, x + 10, 530, 110, 120, 6); } snowflake(g, 170, 180, 130); snowflake(g, 1040, 180, 130); return; }
  pane(g, 365, 530, 115, 120); pane(g, 720, 530, 115, 120);
  for (const x of [422, 777]) { drip(snow, g, x - 75, 662, 150, 16, 3); }
  // a wreath over the door
  fill(forest, g, 600, 455, 62); fill(wood, g, 600, 455, 28);
  for (const a of [0.5, 2.6, 3.7, 5.8]) fill(red, g, 600 + Math.cos(a) * 46, 455 + Math.sin(a) * 46, 13);
  form(sand, g, p => { p.moveTo(540, 770); p.lineTo(660, 770); p.lineTo(760, H - 24); p.lineTo(440, H - 24); });
  cloud(g, 250, 110, 85);
  flakes(g, [[400, 75], [480, 150], [990, 100], [1120, 130]], 44);
  if (fine) {
    flakes(g, [[200, 195], [320, 260], [930, 230], [660, 70], [1040, 260]], 30);
    for (const [x, y, rx] of [[570, 808, 30], [640, 815, 28], [560, 855, 34], [655, 860, 32]]) fill(grey, g, x, y, rx, 17);
    for (const x of [190, 1010]) { fill(snow, g, x, 820, 62, 52); fill(snow, g, x, 750, 40); eyes(g, x, 742, 13, 5); sides(orange, g, x - 2, 754, x + 30, 762, x - 2, 768); flat(red, g, x - 36, 778, 72, 18, 8); }
  }
}

// ---- cocoa and mittens ----
function mitten(g, x, y, s, turn, colour, band, fine) {
  at(g, x, y, 1, turn, () => {
    fill(colour, g, s * 0.62, s * 0.06, s * 0.27, s * 0.5, 0.6);
    form(colour, g, p => { p.moveTo(-s * 0.62, s * 0.5); p.bezierCurveTo(-s * 0.85, -s * 1.3, s * 0.85, -s * 1.3, s * 0.62, s * 0.5); });
    flat(band, g, -s * 0.7, s * 0.44, s * 1.4, s * 0.42, s * 0.12);
    if (fine) { for (let i = -2; i <= 2; i++) line(g, p => { p.moveTo(i * s * 0.24, s * 0.48); p.lineTo(i * s * 0.24, s * 0.82); }); star(snow, g, -s * 0.06, -s * 0.24, s * 0.34, 5, 0.45); }
    else fill(band, g, -s * 0.06, -s * 0.22, s * 0.22);
  });
}
function cocoa(g, rng, big, fine) {
  const k = int(rng, 0, 2), mug = [red, teal, violet][k], mit = [blue, rose, green][k];
  if (!big) {
    flat(wood, g, 70, 40, 560, 450, 16); flat(pale, g, 100, 70, 500, 390, 8);
    form(snow, g, p => { p.moveTo(100, 390); p.quadraticCurveTo(240, 320, 380, 400); p.quadraticCurveTo(480, 350, 600, 390); p.lineTo(600, 460); p.lineTo(100, 460); });
    pine(g, 220, 390, 130); pine(g, 500, 400, 100);
    line(g, p => { p.moveTo(350, 70); p.lineTo(350, 460); p.moveTo(100, 250); p.lineTo(600, 250); });
  }
  flat(sand, g, 30, 700, 1140, 170, 16);
  // mug, handle first
  fill(mug, g, 810, 520, 140, 130); fill(sand, g, 810, 520, 72, 66);
  form(mug, g, p => { p.moveTo(400, 370); p.lineTo(800, 370); p.lineTo(780, 700); p.quadraticCurveTo(770, 760, 700, 760); p.lineTo(500, 760); p.quadraticCurveTo(430, 760, 420, 700); });
  fill(mug, g, 600, 370, 200, 52); fill(brown, g, 600, 370, 170, 36);
  for (const [x, y, w] of big ? [[545, 352, 80], [650, 360, 70]] : [[520, 355, 64], [592, 368, 60], [660, 350, 68]]) flat(snow, g, x - w / 2, y - 30, w, 52, 18);
  // a heart on the mug
  form(cream, g, p => { p.moveTo(600, 660); p.bezierCurveTo(440, 560, 540, 450, 600, 530); p.bezierCurveTo(660, 450, 760, 560, 600, 660); });
  for (const [x, lean] of big ? [[520, -1], [690, 1]] : [[500, -1], [600, 1], [700, -1]]) form(grey, g, p => { p.moveTo(x, 310); p.bezierCurveTo(x - 60 * lean, 240, x + 50 * lean, 200, x, 110); p.bezierCurveTo(x + 110 * lean, 190, x - 10 * lean, 250, x + 46, 310); });
  if (big) { mitten(g, 210, 650, 165, -0.22, mit, sun, false); mitten(g, 1020, 660, 140, 0.25, mit, sun, false); return; }
  mitten(g, 200, 680, 135, -0.25, mit, sun, fine); mitten(g, 345, 745, 95, 0.3, mit, sun, fine);
  // biscuits on a plate
  fill(pale, g, 990, 780, 170, 62);
  for (const [x, y] of [[915, 768], [1065, 765], [990, 790]]) { fill(wood, g, x, y, 62, 40); for (const [dx, dy] of [[-24, -6], [18, -12], [4, 14]]) fill(brown, g, x + dx, y + dy, 10); }
  star(sun, g, 1010, 160, 100);
  flakes(g, [[830, 90], [1100, 320]], 48);
  if (fine) {
    for (let x = 80; x < 1150; x += 96) fill(rose, g, x, 857, 18, 10);
    flakes(g, [[860, 190], [890, 330], [1090, 330], [820, 80]], 32);
    for (const [x, y] of [[760, 800], [830, 835]]) star(amber, g, x, y, 38, 5);
  }
}

// ---- robin on a snowy branch ----
function robinBird(g, x, y, s, fine) {
  for (const d of [-0.28, 0.2]) line(g, p => { p.moveTo(x + d * s, y - s * 0.3); p.lineTo(x + d * s, y + s * 0.04); p.moveTo(x + (d - 0.14) * s, y + s * 0.08); p.lineTo(x + d * s, y); p.lineTo(x + (d + 0.14) * s, y + s * 0.08); });
  form(wood, g, p => { p.moveTo(x - s * 0.5, y - s * 0.75); p.lineTo(x - s * 1.28, y - s * 1.06); p.lineTo(x - s * 1.38, y - s * 0.72); p.lineTo(x - s * 0.4, y - s * 0.42); });
  form(brown, g, p => { p.moveTo(x - s * 0.8, y - s * 0.75); p.bezierCurveTo(x - s * 0.55, y - s * 1.35, x - s * 0.2, y - s * 1.25, x - s * 0.02, y - s * 1.55); p.bezierCurveTo(x + s * 0.3, y - s * 2.15, x + s * 1.1, y - s * 1.85, x + s * 0.98, y - s * 1.25); p.bezierCurveTo(x + s * 1.02, y - s * 0.5, x + s * 0.45, y - s * 0.2, x - s * 0.05, y - s * 0.22); p.bezierCurveTo(x - s * 0.5, y - s * 0.25, x - s * 0.7, y - s * 0.45, x - s * 0.8, y - s * 0.75); });
  form(red, g, p => { p.moveTo(x + s * 0.3, y - s * 1.56); p.bezierCurveTo(x + s * 0.6, y - s * 1.7, x + s * 1, y - s * 1.55, x + s * 0.98, y - s * 1.25); p.bezierCurveTo(x + s * 1.02, y - s * 0.6, x + s * 0.55, y - s * 0.24, x + s * 0.02, y - s * 0.22); p.bezierCurveTo(x + s * 0.45, y - s * 0.6, x, y - s * 1.2, x + s * 0.3, y - s * 1.56); });
  form(wood, g, p => { p.moveTo(x + s * 0.12, y - s * 1.06); p.bezierCurveTo(x - s * 0.2, y - s * 0.45, x - s * 0.8, y - s * 0.55, x - s * 1.12, y - s * 0.72); p.bezierCurveTo(x - s * 0.7, y - s * 1.2, x - s * 0.2, y - s * 1.3, x + s * 0.12, y - s * 1.06); });
  if (fine) for (const k of [0, 0.24]) line(g, p => { p.moveTo(x - s * 0.8 + k * s, y - s * 0.76); p.quadraticCurveTo(x - s * 0.4 + k * s, y - s * 0.72, x - s * 0.1 + k * s, y - s * 0.92); });
  sides(amber, g, x + s * 0.93, y - s * 1.68, x + s * 1.36, y - s * 1.5, x + s * 0.96, y - s * 1.38);
  dot(g, x + s * 0.62, y - s * 1.6, s * 0.09);
}
const holly = (g, x, y, s, turn) => at(g, x, y, 1, turn, () => {
  form(forest, g, p => { p.moveTo(0, 0); p.quadraticCurveTo(s * 0.25, -s * 0.1, s * 0.2, -s * 0.45); p.quadraticCurveTo(s * 0.45, -s * 0.4, s * 0.55, -s * 0.65); p.quadraticCurveTo(s * 0.25, -s * 0.7, 0, -s * 1.15); p.quadraticCurveTo(-s * 0.25, -s * 0.7, -s * 0.55, -s * 0.65); p.quadraticCurveTo(-s * 0.45, -s * 0.4, -s * 0.2, -s * 0.45); p.quadraticCurveTo(-s * 0.25, -s * 0.1, 0, 0); });
  line(g, p => { p.moveTo(0, 0); p.lineTo(0, -s * 0.8); });
});
function robin(g, rng, big, fine) {
  form(brown, g, p => { p.moveTo(24, 640); p.bezierCurveTo(360, 670, 760, 610, 1150, 540); p.quadraticCurveTo(1185, 575, 1150, 600); p.bezierCurveTo(800, 700, 400, 760, 24, 750); });
  if (!big) form(brown, g, p => { p.moveTo(760, 640); p.quadraticCurveTo(880, 760, 1060, 780); p.lineTo(1070, 815); p.quadraticCurveTo(840, 810, 660, 665); });
  form(snow, g, p => { p.moveTo(24, 652); p.bezierCurveTo(90, 610, 170, 630, 240, 650); p.bezierCurveTo(230, 690, 170, 668, 140, 690); p.bezierCurveTo(100, 712, 70, 670, 24, 685); });
  form(snow, g, p => { p.moveTo(790, 605); p.bezierCurveTo(860, 550, 1050, 510, 1150, 542); p.bezierCurveTo(1130, 590, 1070, 560, 1040, 600); p.bezierCurveTo(990, 630, 970, 580, 920, 610); p.bezierCurveTo(870, 650, 840, 595, 790, 605); });
  const x = 480 + int(rng, -25, 25);
  robinBird(g, x, 650, big ? 270 : 230, fine);
  if (big) { holly(g, 940, 540, 190, -0.5); holly(g, 1000, 545, 190, 0.8); for (const [bx, by] of [[905, 545], [1010, 565]]) fill(red, g, bx, by, 55); snowflake(g, 190, 200, 140); return; }
  for (const [hx, hy] of [[985, 530], [170, 745]]) {
    for (const t of hy > 700 ? [-2, 2.4, 3.6] : [-0.9, 0.3, 1.2]) holly(g, hx, hy, 130, t);
    for (const [dx, dy] of [[-30, 2], [26, -6], [2, 30]]) fill(red, g, hx + dx, hy + dy, 30);
  }
  flakes(g, [[100, 130], [110, 330], [460, 100], [860, 130], [1080, 250], [950, 260]], 46);
  if (fine) { flakes(g, [[240, 210], [640, 80], [800, 230], [1090, 90], [300, 850], [560, 850]], 32); for (const [bx, by] of [[1040, 830], [1085, 850]]) fill(red, g, bx, by, 26); cloud(g, 270, 110, 70); }
}

// ---- polar bear and cub ----
function bear(g, x, y, s, scarf, fine, big) {
  // sitting, facing us
  for (const d of [-1, 1]) fill(snow, g, x + d * s * 0.62, y - s * 0.3, s * 0.42, s * 0.36);
  fill(snow, g, x, y - s * 0.82, s * 0.72, s * 0.8);
  if (!big) fill(cream, g, x, y - s * 0.7, s * 0.42, s * 0.5);
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.32, y - s * 0.55, s * 0.22, s * 0.5, d * -0.1); fill(snow, g, x + d * s * 0.62, y - s * 0.14, s * 0.3, s * 0.22); }
  if (fine) for (const d of [-1, 1]) { fill(blush, g, x + d * s * 0.62, y - s * 0.12, s * 0.13, s * 0.1); for (const k of [-0.16, 0, 0.16]) fill(blush, g, x + d * s * 0.62 + k * s, y - s * 0.27, s * 0.055); }
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.48, y - s * 2.15, s * 0.21); if (!big) fill(blush, g, x + d * s * 0.48, y - s * 2.15, s * 0.11); }
  fill(snow, g, x, y - s * 1.7, s * 0.62, s * 0.55);
  fill(cream, g, x, y - s * 1.52, s * 0.33, s * 0.26);
  eyes(g, x, y - s * 1.8, s * 0.27, s * 0.065);
  fill(coal, g, x, y - s * 1.62, s * 0.12, s * 0.085);
  line(g, p => { p.moveTo(x, y - s * 1.54); p.lineTo(x, y - s * 1.45); p.moveTo(x - s * 0.13, y - s * 1.4); p.quadraticCurveTo(x, y - s * 1.34, x + s * 0.13, y - s * 1.4); });
  flat(scarf, g, x - s * 0.52, y - s * 1.3, s * 1.04, s * 0.24, s * 0.1);
  flat(scarf, g, x + s * 0.14, y - s * 1.12, s * 0.26, s * 0.6, s * 0.08);
  if (fine) for (const k of [-0.95, -0.72]) line(g, p => { p.moveTo(x + s * 0.14, y + k * s); p.lineTo(x + s * 0.4, y + k * s); });
}
function polarbear(g, rng, big, fine) {
  if (!big) {
    for (const [c, y, lift] of [[teal, 170, 0], [aqua, 250, 30], [lilac, 330, 10]]) form(c, g, p => { p.moveTo(24, y); p.bezierCurveTo(300, y - 140 - lift, 700, y + 100, 1176, y - 120); p.lineTo(1176, y - 60); p.bezierCurveTo(700, y + 160, 300, y - 80 - lift, 24, y + 60); });
    sides(pale, g, 24, 730, 90, 520, 180, 590, 250, 480, 360, 730);
    sides(pale, g, 900, 730, 1010, 500, 1080, 570, 1176, 500, 1176, 730);
  }
  ground(snow, g, 710, 18);
  const scarf = [red, blue, violet, green][int(rng, 0, 3)];
  if (big) { bear(g, 450, 830, 290, scarf, false, true); bear(g, 920, 850, 165, sun, false, true); return; }
  form(blue, g, p => { p.moveTo(24, 830); p.bezierCurveTo(200, 790, 330, 830, 380, H - 24); p.lineTo(24, H - 24); });
  bear(g, 520, 815, 250, scarf, fine); bear(g, 930, 830, 150, scarf === blue ? rose : sun, fine);
  fill(orange, g, 150, 852, 55, 20); sides(orange, g, 195, 852, 235, 830, 232, 870);
  flakes(g, [[110, 380], [280, 260], [880, 320], [1090, 390]], 46);
  if (fine) { flakes(g, [[180, 450], [260, 430], [960, 420], [790, 120], [100, 80], [1110, 280]], 32); for (const [x, y, r] of [[840, 200, 30], [260, 90, 34], [1010, 230, 26]]) star(sun, g, x, y, r); }
}

// ---- skating pond ----
function skate(g, x, y, s, colour, rng, fine) {
  for (const d of [-0.45, 0.5]) flat(grey, g, x + d * s - s * 0.09, y - s * 0.3, s * 0.18, s * 0.34, 4);
  form(grey, g, p => { p.moveTo(x - s * 0.9, y); p.lineTo(x + s * 0.85, y); p.bezierCurveTo(x + s * 1.35, y - s * 0.02, x + s * 1.3, y - s * 0.4, x + s * 1.02, y - s * 0.34); p.bezierCurveTo(x + s * 1.2, y - s * 0.16, x + s * 1.2, y + s * 0.16, x + s * 0.8, y + s * 0.18); p.lineTo(x - s * 0.9, y + s * 0.18); });
  flat(coal, g, x - s * 0.72, y - s * 0.44, s * 1.5, s * 0.18, 4);
  form(colour, g, p => { p.moveTo(x - s * 0.72, y - s * 0.42); p.lineTo(x - s * 0.68, y - s * 1.75); p.lineTo(x + s * 0.12, y - s * 1.75); p.quadraticCurveTo(x + s * 0.1, y - s * 1.05, x + s * 0.5, y - s * 0.98); p.quadraticCurveTo(x + s * 0.92, y - s * 0.9, x + s * 0.88, y - s * 0.42); });
  flat(snow, g, x - s * 0.8, y - s * 1.98, s * 1.02, s * 0.32, s * 0.14);
  for (const k of fine ? [-1.5, -1.28, -1.06] : [-1.45, -1.1]) { fill(sun, g, x - s * 0.06, y + k * s, s * 0.085); line(g, p => { p.moveTo(x - s * 0.06, y + k * s); p.lineTo(x - s * 0.36, y + (k - 0.1) * s); }); }
  if (fine) { line(g, p => { p.moveTo(x - s * 0.48, y - s * 0.44); p.quadraticCurveTo(x - s * 0.34, y - s * 0.75, x - s * 0.7, y - s * 0.9); }); star(snow, g, x - s * 0.26, y - s * 0.68, s * 0.15); }
}
function skating(g, rng, big, fine) {
  const k = int(rng, 0, 2), a = [red, violet, teal][k], b = [rose, blue, orange][k];
  if (big) {
    fill(pale, g, 600, 740, 570, 130);
    skate(g, 360, 760, 260, a, rng, false); skate(g, 850, 800, 210, b, rng, false);
    snowflake(g, 930, 190, 140); return;
  }
  pine(g, 170, 440, 190); pine(g, 1022, 450, 200); pine(g, 280, 400, 110); pine(g, 910, 400, 100);
  ground(snow, g, 440, 30);
  fill(pale, g, 600, 690, 565, 185);
  skate(g, 420, 740, 215, a, rng, fine); skate(g, 850, 790, 170, b, rng, fine);
  for (const [x, y, w] of [[120, 690, 90], [930, 610, 130], [150, 760, 130], ...(fine ? [[600, 840, 120], [1030, 700, 90], [240, 620, 100]] : [])]) line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(x + w / 2, y + 26, x + w, y - 6); });
  sunny2(g, 600, 120, 62);
  cloud(g, 350, 140, 80); cloud(g, 860, 140, 80);
  flakes(g, [[480, 250], [720, 250], [470, 70], [730, 70]], 40);
  if (fine) flakes(g, [[600, 300], [400, 230], [790, 230], [470, 60], [740, 60]], 30);
}
const sunny2 = (g, x, y, r) => { star(amber, g, x, y, r * 1.45, 11, 0.74); fill(sun, g, x, y, r); smile(g, x, y, r * 0.85); };

// ---- igloo ----
function igloo(g, rng, big, fine) {
  const hats = [red, violet, teal, rose], k = int(rng, 0, 3);
  ground(snow, g, 700, 16);
  if (!big) { sides(pale, g, 30, 704, 210, 360, 400, 700); sides(pale, g, 820, 700, 1010, 330, 1176, 704); star(sun, g, 110, 110, 62); }
  const cx = big ? 500 : 520, base = 790, rx = big ? 440 : 400, ry = big ? 570 : 500, rows = big ? 2 : fine ? 5 : 4;
  const half = y => rx * Math.sqrt(Math.max(0, 1 - ((base - y) / ry) ** 2));
  for (let j = 0; j < rows; j++) {
    const y0 = base - j * ry / rows, y1 = base - (j + 1) * ry / rows, m = big ? 2 : Math.max(1, (fine ? 6 : 4) - j);
    for (let i = 0; i < m; i++) {
      const u = i / m * 2 - 1, v = (i + 1) / m * 2 - 1;
      form((i + j) % 2 ? pale : snow, g, p => {
        for (let q = 0; q <= 6; q++) { const y = y0 + (y1 - y0) * q / 6; p.lineTo(cx + u * half(y), y); }
        for (let q = 6; q >= 0; q--) { const y = y0 + (y1 - y0) * q / 6; p.lineTo(cx + v * half(y), y); }
      });
    }
  }
  const door = (r, colour) => form(colour, g, p => { p.moveTo(cx - r, 830); p.lineTo(cx - r, 830 - r); p.arc(cx, 830 - r, r, Math.PI, 0); p.lineTo(cx + r, 830); });
  door(big ? 190 : 155, blue); door(big ? 115 : 92, coal);
  penguin(g, big ? 985 : 995, 820, big ? 135 : 120, hats[k], fine);
  if (big) return;
  snowflake(g, 290, 120, 46); snowflake(g, 790, 100, 46); snowflake(g, 1060, 160, 40);
  if (fine) { for (const [x, y] of [[190, 230], [440, 90], [640, 170], [920, 220]]) snowflake(g, x, y, 32); for (const x of [90, 190]) fill(snow, g, x, 800, 48, 34); }
}

// ---- snowy owl ----
function snowowl(g, rng, big, fine) {
  const k = int(rng, 0, 1), eye = [amber, sun][k];
  fill(sun, g, 960, 210, big ? 150 : 130);
  if (!big) { pine(g, 170, 780, 190); pine(g, 1070, 800, 130); for (const [x, y, r] of [[120, 120, 44], [320, 220, 34], [780, 80, 36], [1110, 440, 34]]) star(sun, g, x, y, r); }
  flat(brown, g, 24, 700, 1152, 90, 40);
  fill(snow, g, 560, 420, 245, 315);
  form(cream, g, p => p.ellipse(560, 525, 150, 195, 0, 0, TAU));
  if (!big) for (let j = 0; j < (fine ? 4 : 2); j++) for (const d of j % 2 ? [-50, 50] : [-90, 0, 90]) fill(grey, g, 560 + d, 425 + j * (fine ? 68 : 110), 26, 17);
  for (const d of [-1, 1]) form(pale, g, p => { p.moveTo(560 + d * 185, 330); p.bezierCurveTo(560 + d * 330, 430, 560 + d * 300, 640, 560 + d * 190, 710); p.bezierCurveTo(560 + d * 150, 590, 560 + d * 140, 460, 560 + d * 185, 330); });
  for (const d of [-1, 1]) { fill(pale, g, 560 + d * 92, 260, 100); fill(eye, g, 560 + d * 88, 262, 62); fill(coal, g, 560 + d * 82, 266, 36); dot(g, 560 + d * 82 - 12, 252, 12); }
  sides(orange, g, 522, 322, 598, 322, 560, 396);
  for (const d of [-90, 90]) for (const t of [-34, 0, 34]) fill(amber, g, 560 + d + t, 712, 19, 34);
  for (const [x, y] of [[190, 706], [930, 706]]) form(snow, g, p => { p.moveTo(x - 130, y + 4); p.quadraticCurveTo(x - 60, y - 55, x + 10, y - 20); p.quadraticCurveTo(x + 90, y - 45, x + 130, y + 4); p.quadraticCurveTo(x, y + 40, x - 130, y + 4); });
  if (fine) for (const [x, y] of [[300, 80], [1000, 420], [150, 320], [1100, 80], [300, 850], [800, 850]]) snowflake(g, x, y, 32);
}

// ---- warm hats and scarves ----
function woolly(g, x, y, s, colour, band, fine) {
  fill(band, g, x, y - s * 1.05, s * 0.32);
  form(colour, g, p => { p.moveTo(x - s, y); p.bezierCurveTo(x - s, y - s * 1.3, x + s, y - s * 1.3, x + s, y); });
  flat(band, g, x - s * 1.12, y - s * 0.1, s * 2.24, s * 0.5, s * 0.16);
  if (fine) for (const d of [-0.45, 0, 0.45]) star(sun, g, x + d * s, y - s * 0.48, s * 0.2);
}
function woollens(g, rng, big, fine) {
  const c = [red, teal, violet, amber, blue, rose], k = int(rng, 0, 5), col = i => c[(i + k) % 6];
  flat(wood, g, 30, 90, 1140, 70, 24);
  const scarf = (x, w, h, n, colour) => {
    for (let i = 0; i < n; i++) flat(i % 2 ? snow : colour, g, x, 130 + i * h / n, w, h / n, 8);
    for (let i = 0; i < (big ? 0 : 3); i++) flat(colour, g, x + i * w / 3, 130 + h, w / 3, 60, 8);
  };
  if (big) {
    scarf(90, 170, 640, 4, col(0));
    woolly(g, 560, 500, 220, col(1), col(2), false);
    for (const [x, t] of [[870, -0.15], [1060, 0.15]]) mitten(g, x, 430, 110, t, col(3), snow, false);
    present(g, 700, 860, 360, 200, green, sun);
    return;
  }
  flat(brown, g, 40, 800, 1120, 70, 14);
  scarf(80, 110, 520, fine ? 8 : 5, col(0)); scarf(1010, 110, 450, fine ? 7 : 4, col(3));
  for (const [x, i] of [[370, 1], [660, 2]]) { line(g, p => { p.moveTo(x, 160); p.lineTo(x, 200); }); woolly(g, x, 370, 120, col(i), col(i + 3), fine); }
  for (const [x, t] of [[860, -0.1], [950, 0.1]]) mitten(g, x, 300, 56, t, col(4), snow, fine);
  for (const [x, i] of [[330, 5], [480, 5], [700, 2], [850, 2]]) {
    form(col(i), g, p => { p.moveTo(x - 55, 560); p.lineTo(x + 40, 560); p.lineTo(x + 40, 700); p.quadraticCurveTo(x + 110, 705, x + 105, 770); p.lineTo(x - 55, 770); });
    flat(snow, g, x - 66, 540, 118, 46, 16); flat(coal, g, x - 62, 766, 176, 38, 12);
    if (fine) { star(sun, g, x - 8, 648, 30); for (let j = 0; j < 3; j++) fill(cream, g, x - 30 + j * 56, 785, 11); }
  }
}

// ---- snow globe ----
function snowglobe(g, rng, big, fine) {
  const base = [red, teal, violet, blue][int(rng, 0, 3)];
  fill(pale, g, 600, 390, 360);
  form(snow, g, p => { p.moveTo(285, 560); p.quadraticCurveTo(450, 500, 600, 560); p.quadraticCurveTo(760, 610, 915, 560); p.arc(600, 390, 358, 0.495, Math.PI - 0.495); });
  if (big) {
    pine(g, 450, 560, 200);
    fill(snow, g, 720, 530, 110); fill(snow, g, 720, 370, 75); eyes(g, 720, 355, 26, 10); sides(orange, g, 716, 375, 780, 395, 716, 405); flat(red, g, 650, 424, 140, 34, 14);
  } else {
    pine(g, 385, 560, 130); pine(g, 830, 550, 120);
    flat(cream, g, 510, 420, 200, 160, 6); sides(deep, g, 480, 430, 610, 300, 740, 430); flat(brown, g, 580, 495, 60, 85, 8);
    for (const x of [530, 660]) flat(sun, g, x - 4, 460, 38, 38, 4);
    form(snow, g, p => { p.moveTo(610, 278); p.lineTo(765, 425); p.quadraticCurveTo(720, 450, 700, 400); p.quadraticCurveTo(660, 410, 610, 345); p.quadraticCurveTo(560, 410, 520, 400); p.quadraticCurveTo(500, 450, 455, 425); });
    fill(snow, g, 790, 600, 58); fill(snow, g, 790, 525, 40); eyes(g, 790, 518, 13, 5); sides(orange, g, 787, 530, 820, 540, 787, 545); flat(red, g, 754, 555, 72, 17, 8);
    flakes(g, [[470, 180], [720, 160], [860, 290], [340, 290]], 40);
    if (fine) { flakes(g, [[590, 110], [400, 180], [560, 230], [800, 180]], 27); for (const [x, y] of [[430, 640], [500, 670], [640, 650]]) fill(pale, g, x, y, 40, 16); }
  }
  line(g, p => p.arc(600, 390, 325, 3.5, 4.15));
  if (big) { snowflake(g, 480, 200, 70); snowflake(g, 760, 190, 60); }
  form(base, g, p => { p.moveTo(380, 690); p.lineTo(820, 690); p.lineTo(920, 866); p.lineTo(280, 866); });
  flat(sun, g, 340, 665, 520, 62, 26);
  if (big) star(sun, g, 600, 795, 62);
  else {
    for (const x of fine ? [420, 510, 600, 690, 780] : [450, 600, 750]) star(sun, g, x, 795, fine ? 36 : 48);
    flakes(g, [[110, 150], [1090, 160], [120, 500], [1080, 520]], 54);
    present(g, 130, 840, 140, 110, rose, sun); present(g, 1070, 840, 140, 110, green, amber);
    if (fine) flakes(g, [[180, 320], [1020, 330], [240, 80], [960, 70], [90, 640], [1110, 660]], 32);
  }
}

// ---- New Year fireworks ----
function burst(g, x, y, r, n, a, b, turn, rings) {
  for (let i = 0; i < n; i++) petal(a, g, x + Math.sin(turn + i / n * TAU) * r * 0.26, y - Math.cos(turn + i / n * TAU) * r * 0.26, r * 0.74, r * Math.min(0.26, 1.5 / n), turn + i / n * TAU);
  if (rings) for (let i = 0; i < n; i++) { const t = turn + (i + 0.5) / n * TAU; fill(b, g, x + Math.sin(t) * r * 0.82, y - Math.cos(t) * r * 0.82, r * 0.09); }
  star(b, g, x, y, r * 0.3, 8, 0.6, turn);
}
function fireworks(g, rng, big, fine) {
  const t = int(rng, 0, 9) / 10, k = int(rng, 0, 2), c = [rose, teal, violet, amber, blue, lime];
  const col = i => c[(i + k * 2) % 6];
  if (big) {
    burst(g, 330, 290, 250, 8, col(0), col(3), t, false); burst(g, 900, 270, 230, 7, col(1), col(4), t + 0.3, false);
    for (const [x, w, h, colour] of [[60, 330, 270, blue], [430, 300, 200, rose], [770, 370, 300, teal]]) {
      flat(colour, g, x, 870 - h, w, h, 10); flat(sun, g, x + w * 0.16, 870 - h + 50, w * 0.26, 80, 8); flat(sun, g, x + w * 0.58, 870 - h + 50, w * 0.26, 80, 8);
    }
    return;
  }
  burst(g, 330, 270, 235, 10, col(0), col(3), t, true); burst(g, 830, 230, 200, 9, col(1), col(4), t + 0.2, true); burst(g, 1030, 470, 140, 6, col(2), col(5), t, false);
  burst(g, 590, 470, 140, 6, col(3), col(0), t + 0.4, false);
  if (fine) { burst(g, 110, 520, 80, 7, col(4), col(1), t, false); for (const [x, y, r] of [[590, 90, 36], [1110, 100, 32], [90, 80, 30], [570, 300, 28], [820, 470, 30]]) star(sun, g, x, y, r); }
  const town = [[40, 170, 200], [220, 140, 270], [370, 190, 170], [570, 150, 240], [730, 200, 180], [940, 120, 260], [1070, 100, 190]];
  town.forEach(([x, w, h], i) => {
    const top = 870 - h, colour = [blue, rose, teal, violet, amber, green, navy][(i + k) % 7];
    flat(colour, g, x, top, w, h, 6);
    if (i % 2) sides(deep, g, x - 8, top + 4, x + w / 2, top - 70, x + w + 8, top + 4);
    else flat(coal, g, x - 6, top - 18, w + 12, 24, 6);
    for (let y = top + 26; y < 800; y += fine ? 66 : 92) for (const d of [0.18, 0.58]) flat(sun, g, x + w * d, y, w * 0.25, fine ? 40 : 52, 5);
  });
}

// ---- Lunar New Year dragon dance ----
function dragon(g, rng, big, fine) {
  const k = int(rng, 0, 1), skin = [red, green][k], belly = [sun, amber][k], frill = [sun, rose][k];
  ground(wood, g, 800, 10);
  const n = big ? 3 : fine ? 6 : 5, x0 = big ? 500 : 420, step = ((big ? 920 : 980) - x0) / (n - 1), r = big ? 150 : fine ? 92 : 104;
  const spot = i => [x0 + i * step, 470 + Math.sin(i * (big ? 2 : 1.3) + 2.6) * (big ? 60 : 55)];
  // poles
  for (let i = big ? 1 : 0; i < n; i++) { const [x, y] = spot(i); flat(brown, g, x - 17, y, 34, 830 - y, 10); }
  // a pointed tail with an arrow tip
  const [tx, ty] = spot(n - 1), end = Math.min(tx + r * 1.6, 1150);
  form(skin, g, p => { p.moveTo(tx, ty - r * 0.75); p.quadraticCurveTo(tx + r * 1.1, ty - r * 0.5, end - 20, ty - r * 1.05); p.quadraticCurveTo(end - 10, ty + r * 0.5, tx, ty + r * 0.8); });
  sides(frill, g, end - 62, ty - r * 0.86, end, ty - r * 1.75, end + 14, ty - r * 0.74);
  for (let i = n - 1; i >= 0; i--) {
    const [x, y] = spot(i);
    sides(frill, g, x - r * 0.55, y - r * 0.75, x + r * 0.12, y - r * 1.55, x + r * 0.55, y - r * 0.7);
    fill(skin, g, x, y, r);
    form(belly, g, p => { p.moveTo(x - r * 0.86, y + r * 0.5); p.quadraticCurveTo(x, y + r * 0.12, x + r * 0.86, y + r * 0.5); p.arc(x, y, r, 0.524, Math.PI - 0.524); });
    if (!big) star(frill, g, x, y - r * 0.2, r * 0.36, 5, 0.55);
    if (fine) for (const d of [-0.62, 0.62]) fill(frill, g, x + d * r, y, r * 0.18);
  }
  // the head
  const hx = big ? 320 : 300, hy = big ? 430 : 420, s = big ? 225 : 195;
  flat(brown, g, hx - 20, hy + s * 0.6, 40, 830 - hy - s * 0.6, 10);
  for (const [t, len] of [[-2.2, 1.05], [-1.55, 1.2], [-0.9, 1.1]]) petal(frill, g, hx + s * 0.3, hy + s * 0.2, s * len, s * 0.34, -t);
  for (const d of [-0.35, 0.3]) { flat(amber, g, hx + d * s - s * 0.07, hy - s * 1.18, s * 0.14, s * 0.6, s * 0.07); fill(amber, g, hx + d * s, hy - s * 1.18, s * 0.14); }
  fill(skin, g, hx, hy - s * 0.12, s * 0.82, s * 0.66);
  form(skin, g, p => { p.moveTo(hx - s * 0.6, hy + s * 0.5); p.quadraticCurveTo(hx - s * 0.6, hy + s * 0.95, hx, hy + s * 0.9); p.quadraticCurveTo(hx + s * 0.55, hy + s * 0.85, hx + s * 0.6, hy + s * 0.4); });
  sides(frill, g, hx - s * 0.5, hy + s * 0.75, hx - s * 0.36, hy + s * 1.3, hx - s * 0.14, hy + s * 1.02, hx + s * 0.04, hy + s * 1.36, hx + s * 0.24, hy + s * 0.78);
  form(coal, g, p => { p.moveTo(hx - s * 0.85, hy + s * 0.26); p.lineTo(hx + s * 0.6, hy + s * 0.26); p.quadraticCurveTo(hx + s * 0.2, hy + s * 0.78, hx - s * 0.5, hy + s * 0.66); });
  fill(rose, g, hx - s * 0.12, hy + s * 0.55, s * 0.27, s * 0.12);
  flat(snow, g, hx - s * 0.98, hy + s * 0.02, s * 1.65, s * 0.3, s * 0.14);
  for (let i = 1; !big && i < 6; i++) line(g, p => { p.moveTo(hx - s * 0.98 + i * s * 0.275, hy + s * 0.04); p.lineTo(hx - s * 0.98 + i * s * 0.275, hy + s * 0.3); });
  for (const d of [-0.34, 0.28]) { fill(snow, g, hx + d * s, hy - s * 0.42, s * 0.25, s * 0.28); fill(coal, g, hx + (d - 0.05) * s, hy - s * 0.38, s * 0.12); dot(g, hx + (d - 0.07) * s, hy - s * 0.39, s * 0.06); form(frill, g, p => { p.moveTo(hx + (d - 0.3) * s, hy - s * 0.62); p.quadraticCurveTo(hx + d * s, hy - s * 1.0, hx + (d + 0.3) * s, hy - s * 0.62); p.quadraticCurveTo(hx + d * s, hy - s * 0.78, hx + (d - 0.3) * s, hy - s * 0.62); }); }
  fill(belly, g, hx - s * 0.62, hy - s * 0.1, s * 0.32, s * 0.2); dot(g, hx - s * 0.74, hy - s * 0.12, s * 0.035); dot(g, hx - s * 0.52, hy - s * 0.14, s * 0.035);
  if (big) return;
  // the pearl the dragon chases
  flat(brown, g, 68, 520, 26, 310, 8); fill(sun, g, 82, 470, 58); star(orange, g, 82, 470, 34, 5, 0.55);
  for (const [x, y] of [[560, 130], [920, 140]]) { line(g, p => { p.moveTo(x, 24); p.lineTo(x, y - 75); }); fill(red, g, x, y, 90, 68); flat(sun, g, x - 40, y - 82, 80, 26, 8); flat(sun, g, x - 40, y + 56, 80, 26, 8); if (fine) for (const d of [-34, 34]) line(g, p => p.ellipse(x, y, Math.abs(d), 66, 0, -Math.PI / 2, Math.PI / 2, d < 0)); }
  if (fine) for (const [x, y] of [[90, 120], [330, 70], [740, 100], [1090, 90], [1130, 260], [420, 830], [760, 840], [1000, 850]]) bloom(g, x, y, 34, y > 500 ? rose : pink);
}

// ---- Valentine ----
function heart(colour, g, x, y, s, turn = 0) {
  at(g, x, y, 1, turn, () => form(colour, g, p => { p.moveTo(0, s * 0.9); p.bezierCurveTo(-s * 1.6, -s * 0.1, -s * 0.8, -s * 1.3, 0, -s * 0.45); p.bezierCurveTo(s * 0.8, -s * 1.3, s * 1.6, -s * 0.1, 0, s * 0.9); }));
}
function valentine(g, rng, big, fine) {
  const k = int(rng, 0, 2), env = [pink, lilac, aqua][k];
  if (big) {
    flat(cream, g, 250, 180, 700, 560, 24);
    heart(red, g, 600, 350, 150);
    form(env, g, p => { p.moveTo(150, 430); p.lineTo(600, 640); p.lineTo(1050, 430); p.lineTo(1050, 860); p.lineTo(150, 860); });
    sides(env, g, 150, 860, 600, 600, 1050, 860);
    heart(rose, g, 600, 750, 70); heart(rose, g, 150, 190, 90, -0.3); heart(rose, g, 1060, 200, 90, 0.3); return;
  }
  form(env, g, p => { p.moveTo(280, 500); p.lineTo(600, 270); p.lineTo(920, 500); });
  flat(cream, g, 330, 250, 540, 430, 18);
  heart(red, g, 600, 410, 115);
  if (fine) { heart(blush, g, 600, 405, 62); for (const [x, y] of [[390, 310], [810, 310], [390, 470], [810, 470]]) bloom(g, x, y, 36, rose); }
  else for (const x of [410, 790]) heart(rose, g, x, 340, 40);
  form(env, g, p => { p.moveTo(280, 500); p.lineTo(600, 700); p.lineTo(920, 500); p.lineTo(920, 850); p.lineTo(280, 850); });
  sides(env, g, 280, 850, 600, 660, 920, 850);
  heart(sun, g, 600, 690, 62);
  // a jug of tulips and a stamp of a present
  for (const [x, y, c] of [[80, 450, rose], [160, 390, red], [240, 470, violet]]) {
    flat(forest, g, x - 8, y + 30, 16, 660 - y, 6);
    form(c, g, p => { p.moveTo(x - 52, y - 40); p.lineTo(x - 24, y - 6); p.lineTo(x, y - 56); p.lineTo(x + 24, y - 6); p.lineTo(x + 52, y - 40); p.bezierCurveTo(x + 66, y + 58, x - 66, y + 58, x - 52, y - 40); });
  }
  form(blue, g, p => { p.moveTo(75, 660); p.lineTo(250, 660); p.quadraticCurveTo(275, 780, 225, 850); p.lineTo(100, 850); p.quadraticCurveTo(50, 780, 75, 660); });
  heart(snow, g, 162, 750, 38);
  present(g, 1060, 850, 170, 140, rose, sun);
  for (const [x, y, s, t] of [[140, 150, 70, -0.3], [360, 140, 52, 0.2], [860, 130, 62, -0.15], [1060, 200, 80, 0.3], [1070, 460, 56, -0.2], [600, 120, 44, 0]]) heart(red, g, x, y, s, t);
  if (fine) {
    for (const [x, y, s] of [[250, 260, 36], [970, 320, 34], [1120, 90, 30], [730, 200, 30], [480, 200, 30], [990, 570, 36]]) heart(pink, g, x, y, s);
    for (let x = 330; x <= 870; x += 90) fill(snow, g, x, 828, 13);
  }
}

// ---- gingerbread house and fireside stockings ----
const sweet = (g, x, y, r, a) => { fill(a, g, x, y, r); fill(snow, g, x, y, r * 0.45); };
function cane2(g, x, y, s, turn) {
  at(g, x, y, 1, turn, () => {
    form(snow, g, p => { p.moveTo(-s * 0.26, 0); p.lineTo(-s * 0.26, -s * 1.5); p.bezierCurveTo(-s * 0.26, -s * 2.35, s * 1.1, -s * 2.35, s * 1.1, -s * 1.5); p.lineTo(s * 0.58, -s * 1.5); p.bezierCurveTo(s * 0.58, -s * 1.82, s * 0.26, -s * 1.82, s * 0.26, -s * 1.5); p.lineTo(s * 0.26, 0); });
    for (const k of [0.12, 0.9]) sides(red, g, -s * 0.26, -k * s, s * 0.26, -(k + 0.22) * s, s * 0.26, -(k + 0.66) * s, -s * 0.26, -(k + 0.44) * s);
  });
}
function gingerman(g, x, y, s) {
  form(wood, g, p => { p.moveTo(x - s * 0.22, y - s * 1.32); p.bezierCurveTo(x - s * 0.62, y - s * 2.1, x + s * 0.62, y - s * 2.1, x + s * 0.22, y - s * 1.32); p.lineTo(x + s * 0.75, y - s * 1.25); p.quadraticCurveTo(x + s * 0.98, y - s * 0.95, x + s * 0.68, y - s * 0.86); p.lineTo(x + s * 0.3, y - s * 0.92); p.lineTo(x + s * 0.34, y - s * 0.56); p.lineTo(x + s * 0.64, y - s * 0.12); p.quadraticCurveTo(x + s * 0.5, y + s * 0.14, x + s * 0.26, y - s * 0.02); p.lineTo(x, y - s * 0.42); p.lineTo(x - s * 0.26, y - s * 0.02); p.quadraticCurveTo(x - s * 0.5, y + s * 0.14, x - s * 0.64, y - s * 0.12); p.lineTo(x - s * 0.34, y - s * 0.56); p.lineTo(x - s * 0.3, y - s * 0.92); p.lineTo(x - s * 0.68, y - s * 0.86); p.quadraticCurveTo(x - s * 0.98, y - s * 0.95, x - s * 0.75, y - s * 1.25); });
  eyes(g, x, y - s * 1.66, s * 0.13, s * 0.055); line(g, p => p.arc(x, y - s * 1.58, s * 0.14, 0.5, Math.PI - 0.5));
  for (const k of [-1.08, -0.78]) fill(red, g, x, y + k * s, s * 0.1);
}
function gingerbread(g, rng, big, fine) {
  const k = int(rng, 0, 2), a = [red, green, violet][k], b = [green, rose, teal][k];
  ground(snow, g, 780, 16);
  flat(wood, g, 760, 200, 90, 180, 6); flat(snow, g, 744, 180, 122, 38, 16);
  flat(wood, g, 300, 420, 600, 390, 10);
  sides(brown, g, 230, 450, 600, 130, 970, 450);
  form(snow, g, p => { p.moveTo(600, 100); p.lineTo(1000, 445); for (let i = 0; i < 8; i++) { const x = 1000 - (i + 1) * 100; p.quadraticCurveTo(x + 50, 505, x, 445); } });
  form(a, g, p => { p.moveTo(515, 810); p.lineTo(515, 650); p.arc(600, 650, 85, Math.PI, 0); p.lineTo(685, 810); });
  fill(sun, g, 655, 720, big ? 22 : 15);
  for (const x of [350, 720]) { flat(snow, g, x - 15, 525, 160, 160, 18); if (big) flat(sun, g, x + 10, 550, 110, 110, 8); else for (const i of [0, 1]) for (const j of [0, 1]) flat(sun, g, x + 1 + i * 66, 541 + j * 66, 62, 62, 4); }
  if (big) {
    sweet(g, 600, 320, 80, a); sweet(g, 460, 390, 40, b); sweet(g, 740, 390, 40, b);
    cane2(g, 130, 840, 140, -0.06); cane2(g, 1000, 840, 140, 0.06); return;
  }
  sweet(g, 600, 280, 58, a);
  for (const [x, y] of [[485, 370], [600, 395], [715, 370], [380, 430], [820, 430]]) sweet(g, x, y, 30, b);
  for (let x = 340; x <= 870; x += fine ? 53 : 106) if (x < 490 || x > 710) fill(x % 2 ? a : b, g, x, 745, fine ? 20 : 30);
  fill(forest, g, 600, 600, 42); fill(wood, g, 600, 600, 18); sweet(g, 600, 640, 18, a);
  gingerman(g, 170, 815, 150); cane2(g, 980, 830, 120, 0.05); cane2(g, 1085, 840, 90, -0.08);
  form(cream, g, p => { p.moveTo(530, 810); p.lineTo(670, 810); p.lineTo(750, H - 24); p.lineTo(450, H - 24); });
  flakes(g, [[110, 130], [330, 160], [960, 150], [1100, 320], [110, 390]], 48);
  if (fine) {
    for (const [x, y] of [[570, 842], [640, 840], [545, 860], [665, 862]]) fill(a, g, x, y, 17, 12);
    flakes(g, [[250, 290], [220, 70], [440, 100], [900, 270], [1060, 80]], 33);
    for (const x of [325, 875]) for (let y = 500; y < 700; y += 66) fill(snow, g, x, y, 16);
    gingerman(g, 910, 862, 62);
  }
}
function stocking(g, x, y, s, a, b, fine) {
  line(g, p => { p.moveTo(x + s * 0.3, y - s * 0.16); p.lineTo(x + s * 0.3, y); });
  const leg = p => { p.moveTo(x - s * 0.45, y); p.lineTo(x + s * 0.45, y); p.lineTo(x + s * 0.45, y + s * 1.35); p.bezierCurveTo(x + s * 0.5, y + s * 2.25, x - s * 0.2, y + s * 2.2, x - s * 0.75, y + s * 2.05); p.bezierCurveTo(x - s * 1.25, y + s * 1.9, x - s * 1.1, y + s * 1.25, x - s * 0.6, y + s * 1.35); p.lineTo(x - s * 0.45, y + s * 1.35); };
  form(a, g, leg);
  form(b, g, p => { p.moveTo(x - s * 0.72, y + s * 1.36); p.quadraticCurveTo(x - s * 0.35, y + s * 1.65, x - s * 0.58, y + s * 2.09); p.bezierCurveTo(x - s * 1.25, y + s * 1.92, x - s * 1.1, y + s * 1.28, x - s * 0.72, y + s * 1.36); });
  form(b, g, p => { p.moveTo(x + s * 0.45, y + s * 1.28); p.quadraticCurveTo(x + s * 0.02, y + s * 1.45, x + s * 0.1, y + s * 2.02); p.bezierCurveTo(x + s * 0.4, y + s * 1.92, x + s * 0.47, y + s * 1.7, x + s * 0.45, y + s * 1.28); });
  flat(b, g, x - s * 0.57, y, s * 1.14, s * 0.4, s * 0.14);
  if (fine) { flat(b, g, x - s * 0.45, y + s * 0.62, s * 0.9, s * 0.2, 3); for (const d of [-0.22, 0.22]) star(sun, g, x + d * s, y + s * 1.08, s * 0.18); }
  else star(sun, g, x, y + s * 0.88, s * 0.32);
}
function stockings(g, rng, big, fine) {
  const k = int(rng, 0, 2), c = [red, green, blue, violet];
  const col = i => c[(i + k) % 4];
  if (big) {
    flat(brown, g, 30, 90, 1140, 80, 20);
    [320, 720, 1070].forEach((x, i) => stocking(g, x - (i === 2 ? 60 : 0), 200, i === 1 ? 210 : 190, col(i), snow, false));
    present(g, 330, 855, 220, 125, green, sun); present(g, 870, 855, 220, 125, rose, sun);
    return;
  }
  // bricks, fireplace and mantel
  flat(deep, g, 40, 200, 1120, 670, 10);
  if (fine) for (let y = 270; y < 860; y += 70) line(g, p => { p.moveTo(40, y); p.lineTo(1160, y); });
  form(coal, g, p => { p.moveTo(350, 870); p.lineTo(350, 650); p.quadraticCurveTo(600, 480, 850, 650); p.lineTo(850, 870); });
  for (const [x, s] of [[520, 60], [600, 88], [685, 56]]) { flame(g, x, 810, s); inner(g, x, 810, s); }
  for (const t of [-0.18, 0.18]) at(g, 600, 825, 1, t, () => flat(wood, g, -160, -22, 320, 44, 20));
  flat(wood, g, 24, 170, 1152, 62, 14);
  [190, 420, 800, 1030].forEach((x, i) => stocking(g, x, 260, fine ? 112 : 108, col(i), i % 2 ? sun : snow, fine));
  // on the mantel
  for (const x of [110, 1090]) { for (const t of [-0.6, 0, 0.6]) leaf(green, g, x, 128, 84, t); flat(orange, g, x - 40, 118, 80, 54, 12); } present(g, 300, 170, 120, 90, rose, sun); present(g, 900, 170, 130, 80, teal, amber);
  fill(snow, g, 600, 100, 68); fill(sun, g, 600, 100, 52); line(g, p => { p.moveTo(600, 60); p.lineTo(600, 100); p.lineTo(628, 115); });
  if (fine) {
    for (let x = 200; x <= 1000; x += 80) leaf(forest, g, x, 236, 48, x % 160 ? 1.9 : -1.9);
    for (let x = 240; x <= 960; x += 120) fill(red, g, x, 232, 17);
    for (const x of [450, 750]) { fill(teal, g, x + 34, 136, 24); flat(teal, g, x - 32, 100, 64, 70, 12); flat(snow, g, x - 32, 124, 64, 22, 4); }
    for (const x of [100, 1080]) present(g, x, 866, 100, 80, violet, sun);
  } else { present(g, 180, 860, 170, 110, violet, sun); present(g, 1030, 860, 170, 110, green, rose); }
}

// ---- dressing-up masks ----
function mask(g, x, y, s, a, b, turn, fine) {
  at(g, x, y, 1, turn, () => {
    for (const d of fine ? [-0.75, -0.38, 0, 0.38, 0.75] : [-0.55, 0, 0.55]) petal([rose, amber, teal, violet, blue][Math.round(d * 2 + 2) % 5], g, d * s * 0.6, -s * 0.35, s * (1.25 - Math.abs(d) * 0.3), s * 0.27, d);
    form(a, g, p => { p.moveTo(0, -s * 0.4); p.bezierCurveTo(s * 0.5, -s * 0.85, s * 1.25, -s * 0.7, s * 1.35, -s * 0.35); p.bezierCurveTo(s * 1.25, s * 0.45, s * 0.55, s * 0.7, s * 0.22, s * 0.28); p.quadraticCurveTo(0, s * 0.05, -s * 0.22, s * 0.28); p.bezierCurveTo(-s * 0.55, s * 0.7, -s * 1.25, s * 0.45, -s * 1.35, -s * 0.35); p.bezierCurveTo(-s * 1.25, -s * 0.7, -s * 0.5, -s * 0.85, 0, -s * 0.4); });
    for (const d of [-1, 1]) { fill(b, g, d * s * 0.6, -s * 0.08, s * 0.44, s * 0.3, d * -0.18); fill(snow, g, d * s * 0.6, -s * 0.07, s * 0.27, s * 0.16, d * -0.18); }
    star(sun, g, 0, -s * 0.38, s * 0.22);
    if (fine) { for (const d of [-1, 1]) for (const [dx, dy] of [[1.12, -0.3], [0.98, 0.08], [0.78, -0.52], [0.34, -0.5]]) fill(sun, g, d * s * dx, s * dy, s * 0.075); }
  });
}
function masks(g, rng, big, fine) {
  const k = int(rng, 0, 2), a = [violet, teal, rose][k], b = [sun, pink, lime][k];
  if (big) {
    mask(g, 600, 540, 310, a, b, 0, false);
    for (const [x, y, c] of [[120, 790, red], [1080, 790, blue], [600, 810, amber]]) star(c, g, x, y, 75);
    return;
  }
  // ribbon sticks and masks
  for (const [x, y, t] of [[470, 430, 0.35], [1010, 700, -0.3], [200, 720, 0.3]]) at(g, x, y, 1, t, () => flat(wood, g, -15, 0, 30, x === 470 ? 420 : 150, 12));
  mask(g, 470, 400, fine ? 225 : 235, a, b, -0.08, fine);
  mask(g, 900, 660, 165, orange, aqua, 0.14, fine);
  mask(g, 200, 690, fine ? 115 : 125, blue, pink, -0.16, fine);
  for (const [x, c] of [[1050, red], [850, green]]) form(c, g, p => { p.moveTo(x, 24); p.bezierCurveTo(x + 90, 100, x - 70, 180, x + 40, 280); p.bezierCurveTo(x + 70, 330, x + 20, 390, x + 60, 420); p.lineTo(x + 10, 420); p.bezierCurveTo(x - 30, 380, x + 20, 330, x - 10, 290); p.bezierCurveTo(x - 120, 180, x + 40, 100, x - 50, 24); });
  for (const [x, y, r, c] of [[950, 110, 52, sun], [130, 130, 55, teal], [740, 420, 42, rose], [1110, 470, 44, violet], [540, 800, 48, amber], [700, 830, 34, blue]]) star(c, g, x, y, r);
  if (fine) for (let i = 0; i < 16; i++) { const [x, y] = [[60, 260], [130, 380], [70, 490], [250, 70], [640, 60], [720, 150], [940, 290], [1130, 210], [990, 400], [1130, 620], [360, 640], [420, 760], [620, 650], [370, 850], [1130, 850], [690, 520]][i]; fill(BITS[(i + k) % 5], g, x, y, 24, 14, i); }
}
const BITS = [rose, amber, teal, violet, lime];

const winterDays = { when: ['winter'] };
export const WINTER = [
  page('penguins', 'Penguins', 'Penguins on the ice!', ['birds', 'seasons'], '#cfe6ff', penguins, winterDays),
  page('sledding', 'Sledding', 'Down the snowy hill we go!', ['seasons', 'vehicles'], '#cfe0ff', sledding, winterDays),
  page('cabin', 'Snowy Cabin', 'A cosy cabin in the snow.', ['seasons'], '#b9c8f0', cabin, winterDays),
  page('cocoa', 'Cocoa and Mittens', 'Warm cocoa on a cold day.', ['seasons', 'food'], cream, cocoa, winterDays),
  page('robin', 'Robin', 'A robin on a snowy branch.', ['birds', 'seasons', 'nature'], '#d9efff', robin, winterDays),
  page('polarbear', 'Polar Bears', 'A polar bear and a cub.', ['animals', 'seasons'], '#9a93cf', polarbear, winterDays),
  page('skating', 'Skating Pond', 'Skates on the frozen pond.', ['seasons'], '#d9efff', skating, winterDays),
  page('snowglobe', 'Snow Globe', 'Shake the snow globe!', ['seasons'], cream, snowglobe, winterDays),
  page('igloo', 'Igloo', 'A round house made of snow.', ['seasons', 'animals'], '#bfe0ff', igloo, winterDays),
  page('snowowl', 'Snowy Owl', 'A snowy owl under the moon.', ['birds', 'seasons', 'nature'], '#8e9ad1', snowowl, winterDays),
  page('woollens', 'Hats and Scarves', 'Wrap up warm!', ['seasons'], cream, woollens, winterDays),
  page('fireworks', 'New Year Fireworks', 'Happy New Year!', ['festivals'], '#6f76b5', fireworks, { when: ['newyear'] }),
  page('dragondance', 'Dragon Dance', 'The dragon dances for Lunar New Year!', ['festivals'], cream, dragon, { when: ['lunar'] }),
  page('valentine', 'Valentine Letter', 'A letter full of love.', ['festivals'], '#ffe1ea', valentine, { when: ['valentine'] }),
  page('gingerbread', 'Gingerbread House', 'A sweet gingerbread house!', ['food', 'seasons'], '#cfe0ff', gingerbread, winterDays),
  page('fireside', 'Cosy Fireside', 'Warm socks by the fire.', ['seasons'], cream, stockings, winterDays),
  page('masks', 'Dressing-up Masks', 'Masks for dressing up!', ['festivals', 'patterns'], cream, masks, { when: ['newyear'] }),
];
