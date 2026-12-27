// What this part of the site remembers about one child, on this device only.
// Switches are small and needed at once, so they sit in local storage.
// Mixed, recent and pinned colours live in the picture database and arrive a moment later.
const NEXT_HELP = 8;   // finished pictures before the lines let go a little more
const MAX_MINE = 8, RECENT = 4, PINNED = 6;
const real = p => (/^#[0-9a-f]{6}$/.test(p?.hex) || p?.hex === 'rainbow' || p?.hex === 'glitter' || p?.hex === 'glow') && typeof p.name === 'string';
const plain = ({ name, hex, mixed = 0 }) => ({ name, hex, mixed });

export class Prefs {
  #disk; #key; #data; #who; #home = null; #old;
  mine = []; recents = []; pinned = [];
  widths = { brush: 1, rub: 1 };   // thin, middle or thick, for the brush and for the eraser
  /** @param little true for the youngest players, who start with the simplest tools and no spooky pages.
   *  @param size the profile's age group, which picks the tools until a grown-up does. */
  constructor(disk, who, little, size) {
    this.#disk = disk;
    this.#who = who;
    this.#key = `coloring:v1:${who}`;
    let saved = null;
    try { saved = JSON.parse(disk.getItem(this.#key)); } catch { /* start afresh */ }
    const d = saved && typeof saved === 'object' ? saved : {};
    // Band and spooky are saved only once chosen. Older saves wrote the defaults too, so there
    // only a value that differs from the old default counts as a grown-up's choice.
    const bandSet = ['A', 'B', 'C'].includes(d.band) && (d.bandSet === true || d.band !== (little ? 'A' : 'B'));
    const spookySet = d.spooky === false || (d.spooky === true && d.spookySet === true);
    this.#data = {
      band: bandSet ? d.band : little ? 'A' : ['big', 'teen'].includes(size) ? 'C' : 'B',
      help: ['grow', 'on', 'off'].includes(d.help) ? d.help : 'grow',
      done: Number.isInteger(d.done) && d.done > 0 ? d.done : 0,
      hand: d.hand !== false,
      studio: d.studio === true,
      spooky: spookySet ? d.spooky : !little,
      bandSet,
      spookySet,
    };
    // Colours mixed before they had a home in the database.
    this.#old = Array.isArray(d.mine) ? d.mine.filter(real).slice(0, MAX_MINE).map(plain) : [];
    this.mine = [...this.#old];
  }
  /** Fetches this child's colours, and moves in any that were saved the old way. */
  async load(home) {
    const [mixes, colours] = await Promise.all([home.mixes(this.#who), home.settings(this.#who)]);
    this.#home = home;
    const known = new Set(mixes.map(m => m.hex));
    this.mine = [...mixes.filter(real).map(plain), ...this.mine.filter(m => !known.has(m.hex))].slice(-MAX_MINE);
    this.recents = (colours?.recents ?? []).filter(real).slice(0, RECENT);
    this.pinned = (colours?.pinned ?? []).filter(real).slice(0, PINNED);
    for (const kind of ['brush', 'rub']) if ([0, 1, 2].includes(colours?.widths?.[kind])) this.widths[kind] = colours.widths[kind];
    if (!this.#old.length) return;
    try {
      let at = 1;
      for (const m of this.#old) if (!known.has(m.hex)) await home.keepMix(this.#who, { ...m, at: at++ });
      this.#old = [];
      this.#write();
    } catch { /* they stay where they were, and move next time */ }
  }
  get band() { return this.#data.band; }
  get help() { return this.#data.help; }
  get done() { return this.#data.done; }
  get hand() { return this.#data.hand; }
  get studio() { return this.#data.studio; }
  /** The tools and pages on offer: Studio brings them all, whatever the band. */
  get kit() { return this.studio ? 'C' : this.band; }
  get spooky() { return this.#data.spooky; }

  /** How far a brush may wander: 1 one place, 2 its neighbours too, 3 the whole drawing, 4 anywhere. */
  get stage() {
    if (this.help !== 'grow') return this.help === 'on' ? 1 : 4;
    return this.band === 'A' ? 1 : Math.min(4, 1 + Math.floor(this.done / NEXT_HELP));
  }
  set(key, value) {
    this.#data[key] = value;
    if (key === 'band' || key === 'spooky') this.#data[`${key}Set`] = true;
    this.#write();
  }
  #write() {
    const all = this.#old.length ? { ...this.#data, mine: this.#old } : { ...this.#data };
    for (const key of ['band', 'spooky']) if (!all[`${key}Set`]) { delete all[key]; delete all[`${key}Set`]; }
    try { this.#disk.setItem(this.#key, JSON.stringify(all)); } catch { /* storage full or refused */ }
  }
  finished() { this.set('done', this.done + 1); }
  /** Keeps a mixed colour. The oldest one makes room. */
  keep(paint) {
    if (this.mine.some(m => m.hex === paint.hex)) return;
    const all = [...this.mine, plain(paint)];
    this.mine = all.slice(-MAX_MINE);
    this.#home?.keepMix(this.#who, paint).catch(() => {});
    for (const m of all.slice(0, -MAX_MINE)) this.#home?.dropMix(this.#who, m.hex).catch(() => {});
  }
  /** The colours just used, newest first. */
  used(paint) {
    if (this.recents[0]?.hex === paint.hex) return;
    this.recents = [plain(paint), ...this.recents.filter(p => p.hex !== paint.hex)].slice(0, RECENT);
    this.#colours();
  }
  isPinned(paint) { return this.pinned.some(p => p.hex === paint.hex); }
  /** Pins a colour, or lets it go again. The oldest pin makes room. */
  pin(paint) {
    this.pinned = this.isPinned(paint) ? this.pinned.filter(p => p.hex !== paint.hex) : [...this.pinned, plain(paint)].slice(-PINNED);
    this.#colours();
  }
  /** How thick the brush or the eraser draws: 0 thin, 1 middle, 2 thick. */
  setWidth(kind, index) {
    if (!(kind in this.widths) || ![0, 1, 2].includes(index)) return;
    this.widths[kind] = index;
    this.#colours();
  }
  #colours() { this.#home?.set(this.#who, { recents: this.recents, pinned: this.pinned, widths: { ...this.widths } }).catch(() => {}); }
}
