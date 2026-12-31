// A child's own gallery: one framed picture to a row, newest first.
import { button, h, hold, pic } from '../../js/engine/dom.js';
import { driveCard, drives } from './drive.js';
import { gate } from '../../js/gate.js';
import { allowed } from './catalog.js';
import { icon } from './icons.js';
import { download, hang, house, sheet } from './parts.js';
import { keepButtons } from './share.js';

export function gallery(app, scope) {
  const wall = h('div', { class: 'wall' });
  const el = h('main', { class: 'screen gallery' }, h('header', { class: 'top' }, house('#', 'Back'), h('h1', { tabindex: '-1' }, 'My Pictures')), wall);

  async function load() {
    const [framed, going] = await Promise.all([app.gallery.pictures(app.who), app.gallery.unfinished(app.who)]);
    const rows = [
      // A page that already hangs has one entry; its framed picture leads back to the painting.
      ...going.filter(w => allowed(app.catalog.page(w.pageId), app.prefs) && !framed.some(a => a.pageId === w.pageId)).map(w => row(w, 'Painting', 'crayon', () => { app.audio.tap(); app.go(`page/${w.pageId}`); })),
      ...framed.map(a => row(a, 'Framed', 'frame', () => look(a, going.some(w => w.pageId === a.pageId) && allowed(app.catalog.page(a.pageId), app.prefs)))),
    ];
    wall.replaceChildren(...(rows.length ? rows : [h('div', { class: 'lost' }, pic('whale'), h('p', {}, 'Your pictures will hang here.'))]),
      button(scope, { class: 'btn wide' }, () => { app.audio.tap(); app.go('pick'); }, icon('pages'), 'Pick a page'));
  }
  const row = (a, label, art, act) => button(scope, { class: 'framed-row', 'aria-label': `${a.title}, ${label}` }, act,
    h('span', { class: 'framed' }, h('img', { src: a.thumb, alt: '', width: 320, height: 240 })), h('span', { class: 'card-name', 'aria-hidden': 'true' }, icon(art), label));

  function look(a, more) {
    app.audio.tap(); app.say(a.title);
    const view = h('canvas', { role: 'img', 'aria-label': a.title });
    sheet(scope, el, a.title, (sc, close) => {
      const side = h('div', { class: 'look-side' });
      // A car drives and a creature moves here too, cut from the kept picture.
      hang(view, a.png).then(() => {
        if (sc.dead || !drives(a.pageId)) return;
        try {
          const card = driveCard(a.pageId, view, sc);
          sc.on(card.querySelector('.drive') || card, 'click', () => app.audio.tap());
          side.prepend(card);
        } catch (e) { console.warn(e); }
      }, () => view.replaceWith(h('img', { src: a.thumb, alt: a.title })));
      const heart = button(sc, { class: 'big heart', 'aria-label': 'A favourite', 'aria-pressed': String(a.isFavorite) }, b => {
        a.isFavorite = !a.isFavorite;
        b.setAttribute('aria-pressed', String(a.isFavorite));
        app.audio.tap();
        app.gallery.like(a.id, a.isFavorite).catch(e => console.warn(e));
      }, icon('heart'));
      // The hold keeps small taps out; the question keeps out a child who has learnt to hold.
      const tools = h('div', { class: 'row' }, hold(sc, { class: 'btn quiet' }, 3000, () => {
        const body = h('div', { class: 'grown' });
        tools.replaceChildren(body);
        gate(body, sc, () => tools.replaceChildren(
          button(sc, { class: 'btn quiet' }, async () => { try { await app.gallery.remove(a.id); } catch (e) { console.warn(e); } close(); load(); }, pic('trash'), 'Take down')));
      }, pic('lock'), 'Grown-ups: hold'));
      const keep = keepButtons(sc, { png: a.png, title: a.title, save: () => download(a), tap: () => app.audio.tap(), say: app.say });
      side.append(h('div', { class: 'keep' }, ...keep),
        h('div', { class: 'row' }, button(sc, { class: 'big', 'aria-label': 'Back to my pictures' }, () => { app.audio.tap(); close(); }, pic('back')), heart,
          more && button(sc, { class: 'big', 'aria-label': 'Keep painting' }, () => { app.audio.tap(); close(); app.go(`page/${a.pageId}`); }, icon('crayon'))), tools);
      return [h('div', { class: 'framed' }, view), side];
    }, { cls: 'look' });
  }
  return { el, title: 'My Pictures', ready: load };
}
