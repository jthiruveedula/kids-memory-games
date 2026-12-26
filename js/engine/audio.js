// All sound is synthesised, so there are no audio files to load.
export const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // C pentatonic: every order sounds good

export class Audio {
  #ctx = null; #voice = null;
  constructor(settings) {
    this.settings = settings;
    const synth = globalThis.speechSynthesis;
    if (synth) {
      const choose = () => {
        const en = synth.getVoices().filter(v => v.lang?.startsWith('en') && v.localService);
        this.#voice = en.find(v => /samantha|karen|moira|serena|zira|aria/i.test(v.name)) ?? en[0] ?? null;
      };
      choose();
      synth.addEventListener?.('voiceschanged', choose);
    }
  }
  unlock() {
    if (!this.settings.sound) return;
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return;
    this.#ctx ??= new AC();
    if (this.#ctx.state === 'suspended') this.#ctx.resume();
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
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(this.#ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }
  note(i, dur = 0.45) { this.tone(SCALE[i % SCALE.length], dur); this.tone(SCALE[i % SCALE.length] / 2, dur, { type: 'sine', gain: 0.1 }); }
  tap() { this.tone(520, 0.07, { type: 'sine', gain: 0.1 }); }
  good() { this.note(2, 0.2); this.tone(SCALE[4], 0.3, { delay: 0.1 }); }
  soft() { this.tone(210, 0.22, { type: 'sine', gain: 0.14, slide: 0.8 }); }
  win() { [0, 2, 3, 5].forEach((n, i) => this.tone(SCALE[n], 0.5, { delay: i * 0.11 })); }
  whale() {
    this.tone(98, 1.8, { type: 'sine', gain: 0.25, slide: 1.7 });
    this.tone(147, 1.6, { type: 'sine', gain: 0.12, slide: 0.7, delay: 1.1 });
  }
  get canSay() { return Boolean(this.#voice && this.settings.voice && this.settings.sound); }
  hush() { globalThis.speechSynthesis?.cancel(); }
  say(text) {
    const synth = globalThis.speechSynthesis;
    // Voices that are not on this device would send the text to a speech server, so without one we stay quiet.
    if (!synth || !this.#voice || !this.settings.voice || !this.settings.sound) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this.#voice;
    u.lang = 'en-US';
    u.rate = 0.92;
    u.pitch = 1.1;
    synth.speak(u);
  }
}
