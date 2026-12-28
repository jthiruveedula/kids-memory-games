// The one landing screen: Oona large in her sea, a big Play door with the Colour door beside it. Play opens
// the memory that is next. Today's three places are named below; everything else is on '#/places'.
import { button, draw, h, pic } from '../engine/dom.js';
import { gameOf, isBaby, score, totalPieces } from '../engine/keeper.js';
import { allowed, beats, chapterOf, dayOf, todaysStops } from '../today.js';
import { PLAYS } from '../games/index.js';
import { agesOf } from '../ages.js';
import { shellWords } from '../hoard.js';
import { colourArt, crabArt, fishArt, homeScene, rainbowArt, shoreArt, skyOf, spotArt } from '../scenes.js';
import { INTRO, OONA_MORE, OONA_NEXT, OONA_SAYS } from '../story.js';

export const NOT_SAVING = 'This browser is not saving. Progress will be lost when you close it.';
// No timer here: Oona names the next place and the child taps to go. The pace is the child's.

export function topbar(scope, app, back) {
  const player = app.store.profile;
  const link = (glyph, label, hash, cls) => app.iconButton(scope, glyph, label, () => app.go(hash), cls);
  const who = `Player: ${player.name}. Change player or age`;
  return [
    h('header', { class: 'topbar' },
      back ? link('back', 'Back to the island', '#/')
        : button(scope, { class: 'icon-btn me', 'aria-label': who, title: who }, () => { app.audio.tap(); app.go('#/who'); }, pic(player.avatar)),
      h('h1', { tabindex: '-1', class: 'map-title' }, back ? 'All the places' : 'The Whale Who Forgot'),
      link('book', 'Memory book', '#/book'),
      app.soundButton(scope),
      link('gear', 'For grown-ups', '#/grownups')),
    ...(app.store.volatile ? [h('p', { class: 'warn not-saved', role: 'status' }, NOT_SAVING)] : []),
  ];
}

// The place that is next: the first one not done yet. There always is one.
export const nextBeat = done => done.indexOf(false);

export const nameOf = g => g.art ? g.title : g.place;
const art = g => g.art ? g.art() : spotArt(g.id);
// Story places have a painting; the little machines are drawn.
export const painted = g => !g.art
  ? h('span', { class: 'go-art' }, h('img', { src: `images/home/game-${g.id}.webp`, alt: '', width: 560, height: 420, loading: 'lazy', decoding: 'async' }))
  : draw(art(g), 'go-art');

// The welcome movement plays for the first arrival only, not on every way back.
let welcomed = false;

export function island(view, scope, app, now = new Date()) {
  const { store, games, audio } = app;
  const state = store.state, day = dayOf(now), sky = skyOf(now);
  const ids = games.map(g => g.id).filter(allowed(state.size));
  const chapter = chapterOf(store.current, day);
  const stops = todaysStops(store.current, day, chapter, state, games, PLAYS);
  const done = beats(store.current, day);
  const next = nextBeat(done);
  const total = totalPieces(state, ids);
  const flowing = app.flow === true;
  app.flow = false;

  const open = n => { audio.tap(); app.go(`#/today/${n}`); };

  view.classList.add('island-view', `sky-${sky.time}`);
  if (!welcomed) view.classList.add('welcome');
  welcomed = true;
  if (flowing) view.classList.add('flowing');
  app.title('');

  const fresh = next === 0 && ids.every(id => !gameOf(state, id).trips);
  const young = isBaby(state.size) || state.size === 'little';
  const says = fresh ? INTRO.at(-1) : (chapter > 0 && next === 0) || (total === 0 && !young) ? OONA_MORE : OONA_SAYS(total);
  const then = OONA_NEXT(next, nameOf(stops[next]));
  const shells = score(state);
  const tell = () => audio.say([...(fresh ? INTRO : [says]), then, shells > 0 && !flowing ? `You have ${shellWords(shells)}.` : ''].join(' ').trim());
  const oona = button(scope, { class: 'oona-says', 'aria-label': `Oona says: ${says} ${then} Hear it again.` }, tell,
    pic('speaker'), h('span', { class: 'oona-text' }, says));

  // Two doors side by side. Play is the wider, ringed one; every age gets both.
  const go = button(scope, { class: 'door door-play', 'aria-label': `Play: ${nameOf(stops[next])}` }, () => open(next),
    draw(art(stops[next]), 'door-art'), h('span', { class: 'door-word' }, pic('play'), 'Play'));
  const colour = h('a', { class: 'door door-colour', href: 'coloring/' },
    draw(colourArt(sky.season), 'door-art'), h('span', { class: 'door-word' }, pic('crayon'), 'Colour'));
  scope.on(colour, 'click', () => audio.tap());
  const doors = h('div', { class: 'doors' }, go, colour);

  // Where we have been, where we are, what comes after.
  const lineup = h('ol', { class: 'lineup', 'aria-label': "Today's story" }, stops.map((g, i) => {
    const here = i === next;
    const label = `${i + 1}. ${nameOf(g)}. ${done[i] ? 'Done. Play it again.' : here ? 'Next.' : 'Later.'}`;
    return h('li', { class: done[i] ? 'done' : here ? 'here' : 'later' },
      button(scope, { class: 'stop', 'aria-label': label, 'aria-current': here ? 'step' : null }, () => open(i),
        h('span', { class: 'stone' }, draw(art(g), 'stone-art'), done[i] && pic('check', 'tick'), here && pic('puffin', 'pim')),
        h('span', { class: 'stop-name' }, nameOf(g))));
  }));

  const link = (cls, href, ...kids) => {
    const a = h('a', { class: `btn ${cls}`, href }, ...kids);
    scope.on(a, 'click', () => audio.tap());
    return a;
  };
  const more = h('nav', { class: 'more', 'aria-label': 'More to play' },
    // A wrong tap on the first question is put right here, while nothing has been played yet.
    fresh && !store.profile.born && link('quiet age-chip', '#/who', `Age ${agesOf(state.size)}`, h('b', {}, 'Change')),
    link('quiet all-places', '#/places', 'All the places'));

  // She is awake when someone comes, and her eye opens further as memories return.
  const scene = draw(homeScene(sky, { eye: 1 + Math.floor(total / ids.length) }), 'home-scene');
  // Touch Oona: she spouts, opens her eye and says it again. The speech button does the same for keys.
  const hero = h('div', { class: 'hero', 'aria-hidden': 'true' }, scene);
  scope.on(hero, 'click', () => {
    const svg = scene.querySelector('svg');
    if (svg && !svg.classList.contains('sprayed')) {
      svg.classList.remove('eye-0', 'eye-1', 'eye-2');
      svg.classList.add('eye-3', 'sprayed');
    }
    tell();
  });
  // Small things to find. Each shows itself once and then stays.
  const find = (cls, label, art) => {
    const b = button(scope, { class: `find ${cls}`, 'aria-label': label }, () => {
      if (b.classList.contains('found')) return;
      b.classList.add('found');
      audio.tap();
    }, draw(art, 'find-art'));
    return b;
  };
  // The fish jumps every time it is asked; with motion off it simply stays up once found.
  const fish = button(scope, { class: 'find find-fish', 'aria-label': 'A fish in the sea' }, () => {
    if (fish.classList.contains('leaping')) return;
    fish.classList.add('leaping');
    audio.tap();
  }, draw(fishArt(), 'find-art'));
  scope.on(fish, 'animationend', () => fish.classList.remove('leaping'));
  const finds = h('div', { class: 'finds' }, find('find-sky', 'A cloud', rainbowArt()), find('find-sea', 'A rock in the sea', crabArt()), fish);

  view.append(...topbar(scope, app), oona, hero, doors, lineup, more, finds, draw(shoreArt(sky.season), 'shore'));
  tell();
}
