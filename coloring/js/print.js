// One sheet of paper, for a grown-up to print. The browser's own print window does the rest.
import { button, h } from '../../js/engine/dom.js';
import { gate } from '../../js/gate.js';
import { PAPERS, chooser, craftPage } from './crafts.js';
import { sheet } from './parts.js';

// Asks the printer for this paper, standing up. Answers with the way to take the asking back.
function askFor(paper) {
  const css = document.styleSheets[0];
  try {
    const rule = css.cssRules[css.insertRule(`@page { size: ${PAPERS[paper].size} portrait; }`, css.cssRules.length)];
    return () => { const i = [...css.cssRules].indexOf(rule); if (i >= 0) css.deleteRule(i); };
  } catch { return () => {}; }   // the print window still has its own paper choice
}

/** `shot(clean)` answers with the picture on a canvas: `clean` is the lines alone. */
export function printSheet(scope, host, shot, leave) {
  sheet(scope, host, 'Print this page', (sc, close) => {
    let page = null, unask = null;
    const tidy = () => {
      // Zero-size canvases hand their memory back at once on phones.
      for (const c of page?.querySelectorAll('canvas') ?? []) c.width = 0;
      page?.remove(); unask?.(); page = unask = null;
    };
    sc.add(tidy);      // some browsers never say when printing ended, so the sheet stays until this closes
    const send = (kind, paper, clean) => {
      tidy();
      unask = askFor(paper);
      const picture = kind === 'chart' ? null : shot(clean);
      const made = kind === 'page' ? picture : craftPage(kind, paper, picture);
      if (picture && kind !== 'page') picture.width = 0;      // the sheet has its own copies
      page = h('div', { class: 'print-page', 'aria-hidden': 'true' }, made);
      document.body.append(page);
      window.print();
    };
    const body = h('div', { class: 'grown' });
    gate(body, sc, () => body.replaceChildren(chooser(sc, send)));
    return [h('h2', {}, 'Print this page'), body, button(sc, { class: 'btn' }, () => { close(); leave(); }, 'Close')];
  }, { cls: 'settings', leave });
}
