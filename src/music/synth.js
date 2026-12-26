// MÚSICA · instrumentos feitos com Web Audio (sem ficheiros de som).
// Cada voz: (ctx, saída, t, duração, frequência, força). As percussões ignoram a frequência.

/** Onda com envelope: ataque, queda até `sus` e largada depois da duração. */
function tone(ctx, out, t, dur, freq, vol, { type = 'sine', a = 0.008, d = 0.2, sus = 0.6, r = 0.08, detune = 0, vib = 0, cut = 0, cutTo = 0, q = 0.7 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  const end = t + Math.max(dur, a + 0.02);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.setTargetAtTime(vol * sus, t + a, d / 3);
  g.gain.setTargetAtTime(0, end, r / 3);
  const stop = end + r * 2;
  if (vib) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = 5.2;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(vib, t + 0.3);
    l.connect(lg).connect(o.detune);
    l.start(t); l.stop(stop);
  }
  if (cut) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(cut, t);
    if (cutTo) f.frequency.setTargetAtTime(cutTo, t + a, d / 2);
    o.connect(f).connect(g);
  } else o.connect(g);
  g.connect(out);
  o.start(t); o.stop(stop);
}

const noises = new WeakMap();
function noiseBuffer(ctx) {
  let b = noises.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(ctx, b);
  }
  return b;
}

/** Ruído filtrado que se apaga (tarolas, pratos, vassouras). */
function noise(ctx, out, t, len, vol, type, freq, q = 0.8) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuffer(ctx);
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5, len + 0.02);
}

/** Nota que cai de tom (bombo, timbalões). */
function drop(ctx, out, t, from, to, len, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len * 0.5);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + len + 0.02);
}

const pluck = (d, r = 0.12) => ({ a: 0.004, d, sus: 0.0, r });

export const VOICES = {
  // ── Melodia e acordes
  piano(c, o, t, d, f, v) { tone(c, o, t, d, f, v * 0.6, { type: 'triangle', a: 0.004, d: 0.7, sus: 0.15, r: 0.2 }); tone(c, o, t, d, f * 2, v * 0.16, pluck(0.35)); },
  musicbox(c, o, t, d, f, v) { tone(c, o, t, 0.9, f, v * 0.55, pluck(1.1, 0.4)); tone(c, o, t, 0.4, f * 4, v * 0.12, pluck(0.35)); tone(c, o, t, 0.1, f * 6.8, v * 0.05, pluck(0.08)); },
  marimba(c, o, t, d, f, v) { tone(c, o, t, 0.3, f, v * 0.8, pluck(0.42)); tone(c, o, t, 0.08, f * 4, v * 0.2, pluck(0.09)); },
  uke(c, o, t, d, f, v) { tone(c, o, t, 0.3, f, v * 0.45, { type: 'sawtooth', ...pluck(0.5), cut: 2600, cutTo: 500 }); tone(c, o, t, 0.3, f, v * 0.35, { type: 'triangle', ...pluck(0.4) }); },
  pizz(c, o, t, d, f, v) { tone(c, o, t, 0.1, f, v * 0.7, { type: 'triangle', ...pluck(0.2) }); tone(c, o, t, 0.06, f, v * 0.3, { type: 'sawtooth', ...pluck(0.12), cut: 1800, cutTo: 300 }); },
  flute(c, o, t, d, f, v) { tone(c, o, t, d, f, v * 0.62, { a: 0.05, sus: 0.85, r: 0.12, vib: 14 }); tone(c, o, t, d, f * 2, v * 0.1, { a: 0.06, sus: 0.7, r: 0.1, vib: 14 }); noise(c, o, t, 0.08, v * 0.05, 'bandpass', f * 2); },
  clarinet(c, o, t, d, f, v) { tone(c, o, t, d, f, v * 0.34, { type: 'square', a: 0.025, sus: 0.85, r: 0.08, vib: 9, cut: 1700 }); },
  brass(c, o, t, d, f, v) { for (const x of [-7, 7]) tone(c, o, t, d, f, v * 0.26, { type: 'sawtooth', a: 0.025, d: 0.25, sus: 0.7, r: 0.1, detune: x, vib: 8, cut: 3200, cutTo: 1700 }); },
  muted(c, o, t, d, f, v) { tone(c, o, t, d, f, v * 0.42, { type: 'sawtooth', a: 0.015, sus: 0.7, r: 0.06, vib: 18, cut: 1500, q: 5 }); },
  accordion(c, o, t, d, f, v) { for (const x of [-9, 9]) tone(c, o, t, d, f, v * 0.2, { type: 'square', a: 0.03, sus: 0.9, r: 0.08, detune: x, cut: 2600 }); tone(c, o, t, d, f * 2, v * 0.09, { type: 'triangle', a: 0.03, sus: 0.9, r: 0.08 }); },
  strings(c, o, t, d, f, v) { for (const x of [-8, 0, 8]) tone(c, o, t, d, f, v * 0.17, { type: 'sawtooth', a: 0.09, sus: 0.9, r: 0.3, detune: x, vib: 12, cut: 2300 }); },
  pad(c, o, t, d, f, v) { for (const x of [-6, 6]) tone(c, o, t, d, f, v * 0.28, { type: 'triangle', a: 0.35, sus: 0.9, r: 0.7, detune: x, cut: 1200 }); },
  synth(c, o, t, d, f, v) { tone(c, o, t, d, f, v * 0.3, { type: 'square', a: 0.006, d: 0.25, sus: 0.45, r: 0.1, vib: 8, cut: 3600, cutTo: 1600 }); tone(c, o, t, d, f, v * 0.3, { type: 'triangle', a: 0.006, sus: 0.6, r: 0.1 }); },
  chip(c, o, t, d, f, v) { tone(c, o, t, d * 0.92, f, v * 0.3, { type: 'square', a: 0.002, d: 0.1, sus: 0.7, r: 0.02 }); },
  // ── Baixo
  bass(c, o, t, d, f, v) { tone(c, o, t, d * 0.9, f, v * 0.75, { type: 'triangle', a: 0.006, d: 0.3, sus: 0.6, r: 0.07 }); tone(c, o, t, d * 0.8, f, v * 0.2, { type: 'sawtooth', a: 0.004, d: 0.15, sus: 0.3, r: 0.05, cut: 800, cutTo: 250 }); },
  upright(c, o, t, d, f, v) { tone(c, o, t, d, f, v * 0.85, { type: 'triangle', a: 0.006, d: 0.45, sus: 0.2, r: 0.1 }); noise(c, o, t, 0.025, v * 0.08, 'lowpass', 900); },
  tuba(c, o, t, d, f, v) { tone(c, o, t, d * 0.8, f, v * 0.5, { type: 'sawtooth', a: 0.025, d: 0.2, sus: 0.7, r: 0.08, cut: 650, cutTo: 380 }); tone(c, o, t, d * 0.8, f, v * 0.5, { a: 0.02, sus: 0.8, r: 0.08 }); },
  chipbass(c, o, t, d, f, v) { tone(c, o, t, d * 0.85, f, v * 0.8, { type: 'triangle', a: 0.002, sus: 0.9, r: 0.02 }); },
  // ── Percussão
  kick(c, o, t, d, f, v) { drop(c, o, t, 140, 45, 0.28, v); },
  snare(c, o, t, d, f, v) { noise(c, o, t, 0.16, v * 0.55, 'highpass', 1400); drop(c, o, t, 220, 150, 0.1, v * 0.4); },
  brush(c, o, t, d, f, v) { noise(c, o, t, 0.13, v * 0.35, 'bandpass', 3200, 0.5); },
  hat(c, o, t, d, f, v) { noise(c, o, t, 0.045, v * 0.35, 'highpass', 7500); },
  open(c, o, t, d, f, v) { noise(c, o, t, 0.24, v * 0.3, 'highpass', 7000); },
  crash(c, o, t, d, f, v) { noise(c, o, t, 1.3, v * 0.35, 'highpass', 4500); },
  shaker(c, o, t, d, f, v) { noise(c, o, t, 0.06, v * 0.22, 'bandpass', 6000, 1); },
  clap(c, o, t, d, f, v) { for (const x of [0, 0.012, 0.024]) noise(c, o, t + x, x ? 0.12 : 0.02, v * 0.4, 'bandpass', 1500, 1.2); },
  wood(c, o, t, d, f, v) { drop(c, o, t, 1150, 900, 0.06, v * 0.45); },
  tick(c, o, t, d, f, v) { drop(c, o, t, 2300, 1900, 0.03, v * 0.3); },
  rim(c, o, t, d, f, v) { drop(c, o, t, 1700, 1500, 0.035, v * 0.4); noise(c, o, t, 0.02, v * 0.2, 'highpass', 3000); },
  tom(c, o, t, d, f, v) { drop(c, o, t, 170, 95, 0.32, v * 0.8); },
  tomlow(c, o, t, d, f, v) { drop(c, o, t, 110, 62, 0.45, v * 0.95); },
  conga(c, o, t, d, f, v) { drop(c, o, t, 330, 235, 0.17, v * 0.5); },
  hammer(c, o, t, d, f, v) { for (const [m, k] of [[1, 0.2], [2.76, 0.13], [5.4, 0.07]]) tone(c, o, t, 0.05, 820 * m, v * k, pluck(0.22, 0.1)); noise(c, o, t, 0.02, v * 0.2, 'highpass', 2500); },
  bell(c, o, t, d, f, v) { for (const [m, k] of [[1, 0.2], [2, 0.1], [3.01, 0.07]]) tone(c, o, t, 0.1, 1568 * m, v * k, pluck(0.6, 0.3)); },
};

/** Eco de sala curto, gerado (dá corpo aos instrumentos). */
export function makeReverb(ctx, seconds = 1.4) {
  const len = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  const n = ctx.createConvolver();
  n.buffer = b;
  return n;
}
