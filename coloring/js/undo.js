// Taking steps back. Paint strokes keep only the small squares they touched;
// a filled part keeps only its old colour.
export const TILE = 128;

// Flat colour packs down to almost nothing; busy squares stay as they are.
export function pack(words) {
  const runs = [];
  for (let i = 0; i < words.length;) {
    let j = i + 1;
    while (j < words.length && words[j] === words[i]) j++;
    runs.push(j - i, words[i]);
    if (runs.length > words.length / 2) return null;
    i = j;
  }
  return Uint32Array.from(runs);
}

export function unpack(runs, words) {
  for (let i = 0, at = 0; i < runs.length; i += 2) words.fill(runs[i + 1], at, at += runs[i]);
  return words;
}

const wordsOf = data => new Uint32Array(data.data.buffer, data.data.byteOffset, data.data.length >> 2);

// Squares of every layer, saved just before they change. A square is known by
// its layer and its place, so one step can cover paint and decoration together.
export class Tiles {
  #layers; #w; #h; #open = null;
  constructor(layers, w, h) { this.#layers = layers; this.#w = w; this.#h = h; }

  begin() { this.#open = new Map(); }

  touch(layer, x, y, w, h) {
    if (!this.#open) return;
    const cols = Math.ceil(this.#w / TILE);
    const rows = Math.ceil(this.#h / TILE);
    for (let r = Math.max(0, Math.floor(y / TILE)); r <= Math.min(rows - 1, Math.floor((y + h) / TILE)); r++) {
      for (let c = Math.max(0, Math.floor(x / TILE)); c <= Math.min(cols - 1, Math.floor((x + w) / TILE)); c++) {
        const key = `${layer}:${r * cols + c}`;
        if (this.#open.has(key)) continue;
        const t = { layer, x: c * TILE, y: r * TILE };
        this.#open.set(key, { ...t, data: this.#read(t) });
      }
    }
  }

  end() {
    const tiles = [...(this.#open?.values() ?? [])];
    this.#open = null;
    for (const t of tiles) t.data = shrink(t.data);
    return { tiles, bytes: tiles.reduce((n, t) => n + size(t.data), 64) };
  }

  // Puts the saved squares back and keeps the ones they replace, so the same step runs both ways.
  swap(step) {
    for (const t of step.tiles) {
      const ctx = this.#layers[t.layer], now = shrink(this.#read(t));
      if (!t.data) ctx.clearRect(t.x, t.y, TILE, TILE);
      else if (t.data.runs) {
        const image = ctx.getImageData(t.x, t.y, t.data.w, t.data.h);
        unpack(t.data.runs, wordsOf(image));
        ctx.putImageData(image, t.x, t.y);
      } else ctx.putImageData(t.data, t.x, t.y);
      t.data = now;
    }
  }

  // An empty square is kept as null.
  #read({ layer, x, y }) {
    const data = this.#layers[layer].getImageData(x, y, Math.min(TILE, this.#w - x), Math.min(TILE, this.#h - y));
    return wordsOf(data).some(Boolean) ? data : null;
  }
}

function shrink(data) {
  const runs = data && pack(wordsOf(data));
  return runs ? { runs, w: data.width, h: data.height } : data;
}
const size = d => !d ? 0 : d.runs ? d.runs.byteLength : d.data.length;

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
