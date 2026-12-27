// Settings for the adult in the room, behind a three-second hold.
import { button, h } from '../../js/engine/dom.js';
import { sheet } from './parts.js';

export function grownups(app, scope, host) {
  const { prefs, store } = app;
  sheet(scope, host, 'For grown-ups', (sc, close) => {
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
      }, w.title))));
    });
    return [
      h('h2', {}, 'For grown-ups'),
      choice('Tools', 'Simple suits two and three. More brushes suits four and up.', prefs.band, [['A', 'Simple'], ['B', 'More brushes']], v => prefs.set('band', v)),
      choice('Help staying inside the lines', 'Growing help lets go a little after every eight framed pictures. With simple tools it stays on.', prefs.help, [['grow', 'Growing'], ['on', 'Always'], ['off', 'Never']], v => prefs.set('help', v)),
      prefs.done ? h('section', {}, button(sc, { class: 'btn quiet' }, b => { prefs.set('done', 0); b.disabled = true; }, 'Start growing help again')) : null,
      choice('Show me hand', 'A hand that shows how to colour, only when asked.', prefs.hand, onOff, v => prefs.set('hand', v)),
      choice('Halloween pages', null, prefs.spooky, onOff, v => prefs.set('spooky', v)),
      choice('Sound', null, store.settings.sound, onOff, v => store.set('sound', v)),
      choice('Voice', null, store.settings.voice, onOff, v => store.set('voice', v)),
      choice('Quieter', null, store.settings.quiet, onOff, v => store.set('quiet', v)),
      unfinished,
      h('p', {}, 'Pictures stay on this device. Nothing is sent anywhere.'),
      button(sc, { class: 'btn' }, () => { close(); app.go(''); }, 'Close'),
    ];
  }, { cls: 'settings', leave: () => app.go('') });
}
