// Settings for the adult in the room, behind a three-second hold.
import { button, h } from '../../js/engine/dom.js';
import { gate } from '../../js/gate.js';
import { download, sheet } from './parts.js';

const MB = 1e6, GAP = 700;   // browsers drop downloads that come too close together

export function grownups(app, scope, host) {
  const { prefs, store } = app;
  // The hold keeps small taps out; the question keeps out a child who has learnt to hold.
  const settings = (sc, close) => {
    const choice = (title, note, now, options, set) => {
      const row = h('div', { class: 'options', role: 'group', 'aria-label': title });
      row.append(...options.map(([value, label]) => button(sc, { class: 'btn quiet', 'aria-pressed': String(value === now) }, b => {
        for (const o of row.children) o.setAttribute('aria-pressed', String(o === b));
        set(value); app.audio.unlock(); app.audio.tap();
      }, label)));
      return h('section', {}, h('h3', {}, title), note ? h('p', {}, note) : null, row);
    };
    const onOff = [[true, 'On'], [false, 'Off']];
    const unfinished = h('section', { hidden: true }, h('h3', {}, 'Start a page fresh'), h('p', {}, 'Takes the unfinished colouring off a page. Framed pictures stay.'));
    app.gallery.unfinished(app.who).then(list => {
      if (!list.length) return;
      unfinished.hidden = false;
      unfinished.append(h('div', { class: 'options' }, list.map(w => button(sc, { class: 'btn quiet' }, async b => {
        try { await app.gallery.forget(app.who, w.pageId); b.remove(); } catch (e) { console.warn(e); }
      }, w.title))),
        button(sc, { class: 'btn quiet' }, async b => {
          for (const w of list) await app.gallery.forget(app.who, w.pageId);
          b.parentElement.hidden = true;
        }, 'All of these pages'));
    });
    // A full shelf is for a grown-up to tidy. It never stops a child from keeping a picture.
    const full = h('section', { hidden: true }, h('h3', {}, 'Make room'));
    app.gallery.room().then(({ bytes, extra }) => {
      if (!extra.length) return;
      full.hidden = false;
      const note = h('p', { role: 'status' }, `Pictures on this device use ${Math.round(bytes / MB)} MB. Save copies of the ${extra.length} oldest, then take them down. Pictures with a heart stay.`);
      const clear = button(sc, { class: 'btn quiet', disabled: true }, async b => {
        b.disabled = true;
        try { for (const a of extra) await app.gallery.remove(a.id); note.textContent = 'There is room again.'; }
        catch (e) { console.warn(e); b.disabled = false; }
      }, 'Copies are safe, take them down');
      const save = button(sc, { class: 'btn' }, async b => {
        b.disabled = true;
        for (const a of extra) { await download(a); await new Promise(done => setTimeout(done, GAP)); }
        b.disabled = false; clear.disabled = false;
      }, 'Save copies');
      full.append(note, h('div', { class: 'options' }, save, clear));
    });
    return [
      choice('Tools', 'Simple suits two and three. More brushes suits four and up. Everything suits seven and up.', prefs.band, [['A', 'Simple'], ['B', 'More brushes'], ['C', 'Everything']], v => prefs.set('band', v)),
      choice('Help staying inside the lines', 'Growing help lets go a little after every eight framed pictures. With simple tools it stays on.', prefs.help, [['grow', 'Growing'], ['on', 'Always'], ['off', 'Never']], v => prefs.set('help', v)),
      prefs.done ? h('section', {}, button(sc, { class: 'btn quiet' }, b => { prefs.set('done', 0); b.disabled = true; }, 'Start growing help again')) : null,
      choice('Show me hand', 'A hand that shows how to colour, only when asked.', prefs.hand, onOff, v => prefs.set('hand', v)),
      choice('Halloween pages', null, prefs.spooky, onOff, v => prefs.set('spooky', v)),
      choice('Sound', null, store.settings.sound, onOff, v => store.set('sound', v)),
      choice('Voice', null, store.settings.voice, onOff, v => store.set('voice', v)),
      choice('Quieter', null, store.settings.quiet, onOff, v => store.set('quiet', v)),
      full,
      unfinished,
      h('p', {}, 'Pictures stay on this device. Nothing is sent anywhere.'),
    ];
  };
  sheet(scope, host, 'For grown-ups', (sc, close) => {
    const body = h('div', { class: 'grown' });
    gate(body, sc, () => body.replaceChildren(...settings(sc, close).filter(Boolean)));
    return [h('h2', {}, 'For grown-ups'), body, button(sc, { class: 'btn' }, () => { close(); app.go(''); }, 'Close')];
  }, { cls: 'settings', leave: () => app.go('') });
}
