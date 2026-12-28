// Added to the page by the Android build. It stands in for what a phone's web view does not do:
// printing, saving a picture, and going quiet when the app is put away.
(() => {
  // Below version 88 the pages cannot run, so say so instead of leaving an empty screen.
  // This file must stay readable by those old versions: no ?. or ??, here.
  if (!CSS.supports('selector(:where(a))')) {
    window.location.replace('../__app/update.html');
    return;
  }

  // From 88 up, a web view that has not been updated still lacks a few newer helpers.
  const add = (on, name, value) => { if (!on[name]) Object.defineProperty(on, name, { value, configurable: true, writable: true }); };
  const at = function (i) { return this[i < 0 ? this.length + Math.trunc(i) : Math.trunc(i)]; };
  add(Object, 'hasOwn', (o, key) => Object.prototype.hasOwnProperty.call(o, key));
  add(Array.prototype, 'at', at);
  add(String.prototype, 'at', at);
  add(Array.prototype, 'findLast', function (test, that) {
    for (let i = this.length - 1; i >= 0; i--) if (test.call(that, this[i], i, this)) return this[i];
  });
  add(window, 'structuredClone', value => JSON.parse(JSON.stringify(value)));   // only plain settings are cloned

  // Without cqw and cqh (before version 105) the paper is sized here: the largest 4 by 3 that fits.
  if (!CSS.supports('width', '1cqw')) {
    const fit = new ResizeObserver(all => {
      for (const { target, contentRect: r } of all) {
        const paper = target.querySelector('.paper');
        if (paper) paper.style.width = `${Math.min(r.width, r.height * 4 / 3)}px`;
      }
    });
    new MutationObserver(() => document.querySelectorAll('.room').forEach(room => fit.observe(room)))
      .observe(document, { childList: true, subtree: true });
  }

  const native = window.Android;
  if (!native) return;

  window.print = () => native.print();

  // "Save copies" waits for each picture, and a failed one never answers. Remember the button to free it.
  let saving = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && b.textContent === 'Save copies') saving = b;
  }, true);

  // "Save a copy" clicks a link holding the picture. If it cannot be written, throwing here means
  // the caller never hears "done", so pictures are never offered for removal without a copy.
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const data = 'data:image/png;base64,';
    if (!this.download || !this.href.startsWith(data)) return click.call(this);
    if (native.save(this.download, this.href.slice(data.length))) return;
    if (saving) saving.disabled = false;
    throw new Error('not saved');
  };

  const sounds = [];
  const Sound = window.AudioContext;
  if (Sound) window.AudioContext = class extends Sound { constructor(...a) { super(...a); sounds.push(this); } };
  window.__app = {
    pause() { for (const s of sounds) s.suspend(); if (window.speechSynthesis) window.speechSynthesis.cancel(); },
    resume() { for (const s of sounds) s.resume(); },
  };
})();
