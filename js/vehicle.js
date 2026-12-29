// The child's own ride: what they chose in the garage, and how it is drawn everywhere.
// Pure strings and plain data, so it is safe in Node. Colours come from the f-*/s-* classes in css/art.css.
//
// side: 100 wide, 60 tall, facing right, tyres standing on y = 60.
// top:  60 wide, 90 tall, facing up.
// Each wheel in the side view is a <g class="ride-wheel">, so a game may turn it about its own middle.
export const COLOURS = ['red', 'sea', 'sun', 'leaf', 'plum', 'pink'];
export const BODIES = { car: ['racer', 'pickup', 'van', 'beetle'], bike: ['bicycle', 'scooter', 'motorbike', 'dirt bike'] };
export const WHEELS = ['plain', 'spokes', 'star'];
export const FLAGS = ['none', 'pennant', 'star', 'whale'];
export const DEFAULT_RIDE = Object.freeze({ kind: 'car', body: 0, colour: 0, wheels: 0, flag: 0 });

const upTo = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
// Saves and backup codes come from outside, so every field is rebuilt.
export function cleanRide(raw) {
  const r = raw !== null && typeof raw === 'object' ? raw : {};
  const kind = r.kind === 'bike' ? 'bike' : 'car';
  return { kind, body: upTo(r.body, BODIES[kind].length), colour: upTo(r.colour, COLOURS.length), wheels: upTo(r.wheels, WHEELS.length), flag: upTo(r.flag, FLAGS.length) };
}
export const rideName = ride => { const r = cleanRide(ride); return BODIES[r.kind][r.body]; };

const P = (c, d) => `<path class="f-${c}" d="${d}"/>`;
const C = (c, x, y, r) => `<circle class="f-${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const R = (c, x, y, w, h, r = 0) => `<rect class="f-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (c, d, w) => `<path class="s-${c}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shade = d => `<path class="f-navy" fill-opacity="0.22" d="${d}"/>`;
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i * 2 * Math.PI / n - Math.PI / 2)).join('');
const at = (x, y, r, a) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
const star = (c, x, y, r) => P(c, `M${Array.from({ length: 10 }, (_, i) => at(x, y, i % 2 ? r * 0.48 : r, i * Math.PI / 5 - Math.PI / 2)).join('L')}Z`);

function wheel(x, y, r, look, thin) {
  const inner = thin ? r - 2.6 : r * 0.62;
  const hub = [
    () => (thin ? around(3, a => L('stone', `M${x} ${y}L${at(x, y, inner, a)}`, 1.2)) + C('stone', x, y, 2) : C('foam', x, y, inner) + C('stone', x, y, r * 0.25)),
    () => (thin ? '' : C('foam', x, y, inner)) + around(thin ? 8 : 5, a => L(thin ? 'stone' : 'navy', `M${x} ${y}L${at(x, y, inner - 0.5, a)}`, thin ? 1.1 : 1.8)) + C('sun', x, y, r * 0.22),
    () => (thin ? '' : C('navy', x, y, inner)) + star('sun', x, y, inner),
  ][look]();
  const tyre = thin ? `<circle class="s-navy" cx="${x}" cy="${y}" r="${r - 1.3}" fill="none" stroke-width="2.6"/>` : C('navy', x, y, r);
  return `<g class="ride-wheel">${tyre}${hub}</g>`;
}

// A flag on a short pole; (x, y) is the foot of the pole. It streams backwards.
function flag(look, x, y, c) {
  if (!look) return '';
  const cloth = c === 'sun' ? 'red' : 'sun', mark = c === 'sun' ? 'foam' : 'navy';
  const pole = L('navy', `M${x} ${y}V${y - 17}`, 1.6);
  const top = y - 17;
  if (look === 1) return P(cloth, `M${x} ${top}L${x - 15} ${top + 5}L${x} ${top + 10}Z`) + pole;
  const sheet = P(cloth, `M${x} ${top}q-4 -2 -8 0t-8 0v10q4 2 8 0t8 0Z`);
  if (look === 2) return sheet + star(mark, x - 8, top + 5, 4) + pole;
  return sheet + P(mark, `M${x - 3} ${top + 6}q0 3 -4 3q-4 0 -5 -4l-2 -2l2.4 .4l1.6 -1.8l.6 2.6q2 2 4 .4q3 -1.6 3.4 1.4Z`) + pole;
}

const CARS = [
  c => P(c, 'M4 50V38Q5 34 12 33L30 31Q38 21 50 21Q58 21 64 31L88 35Q97 37 97 44V50Q97 52 94 52H7Q4 52 4 50Z') + R(c, 3, 22, 16, 5, 2.5) + L(c, 'M11 25V35', 3)
    + P('sky', 'M36 32Q42 25 50 25Q55 25 59 32Z') + shade('M4 45H97V50Q97 52 94 52H7Q4 52 4 50Z') + C('foam', 49, 41, 6.5) + star('navy', 49, 41, 4.2) + C('sun', 92, 41, 3),
  c => P(c, 'M4 50V32Q4 29 7 29H46V19Q46 14 51 14H66Q70 14 72 17L80 30L92 33Q97 34 97 39V50Q97 52 94 52H7Q4 52 4 50Z')
    + P('sky', 'M52 19H65Q67 19 68 21L73 30H52Z') + R('wood', 9, 19, 14, 10, 1.5) + R('sand', 25, 22, 12, 7, 1.5) + shade('M4 44H97V50Q97 52 94 52H7Q4 52 4 50Z') + R('foam', 10, 35, 30, 3.5, 1.7) + C('sun', 92, 39, 3),
  c => P(c, 'M4 50V18Q4 11 11 11H68Q74 11 77 16L86 31Q97 33 97 41V50Q97 52 94 52H7Q4 52 4 50Z') + R('sky', 11, 17, 16, 13, 3) + R('sky', 31, 17, 16, 13, 3) + P('sky', 'M52 17H67Q70 17 71 19L77 30H52Z')
    + R('foam', 4, 35, 80, 4, 0) + shade('M4 45H97V50Q97 52 94 52H7Q4 52 4 50Z') + C('sun', 92, 40, 3),
  c => P(c, 'M4 50V44Q4 33 17 32Q24 13 48 13Q68 13 74 30Q95 31 97 44V50Q97 52 94 52H7Q4 52 4 50Z') + P('sky', 'M26 31Q31 19 45 19V31Z') + P('sky', 'M50 19Q63 19 67 31H50Z')
    + shade('M4 45H97V50Q97 52 94 52H7Q4 52 4 50Z') + C('foam', 40, 39, 3) + C('foam', 60, 39, 3) + C('sun', 91, 40, 3.5),
];
const BIKES = [
  c => L(c, 'M22 44L36 24H66L47 44ZM36 24L47 44M66 24L78 44', 4) + L('navy', 'M36 24L34 18M66 24L64 15H71', 3) + R('wood', 27, 14, 15, 4.5, 2.2) + C('sun', 47, 44, 4) + L('navy', 'M47 44L51 52M48.5 52H54', 2.4),
  c => P(c, 'M10 45Q10 29 24 29H40Q44 29 45 34L47 42H60L68 20Q69 16 73 17L77 19L82 40Q83 45 78 45Z') + P('wood', 'M16 28Q16 23 22 23H38Q43 23 42 28Z') + shade('M12 41H81Q82 45 78 45H10Z') + L('navy', 'M72 18L67 10H61', 3) + C('sun', 77, 24, 3.5),
  c => L('stone', 'M20 44H52L62 40M70 24L80 44', 4) + P('navy', 'M36 32H58L56 46H38Z') + P(c, 'M34 30Q38 18 52 18Q64 18 68 26L60 34H36Z') + P('wood', 'M8 25Q18 22 37 29L35 34H22Q11 33 8 25Z') + P(c, 'M66 20L75 17L78 28L69 30Z') + L('navy', 'M68 20L62 11H56', 3) + C('sun', 77, 23, 3.5) + L('stone', 'M42 47H18', 3.5),
  c => L('stone', 'M20 43L42 40M69 22L80 43', 4) + P('navy', 'M38 30H56L54 45H40Z') + P(c, 'M8 20L38 25L62 18L70 24L58 33H34L22 28Z') + P('wood', 'M24 21L50 19L48 25L34 27Z') + P(c, 'M68 31Q80 24 94 33L92 36Q80 30 69 35Z') + L('navy', 'M69 23L65 11H58', 3) + P('foam', 'M66 16H74L75 25H67Z'),
];

function side(r) {
  const c = COLOURS[r.colour];
  if (r.kind === 'car') return flag(r.flag, [15, 12, 14, 22][r.body], [24, 30, 12, 28][r.body], c) + CARS[r.body](c) + wheel(25, 49, 11, r.wheels) + wheel(76, 49, 11, r.wheels);
  const [size, thin, back, front] = [[16, true, 22, 78], [10, false, 24, 78], [14, false, 20, 80], [15, false, 20, 80]][r.body];
  return flag(r.flag, [31, 14, 12, 12][r.body], [18, 30, 27, 21][r.body], c) + wheel(back, 60 - size, size, r.wheels, thin) + wheel(front, 60 - size, size, r.wheels, thin) + BIKES[r.body](c);
}

function top(r) {
  const c = COLOURS[r.colour];
  const pennant = r.flag ? P(c === 'sun' ? 'red' : 'sun', 'M30 74L24 88L30 85L36 88Z') : '';
  if (r.kind === 'bike') {
    // Seen from above a bike is mostly its rider: fat wheels, both arms on the bars and a helmet.
    const wide = [9, 11, 13, 11][r.body], body = [14, 22, 26, 20][r.body];
    return R('navy', 30 - wide / 2, 2, wide, 26, wide / 2) + R('navy', 30 - wide / 2, 60, wide, 27, wide / 2)
      + R(c, 30 - body / 2, 22, body, 50, body / 2) + L('navy', 'M10 27Q30 17 50 27', 5) + C('sun', 30, 15, 4)
      + L(c, 'M19 48L13 28M41 48L47 28', 7) + C('wood', 13, 27, 4) + C('wood', 47, 27, 4)
      + P(c, 'M15 50Q17 40 30 40Q43 40 45 50L40 66Q30 71 20 66Z') + C('foam', 30, 44, 11) + P('sky', 'M22 40Q30 31 38 40Q30 37 22 40Z') + L(c, 'M30 39V54', 4) + pennant;
  }
  const tyres = [[6, 16], [46, 16], [6, 60], [46, 60]].map(([x, y]) => R('navy', x, y, 8, 17, 3)).join('');
  const lamps = C('sun', 18, 9, 3) + C('sun', 42, 9, 3);
  const shell = [
    () => P(c, 'M20 14Q22 3 30 3Q38 3 40 14L47 34V78Q47 84 41 84H19Q13 84 13 78V34Z') + R(c, 8, 80, 44, 7, 3) + P('sky', 'M19 36Q30 28 41 36L39 45H21Z') + P('foam', 'M27 5H33V28H27Z') + R('sky', 21, 62, 18, 8, 3),
    () => R(c, 10, 4, 40, 82, 9) + P('sky', 'M15 27Q30 21 45 27L42 36H18Z') + R('navy', 15, 50, 30, 31, 3) + R('wood', 18, 54, 13, 12, 1.5) + R('sand', 31, 66, 11, 12, 1.5),
    () => R(c, 10, 4, 40, 82, 9) + P('sky', 'M14 18Q30 11 46 18L43 28H17Z') + R('foam', 17, 34, 26, 44, 4) + R(c, 21, 40, 18, 5, 2) + R(c, 21, 50, 18, 5, 2) + R(c, 21, 60, 18, 5, 2),
    () => P(c, 'M30 3Q50 3 50 28V64Q50 87 30 87Q10 87 10 64V28Q10 3 30 3Z') + P('sky', 'M16 33Q30 23 44 33L41 42H19Z') + P('sky', 'M20 62H40Q38 71 30 71Q22 71 20 62Z') + C('foam', 22, 52, 3) + C('foam', 38, 52, 3),
  ][r.body]();
  return tyres + shell + lamps + pennant;
}

// One part on its own, big, for a picture of just that choice.
export const wheelArt = (look, thin = false) => wheel(12, 12, 11, look, thin);
export const flagArt = (look, colour) => flag(look, 18, 19, COLOURS[colour]);

export const RIDE_BOX = { side: [100, 60], top: [60, 90] };
export function rideArt(ride, { view = 'side' } = {}) {
  const r = cleanRide(ride);
  return `<g class="ride ride-${r.kind}">${view === 'top' ? top(r) : side(r)}</g>`;
}
export function rideSvg(ride, { view = 'side' } = {}) {
  const [w, h] = RIDE_BOX[view] ?? RIDE_BOX.side;
  // A little headroom over the side view keeps the flag inside the picture.
  const box = view === 'top' ? `0 0 ${w} ${h}` : `-6 -16 ${w + 8} ${h + 18}`;
  return `<svg class="art ride-art" viewBox="${box}" aria-hidden="true" focusable="false">${rideArt(ride, { view })}</svg>`;
}
