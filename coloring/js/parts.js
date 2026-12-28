// Pieces that more than one colouring screen uses.
import { button, buzzes, h, pic } from '../../js/engine/dom.js';
import { isBaby, isCalm } from '../../js/engine/keeper.js';
import { sketch, W } from './draw.js';
import { icon } from './icons.js';

/** The page-wide quiet flags: `calm` stills movement, `still` stops buzzing. `baby` makes every button big. */
export function mood(store) {
  const { classList } = document.documentElement;
  classList.toggle('calm', Boolean(isCalm(store.settings, store.profile ? store.state.size : 'two')));
  classList.toggle('baby', !store.profile || isBaby(store.state.size));
  classList.toggle('still', !buzzes(store.settings));
}

/** The big house: always top left, always one touch from here. */
export const house = (where, label) => h('a', { class: 'big house', href: where, 'aria-label': label }, pic('home'));

/** A page as it looks before anyone has painted it. */
export function preview(page) {
  if (page.blank || page.photo) return icon('paper', 'thumb');
  if (!page.drawn) return h('img', { class: 'thumb', src: `pages/${page.id}/thumb.webp`, alt: '', width: 400, height: 300, loading: 'lazy', decoding: 'async' });
  const c = h('canvas', { class: 'thumb', width: 400, height: 300, 'aria-hidden': 'true' });
  // Drawing waits a moment so that a full shelf never holds up a touch.
  setTimeout(() => sketch(c.getContext('2d'), page.id, 400 / W), 0);
  return c;
}

/** A page to choose. The picture is the button. */
export function card(app, scope, page, { thumb = null, words = page.title, cls = '' } = {}) {
  return button(scope, { class: `card ${cls}`, 'aria-label': words, 'data-page': page.id }, () => {
    app.audio.tap();
    app.say(page.say ?? page.title);
    app.go(`page/${page.id}`);
  }, thumb ? h('img', { class: 'thumb', src: thumb, alt: '' }) : preview(page), h('span', { class: 'card-name', 'aria-hidden': 'true' }, words));
}

/** Covers the screen until it is answered. Escape and the backdrop both take the easy way out. */
export function sheet(scope, host, label, kids, { cls = '', leave = null } = {}) {
  const sc = scope.child();
  const before = document.activeElement;
  const box = h('div', { class: `sheet ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' });
  const veil = h('div', { class: 'veil' }, box);
  const close = () => { sc.dispose(); veil.remove(); if (before?.isConnected) before.focus({ preventScroll: true }); };
  const out = () => { close(); leave?.(); };
  box.append(...kids(sc, close).filter(Boolean));
  sc.on(veil, 'click', e => { if (e.target === veil) out(); });
  sc.on(veil, 'keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); out(); }
    if (e.key !== 'Tab') return;
    const stops = [...box.querySelectorAll('button:not(:disabled), a[href], input')].filter(b => b.offsetParent);
    const [first, last] = [stops[0], stops.at(-1)];
    if (!first) return e.preventDefault();
    if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  host.append(veil);
  box.focus({ preventScroll: true });
  return close;
}

/** Puts a stored picture on a canvas. The page's own rules allow no blob addresses. */
export async function hang(canvas, blob) {
  const bmp = await createImageBitmap(blob);
  canvas.width = bmp.width; canvas.height = bmp.height;
  canvas.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close();
}

/** Saves a framed picture outside the browser. A page kept in lighter detail says so in its name. */
export function download(a) {
  return new Promise(done => {
    const reader = new FileReader();
    const name = `${a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}${a.lowRes ? '-lighter-copy' : ''}.png`;
    reader.onload = () => { h('a', { href: reader.result, download: name }).click(); done(); };
    reader.onerror = () => done();
    reader.readAsDataURL(a.png);
  });
}
