// What a browser does for the page and a web view does not. Runs before the page's own code.
// The native side answers on the "colouring" handler.
(() => {
  const native = message => window.webkit.messageHandlers.colouring.postMessage(message);

  window.print = () => { native({ type: 'print' }); };

  // Saving a picture: the page clicks a download link; the app offers the share sheet instead.
  let waiting = 0, failed = false;
  const plain = window.HTMLElement.prototype.click;
  window.HTMLAnchorElement.prototype.click = function () {
    const name = this.getAttribute('download'), href = this.getAttribute('href') ?? '';
    const head = 'data:image/png;base64,';
    if (!name || !href.startsWith(head)) return plain.call(this);
    waiting++;
    Promise.resolve(native({ type: 'save', name, data: href.slice(head.length) }))
      .then(ok => ok === true, () => false)
      .then(ok => { waiting--; if (!ok) failed = true; });
  };

  // Pictures must not come down until their copies are really saved.
  // These words are the buttons in coloring/js/grownups.js.
  window.addEventListener('click', e => {
    const words = e.target.closest?.('button')?.textContent.trim();
    if (words === 'Save copies') failed = false;
    else if (words === 'Copies are safe, take them down' && (waiting || failed)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      native({ type: 'notsaved' });
    }
  }, true);

  // No vibration on iPhone: a light tap of the motor stands in.
  Object.defineProperty(window.navigator, 'vibrate', {
    configurable: true,
    value: pattern => { if ([pattern].flat().some(ms => ms > 0)) native({ type: 'buzz' }); return true; },
  });

  // Keep hold of the page's sound so the app can rest it.
  const sounds = [];
  for (const name of ['AudioContext', 'webkitAudioContext']) {
    const Plain = window[name];
    if (Plain) window[name] = class extends Plain { constructor(...a) { super(...a); sounds.push(this); } };
  }
  const quietly = p => p?.catch?.(() => {});
  window.colouringPause = () => { window.speechSynthesis?.cancel(); for (const c of sounds) quietly(c.suspend()); };
  window.colouringResume = () => { for (const c of sounds) quietly(c.resume()); };

  // "Back to all the games" leads nowhere in this app. Its place in the row stays.
  window.addEventListener('load', () => {
    const css = window.document.styleSheets[0];
    css?.insertRule('a.house[href="../"] { visibility: hidden; }', css.cssRules.length);
  });
})();
