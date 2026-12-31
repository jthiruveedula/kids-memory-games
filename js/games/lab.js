// Field Lab. Skill: sort living things by what can be seen, and use the sorting to answer questions.
// Core loop: read a field-notebook page, tap the one answer the drawings support, and hear why.
// Ramp: 1-4 join a group (signs, then none, then three groups); 5 who breaks the rule; 6 what splits two groups;
// 7-8 follow a yes/no key; 9 a two-part rule; 10 complete the key; 11 family tree; 12-16 harder mixes.
// Every answer is found again in verify() by trying all of them, so only one can ever be right.
import { h, draw, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { PARTS, newCreature, creatureKey, creatureArt } from '../creature.js';
import { hints, unhint, heard, unlike } from './basket.js';
import { glyph } from './seek.js';

// Each feature is one yes/no question about one drawn part. `g` is its little ink drawing.
export const FEATURES = {
  wings: { part: 'wings', is: i => i > 0, word: 'wings', g: ['wings', 'bird'] },
  legs: { part: 'legs', is: i => i > 0, word: 'legs', g: ['legs', 'two'] },
  tail: { part: 'tail', is: i => i > 0, word: 'a tail', g: ['tail', 'curl'] },
  spots: { part: 'pattern', is: i => i === 1, word: 'spots', g: ['pattern', 'spots'] },
  stripes: { part: 'pattern', is: i => i === 2, word: 'stripes', g: ['pattern', 'stripes'] },
  patch: { part: 'pattern', is: i => i === 3, word: 'a patch', g: ['pattern', 'patch'] },
  horns: { part: 'top', is: i => i === 4, word: 'horns', g: ['top', 'horns'] },
  ears: { part: 'top', is: i => i === 2, word: 'ears', g: ['top', 'ears'] },
  antennae: { part: 'top', is: i => i === 1, word: 'antennae', g: ['top', 'antennae'] },
  leaf: { part: 'top', is: i => i === 3, word: 'a leaf', g: ['top', 'leaf'] },
  oneEye: { part: 'eyes', is: i => i === 1, word: 'one eye', g: ['eyes', 'one'] },
  threeEyes: { part: 'eyes', is: i => i === 2, word: 'three eyes', g: ['eyes', 'three'] },
  stalks: { part: 'eyes', is: i => i === 3, word: 'eye stalks', g: ['eyes', 'stalks'] },
};
const NAMES = Object.keys(FEATURES);
const EASY = ['wings', 'legs', 'tail', 'horns'];
const PLAIN = [...EASY, 'spots', 'stripes', 'ears', 'antennae', 'leaf'];
// A tuft on top looks too much like a leaf when small, so no lab creature has one.
const TUFT = PARTS.top.indexOf('tuft');

export const has = (c, f) => FEATURES[f].is(c[FEATURES[f].part]);
const meets = (c, want) => Object.entries(want).every(([f, v]) => has(c, f) === v);

export const LEVELS = [
  null,
  { kind: 'place', groups: 2, sign: true, rounds: 2, pool: EASY },
  { kind: 'place', groups: 2, sign: true, rounds: 3, pool: PLAIN },
  { kind: 'place', groups: 2, sign: false, rounds: 3, pool: PLAIN },
  { kind: 'place', groups: 3, sign: false, rounds: 3, pool: PLAIN },
  { kind: 'breaker', size: 4, clauses: 1, rounds: 3, pool: PLAIN },
  { kind: 'split', options: 3, rounds: 2, pool: PLAIN },
  { kind: 'key', leaves: 3, rounds: 3, pool: PLAIN },
  { kind: 'key', leaves: 4, rounds: 3, pool: PLAIN },
  { kind: 'breaker', size: 6, clauses: 2, rounds: 2, pool: NAMES },
  { kind: 'gap', leaves: 3, options: 3, rounds: 2, pool: PLAIN },
  { kind: 'family', slots: 3, rounds: 1, pool: PLAIN },
  { kind: 'split', options: 4, rounds: 2, pool: NAMES },
  { kind: 'gap', leaves: 4, options: 4, rounds: 2, pool: PLAIN },
  { kind: 'family', slots: 4, rounds: 1, pool: PLAIN },
  { kind: 'key', leaves: 4, rounds: 3, pool: NAMES },
  { kind: 'family', slots: 4, rounds: 2, pool: NAMES },
];
export const specOf = level => LEVELS[Math.max(1, Math.min(16, Math.floor(level) || 1))];

/* ---- making creatures ---- */

// A creature whose drawn parts answer every question in `want` as asked, or null if no creature can.
function creature(rng, want) {
  const c = newCreature(rng);
  for (const part of Object.keys(PARTS)) {
    const allowed = PARTS[part].map((_, i) => i).filter(i => !(part === 'top' && i === TUFT)
      && Object.entries(want).every(([f, v]) => FEATURES[f].part !== part || FEATURES[f].is(i) === v));
    if (!allowed.length) return null;
    if (!allowed.includes(c[part])) c[part] = one(rng, allowed);
  }
  return c;
}
function several(rng, n, want, taken) {
  const out = [];
  for (let i = 0; i < 200 && out.length < n; i++) {
    const c = creature(rng, want);
    if (!c) return null;
    if (!taken.has(creatureKey(c))) { taken.add(creatureKey(c)); out.push(c); }
  }
  return out.length === n ? out : null;
}
// Features drawn on different parts, so any mix of yes and no can be drawn.
function distinct(rng, pool, n) {
  const out = [];
  for (const f of shuffle(rng, pool)) {
    if (out.length < n && out.every(o => FEATURES[o].part !== FEATURES[f].part)) out.push(f);
  }
  return out;
}

/* ---- finding every supported answer ---- */

// Every yes/no thing a child could sort by: the features, and also colour and body shape.
const TESTS = [
  ...NAMES.map(f => ({ f, on: c => has(c, f) })),
  ...['colour', 'body'].flatMap(part => Array.from({ length: part === 'colour' ? 6 : PARTS.body.length }, (_, i) => ({ f: `${part}:${i}`, on: c => c[part] === i }))),
];
// The tests that are one way for all of group g and the other way for every other member.
function marks(groups, g) {
  const rest = groups.flatMap((x, i) => i === g ? [] : x.members);
  return TESTS.flatMap(t => [true, false].filter(v => groups[g].members.every(c => t.on(c) === v) && rest.every(c => t.on(c) !== v))
    .map(v => ({ on: c => t.on(c) === v, f: t.f, yes: v })));
}
export const splits = (groups, f) => [true, false].some(v => groups[0].members.every(c => has(c, f) === v) && groups[1].members.every(c => has(c, f) !== v));

export function leaves(node, path = {}, out = []) {
  if (node.leaf !== undefined) out[node.leaf] = path;
  else {
    leaves(node.yes, { ...path, [node.f]: true }, out);
    leaves(node.no, { ...path, [node.f]: false }, out);
  }
  return out;
}
const questions = node => node.leaf !== undefined ? [] : [node.f, ...questions(node.yes), ...questions(node.no)];
const swap = (node, at, f) => at === 'root' ? { ...node, f } : { ...node, [at]: { ...node[at], f } };

export const treeFeatures = r => r.branches.flat();
// The tree features a creature in slot s must have: its branch, and its own if it sits further up.
export const slotPath = (r, s) => r.branches[Math.floor(s / 2)].slice(0, s % 2 + 1);
const fitsSlot = (r, c, s) => treeFeatures(r).every(f => has(c, f) === slotPath(r, s).includes(f));
const orders = list => list.length < 2 ? [list] : list.flatMap((x, i) => orders(list.filter((_, j) => j !== i)).map(o => [x, ...o]));

export function solve(kind, r) {
  if (kind === 'place') {
    const all = r.groups.map((g, i) => g.sign ? null : marks(r.groups, i));
    return r.groups.flatMap((g, i) => {
      if (g.sign) return has(r.who, g.sign) ? [i] : [];
      // The newcomer must pass every mark of its group and none of any other group's.
      const mine = all[i].length && all[i].every(m => m.on(r.who));
      return mine && all.every((list, j) => j === i || !list.some(m => m.on(r.who))) ? [i] : [];
    });
  }
  if (kind === 'breaker') return r.members.flatMap((c, i) => r.claim.every(x => has(c, x.f) !== x.not) ? [] : [i]);
  if (kind === 'split') return r.options.flatMap((f, i) => splits(r.groups, f) ? [i] : []);
  if (kind === 'key') return leaves(r.tree).flatMap((path, i) => meets(r.who, path) ? [i] : []);
  if (kind === 'gap') {
    return r.options.flatMap((f, i) => {
      const paths = leaves(swap(r.tree, r.blank, f));
      return r.examples.every((list, leaf) => list.every(c => meets(c, paths[leaf]))) ? [i] : [];
    });
  }
  // family: every way of seating the creatures that fits the tree
  return orders(r.creatures.map((_, i) => i)).filter(o => o.slice(0, r.slots).every((c, s) => fitsSlot(r, r.creatures[c], s)));
}

/* ---- composing ---- */

const BUILD = {
  place(spec, rng, taken) {
    const feats = distinct(rng, spec.pool, spec.groups);
    const want = g => Object.fromEntries(feats.map((f, i) => [f, i === g]));
    const groups = feats.map((f, g) => ({ sign: spec.sign ? f : null, feature: f, members: several(rng, 3, want(g), taken) }));
    if (groups.some(g => !g.members)) return null;
    const answer = int(rng, 0, spec.groups - 1);
    const who = several(rng, 1, want(answer), taken)?.[0];
    return who && { groups, who, answer };
  },
  breaker(spec, rng, taken) {
    const feats = distinct(rng, spec.pool, spec.clauses);
    const claim = feats.map((f, i) => ({ f, not: i > 0 }));
    const want = Object.fromEntries(claim.map(x => [x.f, !x.not]));
    const members = several(rng, spec.size - 1, want, taken);
    const broken = one(rng, claim);
    const odd = members && several(rng, 1, { ...want, [broken.f]: broken.not }, taken)?.[0];
    if (!odd) return null;
    const answer = int(rng, 0, spec.size - 1);
    members.splice(answer, 0, odd);
    return { claim, members, answer };
  },
  split(spec, rng, taken) {
    const picks = distinct(rng, spec.pool, spec.options);
    const [real, ...others] = picks;
    if (others.length < spec.options - 1) return null;
    const groups = [true, false].map(v => ({ members: several(rng, 3, { [real]: v }, taken) }));
    if (groups.some(g => !g.members)) return null;
    // Each wrong choice is seen on both sides, so it looks worth checking.
    const mixed = f => groups.every(g => g.members.some(c => has(c, f)));
    if (!others.every(mixed)) return null;
    const options = shuffle(rng, picks);
    return { groups, options, answer: options.indexOf(real) };
  },
  key(spec, rng, taken) {
    const { tree } = growKey(spec, rng);
    const answer = int(rng, 0, spec.leaves - 1);
    const who = several(rng, 1, leaves(tree)[answer], taken)?.[0];
    return who && { tree, who, answer };
  },
  gap(spec, rng, taken) {
    const { tree, spare } = growKey(spec, rng);
    const blank = one(rng, ['root', 'yes', 'no'].filter(at => at === 'root' || tree[at].leaf === undefined));
    const real = blank === 'root' ? tree.f : tree[blank].f;
    const examples = leaves(tree).map(path => several(rng, spec.leaves === 4 ? 1 : 2, path, taken));
    const wrong = shuffle(rng, spare).slice(0, spec.options - 1);
    if (examples.some(e => !e) || wrong.length < spec.options - 1) return null;
    const options = shuffle(rng, [real, ...wrong]);
    return { tree, blank, examples, options, answer: options.indexOf(real) };
  },
  family(spec, rng, taken) {
    const [a, b, c, d] = distinct(rng, spec.pool, 4);
    if (!d) return null;
    const branches = [[a, b], spec.slots === 4 ? [c, d] : [c]];
    const r = { branches, slots: spec.slots };
    const seated = Array.from({ length: spec.slots }, (_, s) => several(rng, 1,
      Object.fromEntries(treeFeatures(r).map(f => [f, slotPath(r, s).includes(f)])), taken)?.[0]);
    if (seated.some(x => !x)) return null;
    const creatures = shuffle(rng, seated);
    return { ...r, creatures, answer: seated.map(x => creatures.indexOf(x)) };
  },
};
function growKey(spec, rng) {
  // Up to three questions on different parts, and spares for wrong choices.
  const asked = distinct(rng, spec.pool, spec.leaves - 1);
  const spare = spec.pool.filter(f => !asked.includes(f));
  const [a, b, c] = asked;
  const fork = (f, i) => ({ f, yes: { leaf: i }, no: { leaf: i + 1 } });
  let tree;
  if (spec.leaves === 4) tree = { f: a, yes: fork(b, 0), no: fork(c, 2) };
  else tree = rng() < 0.5 ? { f: a, yes: fork(b, 0), no: { leaf: 2 } } : { f: a, yes: { leaf: 0 }, no: fork(b, 1) };
  return { tree, spare };
}

const unique = (kind, r) => {
  const found = solve(kind, r);
  if (found.length !== 1) return false;
  if (JSON.stringify(found[0]) !== JSON.stringify(r.answer)) return false;
  // Nothing else on show may split the two groups as well as the answer does.
  if (kind === 'split') return NAMES.filter(f => splits(r.groups, f)).length === 1;
  return true;
};

function round(spec, rng) {
  for (let i = 0; i < 600; i++) {
    const r = BUILD[spec.kind](spec, rng, new Set());
    if (r && unique(spec.kind, r)) return r;
  }
  throw new Error(`lab: no fair ${spec.kind} page`);
}

// Groups and keys stay on the page while several newcomers arrive; other kinds draw a new page each time.
function compose(level, rng) {
  const spec = specOf(level);
  if (spec.kind === 'place' || spec.kind === 'key') {
    for (let i = 0; i < 50; i++) {
      const first = round(spec, rng), rounds = [first];
      const taken = new Set([first.who, ...(first.groups ?? []).flatMap(g => g.members)].map(creatureKey));
      let last = first.answer;
      for (let t = 0; t < 600 && rounds.length < spec.rounds; t++) {
        const answer = int(rng, 0, (first.groups?.length ?? spec.leaves) - 1);
        if (answer === last) continue;
        const want = first.tree ? leaves(first.tree)[answer]
          : Object.fromEntries(first.groups.map((g, j) => [g.feature, j === answer]));
        const who = creature(rng, want);
        const next = who && { ...first, who, answer };
        if (next && !taken.has(creatureKey(who)) && unique(spec.kind, next)) {
          taken.add(creatureKey(who));
          rounds.push(next);
          last = answer;
        }
      }
      if (rounds.length === spec.rounds) return { kind: spec.kind, rounds };
    }
    throw new Error('lab: no newcomers');
  }
  return { kind: spec.kind, rounds: Array.from({ length: spec.rounds }, () => round(spec, rng)) };
}

/* ---- drawing ---- */

const LETTERS = ['A', 'B', 'C', 'D'];
export const describe = c => {
  const seen = NAMES.filter(f => has(c, f)).map(f => FEATURES[f].word);
  return `a creature with ${seen.length ? seen.join(', ') : 'no extra parts'}`;
};
const picture = (c, { live = false, mood = 'happy', cls = 'lab-critter' } = {}) =>
  h('span', { class: cls }, draw(`<svg viewBox="0 0 100 100" aria-hidden="true">${creatureArt(c, { mood, live })}</svg>`));
const feature = (f, not = false) => h('span', { class: 'lab-feature' },
  draw(glyph({ trait: FEATURES[f].g[0], value: FEATURES[f].g[1], not }), 'lab-glyph'),
  h('span', { class: 'lab-word' }, not ? `no ${FEATURES[f].word.replace(/^a /, '')}` : FEATURES[f].word));
const tab = i => h('span', { class: 'lab-tab' }, LETTERS[i]);
const TICK = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="f-foam s-ink" cx="20" cy="20" r="17" stroke-width="3"/><path class="s-moss" d="M11 21l6 7l13-15" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const tick = () => draw(TICK, 'lab-tick');
const seen = list => list.map(describe).join('; ');

/* ---- one page of each kind ---- */
// Each page returns { nodes, choices, say, after(i, el), hint() }; `choices` are the tappable answers.

const PAGES = {
  place(r, pick) {
    const cards = r.groups.map((g, i) => pick(i, {
      class: `lab-card lab-group${g.sign ? '' : ' lab-row'}`,
      'aria-label': `Group ${LETTERS[i]}${g.sign ? `, everyone has ${FEATURES[g.sign].word}` : ''}. ${seen(g.members)}.`,
    }, h('span', { class: 'lab-head' }, tab(i), g.sign && feature(g.sign)),
      h('span', { class: 'lab-members' }, g.members.map(c => picture(c)), h('span', { class: 'lab-seat' }))));
    const guest = h('div', { class: 'lab-guest', role: 'img', 'aria-label': `New friend: ${describe(r.who)}.` },
      h('span', { class: 'lab-note' }, 'New'), picture(r.who, { live: true, mood: 'curious' }));
    const name = FEATURES[r.groups[r.answer].feature];
    return {
      cls: `lab-place lab-n${r.groups.length}`,
      nodes: [guest, h('div', { class: 'lab-groups' }, cards)],
      choices: cards,
      look: guest,
      say: r.groups[0].sign ? 'Which group does the new friend join?' : 'What does each group share? Tap where the new friend fits.',
      done: `Yes! Everyone in group ${LETTERS[r.answer]} has ${name.word}.`,
      land: el => {
        el.querySelector('.lab-seat').append(picture(r.who));
        guest.classList.add('lab-gone');
      },
      help: { say: `Look for ${name.word}.` },
    };
  },

  breaker(r, pick) {
    const rule = r.claim.map(x => feature(x.f, x.not));
    const words = r.claim.map(x => x.not ? `no ${FEATURES[x.f].word.replace(/^a /, '')}` : FEATURES[x.f].word).join(' and ');
    const friends = r.members.map((c, i) => pick(i, { class: 'lab-card lab-specimen', 'aria-label': `${describe(c)}.` }, picture(c)));
    const note = h('div', { class: 'lab-rule', role: 'note', 'aria-label': `The note says: all of these have ${words}.` },
      h('span', { class: 'lab-note' }, 'All have'), rule);
    return {
      cls: `lab-breaker lab-n${r.members.length}`,
      nodes: [note, h('div', { class: 'lab-grid' }, friends)],
      choices: friends,
      look: note,
      say: 'One friend breaks the note. Tap that one.',
      done: 'Found it! The note was wrong about that one.',
      help: { say: `Check each one for ${words}.` },
    };
  },

  split(r, pick) {
    const pages = r.groups.map((g, i) => h('div', { class: 'lab-card lab-group', role: 'group', 'aria-label': `Group ${LETTERS[i]}: ${seen(g.members)}.` },
      h('span', { class: 'lab-head' }, tab(i)), h('span', { class: 'lab-members' }, g.members.map(c => picture(c)))));
    const options = r.options.map((f, i) => pick(i, { class: 'lab-card lab-option', 'aria-label': FEATURES[f].word }, feature(f)));
    const word = FEATURES[r.options[r.answer]].word;
    const both = h('div', { class: 'lab-groups' }, pages);
    return {
      cls: `lab-split lab-n${options.length}`,
      nodes: [both, h('div', { class: 'lab-options' }, options)],
      look: both,
      choices: options,
      say: 'What does one whole group have, and not the other?',
      done: `Yes! ${word[0].toUpperCase()}${word.slice(1)} splits the two groups.`,
      help: { say: `Look for ${word}.` },
    };
  },

  key(r, pick) {
    const ends = leaves(r.tree).map((_, i) => pick(i, { class: 'lab-card lab-leaf', 'aria-label': `Nest ${LETTERS[i]}` }, tab(i), h('span', { class: 'lab-seat' })));
    const guest = h('div', { class: 'lab-guest', role: 'img', 'aria-label': `New friend: ${describe(r.who)}.` },
      h('span', { class: 'lab-note' }, 'New'), picture(r.who, { live: true, mood: 'curious' }));
    const path = Object.entries(leaves(r.tree)[r.answer]).map(([f, v]) => `${v ? 'yes' : 'no'} to ${FEATURES[f].word}`);
    return {
      cls: 'lab-key',
      nodes: [guest, branch(r.tree, ends, null)],
      choices: ends,
      look: guest,
      say: 'Follow yes and no. Which nest is it?',
      done: `Yes! Nest ${LETTERS[r.answer]}: ${path.join(', ')}.`,
      land: el => {
        el.querySelector('.lab-seat').append(picture(r.who));
        guest.classList.add('lab-gone');
      },
      help: { say: `Start at the top. ${FEATURES[r.tree.f].word}?` },
    };
  },

  gap(r, pick) {
    const ends = r.examples.map((list, i) => h('div', { class: 'lab-card lab-leaf', role: 'group', 'aria-label': `Nest ${LETTERS[i]} holds ${seen(list)}.` },
      h('span', { class: 'lab-pair' }, list.map(c => picture(c)))));
    const options = r.options.map((f, i) => pick(i, { class: 'lab-card lab-option', 'aria-label': `${FEATURES[f].word}?` }, feature(f)));
    const chart = branch(r.tree, ends, r.blank);
    const word = FEATURES[r.options[r.answer]].word;
    return {
      cls: `lab-gap lab-n${options.length}`,
      nodes: [chart, h('div', { class: 'lab-options' }, options)],
      choices: options,
      look: chart.querySelector('.lab-blank'),
      say: 'One question is missing. Which one fits?',
      done: `Yes! Asking about ${word} sorts every one.`,
      land: () => chart.querySelector('.lab-blank')?.replaceChildren(feature(r.options[r.answer])),
      help: { say: `Try asking about ${word}.` },
    };
  },
};

// One forking question of a key, with its two answers below it.
function branch(node, ends, blank, at = 'root') {
  if (node.leaf !== undefined) return ends[node.leaf];
  const gap = blank === at;
  const side = (word, child, name) => h('div', { class: `lab-side lab-${name}` },
    h('span', { class: 'lab-yn' }, word), branch(child, ends, blank, name));
  return h('div', { class: 'lab-fork' },
    h('div', { class: `lab-ask${gap ? ' lab-blank' : ''}`, role: 'note', 'aria-label': gap ? 'Missing question' : `Question: ${FEATURES[node.f].word}?` },
      gap ? h('span', { class: 'lab-what' }, '?') : feature(node.f)),
    h('div', { class: 'lab-sides' }, side('Yes', node.yes, 'yes'), side('No', node.no, 'no')));
}

// The family tree is filled one seat at a time, from the trunk outwards.
function familyPage(r, pick) {
  const seats = Array.from({ length: r.slots }, (_, s) => h('div', { class: 'lab-seatbox', role: 'group' }, h('span', { class: 'lab-what' }, '?')));
  const columns = r.branches.map((list, b) => h('div', { class: 'lab-limb' }, list.flatMap((f, k) => {
    const s = b * 2 + k;
    seats[s].setAttribute('aria-label', `Empty seat with ${slotPath(r, s).map(x => FEATURES[x].word).join(' and ')}`);
    return [h('span', { class: 'lab-gain' }, h('span', { class: 'lab-plus' }, '+'), feature(f)), seats[s]];
  })));
  const tray = r.creatures.map((c, i) => pick(i, { class: 'lab-card lab-specimen', 'aria-label': `${describe(c)}.` }, picture(c)));
  return {
    cls: `lab-family lab-n${r.slots}`,
    nodes: [h('div', { class: 'lab-tree' }, h('span', { class: 'lab-root' }, 'First one'), h('div', { class: 'lab-limbs' }, columns)), h('div', { class: 'lab-options' }, tray)],
    choices: tray,
    seats,
  };
}

// The map picture: a lens held over a many-legged little find.
const LENS = '<ellipse class="f-leaf s-ink" cx="44" cy="52" rx="24" ry="22" stroke-width="3"/>'
  + '<circle class="f-foam" cx="36" cy="46" r="7"/><circle class="f-foam" cx="52" cy="46" r="7"/><circle class="f-ink" cx="37" cy="47" r="3.5"/><circle class="f-ink" cx="53" cy="47" r="3.5"/>'
  + '<path class="s-ink" d="M34 72l-4 14M54 72l4 14M36 30l-7-14M52 30l7-14" fill="none" stroke-width="5" stroke-linecap="round"/>'
  + '<circle class="s-navy" cx="52" cy="54" r="34" fill="none" stroke-width="7"/><path class="s-wood" d="M76 79l17 17" fill="none" stroke-width="12" stroke-linecap="round"/>';
const lens = () => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${LENS}</svg>`;

export default {
  id: 'lab',
  title: 'Field Lab',
  place: 'The Field Lab',
  skill: 'Practises sorting by what can be seen, following a yes or no key, and checking an idea against the evidence.',
  tip: 'Sort socks or leaves together, then ask your child what rule the piles follow.',
  top: 16,
  family: 'wild',
  paper: 'maths',
  close: 'Your field notes are complete.',
  art: lens,
  scene: lens,
  ask: 'How would you sort the shoes at home so someone else could follow your rule?',

  make(level, rng) {
    return unlike(rng, 'lab', () => compose(level, rng));
  },

  verify(puzzle, level) {
    const spec = specOf(level);
    const fail = why => { throw new Error(`lab: ${why}`); };
    if (puzzle?.kind !== spec.kind) fail('wrong kind');
    if (!Array.isArray(puzzle.rounds) || puzzle.rounds.length !== spec.rounds) fail('wrong number of pages');
    for (const r of puzzle.rounds) {
      const creatures = spec.kind === 'place' ? [...r.groups.flatMap(g => g.members), r.who]
        : spec.kind === 'breaker' ? r.members : spec.kind === 'split' ? r.groups.flatMap(g => g.members)
          : spec.kind === 'key' ? [r.who] : spec.kind === 'gap' ? r.examples.flat() : r.creatures;
      if (creatures.some(c => !c || Object.keys(PARTS).some(k => PARTS[k][c[k]] === undefined) || c.top === TUFT)) fail('unknown part');
      if (new Set(creatures.map(creatureKey)).size !== creatures.length) fail('two creatures alike');
      if (spec.kind === 'place' && (r.groups.length !== spec.groups || r.groups.some(g => g.members.length !== 3 || !!g.sign !== spec.sign
        || (g.sign && !g.members.every(c => has(c, g.sign)))))) fail('bad groups');
      if (spec.kind === 'breaker' && (r.members.length !== spec.size || r.claim.length !== spec.clauses)) fail('bad note');
      if (spec.kind === 'split' && (r.options.length !== spec.options || new Set(r.options).size !== spec.options || r.groups.length !== 2)) fail('bad choices');
      if ((spec.kind === 'key' || spec.kind === 'gap') && (leaves(r.tree).length !== spec.leaves || new Set(questions(r.tree)).size !== spec.leaves - 1)) fail('bad key');
      if (spec.kind === 'gap' && (r.options.length !== spec.options || new Set(r.options).size !== spec.options
        || r.options.some(f => f !== r.options[r.answer] && questions(r.tree).includes(f)))) fail('bad choices');
      if (spec.kind === 'family' && (r.slots !== spec.slots || r.creatures.length !== spec.slots || new Set(treeFeatures(r)).size !== spec.slots)) fail('bad tree');
      if (!unique(spec.kind, r)) fail('not exactly one answer');
    }
    return true;
  },

  mount(ctx, puzzle) {
    const { scope, audio } = ctx;
    const root = h('div', { class: 'g g-lab' });
    const paper = h('div', { class: 'lab-paper' });
    root.append(paper);
    ctx.stage.append(root);

    let index = 0, page = null, now = null, locked = false, listeners = null;

    function show() {
      listeners?.dispose();
      listeners = scope.child();
      const r = puzzle.rounds[index];
      const pick = (i, attrs, ...kids) => button(listeners, attrs, el => choose(i, el), ...kids);
      page = puzzle.kind === 'family' ? familyPage(r, pick) : PAGES[puzzle.kind](r, pick);
      paper.className = `lab-paper ${page.cls}`;
      paper.replaceChildren(...page.nodes);
      locked = false;
      if (puzzle.kind === 'family') { page.step = 0; seat(); }
      else {
        now = { answer: r.answer, say: page.help.say };
        ctx.tell(page.say);
      }
    }

    function seat() {
      const r = puzzle.rounds[index], s = page.step, box = page.seats[s];
      for (const el of page.seats) el.classList.remove('lab-next');
      box.classList.add('lab-next');
      const words = slotPath(r, s).map(f => FEATURES[f].word);
      now = { answer: r.answer[s], say: `The next one has ${words.join(' and ')}.` };
      ctx.tell(s % 2 ? 'Up the branch: keep the old part, add one.' : 'Who fits the glowing seat in the family?');
    }

    async function choose(i, el) {
      if (locked) return ctx.busy?.(el);
      if (el.disabled) return;
      if (i !== now.answer) return ctx.slip(el);
      unhint(page.choices);
      ctx.good(el);
      audio.note(index + (page.step ?? 0), 0.25);
      if (puzzle.kind === 'family') {
        const r = puzzle.rounds[index];
        page.seats[page.step].replaceChildren(picture(r.creatures[i]));
        page.seats[page.step].setAttribute('aria-label', `Filled: ${describe(r.creatures[i])}`);
        el.disabled = true;
        el.classList.add('lab-used');
        if (++page.step < r.slots) return seat();
        page.seats.at(-1).classList.remove('lab-next');
        ctx.tell('The whole family tree fits!');
      } else {
        el.append(tick());
        el.classList.add('lab-right');
        page.land?.(el);
        ctx.tell(page.done);
      }
      locked = true;
      await heard(scope, 1100);
      if (++index < puzzle.rounds.length) return show();
      ctx.win(el);
    }

    hints(ctx, () => ({
      target: page.choices[now.answer],
      gesture: puzzle.kind === 'family' ? page.seats[page.step] : page.look,
      others: page.choices.filter((c, i) => i !== now.answer && !c.disabled),
      say: now.say,
    }));
    show();
  },
};
