// Which colours are on the tray. Families are small on purpose: every one is
// clear and bright, neighbours differ in lightness as well as hue, and none is
// ever named for a thing it "should" colour.
import { BOXES, CHIPS, paint } from './mix.js';

const set = (rows) => rows.map(([name, hex]) => paint(name, hex));

export const PASTEL = set([
  ['rose', '#ffa9ba'], ['butter', '#fff0a3'], ['peach', '#ffc08f'], ['mint', '#b5ead0'],
  ['soft turquoise', '#7fd6da'], ['ice blue', '#c4e6ff'], ['lilac', '#bfa3f0'], ['candy pink', '#ffcdf0'],
]);
export const EARTH = set([
  ['clay', '#c8643c'], ['cream', '#f6d2b3'], ['nut brown', '#a5683a'], ['sand', '#e6c48f'],
  ['cocoa', '#6f4128'], ['honey', '#d79a66'], ['dark chocolate', '#4f2f1d'], ['moss', '#7a9a3a'],
]);
export const NIGHT = set([
  ['midnight', '#1d2a6b'], ['moon yellow', '#fff3a0'], ['violet', '#6a35b5'], ['bright green', '#39e36b'],
  ['magenta', '#c02fa0'], ['electric blue', '#3fa0ff'], ['indigo', '#3b3fa5'], ['ink', '#2d2a32'],
]);
const PARTY = {
  halloween: set([
    ['pumpkin', '#f58220'], ['purple', '#6b3fa8'], ['lime', '#a6d63a'], ['ink', '#2d2a32'],
    ['candy corn', '#ffd45a'], ['plum', '#8e2f74'], ['ghost white', '#f6f2ff'], ['teal', '#168f8c'],
  ]),
  christmas: set([
    ['berry', '#c9243a'], ['snow', '#f3f8ff'], ['pine', '#1f7a45'], ['gold', '#f2c037'],
    ['holly', '#5bb04f'], ['icicle', '#b9e2f7'], ['ribbon', '#ef5a6f'], ['starry blue', '#2a4fa0'],
  ]),
  diwali: set([
    ['marigold', '#ff9d1c'], ['magenta', '#c81e78'], ['turmeric', '#ffd02e'], ['peacock', '#0f7f93'],
    ['lamp yellow', '#ffec9a'], ['deep red', '#b8233a'], ['leaf', '#6fbf44'], ['royal purple', '#5d2f9e'],
  ]),
};

// `hex` is a real colour, so it can tint a brush handle. `id` is what the easel paints with.
const magic = (name, id, hex) => ({ name, hex: id, tint: hex, mixed: 0, magic: true });
export const MAGIC = [
  magic('rainbow', 'rainbow', '#f77fb0'),
  magic('sparkly gold', 'glitter', '#f2c037'),
  magic('glow', 'glow', '#ffe873'),
];
const [RAINBOW, GLITTER, GLOW] = MAGIC;
export const isMagic = (p) => !!p?.magic || MAGIC.some((m) => m.hex === p?.hex);
export const tint = (p) => MAGIC.find((m) => m.hex === p.hex)?.tint ?? p.hex;

const DAY = 86_400_000;
const at = (y, m, d) => Date.UTC(y, m - 1, d);
const DIWALI = [[2026, 11, 8], [2027, 10, 29], [2028, 10, 17], [2029, 11, 5], [2030, 10, 26],
  [2031, 11, 14], [2032, 11, 2], [2033, 10, 22], [2034, 11, 10], [2035, 10, 30]];

/** The festival whose colours are out today, or null. Out a week before, away two weeks after. */
export function festival(date = new Date(), { spooky = true } = {}) {
  const y = date.getFullYear();
  const today = at(y, date.getMonth() + 1, date.getDate());
  const days = [
    ...(spooky ? [['halloween', at(y, 10, 31)]] : []),
    ['christmas', at(y, 12, 25)], ['christmas', at(y - 1, 12, 25)],
    ...DIWALI.map((d) => ['diwali', at(...d)]),
  ];
  return days
    .map(([name, day]) => ({ name, off: (today - day) / DAY }))
    .filter(({ off }) => off >= -7 && off <= 14)
    .sort((a, b) => Math.abs(a.off) - Math.abs(b.off))[0]?.name ?? null;
}

/** The families a child can open: always the same four, plus a festival's when it is near. */
export function families(date, opts) {
  const party = festival(date, opts);
  return [
    { id: 'rainbow', name: 'Rainbow', icon: 'rainbow' },
    { id: 'pastel', name: 'Soft', icon: 'pastel' },
    { id: 'earth', name: 'Earth', icon: 'earth' },
    { id: 'night', name: 'Night', icon: 'night' },
    ...(party ? [{ id: 'party', name: 'Party', icon: 'party', party }] : []),
  ];
}

const CAP = { A: 8, B: 12, C: 18 };

/**
 * The whole tray: { family, magic, mine }. Family colours keep their places, so
 * a hand can learn them; only `mine` (pinned, then lately used) ever changes.
 */
export function tray({ band = 'A', family = 'rainbow', box = 0, party = null, pinned = [], recents = [] } = {}) {
  const rainbow = CHIPS.map((name, i) => paint(name, BOXES[box].shades[i]));
  if (band === 'A') return { family: rainbow.filter((p) => p.name !== 'black'), magic: [RAINBOW], mine: [] };
  const own = { pastel: PASTEL, earth: EARTH, night: NIGHT, party: PARTY[party] }[family]
    ?? (band === 'C' ? [...rainbow, paint('teal', '#1aa6a0'), paint('sky'), paint('brown'), paint('white')] : rainbow);
  const stars = family === 'night' ? [RAINBOW, GLITTER, GLOW] : [RAINBOW, GLITTER];
  const seen = new Set([...own, ...stars].map((p) => p.hex));
  const mine = [];
  for (const p of [...(band === 'C' ? pinned : []), ...recents]) {
    if (own.length + stars.length + mine.length >= CAP[band]) break;
    if (seen.has(p.hex)) continue;
    seen.add(p.hex);
    mine.push(p);
  }
  return { family: own, magic: stars, mine };
}

// What a swatch wears. Magic paints show what they do; the rest are simply their colour.
const LOOKS = {
  rainbow: 'conic-gradient(#d9381e, #ff9d1f, #ffd21a, #2fa84a, #1d5fc4, #8a3fc0, #d9381e)',
  glitter: 'radial-gradient(circle at 30% 34%, #fffbe0 0 9%, transparent 10%), radial-gradient(circle at 68% 60%, #fffbe0 0 12%, transparent 13%), radial-gradient(circle at 38% 74%, #fffbe0 0 7%, transparent 8%), #e8b01f',
  glow: 'radial-gradient(circle, #fffef0 15%, #ffd83d 75%)',
};
export const look = p => LOOKS[p.hex] ?? p.hex;
