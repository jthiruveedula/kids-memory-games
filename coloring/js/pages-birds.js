// Birds, from the garden to the jungle.
import { int } from '../../js/engine/random.js';
import { H, INK, TAU, W, dot, glint, layer, line } from './pen.js';
import { bloom, cloud, egg, fill, flat, form, ground, leaf, page, palm, petal, sides, star, sunny } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', rose = '#f26088', pink = '#ff94bb', blush = '#ffb3c0';
const violet = '#9668d2', lilac = '#c4a1ee', blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58', brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0';
const cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8', coal = '#6d6f86';

// ---- the pen ----
// A closed outline from steps: [x, y] a line, [cx, cy, x, y] a bend, [c1x, c1y, c2x, c2y, x, y] a curve.
const draw = (colour, g, start, ...steps) => form(colour, g, p => {
  p.moveTo(...start);
  for (const s of steps) p[s.length === 2 ? 'lineTo' : s.length === 4 ? 'quadraticCurveTo' : 'bezierCurveTo'](...s);
});
// A neck, a leg or a branch: a round-ended band along a curve, thick at one end and thinner at the other.
function tube(colour, g, [ax, ay, bx, by, cx, cy, dx, dy], w0, w1 = w0) {
  const left = [], right = [], angle = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, u = 1 - t, r = (w0 + (w1 - w0) * t) / 2;
    const x = u * u * u * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t * t * t * dx;
    const y = u * u * u * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t * t * t * dy;
    const a = Math.atan2(u * u * (by - ay) + 2 * u * t * (cy - by) + t * t * (dy - cy), u * u * (bx - ax) + 2 * u * t * (cx - bx) + t * t * (dx - cx));
    angle.push(a);
    left.push([x + r * Math.sin(a), y - r * Math.cos(a)]); right.push([x - r * Math.sin(a), y + r * Math.cos(a)]);
  }
  form(colour, g, p => {
    for (const q of left) p.lineTo(...q);
    p.arc(dx, dy, w1 / 2, angle[24] - Math.PI / 2, angle[24] + Math.PI / 2);
    for (let i = 24; i >= 0; i--) p.lineTo(...right[i]);
    p.arc(ax, ay, w0 / 2, angle[0] + Math.PI / 2, angle[0] + Math.PI * 1.5);
  });
}
const rod = (colour, g, x0, y0, x1, y1, w0, w1 = w0) => tube(colour, g, [x0, y0, x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3, x0 + (x1 - x0) * 2 / 3, y0 + (y1 - y0) * 2 / 3, x1, y1], w0, w1);
// Draws `fn` the other way round, about the line at x.
const mirror = (g, x, fn) => { g.save(); g.translate(x, 0); g.scale(-1, 1); g.translate(-x, 0); fn(); g.restore(); };
function eye(g, x, y, r) {
  fill(snow, g, x, y, r); dot(g, x + r * 0.12, y + r * 0.05, r * 0.66);
  glint(g, x + r * 0.34, y - r * 0.2, r * 0.2); g.fillStyle = INK;
}
// Long feathers fanned from one point. Turn 0 points up, and grows clockwise.
function fan(colours, g, x, y, from, to, n, long, wide, short = 0) {
  for (let i = 0; i < n; i++) petal(colours[i % colours.length], g, x, y, long - short * Math.abs(i / Math.max(1, n - 1) - 0.5) * 2, wide, from + (to - from) * i / Math.max(1, n - 1));
}
// A foot on the ground, toes pointing the way of d.
function foot(colour, g, x, y, s, d = 1) {
  draw(colour, g, [x - d * s * 0.2, y - s * 0.34], [x + d * s * 0.5, y - s * 0.3, x + d * s, y], [x + d * s * 0.66, y - s * 0.04, x + d * s * 0.56, y + s * 0.16], [x + d * s * 0.36, y - s * 0.04, x + d * s * 0.1, y + s * 0.18], [x - d * s * 0.1, y, x - d * s * 0.56, y + s * 0.06], [x - d * s * 0.3, y - s * 0.2, x - d * s * 0.2, y - s * 0.34]);
}
// Toes curled over a perch.
const grip = (colour, g, x, y, s) => { for (const d of [-1, 0, 1]) fill(colour, g, x + d * s * 0.62, y + Math.abs(d) * s * 0.12, s * 0.34, s * 0.7, -d * 0.2); };
const water = (colour, g, y, depth = 26) => draw(colour, g, [24, y], ...Array.from({ length: 6 }, (_, i) => [24 + 192 * i + 96, y + (i % 2 ? depth : -depth), 24 + 192 * (i + 1), y]), [W - 24, H - 24], [24, H - 24]);
const ripple = (g, x, y, s) => line(g, p => { p.moveTo(x - s, y); p.quadraticCurveTo(x - s / 2, y - s * 0.3, x, y); p.quadraticCurveTo(x + s / 2, y + s * 0.3, x + s, y); });
function fish(colour, g, x, y, s, d = 1) {
  draw(colour, g, [x - d * s * 0.7, y], [x - d * s * 1.5, y - s * 0.6], [x - d * s * 1.3, y], [x - d * s * 1.5, y + s * 0.6]);
  draw(colour, g, [x - d * s * 0.8, y], [x, y - s * 0.95, x + d * s, y], [x, y + s * 0.95, x - d * s * 0.8, y]);
  dot(g, x + d * s * 0.5, y - s * 0.1, s * 0.12);
}
function reed(g, x, y, tall, lean, head) {
  rod(forest, g, x, y, x + lean, y - tall, 16, 12);
  if (head) fill(brown, g, x + lean * 0.86, y - tall * 0.86, 22, 56, Math.atan2(lean, tall));
}
function lilypad(g, x, y, s, flower) {
  form(green, g, p => { p.moveTo(x, y); p.ellipse(x, y, s, s * 0.34, 0, 0.35, TAU - 0.35); });
  if (flower) { fan([pink, blush], g, x - s * 0.2, y - s * 0.02, -1.25, 1.25, 5, s * 0.72, s * 0.24); fill(sun, g, x - s * 0.2, y - s * 0.04, s * 0.18, s * 0.12); }
}
function peaks(g, y, fine) {
  for (const [x, top, half] of [[230, y - 330, 300], [930, y - 290, 330], [590, y - 220, 290]]) {
    sides(grey, g, x - half, y, x, top, x + half, y);
    const k = 0.34, h = (y - top) * k;
    draw(snow, g, [x - half * k, top + h], [x, top], [x + half * k, top + h], [x + half * k * 0.4, top + h * 0.78], [x, top + h * 1.12], [x - half * k * 0.45, top + h * 0.78]);
  }
}
const pineTree = (g, x, y, s) => {
  flat(brown, g, x - s * 0.1, y - s * 0.3, s * 0.2, s * 0.3, 3);
  for (let i = 0; i < 3; i++) sides(forest, g, x - s * (0.55 - i * 0.1), y - s * (0.25 + i * 0.36), x, y - s * (0.95 + i * 0.36), x + s * (0.55 - i * 0.1), y - s * (0.25 + i * 0.36));
};
const tuft = (g, x, y, s) => fan([green], g, x, y, -0.8, 0.8, 3, s, s * 0.22, s * 0.3);
const moon = (g, x, y, r, plain) => { fill(sun, g, x, y, r); if (plain) return; fill(cream, g, x - r * 0.35, y - r * 0.2, r * 0.2); fill(cream, g, x + r * 0.3, y + r * 0.3, r * 0.26); fill(cream, g, x + r * 0.2, y - r * 0.48, r * 0.14); };

// ---- flamingo in a lagoon ----
function flamingo(g, rng, big, fine) {
  const k = int(rng, 0, 80);
  sunny(g, 140 + k, 140, big ? 90 : 72);
  if (!big) { cloud(g, 420, 130 + k / 2, 90); palm(g, 1020, 640, 150); }
  water(blue, g, 640);
  if (!big) {
    for (const [x, t] of [[90, 250], [160, 190], [240, 270]]) reed(g, x, 830, t, (x - 160) / 3, true);
    lilypad(g, 960, 780 + k / 3, 100, true); lilypad(g, 330, 830, 80, fine);
  }
  layer(g, 'body');
  // the far leg is folded up, the near one stands in the water
  rod(rose, g, 640, 520, 530, 610, 38, 32); rod(rose, g, 530, 610, 660, 640, 32, 30); foot(rose, g, 672, 650, 56);
  rod(rose, g, 700, 520, 712, 660, 42, 36); rod(rose, g, 712, 660, 706, 820, 36, 32); fill(rose, g, 712, 660, 27);
  layer(g);
  draw(blue, g, [650, 820], [710, 796, 780, 820], [710, 862, 650, 820]); ripple(g, 720, 868, 90);
  layer(g, 'body');
  fan([rose, pink, rose], g, 760, 440, 1.25, 2.15, 3, 220, 54);
  draw(pink, g, [500, 420], [520, 300, 780, 290, 870, 420], [860, 530, 700, 580, 600, 540], [520, 520, 490, 470, 500, 420]);
  draw(rose, g, [590, 400], [700, 330, 830, 370, 900, 470], [780, 470, 700, 540, 610, 470]);
  if (fine) for (let i = 0; i < 4; i++) petal(i % 2 ? pink : blush, g, 640 + i * 42, 420 + i * 6, 120, 30, 1.85);
  tube(pink, g, [560, 450, 330, 420, 640, 250, 500, 200], 90, 50);
  fill(pink, g, 480, 200, 82, 72);
  draw(cream, g, [424, 172], [330, 160, 296, 236], [310, 270, 340, 280], [350, 232, 438, 244]);
  draw(coal, g, [296, 236], [304, 300, 356, 326], [352, 290, 340, 280], [310, 270, 296, 236]);
  eye(g, 482, 182, 28); fill(blush, g, 506, 234, 26, 16);
  layer(g);
  if (fine) { for (const [x, y] of [[1010, 700], [500, 740], [850, 690]]) ripple(g, x, y, 60); fish(orange, g, 480, 790, 42, -1); fish(amber, g, 870, 860, 30); }
}

// ---- toucan on a jungle branch ----
function toucan(g, rng, big, fine) {
  const k = int(rng, 0, 2), k2 = [orange, pink, violet][k];
  for (const [x, y, t, c] of big ? [[40, 860, 0.5, green], [1170, 830, -0.55, forest]] : [[40, 420, 1.15, green], [40, 860, 0.45, forest], [1175, 500, -1.15, forest], [1170, 860, -0.5, green], [1150, 40, -2.25, green], [50, 40, 2.3, forest]]) leaf(c, g, x, y, big ? 330 : 290, t);
  // long tail below the perch
  draw(coal, g, [720, 600], [800, 660, 850, 840], [810, 875, 765, 860], [700, 740, 640, 640]);
  tube(brown, g, [30, 690, 380, 640, 800, 700, 1170, 640], 66, 46);
  if (!big) for (const [x, y, t] of [[220, 650, -0.5], [1050, 635, 0.6], [330, 690, 2.6]]) leaf(lime, g, x, y, 120, t);
  layer(g, 'body');
  draw(coal, g, [480, 350], [500, 250, 700, 240, 740, 380], [790, 520, 770, 640, 680, 660], [560, 690, 470, 600, 470, 490], [470, 430, 460, 390, 480, 350]);
  draw(sun, g, [478, 380], [560, 350, 620, 400, 610, 500], [600, 580, 530, 610, 490, 570], [466, 500, 464, 430, 478, 380]);
  if (!big) draw(red, g, [480, 576], [540, 600, 600, 540], [640, 610, 560, 645], [500, 640, 480, 576]);
  draw(coal, g, [620, 450], [760, 420, 790, 540, 770, 640], [700, 610, 620, 580, 620, 450]);
  if (fine) for (let i = 0; i < 3; i++) petal(navy, g, 645 + i * 36, 480 + i * 16, 130, 28, 2.65);
  // the great beak
  draw(orange, g, [500, 260], [400, 190, 210, 210, 140, 320], [132, 345, 150, 360], [250, 320, 390, 350, 505, 365]);
  draw(red, g, [150, 360], [250, 320, 390, 350, 505, 365], [470, 420, 330, 430, 240, 400], [190, 385, 150, 360]);
  draw(k2, g, [505, 262], [465, 242, 420, 232], [445, 300, 440, 357], [475, 362, 505, 365], [520, 320, 505, 262]);
  if (!big) draw(coal, g, [186, 260], [156, 285, 140, 320], [132, 345, 150, 360], [178, 345, 206, 340], [178, 300, 186, 260]);
  draw(aqua, g, [505, 262], [560, 232, 610, 280], [620, 340, 570, 370], [530, 385, 505, 365], [520, 320, 505, 262]);
  eye(g, 560, 302, 36);
  for (const x of [560, 650]) grip(amber, g, x, 672, 40);
  layer(g);
  if (!big) for (const [x, y] of [[990, 300 + k * 30], [1070, 390], [930, 180]]) bloom(g, x, y, 56, k2, sun);
  if (fine) { for (const [x, y] of [[300, 120], [820, 130]]) bloom(g, x, y, 46, pink, sun); for (const [x, y] of [[880, 760], [930, 800], [850, 815]]) fill(violet, g, x, y, 30); line(g, p => { p.moveTo(890, 668); p.lineTo(882, 750); }); }
}

// ---- a macaw flying over the trees ----
function macaw(g, rng, big, fine) {
  const k = int(rng, 0, 90);
  sunny(g, 1040 - k / 2, 140, big ? 90 : 75);
  if (!big) { cloud(g, 180 + k, 140, 95); cloud(g, 830, 330, 70); }
  for (const [x, y, r] of big ? [[170, 876, 130], [1030, 876, 130]] : [[130, 876, 100], [1050, 876, 120], [310, 876, 110], [870, 876, 90], [500, 876, 80]]) {
    draw(x % 3 ? green : forest, g, [x - r, y], [x - r * 1.2, y - r * 0.9, x - r * 0.5, y - r * 0.8], [x - r * 0.5, y - r * 1.5, x + r * 0.15, y - r * 1.15], [x + r * 0.8, y - r * 1.4, x + r * 0.65, y - r * 0.7], [x + r * 1.2, y - r * 0.6, x + r, y]);
  }
  if (fine) for (const [x, y, t] of [[150, 850, -0.5], [390, 860, 0.3], [800, 860, -0.2], [1000, 850, 0.6]]) leaf(forest, g, x, y, 110, t);
  layer(g, 'body');
  // the far wing, up behind
  layer(g, 'part', [610, 440, 0.13, 3]);
  draw(navy, g, [500, 440], [480, 250, 560, 130, 720, 60], [760, 110, 710, 160], [780, 170, 720, 240], [790, 270, 710, 320], [760, 380, 640, 450]);
  if (!big) draw(blue, g, [530, 430], [520, 300, 580, 220, 660, 180], [700, 300, 610, 430]);
  layer(g);
  // the long tail
  layer(g, 'part', [745, 485, 0.07, 2]);
  fan([red, blue, red], g, 760, 490, 1.55, 1.9, big ? 2 : 3, 380, big ? 58 : 42, -40);
  layer(g);
  draw(red, g, [340, 420], [380, 340, 520, 370, 640, 420], [760, 440, 820, 500], [720, 570, 560, 560, 460, 520], [370, 500, 340, 420]);
  fill(red, g, 370, 390, 112, 104);
  draw(snow, g, [300, 370], [370, 320, 420, 380], [420, 450, 340, 462], [290, 440, 300, 370]);
  draw(cream, g, [304, 352], [200, 340, 190, 440], [196, 480, 212, 500], [220, 436, 312, 434], [296, 390, 304, 352]);
  draw(coal, g, [312, 434], [220, 436, 212, 500], [260, 510, 320, 468]);
  eye(g, 372, 372, 33);
  if (fine) for (const y of [414, 438]) line(g, p => { p.moveTo(336, y); p.quadraticCurveTo(372, y + 6, 408, y - 4); });
  // the near wing, sweeping down
  draw(blue, g, [470, 460], [560, 400, 700, 430, 760, 500], [820, 640, 760, 780, 620, 850], [590, 800, 620, 760], [530, 770, 560, 710], [470, 690, 520, 640], [450, 560, 470, 460]);
  draw(sun, g, [470, 460], [560, 400, 700, 430, 760, 500], [680, 600, 620, 540], [590, 600, 540, 560], [480, 560, 470, 460]);
  if (!big) draw(green, g, [520, 455], [580, 415, 660, 445], [640, 500, 590, 505], [530, 505, 520, 455]);
  if (fine) for (const [x, y, t] of [[550, 610, 2.9], [620, 620, 2.85], [690, 590, 2.75]]) petal(navy, g, x, y, 130, 28, t);
  // feet tucked up under the tail
  for (const x of [700, 742]) fill(coal, g, x, 556, 16, 28, -1);
  layer(g);
  if (fine) for (const [x, y] of [[130, 812], [330, 815], [880, 825], [1060, 800]]) bloom(g, x, y, 30, pink, sun);
}

// ---- an eagle soaring above the mountains ----
function eagle(g, rng, big, fine) {
  const k = int(rng, 0, 100);
  sunny(g, 120 + k / 2, 120, big ? 80 : 65);
  peaks(g, 800, fine);
  ground(green, g, 800);
  if (!big) { cloud(g, 1040 - k, 130, 80); for (const [x, y, s] of [[90, 850, 90], [190, 870, 70], [1010, 860, 75], [1105, 845, 95]]) pineTree(g, x, y, s); }
  layer(g, 'body');
  // spread wings, finger feathers at the tips
  for (const flip of [false, true]) {
    const wing = () => {
      fan([brown], g, 250, 320, -1.75, -0.55, big ? 4 : 5, 190, big ? 42 : 34);
      draw(brown, g, [560, 390], [430, 270, 300, 250, 200, 300], [230, 370, 300, 400], [330, 450, 390, 430], [420, 500, 480, 470], [520, 520, 570, 490]);
      draw(wood, g, [560, 390], [430, 270, 300, 250, 200, 300], [300, 340, 420, 350], [500, 380, 560, 430]);
      if (fine) for (let i = 0; i < 4; i++) petal(wood, g, 300 + i * 68, 355 + i * 22, 90, 27, Math.PI + 0.3);
    };
    const flap = () => { layer(g, 'part', [560, 395, flip ? -0.1 : 0.1, 3]); wing(); layer(g); };
    if (flip) mirror(g, 600, flap); else flap();
  }
  fan([snow], g, 600, 540, 2.55, 3.73, big ? 3 : 5, 180, 46);
  draw(brown, g, [600, 300], [690, 320, 690, 430], [690, 540, 600, 590], [510, 540, 510, 430], [510, 320, 600, 300]);
  for (const d of [-1, 1]) { rod(sun, g, 600 + d * 38, 555, 600 + d * 48, 620, 56, 50); grip(sun, g, 600 + d * 50, 646, 26); }
  if (fine) for (const [x, y] of [[566, 480], [634, 480], [600, 525]]) petal(wood, g, x, y - 45, 70, 24, Math.PI);
  // white head
  draw(snow, g, [520, 300], [505, 160, 600, 150], [695, 160, 680, 300], [660, 370], [640, 330], [620, 385], [600, 340], [580, 385], [560, 330], [540, 370]);
  for (const d of [-1, 1]) eye(g, 600 + d * 42, 232, 27);
  draw(sun, g, [566, 262], [600, 244, 634, 262], [640, 320, 600, 352], [610, 316, 588, 312], [560, 300, 566, 262]);
  for (const d of [-1, 1]) line(g, p => { p.moveTo(600 + d * 78, 194); p.quadraticCurveTo(600 + d * 44, 186, 600 + d * 16, 204); });
  layer(g);
}

// ---- a swan on a quiet lake ----
function swan(g, rng, big, fine) {
  const k = int(rng, 0, 90);
  cloud(g, 960 - k, 140, big ? 130 : 95);
  if (!big) { sunny(g, 130, 130, 62); for (const [x, y, rx] of [[200, 600, 200], [1000, 600, 230]]) draw(grass, g, [x - rx + 30, y], [x - rx * 0.4, y - 190, x, y - 150], [x + rx * 0.7, y - 110, x + rx - 30, y]); pineTree(g, 180, 500, 90); pineTree(g, 1060, 510, 100); }
  water(blue, g, 580);
  if (!big) for (const [x, t, l] of [[1040, 330, 20], [1100, 390, 30], [1150, 270, -10]]) reed(g, x, 860, t, l, true);
  const up = (dx) => { // the lifted wing
    fan([snow], g, 760 + dx, 590, -0.1, 1.15, big ? 4 : 6, 290, big ? 60 : 46, -50);
  };
  layer(g, 'body');
  up(0);
  tube(snow, g, [500, 660, 300, 560, 580, 360, 450, 250], 130, 62);
  draw(snow, g, [420, 620], [480, 540, 700, 530, 850, 590], [930, 590, 1000, 500], [1010, 610, 940, 700], [820, 780, 560, 780, 440, 720], [390, 680, 420, 620]);
  draw(snow, g, [570, 620], [700, 530, 870, 620, 950, 570], [920, 690, 770, 720], [640, 730, 570, 620]);
  if (fine) for (let i = 0; i < 4; i++) petal(grey, g, 640 + i * 52, 640 + i * 5, 130, 28, 1.75);
  fill(snow, g, 425, 250, 78, 68);
  draw(orange, g, [372, 214], [300, 240, 262, 316], [300, 330, 392, 290]);
  draw(coal, g, [372, 214], [352, 260, 392, 290], [430, 270, 430, 240], [400, 205, 372, 214]);
  eye(g, 436, 242, 27);
  layer(g);
  water(aqua, g, 750, 16);
  ripple(g, 420, 800, 90); ripple(g, 860, 815, 110);
  if (!big) { lilypad(g, 190, 810, 110, true); lilypad(g, 660 + k, 840, 75, false); }
  if (fine) { lilypad(g, 330, 680, 70, true); fish(orange, g, 480, 845, 36); fish(amber, g, 930, 850, 30, -1); for (const [x, y] of [[180, 690], [970, 735]]) ripple(g, x, y, 60); }
  if (fine) { fish(teal, g, 640, 848, 32, -1); for (const [x, y] of [[330, 200], [620, 120], [700, 300]]) bloom(g, x, y, 26, pink, sun); }
}

// ---- a pelican on the jetty ----
function pelican(g, rng, big, fine) {
  const k = int(rng, 0, 2);
  sunny(g, 1060, 140, big ? 90 : 72);
  if (!big) { cloud(g, 700, 130, 90); cloud(g, 180, 210, 70); }
  water(blue, g, 640);
  if (!big) { // a little boat far off
    const x = 150 + k * 20;
    draw([red, violet, teal][k], g, [x - 110, 590], [x + 110, 590], [x + 70, 650], [x - 70, 650]);
    rod(brown, g, x, 590, x, 420, 14); sides(snow, g, x + 8, 430, x + 100, 570, x + 8, 570);
  }
  for (const [x, y, t] of big ? [[480, 760, 150], [740, 760, 150]] : [[480, 760, 140], [740, 760, 140], [970, 780, 180]]) {
    flat(brown, g, x - 38, y - t + 140, 76, H - 24 - (y - t + 140), 8); fill(wood, g, x, y - t + 142, 40, 15);
  }
  flat(wood, g, 350, 730, 520, 66, 14);
  if (fine) for (const x of [400, 610, 820]) { fill(brown, g, x - 10, 763, 12); line(g, p => { p.moveTo(x + 90, 730); p.lineTo(x + 90, 796); }); }
  rod(orange, g, 590, 650, 570, 724, 34); foot(orange, g, 558, 732, 90, -1);
  rod(orange, g, 700, 650, 700, 724, 34); foot(orange, g, 690, 732, 90, -1);
  fan([coal], g, 800, 560, 1.5, 2.05, 3, 180, 40);
  draw(snow, g, [520, 480], [620, 390, 800, 440, 880, 560], [840, 690, 660, 700, 550, 650], [480, 600, 520, 480]);
  draw(grey, g, [600, 500], [760, 450, 850, 540, 940, 610], [800, 650, 640, 610], [590, 570, 600, 500]);
  if (fine) for (let i = 0; i < 3; i++) petal(coal, g, 690 + i * 40, 545 + i * 22, 130, 25, 1.95);
  tube(snow, g, [590, 540, 700, 440, 680, 330, 590, 270], 110, 80);
  fill(snow, g, 560, 250, 90, 82);
  // the long beak and the pouch, full of supper
  draw(amber, g, [490, 260], [300, 330, 150, 430], [190, 570, 350, 570], [520, 560, 580, 300]);
  draw(orange, g, [480, 228], [330, 270, 160, 405], [128, 440, 150, 468], [160, 440, 175, 432], [330, 340, 505, 305]);
  if (!big) fish([teal, rose, violet][k], g, 300, 480, 62, -1);
  for (const [i, t] of [-0.5, 0.1, 0.7].entries()) petal(sun, g, 610 + i * 8, 200 + i * 14, 80, 18, t + 0.5);
  eye(g, 548, 232, 30);
  if (fine) { fish(orange, g, 180, 760, 40); fish(teal, g, 1080, 700, 34, -1); for (const [x, y] of [[330, 700], [950, 680], [1050, 860], [140, 850]]) ripple(g, x, y, 60); star(red, g, 900, 763, 30, 5, 0.5); }
  if (fine) { fish(teal, g, 130, 840, 34); fish(rose, g, 380, 840, 30, -1); }
}

// ---- a hummingbird at a great flower ----
function hummingbird(g, rng, big, fine) {
  const k = int(rng, 0, 2), petals = [rose, violet, orange][k], inner = [pink, lilac, amber][k];
  if (!big) { sunny(g, 120, 120, 58); cloud(g, 520, 110, 80); }
  ground(grass, g, 820, 16);
  tube(forest, g, [960, 850, 1040, 700, 890, 600, 920, 450], 38, 28);
  leaf(green, g, 975, 730, 220, 0.95); if (!big) leaf(green, g, 960, 810, 210, -1.05);
  fan([petals], g, 920, 390, 0, TAU * (big ? 4 / 5 : 5 / 6), big ? 5 : 6, 250, big ? 130 : 112);
  if (!big) fan([inner], g, 920, 390, TAU / 12, TAU * 11 / 12, 6, 160, 62);
  fill(sun, g, 920, 390, 76);
  if (fine) for (let i = 0; i < 7; i++) fill(brown, g, 920 + Math.cos(i / 7 * TAU) * 44, 390 + Math.sin(i / 7 * TAU) * 44, 15);
  layer(g, 'body');
  // the far wing, held high, and a forked tail
  layer(g, 'part', [455, 465, 0.16, 5]);
  draw(aqua, g, [430, 440], [440, 240, 540, 120, 700, 80], [690, 150, 640, 180], [680, 230, 610, 260], [640, 320, 560, 340], [540, 420, 480, 480]);
  if (fine) for (const [x, y] of [[520, 320], [560, 250]]) petal(teal, g, x, y + 40, 130, 24, 0.55);
  layer(g);
  layer(g, 'part', [405, 550, 0.08, 2]);
  draw(teal, g, [360, 540], [260, 620, 110, 830], [230, 780, 270, 720], [250, 800, 260, 870], [380, 740, 450, 560]);
  layer(g);
  draw(green, g, [330, 400], [430, 340, 520, 420], [540, 520, 450, 580], [380, 620, 290, 640], [300, 560, 310, 480]);
  draw(cream, g, [320, 470], [420, 450, 500, 500], [470, 580, 390, 590], [340, 600, 300, 630], [300, 560, 320, 470]);
  draw(teal, g, [430, 440], [330, 280, 200, 200, 50, 210], [80, 290, 140, 300], [110, 360, 190, 380], [180, 440, 260, 450], [300, 520, 420, 500]);
  if (!big) draw(green, g, [420, 450], [330, 330, 220, 280, 140, 270], [230, 420, 410, 490]);
  if (fine) for (const [x, y, t] of [[290, 430, -1.2], [240, 390, -1.25]]) petal(aqua, g, x, y, 120, 20, t);
  fill(green, g, 390, 360, 100, 92);
  draw(red, g, [330, 420], [400, 400, 480, 390], [470, 460, 400, 480], [340, 480, 330, 420]);
  draw(coal, g, [470, 332], [640, 340, 850, 380], [846, 394], [640, 372, 482, 366]);
  eye(g, 420, 340, 34);
  layer(g);
    for (const [x, y, r, c] of big ? [] : [[480, 790, 70, inner], [640, 810, 60, petals], [790, 830, 46, sun]]) { rod(forest, g, x, 870, x, y, 16); bloom(g, x, y, r, c, sun, 5, k / 3); }
  if (fine) for (const [x, y] of [[560, 760], [715, 760], [1100, 800]]) { tuft(g, x - 40, 870, 70); bloom(g, x, y, 34, pink, sun); }
}

// ---- a kingfisher above the stream ----
function kingfisher(g, rng, big, fine) {
  const k = int(rng, 0, 100);
  if (!big) { sunny(g, 1060, 130, 70); cloud(g, 720, 150 + k / 3, 85); }
  water(blue, g, 700);
  for (const [x, t, l] of big ? [[110, 480, -10]] : [[100, 520, -10], [180, 390, 30], [60, 320, -20], [1150, 340, 0]]) reed(g, x, 870, t, l, true);
  fan([blue, navy, blue], g, 640, 540, 2.0, 2.5, 3, 210, 38);
  tube(brown, g, [30, 560, 350, 620, 650, 600, 960, 660], 62, 34);
  if (!big) for (const [x, y, t] of [[240, 570, -0.3], [880, 640, 0.8], [760, 650, 2.4]]) leaf(green, g, x, y, 120, t);
  draw(orange, g, [430, 350], [470, 280, 620, 320], [700, 430, 690, 520], [640, 600, 520, 590], [420, 560, 420, 450]);
  draw(blue, g, [590, 340], [720, 390, 760, 520, 770, 620], [650, 600, 570, 520], [520, 440, 590, 340]);
  if (!big) draw(teal, g, [600, 380], [690, 420, 700, 500], [650, 530, 600, 480], [570, 430, 600, 380]);
  if (fine) for (let i = 0; i < 3; i++) petal(navy, g, 640 + i * 36, 500 + i * 22, 115, 23, 2.4);
  // big head with a dagger of a beak
  draw(blue, g, [410, 360], [360, 190, 530, 170], [700, 180, 650, 370], [540, 420, 410, 360]);
  draw(orange, g, [420, 330], [480, 290, 580, 320], [560, 370, 490, 370], [440, 370, 420, 330]);
  draw(snow, g, [582, 318], [640, 290, 660, 340], [630, 380, 570, 376], [556, 340, 582, 318]);
  draw(coal, g, [418, 272], [300, 300, 190, 360], [310, 350, 424, 340]);
  draw(orange, g, [190, 360], [310, 350, 424, 340], [440, 370], [320, 390, 190, 360]);
  eye(g, 486, 260, 36);
  if (!big) for (const [x, y] of [[520, 215], [580, 235], [620, 280]]) fill(aqua, g, x, y, 17);
  for (const x of [520, 610]) grip(red, g, x, 610, 30);
  fish([orange, amber, rose][int(rng, 0, 2)], g, 310 + k, 800, big ? 80 : 60);
  if (!big) { lilypad(g, 800, 790, 100, true); ripple(g, 520, 760, 80); ripple(g, 1010, 850, 70); }
  if (fine) { fish(teal, g, 620, 845, 36, -1); lilypad(g, 1060, 740, 70, false); for (const [x, y, r] of [[240, 745, 17], [220, 710, 13]]) fill(pale, g, x + k, y, r); }
}

// ---- a woodpecker on the trunk ----
function woodpecker(g, rng, big, fine) {
  const k = int(rng, 0, 2);
  if (!big) { sunny(g, 120, 120, 62); cloud(g, 300, 260, 80); }
  ground(grass, g, 800);
  draw(wood, g, [640, 24], [930, 24], [940, 400, 940, 700], [980, 800, 1080, 850], [900, 850, 860, 820], [790, 870], [720, 830], [640, 860, 530, 850], [620, 790, 630, 700], [650, 350, 640, 24]);
  if (!big) for (const [x, y, t] of [[860, 130, 110], [820, 380, 140], [880, 600, 120], [760, 700, 80]]) line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(x + 18, y + t / 2, x, y + t); });
  tube(wood, g, [900, 260, 1010, 240, 1070, 190, 1140, 150], 64, 30);
  for (const [x, y, l, t] of big ? [[1080, 185, 140, -0.35], [1080, 190, 100, 1.5]] : [[1080, 185, 140, -0.5], [1085, 190, 120, 0.5], [1080, 190, 100, 1.7], [990, 240, 110, 2.6]]) leaf(green, g, x, y, l, t);
  if (fine) for (const [x, y, t] of [[1040, 110, -0.9], [1120, 80, 0.3], [960, 250, -2.4]]) leaf(lime, g, x, y, 85, t);
  // its round front door
  fill(brown, g, 800, 640, 72, 88); fill(coal, g, 800, 646, 48, 64);
  if (!big) for (const [x, y] of [[782, 660], [824, 668]]) { fill(cream, g, x, y, 28, 30); dot(g, x - 8, y - 6, 6); dot(g, x + 9, y - 6, 6); sides(orange, g, x - 9, y + 4, x + 10, y + 4, x, y + 18); }
  // stiff tail against the bark
  fan([coal], g, 590, 530, 2.6, 3.0, 3, 230, 34);
  draw(snow, g, [520, 260], [420, 300, 430, 420], [440, 520, 560, 580], [640, 560, 660, 420], [660, 300, 520, 260]);
  draw(coal, g, [540, 270], [670, 320, 660, 460], [660, 540, 620, 640], [520, 540, 520, 440], [500, 320, 540, 270]);
  for (const [x, y, rx, ry] of big ? [[572, 390, 34, 52]] : [[560, 370, 26, 36], [592, 455, 30, 20], [604, 510, 26, 18]]) fill(snow, g, x, y, rx, ry, -0.3);
  if (fine) for (const [x, y] of [[608, 390], [556, 448]]) fill(snow, g, x, y, 20, 17);
  fill(snow, g, 530, 230, 100, 94);
  draw(red, g, [438, 196], [450, 110, 530, 100], [600, 90, 690, 140], [630, 160, 624, 214], [540, 160, 438, 196]);
  draw(coal, g, [454, 262], [540, 240, 628, 216], [630, 270, 590, 300], [520, 290, 454, 262]);
  draw(coal, g, [612, 186], [700, 200, 760, 238], [700, 250, 614, 240]);
  eye(g, 522, 208, 33);
  for (const y of [520, 560]) { rod(amber, g, 604, y - 22, 656, y, 42, 38); grip(amber, g, 670, y + 8, 22); }
  for (let i = 0; i < (fine ? 6 : big ? 0 : 3); i++) draw(sand, g, [770 - i * 9, 190 + i * 44], [805 - i * 9, 175 + i * 44], [800 - i * 9, 205 + i * 44]);
  for (const [x, c] of big ? [] : [[170, [red, orange, violet][k]], [350, sun]]) { rod(forest, g, x, 860, x, 730, 16); bloom(g, x, 730, 58, c, sun); }
  if (fine) { for (const x of [80, 260, 440, 1120]) tuft(g, x, 870, 75); for (const [x, y] of [[180, 480], [330, 560]]) { fill(blush, g, x - 28, y, 30, 40, -0.6); fill(blush, g, x + 28, y, 30, 40, 0.6); fill(coal, g, x, y + 4, 10, 36); } }
}

// ---- a rooster crowing on the fence ----
function rooster(g, rng, big, fine) {
  const k = int(rng, 0, 60);
  sunny(g, 160 + k, 620, big ? 130 : 110);
  ground(grass, g, 660);
  if (!big) { // the barn
    draw(red, g, [880, 690], [880, 500], [1010, 400], [1140, 500], [1140, 690]); sides(brown, g, 855, 508, 1010, 388, 1165, 508, 1140, 530, 1010, 430, 880, 530);
    flat(sand, g, 965, 580, 90, 110, 8); cloud(g, 560 - k, 110, 80); cloud(g, 1030, 190, 80);
  }
  for (const x of big ? [360, 840] : [120, 360, 600, 840, 1080]) flat(wood, g, x - 32, 640, 64, 230, 12);
  flat(wood, g, 60, 700, 1080, 56, 12); if (!big) flat(wood, g, 60, 790, 1080, 46, 12);
  // great curved tail
  for (const [c, x, y, w] of [[teal, 1010, 420, 74], [navy, 990, 300, 78], [green, 920, 200, 78], [teal, 800, 140, 70]].filter((_, i) => !big || i % 2 === 0 || i === 3)) draw(c, g, [700, 450], [700, y - 70, x - 30, y - 90, x + 40, y + 90], [x - w, y - 10, 790, 520]);
  for (const x of [560, 690]) { rod(amber, g, x, 590, x, 684, 34); foot(amber, g, x - 6, 694, 76, -1); }
  draw(orange, g, [440, 370], [520, 420, 640, 400], [790, 380, 820, 480], [810, 620, 640, 630], [460, 630, 420, 500], [420, 420, 440, 370]);
  draw(red, g, [590, 450], [730, 420, 800, 500, 790, 560], [700, 540, 690, 590], [590, 580, 590, 450]);
  if (fine) for (let i = 0; i < 3; i++) petal(brown, g, 640 + i * 34, 490 + i * 14, 110, 24, 1.85);
  // neck hackles and head
  draw(sun, g, [360, 270], [420, 200, 510, 260], [540, 360, 620, 450], [560, 450], [560, 510], [500, 460], [470, 520], [430, 440], [380, 360, 360, 270]);
  fill(sun, g, 420, 262, 82, 80);
  for (const [x, y, r] of [[378, 182, 36], [428, 160, 44], [478, 186, 34]]) fill(red, g, x, y, r);
  draw(sun, g, [346, 228], [420, 180, 496, 232], [500, 290, 420, 300], [340, 290, 346, 228]);
  // beak open, crowing
  draw(amber, g, [352, 232], [290, 210, 240, 180], [270, 250, 346, 262]);
  draw(amber, g, [346, 272], [300, 290, 260, 300], [300, 330, 370, 300]);
  draw(red, g, [356, 300], [330, 340, 350, 380], [390, 420, 396, 350], [430, 390, 436, 340], [420, 300, 356, 300]);
  eye(g, 406, 242, 32);
  if (!big) for (const [x, y] of [[180, 180], [230, 110]]) { fill(coal, g, x - 4, y + 78, 24, 18, -0.4); rod(coal, g, x + 16, y + 74, x + 22, y, 9); }
  for (const [x, c] of big ? [] : [[200, rose], [460, violet], [820, rose], [1000, sun]]) bloom(g, x, 850 - (x % 3) * 8, 36, c, sun);
  if (fine) { for (const x of [110, 320, 640, 900, 1110]) tuft(g, x, 872, 60); for (const x of [960, 1060]) flat(cream, g, x - 22, 470, 44, 44, 8); }
}

// ---- a hen on her nest with chicks ----
function peep(g, x, y, s, d = 1) {
  fill(sun, g, x, y, s, s * 0.95);
  fill(amber, g, x - d * s * 0.3, y + s * 0.28, s * 0.42, s * 0.3, d * 0.4);
  eye(g, x + d * s * 0.3, y - s * 0.24, s * 0.24);
  sides(orange, g, x + d * s * 0.66, y - s * 0.12, x + d * s * 1.3, y + s * 0.06, x + d * s * 0.68, y + s * 0.3);
  petal(sun, g, x - d * s * 0.05, y - s * 0.88, s * 0.42, s * 0.14, -d * 0.4);
}
function hen(g, rng, big, fine) {
  const k = int(rng, 0, 2);
  if (!big) { // inside the coop, a window onto the day
    flat(sky(), g, 90, 70, 300, 260, 14); sunny(g, 180, 160, 42); cloud(g, 300, 220, 55);
    flat(wood, g, 70, 320, 340, 40, 8); flat(wood, g, 224, 70, 30, 250, 4); flat(red, g, 60, 50, 360, 40, 8);
    for (const x of [520, 700, 880, 1060]) line(g, p => { p.moveTo(x, 24); p.lineTo(x, 640); });
  }
  ground(sand, g, 790, 10);
  // hen: tail up, body settled deep in the straw
  fan([brown, orange, brown], g, 790, 470, 0.3, 1.25, big ? 3 : 5, 270, big ? 66 : 48, 40);
  draw(orange, g, [380, 440], [470, 500, 650, 470], [820, 420, 880, 500], [900, 660, 700, 700], [460, 720, 370, 620], [340, 530, 380, 440]);
  draw(brown, g, [560, 530], [720, 470, 840, 560], [800, 560, 790, 610], [760, 590, 730, 650], [690, 620, 640, 660], [540, 640, 560, 530]);
  if (fine) for (let i = 0; i < 3; i++) petal(wood, g, 610 + i * 46, 565, 90, 24, 1.8);
  draw(orange, g, [320, 310], [380, 220, 480, 290], [500, 400, 590, 500], [480, 520, 380, 460], [330, 400, 320, 310]);
  fill(orange, g, 390, 300, 104, 100);
  for (const [x, y, r] of [[356, 206, 30], [400, 186, 36], [444, 210, 28]]) fill(red, g, x, y, r);
  draw(orange, g, [320, 254], [400, 200, 470, 260], [480, 320, 400, 330], [320, 320, 320, 254]);
  draw(amber, g, [306, 290], [250, 296, 208, 336], [260, 350, 312, 356]);
  draw(red, g, [318, 354], [290, 400, 316, 424], [350, 440, 358, 390], [350, 360, 318, 354]);
  eye(g, 372, 298, 34); fill(blush, g, 420, 350, 26, 17);
  // chicks peeping over the rim and out on the floor
  if (!big) peep(g, 800, 590, 66, 1); if (!big) peep(g, 505, 610, 56, -1);
  for (const [x, d] of big ? [] : [[280, -1], [920, 1]]) fan([sand, amber], g, x, 700, d * 0.7, d * 1.7, big ? 2 : 4, 120, 17);
  draw(wood, g, [240, 650], [290, 690], [330, 655], [390, 705], [450, 672], [520, 715], [600, 682], [680, 715], [750, 672], [810, 705], [870, 655], [910, 690], [960, 650], [950, 790, 790, 835], [600, 880, 410, 835], [250, 790, 240, 650]);
  for (let i = 0; i < (big ? 0 : fine ? 12 : 6); i++) { const x = 300 + i * (fine ? 50 : 100), y = 735 + (i % 2) * 40 + int(rng, 0, 14); rod(i % 2 ? sand : amber, g, x, y + (i % 2 ? 20 : -20), x + 100, y + (i % 2 ? -20 : 20), 17); }
  peep(g, 1050, 760, big ? 85 : 75, -1); if (!big) { peep(g, 130, 780, 66, 1); egg(g, 205 + k * 8, 640 + k * 4, 38, snow, sand, k); }
  if (fine) { egg(g, 1010, 590, 36, cream, amber, 2); for (const [x, y] of [[330, 860], [870, 862], [940, 866], [262, 852]]) fill(brown, g, x, y, 14, 10); }
}
const sky = () => '#d9efff';

// ---- mother duck and her ducklings ----
function duck(g, x, y, s, colour, d = 1) { // x, y: middle of the body at the waterline
  const P = (a, b) => [x + d * a * s, y + b * s];
  const path = (c, start, ...steps) => draw(c, g, P(...start), ...steps.map(q => q.length === 2 ? P(...q) : q.length === 4 ? [...P(q[0], q[1]), ...P(q[2], q[3])] : [...P(q[0], q[1]), ...P(q[2], q[3]), ...P(q[4], q[5])]));
  path(colour, [-0.6, -0.55], [-1.3, -0.5, -1.25, -0.95], [-1.0, -0.3, -0.8, -0.05], [-0.5, 0.2, 0.1, 0.2], [0.8, 0.2, 0.95, -0.2], [1.05, -0.7, 0.5, -0.7], [0.1, -0.4, -0.6, -0.55]);
  path(colour, [0.35, -0.6], [0.45, -1.0, 0.45, -1.1], [0.9, -1.1], [0.9, -0.8, 0.95, -0.45], [0.6, -0.3, 0.35, -0.6]);
  fill(colour, g, ...P(0.66, -1.16), s * 0.44, s * 0.42);
  path(orange, [1.02, -1.24], [1.5, -1.16, 1.56, -0.98], [1.3, -0.86, 1.02, -0.94]);
  eye(g, ...P(0.76, -1.26), s * 0.15);
  path(colour === sun ? amber : brown, [-0.5, -0.38], [0.2, -0.7, 0.5, -0.25], [0.1, 0.06, -0.3, -0.05], [-0.55, -0.1, -0.85, -0.5], [-0.5, -0.38]);
}
function ducklings(g, rng, big, fine) {
  const k = int(rng, 0, 80);
  if (!big) { sunny(g, 1070, 130, 68); cloud(g, 720 - k, 140, 90); cloud(g, 180, 110, 65); }
  draw(grass, g, [24, 470], [200, 340, 450, 440], [700, 510, 900, 420], [1060, 360, 1176, 400], [1176, 600], [24, 600]);
  if (!big) for (const [x, y, c] of [[110, 470, rose], [300, 440, violet], [1010, 460, sun], [1120, 440, rose]]) bloom(g, x, y, 34, c, sun);
  water(blue, g, 540, 18);
  if (!big) for (const [x, t, l] of [[75, 330, -20], [135, 260, 20]]) reed(g, x, 650, t, l, true);
  layer(g, 'body');
  if (big) { duck(g, 420, 690, 250, snow); duck(g, 935, 750, 130, sun); }
  else { duck(g, 330, 660, 190, snow); duck(g, 660, 700, 90, sun); duck(g, 835, 750, 90, sun); duck(g, 1005, 800, 90, sun); }
  layer(g);
  for (const [x, y, s] of big ? [[420, 760, 180], [930, 815, 90]] : [[330, 725, 160], [660, 740, 75], [835, 790, 75], [990, 842, 70]]) ripple(g, x, y, s);
  if (!big) { lilypad(g, 160, 820, 100, true); lilypad(g, 570, 840, 80, false); }
  if (fine) { lilypad(g, 1040, 600, 75, true); fish(orange, g, 400, 830, 36); fish(amber, g, 790, 850, 28, -1); for (const [x, y] of [[640, 300], [760, 350]]) { for (const d of [-1, 1]) fill(aqua, g, x + d * 45, y - 8, 46, 20, d * 0.25); fill(teal, g, x, y + 8, 14, 46); } for (const x of [230, 430, 850]) tuft(g, x, 545, 60); }
}

// ---- an ostrich running ----
function ostrich(g, rng, big, fine) {
  const k = int(rng, 0, 90);
  sunny(g, 1040, 150, big ? 100 : 82);
  ground(sand, g, 730);
  if (!big) {
    cloud(g, 220 + k, 150, 85);
    for (const [x, y, s] of [[150, 750, 1], [1060, 750, 0.85]]) {
      rod(brown, g, x, y, x, y - 130 * s, 36 * s, 26 * s);
      for (const d of [-1, 1]) rod(brown, g, x, y - 120 * s, x + d * 70 * s, y - 205 * s, 24 * s, 16 * s);
      for (const [dx, dy, rx] of [[-65, -225, 75], [65, -225, 75], [0, -255, 85]]) fill(green, g, x + dx * s, y + dy * s, rx * s, 38 * s);
    }
  }
  layer(g, 'body');
  // one leg striding out, one kicked back
  rod(blush, g, 690, 560, 830, 660, 56, 36); rod(blush, g, 830, 660, 960, 640, 36, 30); foot(blush, g, 975, 648, 70, 1);
  rod(blush, g, 620, 560, 570, 700, 60, 40); rod(blush, g, 570, 700, 500, 820, 40, 34); foot(blush, g, 482, 832, 84, -1);
  for (const [x, y] of [[830, 660], [570, 700]]) fill(blush, g, x, y, 26);
  fan([snow, grey, snow], g, 770, 390, 0.55, 1.95, big ? 3 : 5, 220, big ? 68 : 52, 30);
  draw(coal, g, [430, 420], [460, 270, 650, 270], [820, 260, 850, 420], [850, 540, 760, 560], [720, 620, 660, 580], [610, 630, 550, 590], [430, 570, 430, 420]);
  draw(coal, g, [540, 390], [700, 330, 790, 430], [800, 510, 720, 500], [690, 550, 640, 505], [580, 540, 560, 480], [520, 450, 540, 390]);
  if (fine) for (let i = 0; i < 4; i++) petal(snow, g, 590 + i * 44, 440 + i * 6, 100, 24, 2.35);
  tube(blush, g, [500, 440, 300, 450, 420, 250, 340, 180], 74, 42);
  fill(blush, g, 335, 172, 80, 70);
  draw(amber, g, [272, 156], [200, 164, 168, 196], [210, 224, 280, 214]);
  line(g, p => { p.moveTo(180, 196); p.quadraticCurveTo(230, 190, 276, 188); });
  eye(g, 330, 158, 32); eye(g, 384, 160, 22);
  for (const t of [-0.45, 0, 0.45]) petal(coal, g, 345 + t * 40, 112, 58, 11, t);
  layer(g);
  if (!big) for (const [x, y, r] of [[380, 815, 36], [320, 835, 24], [710, 830, 30]]) fill(cream, g, x + k / 3, y, r, r * 0.7);
  if (fine) { for (const x of [120, 280, 820, 1080]) tuft(g, x, 866, 80); for (const [x, y, rx] of [[190, 800, 60], [1000, 790, 70], [640, 865, 50]]) fill(wood, g, x, y, rx, rx * 0.4); }
}

// ---- a puffin on the cliff ----
function puffinBird(g, x, y, s, fine) { // x, y: between the feet
  const u = v => x + v * s, v = w => y + w * s;
  for (const d of [-1, 1]) foot(orange, g, u(d * 0.2 - 0.04), v(0), s * 0.36, -1);
  draw(coal, g, [u(-0.3), v(-1.45)], [u(0.55), v(-1.4), u(0.6), v(-0.7)], [u(0.62), v(-0.3), u(0.8), v(-0.1)], [u(0.4), v(-0.02), u(0.2), v(-0.1)], [u(-0.5), v(-0.1), u(-0.52), v(-0.75)]);
  draw(snow, g, [u(-0.42), v(-1.05)], [u(0), v(-1.18), u(0.28), v(-0.85)], [u(0.44), v(-0.2), u(-0.05), v(-0.12)], [u(-0.52), v(-0.14), u(-0.5), v(-0.66)]);
  draw(coal, g, [u(0.22), v(-1.0)], [u(0.66), v(-0.85), u(0.62), v(-0.22)], [u(0.3), v(-0.4), u(0.22), v(-1.0)]);
  fill(coal, g, u(-0.08), v(-1.5), s * 0.52, s * 0.48);
  draw(snow, g, [u(-0.48), v(-1.64)], [u(-0.1), v(-1.86), u(0.3), v(-1.5)], [u(0.2), v(-1.1), u(-0.18), v(-1.14)], [u(-0.5), v(-1.2), u(-0.48), v(-1.4)]);
  // the striped beak
  draw(orange, g, [u(-0.44), v(-1.66)], [u(-0.9), v(-1.62), u(-1.0), v(-1.3)], [u(-0.8), v(-1.12), u(-0.44), v(-1.18)]);
  draw(sun, g, [u(-0.44), v(-1.66)], [u(-0.66), v(-1.4), u(-0.66), v(-1.14)], [u(-0.44), v(-1.18)]);
  if (fine) line(g, p => { p.moveTo(u(-0.8), v(-1.58)); p.quadraticCurveTo(u(-0.92), v(-1.36), u(-0.82), v(-1.16)); });
  eye(g, u(-0.14), v(-1.56), s * 0.13);
}
function puffin(g, rng, big, fine) {
  const k = int(rng, 0, 80);
  if (!big) { sunny(g, 120, 120, 62); cloud(g, 430 + k, 120, 80); cloud(g, 1020, 200, 70); }
  water(blue, g, 560, 20);
  if (!big) { // a sailing boat
    const x = 940 + k / 2;
    rod(brown, g, x, 590, x, 330, 16); sides(snow, g, x + 10, 345, x + 140, 545, x + 10, 545); sides([red, violet, teal][k % 3], g, x - 10, 385, x - 105, 545, x - 10, 545);
    draw(red, g, [x - 140, 570], [x + 160, 570], [x + 100, 640], [x - 90, 640]); ripple(g, x, 660, 150);
  }
  draw(wood, g, [24, 700], [300, 660, 640, 700], [720, 720, 700, 800], [760, H - 24], [24, H - 24]);
  if (!big) draw(green, g, [24, 690], [300, 640, 660, 694], [690, 740, 600, 728], [560, 760, 500, 728], [420, 756, 360, 722], [250, 760, 24, 726]);
  if (!big) for (const [x, y, t] of [[200, 790, 40], [420, 800, 30], [600, 780, -30]]) line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(x + t, y + 40, x + t / 2, y + 80); });
  layer(g, 'body');
  puffinBird(g, big ? 410 : 360, 700, big ? 330 : 280, fine);
  layer(g);
  if (!big) { draw(wood, g, [660, H - 24], [690, 790, 800 - k / 3, 830], [930, 840, 950, H - 24]); puffinBird(g, 800 - k / 3, 836, 120, false); fish(teal, g, 150, 410, 40, -1); }
  if (fine) {
    for (const [x, c] of [[90, pink], [590, snow], [650, pink]]) bloom(g, x, 700, 34, c, sun);
    for (const [x, y] of [[760, 600], [880, 720], [1080, 700], [1060, 820]]) ripple(g, x, y, 55);
    fish(orange, g, 1080, 750, 34); for (const [x, y] of [[760, 260], [850, 200]]) draw(snow, g, [x - 70, y - 10], [x - 30, y - 45, x, y], [x + 30, y - 45, x + 70, y - 10], [x + 30, y - 16, x, y + 24], [x - 30, y - 16, x - 70, y - 10]);
  }
  if (fine) { for (const [x, y] of [[880, 160], [1040, 280]]) star(sun, g, x, y, 24); fish(teal, g, 1090, 800, 34, -1); }
}

// ---- a seagull by the lighthouse ----
function seagull(g, rng, big, fine) {
  const k = int(rng, 0, 2);
  sunny(g, 120, 130, big ? 90 : 68);
  water(blue, g, 600, 18);
  draw(sand, g, [24, 700], [400, 660, 700, 740], [950, 790, 1176, 730], [1176, 876], [24, 876]);
  // lighthouse on its rock
  if (!big) {
    draw(grey, g, [850, 660], [900, 560, 980, 590], [1060, 540, 1150, 660], [1000, 690, 850, 660]);
    for (let i = 0; i < 4; i++) sides(i % 2 ? snow : red, g, 940 + i * 9, 580 - i * 80, 1070 - i * 9, 580 - i * 80, 1061 - i * 9, 500 - i * 80, 949 + i * 9, 500 - i * 80);
    flat(coal, g, 960, 250, 90, 18, 4); flat(sun, g, 975, 195, 60, 55, 6); sides(red, g, 956, 200, 1005, 140, 1054, 200);
    cloud(g, 700 + k * 30, 130, 80);
  }
  layer(g, 'body');
  for (const x of [520, 640]) { rod(orange, g, x, 670, x, 790, 30); foot(orange, g, x - 4, 800, 74, -1); }
  draw(snow, g, [380, 430], [480, 500, 620, 480], [760, 460, 900, 560], [840, 640, 700, 660], [520, 710, 400, 620], [340, 540, 380, 430]);
  draw(grey, g, [500, 510], [650, 450, 780, 520], [860, 560, 980, 580], [820, 640, 640, 630], [500, 610, 500, 510]);
  sides(coal, g, 870, 570, 1010, 590, 860, 622);
  if (fine) for (let i = 0; i < 3; i++) petal(snow, g, 650 + i * 50, 560 + i * 8, 120, 22, 1.75);
  draw(snow, g, [330, 340], [430, 290, 500, 380], [530, 450, 600, 490], [480, 530, 400, 490], [330, 420, 330, 340]);
  fill(snow, g, 400, 330, 108, 100);
  draw(sun, g, [304, 300], [230, 300, 180, 340], [180, 362], [196, 392, 210, 366], [260, 368, 316, 372]);
  fill(red, g, 236, 358, 16, 12);
  eye(g, 390, 308, 36);
  layer(g);
  if (!big) { // a crab and shells on the sand
    const x = 230 + k * 30;
    for (const d of [-1, 1]) { for (let i = 0; i < 2; i++) rod(orange, g, x + d * 40, 806 + i * 14, x + d * 92, 818 + i * 26, 14); fill(red, g, x + d * 84, 766, 28, 24); }
    fill(red, g, x, 806, 66, 46); eye(g, x - 22, 790, 17); eye(g, x + 22, 790, 17);
    for (const [sx, sy, c] of [[830, 810, pink], [1060, 830, amber]]) { fan([c], g, sx, sy, -1.1, 1.1, 5, 60, 18); fill(c, g, sx, sy, 20, 12); }
  }
  if (fine) { star(orange, g, 420, 840, 36, 5, 0.5, 0.3); for (const [x, y] of [[780, 850], [950, 770], [130, 740], [720, 820]]) fill(grey, g, x, y, 22, 14); for (const [x, y] of [[140, 650], [320, 620], [760, 640]]) ripple(g, x, y, 60); fish(teal, g, 190, 660 + k * 5, 30); }
  if (fine) { for (const [x, y] of [[430, 850], [700, 830]]) star(orange, g, x, y, 28, 5, 0.5); fish(teal, g, 1060, 640, 30, -1); }
}

// ---- a blue tit at its nest box ----
function bluetit(g, rng, big, fine) {
  const k = int(rng, 0, 2);
  if (!big) { sunny(g, 1080, 120, 62); cloud(g, 180, 130, 80); }
  tube(brown, g, [1130, 730, 800, 700, 480, 800, 60, 720], 74, 30);
  // the nest box
  if (!big) { flat(brown, g, 990, 250, 40, 470, 8); }
  flat(wood, g, 880, 300, 250, 300, 14); sides([red, teal, violet][k], g, 850, 320, 1005, 170, 1160, 320);
  fill(coal, g, 1005, 420, 55); flat(brown, g, 985, 505, 40, 22, 6);
  if (fine) { flat(sand, g, 892, 540, 226, 44, 8); bloom(g, 1005, 262, 34, sun, orange); }
  fan([blue, navy, blue], g, 660, 570, 1.75, 2.25, 3, 260, 38);
  for (const x of [470, 570]) rod(coal, g, x, 600, x, 724, 58);
  draw(sun, g, [300, 440], [450, 360, 640, 420], [720, 500, 700, 580], [620, 650, 480, 650], [300, 630, 300, 440]);
  draw(green, g, [500, 420], [660, 420, 730, 560], [640, 540, 540, 500]);
  draw(blue, g, [510, 480], [660, 460, 760, 620], [810, 660], [640, 660, 560, 610], [500, 560, 510, 480]);
  if (!big) line(g, p => { p.moveTo(560, 540); p.quadraticCurveTo(660, 560, 740, 630); });
  if (fine) for (let i = 0; i < 3; i++) petal(navy, g, 580 + i * 48, 545 + i * 24, 120, 22, 2.05);
  // round head: white cheeks, blue cap, dark eye stripe
  fill(snow, g, 400, 360, 160, 150);
  draw(blue, g, [268, 290], [300, 180, 420, 190], [520, 195, 540, 290], [420, 240, 268, 290]);
  draw(navy, g, [244, 332], [380, 290, 556, 326], [552, 366], [390, 340, 242, 372]);
  sides(coal, g, 258, 350, 130, 404, 274, 450);
  eye(g, 332, 342, 36); eye(g, 450, 342, 36); fill(blush, g, 482, 442, 38, 28);
  for (const x of [470, 570]) grip(coal, g, x, 734, 28);
  if (!big) {
    for (const [x, y, t] of [[150, 775, 1.9], [330, 765, 2.7], [760, 735, 2.4], [850, 700, 0.3]]) leaf(green, g, x, y, 130, t);
  }
  if (fine) { for (const [x, y, t] of [[90, 560, 0.6], [770, 420, -0.6], [1080, 800, -2.5]]) leaf(lime, g, x, y, 90, t); }
}

// ---- a heron wading among the reeds ----
function heron(g, rng, big, fine) {
  const k = int(rng, 0, 80);
  moon(g, 1040, 170, big ? 100 : 85);
  if (!big) cloud(g, 800 - k, 150, 85);
  water(blue, g, 640, 16);
  for (const [x, t, l] of big ? [[1060, 450, 10]] : [[950, 300, -20], [1030, 480, 0], [1100, 380, 30], [1150, 520, 10], [90, 330, -20], [160, 260, 10]]) reed(g, x, 870, t, l, true);
  for (const [x, lean] of [[520, -10], [620, 30]]) {
    layer(g, 'body');
    rod(amber, g, x + 40, 560, x + lean, 690, 46, 42); rod(amber, g, x + lean, 690, x + 20, 830, 42, 40); fill(amber, g, x + lean, 690, 27);
    layer(g);
    draw(blue, g, [x - 40, 830], [x + 20, 808, x + 80, 830], [x + 20, 866, x - 40, 830]); ripple(g, x + 20, 866, 70);
  }
  layer(g, 'body');
  fan([coal], g, 760, 500, 1.85, 2.35, 3, 200, 38);
  draw(grey, g, [400, 390], [480, 320, 640, 340], [820, 400, 870, 560], [740, 620, 600, 590], [440, 550, 400, 390]);
  draw(navy, g, [520, 390], [680, 360, 800, 470], [850, 540, 900, 640], [740, 590, 620, 540], [520, 490, 520, 390]);
  if (fine) for (let i = 0; i < 4; i++) petal(grey, g, 590 + i * 50, 430 + i * 30, 120, 21, 2.05);
  tube(snow, g, [460, 430, 290, 400, 560, 280, 430, 190], 90, 46);
  if (!big) for (const [x, y] of [[414, 370], [440, 340], [462, 310]]) fill(coal, g, x, y, 8, 15, 0.7);
  if (!big) for (let i = 0; i < 3; i++) petal(snow, g, 420 + i * 30, 440, 110, 20, Math.PI + 0.3 - i * 0.15);
  petal(coal, g, 450, 160, 190, 26, 1.85);
  fill(snow, g, 410, 170, 78, 62);
  draw(coal, g, [350, 140], [430, 90, 500, 160], [430, 150, 380, 162]);
  draw(amber, g, [346, 160], [240, 190, 130, 240], [250, 224, 354, 206]);
  eye(g, 408, 178, 27);
  layer(g);
  if (!big) { fish(orange, g, 280 + k, 770, 44, -1); lilypad(g, 860, 800, 90, true); }
  if (fine) { lilypad(g, 340, 690, 70, false); fish(teal, g, 850, 865, 32); for (const [x, y] of [[180, 740], [870, 690], [430, 750]]) ripple(g, x, y, 55); for (const [x, y] of [[150, 140], [290, 90], [630, 110], [700, 260]]) star(sun, g, x, y, 30, 5, 0.5, x); }
}

// ---- a pigeon on the rooftops ----
function pigeon(g, rng, big, fine) {
  const k = int(rng, 0, 2);
  if (!big) {
    sunny(g, 120, 120, 62); cloud(g, 820 - k * 40, 130, 90);
    for (const [x, y, w, c] of [[60, 420, 210, sand], [270, 500, 170, pink], [850, 450, 160, aqua], [1010, 360, 140, cream]]) {
      flat(c, g, x, y, w, 740 - y, 6); sides(x % 20 ? coal : red, g, x - 20, y, x + w / 2, y - 100, x + w + 20, y);
      for (const [wx, wy] of fine ? [[0.16, 40], [0.58, 40], [0.16, 130], [0.58, 130]] : [[0.36, 50]]) flat(pale, g, x + w * wx, y + wy, w * 0.27, 62, 6);
    }
  }
  // the wall the pigeon walks along
  flat(wood, g, 24, 730, 1152, 146, 10);
  for (let row = 0; row < (big ? 1 : 2); row++) for (let x = 24 + (row ? 96 : 0) + 192; x < 1150; x += big ? 384 : 192) line(g, p => { p.moveTo(x, 752 + row * 62); p.lineTo(x, 752 + row * 62 + (big ? 124 : 62)); });
  if (!big) line(g, p => { p.moveTo(24, 814); p.lineTo(1176, 814); });
  flat(grey, g, 24, 710, 1152, 42, 10);
  layer(g, 'body');
  for (const x of [520, 640]) { rod(rose, g, x, 610, x - 6, 690, 34); foot(rose, g, x - 14, 702, 80, -1); }
  fan([coal, navy, coal], g, 780, 540, 1.65, 2.15, 3, 250, 46);
  draw(grey, g, [380, 400], [450, 340, 560, 390], [780, 420, 860, 560], [800, 660, 640, 660], [430, 680, 370, 540], [350, 460, 380, 400]);
  draw(teal, g, [360, 350], [440, 300, 510, 380], [560, 440, 540, 480], [450, 450, 370, 480], [330, 420, 360, 350]);
  draw(violet, g, [370, 480], [450, 450, 540, 480], [520, 540, 440, 540], [390, 530, 370, 480]);
  draw(blue, g, [530, 470], [690, 430, 800, 540], [880, 600, 940, 610], [760, 660, 620, 620], [530, 570, 530, 470]);
  for (let i = 0; i < 2; i++) draw(coal, g, [640 + i * 80, 490 + i * 26], [672 + i * 80, 500 + i * 28], [640 + i * 70, 626], [604 + i * 70, 612]);
  fill(grey, g, 410, 300, 104, 98);
  draw(coal, g, [316, 292], [250, 300, 214, 340], [270, 352, 322, 338]);
  draw(snow, g, [290, 296], [316, 262, 350, 292], [330, 316, 290, 296]);
  eye(g, 390, 278, 36);
  layer(g);
  if (!big) for (const [x, c] of [[160, red], [1112, violet]]) { sides(orange, g, x - 55, 650, x + 55, 650, x + 40, 712, x - 40, 712); for (const d of [-1, 1, 0]) bloom(g, x + d * 50, 612 - (d ? 0 : 34), 36, c, sun); }
  if (fine) { for (const [x, y] of [[270, 706], [330, 700], [780, 708], [840, 702], [720, 700]]) fill(sand, g, x, y, 17, 12); for (const [x, y] of [[560, 130], [650, 190]]) draw(snow, g, [x - 60, y - 14], [x - 26, y - 40, x, y], [x + 26, y - 40, x + 60, y - 14], [x + 24, y - 12, x, y + 22], [x - 24, y - 12, x - 60, y - 14]); }
}

// ---- a cockatoo showing off its crest ----
function cockatoo(g, rng, big, fine) {
  const k = int(rng, 0, 2), c = [sun, pink, orange][k];
  if (!big) { for (const [x, y, t, col] of [[75, 650, 0.9, green], [95, 862, 0.35, forest], [1125, 620, -0.85, forest], [1105, 862, -0.35, green]]) leaf(col, g, x, y, 260, t); }
  layer(g, 'body');
  // tail below the perch
  fan([snow, grey, snow], g, 640, 640, 2.7, 3.15, 3, 220, 48);
  // the crest, raised
  fan([c], g, 560, 270, -0.35, 1.5, big ? 4 : 6, 250, big ? 56 : 40, -20);
  if (fine) fan([amber], g, 560, 270, -0.15, 1.3, 5, 150, 22);
  draw(snow, g, [400, 420], [520, 450, 690, 390], [820, 500, 790, 660], [740, 750, 620, 750], [440, 740, 390, 600], [370, 500, 400, 420]);
  draw(grey, g, [640, 440], [800, 470, 800, 620], [780, 720, 750, 800], [640, 710, 600, 620], [560, 500, 640, 440]);
  if (fine) for (let i = 0; i < 3; i++) petal(snow, g, 660 + i * 34, 560 + i * 14, 140, 26, 2.8);
  fill(snow, g, 510, 350, 176, 165);
  if (!big) fill(c, g, 580, 420, 56, 46);
  draw(coal, g, [370, 300], [260, 300, 250, 410], [252, 470, 300, 500], [300, 440, 380, 440], [420, 370, 370, 300]);
  draw(coal, g, [300, 470], [330, 520, 410, 490], [400, 440, 330, 440]);
  fill(pale, g, 455, 310, 60, 62); eye(g, 455, 310, 40);
  layer(g);
  tube(wood, g, [130, 790, 450, 750, 760, 800, 1070, 760], 62, 50);
  layer(g, 'body');
  for (const x of [520, 660]) grip(coal, g, x, 776, 40);
  layer(g);
  if (!big) { leaf(lime, g, 220, 770, 130, -0.6); leaf(lime, g, 960, 760, 130, 0.7); for (const [x, y] of [[140, 170], [1040, 200 + k * 30], [950, 420]]) bloom(g, x, y, 62, [rose, violet, teal][k], sun, 6); }
  if (fine) { for (const [x, y] of [[260, 120], [180, 360], [890, 120], [1090, 440]]) bloom(g, x, y, 40, pink, sun); for (const [x, y, t] of [[110, 260, -1.2], [1060, 330, 1.1], [960, 130, 2.6]]) leaf(green, g, x, y, 100, t); }
  if (fine) for (const [x, y] of [[180, 690], [1020, 640]]) bloom(g, x, y, 34, sun, orange);
}

// ---- a barn owl in the hay loft window ----
function barnowl(g, rng, big, fine) {
  const k = int(rng, 0, 80);
  if (!big) { // planks around the loft window
    for (let x = 24; x < 1150; x += 144) flat(wood, g, x, 24, 144, 852, 4);
    if (fine) for (const [x, y] of [[96, 80], [240, 820], [960, 90], [1104, 800], [96, 820], [1104, 80]]) fill(coal, g, x, y, 14);
  }
  draw(navy, g, [280, 760], [280, 320], [290, 60, 600, 60], [910, 60, 920, 320], [920, 760]);
  moon(g, 1070, 140 + k / 4, 56, big);
  if (!big) for (const [x, y, r] of [[390, 260, 32], [440, 150, 24], [360, 450, 22], [856, 440, 28], [850, 560, 20]]) star(sun, g, x, y + k / 4, r, 5, 0.5, x);
  // owl: tall, long legs hidden in soft feathers
  for (const x of [540, 660]) rod(cream, g, x, 640, x, 726, 56, 40);
  draw(wood, g, [430, 370], [360, 520, 430, 650], [500, 730, 600, 720], [700, 730, 770, 650], [840, 520, 770, 370]);
  draw(snow, g, [500, 440], [600, 420, 700, 440], [740, 620, 600, 690], [460, 620, 500, 440]);
  for (const d of [-1, 1]) {
    draw(brown, g, [600 + d * 150, 400], [600 + d * 250, 480, 600 + d * 190, 620], [600 + d * 160, 700, 600 + d * 90, 750], [600 + d * 80, 620, 600 + d * 100, 440]);
    if (fine) for (let i = 0; i < 3; i++) fill(cream, g, 600 + d * (156 - i * 8), 500 + i * 56, 17, 22);
  }
  if (!big) for (let row = 0; row < (fine ? 3 : 1); row++) for (let i = 0; i < 3 - (row % 2); i++) fill(sand, g, 560 + i * 40 + (row % 2) * 20, 520 + row * 50, 11, 15);
  fill(wood, g, 600, 310, 198, 178);
  draw(snow, g, [600, 215], [520, 130, 430, 200], [390, 320, 470, 400], [540, 470, 600, 478], [660, 470, 730, 400], [810, 320, 770, 200], [680, 130, 600, 215]);
  for (const d of [-1, 1]) eye(g, 600 + d * 82, 290, 48);
  draw(amber, g, [574, 334], [600, 318, 626, 334], [622, 390, 600, 412], [578, 390, 574, 334]);
  flat(brown, g, 240, 730, 720, 60, 10);
  for (const x of [540, 660]) grip(amber, g, x, 738, 24);
  if (!big) { // straw along the sill
    for (const x of fine ? [110, 200, 290, 910, 1000] : [150, 280, 930]) fan([sand, amber], g, x, 870, -1, 1, 5, 130 - (x % 3) * 12, 20, 20);
  }
  if (fine) { fill(grey, g, 1090, 838, 44, 28); fill(grey, g, 1042, 844, 26, 22); fill(blush, g, 1036, 818, 15); dot(g, 1032, 842, 5); line(g, p => { p.moveTo(1130, 846); p.quadraticCurveTo(1166, 860, 1150, 796); }); }
  if (fine) for (const [x, y] of [[96, 200], [1056, 420], [110, 520]]) bloom(g, x, y, 30, cream, sun);
}

// ---- two lovebirds on a swing ----
function lovebird(g, x, y, body, face, fine) { // facing right, feet at x, y
  fan([blue, body, blue], g, x - 40, y - 40, 3.35, 3.75, 3, 170, 30);
  draw(body, g, [x - 40, y - 270], [x - 150, y - 200, x - 120, y - 80], [x - 90, y + 4, x + 10, y - 6], [x + 110, y - 20, x + 110, y - 150], [x + 100, y - 250, x - 40, y - 270]);
  draw(forest, g, [x - 70, y - 190], [x + 40, y - 190, x + 30, y - 80], [x - 20, y - 40, x - 90, y + 30], [x - 140, y - 110, x - 70, y - 190]);
  if (fine) for (let i = 0; i < 3; i++) petal(lime, g, x - 64 + i * 24, y - 150 + i * 8, 100, 17, 3.55);
  fill(body, g, x + 10, y - 270, 110, 102);
  draw(face, g, [x + 10, y - 364], [x + 130, y - 350, x + 120, y - 260], [x + 100, y - 180, x + 20, y - 190], [x - 30, y - 260, x + 10, y - 364]);
  draw(amber, g, [x + 100, y - 300], [x + 180, y - 290, x + 160, y - 200], [x + 130, y - 230, x + 96, y - 232]);
  draw(orange, g, [x + 96, y - 232], [x + 130, y - 230, x + 160, y - 200], [x + 130, y - 190, x + 100, y - 200]);
  fill(snow, g, x + 62, y - 288, 40); eye(g, x + 62, y - 288, 28); fill(blush, g, x + 54, y - 228, 24, 15);
}
function lovebirds(g, rng, big, fine) {
  const k = int(rng, 0, 2), faces = [[orange, red], [sun, pink], [pink, orange]][k];
  if (!big) {
    for (const [x, y, t] of [[30, 30, 2.35], [30, 250, 1.75], [1175, 30, -2.35], [1175, 270, -1.75]]) leaf(k % 2 ? green : forest, g, x, y, 220, t);
    for (const [x, y] of [[110, 780], [1090, 790], [210, 850]]) { leaf(green, g, x, y, 120, 1.2); leaf(green, g, x, y, 120, -1.2); bloom(g, x, y, 66, [rose, violet, teal][k], sun, 6); }
  }
  for (const x of [170, 1030]) rod(amber, g, x, 40, x, 660, 24);
  lovebird(g, 420, 640, green, faces[0], fine);
  mirror(g, 600, () => lovebird(g, 420, 640, lime, faces[1], fine));
  rod(wood, g, 120, 660, 1080, 660, 60);
  for (const x of [170, 1030]) fill(red, g, x, 660, 34);
  for (const x of [430, 770]) grip(blush, g, x, 662, 34);
  if (!big) { // hearts
    for (const [x, y, s] of [[600, 190, 62], [530, 90, 34], [682, 100, 40]]) draw(rose, g, [x, y + s], [x - s * 1.6, y, x - s, y - s * 0.9, x, y - s * 0.3], [x + s, y - s * 0.9, x + s * 1.6, y, x, y + s]);
  }
  if (fine) { for (const [x, y] of [[320, 100], [880, 110], [350, 810], [860, 815], [600, 790]]) bloom(g, x, y, 44, pink, sun); for (const x of [480, 730]) leaf(lime, g, x, 862, 90, x < 600 ? -1.3 : 1.3); }
}

// ---- a kiwi on the forest floor at night ----
function kiwi(g, rng, big, fine) {
  const k = int(rng, 0, 90);
  moon(g, 150 + k, 150, big ? 95 : 75);
  if (!big) for (const [x, y, r] of [[420, 110, 30], [620, 190, 22], [860, 90, 28], [1100, 180, 24]]) star(sun, g, x, y + k / 5, r, 5, 0.5, x);
  // fern fronds
  const fern = (x, y, long, turn, n) => {
    const at = t => [x + Math.sin(turn) * long * t, y - Math.cos(turn) * long * t];
    rod(forest, g, x, y, ...at(1), 14, 8);
    for (let i = 1; i <= n; i++) for (const d of [-1, 1]) petal(green, g, ...at(i / (n + 1)), long * 0.34 * (1 - i / (n + 2)) + 24, 24 * (5 / n) ** 0.5, turn + d * 1.05);
    petal(green, g, ...at(0.96), 60, 22, turn);
  };
  ground(grass, g, 740);
  fern(1090, 830, big ? 500 : 470, -0.25, big ? 3 : 5);
  if (!big) { fern(90, 830, 330, 0.25, 4); }
  for (const x of [470, 640]) { rod(wood, g, x, 660, x - 20, 786, 72, 58); foot(wood, g, x - 26, 798, 96, -1); }
  // round shaggy body, no tail
  draw(brown, g, [360, 420], [460, 270, 700, 270], [900, 300, 910, 520], [920, 620, 860, 640], [860, 690, 790, 680], [770, 730, 700, 708], [640, 750, 580, 712], [520, 740, 470, 690], [400, 700, 370, 620], [300, 530, 360, 420]);
  if (!big) for (const [x, y] of fine ? [[560, 360], [660, 350], [760, 380], [520, 450], [620, 440], [720, 450], [820, 470], [560, 540], [660, 540], [760, 560], [610, 630], [710, 640]] : [[620, 380], [750, 440], [560, 500], [690, 560], [800, 580]]) draw(wood, g, [x - 34, y - 26], [x + 22, y - 18, x + 40, y + 30], [x - 6, y + 22, x - 34, y - 26]);
  fill(brown, g, 390, 420, 122, 116);
  draw(sand, g, [296, 418], [200, 500, 90, 750], [106, 780, 130, 770], [240, 560, 360, 496]);
  dot(g, 116, 758, 7);
  eye(g, 380, 394, 38); fill(blush, g, 420, 470, 30, 20);
  line(g, p => { p.moveTo(316, 372); p.quadraticCurveTo(360, 320, 418, 344); });
  if (!big) { // toadstools and worms
    for (const [x, y, r, c] of [[860, 830, 60, red], [960, 850, 40, orange]]) { flat(cream, g, x - r * 0.3, y - r * 0.6, r * 0.6, r, 8); draw(c, g, [x - r, y - r * 0.5], [x - r, y - r * 1.6, x, y - r * 1.6], [x + r, y - r * 1.6, x + r, y - r * 0.5]); }
    tube(pink, g, [240, 850, 280, 790, 300, 890, 360, 830], 30, 24);
  }
  if (fine) { for (const [x, y] of [[330, 250], [230, 320], [960, 320]]) { fill(sun, g, x, y, 18); fan([cream], g, x, y - 14, -0.9, 0.9, 2, 40, 14); } for (const [x, y, t] of [[420, 850, 1.3], [600, 862, -1.2], [760, 855, 1.4], [520, 830, -1.5]]) leaf(amber, g, x, y, 90, t); }
}

const nature = ['birds', 'nature'];
export const BIRDS = [
  page('flamingo', 'Flamingo', 'A flamingo stands on one leg.', nature, '#d9efff', flamingo, { moves: 'sway' }),
  page('toucan', 'Toucan', 'Look at the toucan and its big beak.', nature, '#e3f6d8', toucan, { moves: 'hop' }),
  page('macaw', 'Flying Macaw', 'A macaw flies over the trees.', nature, '#d9efff', macaw, { moves: 'fly' }),
  page('eagle', 'Eagle', 'An eagle soars above the mountains.', nature, '#c5e9ff', eagle, { moves: 'fly' }),
  page('swan', 'Swan', 'A swan glides on the lake.', nature, '#d9efff', swan, { moves: 'float' }),
  page('pelican', 'Pelican', 'The pelican has a fish for supper.', nature, '#c5e9ff', pelican),
  page('hummingbird', 'Hummingbird', 'Hum, hum, goes the hummingbird.', nature, '#fdf0d5', hummingbird, { moves: 'fly' }),
  page('kingfisher', 'Kingfisher', 'A kingfisher watches the fish.', nature, '#d9efff', kingfisher),
  page('woodpecker', 'Woodpecker', 'Tap, tap, goes the woodpecker.', nature, '#d9efff', woodpecker),
  page('rooster', 'Rooster', 'Cock a doodle doo!', ['birds'], '#ffe3c4', rooster),
  page('hen', 'Hen and Chicks', 'Cheep cheep, say the chicks.', ['birds'], '#f3d9b0', hen),
  page('ducklings', 'Duck Family', 'The ducklings follow their mother.', nature, '#d9efff', ducklings, { moves: 'float' }),
  page('ostrich', 'Ostrich', 'Run, ostrich, run!', nature, '#ffe9c2', ostrich, { moves: 'hop', backdrop: 'desert' }),
  page('puffin', 'Puffin', 'A puffin stands on the cliff.', nature, '#d9efff', puffin, { moves: 'hop' }),
  page('seagull', 'Seagull', 'A seagull walks on the beach.', nature, '#c5e9ff', seagull, { moves: 'hop' }),
  page('bluetit', 'Blue Tit', 'A blue tit visits its little house.', nature, '#d9efff', bluetit),
  page('heron', 'Heron', 'A heron wades under the moon.', nature, '#9a93cf', heron, { moves: 'sway' }),
  page('pigeon', 'Pigeon', 'Coo, coo, says the pigeon.', ['birds'], '#d9efff', pigeon, { moves: 'hop' }),
  page('cockatoo', 'Cockatoo', 'The cockatoo lifts its crest.', nature, '#e3f6d8', cockatoo, { moves: 'sway' }),
  page('barnowl', 'Barn Owl', 'A barn owl sits in the window.', nature, '#e8c99a', barnowl),
  page('lovebirds', 'Lovebirds', 'Two little parrots share a swing.', ['birds'], '#ffe0e8', lovebirds),
  page('kiwibird', 'Kiwi', 'A kiwi looks for worms at night.', nature, '#6f76b5', kiwi),
];
