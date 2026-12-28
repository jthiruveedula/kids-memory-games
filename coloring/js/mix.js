// Colours and how they mix. Every pair is written by hand, so that blue and
// yellow make green the way real paint does.

export const BASE = {
  red: '#e23b3b', orange: '#f58a1f', yellow: '#ffd23f', green: '#3fae49', blue: '#2f6fd6', purple: '#a264de',
  pink: '#f77fb0', sky: '#7cc4f2', brown: '#8a5a34', black: '#2d2a32', white: '#ffffff', grey: '#9a9aa3',
};
export const NAMES = Object.keys(BASE);

// The eight colours on the page. Places never change; the shades do, box by box.
export const CHIPS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black'];
export const BOXES = [
  { id: 'crayons', shades: ['#e23b3b', '#f58a1f', '#ffd23f', '#3fae49', '#2f6fd6', '#a264de', '#f77fb0', '#2d2a32'] },
  { id: 'garden', shades: ['#e0234e', '#ff6a1f', '#ffc800', '#46b000', '#1579e0', '#c466f0', '#ff66a8', '#3d2314'] },
  { id: 'sea', shades: ['#ff3150', '#ff8a12', '#ffdc14', '#00b391', '#0062d6', '#8a5cff', '#ff7396', '#0b2e5c'] },
  { id: 'sherbet', shades: ['#ff3d6e', '#ffa114', '#ffe814', '#45d63c', '#2496ff', '#a334f0', '#ff6ec7', '#4a3380'] },
  { id: 'market', shades: ['#d90f1c', '#f56600', '#ffb200', '#009440', '#0848c4', '#9d33e0', '#ee2f86', '#2e1608'] },
  { id: 'evening', shades: ['#cc1650', '#f26214', '#ffba14', '#008f78', '#2a3fc8', '#963dde', '#e93dab', '#141852'] },
];

const TABLE = `
red orange = red orange #ec5a28
red yellow = orange #f58a1f
red green = brown #8b5a33
red blue = purple #7b3fa8
red purple = berry #b13a86
red pink = rose #ee5c80
red sky = soft purple #a878c2
red brown = brick #a8452f
red black = dark red #7c2430
red white = pink #f78fa5
red grey = dusty red #b86468
orange yellow = golden #fbae2b
orange green = olive #92963a
orange blue = brown #7f5b45
orange purple = warm brown #a5553d
orange pink = coral #f7836a
orange sky = sandy grey #b5a68c
orange brown = rust #b96a2a
orange black = dark brown #6e4422
orange white = peach #fdc08a
orange grey = clay #c18f62
yellow green = lime #9cc83f
yellow blue = green #43a852
yellow purple = brown #97703f
yellow pink = peach #fcb07a
yellow sky = mint #a5d99a
yellow brown = mustard #bf9336
yellow black = dark olive #6f6a2a
yellow white = cream #ffeb9e
yellow grey = khaki #c5b768
green blue = teal #21898f
green purple = deep grey #5f6474
green pink = soft brown #a48b78
green sky = sea green #54b99b
green brown = moss #67803b
green black = forest green #23582f
green white = pale green #a5dba0
green grey = sage #7aa57e
blue purple = violet #5a56cc
blue pink = lilac #9d79c8
blue sky = bright blue #4b98e4
blue brown = slate #54607a
blue black = midnight blue #203765
blue white = sky blue #86b9f0
blue grey = steel blue #6684b4
purple pink = orchid #c268c0
purple sky = periwinkle #8290de
purple brown = plum brown #74494f
purple black = dark purple #45305f
purple white = lavender #c6a5e6
purple grey = dusty purple #8f77b0
pink sky = lavender #bda2d4
pink brown = rosy brown #b9736b
pink black = plum #7d4560
pink white = pale pink #fcc3d9
pink grey = dusty pink #c78ea8
sky brown = soft grey #83908f
sky black = stormy blue #45607a
sky white = pale blue #c0e2f8
sky grey = cloudy blue #8bafca
brown black = dark brown #503622
brown white = tan #cba985
brown grey = mushroom #917a68
black white = grey #9a9aa3
black grey = dark grey #5f5f68
white grey = light grey #cfcfd6
`;
const key = (a, b) => [a, b].sort().join('+');
const PAIRS = new Map(TABLE.trim().split('\n').map(line => {
  const [, a, b, name, hex] = line.match(/^(\w+) (\w+) = (.+) (#\w{6})$/);
  return [key(a, b), { name, hex }];
}));
export const pairCount = PAIRS.size;

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const toHex = rgb => `#${rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

// Paint on paint, for colours that are not in the table.
const blend = (a, b) => {
  const x = channels(a);
  const y = channels(b);
  return toHex(x.map((v, i) => 0.6 * Math.sqrt(v * y[i]) + 0.4 * (v * y[i]) / 255 + 12));
};

// A paint is { name, hex, mixed } where `mixed` counts how often it was mixed.
export const paint = (name, hex = BASE[name]) => ({ name, hex, mixed: 0 });
export const tired = p => p.mixed >= 2;

export function mixPaints(a, b) {
  if (tired(a) || tired(b)) return null;
  const mixed = Math.max(a.mixed, b.mixed) + 1;
  if (a.name === b.name) return { ...a, mixed: Math.max(a.mixed, b.mixed) };
  const known = !a.mixed && !b.mixed && PAIRS.get(key(a.name, b.name));
  return known ? { ...known, mixed } : { name: 'new colour', hex: blend(a.hex, b.hex), mixed };
}

const big = s => s[0].toUpperCase() + s.slice(1);
export function mixWords(a, b, result) {
  if (a.name === b.name) return `${big(a.name)} and ${a.name}. Still ${a.name}!`;
  if (result.name === 'new colour') return 'A brand new colour! You made it.';
  if (/brown/.test(result.name)) return `${big(result.name)}! Like the mud the elephant loves.`;
  return `${big(result.name)}! ${big(a.name)} and ${b.name} made ${result.name}.`;
}

// Hue wheel colours: three rings, light in the middle.
export function wheelHex(hue, ring) {
  const [s, l] = [[0.85, 0.8], [0.85, 0.62], [0.78, 0.44]][ring];
  const a = s * Math.min(l, 1 - l);
  return toHex([0, 8, 4].map(n => {
    const k = (n + hue / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  }));
}
