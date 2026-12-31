// Who's Hiding? Skill: match a whole picture, then hold several clues at once, then rule friends out.
// Core loop: the card shows who is wanted, tap that friend where it peeps out.
// Feedback: the friend beams and says hello; any other friend says its own name.
// Ramp: 0-2 a picture; 3-4 one feature; 5-6 two features among look-alikes; 7-10 with "no" clues.
import { h, draw, button, nudge, fit } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { PARTS, newCreature, creatureKey, creatureName, traits, creatureArt } from '../creature.js';
import { hints, unhint, heard, unlike } from './basket.js';

export const WORLDS = ['forest', 'desert', 'cave', 'city', 'moon'];
const BODY_TRAITS = ['body', 'eyes', 'top', 'legs', 'wings', 'tail', 'pattern'];
export const CLUE_TRAITS = ['eyes', 'top', 'legs', 'wings', 'tail', 'pattern'];
// "No" is only used where it reads naturally: "no horns", but never "no one eye".
const NOT_TRAITS = ['top', 'wings', 'tail', 'pattern'];
export const PHRASES = {
  eyes: { two: 'two eyes', one: 'one eye', three: 'three eyes', stalks: 'eyes on stalks' },
  top: { antennae: 'antennae', ears: 'ears', leaf: 'a leaf on top', horns: 'horns', tuft: 'a tuft' },
  legs: { two: 'two legs', four: 'four legs', six: 'six legs' },
  wings: { bug: 'bug wings', bird: 'bird wings' },
  tail: { curl: 'a curly tail', fluff: 'a fluffy tail', dino: 'a dinosaur tail' },
  pattern: { spots: 'spots', stripes: 'stripes', patch: 'a patch' },
};
const noWords = ({ trait, value }) => `no ${PHRASES[trait][value].replace(/^a /, '')}`;
const clueWords = clue => clue.not ? noWords(clue) : PHRASES[clue.trait][clue.value];
// Eyes on stalks are still two eyes to look at, so they count for "two eyes".
const has = (c, trait, value) => {
  const own = traits(c)[trait];
  return own === value || (trait === 'eyes' && value === 'two' && own === 'stalks');
};
export const fitsClue = (c, { trait, value, not }) => has(c, trait, value) !== not;
export const fitsAll = (c, clues) => clues.every(clue => fitsClue(c, clue));
export const describe = c => {
  const t = traits(c);
  return [creatureName(c), `${t.colour} ${t.body}`, ...CLUE_TRAITS.map(k => PHRASES[k][t[k]])].filter(Boolean).join(', ');
};

export function askFor(clues) {
  if (!clues.length) return 'Find this friend.';
  if (clues.length === 1 && !clues[0].not) return `Find the friend with ${clueWords(clues[0])}.`;
  const words = clues.map(clueWords);
  const last = words.pop();
  const joined = !words.length ? last
    : words.length > 1 || clues.at(-1).not ? `${words.join(', ')}, and ${last}` : `${words[0]} and ${last}`;
  const line = `Find: ${joined}.`;
  return line.length > 60 ? line.replace('dinosaur', 'dino') : line;
}

// How many friends, how many clues and how many of them say "no".
const COUNT = [[2, 3], [3, 4], [3, 4], [4, 4], [4, 4], [5, 5], [5, 5], [5, 5], [5, 5], [6, 6], [6, 6]];
const CLUES = [[0, 0], [0, 0], [0, 0], [1, 1], [1, 1], [2, 2], [2, 2], [2, 2], [2, 2], [2, 3], [3, 3]];
const NOTS = level => level >= 9 ? [1, 2] : level >= 7 ? [1, 1] : [0, 0];
const step = level => Math.max(0, Math.min(10, level));
const differ = (a, b) => BODY_TRAITS.filter(k => a[k] !== b[k]).length;

// A creature that passes `ok` and is like nobody already there.
function fresh(rng, friends, ok, shape = c => c) {
  for (let i = 0; i < 500; i++) {
    const c = shape(newCreature(rng));
    if (ok(c) && friends.every(f => creatureKey(f) !== creatureKey(c) && creatureName(f) !== creatureName(c) && differ(f, c))) return c;
  }
  throw new Error('seek: no friend to draw');
}

function compose(level, rng) {
  const n = int(rng, ...COUNT[level]);
  const world = one(rng, WORLDS);
  const friends = [];
  let clues = [];
  if (level <= 2) {
    const apart = c => level === 2 ? friends.every(f => differ(f, c) >= 2) : friends.every(f => f.body !== c.body && f.colour !== c.colour);
    while (friends.length < n) friends.push(fresh(rng, friends, apart));
  } else {
    const size = int(rng, ...CLUES[level]);
    const [low, high] = NOTS(level);
    const nots = int(rng, low, Math.min(high, size - 1 || high));
    const real = k => int(rng, k === 'eyes' ? 0 : 1, PARTS[k].length - 1);
    const pool = level === 3 ? ['wings'] : level === 4 ? ['wings', 'top', 'tail'] : CLUE_TRAITS;
    const without = shuffle(rng, level >= 7 ? NOT_TRAITS : []).slice(0, nots);
    const having = shuffle(rng, pool.filter(k => !without.includes(k))).slice(0, size - without.length);
    const goal = newCreature(rng);
    for (const k of having) goal[k] = real(k);
    const banned = {};
    for (const k of without) {
      banned[k] = real(k);
      goal[k] = (banned[k] + int(rng, 1, PARTS[k].length - 1)) % PARTS[k].length;
    }
    clues = [...having.map(k => ({ trait: k, value: PARTS[k][goal[k]], not: false })),
      ...without.map(k => ({ trait: k, value: PARTS[k][banned[k]], not: true }))];
    friends.push(goal);
    if (level <= 4) {
      const [{ trait }] = clues;
      while (friends.length < n) friends.push(fresh(rng, friends, () => true, c => ({ ...c, [trait]: 0 })));
    } else {
      // One look-alike for each clue: the wanted friend in every way but that one.
      for (const { trait, not } of clues) {
        const value = not ? banned[trait] : one(rng, PARTS[trait].map((_, v) => v).filter(v => !fitsClue({ ...goal, [trait]: v }, { trait, value: PARTS[trait][goal[trait]], not })));
        friends.push({ ...goal, [trait]: value, name: fresh(rng, friends, () => true).name });
      }
      while (friends.length < n) friends.push(fresh(rng, friends, c => !fitsAll(c, clues)));
    }
  }
  const wanted = friends[level <= 2 ? int(rng, 0, n - 1) : 0];
  const mixed = shuffle(rng, friends);
  return { world, friends: mixed, target: mixed.indexOf(wanted), clues };
}

// ---- Drawing ----
const art = (markup, box, more = '') => `<svg class="art" viewBox="${box}"${more} aria-hidden="true" focusable="false">${markup}</svg>`;
const BUSH = '<circle class="f-moss" cy="-22" r="22"/><circle class="f-leaf" cx="-18" cy="-13" r="13"/><circle class="f-leaf" cx="18" cy="-13" r="13"/>'
  + '<circle class="f-foam" cx="-7" cy="-26" r="6"/><circle class="f-foam" cx="7" cy="-26" r="6"/><circle class="f-ink" cx="-7" cy="-25" r="3"/><circle class="f-ink" cx="7" cy="-25" r="3"/>';
const bush = () => art(`<g transform="translate(50 83) scale(1.5)">${BUSH}</g>`, '0 0 100 100');

const dots = (cls, list) => list.map(([x, y, r]) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`).join('');
const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;

// The world behind, 400 x 300, cut to fit: what matters stays near the middle and the edges may be lost.
const SCENES = {
  forest: path('f-sky', 'M0 0H400V300H0Z') + dots('f-foam', [[96, 44, 18], [118, 38, 24], [142, 46, 17], [292, 70, 13], [310, 66, 18], [328, 72, 12]])
    + path('f-moss', 'M14 210L52 74L90 210ZM58 220L88 118L118 220ZM308 214L346 62L384 214ZM276 224L304 128L332 224Z')
    + path('f-wood', 'M47 200h10v40h-10ZM341 200h10v40h-10Z')
    + path('f-leaf', 'M0 214Q90 180 200 208T400 196V300H0Z'),
  desert: path('f-sky', 'M0 0H400V300H0Z') + dots('f-sun', [[320, 56, 30]])
    + path('f-sand', 'M0 190Q80 130 180 186Q280 116 400 172V300H0Z')
    + path('f-moss', 'M54 214V116a11 11 0 0 1 22 0v34h10v-20a8 8 0 0 1 16 0v28q0 10-12 10H76v46ZM54 170H40q-12 0-12-12v-22a8 8 0 0 1 16 0v18h10Z')
    + path('f-stone', 'M318 226q4-32 30-30q30 2 34 30ZM292 228q6-16 18-14q14 2 16 14Z')
    + path('f-wood', 'M0 262Q100 238 210 262T400 254V264Q300 250 210 272T0 272Z'),
  cave: path('f-navy', 'M0 0H400V300H0Z')
    + path('f-stone', 'M0 0H400V46L372 44L358 92L340 40L300 34L284 70L268 30L206 24L192 54L178 22L120 30L104 82L86 34L52 40L38 72L22 42L0 48Z')
    + path('f-stone', 'M0 300V190Q30 176 40 214Q70 224 76 258Q150 236 220 262Q300 238 326 260Q330 212 362 214Q372 176 400 184V300Z')
    + path('f-sea', 'M18 252l12-44l14 44ZM38 256l16-28l6 30ZM352 250l14-50l14 50ZM336 256l8-30l14 30Z')
    + dots('f-sky', [[62, 110, 3], [338, 118, 4], [150, 62, 2.5], [250, 70, 3], [28, 140, 2.5]]),
  city: path('f-navy', 'M0 0H400V300H0Z') + dots('f-foam', [[322, 46, 22], [60, 34, 2], [130, 56, 2.5], [210, 28, 2], [262, 74, 2], [374, 100, 2.5], [28, 88, 2]])
    + dots('f-navy', [[332, 40, 19]])
    + path('f-ink', 'M0 130H52V92H104V150H140V300H0ZM260 300V140H296V108H352V164H400V300Z')
    + path('f-sea', 'M120 300V176H180V152H232V188H284V300Z')
    + path('f-sun', 'M14 146h10v12h-10ZM70 108h10v12h-10ZM70 140h10v12h-10ZM34 190h10v12h-10ZM312 124h10v12h-10ZM366 190h10v12h-10ZM312 196h10v12h-10ZM150 192h10v12h-10ZM242 210h10v12h-10Z')
    + path('f-stone', 'M0 268H400V300H0Z'),
  moon: path('f-navy', 'M0 0H400V300H0Z') + dots('f-foam', [[40, 40, 2.5], [96, 92, 2], [170, 30, 2], [232, 66, 2.5], [372, 130, 2], [24, 150, 2], [292, 24, 2]])
    + dots('f-sea', [[326, 62, 30]]) + path('f-leaf', 'M308 48q14-12 26-2q-2 12-14 10q-2 12-12 6ZM330 72q14-8 20 2q-8 14-18 10Z')
    + path('f-stone', 'M0 204Q60 176 130 196Q210 166 290 194Q350 176 400 192V300H0Z')
    + '<g fill-opacity="0.4">' + ['52 232 26 8', '150 268 34 10', '268 236 22 7', '356 272 30 9'].map(s => {
      const [cx, cy, rx, ry] = s.split(' ');
      return `<ellipse class="f-navy" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
    }).join('') + '</g>',
};

// Each friend's own hide-out, 100 x 116, in two layers. `back` frames a pale hollow that the friend
// shows up well against; `front` is drawn over it and starts below the feet (y = 94), so it rises from
// behind and nothing is ever hidden once it is up.
const EDGE = 'stroke-width="2.5" stroke-linejoin="round"';
const solid = (cls, d) => `<path class="${cls} s-ink" d="${d}" ${EDGE}/>`;
const oblong = (cls, x, y, w, high, rx) => `<rect class="${cls} s-ink" x="${x}" y="${y}" width="${w}" height="${high}" rx="${rx}" ${EDGE}/>`;
const HIDES = {
  forest: {
    back: dots('f-moss', [[15, 30, 15], [33, 15, 15], [54, 13, 13], [72, 17, 16], [87, 35, 13], [12, 56, 12], [88, 59, 12], [13, 82, 13], [87, 82, 13]])
      + dots('f-leaf', [[23, 19, 10], [64, 11, 11], [86, 22, 9], [8, 43, 8], [92, 47, 8], [9, 69, 8], [91, 71, 8]])
      + '<ellipse class="f-foam" cx="50" cy="57" rx="40" ry="44"/>',
    front: dots('f-moss', [[12, 108, 12], [38, 108, 13], [64, 108, 13], [89, 108, 11]]) + dots('f-leaf', [[25, 109, 11], [51, 110, 12], [77, 109, 11]])
      + dots('f-pink', [[17, 104, 3], [58, 107, 3], [84, 103, 3]]) + dots('f-sun', [[17, 104, 1], [58, 107, 1], [84, 103, 1]]),
  },
  desert: {
    back: solid('f-wood', 'M2 110V54C2 22 22 3 50 3S98 22 98 54V110Z') + path('f-sand', 'M6 40L20 36L18 44L5 48ZM80 20L92 34L86 38L76 26ZM88 62H97V70H86Z')
      + path('f-foam', 'M10 102V56C10 30 28 14 50 14S90 30 90 56V102Z'),
    front: solid('f-sand', 'M1 115V101Q18 94 38 100T72 99T99 97V115Z') + solid('f-stone', 'M8 112q2-12 14-11t13 11ZM68 111q4-10 13-9t10 9Z'),
  },
  cave: {
    back: solid('f-stone', 'M1 110L4 60L9 30L22 21L29 6L46 10L59 2L70 13L86 15L91 36L97 58L99 110Z')
      + path('f-foam', 'M9 102V57Q11 27 33 18Q50 11 69 18Q89 28 91 57V102Z')
      + solid('f-plum', 'M3 84L1 62L9 68L12 90Z') + solid('f-sea', 'M97 76L99 52L91 60L89 82Z'),
    front: solid('f-stone', 'M1 115V103L11 96L20 106L31 98L42 108H59L70 98L80 106L90 96L99 103V115Z') + solid('f-plum', 'M44 113l6-13l6 13Z'),
  },
  city: {
    back: oblong('f-wood', 2, 6, 96, 100, 8) + '<rect class="f-foam" x="9" y="15" width="82" height="88" rx="4"/>'
      + solid('f-red', 'M2 4H98V13q-8 9-16 0q-8 9-16 0q-8 9-16 0q-8 9-16 0q-8 9-16 0q-8 9-16 0Z'),
    front: oblong('f-wood', 1, 96, 98, 8, 2) + oblong('f-sea', 12, 104, 76, 11, 3)
      + dots('f-leaf', [[24, 104, 5], [41, 105, 4], [59, 104, 5], [76, 105, 4]]) + dots('f-sun', [[32, 103, 3], [50, 102, 3], [68, 103, 3]]),
  },
  moon: {
    back: '<circle class="f-stone s-ink" cx="50" cy="55" r="48" stroke-width="2.5"/><circle class="f-foam" cx="50" cy="55" r="41"/>'
      + dots('f-navy', [[50, 10.5, 2], [18.5, 23.5, 2], [81.5, 23.5, 2], [5.5, 55, 2], [94.5, 55, 2], [18.5, 86.5, 2], [81.5, 86.5, 2]]),
    front: solid('f-stone', 'M1 115Q3 95 20 96Q32 105 50 105T80 96Q97 95 99 115Z') + '<g fill-opacity="0.35">' + dots('f-navy', [[20, 108, 4], [48, 111, 3], [76, 107, 5]]) + '</g>',
  },
};
const SPARK = 'l3 7l7 3l-7 3l-3 7l-3-7l-7-3l7-3Z';
const SPARKS = path('f-sun', `M10 8${SPARK}M90 4${SPARK}M94 62${SPARK}M6 58${SPARK}`);

// Small ink drawings of each feature, 40 x 40, so a clue can be read without the words or any colour.
const eye = (x, y, r) => dots('f-ink', [[x, y, r]]) + dots('f-foam', [[x, y, r - 2]]) + dots('f-ink', [[x + 1, y, r * 0.45]]);
const HEAD = path('f-ink', 'M5 40C5 31 11 26 20 26S35 31 35 40Z');
const oval = (cls, cx, cy, rx, ry, turn) => `<ellipse class="${cls}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${cx} ${cy})"/>`;
// Legs fan out from the body with a clear gap between each, so that they can be counted.
const BODY = oval('f-ink', 20, 11, 11, 10, 0) + dots('f-foam', [[16, 9, 3], [24, 9, 3]]) + dots('f-ink', [[16.5, 9.5, 1.5], [24.5, 9.5, 1.5]]);
const legs = feet => feet.map(x => {
  const out = x < 20 ? -1 : 1, hip = 20 + out * (Math.abs(x - 20) < 6 ? 4 : 7);
  return path('f-ink', `M${hip - 2} 14L${x - 1.7} 25V36h3.4V26L${hip + 2} 17Z`) + oval('f-ink', x + out, 36, 3, 2.2, 0);
}).join('');
const disc = inner => dots('f-ink', [[20, 20, 18]]) + dots('f-foam', [[20, 20, 15]]) + inner;
const GLYPHS = {
  eyes: {
    one: eye(20, 20, 14), two: eye(10.5, 20, 9.5) + eye(29.5, 20, 9.5), three: eye(8, 26, 7.5) + eye(20, 12, 7.5) + eye(32, 26, 7.5),
    stalks: path('f-ink', 'M10 36V14h4v22ZM26 36V14h4v22ZM4 40q2-10 16-10t16 10Z') + eye(11, 11, 8.5) + eye(29, 11, 8.5),
  },
  top: {
    antennae: HEAD + path('f-ink', 'M13 28L7 10l3-1l7 18ZM27 28l6-18l-3-1l-7 18Z') + dots('f-ink', [[8, 8, 5], [32, 8, 5]]),
    ears: HEAD + oval('f-ink', 10, 17, 6, 13, -28) + oval('f-ink', 30, 17, 6, 13, 28) + oval('f-foam', 10, 16, 2.5, 8, -28) + oval('f-foam', 30, 16, 2.5, 8, 28),
    leaf: HEAD + path('f-ink', 'M17 28V15h4v13ZM19 17C18 6 28 0 39 3C38 15 28 20 19 17Z') + path('f-foam', 'M22 14l12-8l-11 10Z'),
    horns: HEAD + path('f-ink', 'M12 29C3 26 1 14 7 4C8 13 12 19 19 21ZM28 29C37 26 39 14 33 4C32 13 28 19 21 21Z'),
    tuft: HEAD + path('f-ink', 'M13 28C2 22 5 10 15 17C10 0 28-2 23 15C31 5 40 16 27 28Z'),
  },
  legs: { two: legs([12, 28]) + BODY, four: legs([6, 15, 25, 34]) + BODY, six: legs([3, 9.5, 16, 24, 30.5, 37]) + BODY },
  wings: {
    bug: oval('f-ink', 12, 17, 9, 16, -40) + oval('f-foam', 12, 17, 6, 13, -40) + oval('f-ink', 28, 17, 9, 16, 40) + oval('f-foam', 28, 17, 6, 13, 40)
      + oval('f-ink', 20, 30, 4.5, 9, 0),
    bird: path('f-ink', 'M2 10C14 2 32 6 38 22q-4 3-8 1q0 7-8 4q-2 7-10 3C5 27 2 20 2 10Z') + path('f-foam', 'M10 13q12 0 20 8q-11-3-20-8ZM9 20q8 1 13 6q-8-1-13-6Z'),
  },
  tail: {
    curl: path('f-ink', 'M2 39C22 40 38 31 37 17C36 4 21 0 13 7C5 14 9 28 20 28C29 28 33 17 26 12C21 9 15 13 17 19L22 18C21 15 26 16 26 19C25 23 19 24 16 21C11 17 14 9 21 8C28 7 32 12 31 18C30 28 17 33 2 32Z'),
    fluff: path('f-ink', 'M2 36l14-14l4 5L6 40Z') + dots('f-ink', [[17, 14, 9], [28, 13, 8], [31, 23, 8], [22, 27, 9], [23, 19, 9]]),
    dino: path('f-ink', 'M2 4C8 20 20 25 39 24V37C18 40 4 29 2 4ZM8 15l9-9v15ZM18 22l9-11l2 14ZM29 25l8-10l2 10Z'),
  },
  pattern: {
    spots: disc(dots('f-ink', [[13, 13, 4], [27, 16, 4.5], [17, 27, 4.5], [29, 29, 2.5]])),
    stripes: disc(path('f-ink', 'M9 8l6-3q2 16-3 30l-6-5q5-10 3-22ZM19 5h6q3 15-2 31h-6q5-15 2-31ZM29 7l5 5q1 11-4 19l-3 2q4-13 2-26Z')),
    patch: disc(path('f-ink', 'M7 16q8-12 19-7q4 14-8 16q-12 2-11-9Z')),
  },
};
const SLASH = path('f-foam', 'M2 33L33 2L38 7L7 38Z') + path('f-ink', 'M3 35L35 3L37 5L5 37Z');
export const glyph = ({ trait, value, not }) => art(GLYPHS[trait][value] + (not ? SLASH : ''), '0 0 40 40');

const chip = clue => h('span', { class: `sk-chip${clue.not ? ' sk-not' : ''}` },
  draw(glyph(clue), 'sk-glyph'), h('span', { class: 'sk-word' }, clueWords(clue)));
const critter = (c, mood) => creatureArt(c, { mood, live: false });

export default {
  id: 'seek',
  title: "Who's Hiding?",
  place: 'The Hiding Spots',
  skill: 'Practises careful looking, then keeping several clues in mind and ruling friends out.',
  tip: 'Hide a toy and give one clue at a time about where it is or what it looks like.',
  top: 10,
  family: 'wild',
  close: 'Every friend was found.',
  ask: 'Can you describe someone at home without saying their name?',
  art: bush,
  scene: bush,

  make(level, rng) {
    return unlike(rng, 'seek', () => compose(step(level), rng));
  },

  verify({ world, friends, target, clues }, level) {
    const at = step(level);
    const fail = why => { throw new Error(`seek: ${why}`); };
    if (!WORLDS.includes(world)) fail('unknown world');
    if (!Array.isArray(friends) || friends.length < COUNT[at][0] || friends.length > COUNT[at][1]) fail('wrong number of friends');
    if (friends.some(f => BODY_TRAITS.some(k => PARTS[k][f[k]] === undefined))) fail('unknown part');
    if (new Set(friends.map(creatureKey)).size !== friends.length || new Set(friends.map(creatureName)).size !== friends.length) fail('two friends alike');
    if (!Number.isInteger(target) || !friends[target]) fail('no such target');
    if (friends.some((a, i) => friends.slice(i + 1).some(b => differ(a, b) < (at === 2 ? 2 : 1)))) fail('friends too alike');
    if (!Array.isArray(clues) || clues.length < CLUES[at][0] || clues.length > CLUES[at][1]) fail('wrong number of clues');
    if (at <= 1 && ['body', 'colour'].some(k => new Set(friends.map(f => f[k])).size !== friends.length)) fail('body or colour repeats');
    if (at <= 2) return true;
    if (clues.some(c => !CLUE_TRAITS.includes(c.trait) || !PHRASES[c.trait][c.value] || typeof c.not !== 'boolean')) fail('unknown clue');
    if (new Set(clues.map(c => c.trait)).size !== clues.length) fail('a trait is asked twice');
    const nots = clues.filter(c => c.not).length;
    if (nots < NOTS(at)[0] || nots > NOTS(at)[1]) fail('wrong number of "no" clues');
    const found = friends.flatMap((f, i) => fitsAll(f, clues) ? [i] : []);
    if (found.length !== 1 || found[0] !== target) fail('the clues do not point at one friend');
    if (at <= 4 && friends.some((f, i) => i !== target && traits(f)[clues[0].trait] !== 'none')) fail('the feature shows twice');
    if (at >= 5 && clues.some(c => friends.filter(f => fitsClue(f, c)).length < 2
      || friends.filter(f => fitsAll(f, clues.filter(other => other !== c))).length < 2)) fail('a clue is not needed');
    return true;
  },

  mount(ctx, { world, friends, target, clues }) {
    const { scope, audio } = ctx;
    let ready = false, done = false, waiting = false;
    const ask = askFor(clues);
    const wanted = friends[target];

    const chips = clues.map(chip);
    const card = button(scope, { class: `sk-card${clues.length ? ' sk-clues' : ''}`, 'aria-label': clues.length ? ask : `Find this friend: ${describe(wanted)}` },
      () => { audio.tap(); ctx.tell(ask); },
      clues.length ? chips : draw(art(critter(wanted, 'curious'), '0 0 100 100'), 'sk-wanted'));

    const buttons = friends.map((c, i) => button(scope, { class: 'sk-friend', 'aria-label': describe(c) }, el => choose(i, el),
      draw(art(HIDES[world].back, '0 0 100 116'), 'sk-hide'),
      h('span', { class: 'sk-peep', style: { '--wait': `${Math.floor(i / 3) * 300 + (i % 3) * 120}ms` } },
        draw(art(`<g class="sk-before">${critter(c, 'curious')}</g><g class="sk-after">${critter(c, 'happy')}</g>`, '0 0 100 100'), 'sk-body')),
      draw(art(HIDES[world].front, '0 0 100 116'), 'sk-hide sk-front'),
      draw(art(SPARKS, '0 0 100 100'), 'sk-spark')));

    const list = h('div', { class: 'sk-list' }, buttons);
    const box = h('div', { class: 'sk-box' }, list);
    const field = h('div', { class: 'sk-field' },
      draw(art(SCENES[world], '0 0 400 300', ' preserveAspectRatio="xMidYMid slice"'), 'sk-world'), box);
    const root = h('div', { class: `g g-seek sk-${world}` }, h('div', { class: 'sk-lay' }, card, field));
    ctx.stage.append(root);

    // Now and then the child's own friend dozes in the scenery, where there is room to spare.
    const guest = ctx.creature && ctx.rng() < 0.5 && !friends.some(c => creatureKey(c) === creatureKey(ctx.creature))
      ? draw(art(critter(ctx.creature, 'sleepy'), '0 0 100 100'), 'sk-guest') : null;
    if (guest) field.append(guest);
    fit(scope, box, {
      n: friends.length, ratio: 1.16, gap: 6, max: 240,
      onSize: () => {
        if (!guest) return;
        const spare = (box.clientHeight - list.offsetHeight) / 2;
        guest.hidden = spare < 48;
        guest.style.setProperty('--guest', `${Math.min(80, Math.floor(spare))}px`);
      },
    });

    const teach = ctx.first && clues.length
      ? `${clues.length > 1 ? 'Use every clue.' : 'Use the clue.'}${clues.some(c => c.not) ? ' Crossed means no.' : ''}` : '';
    const askNow = () => {
      if (!waiting || done) return;
      waiting = false;
      ctx.tell(ask);
    };
    if (teach && teach.length + ask.length >= 60) {
      waiting = true;
      ctx.tell(teach);
      scope.on(root, 'click', askNow, true);
      heard(scope, 1800).then(askNow);
    } else ctx.tell(teach ? `${teach} ${ask}` : ask);
    if (teach) chips.forEach((el, i) => scope.after(i * 350, () => nudge(scope, el, 'point', 1100)));

    buttons.forEach((b, i) => scope.after(Math.floor(i / 3) * 300 + (i % 3) * 70, () => audio.note(i, 0.3)));
    scope.after(600, () => { ready = true; });
    hints(ctx, () => ({
      target: done ? null : buttons[target], gesture: card,
      others: buttons.filter((b, i) => i !== target),
      say: 'Here is your friend.',
    }));

    function choose(i, el) {
      if (done || !ready) return ctx.busy(el);
      audio.tap();
      if (i !== target) {
        ctx.slip(el);
        ctx.tell(`Hello, I am ${creatureName(friends[i])}.${ctx.baby ? ' Find this friend.' : ''}`);
        return;
      }
      done = true;
      ctx.guide(null);
      unhint(buttons);
      el.classList.add('sk-found');
      ctx.tell(`Hello! You found me, ${creatureName(wanted)}.`);
      ctx.good(el);
      heard(scope, 900).then(() => ctx.win(el));
    }
  },
};
