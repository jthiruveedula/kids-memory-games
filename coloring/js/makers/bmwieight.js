// BMW i8: a very low plug-in coupe with a roof that floats over the tail and doors that swing up.
// Here it rests under a charging roof while the sun goes down behind the city.
import { maker, int, at, line, layer, fill, flat, form, sides, leaf, ground, scaled, bolt, paint, alloy,
  sun, red, blue, pale, teal, forest, green, brown, wood, cream, snow, grey, coal } from '../makers-kit.js';

// The car is drawn on its own grid, 1005 long and 277 high, and set down a little smaller.
const K = 0.9, TX = -12, TY = 74, AXLES = [300, 900], AXLE = 652, TYRE = 76;
// Dusk colours.
const apricot = '#ffc896', plum = '#a568b4', dusk = '#6f62a8', stone = '#dccbe0', glow = '#fff0b0', lit = '#ffe28a', deepteal = '#2f8f8a', coral = '#ff9f86';

// A flat tower. Its foot hides behind the ground. Windows are [x, y, w, h] from the tower's own corner.
function tower(g, x, top, w, windows) {
  flat(plum, g, x, top, w, 560 - top, 16);
  for (const [a, b, c, d] of windows) flat(lit, g, x + a, top + b, c, d, 9);
}

// A fat cable along a bend: a closed place with round ends.
function tube(g, colour, [x0, y0, x1, y1, x2, y2, x3, y3], wide) {
  const left = [], right = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
    const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
    const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2);
    const dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2);
    const d = Math.hypot(dx, dy) || 1, nx = -dy / d * wide / 2, ny = dx / d * wide / 2;
    left.push([x + nx, y + ny]); right.unshift([x - nx, y - ny]);
  }
  form(colour, g, p => { for (const [x, y] of left.concat(right)) p.lineTo(x, y); });
}

// The door, lifted: its low front corner is at 0, 0 and it swings up and forward from the screen pillar.
function door(g, body, big, fine) {
  form(body, g, p => { p.moveTo(0, 0); p.lineTo(10, -120); p.quadraticCurveTo(-30, -192, -95, -205); p.lineTo(-250, -212); p.quadraticCurveTo(-274, -110, -262, 0); });
  // the glass
  form(pale, g, p => { p.moveTo(-18, -114); p.quadraticCurveTo(-50, -174, -100, -186); p.lineTo(-234, -192); p.quadraticCurveTo(-247, -150, -243, -114); });
  // the inner panel
  flat(cream, g, -240, -90, 224, 68, 18);
  if (fine) fill(coal, g, -62, -56, 27);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [snow, red, blue]);
  const trim = body === blue ? sun : blue, podx = 150 + int(rng, 0, 50);

  // ---- far away: the low sun, long evening clouds, the towers and the sky train ----
  fill(sun, g, 190, 420, 130);
  if (!big) flat(coral, g, 90, 66, 360, 34, 17);
  if (fine) flat(coral, g, 470, 168, 230, 30, 15);
  if (!big) tower(g, 366, 210, 110, fine ? [[38, 20, 56, 40], [38, 68, 56, 40], [38, 176, 56, 56]] : [[38, 28, 56, 60], [38, 176, 56, 56]]);
  tower(g, 24, 300, 60, big ? [] : [[11, 16, 38, 46], [11, 124, 38, 52]]);
  tower(g, 300, 140, 90, big ? [] : fine ? [[18, 20, 54, 42], [18, 76, 54, 42], [18, 132, 54, 42], [18, 250, 54, 56]] : [[18, 26, 54, 60], [18, 110, 54, 60]]);
  if (!big) tower(g, 870, 420, 92, fine ? [[10, 16, 33, 66], [49, 16, 33, 66]] : [[13, 18, 66, 54]]);
  if (!big) {
    // the track of the sky train bends across the city
    form(dusk, g, p => { p.moveTo(24, 386); p.quadraticCurveTo(560, 286, 1150, 338); p.lineTo(1150, 366); p.quadraticCurveTo(560, 314, 24, 414); });
    if (fine) at(g, podx, 362, 1, -0.14, () => flat(teal, g, -60, -42, 120, 40, 18));
  }

  // ---- the ground, with the sun's light lying across it ----
  ground(stone, g, 520, 0);
  sides(glow, g, 352, 694, 560, 694, 884, 876, 474, 876);

  // ---- the charging roof sweeps in on one leaning leg ----
  form(teal, g, p => { p.moveTo(1176, 24); p.lineTo(770, 24); p.lineTo(540, 82); p.lineTo(540, 114); p.quadraticCurveTo(840, 132, 1130, 240); p.lineTo(1176, 240); });
  if (!big) form(deepteal, g, p => { p.moveTo(540, 114); p.quadraticCurveTo(840, 132, 1130, 240); p.lineTo(1176, 240); p.lineTo(1176, 206); p.lineTo(1130, 206); p.quadraticCurveTo(846, 100, 540, 84); });
  sides(deepteal, g, 1130, 240, 1176, 240, 1176, 876, 1092, 876);

  // ---- the cable hangs in one slack loop, then the charging post stands over its end ----
  tube(g, coal, [948, 668, 955, 798, 1022, 788, 1058, 630], 20);
  if (!big) flat(coal, g, 1046, 716, 92, 26, 10);
  flat(snow, g, 1050, 436, 74, big ? 300 : 286, 24);
  fill(sun, g, 1087, 434, 26, 13);
  if (!big) flat(pale, g, 1064, 468, 46, 52, 10);
  bolt(sun, g, 1087, big ? 560 : 590, big ? 32 : 27);

  // ---- the car ----
  layer(g, 'body');
  scaled(g, TX, TY, K, () => {
    if (big) {
      // the dark gap between roof and shoulder
      sides(coal, g, 120, 530, 120, 570, 545, 556, 545, 468, 440, 480, 300, 490);
    } else {
      // the dark band kicks up behind the door; further back you can see right through
      sides(coal, g, 332, 498, 326, 548, 545, 558, 545, 468, 440, 480);
      // the side glass runs back to a point
      sides(pale, g, 545, 462, 392, 492, 545, 528);
    }
    // the low body: shovel nose, flat shoulder, short tail
    form(body, g, p => {
      p.moveTo(120, 700); p.quadraticCurveTo(96, 690, 98, 640); p.lineTo(104, 576);
      p.quadraticCurveTo(195, 546, 310, 544); p.lineTo(540, 552); p.lineTo(835, 542);
      p.quadraticCurveTo(915, 546, 985, 574); p.quadraticCurveTo(1040, 596, 1062, 612);
      p.quadraticCurveTo(1100, 622, 1106, 650); p.lineTo(1108, 676); p.quadraticCurveTo(1106, 700, 1066, 700);
    });
    // the roof falls in one sweep and floats over the tail
    form(body, g, p => {
      p.moveTo(835, 542); p.quadraticCurveTo(760, 478, 660, 456); p.lineTo(600, 451); p.quadraticCurveTo(350, 452, 172, 508);
      p.lineTo(172, 532); p.quadraticCurveTo(300, 496, 440, 485); p.lineTo(560, 472); p.lineTo(655, 472); p.quadraticCurveTo(730, 488, 795, 552);
    });
    if (!big) {
      // the dark band starts on the bonnet and climbs the screen pillar
      form(coal, g, p => {
        p.moveTo(985, 574); p.lineTo(976, 600); p.quadraticCurveTo(900, 574, 796, 574); p.lineTo(795, 552);
        p.quadraticCurveTo(730, 488, 655, 472); p.lineTo(660, 456); p.quadraticCurveTo(760, 478, 835, 542); p.quadraticCurveTo(915, 546, 985, 574);
      });
      // the bright strip along the sill turns up behind the door
      form(trim, g, p => { p.moveTo(380, 700); p.lineTo(380, 622); p.lineTo(422, 622); p.quadraticCurveTo(424, 664, 460, 664); p.lineTo(770, 664); p.quadraticCurveTo(800, 664, 820, 640); p.lineTo(820, 700); });
    }
    // the tail lamp: a thin U on its side that ties roof and shoulder together
    form(red, g, p => {
      p.moveTo(172, 508); p.quadraticCurveTo(130, 520, 102, 536); p.quadraticCurveTo(88, 560, 100, 590); p.lineTo(172, 580);
      p.lineTo(172, 556); p.lineTo(132, 565); p.quadraticCurveTo(116, 552, 132, 540); p.lineTo(172, 533);
    });
    // the open doorway, with a seat inside
    form(cream, g, p => { p.moveTo(540, 640); p.lineTo(532, 560); p.quadraticCurveTo(530, 474, 566, 470); p.lineTo(655, 470); p.quadraticCurveTo(730, 486, 795, 550); p.lineTo(800, 640); });
    form(wood, g, p => { p.moveTo(600, 640); p.quadraticCurveTo(586, 560, 608, 504); p.quadraticCurveTo(640, 484, 658, 516); p.quadraticCurveTo(654, 582, 680, 600); p.lineTo(740, 600); p.quadraticCurveTo(764, 612, 758, 640); });
    if (!big) fill(coal, g, 768, 580, 16, 38, -0.35);
    // the slim head lamp
    form(snow, g, p => { p.moveTo(1000, 602); p.lineTo(1078, 622); p.quadraticCurveTo(1100, 634, 1084, 642); p.lineTo(1012, 628); p.quadraticCurveTo(988, 618, 1000, 602); });
    if (fine) flat(coal, g, 142, 632, 70, 34, 12);
    // the crease that climbs to the tail lamp
    if (!big) line(g, p => { p.moveTo(518, 606); p.quadraticCurveTo(360, 606, 226, 584); });
    for (const x of AXLES) form(coal, g, p => p.arc(x, AXLE, TYRE * 1.14, Math.PI, 0));
    for (const x of AXLES) alloy(g, x, AXLE, TYRE, big, fine, { spokes: 5, hub: trim });
    // the wing door, swung up
    at(g, 806, 546, 1, 0.95, () => door(g, body, big, fine));
  });
  layer(g);

  // ---- the plug in the nose ----
  flat(coal, g, 908, 650, 52, 35, 11);

  // ---- near us: a plant in a pot, cut off by the corner ----
  const leaves = fine ? [[-0.5, 104, forest], [0.45, 100, forest], [1.05, 118, green], [-0.02, 84, green], [1.5, 100, forest]] : big ? [[-0.45, 104, forest], [0.7, 116, green]] : [[-0.5, 104, forest], [0.45, 100, green], [1.05, 118, forest]];
  for (const [turn, long, colour] of leaves) leaf(colour, g, 96, 806, long, turn);
  sides(wood, g, 24, big ? 796 : 808, 176, big ? 796 : 808, 158, 876, 24, 876);
  if (!big) flat(brown, g, 24, 786, 166, 30, 10);
}

export default maker('bmwieight', 'BMW i8', 'Doors up like wings! Plug in while the sun goes down.', apricot, draw,
  () => AXLES.map(x => [TX + K * x, TY + K * AXLE, K * TYRE]));
