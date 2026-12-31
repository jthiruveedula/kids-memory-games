// Made-up friends, built from parts: what they can have, what they are called and how they are drawn.
// Pure strings and plain data, so it is safe in Node. Colours come from the f-*/s-* classes in css/art.css.
//
// Drawn in a 100 x 100 box, looking to the right, feet (or a legless body) resting at y = 94.
// class "critter-eyes" is a pair of open eyes (they may blink), "critter-body" everything above the legs.
// Neither group carries a transform of its own, so a stylesheet may move them.
import { int } from './engine/random.js';

export const PARTS = {
  body: ['round', 'bean', 'pear', 'long', 'puff', 'drop'],
  eyes: ['two', 'one', 'three', 'stalks'],
  top: ['none', 'antennae', 'ears', 'leaf', 'horns', 'tuft'],
  legs: ['none', 'two', 'four', 'six'],
  wings: ['none', 'bug', 'bird'],
  tail: ['none', 'curl', 'fluff', 'dino'],
  pattern: ['plain', 'spots', 'stripes', 'patch'],
};
export const COLOURS = ['red', 'sun', 'leaf', 'sea', 'plum', 'pink'];
export const COLOUR_WORDS = ['red', 'yellow', 'green', 'blue', 'purple', 'pink'];
export const MOODS = ['happy', 'curious', 'sleepy', 'surprised', 'proud'];

const FIELDS = Object.keys(PARTS);
const upTo = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);

export function newCreature(rng) {
  const c = { v: 1 };
  for (const k of FIELDS) c[k] = int(rng, 0, PARTS[k].length - 1);
  c.colour = int(rng, 0, COLOURS.length - 1);
  const accent = int(rng, 0, COLOURS.length - 2);
  c.accent = accent >= c.colour ? accent + 1 : accent;
  c.name = int(rng, 0, 255);
  return c;
}
// Saves and backup codes come from outside, so every field is rebuilt.
export function cleanCreature(raw) {
  const r = raw !== null && typeof raw === 'object' ? raw : {};
  const c = { v: 1 };
  for (const k of FIELDS) c[k] = upTo(r[k], PARTS[k].length);
  c.colour = upTo(r.colour, COLOURS.length);
  c.accent = upTo(r.accent, COLOURS.length);
  c.name = upTo(r.name, 256);
  return c;
}
// The second colour only shows on a pattern, wings or something on top.
export const wearsAccent = c => Boolean(c.pattern || c.wings || c.top);
// Two creatures with the same key look the same. The accent is left out when nothing wears it.
export function creatureKey(raw) {
  const c = cleanCreature(raw);
  const accent = wearsAccent(c) ? c.accent : 0;
  return [...FIELDS.map(k => c[k]), c.colour, accent].join('.');
}
const FIRST = ['Bee', 'Bim', 'Bru', 'Dee', 'Fiz', 'Glo', 'Yib', 'Kib', 'Lum', 'Mip', 'Ploo', 'Ozzi', 'Tiz', 'Vee', 'Wib', 'Hux'];
const LAST = ['ba', 'bee', 'bix', 'do', 'doo', 'ka', 'kin', 'lo', 'mi', 'mo', 'noo', 'pip', 'tee', 'vu', 'wig', 'zo'];
export const creatureName = raw => { const { name } = cleanCreature(raw); return FIRST[name >> 4] + LAST[name & 15]; };
export function traits(raw) {
  const c = cleanCreature(raw);
  return { ...Object.fromEntries(FIELDS.map(k => [k, PARTS[k][c[k]]])), colour: COLOUR_WORDS[c.colour], accent: COLOUR_WORDS[c.accent] };
}
export const stageFor = shells => (shells >= 50 ? 2 : shells >= 10 ? 1 : 0);

// ---- Drawing ----
const n = v => Math.round(v * 10) / 10;
const INK = 'stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const P = (c, d) => `<path class="f-${c} s-ink" d="${d}" ${INK}/>`;
const L = (c, d, w = 3) => `<path class="s-${c}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (c, x, y, r, more = '') => `<circle class="f-${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"${more}/>`;
const E = (c, x, y, rx, ry, turn = 0) => `<ellipse class="f-${c} s-ink" cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}"${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y)})"` : ''} ${INK}/>`;
const ring = (c, x, y, r, w = 2.5) => C(`${c} s-ink`, x, y, r, ` stroke-width="${w}"`);

// A cloud of scallops round (52, 66); its lowest bulge reaches y = 94.
const PUFF = (() => {
  const points = Array.from({ length: 10 }, (_, i) => { const a = (108 + i * 36) * Math.PI / 180; return `${n(52 + 26 * Math.cos(a))} ${n(66 + 25 * Math.sin(a))}`; });
  return `M${points[0]}${[...points.slice(1), points[0]].map(p => `A10 10 0 0 1 ${p}`).join('')}Z`;
})();

// face: middle of the face; top/a/b: crown of the head; back: where things sit when eyes stand on stalks;
// tail and wing: where they join; legs: the stretch the legs stand under. Marks stay inside the outline.
const BODIES = [
  { d: 'M52 38a28 28 0 1 1 0 56a28 28 0 1 1 0-56Z', face: [61, 61], top: [55, 39], a: [44, 42], b: [66, 42], back: [38, 43], tail: [27, 79], legs: [36, 66], wing: [39, 73],
    spots: [[37, 53, 5.5], [33, 71, 6], [46, 84, 5], [68, 81, 4]],
    stripes: 'M33 46Q42 52 41 63Q34 55 28 53ZM43 40Q52 46 50 58Q45 49 37 43ZM25 68Q36 69 42 80Q33 77 27 78Z',
    patch: 'M34 45Q45 35 55 39Q59 52 46 57Q35 59 28 55Q29 49 34 45Z' },
  { d: 'M16 72C16 52 32 46 44 52C50 55 54 55 60 50C72 40 88 48 88 68C88 86 72 94 52 94C30 94 16 88 16 72Z', face: [70, 66], top: [72, 46], a: [65, 48], b: [80, 49], back: [35, 50], tail: [19, 78], legs: [30, 68], wing: [40, 72],
    spots: [[30, 61, 5.5], [27, 79, 5], [46, 85, 5], [50, 64, 4.5], [72, 87, 3.5]],
    stripes: 'M23 57Q34 63 33 77Q26 66 18 65ZM36 50Q48 57 46 71Q40 58 29 52ZM49 54Q58 59 57 69Q51 60 43 52Z',
    patch: 'M21 61Q30 46 45 53Q55 59 49 68Q36 76 20 69Z' },
  { d: 'M52 36C66 36 70 48 72 58C80 64 84 72 84 78C84 90 70 94 52 94C34 94 20 90 20 78C20 70 26 64 34 58C36 46 40 36 52 36Z', face: [57, 56], top: [53, 37], a: [44, 41], b: [63, 41], back: [39, 47], tail: [23, 80], legs: [32, 66], wing: [38, 76],
    spots: [[32, 70, 5], [41, 86, 5], [66, 84, 5], [39, 50, 3], [74, 73, 4.5]],
    stripes: 'M22 71Q34 72 39 82Q29 79 21 80ZM30 61Q43 63 47 73Q37 69 25 67ZM37 47Q44 48 45 54Q39 53 35 54Z',
    patch: 'M26 68Q37 58 43 68Q47 83 34 89Q22 87 21 78Q22 72 26 68Z' },
  { d: 'M34 58H70C83 58 90 65 90 76C90 87 83 94 70 94H34C22 94 15 87 15 76C15 65 22 58 34 58Z', face: [71, 73], top: [72, 58], a: [63, 60], b: [81, 61], back: [36, 58], tail: [18, 78], legs: [26, 72], wing: [40, 76],
    spots: [[26, 69, 5], [25, 85, 3.5], [40, 66, 4], [50, 83, 6], [65, 88, 3.5]],
    stripes: 'M27 60Q34 74 29 93Q22 80 21 63ZM42 58Q48 74 44 94H37Q42 76 36 58ZM55 58Q60 71 57 94H51Q54 74 49 58Z',
    patch: 'M31 58H54Q57 73 43 75Q29 75 31 58Z' },
  { d: PUFF, face: [61, 63], top: [53, 39], a: [43, 43], b: [64, 43], back: [38, 46], tail: [27, 78], legs: [36, 66], wing: [38, 73],
    spots: [[37, 55, 5], [34, 74, 5], [47, 84, 5], [68, 82, 4]],
    stripes: 'M33 48Q42 53 41 63Q34 56 28 56ZM44 42Q53 48 50 59Q46 50 38 45ZM28 70Q38 71 43 80Q35 78 29 79Z',
    patch: 'M33 47Q45 37 55 42Q59 53 46 57Q34 60 29 55Q28 50 33 47Z' },
  { d: 'M58 34C61 46 82 54 82 72C82 86 70 94 52 94C34 94 22 86 22 72C22 54 48 48 58 34Z', face: [59, 66], top: [58, 37], a: [48, 46], b: [66, 46], back: [40, 52], tail: [25, 79], legs: [34, 66], wing: [37, 75],
    spots: [[35, 63, 5], [32, 80, 4.5], [47, 86, 5], [69, 83, 4], [56, 47, 3]],
    stripes: 'M27 61Q39 63 43 75Q33 70 23 70ZM39 52Q50 54 52 63Q43 58 32 57ZM24 80Q34 80 40 90Q31 90 27 85Z',
    patch: 'M28 62Q38 51 46 53Q52 66 40 71Q30 75 23 73Q23 67 28 62Z' },
];

const LIFT = 11; // how far legs hold a body off the ground
const leg = x => `M${n(x - 3.5)} 68V88a4.5 4.5 0 0 0 4.5 4.5H${n(x + 5)}a3 3 0 0 0 0-6H${n(x + 3.5)}V68Z`;
function legs(kind, [x0, x1], colour) {
  if (!kind) return '';
  const mid = (x0 + x1) / 2;
  const near = [[], [mid - 9, mid + 8], [x0, x1 - 8], [x0 - 1, mid - 4, x1 - 7]][kind];
  const far = [[], [], [x0 + 10, x1 + 2], [x0 + 7, mid + 4, x1 + 3]][kind];
  return far.map(x => P(colour, leg(x)) + `<path class="f-navy" fill-opacity="0.35" d="${leg(x)}"/>`).join('')
    + near.map(x => P(colour, leg(x))).join('');
}

function tail(kind, [x, y], colour) {
  if (kind === 1) {
    const d = `M${x + 8} ${y}C${x - 4} ${y + 5} ${x - 13} ${y - 5} ${x - 10} ${y - 13}C${x - 7} ${y - 20} ${x + 1} ${y - 17} ${x - 3} ${y - 11}`;
    return L('ink', d, 10) + L(colour, d, 5);
  }
  if (kind === 2) {
    const tufts = [[x - 4, y - 7], [x - 9, y], [x - 4, y + 5], [x + 2, y - 1]];
    return tufts.map(([a, b]) => C('ink', a, b, 7.5)).join('') + tufts.map(([a, b]) => C(colour, a, b, 5)).join('') + C(colour, x - 3, y - 1, 6);
  }
  if (kind === 3) {
    return P(colour, `M${x - 6} ${y - 9}l1-10l7 7ZM${x} ${y - 7}l4-9l5 9Z`)
      + P(colour, `M${x + 9} ${y - 8}C${x - 2} ${y - 6} ${x - 9} ${y - 12} ${x - 15} ${y - 21}C${x - 15} ${y - 2} ${x - 6} ${y + 11} ${x + 12} ${y + 8}Z`);
  }
  return '';
}

function top(kind, a, b, c, accent, colour) {
  const [ax, ay] = a, [bx, by] = b, [cx, cy] = c;
  if (kind === 1) {
    const d = `M${ax} ${ay + 5}Q${ax + 1} ${ay - 8} ${ax - 6} ${ay - 14}M${bx} ${by + 5}Q${bx - 1} ${by - 8} ${bx + 6} ${by - 14}`;
    return L('ink', d, 3.5) + ring(accent, ax - 6, ay - 15, 4.5) + ring(accent, bx + 6, by - 15, 4.5);
  }
  if (kind === 2) {
    const ear = (x, y, turn) => E(colour, x, y, 7, 12, turn);
    const inner = (x, y, turn) => `<ellipse class="f-${accent}" cx="${x}" cy="${y}" rx="3" ry="7" transform="rotate(${turn} ${x} ${y})"/>`;
    return ear(ax - 2, ay - 6, -28) + inner(ax - 2, ay - 6, -28) + ear(bx + 2, by - 6, 28) + inner(bx + 2, by - 6, 28);
  }
  if (kind === 3) {
    return L('ink', `M${cx} ${cy + 4}q-1-7 2-11`, 3.5) + P(accent, `M${cx + 2} ${cy - 7}C${cx + 3} ${cy - 18} ${cx + 13} ${cy - 21} ${cx + 21} ${cy - 17}C${cx + 18} ${cy - 7} ${cx + 9} ${cy - 3} ${cx + 2} ${cy - 7}Z`)
      + L('ink', `M${cx + 4} ${cy - 8}q6-6 12-7`, 2);
  }
  if (kind === 4) {
    const horn = (x, y, lean) => P(accent, `M${x - 5.5} ${y + 5}C${x - 5.5} ${y - 3} ${x - 4 + lean} ${y - 11} ${x + lean} ${y - 11}C${x + 4 + lean} ${y - 11} ${x + 5.5} ${y - 3} ${x + 5.5} ${y + 5}Z`);
    return horn(ax, ay, -3) + horn(bx, by, 3);
  }
  if (kind === 5) {
    return P(accent, `M${cx - 8} ${cy + 5}C${cx - 16} ${cy - 6} ${cx - 9} ${cy - 12} ${cx - 3} ${cy - 5}C${cx - 5} ${cy - 17} ${cx + 8} ${cy - 18} ${cx + 4} ${cy - 6}C${cx + 10} ${cy - 13} ${cx + 17} ${cy - 5} ${cx + 8} ${cy + 5}Z`);
  }
  return '';
}

function bugWings([x, y], accent) {
  return E(accent, x - 10, y - 1, 9, 17, -52) + E(accent, x + 1, y - 9, 8.5, 16, -14) + L('foam', `M${x - 17} ${y - 7}l8 6M${x} ${y - 19}l2 10`, 2.5);
}
const birdWing = ([x, y], accent) => P(accent, `M${x + 9} ${y - 5}C${x + 2} ${y - 11} ${x - 10} ${y - 7} ${x - 16} ${y + 3}q4-1 5 2.5q3.5-2 5 2q3.5-2 5 1C${x + 6} ${y + 9} ${x + 12} ${y + 3} ${x + 9} ${y - 5}Z`)
  + L('ink', `M${x - 8} ${y + 1}q7 2 13-4`, 2);

function marks(kind, body, accent) {
  if (kind === 1) return body.spots.map(([x, y, r]) => ring(accent, x, y, r, 2)).join('');
  if (kind === 2) return `<path class="f-${accent} s-ink" d="${body.stripes}" stroke-width="2" stroke-linejoin="round"/>`;
  if (kind === 3) return `<path class="f-${accent} s-ink" d="${body.patch}" stroke-width="2" stroke-linejoin="round"/>`;
  return '';
}

// Where the eyes sit, as [x, y, radius].
const EYES = [
  ([x, y]) => [[x - 7, y, 6], [x + 8.5, y, 7]],
  ([x, y]) => [[x + 1, y - 1, 10.5]],
  ([x, y]) => [[x - 10.5, y + 1, 5.2], [x + 1, y - 6, 5.8], [x + 12.5, y + 1, 5.2]],
  ([x], [, crown]) => [[x - 4, crown - 9, 6], [x + 14, crown - 5, 6.5]],
];
function eye([x, y, r], mood, colour) {
  if (mood === 'sleepy' || mood === 'proud') {
    const lid = mood === 'sleepy'
      ? `M${n(x - r * 0.85)} ${n(y)}q${n(r * 0.85)} ${n(r * 0.9)} ${n(r * 1.7)} 0`
      : `M${n(x - r * 0.85)} ${n(y + 2)}q${n(r * 0.85)} ${n(-r * 1.1)} ${n(r * 1.7)} 0`;
    // Closed: the lid takes the body colour, so no white eyeball bulges out.
    return ring(colour, x, y, r, 2) + L('ink', lid, 2.8);
  }
  const wide = mood === 'surprised', big = wide ? r * 1.12 : r, pupil = big * (wide ? 0.36 : 0.52);
  const px = x + big * 0.18, py = y - (mood === 'curious' ? big * 0.25 : 0);
  return ring('foam', x, y, big) + C('ink', px, py, pupil) + C('foam', px + pupil * 0.35, py - pupil * 0.4, pupil * 0.34);
}
const brow = ([x, y, r], lift) => L('ink', `M${n(x - 5)} ${n(y - r - lift + 1)}q5-4 10-1`, 2.8);

function mouth([x, y], mood) {
  if (mood === 'curious') return L('ink', `M${x - 3} ${y + 1}q4 2 7-1`);
  if (mood === 'sleepy') return C('ink', x, y + 1, 2.6);
  if (mood === 'surprised') return ring('red', x, y + 1.5, 4.8);
  if (mood === 'proud') return P('red', `M${x - 7} ${y - 1}q7 3 14 0q-1 8-7 8t-7-8Z`);
  return L('ink', `M${x - 7} ${y - 1}q7 8 14 0`);
}

// `page` is for colouring, where nothing may lie across anything else: stalks start behind the body,
// what grows on top stands clear of stalk eyes, and no cheek sits on a wing.
export function creatureArt(raw, { mood = 'happy', stage = 1, live = false, page = false } = {}) {
  const c = cleanCreature(raw);
  const feel = MOODS.includes(mood) ? mood : 'happy';
  const body = BODIES[c.body], colour = COLOURS[c.colour], accent = COLOURS[c.accent];
  const kind = PARTS.eyes[c.eyes], stalks = kind === 'stalks';
  const [fx, fy] = body.face;
  const eyes = EYES[c.eyes](body.face, body.top);
  // Stalk eyes take the front of the head, so whatever grows on top moves back.
  const [bx, by] = body.back;
  const aside = page ? 8 : 0;
  const [a, b, t] = stalks ? [[bx - 5 - aside, by + 3 + aside / 4], [bx + 9 - aside, by - 1 + aside / 4], [bx - aside, by]] : [body.a, body.b, body.top];
  const open = feel !== 'sleepy' && feel !== 'proud';
  const eyeGroup = `<g class="critter-${open ? 'eyes' : 'lids'}">${eyes.map(e => eye(e, feel, colour)).join('')}</g>`;
  const brows = feel === 'surprised' ? eyes.map(e => brow(e, 4)).join('') : feel === 'curious' ? brow(eyes.at(-1), 3.5) : '';
  const mx = fx + 1, my = fy + [11, 13, 10, 7][c.eyes];
  const cheek = colour === 'pink' || colour === 'red' ? 'sun' : 'pink';
  const lower = `<ellipse class="f-foam" fill-opacity="0.3" cx="${mx}" cy="${my + 1}" rx="10" ry="7"/>`
    + (page && c.wings === 2 && mx - 13 < body.wing[0] + 16 ? '' : C(cheek, mx - 13, my - 1, 3.6) + C(cheek, mx + 14, my - 2, 3.6))
    + mouth([mx, my], feel);
  // Chin up when proud.
  const tip = feel === 'proud' ? `<g transform="translate(0 -2) rotate(-9 ${fx} ${fy})">` : '<g>';
  const stems = !stalks ? '' : L('ink', `M${fx - 3} ${fy - 5}Q${fx - 7} ${body.top[1]} ${eyes[0][0]} ${eyes[0][1]}M${fx + 9} ${fy - 3}Q${fx + 16} ${body.top[1] + 6} ${eyes[1][0]} ${eyes[1][1]}`, 8.5)
      + L(colour, `M${fx - 3} ${fy - 5}Q${fx - 7} ${body.top[1]} ${eyes[0][0]} ${eyes[0][1]}M${fx + 9} ${fy - 3}Q${fx + 16} ${body.top[1] + 6} ${eyes[1][0]} ${eyes[1][1]}`, 3.5);
  const head = stalks
    ? (page ? '' : stems)
      + eyeGroup + brows + `${tip}${lower}</g>`
    : `${tip}${eyeGroup}${brows}${lower}</g>`;
  const above = tail(c.tail, body.tail, colour)
    + (c.wings === 1 ? bugWings(body.back, accent) : '')
    + top(c.top, a, b, t, accent, colour)
    + (page ? stems : '')
    + `<path class="f-${colour}" d="${body.d}"/>`
    + marks(c.pattern, body, accent)
    + `<path class="s-ink" d="${body.d}" fill="none" ${INK}/>`
    + (c.wings === 2 ? birdWing(body.wing, accent) : '')
    + head;
  const scale = [0.72, 0.86, 1][stage] ?? 0.86;
  const grow = scale === 1 ? '' : ` transform="translate(50 94) scale(${scale}) translate(-50 -94)"`;
  return `<g class="critter${live ? ' critter-live' : ''}"${grow}>${legs(c.legs, body.legs, colour)}`
    + `<g class="critter-body"><g${c.legs ? ` transform="translate(0 -${LIFT})"` : ''}>${above}</g></g></g>`;
}
// A close look at the face or the crown, so small pictures of those parts can be told apart.
// The frame depends on the body only, so every choice of the same part is seen from the same place.
function closeUp(raw, part) {
  const c = cleanCreature(raw);
  const { face: [fx, fy], top: [, crown], a, b, back: [bx, by] } = BODIES[c.body];
  const lift = c.legs ? LIFT : 0;
  if (part === 'eyes') return [fx - 18, crown - 15 - lift, 41, fy + 15 - (crown - 15)];
  const stalks = PARTS.eyes[c.eyes] === 'stalks';
  const [left, right, high] = stalks ? [bx - 5, bx + 9, by - 1] : [a[0], b[0], crown];
  return [left - 15, high - 23 - lift, right - left + 30, fy + 15 - (high - 23)];
}
// `crop` is 'eyes' or 'top'; without it the whole 100 x 100 box is shown.
export const creatureSvg = (c, opts = {}) => `<svg class="art critter-pic" viewBox="${opts.crop ? closeUp(c, opts.crop).join(' ') : '0 0 100 100'}" aria-hidden="true" focusable="false">${creatureArt(c, opts)}</svg>`;
// Frames a friend already on the page so it fills its picture, whatever its shape or age.
export function frame(picture, align = 'xMidYMid') {
  const svg = picture?.querySelector?.('svg');
  const box = svg?.getBBox?.();
  if (!box?.width) return;
  const pad = 6; // getBBox leaves out the thick ink lines
  svg.setAttribute('viewBox', `${box.x - pad} ${box.y - pad} ${box.width + pad * 2} ${box.height + pad * 2}`);
  svg.setAttribute('preserveAspectRatio', `${align} meet`);
}
