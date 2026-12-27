// Taking steps back. Paint strokes keep only the small squares they touched;
// a filled part keeps only its old colour.
export const TILE = 128;

// Squares of one layer, saved just before they change.
export class Tiles {
  #ctx; #w; #h; #open = null;
  constructor(ctx, w, h) { this.#ctx = ctx; this.#w = w; this.#h = h; }

  begin() { this.#open = new Map(); }

  touch(x, y, w, h) {
    if (!this.#open) return;
    const cols = Math.ceil(this.#w / TILE);
    const rows = Math.ceil(this.#h / TILE);
    for (let r = Math.max(0, Math.floor(y / TILE)); r <= Math.min(rows - 1, Math.floor((y + h) / TILE)); r++) {
      for (let c = Math.max(0, Math.floor(x / TILE)); c <= Math.min(cols - 1, Math.floor((x + w) / TILE)); c++) {
        const i = r * cols + c;
        if (!this.#open.has(i)) this.#open.set(i, { x: c * TILE, y: r * TILE, data: this.#read(c * TILE, r * TILE) });
      }
    }
  }

  end() {
    const tiles = [...this.#open.values()];
    this.#open = null;
    return { tiles, bytes: tiles.reduce((n, t) => n + (t.data ? t.data.data.length : 0), 64) };
  }

  // Puts the saved squares back and keeps the ones they replace, so the same step runs both ways.
  swap(step) {
    for (const t of step.tiles) {
      const now = this.#read(t.x, t.y);
      if (t.data) this.#ctx.putImageData(t.data, t.x, t.y);
      else this.#ctx.clearRect(t.x, t.y, TILE, TILE);
      t.data = now;
    }
  }

  // An empty square is kept as null.
  #read(x, y) {
    const data = this.#ctx.getImageData(x, y, Math.min(TILE, this.#w - x), Math.min(TILE, this.#h - y));
    const words = new Uint32Array(data.data.buffer, data.data.byteOffset, data.data.length >> 2);
    return words.some(Boolean) ? data : null;
  }
}

export class History {
  #back = []; #forward = []; #cap; #bytes; #floor;
  constructor({ cap = 30, bytes = 24e6, floor = 20 } = {}) { this.#cap = cap; this.#bytes = bytes; this.#floor = floor; }
  get canUndo() { return this.#back.length > 0; }
  get canRedo() { return this.#forward.length > 0; }
  get size() { return this.#back.length; }

  // A step is { swap(back), bytes }.
  push(step) {
    this.#forward = [];
    this.#back.push(step);
    let bytes = this.#back.reduce((n, s) => n + s.bytes, 0);
    while (this.#back.length > this.#cap || (bytes > this.#bytes && this.#back.length > this.#floor)) bytes -= this.#back.shift().bytes;
  }
  undo() { return this.#move(this.#back, this.#forward, true); }
  redo() { return this.#move(this.#forward, this.#back, false); }
  clear() { this.#back = []; this.#forward = []; }

  #move(from, to, back) {
    const step = from.pop();
    if (!step) return false;
    step.swap(back);
    to.push(step);
    return true;
  }
}

// Lets the first tap through at once and fast repeats only every `gap` ms.
export function pacer(gap = 400) {
  let last = -Infinity;
  return now => {
    if (now - last < gap) return false;
    last = now;
    return true;
  };
}
