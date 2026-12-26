// Som do jogo, gerado com Web Audio API (sem ficheiros): efeitos aqui, músicas em src/music.

import { MusicPlayer } from '../music/player.js';
import { storage } from './storage.js';

/** Níveis de volume das Definições. */
export const VOLUMES = {
  baixo: { label: 'Baixo', sound: 0.2, music: 0.14 },
  medio: { label: 'Médio', sound: 0.4, music: 0.28 },
  alto:  { label: 'Alto',  sound: 0.65, music: 0.5 },
};
const LAST_KEY = 'rut:audio';    // últimas escolhas, para o ecrã inicial (ainda sem jogador)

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

export class AudioSystem {
  ctx = null;
  song = null;         // música pedida (mesmo com a música desligada)
  #player = null;
  #set = { sound: true, soundVol: 'medio', music: true, musicVol: 'medio', ...storage.get(LAST_KEY, {}) };

  constructor() {
    // O browser só deixa haver som depois de um gesto (na app instalada pode começar logo).
    this.#ensure();
    const unlock = () => {
      this.#ensure();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    // Janela escondida ou minimizada: o jogo para, a música também
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx?.suspend(); else this.ctx?.resume(); });
  }

  #ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.#player = new MusicPlayer(this.ctx);
      this.#apply();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  /** Aplica as Definições: { sound, soundVol, music, musicVol }. */
  setLevels({ sound, soundVol, music, musicVol }) {
    this.#set = { sound, soundVol, music, musicVol };
    storage.set(LAST_KEY, this.#set);
    this.#apply();
  }

  #apply() {
    if (!this.ctx) return;
    const s = this.#set, vol = (id) => VOLUMES[id] ?? VOLUMES.medio;
    this.master.gain.value = vol(s.soundVol).sound;
    this.#player.setVolume(vol(s.musicVol).music);
    if (!s.music) this.#player.stop();
    else if (this.song) this.#player.play(this.song, { resume: true });
  }

  /** Passa para esta música (se já for a que toca, não faz nada). */
  music(id, fade = 1) {
    this.song = id;
    if (this.#set.music) this.#player?.play(id, { fade, resume: true });
  }

  /** Andamento da música: 1 = normal. */
  setTempo(k) { this.#player?.setTempo(k); }

  /** Toque curto por cima da música; com a música desligada toca o efeito `sfx`. */
  jingle(id, sfx = null) {
    if (this.#set.music && this.#player) this.#player.jingle(id);
    else if (sfx) this.play(sfx);
  }

  play(name) {
    if (!this.#set.sound) return;
    const ctx = this.#ensure();
    const notes = SFX[name];
    if (!ctx || !notes) return;
    const now = ctx.currentTime;
    for (const n of notes) this.#tone(n.f, now + n.t, n.d, n.type || 'sine', n.slide, n.vol ?? 0.5);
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
