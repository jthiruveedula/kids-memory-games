// All sound is synthesised, so there are no audio files to load.
export const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // C pentatonic: every order sounds good

// Each game has its own small instrument: wave, partials as [ratio, share], and how long it rings.
const VOICES = {
  shells: { type: 'sine', partials: [[1, 1], [3, .12]], ring: 1.3 },        // glass bubbles
  frogs: { type: 'triangle', partials: [[1, 1], [.5, .55]], ring: .8 },      // round wooden croak
  fireflies: { type: 'sine', partials: [[1, 1], [4, .1]], ring: 1.8 },       // music box
  magpie: { type: 'triangle', partials: [[1, 1], [2, .2]], ring: .7 },       // tin whistle
  bridge: { type: 'sine', partials: [[1, 1], [4, .22]], ring: .5 },          // marimba planks
  crab: { type: 'triangle', partials: [[1, 1], [3, .16]], ring: .4 },        // clicky claws
  bottles: { type: 'sine', partials: [[1, 1], [2, .35]], ring: 1 },          // blown bottle
  moth: { type: 'sine', partials: [[1, .8], [1.5, .3]], ring: 1.5 },         // soft fifths
  cars: { type: 'triangle', partials: [[1, 1], [2, .25]], ring: .8 },        // toy xylophone
  maths: { type: 'sine', partials: [[1, 1], [4, .18]], ring: .8 },           // marimba
  physics: { type: 'sine', partials: [[1, 1], [2.76, .25]], ring: .6 },       // struck wooden block
  colour: { type: 'sine', partials: [[1, 1], [2, .15], [3, .08]], ring: 1.6 }, // water glasses
};
const HOME = { type: 'triangle', partials: [[1, 1], [.5, .4]], ring: 1 };
// Each family's own four notes when something is finished, as steps on the scale.
export const MOTIFS = { home: [0, 2, 3, 5], cars: [3, 3, 5, 7], maths: [0, 1, 2, 4], physics: [5, 3, 1, 0], colour: [2, 4, 3, 7] };
export const pitch = i => SCALE[i % SCALE.length] * 2 ** Math.min(2, Math.floor(i / SCALE.length)); // climbs, never wraps down

// A voice on the device comes first. Only without one does an online voice read, and it may send
// the line to the browser's speech service, so spoken lines never hold a child's nickname.
export function pickVoice(voices) {
  const en = voices.filter(v => /^en\b/i.test(v.lang ?? ''));
  const near = en.filter(v => v.localService);
  return near.find(v => /samantha|karen|moira|serena|zira|aria/i.test(v.name)) ?? near[0] ?? en[0] ?? null;
}

// Small ears: an overtone above 1,800 Hz drops by octaves until it is below.
export function soften(freq, gentle) {
  while (gentle && freq > 1800) freq /= 2;
  return freq;
}

export class Audio {
  gentle = false; // set for babies and in calm mode: no bright ringing
  #ctx = null; #voice = null; #out = null; #bus = null; #timbre = HOME; #family = 'home';
  constructor(settings) {
    this.settings = settings;
    const synth = globalThis.speechSynthesis;
    if (synth) {
      const choose = () => {
        this.#voice = pickVoice(synth.getVoices());
      };
      choose();
      synth.addEventListener?.('voiceschanged', choose);
    }
  }
  unlock() {
    if (!this.settings.sound) return;
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    if (!this.#ctx) {
      // One quiet master with a limiter, so no pile of notes can ever be loud.
      this.#ctx = new AC();
      this.#out = this.#ctx.createGain();
      const limit = this.#ctx.createDynamicsCompressor();
      limit.threshold.value = -18; limit.ratio.value = 12; limit.attack.value = 0.003;
      this.#out.connect(limit).connect(this.#ctx.destination);
    }
    this.#out.gain.value = this.settings.quiet ? 0.35 : 0.8;
    if (this.#ctx.state === 'suspended') this.#ctx.resume();
  }
  // use(id): play good, win and note on that game's instrument; use() goes back to the island's.
  use(id) { this.#timbre = VOICES[id] ?? HOME; this.#family = MOTIFS[id] ? id : 'home'; }
  #ring(freq, dur, { gain = 0.17, delay = 0 } = {}) {
    for (const [ratio, share] of this.#timbre.partials) this.tone(soften(freq * ratio, this.gentle), dur * this.#timbre.ring, { type: this.#timbre.type, gain: gain * share, delay });
  }
  tone(freq, dur = 0.35, { type = 'triangle', gain = 0.18, delay = 0, slide = 1 } = {}) {
    if (!this.settings.sound || !this.#ctx) return;
    const t = this.#ctx.currentTime + delay;
    const osc = this.#ctx.createOscillator();
    const amp = this.#ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.022);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (!this.#bus) { this.#bus = this.#ctx.createGain(); this.#bus.connect(this.#out); }
    osc.connect(amp).connect(this.#bus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }
  note(i, dur = 0.45) { this.#ring(pitch(i), dur); }
  tap() { this.#ring(520, 0.09, { gain: 0.1 }); }
  // "I felt that, one moment": the answer to a tap while something is still moving.
  busy() { this.#ring(392, 0.08, { gain: 0.07 }); }
  // One note higher for the n-th thing counted (n from 1).
  count(n) { this.note(Math.max(0, n - 1), 0.35); }
  good() { this.#ring(SCALE[2], 0.28); this.#ring(SCALE[4], 0.36, { delay: 0.12 }); }
  soft() { this.tone(210, 0.22, { type: 'sine', gain: 0.14, slide: 0.8 }); }
  motif(family = this.#family) {
    const notes = MOTIFS[family] ?? MOTIFS.home;
    notes.forEach((n, i) => this.#ring(pitch(n), 0.55, { delay: i * 0.16 }));
    return notes;
  }
  win() { this.motif(); }
  // Sounds for things that move. Every one sits at the same gentle volume.
  horn() { this.tone(392, 0.2, { gain: 0.14 }); this.tone(523.25, 0.32, { gain: 0.14, delay: 0.2 }); }
  vroom(dur = 0.8) { this.tone(110, Math.min(0.9, dur), { type: 'triangle', gain: 0.16, slide: 1.7 }); }
  roll(dur = 0.8, up = false) { this.tone(up ? 180 : 300, dur, { type: 'sine', gain: 0.12, slide: up ? 1.7 : 0.6 }); }
  thud() { this.tone(170, 0.25, { type: 'sine', gain: 0.16, slide: 0.6 }); }
  bounce(i = 0) { this.tone(300 + 60 * i, 0.16, { type: 'sine', gain: 0.14, slide: 1.4 }); }
  splash() { [0, .06, .13].forEach((d, i) => this.tone(520 - 90 * i, 0.22, { type: 'sine', gain: 0.08, slide: 0.7, delay: d })); }
  creak(deep = false) { this.tone(deep ? 200 : 260, 0.5, { type: 'triangle', gain: 0.09, slide: 0.8 }); }
  whale() {
    this.tone(98, 2.8, { type: 'sine', gain: 0.16, slide: 1.5 });
    this.tone(147, 2.4, { type: 'sine', gain: 0.08, slide: 0.75, delay: 1.6 });
  }
  // True only when a voice is known to be there, so games also show the way when it may stay silent.
  get canSay() { return Boolean(this.#voice && this.settings.voice && this.settings.sound); }
  // Stops talk and fades whatever is still ringing or waiting to ring; the next sound starts fresh.
  hush() {
    globalThis.speechSynthesis?.cancel();
    const bus = this.#bus;
    if (!bus) return;
    this.#bus = null;
    bus.gain.setTargetAtTime?.(0, this.#ctx.currentTime, 0.015);
    setTimeout(() => bus.disconnect?.(), 120);
  }
  // asked: a child or grown-up tapped to hear it, so it speaks even while sounds are off.
  say(text, { asked = false } = {}) {
    const synth = globalThis.speechSynthesis;
    // With no English voice listed, the browser still gets the words and uses whatever it has.
    if (!synth || !this.settings.voice || !(this.settings.sound || (asked && !this.settings.lockSound))) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (this.#voice) u.voice = this.#voice;
    u.lang = 'en-US';
    u.rate = 0.92;
    u.pitch = 1.1;
    u.volume = this.settings.quiet ? 0.45 : 0.7;
    synth.speak(u);
  }
}
