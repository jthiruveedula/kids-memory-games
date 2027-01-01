// Toyota Supra: the smooth, rounded sports car of the 1990s with its tall hoop wing, out on a wet bridge road under a huge moon.
import { layer, fill, flat, sides, form, star, sun, orange, red, deep, navy, pale, teal, violet, cream, snow, grey, coal, night,
  paint, maker, alloy, arches, glass, doorline, handle } from '../makers-kit.js';

// 2550 mm between the wheels is 542 here, so the car is 959 long and 271 tall, on tyres 68 high.
// The youngest get slightly fatter tyres, so that each ring of the wheel is a good big place.
const WHEELS = [334, 876], ROAD = 730, tyre = big => big ? 72 : 68;
const DARK = '#2e3f7f', WET = '#8f9bb8', TOWN = '#56609e';
// the far town: [left, right, roof]; the walls touch, so no moon is left between them
const BLOCKS = [[690, 770, 325], [770, 850, 420], [850, 920, 345], [920, 1000, 405], [1000, 1070, 350], [1070, 1140, 300]];
const LIT = [[706, 345], [861, 365], [1011, 372], [1081, 320]];

// The road ahead climbs away to the right: its top edge, used by the wall and by the rail on it.
const climb = p => p.bezierCurveTo(850, 540, 1000, 520, 1140, 440);

// A long thin cloud, pointed at both ends.
const wisp = (g, a, b, y, h) => form(TOWN, g, p => { p.moveTo(a, y); p.quadraticCurveTo((a + b) / 2, y - h, b, y); p.quadraticCurveTo((a + b) / 2, y + h * 0.6, a, y); });

function far(g, big, fine) {
  fill(cream, g, 860, 250, 190);
  if (big) {
    form(TOWN, g, p => { p.moveTo(690, 585); p.lineTo(690, 330); p.lineTo(850, 330); p.lineTo(850, 410); p.lineTo(1000, 410); p.lineTo(1000, 310); p.lineTo(1140, 310); p.lineTo(1140, 585); });
    return;
  }
  // two long thin clouds drift across the moon
  wisp(g, 520, 900, 160, 36);
  wisp(g, 940, 1180, 214, 44);
  for (const [a, b, top] of BLOCKS) sides(TOWN, g, a, 585, a, top, b, top, b, 585);
  if (fine) for (const [x, y] of LIT) flat(sun, g, x, y, 48, 48, 6);
  // the long bridge: the deck, the hanging cables as two filled sweeps, and a tower at each end
  sides(grey, g, 24, 400, 690, 400, 690, 422, 24, 422);
  form(night, g, p => { p.moveTo(62, 256); p.quadraticCurveTo(190, 400, 336, 400); p.lineTo(62, 400); });
  form(night, g, p => { p.moveTo(654, 268); p.quadraticCurveTo(526, 400, 380, 400); p.lineTo(654, 400); });
  sides(navy, g, 24, 585, 24, 250, 62, 250, 62, 585);
  sides(navy, g, 654, 585, 654, 262, 690, 262, 690, 585);
  if (fine) { star(cream, g, 190, 120, 40); star(cream, g, 410, 210, 40); }
}

function near(g, big) {
  // the climbing road with its rail
  form(navy, g, p => { p.moveTo(700, 585); p.lineTo(700, 540); climb(p); p.lineTo(1140, 585); });
  if (!big) form(grey, g, p => { p.moveTo(700, 540); climb(p); p.lineTo(1140, 408); p.bezierCurveTo(1000, 494, 850, 514, 700, 514); });
  // the street lamp that leans in over the corner
  form(coal, g, p => {
    p.moveTo(1176, 585); p.lineTo(1140, 585); p.lineTo(1140, 200); p.quadraticCurveTo(1124, 100, 1050, 96); p.lineTo(1050, 60);
    p.quadraticCurveTo(1128, 60, 1140, 110); p.lineTo(1140, 24); p.lineTo(1176, 24);
  });
  fill(sun, g, 990, 76, big ? 76 : 66, big ? 34 : 30);
  // the wall along our own road, then the wet road itself
  sides(grey, g, 24, 570, 1176, 570, 1176, 650, 24, 650);
  sides(WET, g, 24, 650, 1176, 650, 1176, 876, 24, 876);
  if (!big) {
    // the moon shining back off the wet road, and two lane marks
    fill(cream, g, 940, 812, 130, 24);
    for (const x of [350, 580]) flat(snow, g, x, 798, 150, 28, 10);
  }
  // spray fanning back from under the tail, as high as the foot of the wall
  form(pale, g, p => {
    p.moveTo(270, 734); p.lineTo(170, 650); p.lineTo(24, 650);
    if (big) { p.lineTo(24, 790); p.quadraticCurveTo(150, 752, 270, 734); } else p.lineTo(24, 740);
  });
  if (!big) form(pale, g, p => { p.moveTo(236, 750); p.quadraticCurveTo(140, 758, 24, 774); p.lineTo(24, 850); p.quadraticCurveTo(150, 800, 236, 759); });
}

// A wheel for the youngest: tyre, rim and hub, nothing thinner.
function fatWheel(g, x, y, r) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r); fill(grey, g, x, y, r * 0.68); fill(sun, g, x, y, r * 0.27);
  layer(g);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, orange, sun, teal, violet]), r = tyre(big), axle = ROAD - r;
  far(g, big, fine);
  near(g, big);

  layer(g, 'body');
  // the hoop wing: a leg up from the tail corner and a blade reaching forward, open to the sky beneath
  const tip = big ? 276 : 300, fat = big ? 6 : 0;
  form(body, g, p => {
    p.moveTo(130, 575); p.quadraticCurveTo(120, 496, 152, 474); p.quadraticCurveTo(210, 458, tip, 462);
    p.quadraticCurveTo(tip + 18, 476, tip, 490 + fat); p.quadraticCurveTo(224, 486 + fat, 196 + fat, 502 + fat); p.quadraticCurveTo(182 + fat, 522, 186 + fat, 575);
  });
  // one soap bar shape: round tail, fastback roof, long bonnet with a soft swell, low round nose
  form(body, g, p => {
    p.moveTo(168, 700); p.quadraticCurveTo(126, 698, 122, 650); p.quadraticCurveTo(116, 556, 150, 544);
    p.bezierCurveTo(270, 548, 380, 464, 520, 459); p.bezierCurveTo(620, 456, 680, 492, 735, 528);
    p.bezierCurveTo(870, 524, 1000, 546, 1040, 596); p.quadraticCurveTo(1086, 618, 1084, 656); p.quadraticCurveTo(1082, 700, 1040, 700);
  });
  if (big) {
    glass(g, p => { p.moveTo(380, 506); p.bezierCurveTo(440, 478, 520, 476, 560, 476); p.bezierCurveTo(620, 478, 668, 500, 710, 532); p.lineTo(486, 532); });
  } else {
    // the door glass, a thick pillar, and the small back pane that kicks up
    glass(g, p => { p.moveTo(522, 532); p.lineTo(526, 477); p.bezierCurveTo(610, 474, 668, 500, 710, 532); });
    glass(g, p => { p.moveTo(490, 532); p.lineTo(494, 478); p.quadraticCurveTo(420, 478, 362, 510); p.quadraticCurveTo(430, 530, 490, 532); });
  }
  // the long teardrop lamp on the nose
  form(snow, g, p => {
    p.moveTo(big ? 902 : 912, 560); p.bezierCurveTo(970, 563, 1012, 578, 1044, 612);
    if (big) { p.quadraticCurveTo(1030, 672, 976, 644); p.quadraticCurveTo(944, 616, 902, 560); }
    else { p.quadraticCurveTo(1004, 648, 964, 628); p.quadraticCurveTo(936, 606, 912, 560); }
  });
  if (fine) for (const [x, y] of [[954, 592], [984, 606], [1014, 616]]) fill(sun, g, x, y, 11);
  else if (!big) fill(sun, g, 972, 600, 15);
  // the lamps wrap round the tail corner
  if (big) flat(red, g, 128, 564, 116, 72, 30);
  else if (fine) { flat(deep, g, 128, 572, 96, 46, 22); fill(red, g, 154, 595, 13); fill(sun, g, 196, 595, 13); }
  else flat(red, g, 128, 570, 94, 50, 22);
  if (!big) {
    doorline(g, 516, 532, 700, 0, 6); doorline(g, 716, 534, 700, 16, -4);
    handle(g, 538, 558, 0.9);
    // the wide low mouth, the scoop that feeds the back brakes, a round door mirror
    if (fine) { flat(coal, g, 960, 656, 102, 30, 14); flat(coal, g, 430, 622, 40, 60, 12); }
    else { flat(coal, g, 962, 660, 100, 22, 10); flat(coal, g, 430, 628, 30, 48, 10); }
    fill(body, g, 686, 530, 22, 14, -0.2);
  }
  if (fine) fill(body, g, 262, 560, 17);
  arches(g, WHEELS, axle, r);
  for (const x of WHEELS) big ? fatWheel(g, x, axle, r) : alloy(g, x, axle, r, false, fine, { spokes: 5 });
  layer(g);
}

export default maker('toyotasupra', 'Toyota Supra', 'A Toyota Supra on the bridge road at night, under a great big moon!', DARK, draw,
  big => WHEELS.map(x => [x, ROAD - tyre(big), tyre(big)]));
