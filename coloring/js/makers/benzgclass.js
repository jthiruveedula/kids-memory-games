// Mercedes G-Class: a tall square off-roader with a spare wheel on its back door, fording a jungle river.
// Seen from low over the water, so the box of a car stands high against the trees.
import { maker, alloy, handle, taillamp, mirror, int, paint, layer, line, dot,
  fill, flat, sides, form, star, sunny,
  sun, amber, orange, red, blue, sand, cream, grass, green, forest, brown, wood, snow, grey, coal, blush, pale } from '../makers-kit.js';

// 882 long from tail to bumper tip: wheelbase 529, tyre radius 72, roof 360 above the ground.
const AXLES = [357, 886], AXLE_Y = 650, R = 72;
const ROOF = 362, BELT = 484, SILL = 660, TAIL = 166, NOSE = 1034;
const WATER = 565;
const teal = '#2a9099', wave = '#74d0c8', lime = '#b6dd55', stone = '#aaa097', gold = '#ffe48a';

// Tree tops: a band with a bumpy top edge.
function bumpy(colour, g, top, bottom, step, rise) {
  form(colour, g, p => {
    p.moveTo(24, bottom); p.lineTo(24, top);
    for (let x = 24; x < 1176; x += step) p.quadraticCurveTo(x + step / 2, top - rise, x + step, top);
    p.lineTo(1176, bottom);
  });
}
// A curved blade from (bx, by) to (tx, ty), pointed at both ends. `bow` bends it, `wide` is its width.
function blade(colour, g, bx, by, tx, ty, bow, wide, rib) {
  const long = Math.hypot(tx - bx, ty - by), nx = (ty - by) / long, ny = -(tx - bx) / long;
  const mx = (bx + tx) / 2, my = (by + ty) / 2;
  form(colour, g, p => {
    p.moveTo(bx, by); p.quadraticCurveTo(mx + nx * (bow + wide), my + ny * (bow + wide), tx, ty);
    p.quadraticCurveTo(mx + nx * (bow - wide), my + ny * (bow - wide), bx, by);
  });
  if (rib) line(g, p => { p.moveTo(bx, by); p.quadraticCurveTo(mx + nx * bow, my + ny * bow, bx + (tx - bx) * 0.8, by + (ty - by) * 0.8); });
}
// A splash of spray: pointed where it leaves the wheel, round at its far end.
function splash(g, bx, by, tx, ty, bow, wide) {
  const long = Math.hypot(tx - bx, ty - by), nx = (ty - by) / long, ny = -(tx - bx) / long;
  const mx = (bx + tx) / 2, my = (by + ty) / 2, r = wide / 2, a = Math.atan2(ny, nx);
  form(snow, g, p => {
    p.moveTo(bx, by); p.quadraticCurveTo(mx + nx * (bow + wide), my + ny * (bow + wide), tx + nx * r, ty + ny * r);
    p.arc(tx, ty, r, a, a + Math.PI); p.quadraticCurveTo(mx + nx * (bow - wide * 0.4), my + ny * (bow - wide * 0.4), bx, by);
  });
}
// A long ripple on the water.
function ripple(g, x0, x1, y, h) {
  form(wave, g, p => { p.moveTo(x0, y); p.quadraticCurveTo((x0 + x1) / 2, y - h, x1, y); p.quadraticCurveTo((x0 + x1) / 2, y + h, x0, y); });
}
function bird(colour, g, x, y, s) {
  form(colour, g, p => {
    p.moveTo(x - s, y - s * 0.3); p.quadraticCurveTo(x - s * 0.45, y - s * 0.8, x, y - s * 0.05);
    p.quadraticCurveTo(x + s * 0.45, y - s * 0.8, x + s, y - s * 0.3);
    p.quadraticCurveTo(x + s * 0.4, y - s * 0.25, x, y + s * 0.4); p.quadraticCurveTo(x - s * 0.4, y - s * 0.25, x - s, y - s * 0.3);
  });
}
function lilypad(g, x, y, rx) {
  fill(green, g, x, y, rx, rx * 0.4);
  line(g, p => { p.moveTo(x, y); p.lineTo(x + rx * 0.8, y - rx * 0.16); });
}
function frog(g, x, y, s) {
  fill(grass, g, x, y, s, s * 0.7);
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.5, y - s * 0.66, s * 0.3); dot(g, x + d * s * 0.5, y - s * 0.66, s * 0.11); }
  line(g, p => p.arc(x, y - s * 0.12, s * 0.5, 0.4, Math.PI - 0.4));
}
function fish(g, x, y, s) {
  sides(sun, g, x - s * 0.8, y, x - s * 1.6, y - s * 0.6, x - s * 1.6, y + s * 0.6);
  fill(orange, g, x, y, s, s * 0.6);
  dot(g, x + s * 0.5, y - s * 0.12, s * 0.1);
}
// A wide beam of light from the sun down to the river.
function ray(g, sx, sy, bx, half) {
  const long = Math.hypot(bx - sx, WATER - sy), ux = (bx - sx) / long, uy = (WATER - sy) / long;
  form(gold, g, p => {
    p.moveTo(sx + ux * 30 - uy * 9, sy + uy * 30 + ux * 9); p.lineTo(sx + ux * 30 + uy * 9, sy + uy * 30 - ux * 9);
    p.lineTo(bx - half, WATER); p.lineTo(bx + half, WATER);
  });
}
// A boxy wheel arch flare: flat top, round shoulders.
function flare(g, x) {
  form(coal, g, p => {
    p.moveTo(x - 92, 678); p.lineTo(x - 92, 584); p.quadraticCurveTo(x - 92, 558, x - 66, 558);
    p.lineTo(x + 66, 558); p.quadraticCurveTo(x + 92, 558, x + 92, 584); p.lineTo(x + 92, 678);
  });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [sand, snow, sand, snow, sand]), friend = int(rng, 0, 2);

  // far: the jungle wall, and a waterfall between two cliffs
  bumpy(forest, g, 285, WATER, 144, 100);
  if (!big) {
    sides(stone, g, 36, WATER, 46, 330, 66, 200, 100, 152, 150, 164, 150, WATER);
    sides(stone, g, 270, WATER, 270, 156, 300, 130, 338, 152, 352, 300, 360, WATER);
    if (fine) [snow, pale, snow].forEach((c, i) => form(c, g, p => {
      const x = 150 + i * 40; p.moveTo(x, WATER); p.lineTo(x, 172); p.quadraticCurveTo(x + 20, 150, x + 40, 172); p.lineTo(x + 40, WATER);
    }));
    else form(pale, g, p => { p.moveTo(150, WATER); p.lineTo(150, 172); p.quadraticCurveTo(210, 142, 270, 172); p.lineTo(270, WATER); });
    // sun beams slanting down onto the river
    for (const bx of [150, 450, 750]) ray(g, 840, 84, bx, 50);
  }
  sunny(g, 840, 84, big ? 56 : 46);
  // the far bank, then the river right up to the near edge of the page
  if (!big) {
    // nearer bushes on the bank, lit by the sun
    form(grass, g, p => {
      p.moveTo(700, 520); p.lineTo(700, 470); p.quadraticCurveTo(790, 392, 880, 460); p.quadraticCurveTo(960, 392, 1040, 452);
      p.quadraticCurveTo(1110, 388, 1176, 446); p.lineTo(1176, 520);
    });
    sides(lime, g, 24, 520, 1176, 520, 1176, WATER, 24, WATER);
  }
  sides(teal, g, 24, WATER, 1176, WATER, 1176, 876, 24, 876);
  // near: big fronds hanging in from the top corner
  blade(green, g, 1176, 130, big ? 870 : 850, 252, 40, 58, true);
  if (!big) blade(lime, g, 1176, 40, 945, 82, -14, 34, true);
  if (fine) blade(lime, g, 1176, 215, 1082, 352, -16, 34, true);
  if (!big) {
    bird(red, g, 415, 168, 42); bird(blue, g, 505, 114, 42);
    if (fine) bird(sun, g, 597, 68, 42);
  }

  layer(g, 'body');
  // spare wheel on the back door, seen edge on, with a plain cover
  flat(coal, g, 122, 425, 46, 150, 16);
  // upright box: flat roof, upright windscreen, level bonnet
  form(body, g, p => {
    p.moveTo(TAIL, 678); p.lineTo(TAIL, ROOF + 16); p.quadraticCurveTo(TAIL, ROOF, TAIL + 16, ROOF);
    p.lineTo(726, ROOF); p.quadraticCurveTo(740, ROOF, 746, ROOF + 12); p.lineTo(796, BELT);
    p.lineTo(1012, BELT); p.quadraticCurveTo(NOSE, BELT + 2, NOSE, BELT + 22); p.lineTo(NOSE, 678);
  });
  // three windows: rear quarter, rear door, front door
  flat(pale, g, 245, 392, 140, BELT - 392, 18);
  flat(pale, g, 434, 392, 160, BELT - 392, 10);
  form(pale, g, p => {
    p.moveTo(608, BELT); p.lineTo(608, 402); p.quadraticCurveTo(608, 392, 618, 392); p.lineTo(720, 392);
    p.quadraticCurveTo(728, 392, 732, 400); p.lineTo(768, BELT);
  });
  // the dark post between the two door windows
  g.save(); g.lineWidth = 14; line(g, p => { p.moveTo(601, 396); p.lineTo(601, BELT); }); g.restore();
  if (!big) {
    // belt line, door cuts, and the step in the bonnet above the wing
    line(g, p => { p.moveTo(TAIL, BELT); p.lineTo(796, BELT); });
    line(g, p => { p.moveTo(412, BELT); p.lineTo(412, 560); });
    line(g, p => { p.moveTo(601, BELT); p.lineTo(601, SILL); });
    line(g, p => { p.moveTo(794, BELT); p.lineTo(794, 560); });
    line(g, p => { p.moveTo(832, 504); p.lineTo(960, 504); });
  }
  if (fine) line(g, p => { p.moveTo(196, 375); p.lineTo(722, 375); });
  // rubbing strip all along the side
  flat(coal, g, 168, big ? 530 : 536, big ? 800 : 806, big ? 28 : 22, 6);
  if (!big) {
    line(g, p => { p.moveTo(412, 536); p.lineTo(412, 558); });
    line(g, p => { p.moveTo(601, 536); p.lineTo(601, 558); });
    line(g, p => { p.moveTo(794, 536); p.lineTo(794, 558); });
    handle(g, 426, 499); handle(g, 615, 499);
    taillamp(g, 158, 570, 30, 52);
    mirror(g, 776, 487, coal, 0.75);
  }
  if (fine) {
    // door hinges that show on the outside
    for (const x of [567, 760]) for (const y of [498, 608]) flat(coal, g, x, y, 34, 22, 6);
    // roof rack with a case and a bed roll
    flat(coal, g, 186, 344, 514, 18, 6);
    flat(brown, g, 196, 286, 156, 58, 12);
    flat(wood, g, 248, 286, 52, 58, 4);
    fill(blush, g, 392, 316, 40, 28);
  }
  // running board, bumpers, lamp and the blinker on top of the wing
  if (!big) flat(coal, g, 440, SILL, 360, 18, 6);
  flat(grey, g, 152, 628, 120, 46, 10);
  flat(grey, g, 970, 612, 90, 60, 12);
  fill(snow, g, 1006, 532, big ? 27 : 25);
  fill(sun, g, 1006, 532, big ? 16 : 14);
  flat(orange, g, 956, 476, 80, 28, 10);
  for (const x of AXLES) { flare(g, x); alloy(g, x, AXLE_Y, R, big, fine, { hub: snow }); }
  layer(g);

  // ripples in front of the wheels, and spray thrown out behind and ahead
  ripple(g, 310, 935, 758, 40);
  splash(g, 985, 748, 1148, 722, 26, 34);
  if (!big) {
    ripple(g, 600, 1000, 808, 36);
    splash(g, 262, 748, 62, 722, -26, 34);
  }
  if (fine) {
    splash(g, 1068, 704, 1150, 664, -8, 30);
    splash(g, 148, 704, 50, 664, 8, 30);
  }
  if (big) lilypad(g, 250, 830, 100);
  else {
    // a mossy rock in the near corner, lily pads and a river friend
    form(stone, g, p => { p.moveTo(24, 876); p.lineTo(24, 812); p.bezierCurveTo(40, 760, 150, 758, 230, 786); p.bezierCurveTo(300, 800, 340, 840, 350, 876); });
    form(green, g, p => { p.moveTo(24, 812); p.bezierCurveTo(40, 760, 150, 758, 230, 786); p.quadraticCurveTo(200, 828, 140, 814); p.quadraticCurveTo(80, 800, 24, 848); });
    lilypad(g, 455, 848, 78);
    star(blush, g, 455, 828, 30, 6, 0.55);
    if (friend === 1) fish(g, 760, 850, 40);
    else {
      lilypad(g, 1060, 848, 70);
      if (friend === 0) frog(g, 1060, 822, 36); else star(blush, g, 1060, 828, 30, 6, 0.55);
    }
  }
}

export default maker('benzgclass', 'Mercedes G-Class', 'Splash! The tall square car drives across the jungle river!', cream,
  draw, () => AXLES.map(x => [x, AXLE_Y, R]));
