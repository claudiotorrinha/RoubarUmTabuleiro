// MÚSICA · leitor: transforma as partituras de songs.js em notas e toca-as em ciclo,
// com passagem suave entre músicas, mudança de andamento e toques curtos por cima.

import { VOICES, makeReverb } from './synth.js';
import { SONGS, JINGLES } from './songs.js';

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITY = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m7b5: [0, 3, 6, 10],
};

/** 'F#5' → número MIDI. */
export function noteToMidi(s) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(s);
  if (!m) throw new Error(`Nota inválida: ${s}`);
  return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
export function parseChord(s) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(s);
  if (!m || !QUALITY[m[3]]) throw new Error(`Acorde inválido: ${s}`);
  return { root: (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, tones: QUALITY[m[3]] };
}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

/** Lê 'x..x' ou 'C5 - E5 .': o nº de sinais divide o compasso em partes iguais; '-' prolonga, '.' é silêncio. */
function cells(tokens, beats) {
  const step = beats / tokens.length, out = [];
  tokens.forEach((k, i) => {
    if (k === '-') { if (out.length && out.at(-1).open) out.at(-1).len += step; }
    else if (k === '.') { if (out.length) out.at(-1).open = false; }
    else { if (out.length) out.at(-1).open = false; out.push({ k, at: i * step, len: step, open: true }); }
  });
  return out;
}

/** Notas do acorde perto de uma oitava central, para as mudanças soarem suaves. */
function voicing(chord, center) {
  return chord.tones.map((t) => { let n = chord.root + t; while (n < center - 6) n += 12; return n; }).sort((a, b) => a - b);
}

// Cada volta à música muda o arranjo, para não cansar: normal → 2.º instrumento → sem melodia → com terceira voz
const PASSES = [
  { lead: 1 }, { lead: 1, alt: true }, { lead: 0, drums: 0.85, comp: 1.25 }, { lead: 1, echo: true },
];

/** Todas as notas de um compasso: [{ at, len (tempos), voice, midi, vol, pan }]. */
export function barEvents(song, bar, pass = 0) {
  const beats = song.beats ?? 4, out = [];
  const P = song.once ? PASSES[0] : PASSES[pass % PASSES.length];
  const chord = parseChord(song.chords[bar % song.chords.length]);
  const pat = (p) => { const bars = p.split('|'); return cells([...bars[bar % bars.length].trim()], beats); };
  const add = (voice, at, len, midi, vol, pan = 0) => out.push({ voice, at, len, midi, vol, pan });

  if (song.bass) {
    const b = song.bass, low = b.low ?? 36;
    let root = chord.root; while (root < low) root += 12;
    const deg = { R: 0, 3: chord.tones[1], 5: chord.tones[2], 6: 9, 8: 12, l: chord.tones[2] - 12 };
    for (const c of pat(b.pat)) add(b.voice, c.at, c.len, root + deg[c.k], b.vol ?? 0.5);
  }
  for (const [i, k] of (song.comp ?? []).entries()) {
    const notes = voicing(chord, k.center ?? 60);
    for (const c of pat(k.pat)) {
      const vol = (k.vol ?? 0.2) * (P.comp ?? 1), pan = i ? 0.35 : -0.35;
      if (c.k === 'x') notes.forEach((n, j) => add(k.voice, c.at + j * (k.strum ?? 0), c.len, n, vol, pan));
      else { const j = Number(c.k) - 1; add(k.voice, c.at, c.len, notes[j % notes.length] + 12 * Math.floor(j / notes.length), vol, pan); }
    }
  }
  if (song.lead && P.lead) {
    const l = song.lead, voice = P.alt ? l.alt ?? l.voice : l.voice;
    const scaleUp = (n) => {   // terceira voz: a nota do acorde logo por baixo da melodia
      for (let d = 3; d <= 9; d++) if (chord.tones.includes((((n - d - chord.root) % 12) + 12) % 12)) return n - d;
      return n - 12;
    };
    for (const c of cells(l.notes[bar % l.notes.length].trim().split(/\s+/), beats)) {
      const n = noteToMidi(c.k) + (l.shift ?? 0) + (P.alt ? l.altShift ?? 0 : 0);
      add(voice, c.at, c.len, n, l.vol ?? 0.5, 0.05);
      if (P.echo) add(l.alt ?? voice, c.at, c.len, scaleUp(n), (l.vol ?? 0.5) * 0.45, -0.25);
    }
  }
  for (const [voice, p, vol = 0.5] of song.drums ?? []) for (const c of pat(p)) add(voice, c.at, c.len, 0, vol * (P.drums ?? 1), voice === 'hat' || voice === 'shaker' ? 0.25 : 0);

  // Balanço (swing): a segunda metade de cada tempo chega mais tarde
  if (song.swing) {
    const r = song.swing, warp = (x) => { const b = Math.floor(x + 1e-6), p = x - b; return b + (p < 0.5 ? p * 2 * r : r + (p - 0.5) * 2 * (1 - r)); };
    for (const e of out) { const end = warp(e.at + e.len); e.at = warp(e.at); e.len = end - e.at; }
  }
  return out;
}

/** Uma música (ou toque) a tocar, com o seu próprio volume. */
class Track {
  constructor(ctx, song, dry, wet, at) {
    this.ctx = ctx; this.song = song; this.bar = 0; this.next = at; this.tempo = 1; this.done = false; this.queue = [];
    this.bus = ctx.createGain();
    this.pans = new Map();
    const level = ctx.createGain(), send = ctx.createGain();
    level.gain.value = song.gain ?? 1;
    send.gain.value = song.reverb ?? 0.18;
    this.bus.connect(level).connect(dry);
    level.connect(send).connect(wet);
    this.level = level; this.send = send;
  }

  #out(pan) {
    if (!pan || !this.ctx.createStereoPanner) return this.bus;
    let p = this.pans.get(pan);
    if (!p) { p = this.ctx.createStereoPanner(); p.pan.value = pan; p.connect(this.bus); this.pans.set(pan, p); }
    return p;
  }

  /** Agenda as notas que começam antes de `until` (aos poucos, para não pesar num só fotograma). */
  schedule(until) {
    const s = this.song, bars = s.chords.length, now = this.ctx.currentTime;
    while (!this.done) {
      if (!this.queue.length) {
        if (this.next >= until || (s.once && this.bar >= bars)) return;
        if (this.next < now) this.next = now + 0.05;      // o jogo encravou: continua daqui, sem notas amontoadas
        const beat = 60 / (s.bpm * this.tempo);
        this.queue = barEvents(s, this.bar % bars, Math.floor(this.bar / bars))
          .map((e) => ({ ...e, t: this.next + e.at * beat, dur: e.len * beat })).sort((a, b) => a.t - b.t);
        this.next += (s.beats ?? 4) * beat;
        this.bar++;
      }
      while (this.queue.length) {
        if (this.queue[0].t >= until) return;
        const e = this.queue.shift();
        if (e.t >= now - 0.03) VOICES[e.voice](this.ctx, this.#out(e.pan), Math.max(e.t, now), e.dur, hz(e.midi), e.vol);
      }
    }
  }

  fade(to, seconds) {
    const g = this.bus.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + seconds);
  }

  kill() { this.done = true; this.bus.disconnect(); this.level.disconnect(); this.send.disconnect(); }
}

export class MusicPlayer {
  current = null;       // id da música a tocar
  #track = null;
  #timer = 0;
  #bars = new Map();    // id → compasso onde ficou

  constructor(ctx, destination = ctx.destination) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.duck = ctx.createGain();                       // baixa a música enquanto soa um toque
    const comp = ctx.createDynamicsCompressor();        // evita estalos quando muita coisa toca junta
    comp.threshold.value = -14; comp.ratio.value = 5;
    this.wet = makeReverb(ctx);
    this.jingleBus = ctx.createGain();
    this.duck.connect(comp);
    this.wet.connect(comp);
    this.jingleBus.connect(comp);
    comp.connect(this.out).connect(destination);
  }

  setVolume(v) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); }

  /** Toca uma música em ciclo; se já houver outra, passa de uma para a outra em `fade` segundos.
   *  Com `resume` continua na frase onde tinha ficado. */
  play(id, { fade = 0.8, resume = false } = {}) {
    if (id === this.current) return;
    this.#drop(fade);
    this.current = id;
    this.#track = new Track(this.ctx, SONGS[id], this.duck, this.wet, this.ctx.currentTime + 0.06);
    if (resume) this.#track.bar = Math.floor((this.#bars.get(id) ?? 0) / 4) * 4;
    if (fade > 0.3) { this.#track.bus.gain.value = 0; this.#track.fade(1, fade * 0.6); }
    this.#tick();
    clearInterval(this.#timer);
    this.#timer = setInterval(() => this.#tick(), 80);
  }

  stop(fade = 0.5) { this.jingleTrack?.kill(); this.#drop(fade); this.current = null; clearInterval(this.#timer); }

  /** Andamento: 1 = normal (a perseguição acelera quando o guardião se aproxima). Muda no compasso seguinte. */
  setTempo(k) { if (this.#track) this.#track.tempo = k; }

  /** Toque curto por cima da música, que baixa enquanto ele soa. */
  jingle(id) {
    const s = JINGLES[id], t = this.ctx.currentTime, len = s.chords.length * (s.beats ?? 4) * 60 / s.bpm;
    this.jingleTrack?.kill();
    const tr = this.jingleTrack = new Track(this.ctx, s, this.jingleBus, this.wet, t + 0.03);
    tr.schedule(t + len + 1);
    const g = this.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.18, t, 0.05);
    g.setTargetAtTime(1, t + len, 0.3);
    setTimeout(() => { if (this.jingleTrack === tr) this.jingleTrack = null; tr.kill(); }, (len + 2) * 1000);
    return len;
  }

  #drop(fade) {
    const old = this.#track;
    if (!old) return;
    this.#track = null;
    this.#bars.set(this.current, old.bar);
    old.done = true;
    old.fade(0, fade);
    setTimeout(() => old.kill(), fade * 1000 + 100);
  }

  // Com a janela escondida o browser abranda os temporizadores: agenda-se mais à frente
  #tick() { this.#track?.schedule(this.ctx.currentTime + (document.hidden ? 2.5 : 0.6)); }
}

/** Desenha uma música para um buffer (verificações e medição de volume). */
export async function renderSong(song, bars = song.chords.length, rate = 22050, fromBar = 0) {
  const secs = bars * (song.beats ?? 4) * 60 / song.bpm;
  const ctx = new OfflineAudioContext(2, Math.ceil((secs + 0.5) * rate), rate);
  const wet = makeReverb(ctx);
  wet.connect(ctx.destination);
  const track = new Track(ctx, song, ctx.destination, wet, 0);
  track.bar = fromBar;
  track.schedule(secs - 0.001);
  return ctx.startRendering();
}
