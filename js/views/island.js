// The one landing screen: Oona's island, with today's story on it. Three places in story order,
// one of them clearly next. Everything else to play is one quiet button away, on '#/places'.
import { button, draw, h, hold, pic } from '../engine/dom.js';
import { gameOf, isMisty, score, totalPieces } from '../engine/keeper.js';
import { adventure, allowed, beats, chapterOf, dayOf } from '../today.js';
import { PLAYS } from '../games/index.js';
import { hoard, shellWords } from '../hoard.js';
import { mapScene, spotArt } from '../scenes.js';
import { INTRO, OONA_MORE, OONA_NEXT, OONA_SAYS } from '../story.js';

export const NOT_SAVING = 'This browser is not saving. Progress will be lost when you close it.';
const FLOW = 4500; // long enough to hear Oona name the next place and see Pim get there

export function topbar(scope, app, back) {
  const player = app.store.profile;
  const link = (glyph, label, hash, cls) => app.iconButton(scope, glyph, label, () => app.go(hash), cls);
  // Who is playing decides which games open, so a small hand cannot change it by accident.
  const who = `Player: ${player.name}. Change player or age`;
  return [
    h('header', { class: 'topbar' },
      back ? link('back', 'Back to the island', '#/')
        : hold(scope, { class: 'icon-btn me', 'aria-label': `${who}: press and hold`, title: who }, 800, () => app.go('#/who'), pic(player.avatar)),
      h('h1', { tabindex: '-1', class: 'map-title' }, back ? 'All the places' : 'The Whale Who Forgot'),
      link('book', 'Memory book', '#/book'),
      app.soundButton(scope),
      link('gear', 'For grown-ups', '#/grownups')),
    ...(app.store.volatile ? [h('p', { class: 'warn not-saved', role: 'status' }, NOT_SAVING)] : []),
  ];
}

// Said once, on a new device, to the grown-up holding it. Play goes on underneath.
// One note for grown-ups, kept back until a first place is finished: the first thing here is the story.
const TOLD = 'oona:told';
function welcome(scope, app) {
  try {
    const played = [...app.games, ...PLAYS].some(g => gameOf(app.store.state, g.id).trips);
    if (!played || app.store.profile.name !== 'Explorer' || localStorage.getItem(TOLD)) return [];
    localStorage.setItem(TOLD, '1');
  } catch { return []; }
  const note = h('aside', { class: 'welcome', 'aria-label': 'For grown-ups' },
    h('p', {}, 'Grown-ups: set who is playing, so the games fit their age.'),
    hold(scope, { class: 'btn quiet' }, 800, () => app.go('#/who'), 'Hold to set'),
    button(scope, { class: 'btn quiet' }, () => note.remove(), 'Later'));
  return [note];
}

// The place that is next: the first one not done yet. There always is one.
export const nextBeat = done => done.indexOf(false);

export const nameOf = g => g.art ? g.title : g.place;
const art = g => g.art ? g.art() : spotArt(g.id);
// Story places have a painting; the little machines are drawn.
export const painted = g => !g.art
  ? h('span', { class: 'go-art' }, h('img', { src: `images/home/game-${g.id}.webp`, alt: '', width: 560, height: 420, loading: 'lazy', decoding: 'async' }))
  : draw(art(g), 'go-art');

export function island(view, scope, app) {
  const { store, games, audio } = app;
  const state = store.state, now = Date.now(), day = dayOf();
  const ids = games.map(g => g.id).filter(allowed(state.size));
  const chapter = chapterOf(store.current, day);
  const stops = adventure(day, state.size, games, PLAYS, chapter);
  const done = beats(store.current, day);
  const next = nextBeat(done);
  const total = totalPieces(state, ids);
  const flowing = app.flow === true;
  app.flow = false;

  const open = n => { audio.tap(); app.go(`#/today/${n}`); };

  view.classList.add('island-view');
  if (flowing) view.classList.add('flowing');
  app.title('');

  // Oona's eye opens as memories return; places not visited for a while fill with fog.
  const scene = h('div', { class: 'island-scene', 'aria-hidden': 'true' });
  let shape = null;
  const paint = () => {
    const portrait = view.clientWidth < view.clientHeight * 1.1;
    if (shape === portrait) return;
    shape = portrait;
    const map = draw(mapScene(portrait, { eye: Math.min(3, Math.floor(total / ids.length)), foggy: ids.filter(id => isMisty(state, id, now)) }), 'map-holder');
    map.querySelector('svg')?.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    scene.replaceChildren(map);
  };

  const fresh = next === 0 && ids.every(id => !gameOf(state, id).trips);
  const says = fresh ? INTRO.at(-1) : chapter > 0 && next === 0 ? OONA_MORE : OONA_SAYS(total);
  const then = OONA_NEXT(next, nameOf(stops[next]));
  const shells = score(state);
  const tell = () => audio.say([...(fresh ? INTRO : [says]), then, shells > 0 && !flowing ? `You have ${shellWords(shells)}.` : ''].join(' ').trim());
  const oona = button(scope, { class: 'oona-says', 'aria-label': `Oona says: ${says} ${then} You have ${shellWords(shells)}. Hear it again.` }, tell,
    pic('whale', 'oona-face'), h('span', {}, h('span', { class: 'oona-text' }, says), h('b', {}, then), hoard(shells).el));

  // The lineup: where we have been, where we are, what comes after.
  const lineup = h('ol', { class: 'lineup', 'aria-label': "Today's story" }, stops.map((g, i) => {
    const here = i === next;
    const label = `${i + 1}. ${nameOf(g)}. ${done[i] ? 'Done. Play it again.' : here ? 'Next.' : 'Later.'}`;
    return h('li', { class: done[i] ? 'done' : here ? 'here' : 'later' },
      button(scope, { class: 'stone', 'aria-label': label, 'aria-current': here ? 'step' : null }, () => open(i),
        draw(art(g), 'stone-art'), done[i] && pic('check', 'tick'), here && pic('puffin', 'pim')));
  }));

  const go = button(scope, { class: 'go-place', 'aria-label': `Go to ${nameOf(stops[next])}` }, () => open(next),
    painted(stops[next]), h('span', { class: 'go-word' }, pic('play'), h('span', {}, nameOf(stops[next]))));

  const more = h('a', { class: 'btn quiet all-places', href: '#/places' }, 'All the places');
  scope.on(more, 'click', () => audio.tap());

  view.append(...topbar(scope, app), ...(flowing ? [] : welcome(scope, app)), scene, oona, lineup, go, more);
  paint();
  scope.on(window, 'resize', paint);
  tell();
  if (flowing) scope.after(FLOW, () => app.go(`#/today/${next}`));
}
