// Animals of hot places: grassland, jungle and desert.
import { int } from '../../js/engine/random.js';
import { H, TAU, W, at, dot, glint, layer, line } from './pen.js';
import { cloud, fill, flat, form, ground, leaf, page, palm, petal, sides, bloom, sunny } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', pink = '#ff94bb', blush = '#ffb3c0';
const blue = '#5c97e8', pale = '#c5e9ff', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58', lime = '#b5e05a';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86', sky = '#d9efff', violet = '#9668d2', red = '#ee5a50';

// ---- shared shapes ----
// A path from a start point, then lines [x,y], quads [cx,cy,x,y] and curves.
const trail = (first, ...rest) => p => {
  p.moveTo(first[0], first[1]);
  for (const s of rest) { if (s.length === 2) p.lineTo(...s); else if (s.length === 4) p.quadraticCurveTo(...s); else p.bezierCurveTo(...s); }
};
const draw = (colour, g, first, ...rest) => form(colour, g, trail(first, ...rest));
const stroke = (g, first, ...rest) => line(g, trail(first, ...rest));
// Stripes and spots are drawn inside an outline, which is then inked again on top.
function marked(g, colour, path, marks) {
  form(colour, g, path);
  g.save(); g.beginPath(); path(g); g.closePath(); g.clip(); marks(); g.restore();
  g.beginPath(); path(g); g.closePath(); g.stroke();
}
// A leg, neck or tail: a round-ended tube along a curve, going from one width to another.
function along([x0, y0, ax, ay, bx, by, x1, y1], t) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * x0 + b * ax + c * bx + d * x1, a * y0 + b * ay + c * by + d * y1];
}
const tubePath = (spine, w0, w1, from = 0, to = 1) => p => {
  const left = [], right = [], ends = [];
  for (let i = 0; i <= 20; i++) {
    const t = from + (to - from) * i / 20, [x, y] = along(spine, t);
    const [ax, ay] = along(spine, Math.max(0, t - 0.01)), [bx, by] = along(spine, Math.min(1, t + 0.01));
    const dir = Math.atan2(by - ay, bx - ax), r = (w0 + (w1 - w0) * t) / 2;
    left.push([x - Math.sin(dir) * r, y + Math.cos(dir) * r]); right.push([x + Math.sin(dir) * r, y - Math.cos(dir) * r]);
    if (i === 0 || i === 20) ends.push([x, y, dir, r]);
  }
  for (const q of left) p.lineTo(...q);
  const [x, y, dir, r] = ends[1];
  p.arc(x, y, r, dir + Math.PI / 2, dir - Math.PI / 2, true);
  for (const q of right.reverse()) p.lineTo(...q);
  const [sx, sy, sdir, sr] = ends[0];
  p.arc(sx, sy, sr, sdir - Math.PI / 2, sdir + Math.PI / 2, true);
};
const tube = (colour, g, spine, w0, w1 = w0, from, to) => form(colour, g, tubePath(spine, w0, w1, from, to));
// A straight tube from one point to another.
const rod = (x0, y0, x1, y1) => [x0, y0, x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3, x0 + (x1 - x0) * 2 / 3, y0 + (y1 - y0) * 2 / 3, x1, y1];
function eye(g, x, y, r, look = 0) {
  fill(snow, g, x, y, r, r * 1.08);
  dot(g, x + look, y + r * 0.1, r * 0.62);
  glint(g, x + look - r * 0.2, y - r * 0.14, r * 0.2);
}
const grin = (g, x, y, w, deep = w * 0.45) => stroke(g, [x - w / 2, y], [x, y + deep * 2, x + w / 2, y]);
// Splotches, each a little lopsided, so spots are never a row of circles.
const splotch = (colour, g, x, y, r, turn) => draw(colour, g, [x + Math.cos(turn) * r, y + Math.sin(turn) * r],
  ...[1, 2, 3, 4, 5].map(i => { const a = turn + i / 5 * TAU, m = a - TAU / 10, k = r * (1.22 + (i % 2) * 0.12); return [x + Math.cos(m) * k, y + Math.sin(m) * k, x + Math.cos(a) * r * (0.85 + (i % 3) * 0.1), y + Math.sin(a) * r * (0.85 + (i % 3) * 0.1)]; }));
function tuft(g, x, y, s) {
  for (const t of [-0.75, 0.75, 0]) petal(green, g, x, y, s * (t ? 0.8 : 1), s * 0.24, t);
}
function acacia(g, x, y, s, fine) {
  draw(brown, g, [x - s * 0.14, y], [x - s * 0.06, y - s * 0.6, x - s * 0.55, y - s * 1.5], [x - s * 0.4, y - s * 1.55], [x, y - s * 0.95], [x + s * 0.4, y - s * 1.6], [x + s * 0.55, y - s * 1.52], [x + s * 0.08, y - s * 0.6, x + s * 0.14, y]);
  for (const [dx, dy, rx] of [[-0.55, -1.6, 0.68], [0.55, -1.65, 0.68], [0, -1.92, 0.7]]) {
    const cx = x + dx * s, cy = y + dy * s, r = rx * s;
    draw(forest, g, [cx - r, cy + s * 0.12], [cx - r * 1.05, cy - s * 0.2, cx - r * 0.45, cy - s * 0.18], [cx - r * 0.2, cy - s * 0.46, cx + r * 0.3, cy - s * 0.22], [cx + r * 1.05, cy - s * 0.24, cx + r, cy + s * 0.12], [cx, cy + s * 0.22, cx - r, cy + s * 0.12]);
    if (fine) stroke(g, [cx - r * 0.6, cy + s * 0.01], [cx - r * 0.3, cy - s * 0.12, cx, cy + s * 0.01], [cx + r * 0.3, cy - s * 0.12, cx + r * 0.6, cy + s * 0.01]);
  }
}
const rock = (g, x, y, w, h) => draw(grey, g, [x - w, y], [x - w * 0.9, y - h, x - w * 0.2, y - h], [x + w * 0.5, y - h * 1.2, x + w * 0.75, y - h * 0.55], [x + w, y - h * 0.3, x + w, y], [x, y + h * 0.18, x - w, y]);
const hills = (g, y, colour = lime) => draw(colour, g, [24, y], [190, y - 150, 420, y - 20], [640, y - 180, 880, y - 30], [1040, y - 130, 1176, y - 40], [1176, y + 90], [24, y + 90]);
function butterfly(g, x, y, s, colour) {
  s *= 1.35;
  for (const d of [-1, 1]) { fill(colour, g, x + d * s * 0.55, y - s * 0.28, s * 0.55, s * 0.62, d * 0.55); fill(sun, g, x + d * s * 0.45, y + s * 0.5, s * 0.4, s * 0.42, d * -0.5); }
  fill(brown, g, x, y, s * 0.2, s * 0.8);
}
// A small bird looking to the side given by d, feet at y.
function bird(g, x, y, s, colour, d = 1) {
  s = Math.max(s, 46) * 1.2; // smaller birds have no place big enough to tap
  for (const k of [-0.25, 0.2]) stroke(g, [x + k * s, y - s * 0.4], [x + k * s, y]);
  sides(colour, g, x - d * s * 0.7, y - s * 0.9, x - d * s * 1.55, y - s * 1.25, x - d * s * 1.4, y - s * 0.55);
  fill(colour, g, x, y - s * 0.8, s, s * 0.7);
  fill(colour, g, x + d * s * 0.7, y - s * 1.45, s * 0.55);
  sides(orange, g, x + d * s * 1.15, y - s * 1.62, x + d * s * 1.75, y - s * 1.38, x + d * s * 1.14, y - s * 1.22);
  dot(g, x + d * s * 0.82, y - s * 1.55, s * 0.12);
  fill(snow, g, x - d * s * 0.2, y - s * 0.75, s * 0.55, s * 0.32, d * -0.35);
}
// Sky and ground for the open grassland.
function savannah(g, rng, big, fine, { horizon = 640, sunX = 130, colour = sand } = {}) {
  sunny(g, sunX, 130, big ? 78 : 62);
  if (!big) { hills(g, horizon); cloud(g, int(rng, 390, 450), 100, 78); }
  if (fine) cloud(g, int(rng, 760, 830), 85, 58);
  ground(colour, g, horizon + 40, 24);
}

// ---- giraffe ----
function giraffe(g, rng, big, fine) {
  savannah(g, rng, big, fine, { horizon: 660 });
  const coat = sun, patch = brown, turn = int(rng, 0, 30) / 10;
  acacia(g, big ? 310 : 285, 760, big ? 220 : 200, fine);
  const leg = (x, top, knee, foot) => {
    tube(coat, g, [x, top, x, top + 90, knee, top + 150, foot, 815], 70, 44);
    draw(coal, g, [foot - 30, 795], [foot + 28, 795], [foot + 36, 845], [foot - 38, 845]);
  };
  layer(g, 'body');
  tube(coat, g, [520, 530, 440, 540, 430, 620, 440, 690], 30, 18);
  draw(coal, g, [440, 675], [395, 750, 440, 790], [490, 750, 440, 675]);
  leg(585, 600, 570, 560); leg(800, 600, 800, 815);
  const patches = list => () => list.forEach(([x, y, r], i) => splotch(patch, g, x, y, r, turn + i * 1.7));
  marked(g, coat, tubePath([760, 560, 830, 430, 850, 330, 880, 215], 170, 80), patches(big
    ? [[800, 470, 48], [860, 325, 36]]
    : [[775, 500, 36], [855, 470, 30], [820, 395, 36], [875, 340, 26], [838, 295, 30], [890, 250, 25]]));
  // mane along the back of the neck
  for (let i = 0; i < (big ? 4 : 7); i++) { const [x, y] = along([760, 560, 830, 430, 850, 330, 880, 215], 0.2 + i * (big ? 0.2 : 0.11)); const s = big ? 40 : 30; const k = 85 - i * (big ? 12 : 7); petal(orange, g, x - k + 6, y - 6, s * 1.2, s * 0.5, -1.15); }
  marked(g, coat, p => p.ellipse(665, 590, 170, 112, -0.12, 0, TAU), patches(big
    ? [[590, 560, 52], [710, 620, 56], [745, 530, 40]]
    : fine ? [[545, 565, 34], [610, 530, 34], [615, 615, 38], [690, 565, 40], [700, 650, 34], [765, 520, 34], [780, 610, 36], [540, 640, 30]]
      : [[560, 570, 40], [635, 615, 44], [690, 535, 40], [765, 590, 44], [590, 500, 30]]));
  leg(645, 630, 650, 650); leg(755, 620, 760, 750);
  // head, looking out
  for (const d of [-1, 1]) {
    tube(coat, g, rod(895 + d * 34, 160, 895 + d * 50, 88), 24);
    fill(brown, g, 895 + d * 52, 80, 24);
    draw(coat, g, [895 + d * 58, 170], [895 + d * 150, 110, 895 + d * 175, 165], [895 + d * 130, 215, 895 + d * 62, 205]);
    fill(blush, g, 895 + d * 115, 168, 30, 14, d * -0.25);
  }
  draw(coat, g, [820, 190], [825, 110, 895, 112], [965, 110, 970, 190], [968, 250, 955, 290], [970, 370, 895, 370], [820, 370, 835, 290], [822, 250, 820, 190]);
  draw(cream, g, [835, 295], [830, 250, 895, 255], [960, 250, 955, 295], [968, 368, 895, 368], [822, 368, 835, 295]);
  for (const d of [-1, 1]) { eye(g, 895 + d * 40, 200, 25); fill(brown, g, 895 + d * 27, 295, 10, 14, d * -0.4); }
  grin(g, 895, 325, 62, 16);
  layer(g);
  for (const [x, y] of big ? [[1090, 800]] : [[1060, 800], [350, 830], [960, 850]]) tuft(g, x, y, 80);
  if (fine) { bird(g, 1070, 430, 40, red, -1); tuft(g, 130, 850, 60); rock(g, 1120, 690, 46, 46); butterfly(g, 620, 270, 42, violet); }
}

// ---- zebra ----
function zebra(g, rng, big, fine) {
  savannah(g, rng, big, fine, { horizon: 640, sunX: 1050, colour: grass });
  if (!big) { acacia(g, 1010, 700, 130); if (fine) acacia(g, 150, 690, 95); }
  const coat = snow, dark = coal, lean = int(rng, -10, 10);
  const bands = list => () => list.forEach(([x0, y0, x1, y1, w]) => draw(dark, g, [x0 - w / 2, y0], [(x0 + x1) / 2 - w * 0.7 + lean, (y0 + y1) / 2, x1, y1], [(x0 + x1) / 2 + w * 0.7 + lean, (y0 + y1) / 2, x0 + w / 2, y0]));
  const leg = (x, top, footX) => {
    marked(g, coat, tubePath(rod(x, top, footX, 810), 86, 64), () => { for (const [y, h] of big ? [[702, 46]] : fine ? [[666, 36], [738, 36]] : [[716, 46]]) flat(dark, g, x - 100, y, 250, h, 4); });
    draw(dark, g, [footX - 28, 800], [footX + 28, 800], [footX + 36, 848], [footX - 36, 848]);
  };
  layer(g, 'body');
  // tail
  tube(coat, g, [330, 450, 230, 470, 235, 560, 240, 620], 34, 22);
  draw(dark, g, [228, 605], [170, 690, 225, 755], [235, 705, 250, 730], [300, 670, 256, 605]);
  leg(360, 560, 340); leg(640, 560, 640);
  // neck with its standing mane behind
  draw(dark, g, [590, 420], [650, 190, 830, 120], [880, 180], [720, 260, 700, 460]);
  if (!big) for (const [x, y, x2, y2] of [[622, 340, 670, 375], [668, 262, 712, 300], [740, 182, 775, 235]]) stroke(g, [x, y], [x2, y2]);
  marked(g, coat, trail([600, 470], [660, 260, 830, 150], [950, 280], [830, 350, 790, 560]), bands(big
    ? [[655, 260, 800, 390, 58], [745, 160, 900, 300, 54]]
    : [[610, 340, 780, 470, 42], [662, 250, 810, 385, 40], [735, 175, 870, 320, 40]]));
  marked(g, coat, p => p.ellipse(510, 510, 230, 145, 0, 0, TAU), bands(big
    ? [[360, 350, 310, 640, 70], [470, 350, 440, 680, 70], [590, 350, 580, 680, 70]]
    : [[320, 370, 270, 600, 46], [400, 350, 355, 650, 50], [485, 350, 455, 670, 50], [575, 350, 560, 670, 50], [660, 350, 665, 660, 46]]));
  leg(425, 580, 430); leg(690, 560, 710);
  // head, turned to the front
  for (const d of [-1, 1]) {
    draw(coat, g, [870 + d * 40, 180], [870 + d * 60, 50, 870 + d * 130, 45], [870 + d * 140, 140, 870 + d * 92, 210]);
    draw(dark, g, [870 + d * 62, 160], [870 + d * 78, 90, 870 + d * 112, 80], [870 + d * 115, 135, 870 + d * 90, 180]);
  }
  marked(g, coat, trail([765, 250], [760, 140, 870, 140], [980, 140, 975, 250], [970, 340, 938, 390], [955, 480, 870, 480], [785, 480, 802, 390], [770, 340, 765, 250]), () => {
    draw(dark, g, [820, 120], [870, 252], [920, 120]);
    for (const d of [-1, 1]) {
      draw(dark, g, [870 + d * 140, 190], [870 + d * 40, 222], [870 + d * 140, 254]);
      draw(dark, g, [870 + d * 140, 310], [870 + d * 40, 320], [870 + d * 140, 355]);
    }
  });
  draw(dark, g, [800, 420], [790, 365, 870, 372], [950, 365, 940, 420], [950, 485, 870, 485], [790, 485, 800, 420]);
  for (const d of [-1, 1]) { eye(g, 870 + d * 56, 275, 28); fill(grey, g, 870 + d * 38, 418, 22, 27, d * -0.4); }
  fill(blush, g, 870, 459, 48, 21);
  layer(g);
  for (const [x, y] of big ? [[150, 820], [1050, 800]] : [[130, 820], [200, 840], [860, 800], [1060, 790], [545, 850]]) tuft(g, x, y, 85);
  if (fine) { bird(g, 500, 368, 38, red); butterfly(g, 330, 220, 45, orange); for (const [x, y] of [[960, 850], [330, 850]]) bloom(g, x, y - 16, 32, pink); }
}

// ---- hippo ----
function hippo(g, rng, big, fine) {
  const skin = '#cdbfe0', y = int(rng, -10, 10);
  sunny(g, 130, 130, big ? 78 : 64);
  ground(green, g, 420, 26);
  if (!big) { cloud(g, 390, 100, 78); palm(g, 1070, 450, 105); if (fine) { palm(g, 120, 450, 80); cloud(g, 800, 90, 62); } }
  draw(blue, g, [24, 500], [300, 455, 600, 500], [900, 540, 1176, 490], [1176, H - 24], [24, H - 24]);
  layer(g, 'body');
  // back and tail above the water, then the great head
  draw(skin, g, [650, 650], [620, 370, 860, 380], [1060, 390, 1070, 650]);
  tube(skin, g, [1040, 540, 1100, 520, 1110, 560, 1115, 590], 30, 16);
  for (const d of [-1, 1]) {
    fill(skin, g, 500 + d * 165, 215 + y, 62, 72, d * 0.5);
    fill(blush, g, 500 + d * 166, 214 + y, 32, 42, d * 0.5);
  }
  draw(skin, g, [320, 420 + y], [310, 180 + y, 500, 185 + y], [690, 180 + y, 680, 420 + y], [500, 520 + y, 320, 420 + y]);
  for (const d of [-1, 1]) { fill(skin, g, 500 + d * 100, 272 + y, 66, 62); eye(g, 500 + d * 100, 278 + y, 36); }
  draw(skin, g, [200, 520 + y], [200, 380 + y, 380, 380 + y], [500, 420 + y, 620, 380 + y], [800, 380 + y, 800, 520 + y], [810, 700, 500, 700], [190, 700, 200, 520 + y]);
  for (const d of [-1, 1]) {
    fill(skin, g, 500 + d * 160, 452 + y, 62, 48, d * 0.3); fill(coal, g, 500 + d * 160, 458 + y, 26, 21, d * 0.3);
    fill(blush, g, 500 + d * 225, 545 + y, 40, 28);
  }
  grin(g, 500, 565 + y, 310, 38);
  for (const d of [-1, 1]) flat(snow, g, 500 + d * 75 - 28, 598 + y, 56, 55, 18);
  layer(g);
  // the water's edge in front
  draw(pale, g, [150, 690], [240, 640, 330, 685], [420, 640, 500, 685], [580, 640, 670, 685], [760, 640, 850, 690], [700, 740, 500, 735], [300, 740, 150, 690]);
  layer(g, 'body');
  bird(g, 900, 415, big ? 62 : 48, sun, -1);
  layer(g);
  if (big) { lily(g, 1010, 800, 105); return; }
  lily(g, 990, 800, 100); lily(g, 190, 820, 90);
  for (const x of [60, 100]) { tube(forest, g, rod(x, 660, x, 540 + x % 40), 16); fill(brown, g, x, 540 + x % 40, 18, 42); }
  butterfly(g, 850, 230, 46, orange);
  if (fine) { lily(g, 570, 820, 72); for (const [x, y2] of [[380, 800], [780, 830], [860, 720], [1110, 720]]) fill(pale, g, x, y2, 46, 18); bird(g, 1110, 300, 34, red, -1); }
}
function lily(g, x, y, s) {
  draw(green, g, [x, y], [x + s * 0.6, y - s * 0.42], [x + s * 0.1, y - s * 0.6, x - s * 0.5, y - s * 0.3], [x - s * 1.25, y + s * 0.05, x - s * 0.5, y + s * 0.3], [x + s * 0.6, y + s * 0.55, x + s * 0.95, y - s * 0.02]);
  for (const t of [-1.2, 1.2, -0.45, 0.45]) petal(pink, g, x - s * 0.3, y - s * 0.02, s * 0.6, s * 0.2, t);
  fill(sun, g, x - s * 0.3, y - s * 0.08, s * 0.18);
}

// ---- rhino ----
function rhino(g, rng, big, fine) {
  savannah(g, rng, big, fine, { horizon: 610, sunX: 1060 });
  if (!big) acacia(g, 970, 670, 150, fine);
  const skin = grey, y = int(rng, -8, 8);
  const leg = (x, w) => {
    draw(skin, g, [x - w / 2, 590], [x - w / 2 + 10, 700, x - w / 2 + 4, 815], [x + w / 2 - 4, 815], [x + w / 2 - 10, 700, x + w / 2, 590]);
    draw(skin, g, [x - w / 2 - 6, 838], [x - w / 2 - 4, 790, x, 790], [x + w / 2 + 4, 790, x + w / 2 + 6, 838], [x, 850, x - w / 2 - 6, 838]);
    if (!big) for (const k of [-0.25, 0.25]) stroke(g, [x + k * w, 815], [x + k * w, 843]);
  };
  layer(g, 'body');
  tube(skin, g, [960, 440, 1050, 450, 1050, 540, 1060, 590], 60, 42);
  draw(coal, g, [1050, 570], [1005, 650, 1065, 690], [1120, 650, 1070, 570]);
  leg(590, 115); leg(940, 120);
  draw(skin, g, [420, 420], [490, 240, 640, 300], [760, 320, 830, 300], [1010, 290, 1020, 500], [1030, 720, 830, 720], [700, 750, 560, 710], [430, 720, 420, 560]);
  if (!big) { stroke(g, [620, 320], [560, 500, 600, 710]); stroke(g, [850, 320], [790, 500, 850, 715]); }
  if (fine) for (const [x, k] of [[720, 420], [760, 560], [930, 430]]) fill(skin, g, x, k, 36, 26, 0.4);
  leg(490, 130); leg(820, 135);
  // ears, then the long head with both horns
  for (const [x, ex, ey] of [[440, 530, 205], [330, 300, 180]]) {
    draw(skin, g, [x - 45, 340 + y], [x - 70, 230 + y, ex, ey + y], [x + 75, 225 + y, x + 45, 340 + y]);
    draw(blush, g, [x - 20, 315 + y], [x - 32, 260 + y, (x + ex) / 2 + (ex - x) * 0.2, ey + 35 + y], [x + 40, 250 + y, x + 20, 315 + y]);
  }
  draw(skin, g, [260, 330 + y], [340, 250 + y, 440, 310 + y], [560, 380 + y, 520, 560 + y], [470, 660 + y, 350, 640 + y], [280, 720, 180, 700], [80, 690, 90, 590], [95, 530, 170, 500 + y], [220, 450, 260, 330 + y]);
  draw(cream, g, [232, 420 + y], [235, 380, 265, 330 + y], [300, 375, 325, 400 + y], [280, 440, 232, 420 + y]);
  draw(cream, g, [118, 535], [80, 420, 150, 270], [180, 390, 245, 470], [200, 525, 118, 535]);
  if (fine) { stroke(g, [125, 455], [165, 468, 208, 440]); stroke(g, [128, 390], [150, 400, 176, 385]); }
  eye(g, 345, 470 + y, 34, -4);
  fill(coal, g, 150, 600, 17, 23, 0.5);
  stroke(g, [110, 655], [200, 690, 270, 640]);
  fill(blush, g, 400, 560 + y, 42, 28);
  bird(g, 720, 310, big ? 58 : 44, red, -1);
  layer(g);
  for (const [x, k] of big ? [[300, 830]] : [[300, 830], [700, 830], [1100, 830]]) tuft(g, x, k, 80);
  if (fine) { rock(g, 70, 800, 46, 50); tuft(g, 1070, 750, 55); butterfly(g, 600, 120, 45, orange); }
}

// ---- tiger ----
function tiger(g, rng, big, fine) {
  const t = int(rng, -8, 8);
  sunny(g, 130, 130, big ? 78 : 62);
  if (!big) {
    for (const [x, h, tn] of [[135, 420, 0], [190, 330, 0.5], [1065, 440, 0], [1010, 330, -0.5], ...(fine ? [[250, 290, 0.1], [950, 300, -0.1]] : [])]) leaf(forest, g, x, 720, h, tn);
    cloud(g, 400, 90, 72);
  } else for (const [x, tn] of [[150, 0.05], [1050, -0.05]]) leaf(forest, g, x, 740, 440, tn);
  ground(grass, g, 700, 24);
  const stripe = (x0, y0, x1, y1, w) => { const n = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / n * w, py = (x1 - x0) / n * w; draw(coal, g, [x0 + px, y0 + py], [(x0 + x1) / 2 + px * 0.6, (y0 + y1) / 2 + py * 0.6, x1, y1], [(x0 + x1) / 2 - px * 0.6, (y0 + y1) / 2 - py * 0.6, x0 - px, y0 - py]); };
  layer(g, 'body');
  // tail swung up behind
  const tail = [940, 700, 1210, 720, 1140, 460, 1050, 340];
  marked(g, orange, tubePath(tail, 74, 58), () => { for (const k of big ? [0.55, 0.8] : [0.45, 0.62, 0.79]) tube(coal, g, tail, 120, 120, k - 0.028, k + 0.022); });
  marked(g, orange, trail([400, 600], [460, 380, 700, 400], [1020, 410, 1010, 660], [1000, 790, 830, 790], [420, 790], [350, 700, 400, 600]), () => {
    for (const [x, k, w] of big ? [[710, 640, 34], [850, 620, 34]] : [[640, 590, 25], [740, 600, 27], [840, 590, 27], [930, 560, 24]]) stripe(x - 20, 360, x, k - 40, w);
  });
  // hind paw and two front paws stretched out
  fill(orange, g, 880, 745, 130, 90); marked(g, orange, p => p.ellipse(880, 745, 130, 90, 0, 0, TAU), () => { for (const x of [850, 930]) stripe(x + 30, 640, x, 750, 20); });
  fill(snow, g, 800, 805, 85, 42);
  for (const x of [290, 610]) {
    tube(orange, g, rod(x + (x < 450 ? 50 : -50), 640, x, 780), 112);
    fill(snow, g, x, 796, 82, 50);
    for (const d of [-28, 28]) stroke(g, [x + d, 772], [x + d, 844]);
  }
  for (const d of [-1, 1]) { fill(orange, g, 450 + d * 172, 195 + t, 78); fill(blush, g, 450 + d * 172, 200 + t, 42); }
  marked(g, orange, trail([220, 400 + t], [220, 170 + t, 450, 175 + t], [680, 170 + t, 680, 400 + t], [720, 470], [665, 480], [690, 550], [620, 545], [590, 660, 450, 660], [310, 660, 280, 545], [210, 550], [235, 480], [180, 470], [220, 400 + t]), () => {
    for (const x of big ? [450] : [385, 450, 515]) stripe(x, 150 + t, x, x === 450 ? 305 + t : 270 + t, x === 450 ? 26 : 19);
    for (const d of [-1, 1]) for (const [y0, y1] of big ? [[400, 440]] : [[340, 370], [425, 440]]) stripe(450 + d * 260, y0, 450 + d * 140, y1, 24);
  });
  draw(snow, g, [450, 455], [380, 420, 325, 480], [260, 590, 380, 620], [450, 640, 520, 620], [640, 590, 575, 480], [520, 420, 450, 455]);
  for (const d of [-1, 1]) { fill(snow, g, 450 + d * 100, 370 + t, 62, 56); eye(g, 450 + d * 100, 376 + t, 36); }
  draw(pink, g, [405, 468], [450, 445, 495, 468], [485, 500, 450, 515], [415, 500, 405, 468]);
  stroke(g, [450, 515], [450, 545]); grin(g, 415, 545, 70, 20); grin(g, 485, 545, 70, 20);
  if (!big) for (const d of [-1, 1]) for (const k of [-12, 22]) stroke(g, [450 + d * 105, 535 + k * 0.5], [450 + d * 250, 525 + k]);
  layer(g);
  for (const x of big ? [130] : [120, 1100]) tuft(g, x, 840, 90);
  if (fine) { butterfly(g, 800, 240, 60, violet); butterfly(g, 960, 130, 36, sun); for (const [x, k] of [[470, 868], [1010, 845], [200, 730]]) bloom(g, x, k - 16, 36, pink); }
}

// ---- leopard ----
function leopard(g, rng, big, fine) {
  const turn = int(rng, 0, 30) / 10, coat = amber;
  sunny(g, 1060, 130, big ? 78 : 62);
  if (!big) { cloud(g, 830, 100, 70); hills(g, 790); }
  ground(grass, g, 820, 16);
  layer(g, 'body');
  // the tree and its long branch
  draw(brown, g, [60, 876], [150, 700, 120, 300], [90, 160], [260, 160], [215, 300, 230, 440], [500, 500, 1130, 450], [1150, 490, 1125, 525], [700, 570, 250, 560], [240, 740, 340, 876]);
  for (const [x, y, t] of big ? [[130, 170, -0.5], [220, 190, 1]] : [[130, 180, -1.2], [160, 160, -0.3], [220, 170, 0.7], [220, 210, 1.7], [1110, 470, 0.5], [1100, 480, 2.3]]) leaf(green, g, x, y, big ? 165 : 120, t);
  if (fine) { stroke(g, [150, 420], [185, 560, 150, 800]); stroke(g, [420, 535], [700, 525, 950, 500]); }
  const spots = list => () => list.forEach(([x, y, r], i) => { splotch(coat === amber ? brown : coal, g, x, y, r, turn + i * 2); if (fine && r > 27) dot(g, x, y, r * 0.3); });
  const tail = [850, 420, 1010, 430, 870, 650, 990, 760];
  marked(g, coat, tubePath(tail, 82, 70), spots((big ? [0.55, 0.84] : [0.38, 0.62, 0.86]).map(k => [...along(tail, k), 19])));
  marked(g, coat, trail([420, 470], [430, 300, 650, 320], [920, 330, 900, 470], [880, 510, 800, 505], [450, 510], [420, 500, 420, 470]), spots(big
    ? [[590, 380, 40], [720, 440, 42], [810, 380, 34]]
    : [[520, 370, 26], [595, 420, 32], [650, 360, 30], [715, 425, 32], [765, 365, 29], [835, 410, 30], [690, 485, 24], [540, 470, 22]]));
  // hind leg lying on the branch, one front leg hanging
  marked(g, coat, p => p.ellipse(810, 465, 100, 72, 0.15, 0, TAU), spots([[790, 440, 24], [860, 470, 22]]));
  fill(cream, g, 730, 515, 75, 32);
  const arm = [500, 450, 520, 560, 470, 580, 500, 680];
  marked(g, coat, tubePath(arm, 92, 70), spots([[...along(arm, 0.5), 22], [...along(arm, 0.75), 18]]));
  fill(cream, g, 500, 694, 52, 40); for (const d of [-18, 18]) stroke(g, [500 + d, 704], [500 + d, 732]);
  fill(cream, g, 320, 490, 75, 34);
  for (const d of [-1, 1]) { fill(coat, g, 380 + d * 118, 210, 58); fill(blush, g, 380 + d * 118, 214, 30); }
  marked(g, coat, trail([225, 340], [230, 180, 380, 185], [530, 180, 535, 340], [540, 480, 380, 485], [220, 480, 225, 340]), spots(big
    ? [[380, 232, 24]]
    : [[345, 225, 19], [412, 228, 19], [380, 270, 15], [260, 320, 20], [500, 320, 20], [262, 395, 17], [498, 395, 17]]));
  draw(cream, g, [380, 375], [330, 355, 295, 400], [270, 465, 380, 468], [490, 465, 465, 400], [430, 355, 380, 375]);
  for (const d of [-1, 1]) eye(g, 380 + d * 72, 320, 34);
  draw(pink, g, [350, 378], [380, 366, 410, 378], [400, 398, 380, 408], [360, 398, 350, 378]);
  stroke(g, [380, 408], [380, 424]); grin(g, 355, 424, 50, 13); grin(g, 405, 424, 50, 13);
  for (const d of [-1, 1]) if (!big) for (const k of [-6, 16]) stroke(g, [380 + d * 75, 420 + k * 0.4], [380 + d * 190, 412 + k]);
  layer(g);
  if (!big) { bird(g, 690, 190, 48, red, -1); for (const x of [620, 1100]) tuft(g, x, 850, 70); }
  if (fine) { butterfly(g, 650, 690, 55, violet); butterfly(g, 420, 90, 40, blue); rock(g, 760, 860, 90, 60); tuft(g, 420, 860, 65); }
}

// ---- cheetah ----
function cheetah(g, rng, big, fine) {
  savannah(g, rng, big, fine, { horizon: 620, sunX: 130, colour: sand });
  const coat = sun, lift = int(rng, -12, 12), turn = int(rng, 0, 30) / 10;
  const spots = list => () => list.forEach(([x, y, r], i) => splotch(coal, g, x, y, r, turn + i));
  const paw = (x, y, t) => fill(cream, g, x, y, 46, 27, t);
  // at full stretch: tail out behind, legs reaching
  const tail = [350, 440, 220, 420, 180, 330, 90, 310 + lift];
  layer(g, 'body');
  marked(g, coat, tubePath(tail, 54, 44), () => { for (const k of big ? [0.7, 0.9] : [0.5, 0.66, 0.82, 0.96]) tube(coal, g, tail, 100, 100, k - 0.04, k + 0.03); });
  const limb = (spine, w0, w1, n) => marked(g, coat, tubePath(spine, w0, w1), spots(n.map(k => [...along(spine, k), 14])));
  limb([420, 500, 350, 640, 300, 590, 170, 650], 100, 48, big ? [] : [0.35, 0.6]); paw(160, 655, -0.3);
  limb([760, 500, 800, 640, 920, 620, 1040, 690], 80, 46, big ? [] : [0.45, 0.7]); paw(1050, 697, 0.4);
  marked(g, coat, trail([320, 470], [330, 350, 480, 370], [600, 420, 720, 340], [850, 310, 880, 430], [870, 560, 760, 570], [620, 500, 500, 540], [330, 610, 320, 470]), spots(big
    ? [[420, 455, 30], [540, 460, 26], [660, 440, 30], [780, 430, 34]]
    : [[380, 440, 22], [440, 490, 23], [470, 420, 21], [550, 458, 22], [630, 430, 21], [690, 480, 23], [720, 400, 22], [790, 455, 24], [800, 525, 19], [390, 530, 18]]));
  limb([450, 520, 500, 660, 420, 660, 330, 750], 92, 46, big ? [] : [0.4, 0.65]); paw(318, 757, -0.2);
  limb([800, 500, 800, 620, 850, 700, 940, 760], 84, 46, big ? [] : [0.4, 0.65]); paw(952, 768, 0.2);
  draw(coat, g, [780, 420], [820, 320, 900, 300], [960, 400], [860, 500]);
  for (const d of [-1, 1]) { fill(coat, g, 930 + d * 92, 228, 45); fill(coal, g, 930 + d * 92, 230, 22); }
  marked(g, coat, trail([805, 340], [810, 200, 930, 205], [1050, 200, 1055, 340], [1050, 460, 930, 465], [810, 460, 805, 340]), spots(big ? [] : [[900, 240, 14], [960, 240, 14], [930, 272, 12], [835, 320, 13], [1025, 320, 13]]));
  draw(cream, g, [930, 375], [870, 350, 845, 405], [840, 458, 930, 455], [1020, 458, 1015, 405], [990, 350, 930, 375]);
  for (const d of [-1, 1]) {
    eye(g, 930 + d * 52, 320, 29);
    // the tear line every cheetah has
    draw(coal, g, [930 + d * 36, 344], [930 + d * 34, 390, 930 + d * 80, 428], [930 + d * 46, 385, 930 + d * 54, 346]);
  }
  draw(coal, g, [906, 377], [930, 366, 954, 377], [930, 410, 906, 377]);
  stroke(g, [930, 402], [930, 416]); grin(g, 910, 416, 40, 11); grin(g, 950, 416, 40, 11);
  layer(g);
  // dust kicked up behind
  if (!big) for (const [x, y, r] of [[120, 760, 34], [185, 790, 46], [80, 810, 30]]) fill(cream, g, x, y, r, r * 0.8);
  for (const x of big ? [600] : [590, 720, 1120]) tuft(g, x, 840, 85);
  if (fine) { rock(g, 440, 850, 80, 55); butterfly(g, 620, 220, 48, orange); bird(g, 800, 170, 36, blue, -1); tuft(g, 260, 870, 55); }
}

// ---- monkey ----
function monkey(g, rng, big, fine) {
  const fur = wood, face = cream, y = int(rng, -10, 10);
  sunny(g, 160, 420, big ? 78 : 62);
  if (!big) { cloud(g, 910, 250, 66); hills(g, 750, green); }
  ground(grass, g, 790, 20);
  // the branch first, its end tucked behind the trunk
  draw(brown, g, [24, 80], [500, 120, 1100, 70], [1100, 160], [500, 200, 24, 140]);
  draw(brown, g, [1020, 876], [1050, 500, 1030, 40], [1085, 10, 1140, 40], [1130, 500, 1176, 876]);
  for (const [x, ly, t] of big ? [[140, 135, 2.6], [880, 140, 3.5]] : [[90, 130, 2.3], [170, 140, 3.4], [330, 120, 2.6], [780, 140, 3.6], [890, 140, 2.7], ...(fine ? [[250, 100, 0.4], [700, 100, -0.3], [960, 85, 0.2]] : [])]) leaf(green, g, x, ly, big ? 165 : 110, t);
  layer(g, 'body');
  // tail curled round the other way, legs tucked, one arm up on the branch
  const tail = [600, 690, 800, 790, 1000, 740, 930, 590];
  tube(fur, g, tail, 46, 34);
  tube(fur, g, [930, 590, 880, 510, 800, 580, 870, 630], 34, 26);
  tube(fur, g, [460, 430 + y, 330, 390, 330, 250, 390, 150], 80, 58);
  for (const d of [-1, 1]) tube(fur, g, [530 + d * 40, 620, 530 + d * 230, 560, 530 + d * 210, 720, 530 + d * 110, 760], 84, 60);
  fill(fur, g, 530, 540 + y, 135, 160); fill(face, g, 530, 560 + y, 82, 108);
  for (const d of [-1, 1]) { fill(face, g, 530 + d * 105, 775, 72, 36, d * 0.2); for (const k of [-10, 22]) stroke(g, [530 + d * (132 + k * 0.3), 757 + k], [530 + d * 172, 753 + k]); }
  // the other arm holds up a banana
  draw(sun, g, [760, 270], [910, 350, 865, 530], [850, 570, 815, 550], [790, 520, 800, 450], [800, 360, 730, 300]);
  draw(brown, g, [760, 270], [735, 255], [715, 285], [730, 300]);
  if (!big) stroke(g, [760, 292], [870, 370, 835, 540]);
  tube(fur, g, [600, 500 + y, 700, 570, 800, 570, 815, 480], 78, 58);
  fill(face, g, 820, 462, 46, 40); for (const k of [448, 473]) stroke(g, [783, k], [830, k + 4]);
  fill(face, g, 380, 145, 42, 46); for (const x of [365, 395]) stroke(g, [x, 102], [x, 140]);
  for (const d of [-1, 1]) { fill(fur, g, 530 + d * 168, 300 + y, 74); fill(blush, g, 530 + d * 176, 300 + y, 42); }
  fill(fur, g, 530, 300 + y, 162, 158);
  draw(face, g, [530, 232 + y], [490, 170, 430, 205 + y], [370, 260, 425, 340 + y], [385, 440, 530, 450 + y], [675, 440, 635, 340 + y], [690, 260, 630, 205 + y], [570, 170, 530, 232 + y]);
  for (const d of [-1, 1]) { eye(g, 530 + d * 58, 285 + y, 35); dot(g, 530 + d * 16, 350 + y, 7); fill(blush, g, 530 + d * 100, 362 + y, 24, 17); }
  draw(red, g, [470, 385 + y], [530, 400, 590, 385 + y], [530, 465 + y, 470, 385 + y]);
  layer(g);
  if (!big) { draw(sun, g, [110, 800], [160, 870, 290, 830], [280, 810], [190, 820, 130, 780]); butterfly(g, 190, 640, 55, violet); for (const x of [790, 950]) tuft(g, x, 862, 80); }
  if (fine) { butterfly(g, 930, 440, 42, orange); bird(g, 180, 800, 46, red); for (const x of [700, 800]) bloom(g, x, 850 - 16, 34, pink); }
}

// ---- gorilla ----
function gorilla(g, rng, big, fine) {
  const fur = coal, skin = grey, t = int(rng, -8, 8);
  sunny(g, 130, 130, big ? 78 : 62);
  if (!big) { cloud(g, 340, 100, 64); hills(g, 620, green); for (const [x, h, tn] of [[130, 390, -0.04], [190, 300, 0.45], [1070, 400, 0.04], [1010, 300, -0.45]]) leaf(forest, g, x, 720, h, tn); }
  else for (const [x, tn] of [[150, 0.05], [1050, -0.05]]) leaf(forest, g, x, 740, 430, tn);
  ground(grass, g, 700, 24);
  layer(g, 'body');
  // wide shoulders, crossed legs, then long arms down to the knuckles
  draw(fur, g, [360, 720], [300, 370, 500, 320], [700, 300, 840, 720]);
  for (const d of [-1, 1]) tube(fur, g, [600 + d * 110, 650, 600 + d * 300, 660, 600 + d * 250, 800, 600 + d * 40, 790], 130, 92);
  draw(skin, g, [480, 640], [490, 440, 600, 470], [710, 440, 720, 640], [700, 740, 600, 740], [500, 740, 480, 640]);
  if (!big) { stroke(g, [600, 500], [600, 640]); stroke(g, [505, 540], [550, 580, 600, 550]); stroke(g, [695, 540], [650, 580, 600, 550]); }
  for (const d of [-1, 1]) { fill(skin, g, 600 + d * 75, 795, 68, 44, d * -0.25); if (!big) for (const k of [-22, 12]) stroke(g, [600 + d * 75 + k, 830], [600 + d * 75 + k + 6, 800]); }
  for (const d of [-1, 1]) {
    tube(fur, g, [600 + d * 170, 440, 600 + d * 320, 470, 600 + d * 300, 620, 600 + d * 285, 750], 150, 108);
    draw(skin, g, [600 + d * 230, 760], [600 + d * 280, 715, 600 + d * 345, 760], [600 + d * 355, 838, 600 + d * 285, 838], [600 + d * 225, 838, 600 + d * 230, 760]);
    for (const k of [262, 292, 322]) stroke(g, [600 + d * k, 800], [600 + d * k, 836]);
  }
  for (const d of [-1, 1]) { fill(skin, g, 600 + d * 165, 280 + t, 46, 55); fill(blush, g, 600 + d * 172, 282 + t, 22, 28); }
  draw(fur, g, [435, 390 + t], [420, 200, 510, 180 + t], [550, 80, 600, 90 + t], [650, 80, 690, 180 + t], [780, 200, 765, 390 + t], [740, 490, 600, 495], [460, 490, 435, 390 + t]);
  draw(skin, g, [600, 240 + t], [540, 195, 490, 250 + t], [460, 300, 495, 345 + t], [470, 470, 600, 470 + t], [730, 470, 705, 345 + t], [740, 300, 710, 250 + t], [660, 195, 600, 240 + t]);
  for (const d of [-1, 1]) { eye(g, 600 + d * 52, 295 + t, 30); fill(fur, g, 600 + d * 25, 363 + t, 15, 19, d * -0.5); }
  stroke(g, [550, 343 + t], [600, 320, 650, 343 + t]);
  grin(g, 600, 408 + t, 120, 24);
  layer(g);
  if (!big) { for (const x of [70, 1130]) tuft(g, x, 840, 90); butterfly(g, 900, 225, 52, orange); }
  else butterfly(g, 930, 250, 80, orange);
  if (fine) { cloud(g, 820, 90, 70); tube(green, g, [990, 860, 1040, 810, 1070, 770, 1105, 725], 16); for (const [x, y, k] of [[1018, 825, -0.9], [1068, 772, 1], [1105, 725, 0.3]]) leaf(lime, g, x, y, 70, k); for (const [x, y] of [[190, 800], [420, 880]]) bloom(g, x, y - 16, 38, pink); }
}

// ---- orangutan ----
function orangutan(g, rng, big, fine) {
  const fur = orange, skin = wood, t = int(rng, -15, 15);
  sunny(g, 1040, 430, big ? 78 : 62);
  if (!big) { cloud(g, 1050, 610, 66); cloud(g, 180, 290, 70); hills(g, 780, forest); }
  ground(green, g, 820, 20);
  draw(brown, g, [24, 90], [300, 60, 600, 100], [900, 140, 1176, 80], [1176, 145], [900, 210, 600, 165], [300, 125, 24, 160]);
  for (const [x, y, k] of big ? [[150, 140, 2.8], [1050, 140, 3.4]] : [[90, 140, 2.5], [180, 140, 3.5], [440, 110, 0.4], [760, 150, 2.6], [1040, 130, 3.6], [1120, 100, 0.7], ...(fine ? [[300, 140, -0.4], [880, 130, 0.2], [620, 150, 3.2]] : [])]) leaf(lime, g, x, y, big ? 165 : 115, k);
  layer(g, 'body');
  // one long arm holds the branch, the other waves, short legs dangle
  for (const d of [-1, 1]) {
    tube(fur, g, [560 + d * 75, 610, 560 + d * 220, 640, 560 + d * 170, 730, 560 + d * 185, 780], 92, 62);
    fill(skin, g, 560 + d * 205, 795, 54, 33, d * 0.35);
  }
  tube(fur, g, [650, 450, 840, 450, 780, 250, 800, 130], 105, 62);
  tube(fur, g, [470, 450, 330, 440, 250, 560, 220, 480 + t], 105, 62);
  draw(fur, g, [440, 450], [560, 360, 680, 450], [740, 560, 690, 660], [660, 640], [640, 710], [600, 670], [560, 720], [520, 670], [480, 710], [460, 640], [430, 660], [380, 560, 440, 450]);
  fill(skin, g, 560, 560, 80, 90);
  fill(skin, g, 797, 122, 46, 52); for (const x of [782, 812]) stroke(g, [x, 75], [x, 122]);
  fill(skin, g, 218, 462 + t, 42, 52, -0.2); for (const x of [202, 228]) stroke(g, [x, 415 + t], [x + 4, 455 + t]);
  if (!big) for (const [x, y] of [[760, 330], [330, 510]]) { stroke(g, [x, y], [x + 12, y + 45]); stroke(g, [x + 30, y - 8], [x + 46, y + 34]); }
  // wide cheek pads either side of the face
  for (const d of [-1, 1]) draw(skin, g, [560 + d * 80, 215], [560 + d * 230, 210, 560 + d * 215, 340], [560 + d * 205, 460, 560 + d * 80, 440]);
  draw(fur, g, [440, 310], [440, 190, 520, 195], [530, 150], [555, 180], [590, 145], [600, 192], [680, 195, 680, 310], [685, 440, 560, 445], [435, 440, 440, 310]);
  draw(cream, g, [560, 262], [520, 225, 485, 270], [450, 320, 490, 350], [470, 430, 560, 432], [650, 430, 630, 350], [670, 320, 635, 270], [600, 225, 560, 262]);
  for (const d of [-1, 1]) { eye(g, 560 + d * 40, 290, 27); dot(g, 560 + d * 13, 345, 6); }
  grin(g, 560, 375, 90, 24);
  layer(g);
  if (!big) { bird(g, 990, 800, 58, blue, -1); for (const x of [470, 890]) tuft(g, x, 855, 75); }
  else bird(g, 980, 800, 70, blue, -1);
  if (fine) { butterfly(g, 930, 320, 45, violet); butterfly(g, 255, 290, 50, pink); for (const [x, y] of [[245, 850], [1060, 850]]) bloom(g, x, y - 16, 36, pink); }
}

// ---- crocodile ----
function crocodile(g, rng, big, fine) {
  const skin = grass, t = int(rng, -10, 10);
  sunny(g, 130, 130, big ? 78 : 62);
  ground(sand, g, 420, 26);
  if (!big) { cloud(g, 420, 110, 80); palm(g, 1070, 440, 110); if (fine) { cloud(g, 800, 90, 65); palm(g, 210, 440, 100); } } else palm(g, 1020, 450, 140);
  draw(blue, g, [24, 720], [300, 690, 600, 730], [900, 770, 1176, 710], [1176, H - 24], [24, H - 24]);
  const leg = (x, d) => {
    tube(skin, g, [x, 610, x + d * 70, 640, x + d * 70, 700, x + d * 20, 735], 96, 58);
    draw(skin, g, [x + d * 40, 705], [x - d * 20, 705, x - d * 65, 735], [x - d * 45, 752], [x - d * 25, 740], [x - d * 5, 758], [x + d * 15, 742], [x + d * 45, 755, x + d * 40, 705]);
  };
  layer(g, 'body');
  // far legs, tail, body with its ridge of bumps
  leg(520, -1); leg(790, -1);
  const tail = [770, 590, 990, 640, 1140, 600, 1100, 430 + t];
  tube(skin, g, tail, 150, 24);
  for (let i = 0; i < (big ? 3 : 4); i++) { const x = big ? 500 + i * 130 : 570 + i * 90, y = 500 - Math.sin((x - 440) / 420 * Math.PI) * 45, w = big ? 62 : 46; sides(forest, g, x - w, y + 25, x, y - 72, x + w, y + 25); }
  draw(skin, g, [380, 560], [520, 420, 720, 480], [880, 520, 870, 640], [820, 700, 640, 695], [440, 700, 380, 640]);
  draw(cream, g, [400, 650], [620, 640, 850, 635], [810, 700, 640, 695], [460, 700, 400, 650]);
  if (!big) for (const x of fine ? [470, 530, 590, 650, 710, 770] : [500, 600, 700]) stroke(g, [x, 650], [x + 6, 692]);
  if (fine) for (const [x, y] of [[560, 530], [640, 525], [720, 545], [600, 590], [690, 595], [780, 600]]) fill(forest, g, x, y, 36, 28);
  leg(470, 1); leg(770, 1);
  // long smiling jaws
  draw(cream, g, [130, 600], [300, 640, 470, 590], [450, 700, 330, 700], [180, 690, 130, 600]);
  draw(skin, g, [100, 520], [110, 460, 190, 480], [280, 500, 340, 440], [360, 350, 430, 370], [540, 390, 520, 520], [510, 610, 420, 600], [260, 650, 130, 610], [80, 590, 100, 520]);
  stroke(g, [105, 575], [270, 610, 420, 560], [455, 545, 465, 515]);
  for (const x of big || !fine ? [165, 250, 335] : [150, 222, 294, 366]) { const y = 575 + Math.sin((x - 105) / 330 * Math.PI) * 24; sides(snow, g, x - 32, y - 2, x + 32, y + 3, x + 15, y + 52, x - 15, y + 52); }
  for (const [x, y] of [[150, 475], [215, 490]]) { fill(skin, g, x, y, 34, 28); dot(g, x, y - 4, 9); }
  for (const x of [360, 465]) { fill(skin, g, x, 385, 56, 58); eye(g, x, 380, 34, -5); }
  fill(blush, g, 455, 500, 30, 22);
  layer(g);
  bird(g, big ? 700 : 760, big ? 280 : 300, big ? 62 : 46, red, -1);
  if (big) return;
  for (const [x, y] of [[180, 820], [520, 800], [850, 835]]) fill(pale, g, x, y, 90, 24);
  lily(g, 1030, 830, 90);
  for (const x of [28, 58]) { tube(forest, g, rod(x, 700, x, 530 + x % 60), 16); fill(brown, g, x, 530 + x % 60, 19, 44); }
  butterfly(g, 560, 240, 52, orange);
  if (fine) { lily(g, 350, 850, 62); butterfly(g, 300, 250, 40, violet); rock(g, 950, 520, 60, 45); tuft(g, 75, 445, 60); }
}

// ---- camel ----
function camel(g, rng, big, fine) {
  const coat = wood, t = int(rng, -10, 10);
  sunny(g, 130, 130, big ? 80 : 64);
  if (!big) { cloud(g, 390, 100, 70); draw(amber, g, [24, 620], [260, 380, 560, 610], [820, 400, 1176, 580], [1176, 720], [24, 720]); palm(g, 150, 690, 120); if (fine) palm(g, 1060, 650, 90); }
  else draw(amber, g, [24, 640], [300, 420, 640, 640], [900, 480, 1176, 600], [1176, 720], [24, 720]);
  ground(sand, g, 700, 24);
  const leg = (x, knee, foot) => {
    tube(coat, g, [x, 540, x + 10, 640, knee, 650, knee, 690], 82, 42);
    tube(coat, g, rod(knee, 690, foot, 815), 46, 36);
    fill(coat, g, knee, 692, 30, 27);
    draw(brown, g, [foot - 42, 842], [foot - 40, 798, foot, 800], [foot + 40, 798, foot + 42, 842]);
  };
  layer(g, 'body');
  tube(coat, g, [310, 430, 230, 450, 250, 540, 240, 590], 28, 18);
  draw(brown, g, [240, 575], [200, 650, 240, 680], [285, 650, 240, 575]);
  leg(390, 350, 360); leg(660, 690, 690);
  // two humps and the body
  draw(coat, g, [300, 500], [280, 400, 350, 380], [390, 180, 455, 200], [510, 220, 525, 370], [560, 390, 590, 360], [640, 160, 710, 200], [760, 230, 760, 390], [810, 470, 760, 560], [650, 640, 440, 610], [300, 600, 300, 500]);
  leg(440, 430, 440); leg(720, 750, 770);
  // a striped blanket between the humps
  marked(g, red, trail([450, 372], [545, 420, 630, 372], [660, 560], [430, 560]), () => { for (const [y, c, h] of big ? [[455, sun, 55]] : [[425, sun, 34], [485, blue, 34]]) flat(c, g, 380, y, 340, h, 3); });
  if (!big) for (let x = 455; x <= 635; x += 60) fill(sun, g, x, 590, 28, 32);
  // the neck dips and rises to a long soft face
  tube(coat, g, [730, 480, 960, 600, 900, 330, 910, 240 + t], 150, 80);
  for (const d of [-1, 1]) { fill(coat, g, 915 + d * 85, 150 + t, 28, 52, d * 0.85); fill(blush, g, 915 + d * 86, 150 + t, 12, 30, d * 0.85); }
  draw(coat, g, [835, 230 + t], [820, 120, 915, 125 + t], [1010, 120, 995, 230 + t], [990, 260, 1010, 300 + t], [1030, 390, 920, 390 + t], [810, 390, 825, 300 + t], [845, 260, 835, 230 + t]);
  draw(cream, g, [840, 310 + t], [850, 260, 920, 275 + t], [990, 260, 998, 310 + t], [1010, 385, 920, 385 + t], [825, 385, 840, 310 + t]);
  for (const d of [-1, 1]) { eye(g, 915 + d * 40, 208 + t, 27); draw(coat, g, [915 + d * 14, 190 + t], [915 + d * 40, 150, 915 + d * 72, 188 + t], [915 + d * 42, 178, 915 + d * 14, 190 + t]); fill(brown, g, 915 + d * 34, 305 + t, 10, 15, d * 0.6); }
  stroke(g, [920, 320 + t], [920, 342 + t]); grin(g, 920, 342 + t, 96, 15);
  layer(g);
  for (const x of big ? [200] : [130, 560, 900, 1090]) tuft(g, x, 850, 75);
  if (fine) { bird(g, 690, 190, 36, blue); butterfly(g, 180, 270, 45, violet); rock(g, 1100, 760, 55, 45); rock(g, 270, 780, 50, 36); for (const [x, y] of [[600, 700], [840, 730]]) bloom(g, x, y - 16, 28, orange); }
}

// ---- meerkats ----
function meerkat(g, x, y, s, look, big) {
  at(g, x, y, s, 0, () => {
    const fur = wood;
    tube(fur, g, [40, -60, 130, -10, 170, -30, 185, -90], 46, 36);
    tube(brown, g, [40, -60, 130, -10, 170, -30, 185, -90], 46, 36, 0.66, 1);
    for (const d of [-1, 1]) { fill(fur, g, d * 70, -55, 45, 60, d * 0.3); fill(brown, g, d * 85, -10, 50, 24); }
    draw(fur, g, [-75, -70], [-100, -200, -55, -300], [0, -340, 55, -300], [100, -200, 75, -70], [0, -20, -75, -70]);
    draw(cream, g, [-45, -90], [-65, -200, 0, -250], [65, -200, 45, -90], [0, -55, -45, -90]);
    if (!big) for (const d of [-1, 1]) for (const k of [-190, -140]) stroke(g, [d * 50, k - 10], [d * 82, k]);
    // little paws held together
    for (const d of [-1, 1]) { tube(fur, g, [d * 62, -240, d * 90, -180, d * 50, -150, d * 18, -165], 40, 28); fill(brown, g, d * 17, -166, 18, 22, d * 0.3); }
    for (const d of [-1, 1]) fill(brown, g, d * 72 + look, -385, 25, 30, d * 0.5);
    draw(cream, g, [look - 80, -340], [look - 75, -430, look, -428], [look + 75, -430, look + 80, -340], [look + 45, -275, look, -268], [look - 45, -275, look - 80, -340]);
    for (const d of [-1, 1]) { fill(brown, g, look + d * 34, -358, 30, 34, d * -0.4); eye(g, look + d * 33, -357, 20); }
    draw(coal, g, [look - 17, -316], [look, -326, look + 17, -316], [look, -292, look - 17, -316]);
    grin(g, look, -292, 36, 9);
  });
}
function meerkats(g, rng, big, fine) {
  const look = int(rng, 14, 30);
  savannah(g, rng, big, fine, { horizon: 640, sunX: big ? 130 : 1060 });
  if (!big) { acacia(g, 160, 700, 110); if (fine) acacia(g, 1050, 700, 90); }
  draw(wood, g, [110, 850], [220, 640, 600, 660], [980, 640, 1090, 850], [600, 890, 110, 850]);
  layer(g, 'body');
  if (!big) meerkat(g, 300, 770, 1, -look, big);
  meerkat(g, big ? 870 : 890, 760, 1.05, look, big);
  meerkat(g, big ? 450 : 590, 790, 1.4, 0, big);
  layer(g);
  // the burrow door
  fill(coal, g, big ? 670 : 790, 830, 70, 32);
  for (const x of big ? [1090] : [80, 1100, 420]) tuft(g, x, 860, 85);
  if (!big) { rock(g, 1020, 850, 60, 50); bird(g, 390, 220, 38, blue); }
  if (fine) { rock(g, 200, 860, 55, 40); butterfly(g, 780, 180, 46, orange); for (const [x, y] of [[510, 850], [670, 860], [960, 790]]) fill(sand, g, x, y, 30, 18); }
}

// ---- lions ----
function cat(g, x, y, s, coat, mane) {
  at(g, x, y, s, 0, () => {
    if (mane) {
      draw(mane, g, [0, -200], ...Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i + 1) / 13 * TAU, m = a - Math.PI / 13; return [Math.cos(m) * 260, Math.sin(m) * 260, Math.cos(a) * 200, Math.sin(a) * 200]; }));
    }
    for (const d of [-1, 1]) { fill(coat, g, d * 105, -105, 48); fill(blush, g, d * 105, -102, 24); }
    draw(coat, g, [-130, 0], [-130, -135, 0, -135], [130, -135, 130, 0], [125, 135, 0, 140], [-125, 135, -130, 0]);
    draw(cream, g, [0, 25], [-45, 5, -75, 50], [-100, 112, 0, 112], [100, 112, 75, 50], [45, 5, 0, 25]);
    for (const d of [-1, 1]) eye(g, d * 52, -30, 29);
    draw(brown, g, [-30, 28], [0, 16, 30, 28], [20, 52, 0, 60], [-20, 52, -30, 28]);
    stroke(g, [0, 60], [0, 75]); grin(g, -22, 75, 44, 12); grin(g, 22, 75, 44, 12);
  });
}
function sitting(g, x, y, s, coat, tailSide) {
  at(g, x, y, s, 0, () => {
    const tail = [tailSide * 100, -40, tailSide * 240, 10, tailSide * 260, -120, tailSide * 210, -170];
    tube(coat, g, tail, 36, 24);
    fill(brown, g, tailSide * 205, -185, 28, 42, tailSide * -0.5);
    for (const d of [-1, 1]) fill(coat, g, d * 100, -90, 75, 90);
    draw(coat, g, [-100, -20], [-130, -250, 0, -270], [130, -250, 100, -20]);
    for (const d of [-1, 1]) { tube(coat, g, rod(d * 45, -170, d * 48, -28), 70); fill(cream, g, d * 52, -22, 48, 28); stroke(g, [d * 52, -34], [d * 52, 5]); }
  });
}
function lions(g, rng, big, fine) {
  const t = int(rng, -8, 8);
  savannah(g, rng, big, fine, { horizon: 610, sunX: 110 });
  if (!big) { acacia(g, 960, 690, 150, fine); rock(g, 130, 700, 90, 110); }
  // father, mother and cub; the youngest get father and cub
  const dad = big ? 420 : 340, cub = big ? 830 : 600, k = big ? 0.82 : 0.62;
  layer(g, 'body');
  sitting(g, dad, 800, 1.25, amber, -1);
  cat(g, dad, 390 + t, 1.08, amber, brown);
  if (!big) { sitting(g, 850, 810, 1.1, sun, 1); cat(g, 850, 470 - t, 0.94, sun); }
  sitting(g, cub, 850, big ? 0.95 : 0.72, sun, 1);
  cat(g, cub, (big ? 580 : 640) + t, k, sun);
  layer(g);
  for (const x of big ? [120] : [100, 1100]) tuft(g, x, 860, 85);
  if (fine) { butterfly(g, 630, 190, 55, violet); bird(g, 1095, 395, 36, red, -1); for (const [x, y] of [[190, 860], [990, 860]]) bloom(g, x, y - 16, 34, pink); }
}

// ---- warthog ----
function warthog(g, rng, big, fine) {
  savannah(g, rng, big, fine, { horizon: 620, sunX: 1060, colour: wood });
  if (!big) { acacia(g, 995, 680, 130); if (fine) acacia(g, 140, 690, 95); }
  const skin = '#c9b3a8', hair = brown, t = int(rng, -10, 10);
  const leg = (x, foot) => {
    tube(skin, g, rod(x, 580, foot, 800), 76, 46);
    draw(coal, g, [foot - 30, 790], [foot + 26, 790], [foot + 34, 842], [foot - 38, 842]);
    stroke(g, [foot - 2, 812], [foot - 3, 842]);
  };
  layer(g, 'body');
  // trotting with its tail straight up like a flag
  tube(skin, g, [870, 460, 960, 420, 930, 320, 950, 220 + t], 30, 18);
  draw(hair, g, [950, 235 + t], [890, 180, 930, 110 + t], [945, 155], [975, 115 + t], [1020, 190, 950, 235 + t]);
  leg(550, 500); leg(800, 850);
  fill(skin, g, 660, 520, 250, 155);
  draw(hair, g, [420, 420], [430, 330], [480, 372], [500, 290], [550, 355], [590, 280], [630, 350], [690, 290], [710, 368], [780, 325], [790, 400], [860, 380], [830, 450], [640, 420, 420, 420]);
  leg(620, 650); leg(760, 730);
  // broad face with tusks and the bumps warthogs have
  for (const d of [-1, 1]) { draw(skin, g, [370 + d * 100, 300], [370 + d * 130, 180, 370 + d * 225, 170], [370 + d * 230, 270, 370 + d * 165, 350]); draw(blush, g, [370 + d * 132, 290], [370 + d * 150, 225, 370 + d * 198, 210], [370 + d * 200, 275, 370 + d * 158, 325]); }
  for (const x of [320, 370, 420]) petal(hair, g, x, 310, x === 370 ? 130 : 105, 34, (x - 370) / 120);
  draw(skin, g, [230, 370], [240, 260, 370, 265], [500, 260, 510, 370], [520, 450, 460, 500], [480, 640, 370, 640], [260, 640, 280, 500], [220, 450, 230, 370]);
  for (const d of [-1, 1]) {
    fill(skin, g, 370 + d * 145, 455, 42, 32, d * 0.4);
    draw(cream, g, [370 + d * 70, 560], [370 + d * 190, 590, 370 + d * 180, 455], [370 + d * 165, 540, 370 + d * 82, 525]);
    eye(g, 370 + d * 65, 370, 30);
    stroke(g, [370 + d * 100, 325], [370 + d * 65, 305, 370 + d * 32, 327]);
  }
  fill(blush, g, 370, 565, 100, 70);
  for (const d of [-1, 1]) fill(coal, g, 370 + d * 38, 555, 20, 28);
  grin(g, 370, 610, 70, 10);
  layer(g);
  for (const [x, y] of big ? [[1060, 810]] : [[130, 820], [1060, 810], [940, 850]]) tuft(g, x, y, 90);
  if (!big) { for (const [x, y, r] of [[930, 760, 34], [1000, 730, 46]]) fill(cream, g, x, y, r, r * 0.8); butterfly(g, 105, 550, 50, violet); }
  if (fine) { butterfly(g, 700, 190, 40, orange); bird(g, 700, 372, 34, red, -1); rock(g, 240, 760, 60, 50); tuft(g, 420, 860, 60); }
}

// ---- lemur ----
function lemur(g, rng, big, fine) {
  const fur = grey, t = int(rng, -10, 10);
  sunny(g, 140, 140, big ? 80 : 64);
  if (!big) { cloud(g, 320, 340, 80); hills(g, 700, green); }
  ground(grass, g, 760, 20);
  layer(g, 'body');
  // the ringed tail sweeps up and curls over
  const tail = [640, 690, 1180, 760, 1120, 60, 780, 140 + t];
  const rings = big ? 5 : 9;
  tube(snow, g, tail, 130, 92);
  marked(g, snow, tubePath(tail, 130, 92), () => {
    for (let i = 1; i < rings; i += 2) {
      const edge = d => [0, 0.5, 1].map(j => { const k = (i + j) / rings, [x, y] = along(tail, k), [nx, ny] = along(tail, k + 0.01), a = Math.atan2(ny - y, nx - x); return [x - Math.sin(a) * 90 * d, y + Math.cos(a) * 90 * d]; });
      sides(coal, g, ...[...edge(1), ...edge(-1).reverse()].flat());
    }
  });
  // sitting on a log
  for (const d of [-1, 1]) fill(fur, g, 520 + d * 120, 650, 82, 105, d * 0.35);
  draw(fur, g, [410, 660], [380, 400, 520, 390], [660, 400, 630, 660], [520, 740, 410, 660]);
  draw(snow, g, [455, 640], [440, 450, 520, 445], [600, 450, 585, 640], [520, 700, 455, 640]);
  layer(g);
  draw(wood, g, [190, 720], [500, 690, 880, 720], [930, 770, 880, 830], [500, 800, 190, 830], [140, 775, 190, 720]);
  fill(cream, g, 190, 775, 40, 55); fill(wood, g, 190, 775, 18, 28);
  if (!big) for (const [x, y] of [[290, 770], [640, 750], [740, 790]]) stroke(g, [x, y], [x + 90, y - 4]);
  layer(g, 'body');
  for (const d of [-1, 1]) { fill(fur, g, 520 + d * 105, 715, 62, 34, d * 0.25); for (const k of [-18, 18]) stroke(g, [520 + d * 105 + k, 720], [520 + d * 105 + k, 750]); }
  for (const d of [-1, 1]) { tube(fur, g, [520 + d * 90, 470, 520 + d * 190, 530, 520 + d * 120, 620, 520 + d * 45, 600], 62, 42); fill(coal, g, 520 + d * 38, 600, 30, 28); }
  for (const d of [-1, 1]) {
    draw(snow, g, [520 + d * 60, 210], [520 + d * 110, 90, 520 + d * 185, 110], [520 + d * 195, 200, 520 + d * 140, 290]);
    draw(coal, g, [520 + d * 95, 205], [520 + d * 125, 140, 520 + d * 162, 140], [520 + d * 168, 200, 520 + d * 130, 245]);
  }
  draw(snow, g, [360, 310], [360, 170, 520, 170], [680, 170, 680, 310], [650, 390, 565, 420], [520, 490, 475, 420], [390, 390, 360, 310]);
  draw(fur, g, [455, 188], [520, 165, 585, 188], [560, 250, 520, 262], [480, 250, 455, 188]);
  for (const d of [-1, 1]) {
    draw(coal, g, [520 + d * 30, 300], [520 + d * 45, 225, 520 + d * 112, 245], [520 + d * 150, 300, 520 + d * 100, 350], [520 + d * 50, 355, 520 + d * 30, 300]);
    fill(amber, g, 520 + d * 76, 298, 34); dot(g, 520 + d * 76, 300, 17);
    glint(g, 520 + d * 76 - 7, 293, 6);
  }
  draw(coal, g, [480, 400], [520, 375, 560, 400], [545, 450, 520, 458], [495, 450, 480, 400]);
  grin(g, 520, 462, 46, 10);
  layer(g);
  if (!big) { for (const x of [90, 1070]) tuft(g, x, 860, 90); butterfly(g, 220, 500, 56, violet); }
  else butterfly(g, 210, 450, 80, violet);
  if (fine) { cloud(g, 620, 70, 52); bird(g, 220, 720, 40, red); butterfly(g, 1090, 110, 36, orange); for (const [x, y] of [[300, 860], [500, 870], [800, 865]]) bloom(g, x, y - 16, 32, pink); }
}

// ---- the whole savannah at evening ----
function savanna(g, rng, big, fine) {
  const t = int(rng, -30, 30);
  fill(amber, g, 600 + t, 330, big ? 210 : 170);
  if (!big) for (const [x, y] of [[360, 130], [850, 120]]) cloud(g, x, y, 80);
  hills(g, 500, violet);
  ground(sand, g, 540, 20);
  acacia(g, big ? 285 : 250, 690, big ? 220 : 195, fine);
  // giraffe in the distance, elephant at the water
  const tall = 965;
  for (const x of [-70, -25, 45, 90]) tube(sun, g, rod(tall + x, 560, tall + x * 1.15, 730), big ? 40 : 34, big ? 34 : 24);
  tube(sun, g, [tall - 50, 520, tall - 70, 400, tall - 95, 330, tall - 110, 260], 76, 42);
  fill(sun, g, tall, 545, 125, 82);
  if (!big) for (const [x, y, r] of [[-60, 525, 24], [5, 560, 28], [60, 515, 24], [-72, 420, 17], [-92, 350, 14], [85, 565, 18]]) splotch(brown, g, tall + x, y, r, x);
  for (const d of [-1, 1]) { tube(brown, g, rod(tall - 112 + d * 18, 230, tall - 112 + d * 28, 182), 16); fill(sun, g, tall - 112 + d * 55, 244, 34, 18, d * -0.3); }
  fill(sun, g, tall - 112, 265, 48, 55); fill(cream, g, tall - 112, 298, 38, 26);
  for (const d of [-1, 1]) dot(g, tall - 112 + d * 20, 252, 10);
  draw(blue, g, [250, 800], [420, 720, 720, 750], [1000, 730, 1100, 810], [800, 876, 500, 860], [300, 860, 250, 800]);
  fill(grey, g, 500, 650, 165, 105);
  for (const d of [-1, 1]) draw(grey, g, [500 + d * 80, 500], [500 + d * 250, 420, 500 + d * 230, 590], [500 + d * 210, 690, 500 + d * 80, 640]);
  for (const d of [-1, 1]) flat(grey, g, 500 + d * 125 - 45, 660, 90, 150, 30);
  draw(grey, g, [390, 560], [380, 430, 500, 435], [620, 430, 610, 560], [610, 660, 540, 680], [540, 770, 575, 765], [595, 735], [628, 765], [610, 835, 535, 830], [460, 820, 470, 680], [395, 660, 390, 560]);
  if (!big) for (const y of [700, 745]) stroke(g, [478, y], [505, y + 10, 540, y - 4]);
  for (const d of [-1, 1]) { eye(g, 500 + d * 52, 545, 23); draw(cream, g, [500 + d * 62, 620], [500 + d * 130, 660, 500 + d * 135, 710], [500 + d * 85, 690, 500 + d * 45, 648]); }
  for (const [x, y] of big ? [[150, 830]] : [[130, 820], [1100, 850], [860, 740]]) tuft(g, x, y, 80);
  bird(g, big ? 170 : 590, big ? 180 : 150, 50, red);
  if (!big) { bird(g, 1070, 150, 34, blue, -1); rock(g, 180, 760, 70, 50); }
  if (fine) { bird(g, 250, 190, 30, red); lily(g, 930, 810, 70); tuft(g, 330, 740, 55); }
}

const wild = (id, title, say, run, themes = ['animals', 'nature'], more) => page(id, title, say, themes, sky, run, more);
export const SAFARI = [
  wild('giraffe', 'Giraffe', 'A tall giraffe!', giraffe, undefined, { moves: 'sway' }),
  wild('zebra', 'Zebra', 'A stripy zebra!', zebra, undefined, { moves: 'hop' }),
  wild('hippo', 'Hippo', 'A happy hippo!', hippo, undefined, { moves: 'sway' }),
  wild('rhino', 'Rhino', 'A big rhino!', rhino, undefined, { moves: 'sway', backdrop: 'desert' }),
  wild('tiger', 'Tiger', 'A resting tiger.', tiger, undefined, { moves: 'hop' }),
  wild('leopard', 'Leopard', 'A leopard up a tree!', leopard, undefined, { moves: 'sway' }),
  wild('cheetah', 'Cheetah', 'Run, cheetah, run!', cheetah, undefined, { moves: 'hop' }),
  wild('monkey', 'Monkey', 'A cheeky monkey!', monkey, undefined, { moves: 'sway' }),
  wild('gorilla', 'Gorilla', 'A gentle gorilla.', gorilla, undefined, { moves: 'sway' }),
  wild('orangutan', 'Orangutan', 'Swing, orangutan!', orangutan, undefined, { moves: 'sway' }),
  wild('crocodile', 'Crocodile', 'A smiling crocodile!', crocodile, undefined, { moves: 'swim', backdrop: 'pond' }),
  wild('camel', 'Camel', 'A camel in the sand.', camel, undefined, { moves: 'sway', backdrop: 'desert' }),
  wild('meerkats', 'Meerkats', 'Meerkats keeping watch.', meerkats, undefined, { moves: 'sway', backdrop: 'desert' }),
  wild('lions', 'Lion Family', 'A family of lions.', lions, undefined, { moves: 'sway', backdrop: 'desert' }),
  wild('warthog', 'Warthog', 'Trot, warthog, trot!', warthog, undefined, { moves: 'hop' }),
  wild('lemur', 'Lemur', 'Look at that stripy tail!', lemur, undefined, { moves: 'sway' }),
  wild('savanna', 'Savanna Evening', 'Evening on the savanna.', savanna),
];
