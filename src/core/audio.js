// Sons gerados com Web Audio API (sem ficheiros) e música simples opcional.

const SFX = {
  pickup:  [{ f: 520, t: 0, d: 0.08 }, { f: 780, t: 0.08, d: 0.1 }],
  drop:    [{ f: 400, t: 0, d: 0.1, type: 'triangle' }],
  deliver: [{ f: 523, t: 0, d: 0.1 }, { f: 659, t: 0.1, d: 0.1 }, { f: 784, t: 0.2, d: 0.15 }],
  hatch:   [{ f: 392, t: 0, d: 0.1 }, { f: 523, t: 0.1, d: 0.1 }, { f: 659, t: 0.2, d: 0.1 }, { f: 1047, t: 0.3, d: 0.25 }],
  coin:    [{ f: 988, t: 0, d: 0.06 }, { f: 1319, t: 0.06, d: 0.14 }],
  caught:  [{ f: 300, t: 0, d: 0.15, type: 'sawtooth' }, { f: 200, t: 0.15, d: 0.3, type: 'sawtooth' }],
  meow:    [{ f: 700, t: 0, d: 0.25, type: 'triangle', slide: 450 }],
  good:    [{ f: 660, t: 0, d: 0.07 }],
  bad:     [{ f: 160, t: 0, d: 0.12, type: 'square' }],
  splash:  [{ f: 200, t: 0, d: 0.3, type: 'noise' }],
  click:   [{ f: 880, t: 0, d: 0.04 }],
  buy:     [{ f: 660, t: 0, d: 0.08 }, { f: 990, t: 0.08, d: 0.15 }],
  warn:    [{ f: 880, t: 0, d: 0.12, type: 'square' }, { f: 880, t: 0.2, d: 0.12, type: 'square' }],
  jump:    [{ f: 300, t: 0, d: 0.12, type: 'triangle', slide: 600 }],
  medal:   [{ f: 784, t: 0, d: 0.1 }, { f: 988, t: 0.1, d: 0.1 }, { f: 1175, t: 0.2, d: 0.1 }, { f: 1568, t: 0.3, d: 0.3 }],
  alert:   [{ f: 988, t: 0, d: 0.09, type: 'square', vol: 0.3 }, { f: 1319, t: 0.09, d: 0.16, type: 'square', vol: 0.3 }],
  unlock:  [{ f: 523, t: 0, d: 0.12, type: 'triangle' }, { f: 659, t: 0.12, d: 0.12, type: 'triangle' }, { f: 784, t: 0.24, d: 0.12, type: 'triangle' },
            { f: 1047, t: 0.36, d: 0.2, type: 'triangle' }, { f: 784, t: 0.56, d: 0.1, type: 'triangle' }, { f: 1047, t: 0.66, d: 0.4, type: 'triangle' }],
  rebirth: [{ f: 220, t: 0, d: 1.2, type: 'sawtooth', slide: 1760, vol: 0.25 }, { f: 1047, t: 1.1, d: 0.5 }, { f: 1568, t: 1.25, d: 0.6 }],
  pop:     [{ f: 600, t: 0, d: 0.08, type: 'triangle', slide: 1200, vol: 0.35 }],
  step:    [{ f: 180, t: 0, d: 0.05, type: 'noise', vol: 0.06 }],
  fusion:  [{ f: 300, t: 0, d: 0.5, type: 'triangle', slide: 900, vol: 0.3 }],
};

// Música: 4 acordes em ciclo (baixo + arpejo + chimbal suave). Em perseguição
// passa para acordes menores e mais rápida.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  calm:  { bpm: 104, chords: [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 59, 62, 67]] },   // Dó, Lám, Fá, Sol
  chase: { bpm: 150, chords: [[45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]] },   // Lám, Fá, Rém, Mi
};
const ARP = [1, 2, 3, 2, 1, 3, 2, 3];

export class AudioSystem {
  ctx = null;
  soundOn = true;
  musicOn = false;
  tension = false;     // perseguição: música mais rápida
  #musicTimer = 0;
  #step = 0;
  #nextAt = 0;

  constructor() {
    // O AudioContext só pode começar depois de um gesto do utilizador.
    const unlock = () => {
      this.#ensure();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  #ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setSound(on) { this.soundOn = on; }

  setMusic(on) {
    this.musicOn = on;
    clearInterval(this.#musicTimer);
    if (on) this.#musicTimer = setInterval(() => this.#musicStep(), 50);
  }

  setTension(on) { this.tension = on; }

  play(name) {
    if (!this.soundOn) return;
    const ctx = this.#ensure();
    const notes = SFX[name];
    if (!ctx || !notes) return;
    const now = ctx.currentTime;
    for (const n of notes) this.#tone(n.f, now + n.t, n.d, n.type || 'sine', n.slide, n.vol ?? 0.5);
  }

  /** Agenda as colcheias que faltam até um bocadinho à frente (não depende do setInterval ser certo). */
  #musicStep() {
    if (!this.musicOn || !this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    if (this.#nextAt < ctx.currentTime) this.#nextAt = ctx.currentTime + 0.05;
    while (this.#nextAt < ctx.currentTime + 0.2) {
      const song = this.tension ? SONGS.chase : SONGS.calm;
      const eighth = 30 / song.bpm;
      const i = this.#step % 8, bar = Math.floor(this.#step / 8) % song.chords.length;
      const chord = song.chords[bar];
      const t = this.#nextAt;
      if (i === 0 || i === 4) this.#tone(NOTE(chord[0]), t, eighth * 3.5, 'sine', null, 0.16);       // baixo
      if (i === 6 && !this.tension) this.#tone(NOTE(chord[0] + 7), t, eighth * 1.5, 'sine', null, 0.1);
      this.#tone(NOTE(chord[ARP[i]] + 12), t, eighth * 0.9, 'triangle', null, this.tension ? 0.06 : 0.05);   // arpejo
      if (i % 2 === 1 || this.tension) this.#tone(0, t, 0.03, 'noise', null, 0.025);                   // chimbal
      this.#step++;
      this.#nextAt += eighth;
    }
  }

  #tone(freq, start, dur, type, slide, vol) {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    gain.connect(this.master);

    if (type === 'noise') {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);
      src.start(start);
      return;
    }
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, start + dur);
    osc.connect(gain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
}
