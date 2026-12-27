// The one landing screen: Oona, large and close. Her spout lifts a bubble with the memory that is next,
// and tapping it plays. Today's three places sit beside it; everything else is on '#/places'.
import { button, draw, h, pic } from '../engine/dom.js';
import { gameOf, isBaby, score, totalPieces } from '../engine/keeper.js';
import { adventure, allowed, beats, chapterOf, dayOf } from '../today.js';
import { PLAYS } from '../games/index.js';
import { agesOf } from '../ages.js';
import { shellWords } from '../hoard.js';
import { HOLE, spotArt } from '../scenes.js';
import { INTRO, OONA_MORE, OONA_NEXT, OONA_SAYS } from '../story.js';
import { coverArt } from './ages.js';

export const NOT_SAVING = 'This browser is not saving. Progress will be lost when you close it.';
const FLOW = 4500; // long enough to hear Oona name the next place and see Pim get there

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

// The spout is drawn from her blowhole to wherever the bubble landed on this screen.
function spout(svg, bubble) {
  const to = svg?.getScreenCTM?.()?.inverse();
  if (!to) return;
  const r = bubble.getBoundingClientRect(), [x, y] = HOLE;
  const on = (px, py) => ({ x: Math.round(px * to.a + to.e), y: Math.round(py * to.d + to.f) });
  const end = on(r.left + r.width / 2, r.top + r.height * 0.75), wide = r.width * to.a;
  const mid = Math.round((y + end.y) / 2), half = Math.round(wide * 0.2);
  svg.querySelector('.spout').innerHTML =
    `<path class="spout-far" d="M${x - 20} ${y + 24}C${x - 26} ${mid} ${end.x - half} ${y} ${end.x - half} ${end.y}H${end.x + half}C${end.x + half} ${y + 30} ${x + 34} ${mid + 30} ${x + 20} ${y + 24}Z"/>` +
    `<path class="spout-near" d="M${x} ${y + 20}C${x} ${mid} ${end.x} ${y} ${end.x} ${end.y}"/>`;
}

export function island(view, scope, app) {
  const { store, games, audio } = app;
  const state = store.state, day = dayOf();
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

  const fresh = next === 0 && ids.every(id => !gameOf(state, id).trips);
  const young = isBaby(state.size) || state.size === 'little';
  const says = fresh ? INTRO.at(-1) : (chapter > 0 && next === 0) || (total === 0 && !young) ? OONA_MORE : OONA_SAYS(total);
  const then = OONA_NEXT(next, nameOf(stops[next]));
  const shells = score(state);
  const tell = () => audio.say([...(fresh ? INTRO : [says]), then, shells > 0 && !flowing ? `You have ${shellWords(shells)}.` : ''].join(' ').trim());
  const oona = button(scope, { class: 'oona-says', 'aria-label': `Oona says: ${says} ${then} Hear it again.` }, tell,
    pic('speaker'), h('span', { class: 'oona-text' }, says));

  const go = button(scope, { class: 'go-place', 'aria-label': `Play: ${nameOf(stops[next])}` }, () => open(next),
    painted(stops[next]), h('span', { class: 'go-word' }, pic('play'), h('span', {}, nameOf(stops[next]))));

  // Where we have been, where we are, what comes after.
  const lineup = h('ol', { class: 'lineup', 'aria-label': "Today's story" }, stops.map((g, i) => {
    const here = i === next;
    const label = `${i + 1}. ${nameOf(g)}. ${done[i] ? 'Done. Play it again.' : here ? 'Next.' : 'Later.'}`;
    return h('li', { class: done[i] ? 'done' : here ? 'here' : 'later' },
      button(scope, { class: 'stone', 'aria-label': label, 'aria-current': here ? 'step' : null }, () => open(i),
        draw(art(g), 'stone-art'), done[i] && pic('check', 'tick'), here && pic('puffin', 'pim')));
  }));

  const link = (cls, href, ...kids) => {
    const a = h('a', { class: `btn ${cls}`, href }, ...kids);
    scope.on(a, 'click', () => audio.tap());
    return a;
  };
  const more = h('nav', { class: 'more', 'aria-label': 'More to play' },
    // A wrong tap on the first question is put right here, while nothing has been played yet.
    fresh && !store.profile.born && link('quiet age-chip', '#/who', `Age ${agesOf(state.size)}`, h('b', {}, 'Change')),
    !isBaby(state.size) && link('quiet', 'coloring/', h('img', { src: 'images/home/game-colouring.webp', alt: '', width: 560, height: 420 }), 'Colouring'),
    link('quiet all-places', '#/places', 'All the places'));

  // She is awake when someone comes, and her eye opens further as memories return.
  const { box, paint } = coverArt(scope, view, { eye: 1 + Math.floor(total / ids.length) }, svg => spout(svg, go));
  view.append(...topbar(scope, app), box, oona, go, lineup, more);
  paint();
  tell();
  if (flowing) scope.after(FLOW, () => app.go(`#/today/${next}`));
}
