// A new published version has taken over: reload once, at a quiet moment, so old and new files never mix.
// Never on a first install, and never in the middle of a round.
export function reloadOnUpdate({ container, win, doc, busy }) {
  let had = Boolean(container.controller);
  let waiting = false;
  let done = false;
  const reload = () => {
    if (done || !waiting) return;
    done = true;
    win.location.reload();
  };
  const unseen = () => { if (doc.visibilityState === 'hidden' && !busy()) reload(); };
  container.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    waiting = true;
    unseen();
  });
  win.addEventListener('hashchange', reload);
  doc.addEventListener('visibilitychange', unseen);
}
