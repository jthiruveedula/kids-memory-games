// A boxy two-door sports saloon on a mountain ledge at sunrise: level bonnet, upright nose, square wheel
// flares, a thick rear pillar and a tall wing on the boot.
import { maker, glass, doorline, handle, mirror, int, layer, TAU, fill, flat, sides, form, sunny,
  paint, red, blue, sun, amber, orange, violet, navy, forest, wood, sand, brown, grey, coal, snow, sky } from '../makers-kit.js';

const WX = [334, 917], WY = 648, WR = 70, SILL = 672, ROAD = 716;
// where the sun sits, in the dip between the two peaks
const SX = 570, SY = 258;

// A wide band of light from the sun out to the edge of the page.
function ray(g, a, half) {
  const far = b => Math.min(Math.cos(b) > 0 ? (1176 - SX) / Math.cos(b) : 1e9, (24 - SY) / Math.sin(b));
  const at = (b, t) => [SX + Math.cos(b) * t, SY + Math.sin(b) * t];
  sides(sand, g, ...at(a - half, 94), ...at(a - half, far(a - half)), ...at(a + half, far(a + half)), ...at(a + half, 94));
}

// One big bird gliding, wings out.
function bird(g, x, y) {
  const k = 1.3, m = (p, a, b) => p.moveTo(x + a * k, y + b * k), l = (p, a, b) => p.lineTo(x + a * k, y + b * k);
  const q = (p, a, b, c, d) => p.quadraticCurveTo(x + a * k, y + b * k, x + c * k, y + d * k);
  form(brown, g, p => {
    m(p, -72, -12); q(p, -40, -38, -9, -4); q(p, 0, -16, 9, -4); q(p, 40, -38, 72, -12);
    q(p, 40, -10, 15, 12); l(p, 0, 28); l(p, -15, 12); q(p, -40, -10, -72, -12);
  });
}

// The rock wall on the left with a shelf hanging over the corner. It is the nearest thing on the page.
function cliff(g, big, fine) {
  const shelf = p => { p.moveTo(24, 24); p.lineTo(330, 24); p.quadraticCurveTo(352, 40, 330, 64); p.lineTo(250, 84); p.quadraticCurveTo(200, 96, 186, 140); };
  const wall = p => { p.lineTo(162, 210); p.lineTo(174, 300); p.lineTo(150, 380); p.lineTo(134, 440); p.lineTo(134, 500); p.lineTo(334, 560); p.lineTo(334, 740); p.lineTo(24, 740); };
  if (big) { form(orange, g, p => { shelf(p); wall(p); }); return; }
  form(orange, g, p => { p.moveTo(24, 130); p.lineTo(176, 130); wall(p); });
  if (fine) {
    // the wall is built of three slabs
    form(amber, g, p => { p.moveTo(24, 340); p.lineTo(174, 300); p.lineTo(150, 380); p.lineTo(134, 440); p.lineTo(134, 500); p.lineTo(24, 540); });
  }
  form(wood, g, p => { shelf(p); p.lineTo(24, 170); });
}

// Everything behind the car, far to near.
function pass(g, rng, big, fine) {
  if (big) {
    sunny(g, 1050, 130, 64);
    sides(violet, g, 330, 600, 600, 130, 880, 600);
    form(forest, g, p => { p.moveTo(24, 385); p.lineTo(130, 385); p.lineTo(335, 440); p.lineTo(420, 520); p.lineTo(1088, 570); p.lineTo(1176, 580); p.lineTo(1176, 740); p.lineTo(24, 740); });
    cliff(g, big, fine);
    sides(grey, g, 24, ROAD, 1176, ROAD, 1176, 876, 24, 876);
    return;
  }
  // light first, then the two peaks that half hide the sun
  ray(g, -99 / 360 * TAU, 0.2); ray(g, -37 / 360 * TAU, 0.13); ray(g, -8 / 360 * TAU, 0.1);
  fill(sun, g, SX, SY, 66);
  sides(navy, g, 45, 600, 470, 100, 765, 600);
  sides(violet, g, 343, 600, 660, 140, 1028, 600);
  if (fine) {
    // snow on the tops
    sides(snow, g, 470, 100, 523, 190, 497, 176, 470, 200, 440, 178, 393, 190);
    sides(snow, g, 660, 140, 716, 210, 690, 198, 664, 218, 642, 196, 625, 190);
  }
  // the nearer ridge, low on the left and humped on the right
  form(forest, g, p => {
    p.moveTo(24, 385); p.lineTo(130, 385); p.lineTo(335, 440); p.lineTo(420, 480); p.lineTo(640, 480);
    p.bezierCurveTo(740, 400, 800, 300, 900, 300); p.quadraticCurveTo(1040, 296, 1176, 330); p.lineTo(1176, 740); p.lineTo(24, 740);
  });
  // the pass road climbs it in two hairpins, wide near us and thin at the top
  form(grey, g, p => {
    p.moveTo(1176, 740); p.lineTo(917, 740); p.lineTo(917, 600); p.lineTo(930, 545);
    p.bezierCurveTo(860, 534, 792, 520, 786, 466); p.bezierCurveTo(782, 428, 870, 404, 1000, 392);
    p.bezierCurveTo(1050, 387, 1092, 386, 1092, 374); p.bezierCurveTo(1092, 364, 1050, 364, 1000, 360);
    p.quadraticCurveTo(952, 350, 946, 303); p.lineTo(970, 303);
    p.quadraticCurveTo(976, 334, 1010, 338); p.bezierCurveTo(1080, 340, 1132, 346, 1132, 376);
    p.bezierCurveTo(1132, 408, 1070, 416, 1000, 426); p.bezierCurveTo(930, 436, 850, 444, 846, 458);
    p.bezierCurveTo(842, 476, 930, 466, 1000, 474); p.bezierCurveTo(1080, 484, 1140, 502, 1176, 530);
  });
  bird(g, 1060 + int(rng, -10, 10), 84);
  cliff(g, big, fine);
  // the road we are on, with a kerb of five big stones along the near edge
  sides(grey, g, 24, ROAD, 1176, ROAD, 1176, 876, 24, 876);
  for (let x = 60; x < 1100; x += 235) flat(snow, g, x, 746, 130, 26, 8);
  const ends = [24, 262, 486, 730, 956, 1176], tops = [808, 798, 812, 800, 806];
  for (let i = 0; i < 5; i++) {
    const a = ends[i], b = ends[i + 1], t = tops[i];
    form(i % 2 ? sand : wood, g, p => { p.moveTo(a, 876); p.lineTo(a, t + 20); p.quadraticCurveTo(a, t, a + 20, t); p.lineTo(b - 20, t); p.quadraticCurveTo(b, t, b, t + 20); p.lineTo(b, 876); });
  }
}

// Tyre, rim, the openings between the spokes and a flat centre.
function wheel(g, x, big, fine) {
  layer(g, 'wheel');
  fill(coal, g, x, WY, WR);
  fill(grey, g, x, WY, WR * (big ? 0.62 : 0.8));
  if (!big) {
    const n = fine ? 10 : 5, step = TAU / n, wide = step * (fine ? 0.42 : 0.36), thin = step * (fine ? 0.3 : 0.2), inner = WR * (fine ? 0.32 : 0.27);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * step - TAU / 4;
      form(coal, g, p => { p.arc(x, WY, WR * 0.72, a - wide, a + wide); p.arc(x, WY, inner, a + thin, a - thin, true); });
    }
  }
  fill(big ? sun : snow, g, x, WY, WR * (big ? 0.27 : 0.21));
  layer(g);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, sun, blue]);
  pass(g, rng, big, fine);

  // square tail, flat boot, steep rear screen, level roof, level bonnet and a nose that leans forward
  const shell = p => {
    p.moveTo(150, SILL); p.lineTo(128, 658); p.lineTo(118, 566); p.lineTo(112, 500); p.quadraticCurveTo(110, 486, 124, 486);
    // little ones get the wing as one solid block
    if (big) { p.lineTo(112, 448); p.quadraticCurveTo(110, 436, 122, 437); p.lineTo(252, 444); p.quadraticCurveTo(264, 446, 260, 456); p.lineTo(246, 486); }
    p.lineTo(276, 486); p.bezierCurveTo(300, 484, 352, 410, 396, 404); p.quadraticCurveTo(510, 396, 620, 405);
    p.quadraticCurveTo(680, 444, 752, 506); p.lineTo(1056, 514); p.quadraticCurveTo(1086, 514, 1088, 528);
    p.lineTo(1080, 590); p.lineTo(1090, 594); p.lineTo(1090, 624); p.quadraticCurveTo(1090, 631, 1080, 632); p.lineTo(1066, SILL);
  };
  layer(g, 'body');
  // the body is drawn 12 lower than its numbers, so it sits close over the wheels
  g.save(); g.translate(0, 12);
  // the wing stands on two legs, and we can see under it
  if (!big) form(body, g, p => {
    p.moveTo(110, 440); p.lineTo(256, 446); p.quadraticCurveTo(268, 455, 256, 464); p.lineTo(250, 492); p.lineTo(230, 492); p.lineTo(230, 464);
    p.lineTo(144, 462); p.lineTo(144, 492); p.lineTo(124, 492); p.lineTo(124, 462); p.lineTo(110, 460);
  });
  form(body, g, shell);
  // one door window, and a small back window whose lower corner kicks forward
  glass(g, p => {
    p.moveTo(726, 502); p.quadraticCurveTo(668, 452, 622, 420); p.quadraticCurveTo(530, 410, 440, 420);
    p.lineTo(384, 478); p.lineTo(410, 502);
  }, [[520, 414, 520, 502]]);
  if (!big) {
    flat(coal, g, 438, 650, 376, 26, 8);
    doorline(g, 520, 502, 650, 0, 4);
    doorline(g, 732, 506, 650, 24, 6);
    handle(g, 534, 526, 0.9);
    mirror(g, 714, 508, body, 0.8);
    flat(amber, g, 1038, 597, 46, 22, 8);
  }
  if (fine) {
    flat(coal, g, 452, 566, 350, 15, 7);
    flat(grey, g, 86, 640, 50, 20, 8);
  }
  // flat-topped wheel flares
  for (const x of WX) form(body, g, p => {
    p.moveTo(x - 120, SILL); p.lineTo(x - 78, 553); p.quadraticCurveTo(x - 76, 548, x - 70, 548); p.lineTo(x + 70, 548);
    p.quadraticCurveTo(x + 76, 548, x + 78, 553); p.lineTo(x + 120, SILL);
  });
  // upright lamps at the corners
  if (big) { flat(snow, g, 1040, 520, 42, 50, 10); flat(red, g, 118, 506, 62, 44, 10); }
  else {
    flat(snow, g, 1048, 522, 32, 44, 9);
    if (fine) { flat(red, g, 118, 510, 36, 38, 8); flat(amber, g, 154, 510, 26, 38, 8); }
    else flat(red, g, 118, 510, 58, 38, 9);
  }
  g.restore();
  for (const x of WX) {
    form(coal, g, p => { p.arc(x, WY, 80, Math.PI, 0); p.lineTo(x + 80, SILL + 12); p.lineTo(x - 80, SILL + 12); });
    wheel(g, x, big, fine);
  }
  layer(g);
}

export default maker('bmwmthree', 'BMW M3', 'Round the mountain bends we go!', sky, draw, () => WX.map(x => [x, WY, WR]));
