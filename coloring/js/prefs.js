// What this part of the site remembers about one child, on this device only.
const NEXT_HELP = 8;   // finished pictures before the lines let go a little more
const MAX_MINE = 8;

export class Prefs {
  #disk; #key; #data;
  /** @param little true for the youngest players, who start with the simplest tools. */
  constructor(disk, who, little) {
    this.#disk = disk;
    this.#key = `coloring:v1:${who}`;
    let saved = null;
    try { saved = JSON.parse(disk.getItem(this.#key)); } catch { /* start afresh */ }
    const d = saved && typeof saved === 'object' ? saved : {};
    this.#data = {
      band: d.band === 'A' || d.band === 'B' ? d.band : little ? 'A' : 'B',
      help: ['grow', 'on', 'off'].includes(d.help) ? d.help : 'grow',
      done: Number.isInteger(d.done) && d.done > 0 ? d.done : 0,
      mine: Array.isArray(d.mine) ? d.mine.filter(m => /^#[0-9a-f]{6}$/.test(m?.hex) && typeof m.name === 'string').slice(0, MAX_MINE) : [],
      hand: d.hand !== false,
      spooky: d.spooky !== false,
    };
  }
  get band() { return this.#data.band; }
  get help() { return this.#data.help; }
  get done() { return this.#data.done; }
  get mine() { return this.#data.mine; }
  get hand() { return this.#data.hand; }
  get spooky() { return this.#data.spooky; }

  /** How far a brush may wander: 1 one place, 2 its neighbours too, 3 the whole drawing, 4 anywhere. */
  get stage() {
    if (this.help !== 'grow') return this.help === 'on' ? 1 : 4;
    return this.band === 'A' ? 1 : Math.min(4, 1 + Math.floor(this.done / NEXT_HELP));
  }
  set(key, value) {
    this.#data[key] = value;
    try { this.#disk.setItem(this.#key, JSON.stringify(this.#data)); } catch { /* storage full or refused */ }
  }
  finished() { this.set('done', this.done + 1); }
  /** Keeps a mixed colour. The oldest one makes room. */
  keep(paint) {
    if (this.mine.some(m => m.hex === paint.hex)) return;
    this.set('mine', [...this.mine, { name: paint.name, hex: paint.hex, mixed: paint.mixed }].slice(-MAX_MINE));
  }
}
