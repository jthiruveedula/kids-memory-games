// What the page says aloud. It notices what the child did; it never grades it.
const PAINT = {
  red: ['You chose bright red!', 'Red, like a ladybird!'],
  orange: ['You chose warm orange!', 'Orange, like a carrot!'],
  yellow: ['You chose the sunny yellow!', 'Yellow, like a duckling!'],
  green: ['You chose leafy green!', 'Green, like a frog!'],
  blue: ['You chose deep blue!', 'Blue, like the sea!'],
  purple: ['You chose purple!', 'Purple, like a plum!'],
  pink: ['You chose pink!', 'Pink, like a seashell!'],
  black: ['You chose black, like the night sky!'],
};
export const LINES = {
  parts: ['You are filling lots of places.', 'Look how much colour is there now!', 'You are taking your time with this one.'],
  strokes: ['Swish, swish! What a lot of lines.', 'Your hand is going all the way across!'],
  many: ['So many colours in one picture!', 'You keep trying new colours.'],
  mixed: 'You mixed two colours. Look what happened!',
  change: "You can keep changing it. It's your picture.",
  ask: 'Shall we put it in a frame, or keep painting?',
  framed: 'Your picture is in its frame. It lives in My Pictures now.',
  wash: 'Wash the page? Your picture goes on your wall first.',
  unkept: 'This picture could not be kept here. Save it or share it now.',
  washed: 'A clean page! Your picture is in My Pictures.',
  kept: 'Your picture is staying right here.',
  tired: 'That colour is all mixed up already. Pick a new one!',
  calm: 'Listen to the soft sea. In, and out.',
};
export const colourLine = (name, rng) => { const l = PAINT[name]; return l ? l[Math.floor(rng() * l.length)] : null; };
export const welcomeBack = title => `Here's your ${title.toLowerCase()}! Want to add more?`;

// Kind words are rare on purpose: at most one every `gap`, and never during a stroke.
export class Noticer {
  #say; #now; #rng; #next; #colour = null; #used = new Set(); #fills = 0; #strokes = 0; #undos = []; #calmed = false;
  constructor(say, rng = Math.random, now = () => performance.now()) {
    this.#say = say; this.#rng = rng; this.#now = now; this.#next = now() + 12e3;
  }
  #pick(list) { return list[Math.floor(this.#rng() * list.length)]; }
  #tell(line) {
    const t = this.#now();
    if (!line || t < this.#next) return false;
    this.#next = t + 6e4 + this.#rng() * 3e4;
    this.#say(line);
    return true;
  }
  chose(name) { this.#colour = name; }
  did(kind) {
    if (this.#colour) this.#used.add(this.#colour);
    if (kind === 'fill') this.#fills++; else this.#strokes++;
    const lines = [colourLine(this.#colour, this.#rng)];
    if (this.#used.size >= 5) lines.push(this.#pick(LINES.many));
    if (this.#fills >= 6) lines.push(this.#pick(LINES.parts));
    if (this.#strokes >= 6) lines.push(this.#pick(LINES.strokes));
    if (this.#tell(this.#pick(lines.filter(Boolean)))) this.#fills = this.#strokes = 0;
  }
  // Many undos in a minute can mean worry. Say once that changing is fine.
  undid() {
    const t = this.#now();
    this.#undos = [...this.#undos.filter(u => t - u < 6e4), t];
    if (this.#undos.length <= 8 || this.#calmed) return;
    this.#calmed = true;
    this.#say(LINES.change);
    this.#next = t + 6e4;
  }
}

// Offers a frame after a good while, at most twice a picture, and never closes anything.
export class FrameAsk {
  #left = 2; #at;
  constructor(band, now) { this.#at = now + (band !== 'A' ? 8 : 4) * 6e4; }
  due(now) {
    if (this.#left < 1 || now < this.#at) return false;
    this.#left--;
    this.#at = now + 5 * 6e4;
    return true;
  }
}
