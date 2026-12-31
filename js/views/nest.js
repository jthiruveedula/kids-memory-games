// My Creature: an egg, a straw nest and the friends this child has hatched. Nothing here is ever lost:
// there is no way to delete a friend, and a full nest simply stops offering eggs.
import { COLOUR_WORDS, COLOURS, MOODS, PARTS, cleanCreature, creatureKey, creatureName, creatureSvg, frame, newCreature, stageFor, traits, wearsAccent } from '../creature.js';
import { button, draw, h, hold } from '../engine/dom.js';
import { isBaby, score } from '../engine/keeper.js';
import { seeded } from '../engine/random.js';

const ROOM = 8;

const art = (box, inner, cls = '', fit = '') => `<svg class="art${cls && ` ${cls}`}" viewBox="${box}"${fit && ` preserveAspectRatio="${fit}"`} aria-hidden="true" focusable="false">${inner}</svg>`;
const icon = inner => art('0 0 100 100', inner);
const INK = 'stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';

export const eggSvg = () => art('0 0 100 100',
  '<path class="f-foam s-ink" d="M50 10C68 10 82 42 82 62C82 82 68 94 50 94C32 94 18 82 18 62C18 42 32 10 50 10Z" stroke-width="3.5"/>'
  + '<circle class="f-sun" cx="40" cy="40" r="7"/><circle class="f-pink" cx="65" cy="55" r="9"/><circle class="f-sea" cx="36" cy="72" r="8"/><circle class="f-leaf" cx="60" cy="80" r="5"/>', 'nest-egg-art');

const MEADOW = art('0 0 200 150',
  '<rect x="-100" y="-100" width="400" height="300" class="f-sky"/>'
  + [[60, 46, 1], [132, 70, 0.7], [-20, 40, 0.8], [220, 56, 0.9]].map(([x, y, k]) => `<path class="f-foam" transform="translate(${x} ${y}) scale(${k})" d="M-18 8a8 8 0 0 1 3-15a11 11 0 0 1 20-4a9 9 0 0 1 12 9a6 6 0 0 1-2 10Z"/>`).join('')
  + '<path d="M-100 150V98Q20 62 90 92T300 80V150Z" class="f-leaf"/><path d="M-100 150V122Q60 98 130 118T300 112V150Z" class="f-moss"/>'
  + [[-40, 128, 'pink'], [10, 137, 'sun'], [26, 116, 'foam'], [48, 141, 'pink'], [156, 134, 'foam'], [178, 142, 'sun'], [190, 120, 'pink'], [240, 132, 'sun']]
    .map(([x, y, c]) => `<path class="s-leaf" d="M${x} ${y}v7" fill="none" stroke-width="2.5" stroke-linecap="round"/><circle class="f-${c} s-ink" cx="${x}" cy="${y}" r="4.5" stroke-width="1.5"/><circle class="f-wood" cx="${x}" cy="${y}" r="1.5"/>`).join(''), '', 'xMidYMax slice');
// The sun is a picture of its own, so no screen shape can cut it off.
const SUN = art('0 0 100 100', '<circle cx="50" cy="50" r="44" class="f-sun s-ink" stroke-width="5"/>');
// The nest comes in two halves, so a friend sits down inside it.
export const BOWL = art('0 0 100 100',
  '<ellipse cx="50" cy="83" rx="46" ry="13" class="f-wood s-ink" stroke-width="2.5"/><ellipse cx="50" cy="81" rx="36" ry="7" class="f-navy" fill-opacity="0.45"/>');
export const RIM = art('0 0 100 100',
  '<path class="f-sand s-ink" stroke-width="2.5" stroke-linejoin="round" d="M4 83Q8 90 24 91Q50 94 76 91Q92 90 96 83Q96 100 50 99Q4 100 4 83Z"/>'
  + '<path class="s-wood" fill="none" stroke-width="2" stroke-linecap="round" d="M12 90l14 5M30 96l16-3M50 93l14 4M68 96l16-6M22 95l8-3M58 97l10-4"/>');

const TABS = { body: 'Body', eyes: 'Eyes', top: 'On top', legs: 'Legs', wings: 'Wings', tail: 'Tail', pattern: 'Pattern', colour: 'Colour', accent: 'Second colour' };
const OFFERED = {
  little: ['colour', 'top', 'tail'],
  middle: ['colour', 'top', 'wings', 'tail'],
  big: Object.keys(TABS),
  teen: Object.keys(TABS),
};
const WORDS = {
  body: ['Round', 'Bean', 'Pear', 'Long', 'Puff', 'Drop'],
  eyes: ['Two eyes', 'One eye', 'Three eyes', 'Stalk eyes'],
  top: ['Nothing on top', 'Antennae', 'Ears', 'A leaf', 'Horns', 'A tuft'],
  legs: ['No legs', 'Two legs', 'Four legs', 'Six legs'],
  wings: ['No wings', 'Bug wings', 'Bird wings'],
  tail: ['No tail', 'Curly tail', 'Fluffy tail', 'Dino tail'],
  pattern: ['Plain', 'Spots', 'Stripes', 'A patch'],
};
const capital = w => w[0].toUpperCase() + w.slice(1);
const wordFor = (key, v) => (key === 'colour' || key === 'accent' ? capital(COLOUR_WORDS[v]) : WORDS[key][v]);

const ICONS = {
  body: c => `<path class="f-${c} s-ink" ${INK} d="M14 62C14 34 36 36 50 42C68 22 88 36 88 60C88 80 70 86 50 86C28 86 14 80 14 62Z"/>`,
  eyes: () => `<circle class="f-foam s-ink" ${INK} cx="32" cy="50" r="18"/><circle class="f-foam s-ink" ${INK} cx="70" cy="50" r="18"/><circle class="f-ink" cx="36" cy="52" r="8"/><circle class="f-ink" cx="74" cy="52" r="8"/>`,
  top: c => `<path class="s-ink" fill="none" ${INK} d="M38 70Q38 42 24 30M62 70Q62 42 76 30"/><circle class="f-${c} s-ink" ${INK} cx="24" cy="28" r="11"/><circle class="f-${c} s-ink" ${INK} cx="76" cy="28" r="11"/><path class="f-${c} s-ink" ${INK} d="M16 86Q50 52 84 86Z"/>`,
  legs: c => `<path class="f-${c} s-ink" ${INK} d="M24 18h20v54h14v16H24ZM58 18h18v54h14v16H58Z"/>`,
  wings: c => `<ellipse class="f-${c} s-ink" ${INK} cx="34" cy="50" rx="17" ry="34" transform="rotate(-32 34 50)"/><ellipse class="f-${c} s-ink" ${INK} cx="66" cy="50" rx="17" ry="34" transform="rotate(32 66 50)"/>`,
  tail: c => `<path class="s-ink" fill="none" stroke-width="24" stroke-linecap="round" d="M20 80C62 90 90 56 72 30C58 14 38 28 50 42"/><path class="s-${c}" fill="none" stroke-width="12" stroke-linecap="round" d="M20 80C62 90 90 56 72 30C58 14 38 28 50 42"/>`,
  pattern: (c, a) => `<circle class="f-${c} s-ink" ${INK} cx="50" cy="50" r="38"/><circle class="f-${a}" cx="36" cy="38" r="10"/><circle class="f-${a}" cx="66" cy="50" r="12"/><circle class="f-${a}" cx="42" cy="68" r="8"/>`,
  colour: c => `<circle class="f-${c} s-ink" ${INK} cx="50" cy="50" r="36"/>`,
  accent: (c, a) => `<circle class="f-${c} s-ink" ${INK} cx="40" cy="42" r="30"/><circle class="f-${a} s-ink" ${INK} cx="62" cy="62" r="24"/>`,
};

export function nest(view, scope, app) {
  const { store, audio } = app;
  const size = store.state.size;
  const baby = isBaby(size);
  const offered = OFFERED[size] ?? [];
  const notable = size === 'big' || size === 'teen';
  const stage = stageFor(score(store.state));
  const rng = seeded(app.seed ?? Math.floor(Math.random() * 2 ** 32));
  let friends = store.profile.nest;
  let mood = MOODS[0];
  let open = offered[0];
  let shown = 'parts';
  let hatching = false;

  view.classList.add('nest-view');
  app.title('My Creature');

  const status = h('p', { class: 'sr-only', role: 'status' });
  const announce = text => { status.textContent = text; };
  const hint = h('p', { class: baby ? 'sr-only' : 'nest-hint' });

  const pet = button(scope, { class: 'nest-pet' }, () => cheer());
  const first = button(scope, { class: 'nest-pet nest-first', 'aria-label': 'Hatch an egg' }, () => hatch(), draw(eggSvg()));
  // Press and hold at every age: the nest holds eight for good, so a passing tap must not fill it.
  const again = hold(scope, { class: 'nest-again', 'aria-label': 'Hatch again: press and hold' }, 800, () => hatch(), draw(eggSvg()));
  const spot = h('div', { class: 'nest-spot' }, draw(BOWL, 'nest-bowl'), pet, first, draw(RIM, 'nest-rim'));
  const field = h('div', { class: 'nest-stage' }, draw(MEADOW, 'nest-meadow'), draw(SUN, 'nest-sun'), h('div', { class: 'nest-row' }, spot, again), hint);

  const tabs = offered.map(key => button(scope, { class: 'nest-tab', 'aria-label': TABS[key], title: TABS[key] }, () => { audio.tap(); open = key; announce(TABS[key]); paintParts(); }));
  const tabRow = h('div', { class: `nest-tabs nest-tabs-${offered.length}`, role: 'group', 'aria-label': 'Parts' }, tabs);
  const choices = h('div', { class: 'nest-choices', role: 'group' });
  const parts = h('div', { class: 'nest-panel nest-parts' }, tabRow, choices);
  const flock = h('div', { class: 'nest-panel nest-friends', role: 'group', 'aria-label': 'Friends' });
  const notes = h('div', { class: 'nest-panel nest-notes' });
  const toggle = (which, label) => button(scope, { class: 'nest-toggle', 'aria-pressed': 'false' }, () => {
    audio.tap();
    shown = shown === which ? 'parts' : which;
    paintBench();
  }, label);
  const toggles = [
    ...(offered.length ? [['friends', toggle('friends', 'Friends')]] : []),
    ...(notable ? [['notes', toggle('notes', 'Field notes')]] : []),
  ];
  const bench = offered.length
    ? h('div', { class: 'nest-bench' }, h('div', { class: 'nest-toggles' }, toggles.map(t => t[1])), parts, flock, notable ? notes : null)
    : null;

  const header = h('header', { class: 'nest-top' },
    app.iconButton(scope, 'back', 'Home', () => app.go('#/')),
    h('h1', { class: baby ? 'sr-only' : 'nest-title', tabindex: '-1' }, 'My Creature'),
    app.soundButton(scope));
  view.append(h('div', { class: `nest-shop${bench ? '' : ' nest-simple'}` }, header, field, bench), status);

  function paintPet() {
    const [c] = friends;
    pet.hidden = !c;
    first.hidden = Boolean(c);
    again.hidden = !c || friends.length >= ROOM;
    hint.textContent = !c ? 'Tap the egg' : friends.length >= ROOM ? 'Your nest is full.' : '';
    if (!c) return;
    pet.replaceChildren(draw(creatureSvg(c, { mood, stage }), 'nest-critter'));
    pet.setAttribute('aria-label', `${creatureName(c)}, ${mood}. Tap for a new mood`);
  }

  function paintParts() {
    const [c] = friends;
    tabs.forEach((tab, i) => {
      const key = offered[i];
      tab.setAttribute('aria-pressed', String(key === open));
      tab.replaceChildren(draw(icon(ICONS[key](COLOURS[c.colour], COLOURS[c.accent]))));
    });
    // A second colour the same as the first would hide the pattern, so it is not offered.
    const values = open === 'colour' || open === 'accent'
      ? COLOURS.map((_, v) => v).filter(v => open === 'colour' || v !== c.colour)
      : PARTS[open].map((_, v) => v);
    // The buttons stay while the same part is open, so keyboard focus stays where it was.
    const made = `${open}:${values.length}`;
    if (choices.getAttribute('data-part') !== made) {
      choices.setAttribute('data-part', made);
      choices.setAttribute('aria-label', TABS[open]);
      const key = open;
      choices.replaceChildren(...values.map((_, k) => button(scope, { class: 'nest-choice' }, b => pick(key, Number(b.value)))));
    }
    [...choices.children].forEach((b, k) => {
      const v = values[k];
      b.value = String(v);
      b.setAttribute('aria-label', wordFor(open, v));
      b.setAttribute('aria-pressed', String(c[open] === v && (open !== 'accent' || wearsAccent(c))));
      const colours = open === 'colour' || open === 'accent', close = open === 'eyes' || open === 'top';
      const picture = draw(colours ? icon(ICONS.colour(COLOURS[v])) : creatureSvg({ ...c, [open]: v }, { stage: 2, crop: close ? open : undefined }));
      b.replaceChildren(picture);
      if (!colours && !close) frame(picture);
    });
  }

  function paintFriends() {
    while (flock.children.length < friends.length) {
      const i = flock.children.length;
      flock.append(button(scope, { class: 'nest-friend' }, () => swap(i)));
    }
    [...flock.children].forEach((b, i) => {
      const c = friends[i];
      const picture = draw(creatureSvg(c, { stage }));
      b.replaceChildren(picture);
      frame(picture);
      b.setAttribute('aria-label', i ? creatureName(c) : `${creatureName(c)}, your friend now`);
      if (i) b.removeAttribute('aria-current');
      else b.setAttribute('aria-current', 'true');
    });
  }

  function paintNotes() {
    const [c] = friends;
    const t = traits(c);
    const coat = t.pattern === 'plain' ? `${capital(t.colour)} all over`
      : t.pattern === 'patch' ? `${capital(t.colour)} with a ${t.accent} patch`
        : `${capital(t.colour)} with ${t.accent} ${t.pattern}`;
    notes.replaceChildren(h('h2', { class: 'nest-name' }, creatureName(c)), h('ul', { class: 'nest-facts' }, [
      coat, `${wordFor('body', c.body)} body`, wordFor('eyes', c.eyes), wordFor('legs', c.legs),
      wordFor('wings', c.wings), wordFor('tail', c.tail), wordFor('top', c.top), ['Small', 'Growing', 'Grown'][stage],
    ].map(line => h('li', {}, line))));
  }

  function paintBench() {
    if (!bench) return;
    bench.hidden = !friends.length;
    if (!friends.length) return;
    parts.hidden = shown !== 'parts';
    flock.hidden = shown !== 'friends';
    notes.hidden = shown !== 'notes';
    for (const [which, b] of toggles) b.setAttribute('aria-pressed', String(shown === which));
    if (shown === 'parts') paintParts();
    else if (shown === 'friends') paintFriends();
    else paintNotes();
  }

  function keep(list) {
    friends = list;
    store.setNest(friends);
  }

  function hatch() {
    if (hatching || friends.length >= ROOM) return;
    hatching = true;
    const taken = store.nestKeys();
    let c = newCreature(rng);
    for (let n = 1; n < 50 && taken.has(creatureKey(c)); n++) c = newCreature(rng);
    mood = MOODS[0];
    // Read before repainting: hiding the focused egg drops focus.
    const held = document.activeElement;
    keep([c, ...friends]);
    paintPet();
    paintBench();
    const shell = draw(eggSvg(), 'nest-ghost');
    spot.append(shell);
    pet.classList.add('hatched');
    scope.after(600, () => { shell.remove?.(); pet.classList.remove('hatched'); hatching = false; });
    if (held === first || (again.hidden && held === again)) pet.focus();
    audio.good();
    audio.say(creatureName(c));
    announce(`${creatureName(c)} hatched${friends.length >= ROOM ? '. Your nest is full.' : ''}`);
  }

  function cheer() {
    mood = MOODS[(MOODS.indexOf(mood) + 1) % MOODS.length];
    paintPet();
    const name = creatureName(friends[0]);
    audio.say(name, { asked: true });
    if (mood === 'surprised') audio.note(4);
    announce(`${name} is ${mood}`);
  }

  function pick(key, v) {
    const [c, ...others] = friends;
    const unseen = key === 'accent' && !wearsAccent(c);
    if (c[key] === v && !unseen) return audio.say(wordFor(key, v), { asked: true });
    const next = { ...c, [key]: v };
    // A second colour with nowhere to go brings spots, so the choice is always seen.
    if (unseen) next.pattern = PARTS.pattern.indexOf('spots');
    // Choosing the second colour as the first one swaps them, so the pattern still shows.
    if (key === 'colour' && v === c.accent) next.accent = c.colour;
    keep([cleanCreature(next), ...others]);
    paintPet();
    paintParts();
    audio.tap();
    audio.say(wordFor(key, v), { asked: true });
    announce(wordFor(key, v));
  }

  function swap(i) {
    const name = creatureName(friends[i]);
    if (i) {
      const list = [...friends];
      [list[0], list[i]] = [list[i], list[0]];
      mood = MOODS[0];
      keep(list);
      paintPet();
      paintFriends();
      flock.children[0].focus();
    }
    audio.say(name, { asked: true });
    announce(`${name}, your friend now`);
  }

  paintPet();
  paintBench();
  if (!friends.length && !baby) audio.say('Tap the egg');
}
