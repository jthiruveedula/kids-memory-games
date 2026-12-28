// Keeping a finished picture: save it here, or hand it to the device's own share sheet.
// Nothing is uploaded and nothing is asked of anyone else.
import { button, h, hold, pic } from '../../js/engine/dom.js';
import { icon } from './icons.js';

export const SENT_LINE = 'It is saved. You can send it from your photos or files.';

/** The page's title as a plain file name. Never a name from the child. */
export function fileName(title) {
  const plain = String(title ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return `${plain.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'picture'}.png`;
}

export const asFile = (blob, title, Kind = globalThis.File) => new Kind([blob], fileName(title), { type: 'image/png' });

/** Whether this device will take a picture file in its share sheet. */
export function canShareFile(file, nav = globalThis.navigator) {
  try { return typeof nav?.share === 'function' && Boolean(nav.canShare?.({ files: [file] })); } catch { return false; }
}

/** Call straight from a press: some browsers forget the press after any waiting.
    Answers 'shared', 'closed' (the sheet was put away) or 'saved' (saved instead). */
export async function shareFile(file, { nav = globalThis.navigator, save }) {
  if (canShareFile(file, nav)) {
    try { await nav.share({ files: [file] }); return 'shared'; } catch (error) {
      if (error?.name === 'AbortError') return 'closed';
      console.warn('Could not share this picture', error);
    }
  }
  await save();
  return 'saved';
}

/** The Save and Share buttons for one picture. Share is a grown-up's: it is held first, then tapped. */
export function keepButtons(scope, { png, title, save, tap, say }) {
  const file = asFile(png, title);      // made now, so that nothing is waited for at the press
  const note = h('p', { class: 'keep-note', role: 'status' });
  const row = h('div', { class: 'keep-row' },
    button(scope, { class: 'btn quiet keep-save' }, () => { tap(); save(); }, icon('save'), 'Save'));
  if (canShareFile(file)) {
    const ask = hold(scope, { class: 'btn quiet keep-share', 'aria-label': 'Share. Grown-ups: press and hold for three seconds' }, 3000, () => {
      // The share sheet only opens from a fresh press, so the hold uncovers the button that sends.
      const send = button(scope, { class: 'btn keep-share', 'aria-label': 'Send the picture' }, async () => {
        if (await shareFile(file, { save }) !== 'saved') return;
        note.textContent = SENT_LINE; say(SENT_LINE);
      }, icon('share'), 'Send');
      // A key still held down from the hold must not send by itself.
      scope.on(send, 'keydown', e => { if (e.repeat) e.preventDefault(); });
      ask.replaceWith(send);
      send.focus({ preventScroll: true });
    }, icon('share'), 'Share', pic('lock', 'keep-lock'));
    row.append(ask);
  }
  return [row, note];
}
