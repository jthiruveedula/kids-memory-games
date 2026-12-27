// One sheet of paper, for a grown-up to print. The browser's own print window does the rest.
import { button, h } from '../../js/engine/dom.js';
import { gate } from '../../js/gate.js';
import { icon } from './icons.js';
import { sheet } from './parts.js';

export function printSheet(scope, host, shot, leave) {
  sheet(scope, host, 'Print this page', (sc, close) => {
    let page = null;
    const tidy = () => { page?.remove(); page = null; };
    sc.add(tidy);      // some browsers never say when printing ended, so the sheet stays until this closes
    const send = clean => {
      tidy();
      page = h('div', { class: 'print-page', 'aria-hidden': 'true' }, shot(clean));
      document.body.append(page);
      window.print();
    };
    const body = h('div', { class: 'grown' });
    gate(body, sc, () => body.replaceChildren(h('div', { class: 'after' },
      button(sc, { class: 'card' }, () => send(true), icon('pages', 'thumb'), h('span', { class: 'card-name' }, 'Clean page')),
      button(sc, { class: 'card' }, () => send(false), icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'My painting')))));
    return [h('h2', {}, 'Print this page'), body, button(sc, { class: 'btn' }, () => { close(); leave(); }, 'Close')];
  }, { cls: 'settings', leave });
}
