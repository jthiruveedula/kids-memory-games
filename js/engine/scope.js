// A Scope owns everything a scene borrows: listeners, timers, observers.
// Leaving a scene disposes its scope, so nothing outlives the screen it was made for.
export class Scope {
  #undo = new Set();
  dead = false;

  add(undo) {
    if (this.dead) { undo(); return () => {}; }
    this.#undo.add(undo);
    return () => { if (this.#undo.delete(undo)) undo(); };
  }

  on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    return this.add(() => target.removeEventListener(type, fn, opts));
  }

  after(ms, fn) {
    if (this.dead) return () => {};
    let release;
    const id = setTimeout(() => { release(); fn(); }, ms);
    release = this.add(() => clearTimeout(id));
    return release;
  }

  // Never settles once the scope is disposed: a game awaiting its next beat
  // simply becomes unreachable and is garbage collected, with no abort checks.
  wait(ms) { return new Promise(done => this.after(ms, done)); }

  child() {
    const kid = new Scope();
    const release = this.add(() => kid.dispose());
    kid.add(release);
    return kid;
  }

  get size() { return this.#undo.size; }

  dispose() {
    if (this.dead) return;
    this.dead = true;
    const all = [...this.#undo];
    this.#undo.clear();
    for (const undo of all) undo();
  }
}
