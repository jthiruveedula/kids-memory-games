import { h, pic, button, nudge } from '../engine/dom.js';
import { at, int, shuffle, sample } from '../engine/random.js';
import { NAMES } from '../art.js';
import { START } from '../engine/keeper.js';

const WORDS = ('sun hat cat bus cup key egg fish star tree moon boat frog leaf kite bell crab duck drum ' +
  'apple house snail cloud shell whale candle flower carrot ' +
  'paw eye moth spoon puffin magpie bottle').split(' ');
// From level 8 the word is read, hidden and spelt from memory, so it need not have a picture.
const HARD = ('island anchor voyage pebble rocket castle silver meadow garden window planet forest ' +
  'harbour lantern dolphin compass rainbow blanket whisper thunder journey captain feather seagull blossom firefly kitchen ' +
  'mushroom treasure mountain dinosaur umbrella sandwich triangle elephant starfish birthday').split(' ');
const LENGTHS = [[3], [3], [3, 4], [4], [4], [4, 5], [5, 6], [6, 7], [7, 8], [7, 8]];
const wordsFor = level => level >= 8 ? HARD : WORDS;
const EXTRA = [0, 2, 2, 3, 4, 4, 4, 4, 4, 5];
// The first levels have no spare letters: only the word's own, to put in order.
const extraFor = level => level === 0 ? 0 : at(EXTRA, level);
const ABC = 'abcdefghijklmnopqrstuvwxyz';

const inOrder = (word, tiles) => {
  let i = 0;
  for (const t of tiles) if (t === word[i]) i++;
  return i === word.length;
};

function make(level, rng, pick) {
  const lengths = at(LENGTHS, level);
  // With two lengths on offer, choose one first so the longer words are not drowned out.
  const len = lengths[int(rng, 0, lengths.length - 1)];
  const word = pick(wordsFor(level).filter(w => w.length === len), 1, 'spell')[0];
  const extra = sample(rng, [...ABC].filter(c => !word.includes(c)), extraFor(level));
  let tiles = shuffle(rng, [...word, ...extra]);
  for (let i = 0; i < 20 && inOrder(word, tiles); i++) tiles = shuffle(rng, tiles);
  if (inOrder(word, tiles)) tiles = [...[...word].reverse(), ...extra];
  return { word, tiles };
}

function verify(puzzle, level) {
  const { word, tiles } = puzzle ?? {};
  if (!wordsFor(level).includes(word)) throw new Error('unknown word');
  if (!at(LENGTHS, level).includes(word.length)) throw new Error('word length does not suit the level');
  if (!Array.isArray(tiles) || tiles.length !== word.length + extraFor(level)) throw new Error('wrong number of tiles');
  if (!tiles.every(t => typeof t === 'string' && /^[a-z]$/.test(t))) throw new Error('tiles must be single letters');
  const left = [...tiles];
  for (const c of word) {
    const i = left.indexOf(c);
    if (i < 0) throw new Error(`missing letter ${c}`);
    left.splice(i, 1);
  }
  if (inOrder(word, tiles)) throw new Error('the tiles already spell the word');
  return true;
}

function mount(ctx, { word, tiles }) {
  const { scope, level, audio } = ctx;
  // The faint letters stay for every level below where the Middle band starts: pre-readers copy, not guess.
  const ghost = level < START.middle;
  // A word with no picture has to be seen first.
  const blind = level >= 8 && NAMES.includes(word);
  const Word = word[0].toUpperCase() + word.slice(1);
  let looking = !blind, filled = 0, misses = 0, peeked = false, missed = false, done = false;

  const picture = NAMES.includes(word) ? h('div', { class: 'bt-pic', role: 'img', 'aria-label': word }, pic(word)) : null;
  const written = h('p', { class: 'bt-word' }, word);
  const paper = h('div', { class: 'bt-paper' }, picture, written);
  const bottle = h('div', { class: 'bt-bottle' },
    h('div', { class: 'bt-glass' }, paper),
    h('span', { class: 'bt-neck', 'aria-hidden': 'true' }),
    h('span', { class: 'bt-cork', 'aria-hidden': 'true' }));
  const scene = h('div', { class: 'bt-scene' }, bottle, h('div', { class: 'bt-water', 'aria-hidden': 'true' }));

  const slots = [...word].map(c => h('span', { class: 'bt-slot' }, h('span', { class: 'bt-letter' }, ghost ? c : '')));
  const row = h('div', { class: 'bt-slots', role: 'group' }, slots);
  const keys = tiles.map(c => button(scope, { class: 'tile bt-key', 'aria-label': `letter ${c}` }, (b, e) => choose(b, e.detail === 0), c));
  const pad = h('div', { class: 'bt-keys', style: { '--cols': keys.length > (ctx.baby ? 3 : 6) ? Math.ceil(keys.length / 2) : keys.length } }, keys);
  const ready = button(scope, { class: 'btn bt-ready' }, (b, e) => hide(e.detail === 0), pic('check'), 'Ready');
  const deck = h('div', { class: 'bt-deck' }, pad, ready);
  const again = button(scope, { class: 'btn quiet bt-again' }, (b, e) => look(e.detail === 0), pic('eye'), 'Look again');
  const hear = button(scope, { class: 'icon-btn bt-hear', 'aria-label': 'Hear the word' }, () => {
    audio.tap();
    audio.say(word);
    picture && nudge(scope, picture, 'is-call', 1000);
  }, pic('speaker'));
  const tools = h('div', { class: 'bt-tools' }, hear, !ghost && again);
  const root = h('div', { class: `g g-bottles${ghost ? ' is-ghost' : ''}${ctx.baby ? ' is-baby' : ''}` },
    h('div', { class: 'bt' }, scene, h('div', { class: 'bt-work' }, row, deck, tools)));
  ctx.stage.append(root);

  function paint() {
    root.classList.toggle('is-looking', looking);
    root.classList.toggle('is-hidden', !looking && !ghost);
    again.hidden = looking || done;
    slots.forEach((s, i) => {
      s.classList.toggle('is-next', !looking && i === filled);
      s.classList.toggle('is-full', i < filled);
    });
    row.setAttribute('aria-label', `${filled} of ${word.length} letters placed: ${word.slice(0, filled).split('').join(' ')}`);
  }

  function hint() {
    const key = keys.find(k => !k.classList.contains('is-used') && k.textContent === word[filled]);
    key?.classList.add('is-hint');
    slots[filled].classList.add('is-hint');
    slots[filled].firstChild.textContent = word[filled];
  }

  const unguide = () => [ready, hear, again, ...keys].forEach(el => el.classList.remove('is-call', 'is-dim'));

  // Every tap gets an answer.
  const busy = el => {
    if (ctx.busy) return ctx.busy(el);
    audio.tap();
    nudge(scope, el, 'busy-tap', 300);
  };

  // 1 shows the tapping gesture (Ready, or hear the word again), 2 fades the rest, 3 shows the letter in its place.
  function guide(step) {
    unguide();
    if (done) return;
    const target = looking ? ready : keys.find(k => !k.classList.contains('is-used') && k.textContent === word[filled]);
    if (!target) return;
    if (step === 1) {
      const el = looking ? ready : hear;
      el.classList.add('is-call');
      return el;
    }
    target.classList.add('is-call');
    if (step > 1) [hear, again, ...keys].forEach(el => el.classList.toggle('is-dim', el !== target));
    if (step > 2) {
      if (!looking) hint();
      ctx.tell(looking ? 'Tap Ready.' : 'Tap the glowing letter.');
    }
    return looking ? target : { el: target, answer: true };
  }

  function hide(byKey) {
    if (done) return;
    looking = false;
    audio.tap();
    unguide();
    paint();
    ctx.guide(guide);
    ctx.tell(ghost ? 'Tap the letters to copy the word.' : 'Tap the letters to build the word.');
    if (byKey) keys.find(k => !k.classList.contains('is-used'))?.focus();
  }

  function look(byKey) {
    if (done) return;
    looking = true;
    peeked = true;
    audio.tap();
    unguide();
    paint();
    ctx.guide(guide);
    nudge(scope, paper, 'is-unroll', 500);
    ctx.tell('Looking is fine. Tap Ready when you know it.');
    if (byKey) ready.focus();
  }

  function choose(key, byKey) {
    if (done || looking || key.classList.contains('is-used')) return busy(key);
    const slot = slots[filled];
    if (key.textContent !== word[filled]) {
      misses++;
      missed = true;
      ctx.slip(key);
      if (misses >= 2) { hint(); ctx.tell('Not that one. Tap the glowing letter.'); }
      return;
    }
    unguide();
    const onKey = byKey || document.activeElement === key;
    const from = key.getBoundingClientRect();
    keys.forEach(k => k.classList.remove('is-hint'));
    slot.classList.remove('is-hint');
    key.classList.add('is-used');
    key.setAttribute('aria-disabled', 'true');
    const letter = slot.firstChild;
    letter.textContent = word[filled];
    const to = slot.getBoundingClientRect();
    letter.style.setProperty('--dx', `${from.x + from.width / 2 - to.x - to.width / 2}px`);
    letter.style.setProperty('--dy', `${from.y + from.height / 2 - to.y - to.height / 2}px`);
    audio.note(filled);
    filled++;
    misses = 0;
    paint();
    if (filled === word.length) finish(slot);
    else {
      ctx.good(slot);
      if (onKey) keys.find(k => !k.classList.contains('is-used'))?.focus();
    }
  }

  async function finish(slot) {
    done = true;
    ctx.guide(null);
    ctx.mark(`spell:${word}`, true, peeked || missed);
    ctx.good(slot);
    // Asked before the letters and buttons hide, which would drop keyboard focus onto the page.
    const at = document.activeElement;
    const keepFocus = !at || at === document.body || root.contains(at);
    root.classList.add('is-done');
    again.hidden = true;
    if (keepFocus) hear.focus({ preventScroll: true });
    root.classList.remove('is-hidden');
    ctx.tell(`${Word}! Off it sails.`);
    await scope.wait(300);
    bottle.classList.add('is-sailing');
    scene.append(h('div', { class: 'bt-keep', 'aria-hidden': 'true' }, NAMES.includes(word) && pic(word), h('span', {}, word)));
    await scope.wait(1500);
    ctx.win(row);
  }

  scope.on(window, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^[a-z]$/i.test(e.key) || done) return;
    const c = e.key.toLowerCase();
    if (looking) { nudge(scope, ready, 'is-call', 1000); return; }
    const key = keys.find(k => !k.classList.contains('is-used') && k.textContent === c);
    if (key) choose(key, false);
    else { audio.tap(); nudge(scope, slots[filled], 'is-call', 1000); }
  });

  paint();
  if (!blind) ctx.tell(`This says "${word}". Look, then tap Ready.`);
  else {
    ctx.tell('Spell the picture. The speaker says it.', { say: false });
    audio.say(`Spell ${word}`);
  }
  ctx.guide(guide);
}

export default {
  id: 'bottles',
  title: 'Bottle Words',
  place: 'Bottle Post',
  skill: 'Spelling from memory by look, cover, spell; words grow from three to six letters, with more spare letters.',
  tip: 'Write a short word on paper, let your child look, turn it over, and build it with fridge magnets or drawn letters.',
  make, verify, mount,
};
