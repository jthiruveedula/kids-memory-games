// The island: a living map whose places are real buttons.
import { button, draw, h, pic } from '../engine/dom.js';
import { gameOf, isMisty, pieces, PIECES, suggest, totalPieces } from '../engine/keeper.js';
import { PLAYS } from '../games/index.js';
import { mapScene, SPOTS, MAP } from '../scenes.js';
import { OONA_SAYS } from '../story.js';

export const NOT_SAVING = 'This browser is not saving. Progress will be lost when you close it.';

// Reading order for Tab: top row first, then left to right. A box is { x, y, h }.
export function visualOrder(boxes, row = 40) {
  const foot = b => b.y + b.h;
  const rows = [];
  for (const b of [...boxes].sort((a, c) => foot(a) - foot(c))) {
    const last = rows.at(-1);
    if (last && foot(b) - foot(last[0]) <= row) last.push(b);
    else rows.push([b]);
  }
  return rows.flatMap(r => r.sort((a, c) => a.x - c.x));
}

export function map(view, scope, app) {
  const { store, games } = app;
  const now = Date.now();
  const state = store.state;
  const ids = games.map(g => g.id);
  const next = suggest(state, ids, now);
  const total = totalPieces(state, ids);
  view.classList.add('map-view');
  app.title('The island');

  const scene = h('div', { class: 'map-scene', 'aria-hidden': 'true' });
  const places = games.map(game => {
    const n = pieces(state, game.id);
    const misty = isMisty(state, game.id, now);
    const here = game.id === next;
    const label = `${game.place}. ${game.title}. ${n} of ${PIECES} memory pieces.`
      + (misty ? ' Foggy, visit again.' : gameOf(state, game.id).trips ? '' : ' Not visited yet.')
      + (here ? ' Pim says: go here.' : '');
    const pips = h('span', { class: 'pips', 'aria-hidden': 'true' },
      Array.from({ length: PIECES }, (_, i) => h('span', { class: i < n ? 'pip on' : 'pip' })));
    const el = button(scope, { class: `place${misty ? ' misty' : ''}${here ? ' next' : ''}`, 'aria-label': label },
      () => { app.audio.tap(); app.go(`#/play/${game.id}`); },
      h('span', { class: 'place-art', 'aria-hidden': 'true' }),
      h('span', { class: 'place-label' },
        here && h('span', { class: 'go-here' }, pic('puffin', 'perch'), h('span', {}, 'Pim says:', h('br'), 'go here')),
        h('span', { class: 'place-name' }, game.place),
        h('span', { class: 'place-meta' }, pips, misty && h('span', { class: 'fog-word' }, 'foggy'))));
    return { el, id: game.id };
  });

  const field = h('nav', { class: 'map-field', 'aria-label': 'Places on the island' }, scene, places.map(p => p.el));
  const today = h('a', { class: 'machine today', href: '#/today' }, pic('puffin', 'machine-art'), h('span', {}, "Today's adventure"));
  scope.on(today, 'click', () => app.audio.tap());
  const machines = PLAYS.length > 0 && h('nav', { class: 'machines', 'aria-label': 'Little machines' },
    h('h2', {}, 'Little machines'),
    h('ul', {}, h('li', {}, today), PLAYS.map(p => {
      const link = h('a', { class: 'machine', href: `#/play/${p.id}` },
        p.art ? draw(p.art(), 'machine-art') : h('span', { class: 'machine-art initial', 'aria-hidden': 'true' }, p.title[0]),
        h('span', {}, p.title));
      scope.on(link, 'click', () => app.audio.tap());
      return h('li', {}, link);
    })));

  const player = store.profile;
  const link = (glyph, label, hash, cls) => app.iconButton(scope, glyph, label, () => app.go(hash), cls);

  view.append(
    h('header', { class: 'topbar' },
      link(player.avatar, `Player: ${player.name}. Change player`, '#/who', 'me'),
      h('h1', { tabindex: '-1', class: 'map-title' }, 'The Whale Who Forgot'),
      link('book', 'Memory book', '#/book'),
      app.soundButton(scope),
      link('gear', 'For grown-ups', '#/grownups', 'small'),
      button(scope, { class: 'btn quiet front' }, () => app.go(''), 'Front page')),
    ...(store.volatile ? [h('p', { class: 'warn not-saved', role: 'status' }, NOT_SAVING)] : []),
    field,
    ...(machines ? [machines] : []),
    h('p', { class: 'oona-line' }, OONA_SAYS(total)));

  let shape = null;
  const layout = () => {
    const W = field.clientWidth, H = field.clientHeight;
    if (!W || !H) return;
    const portrait = W / H < 1.1;
    const key = portrait ? 'port' : 'land';
    if (shape !== key) {
      shape = key;
      // Oona's eye opens as memories return; fading places fill with fog.
      const foggy = ids.filter(id => isMisty(state, id, now));
      scene.replaceChildren(draw(mapScene(portrait, { eye: Math.floor(total / ids.length), foggy }), 'map-holder'));
    }
    const [mw, mh] = MAP[key];
    // Cover the box, zooming about the places so they use the screen and none is cropped.
    const spots = places.map(p => SPOTS[p.id][key]);
    const ends = axis => [Math.min(...spots.map(v => v[axis])), Math.max(...spots.map(v => v[axis]))];
    const [x0, x1] = ends(0), [y0, y1] = ends(1);
    const cover = Math.max(W / mw, H / mh);
    const roomy = Math.min((W - 150) / (x1 - x0), (H - 130) / (y1 - y0));
    const s = Math.min(cover * 1.4, Math.max(cover, roomy));
    const slide = (size, map, mid) => Math.min(0, Math.max(size - map * s, size / 2 - mid * s));
    const ox = slide(W, mw, (x0 + x1) / 2), oy = slide(H, mh, (y0 + y1) / 2 - 20);
    const art = scene.firstElementChild;
    art.style.setProperty('width', `${mw * s}px`);
    art.style.setProperty('height', `${mh * s}px`);
    art.style.setProperty('transform', `translate(${ox}px, ${oy}px)`);

    // The drawing above a label belongs to the same button.
    const reach = H < 520 ? 30 : Math.round(Math.min(72, Math.max(44, 70 * s)));
    field.style.setProperty('--reach', `${reach}px`);

    const boxes = places.map(p => {
      const [x, y] = SPOTS[p.id][key];
      const w = p.el.offsetWidth, hh = p.el.offsetHeight;
      // The label sits just under its drawing, with the empty reach over the drawing.
      return { el: p.el, w, h: hh, x: ox + x * s - w / 2, y: oy + (y + (portrait ? 24 : 36)) * s - (hh + reach) / 2 };
    });
    separate(boxes, W, H);
    for (const b of boxes) b.el.style.setProperty('transform', `translate(${Math.round(b.x)}px, ${Math.round(b.y)}px)`);
    const order = visualOrder(boxes).map(b => b.el);
    const drawn = [...field.querySelectorAll('.place')];
    if (order.some((el, i) => el !== drawn[i])) {
      const held = document.activeElement;
      field.append(...order);
      if (order.includes(held)) held.focus({ preventScroll: true });
    }
  };
  const ro = new ResizeObserver(layout);
  ro.observe(field);
  scope.add(() => ro.disconnect());
  layout();
  const place = games.find(g => g.id === next)?.place;
  if (place) app.audio.say(`Pim says: go here. ${place}.`);
}

// Nudge labels apart until none overlap; if the screen is too small for that, use a tidy grid.
function separate(boxes, W, H, gap = 6) {
  const clamp = b => {
    b.x = Math.min(W - b.w - 4, Math.max(4, b.x));
    b.y = Math.min(H - b.h - 4, Math.max(4, b.y));
  };
  boxes.forEach(clamp);
  for (let round = 0; round < 400; round++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const dx = b.x + b.w / 2 - (a.x + a.w / 2), dy = b.y + b.h / 2 - (a.y + a.h / 2);
        const px = (a.w + b.w) / 2 + gap - Math.abs(dx), py = (a.h + b.h) / 2 + gap - Math.abs(dy);
        if (px <= 0 || py <= 0) continue;
        moved = true;
        if (px < py) { const m = (px / 2) * (dx < 0 ? -1 : 1); a.x -= m; b.x += m; }
        else { const m = (py / 2) * (dy < 0 ? -1 : 1); a.y -= m; b.y += m; }
        clamp(a); clamp(b);
      }
    }
    if (!moved) return;
  }
  const cols = Math.max(2, Math.floor(W / (Math.max(...boxes.map(b => b.w)) + gap)));
  const rows = Math.ceil(boxes.length / cols);
  [...boxes].sort((a, b) => a.y - b.y).forEach((b, i, all) => {
    const row = Math.floor(i / cols);
    const line = all.slice(row * cols, row * cols + cols).sort((p, q) => p.x - q.x);
    b.gx = line.indexOf(b); b.gy = row;
  });
  for (const b of boxes) {
    b.x = (W / cols) * (b.gx + 0.5) - b.w / 2;
    b.y = (H / rows) * (b.gy + 0.5) - b.h / 2;
    clamp(b);
  }
}
