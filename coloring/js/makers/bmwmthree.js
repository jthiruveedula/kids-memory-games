// A three-box sports saloon on a winding mountain pass: long bonnet, upright cabin, short boot with a lip.
import { maker, alloy, glass, doorline, handle, headlamp, taillamp, mirror, int, layer, line, star, flat, sides, form, ground, pine,
  road, weather, paint, red, blue, orange, violet, teal, green, navy, grass, grey, coal, snow, sun, sky } from '../makers-kit.js';

const WX = [334, 917], WY = 642, WR = 76;

// Mountains, a green hill and the pass road that winds up it.
function pass(g, rng, big, fine, extra) {
  if (big) {
    sides(violet, g, 24, 600, 330, 190, 700, 600);
    ground(grass, g, 560, 20);
    return;
  }
  sides(navy, g, 380, 600, 640, 200, 930, 600);
  sides(violet, g, 24, 600, 250, 240, 480, 600);
  if (fine) {
    // snow on the tops
    sides(snow, g, 640, 200, 713, 306, 676, 290, 640, 316, 604, 290, 567, 306);
    sides(snow, g, 250, 240, 313, 335, 282, 318, 250, 342, 218, 318, 190, 335);
  }
  form(green, g, p => { p.moveTo(600, 600); p.quadraticCurveTo(800, 320, 1010, 320); p.quadraticCurveTo(1120, 322, 1176, 400); p.lineTo(1176, 600); });
  // the road snakes up the hill, wide near us and narrow far away
  form(grey, g, p => {
    p.moveTo(930, 600); p.bezierCurveTo(1010, 560, 1010, 520, 960, 490); p.bezierCurveTo(900, 450, 930, 390, 1010, 372);
    p.bezierCurveTo(1050, 362, 1070, 345, 1072, 325); p.lineTo(1112, 334);
    p.bezierCurveTo(1110, 372, 1080, 398, 1040, 410); p.bezierCurveTo(985, 426, 990, 450, 1040, 474); p.bezierCurveTo(1130, 515, 1150, 560, 1130, 600);
  });
  ground(grass, g, 560, 20);
  pine(g, 60, 584, 52 + int(rng, -4, 4));
  if (extra) pine(g, 860, 446, 38);
  if (fine && extra !== 1) pine(g, 1128, 524, 34);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [blue, red, orange, teal, sun]), extra = int(rng, 0, 2);
  weather(g, rng, big, fine, big ? 1040 : 130);
  pass(g, rng, big, fine, extra);
  road(g, 724, big);

  // boot lip at the back, flat boot, upright rear screen, level roof, long bonnet, blunt nose
  const shell = p => {
    p.moveTo(140, 666); p.lineTo(124, 652); p.quadraticCurveTo(112, 600, 120, 556); p.lineTo(126, 512);
    p.lineTo(113, 490); p.quadraticCurveTo(112, 480, 124, 481); p.lineTo(170, 492); p.lineTo(278, 494);
    p.bezierCurveTo(300, 492, 340, 412, 392, 402); p.quadraticCurveTo(520, 390, 622, 404);
    p.quadraticCurveTo(690, 430, 752, 506); p.quadraticCurveTo(910, 506, 1034, 530);
    p.quadraticCurveTo(1080, 544, 1086, 590); p.lineTo(1086, 650); p.quadraticCurveTo(1084, 666, 1066, 666);
  };
  // the car
  layer(g, 'body');
  form(body, g, shell);
  // side windows; the back one bends forward at the bottom
  glass(g, p => {
    p.moveTo(724, 502); p.quadraticCurveTo(672, 436, 612, 422); p.quadraticCurveTo(510, 410, 404, 421);
    p.lineTo(336, 474); p.lineTo(376, 502);
  }, [[548, 414, 544, 502]]);
  if (!big) {
    doorline(g, 544, 504, 648, 0, 6);
    doorline(g, 734, 508, 648, 34, 8);
    doorline(g, 376, 502, 600, 38, -12);
    handle(g, 452, 526); handle(g, 652, 526);
    // the wide arches
    for (const x of WX) line(g, p => p.arc(x, WY, WR * 1.42, Math.PI + 0.32, -0.32));
    flat(coal, g, 432, 644, 388, 28, 10);
    mirror(g, 706, 510, body, 0.85);
  }
  if (big) { headlamp(g, 1030, 574, 40, 26, 0.25); taillamp(g, 124, 520, 70, 44); }
  else { headlamp(g, 1034, 570, 34, 20, 0.25); taillamp(g, 124, 518, 60, 36); }
  if (fine) {
    flat(coal, g, 1030, 618, 52, 28, 8);
    flat(coal, g, 770, 560, 60, 26, 8);
    flat(grey, g, 100, 636, 44, 22, 10);
    star(body === sun ? snow : sun, g, 610, 585, 30);
  }
  // the car sits low, so each arch wraps a little way round its wheel
  for (const x of WX) {
    form(coal, g, p => p.arc(x, WY, WR * 1.18, Math.PI - 0.27, 0.27));
    alloy(g, x, WY, WR, big, fine);
  }
  layer(g);
}

export default maker('bmwmthree', 'BMW M3', 'Round the mountain bends we go!', sky, draw, () => WX.map(x => [x, WY, WR]));
