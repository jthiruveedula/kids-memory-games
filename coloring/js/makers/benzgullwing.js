// A 1950s coupe with a long bonnet, a small round cabin and doors that lift like wings.
// It has stopped at the top of a mountain pass as the sun comes up between two peaks.
import { maker, TAU, fill, flat, sides, form, line, dot, at, layer, face, paint,
  sun, amber, red, teal, cream, snow, grey, coal, pale, forest, brown } from '../makers-kit.js';

const WX = [385, 905], WY = 644, WR = 74, DOWN = 8;
const SX = 880, SY = 300;
// dawn sky, rays, far peaks, the nearer ridge, its road, the gravel and the road in front
const dawn = '#ffe6cf', beam = '#ffc38a', ice = '#a9c6f2', lilac = '#c6b6ee', ridge = '#7d74c6';
const track = '#f7e6c2', gravel = '#ead4ab', slate = '#9093ad';

// A gull with its wing up, flying to the right.
function bird(g, x, y, s) {
  sides(snow, g, x - s * 0.7, y, x - s * 1.6, y - s * 0.5, x - s * 1.5, y + s * 0.42);
  sides(amber, g, x + s * 0.85, y - s * 0.3, x + s * 1.6, y - s * 0.02, x + s * 0.85, y + s * 0.26);
  fill(snow, g, x, y, s, s * 0.66);
  form(grey, g, p => { p.moveTo(x - s * 0.6, y - s * 0.1); p.quadraticCurveTo(x - s * 0.95, y - s * 1.3, x - s * 0.05, y - s * 1.6); p.quadraticCurveTo(x + s * 0.05, y - s * 0.7, x + s * 0.45, y - s * 0.1); });
  dot(g, x + s * 0.55, y - s * 0.2, s * 0.1);
}
// One broad ray from the sun out to the edge of the paper, between two angles in degrees.
function ray(g, a0, a1) {
  const reach = d => {
    const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    let t = (24 - SY) / s, edge = 0;
    if (c < 0 && (24 - SX) / c < t) { t = (24 - SX) / c; edge = -1; }
    if (c > 0 && (1176 - SX) / c < t) { t = (1176 - SX) / c; edge = 1; }
    return [SX + c * t, SY + s * t, edge, SX + c * 60, SY + s * 60];
  };
  const A = reach(a0), B = reach(a1);
  form(beam, g, p => {
    p.moveTo(A[3], A[4]); p.lineTo(A[0], A[1]);
    if (A[2] !== B[2]) p.lineTo(A[2] < 0 || B[2] < 0 ? 24 : 1176, 24);
    p.lineTo(B[0], B[1]); p.lineTo(B[3], B[4]);
  });
}
// A winding band through points [x, y, width].
function band(colour, g, pts) {
  const L = [], R = [];
  pts.forEach(([x, y, w], i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    L.push([x - dy / d * w / 2, y + dx / d * w / 2]); R.unshift([x + dy / d * w / 2, y - dx / d * w / 2]);
  });
  const run = (p, q) => { for (let i = 1; i < q.length - 1; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); p.lineTo(...q[q.length - 1]); };
  form(colour, g, p => { p.moveTo(...L[0]); run(p, L); p.lineTo(...R[0]); run(p, R); });
}
// A fan of pine needles: broad spikes spread around `mid` from the twig at (x, y).
function needles(g, x, y, r, mid, span, n = 4) {
  const to = (p, a, d) => p.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  form(forest, g, p => {
    p.moveTo(x, y);
    for (let i = 0; i < n; i++) { const a = mid - span / 2 + span * i / n; to(p, a, r * (i ? 0.66 : 0.8)); to(p, a + span / n / 2, r); }
    to(p, mid + span / 2, r * 0.8);
  });
}
// A door lifted straight up from the roof, nearly as wide at the far end as at the hinge.
function wing(g, colour, left, lean, glassIn) {
  const yb = 446, yt = 290, bl = left, br = left + 150, tl = left - 12 + lean, tr = left + 163 + lean;
  const lx = t => bl + (tl - bl) * t, rx = t => br + (tr - br) * t, yy = t => yb + (yt - yb) * t;
  form(colour, g, p => {
    p.moveTo(bl, yb); p.lineTo(lx(0.82), yy(0.82)); p.quadraticCurveTo(tl, yt, tl + 30, yt);
    p.lineTo(tr - 30, yt); p.quadraticCurveTo(tr, yt, rx(0.82), yy(0.82)); p.lineTo(br, yb);
  });
  if (glassIn) sides(pale, g, lx(0.1) + 18, yy(0.1), lx(0.5) + 18, yy(0.5), rx(0.5) - 18, yy(0.5), rx(0.1) - 18, yy(0.1));
}
// A painted steel wheel with a bright domed cap and a ring of small holes.
function wheel(g, x, y, r, big, disc) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r);
  fill(disc, g, x, y, r * 0.68);
  if (!big) for (let i = 0; i < 8; i++) dot(g, x + Math.cos(i / 8 * TAU) * r * 0.54, y + Math.sin(i / 8 * TAU) * r * 0.54, r * 0.055);
  fill(snow, g, x, y, r * (big ? 0.43 : 0.39));
  layer(g);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [grey, red, grey, cream, grey, teal]), seat = body === red ? cream : red;
  // sunrise: broad rays, then the sun, then the two far peaks that hide its lower half
  for (const a of big ? [-132, -92, -52] : [-152, -122, -92, -62, -32]) ray(g, a - (big ? 12 : 9.5), a + (big ? 12 : 9.5));
  fill(sun, g, SX, SY, 90);
  sides(lilac, g, 700, 458, 1000, 252, 1090, 190, 1176, 262, 1176, 600, 700, 600);
  sides(ice, g, 24, 360, 150, 300, 230, 240, 330, 205, 470, 135, 610, 215, 1176, 481, 1176, 600, 24, 600);
  // snow caps
  if (big) {
    sides(snow, g, 470, 135, 582, 199, 500, 250, 400, 170);
    sides(snow, g, 1090, 190, 1154, 244, 1088, 290, 1018, 240);
  } else {
    sides(snow, g, 470, 135, 582, 199, 540, 238, 505, 206, 468, 250, 432, 210, 400, 170);
    sides(snow, g, 1090, 190, 1154, 244, 1125, 276, 1092, 248, 1058, 284, 1018, 240);
  }
  if (!big) {
    // the nearer ridge, and the hairpin road just climbed
    form(ridge, g, p => {
      p.moveTo(24, 350); p.quadraticCurveTo(140, 300, 300, 360); p.quadraticCurveTo(400, 395, 520, 425);
      p.quadraticCurveTo(760, 410, 1000, 372); p.quadraticCurveTo(1110, 350, 1176, 362); p.lineTo(1176, 600); p.lineTo(24, 600);
    });
    band(track, g, [[24, 556, 62], [130, 550, 58], [240, 530, 52], [320, 508, 46], [358, 488, 40], [376, 460, 38], [360, 436, 36],
      [328, 427, 36], [250, 424, 34], [130, 420, 30], [24, 418, 28]]);
  }
  // a flock rising to the right, like the doors
  if (big) bird(g, 215, 170, 60);
  else { bird(g, 832, 455, 56); bird(g, 968, 394, 44); bird(g, 1102, 346, 34); }
  // the gravel lay-by at the top of the pass, and the road curving past in front
  form(gravel, g, p => { p.moveTo(24, 574); p.quadraticCurveTo(600, 552, 1176, 574); p.lineTo(1176, 876); p.lineTo(24, 876); });
  if (!big) form(slate, g, p => { p.moveTo(24, 776); p.quadraticCurveTo(600, 826, 1176, 776); p.lineTo(1176, 876); p.lineTo(24, 876); });
  if (fine) for (const [x, y] of [[70, 700], [200, 752], [470, 768], [560, 742], [660, 762], [740, 740], [1010, 770], [1130, 716]]) dot(g, x, y, 4);

  layer(g, 'body');
  g.save(); g.translate(0, DOWN);
  // the far door, seen behind the near one
  wing(g, body, 487, -5, false);
  // high rounded tail, small cabin set well back, long level bonnet falling to a low nose
  form(body, g, p => {
    p.moveTo(160, 690); p.quadraticCurveTo(114, 688, 108, 640); p.quadraticCurveTo(104, 566, 200, 536);
    p.quadraticCurveTo(290, 514, 352, 500); p.bezierCurveTo(420, 462, 470, 432, 565, 430);
    p.quadraticCurveTo(630, 430, 652, 450); p.lineTo(705, 512);
    p.bezierCurveTo(860, 506, 1030, 502, 1066, 538); p.quadraticCurveTo(1102, 560, 1100, 612);
    p.quadraticCurveTo(1098, 684, 1044, 690);
  });
  // the open doorway with its high sill
  form(coal, g, p => {
    p.moveTo(548, 606); p.quadraticCurveTo(534, 606, 534, 592); p.lineTo(538, 476); p.quadraticCurveTo(540, 450, 566, 450);
    p.lineTo(640, 450); p.lineTo(690, 520); p.lineTo(698, 592); p.quadraticCurveTo(698, 606, 684, 606);
  });
  flat(seat, g, 548, 498, 46, 104, 18);
  face(g, 622, 524, big ? 44 : 40);
  if (!big) flat(seat, g, 584, 568, 98, 32, 14);
  // the small window behind the door
  form(pale, g, p => { p.moveTo(446, 508); p.quadraticCurveTo(476, 468, 522, 456); p.lineTo(522, 508); });
  // wheel openings, and the slim eyebrow over each: blunt at the front, a point at the back
  for (const x of WX) {
    if (!big) form(coal, g, p => p.ellipse(x, WY, 88, 84, 0, Math.PI - 0.58, 0.58));
    const y = 529, h = big ? 26 : 21;
    form(body, g, p => {
      p.moveTo(x - 116, y + 8); p.quadraticCurveTo(x - 50, y, x + 10, y); p.lineTo(x + 84, y);
      p.quadraticCurveTo(x + 98, y, x + 98, y + h / 2); p.quadraticCurveTo(x + 98, y + h, x + 84, y + h);
      p.quadraticCurveTo(x - 30, y + h + 2, x - 116, y + 8);
    });
  }
  // upright oval headlamp
  fill(snow, g, 1068, 572, 21, 29, 0.1);
  if (!big) {
    // thin bumper blades with one upright each, and the tail lamp, in colours that show up on any paint
    const chrome = body === grey ? snow : grey;
    form(chrome, g, p => {
      p.moveTo(1024, 634); p.lineTo(1090, 634); p.lineTo(1090, 628); p.quadraticCurveTo(1090, 618, 1102, 618); p.quadraticCurveTo(1114, 618, 1114, 628);
      p.lineTo(1114, 662); p.quadraticCurveTo(1114, 672, 1102, 672); p.quadraticCurveTo(1090, 672, 1090, 662); p.lineTo(1090, 656); p.lineTo(1024, 656);
      p.quadraticCurveTo(1012, 645, 1024, 634);
    });
    form(chrome, g, p => {
      p.moveTo(184, 634); p.lineTo(118, 634); p.lineTo(118, 628); p.quadraticCurveTo(118, 618, 106, 618); p.quadraticCurveTo(94, 618, 94, 628);
      p.lineTo(94, 662); p.quadraticCurveTo(94, 672, 106, 672); p.quadraticCurveTo(118, 672, 118, 662); p.lineTo(118, 656); p.lineTo(184, 656);
      p.quadraticCurveTo(196, 645, 184, 634);
    });
    flat(body === red ? amber : red, g, 118, 562, 34, 40, 12);
    // the air vent behind the front wheel
    flat(coal, g, 752, 556, 50, 62, 10);
  }
  // the near door, lifted like a wing
  wing(g, body, 545, 18, true);
  if (fine) {
    // the two bright strakes run back from the vent, and a few panel lines
    line(g, p => { p.moveTo(712, 576); p.lineTo(792, 576); p.moveTo(712, 598); p.lineTo(792, 598); });
    line(g, p => { p.moveTo(500, 668); p.lineTo(790, 668); });
    line(g, p => { p.moveTo(176, 566); p.quadraticCurveTo(230, 552, 280, 550); });
    line(g, p => { p.moveTo(549, 352); p.lineTo(711, 352); });
    line(g, p => { p.moveTo(618, 322); p.lineTo(664, 322); });
  }
  for (const x of WX) wheel(g, x, WY, WR, big, body);
  g.restore();
  layer(g);

  if (!big) {
    // near at hand: a pine bough in the corner and guard stones by the road
    needles(g, 98, 66, 170, 1.6, 0.85); needles(g, 180, 86, 160, 1.175, 0.75); needles(g, 250, 104, 116, 0.6, 0.9);
    form(brown, g, p => { p.moveTo(24, 40); p.quadraticCurveTo(140, 60, 264, 102); p.lineTo(260, 120); p.quadraticCurveTo(140, 92, 24, 82); });
    flat(snow, g, 150, 806, 84, 42, 16); flat(snow, g, 36, 812, 100, 56, 20);
    flat(snow, g, 972, 808, 78, 40, 16); flat(snow, g, 1066, 814, 98, 54, 20);
    if (fine) { flat(snow, g, 250, 802, 70, 34, 14); flat(snow, g, 886, 804, 68, 34, 14); }
  }
}

export default maker('benzgullwing', 'Mercedes 300 SL Gullwing', 'Doors up like wings! Ready to fly with the birds.', dawn, draw, () => WX.map(x => [x, WY + DOWN, WR]));
