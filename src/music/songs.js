// MÚSICA · partituras. Cada compasso divide-se em partes iguais pelo nº de sinais:
//   notas   'C5 - E5 .'   ('-' prolonga, '.' silêncio)
//   padrões 'x..x'        x = acorde inteiro, 1–8 = nota do acorde, R/3/5/6/8 = grau do baixo (l = quinta grave)
//   '|' separa compassos de um padrão que muda. `gain` acerta o volume entre músicas (medido).

const bars = (s) => s.split('|').map((x) => x.trim());
const chords = (s) => s.trim().split(/\s+/);

export const SONGS = {
  // ── Lugares ──────────────────────────────────────────────────────────
  inicio: {
    name: 'Ecrã inicial', icon: '📺', mood: 'Genérico de concurso de TV', bpm: 132, gain: 0.78,
    chords: chords('C Am F G C Am F G F G Em Am Dm G7 C C'),
    lead: { voice: 'brass', alt: 'synth', vol: 0.5, notes: bars(`
      G4 C5 E5 G5 - E5 G5 - | A5 - G5 E5 C5 - . . | A4 C5 F5 A5 - F5 A5 - | B5 - A5 G5 D5 - . . |
      G4 C5 E5 G5 - E5 G5 - | C6 - B5 A5 E5 - . . | F5 F5 A5 A5 C6 - A5 - | G5 - - - . G5 G5 G5 |
      A5 - - F5 A5 - C6 - | B5 - - G5 D5 - G5 - | G5 - - E5 G5 - B5 - | A5 - - - E5 - . . |
      D5 F5 A5 - F5 A5 D6 - | D6 - B5 - G5 - F5 - | E5 G5 C6 - G5 - E5 - | C5 . C5 C5 C5 - . .`) },
    bass: { voice: 'bass', pat: 'R.R5.R6.', vol: 0.55 },
    comp: [{ voice: 'piano', pat: '..x...x.', vol: 0.2 }],
    drums: [['kick', 'x...x...', 0.6], ['clap', '..x...x.', 0.5], ['hat', 'xxxxxxxx', 0.35]],
  },
  base: {
    name: 'A base', icon: '🏠', mood: 'Calma e alegre', bpm: 98, gain: 0.89,
    chords: chords('G Em C D G Em C D C D Bm Em Am D G D'),
    lead: { voice: 'marimba', alt: 'flute', vol: 0.5, notes: bars(`
      B4 - D5 - G5 - D5 - | E5 - D5 B4 G4 - . . | C5 - E5 - G5 - E5 - | F#5 - E5 D5 A4 - . . |
      B4 - D5 - G5 - A5 - | B5 - A5 G5 E5 - . . | E5 - G5 - C6 - B5 A5 | A5 - - - F#5 - . . |
      G5 - - E5 C5 - E5 - | F#5 - - D5 A4 - D5 - | F#5 - D5 - B4 - D5 - | E5 - - - G5 - . . |
      A5 - G5 E5 C5 - E5 - | D5 - F#5 - A5 - C6 - | B5 - G5 - D5 - G5 - | F#5 - A5 - D5 - . .`) },
    bass: { voice: 'upright', pat: 'R-.5R-..', vol: 0.5 },
    comp: [{ voice: 'uke', pat: 'x..xx.x.', vol: 0.13, strum: 0.03, center: 64 }],
    drums: [['shaker', 'xxxxxxxx', 0.4], ['kick', 'x...x...', 0.35], ['rim', '..x...x.', 0.25]],
  },
  piscina: {
    name: 'Piscina', icon: '🏊', mood: 'Verão, bossa nova', bpm: 132, gain: 0.78, reverb: 0.25,
    chords: chords('Fmaj7 Fmaj7 Gm7 C7 Fmaj7 Dm7 Gm7 C7 Bbmaj7 C7 Am7 Dm7 Gm7 C7 Fmaj7 C7'),
    lead: { voice: 'flute', alt: 'marimba', vol: 0.45, notes: bars(`
      A4 - C5 - E5 - - D5 | C5 - - A4 - - . . | Bb4 - D5 - F5 - - E5 | E5 - - C5 - - . . |
      A5 - G5 - E5 - - C5 | D5 - - F5 - - A5 - | G5 - F5 - D5 - - Bb4 | C5 - - - - - . . |
      D5 - F5 - A5 - - F5 | G5 - - E5 - - C5 - | E5 - G5 - E5 - - C5 | D5 - - - F5 - A5 - |
      Bb5 - A5 - G5 - - D5 | E5 - - G5 - - Bb5 - | A5 - - - - - G5 - | E5 - - - - - . .`) },
    bass: { voice: 'upright', pat: 'R--55--R', vol: 0.5 },
    comp: [{ voice: 'uke', pat: 'x..x..x.|..x..x..', vol: 0.12, center: 62 }],
    drums: [['shaker', 'xxxxxxxx', 0.4], ['rim', 'x..x..x.|..x.x...', 0.35], ['kick', 'x..xx..x', 0.3]],
  },

  // ── Zonas ────────────────────────────────────────────────────────────
  tobias: {
    name: 'Tobias', icon: '🐱', mood: 'Pezinhos de lã, sorrateira', bpm: 112, gain: 1.1, swing: 0.62,
    chords: chords('Cm Cm Fm G7 Cm Ab Fm G7 Fm Fm Cm Cm Ab Fm G7 G7'),
    lead: { voice: 'pizz', alt: 'clarinet', vol: 0.6, notes: bars(`
      C4 . Eb4 . G4 . Eb4 . | F#4 . G4 . . . . . | F4 . Ab4 . C5 . Ab4 . | B4 . D5 . . . G4 . |
      C5 . Eb5 . G5 . Eb5 . | C5 . Ab4 . . . C5 . | Ab4 . F4 . D4 . F4 . | G4 . F4 . D4 . B3 . |
      Ab4 - - G4 F4 . C5 . | Ab4 . F4 . . . . . | G4 - - F4 Eb4 . C5 . | G4 . Eb4 . . . . . |
      C5 . C5 . Eb5 . C5 . | Ab4 . Ab4 . C5 . Ab4 . | G4 . B4 . D5 . F5 . | D5 . B4 . G4 . . .`) },
    bass: { voice: 'upright', pat: 'R...5...', vol: 0.6 },
    comp: [{ voice: 'pizz', pat: '..x...x.', vol: 0.15 }],
    drums: [['tick', 'x.x.x.x.', 0.5], ['wood', '......x.|...x..x.', 0.4], ['brush', '..x...x.', 0.4]],
  },
  bisavo: {
    name: 'Bisavó', icon: '🧵', mood: 'Valsa de caixinha de música', bpm: 132, gain: 0.91, beats: 3, reverb: 0.35,
    chords: chords('F C7 F F Bb F C7 C7 F C7 Dm Bb F C7 F F'),
    lead: { voice: 'musicbox', alt: 'flute', vol: 0.5, notes: bars(`
      C6 - A5 - F5 - | G5 - Bb5 - E5 - | F5 - A5 - C6 - | A5 - - - - - | D6 - Bb5 - F5 - | C6 - A5 - F5 - |
      E5 - G5 - Bb5 - | G5 - - - . . | C6 - A5 - F5 - | Bb5 - G5 - E5 - | F5 - A5 - D6 - | D6 - - - Bb5 - |
      A5 Bb5 C6 - A5 - | G5 A5 Bb5 - E5 - | F5 - A5 - F5 - | F5 - - - . .`) },
    bass: { voice: 'upright', pat: 'R-.', vol: 0.42 },
    comp: [{ voice: 'musicbox', pat: '.xx', vol: 0.13, center: 65 }, { voice: 'pad', pat: 'x--', vol: 0.09 }],
    drums: [['tick', 'x.x.x.', 0.22]],
  },
  avo: {
    name: 'Avó', icon: '🍰', mood: 'Swing de cozinha', bpm: 152, gain: 0.77, swing: 0.64,
    chords: chords('Bb6 G7 Cm7 F7 Bb6 G7 Cm7 F7 Eb Eb Bb Bb C7 C7 F7 F7'),
    lead: { voice: 'clarinet', alt: 'muted', vol: 0.55, notes: bars(`
      D5 - F5 D5 - Bb4 D5 - | F5 - D5 B4 - - . . | Eb5 - G5 Eb5 - C5 Eb5 - | A4 - C5 Eb5 - - . . |
      D5 - F5 Bb5 - F5 D5 - | G5 - F5 D5 B4 - . . | C5 - Eb5 G5 - F5 Eb5 - | F5 - Eb5 C5 A4 - . . |
      G5 - - Eb5 G5 - Bb5 - | G5 - Eb5 - . . . . | F5 - - D5 F5 - Bb5 - | F5 - D5 - . . . . |
      E5 - - C5 E5 - G5 - | Bb5 - G5 E5 - - . . | F5 - A5 C6 - A5 F5 - | Eb5 - C5 A4 - - . .`) },
    bass: { voice: 'upright', pat: 'R356|R653', vol: 0.55 },
    comp: [{ voice: 'piano', pat: '...x..x.|.x...x..', vol: 0.14 }],
    drums: [['hat', 'x.xxx.xx', 0.45], ['brush', '..x...x.', 0.6], ['kick', 'x...x...', 0.25], ['bell', '........|........|........|......x.', 0.25]],
  },
  avoTorrinha: {
    name: 'Avô Torrinha', icon: '📺', mood: 'Genérico de telejornal antigo', bpm: 122, gain: 0.9,
    chords: chords('Dm Dm Bb C Dm Dm Gm A F C Bb F Gm Dm A A7'),
    lead: { voice: 'brass', alt: 'strings', vol: 0.5, notes: bars(`
      D5 - - D5 A5 - - - | G5 - F5 - E5 F5 D5 - | D5 - - D5 Bb5 - - - | G5 - E5 - C5 D5 E5 - |
      F5 - - F5 A5 - - - | D6 - C6 - A5 - F5 - | G5 - - A5 Bb5 - A5 G5 | A5 - - - - - . . |
      C6 - - A5 F5 - A5 - | G5 - - E5 C5 - E5 - | F5 - - D5 Bb4 - D5 - | A5 - - - F5 - - - |
      Bb5 - - A5 G5 - D5 - | A5 - - F5 D5 - F5 - | E5 - A5 - C#6 - E6 - | C#6 - A5 - G5 - E5 -`) },
    bass: { voice: 'bass', pat: 'R.RRR.R.', vol: 0.55 },
    comp: [{ voice: 'strings', pat: 'x---x---', vol: 0.13 }],
    drums: [['tick', 'x.xx.xx.x.xx.xx.', 0.55], ['tomlow', 'x.....x.', 0.4], ['snare', '....x...|....x.xx', 0.35], ['crash', 'x...|....|....|....|....|....|....|....', 0.35]],
  },
  avoBatista: {
    name: 'Avô Batista', icon: '🧱', mood: 'Marcha com marteladas', bpm: 116, gain: 0.65,
    chords: chords('D D A A A7 A7 D D G G D D E7 E7 A A7'),
    lead: { voice: 'accordion', alt: 'flute', vol: 0.55, notes: bars(`
      F#5 - F#5 G5 A5 - F#5 - | D5 - F#5 - A5 - . . | E5 - E5 F#5 A5 - E5 - | C#5 - E5 - A5 - . . |
      G5 - G5 A5 B5 - G5 - | E5 - G5 - C#6 - . . | D6 - A5 - F#5 - A5 - | D5 - D5 D5 D5 - . . |
      B5 - - A5 G5 - B5 - | D6 - B5 - G5 - . . | A5 - - G5 F#5 - A5 - | D6 - A5 - F#5 - . . |
      G#5 - - F#5 E5 - G#5 - | B5 - G#5 - E5 - . . | A5 - C#6 - E6 - C#6 - | A5 - G5 - E5 - C#5 -`) },
    bass: { voice: 'tuba', pat: 'R.l.', vol: 0.6 },
    comp: [{ voice: 'accordion', pat: '.x.x', vol: 0.13 }],
    drums: [['kick', 'x.x.', 0.5], ['snare', '..x...xx|..x.x.x.', 0.35], ['hammer', '......x.|......xx', 0.7]],
  },
  mae: {
    name: 'Mãe', icon: '🧺', mood: 'Pop apressado', bpm: 140, gain: 0.7,
    chords: chords('A E F#m D A E D E F#m C#m D A Bm E A E'),
    lead: { voice: 'synth', alt: 'marimba', vol: 0.5, notes: bars(`
      E5 E5 C#5 E5 - A5 - E5 | B4 - E5 - G#5 - F#5 E5 | F#5 F#5 C#5 F#5 - A5 - F#5 | D5 - F#5 - A5 - . . |
      E5 E5 C#5 E5 - A5 - C#6 | B5 - G#5 - E5 - F#5 G#5 | A5 - F#5 - D5 - F#5 - | G#5 - B5 - - - . . |
      C#6 - - A5 F#5 - A5 - | G#5 - - E5 C#5 - E5 - | F#5 - - D5 A5 - F#5 - | E5 - - - C#5 - . . |
      D5 F#5 B5 - F#5 B5 - F#5 | G#5 - B5 - E6 - D6 B5 | C#6 - A5 - E5 - A5 - | G#5 - E5 - B4 - . .`) },
    bass: { voice: 'bass', pat: 'RRRRRRRR', vol: 0.48 },
    comp: [{ voice: 'piano', pat: 'x..x..x.', vol: 0.16 }],
    drums: [['kick', 'x.x.x.x.', 0.5], ['clap', '..x...x.', 0.5], ['hat', '.x.x.x.x', 0.5], ['tick', 'x.x.x.x.', 0.35]],
  },
  pai: {
    name: 'Pai', icon: '🎮', mood: 'Videojogo de 8 bits', bpm: 150, gain: 0.77, reverb: 0.05,
    chords: chords('Am F C G Am F G G F G Em Am F G Am Am'),
    lead: { voice: 'chip', alt: 'chip', altShift: -12, vol: 0.45, notes: bars(`
      A4 C5 E5 A5 - E5 A5 - | A5 - F5 - C5 - F5 - | E5 G5 C6 - G5 E5 G5 - | D5 - G5 - B5 - - - |
      C6 - B5 A5 E5 - A5 - | F5 A5 C6 - A5 F5 C5 - | D5 - G5 B5 D6 - B5 - | G5 - . G5 G5 B5 . . |
      C6 C6 . C6 A5 - F5 - | D6 D6 . D6 B5 - G5 - | E6 - D6 B5 G5 - B5 - | C6 - A5 - E5 - . . |
      A5 C6 F6 - C6 A5 C6 - | B5 D6 G6 - D6 B5 D6 - | E6 - C6 - A5 - C6 - | A5 . A5 A5 A5 - . .`) },
    bass: { voice: 'chipbass', pat: 'R.8.R.8.', vol: 0.55 },
    comp: [{ voice: 'chip', pat: '1234123412341234', vol: 0.1, center: 64 }],
    drums: [['kick', 'x...x...', 0.55], ['snare', '..x...x.|..x...xx', 0.4], ['hat', 'xxxxxxxx', 0.4]],
  },
  tio: {
    name: 'Tio', icon: '🌲', mood: 'Selva escura, com tambores', bpm: 94, gain: 0.69, reverb: 0.4,
    chords: chords('Dm Dm Eb Dm Dm Dm Bb A Gm Gm Dm Dm Eb Eb A A'),
    lead: { voice: 'flute', alt: 'clarinet', vol: 0.45, notes: bars(`
      D5 - - - - - F5 E5 | D5 - - A4 - - . . | Eb5 - - - G5 - F5 Eb5 | D5 - - - - - . . |
      A5 - - - - - G5 F5 | F5 - - D5 - - . . | Bb4 - D5 - F5 - - - | E5 - - - C#5 - . . |
      Bb5 - - A5 G5 - - - | D5 - - - . . . . | A5 - - G5 F5 - - - | D5 - - - . . . . |
      G5 - - F5 Eb5 - Bb4 - | Eb5 - - - . . . . | C#5 - E5 - G5 - - - | A5 - - - - - . .`) },
    bass: { voice: 'bass', pat: 'R--R--R-', vol: 0.55, low: 33 },
    comp: [{ voice: 'pad', pat: 'x-------', vol: 0.18, center: 55 }],
    drums: [['tomlow', 'x..x..x.', 0.6], ['conga', '.x.xx.xx.x.xx.x.', 0.45], ['tom', '......x.|....x.xx', 0.45], ['shaker', 'xxxxxxxx', 0.35]],
  },

  // ── Perigo ───────────────────────────────────────────────────────────
  perseguicao: {
    name: 'Perseguição', icon: '🏃', mood: 'Rápida; acelera quando o guardião se aproxima', bpm: 164, gain: 0.76, reverb: 0.08,
    chords: chords('Am Am F E Am Am F E Dm Dm Am Am F E F E'),
    lead: { voice: 'brass', alt: 'synth', vol: 0.48, notes: bars(`
      A5 - E5 A5 - E5 A5 B5 | C6 - B5 A5 E5 - . . | C6 - A5 C6 - A5 C6 D6 | B5 - G#5 E5 - - . . |
      A5 - E5 A5 - E5 A5 B5 | C6 - D6 C6 E6 - - - | F6 - E6 C6 A5 - C6 - | B5 - G#5 - E5 - G#5 B5 |
      D6 D6 . D6 A5 - F5 - | A5 - D6 - F6 - - - | C6 C6 . C6 A5 - E5 - | A5 - C6 - E6 - - - |
      F6 - - E6 C6 - A5 - | E6 - - B5 G#5 - E5 - | A5 C6 F6 - A5 C6 F6 - | G#5 B5 E6 - E6 E6 E6 -`) },
    bass: { voice: 'bass', pat: 'RR8RRR8R', vol: 0.55, low: 33 },
    comp: [{ voice: 'strings', pat: 'x.xx.xx.', vol: 0.15 }],
    drums: [['kick', 'x.x.x.x.', 0.6], ['snare', '..x...x.|..x..xxx', 0.5], ['hat', 'xxxxxxxxxxxxxxxx', 0.35]],
  },
  ladrao: {
    name: 'Ladrão', icon: '🦝', mood: 'Alarme cómico', bpm: 148, gain: 0.87,
    chords: chords('Gm Gm D7 D7 Gm Cm D7 Gm'),
    lead: { voice: 'muted', alt: 'clarinet', vol: 0.6, notes: bars(`
      G5 . D5 . G5 . D5 . | Bb5 A5 G5 F#5 G5 - . . | F#5 . D5 . F#5 . D5 . | C6 Bb5 A5 G5 F#5 - . . |
      G5 . Bb5 . D6 . Bb5 . | C6 . G5 . Eb5 . G5 . | F#5 G5 A5 Bb5 C6 - A5 - | G5 - D5 - G5 - . .`) },
    bass: { voice: 'tuba', pat: 'R.l.R.l.', vol: 0.6 },
    comp: [{ voice: 'pizz', pat: '.x.x.x.x', vol: 0.2 }],
    drums: [['bell', 'x.x.x.x.|........', 0.3], ['kick', 'x...x...', 0.5], ['snare', '..x...x.|..x.xxx.', 0.4], ['wood', '.x.x.x.x', 0.35]],
  },

  // ── Eventos ──────────────────────────────────────────────────────────
  fornada: {
    name: 'Fornada da Avó', icon: '🧁', mood: 'Polca doce e saltitona', bpm: 128, gain: 0.76,
    chords: chords('C F G C Am Dm G C'),
    lead: { voice: 'accordion', alt: 'musicbox', vol: 0.55, notes: bars(`
      E5 G5 C6 - G5 - E5 - | F5 A5 C6 - A5 - F5 - | G5 B5 D6 - B5 - G5 - | E6 - D6 - C6 - . . |
      C6 - A5 E5 - - A5 - | D6 - A5 F5 - - A5 - | B5 - D6 - G5 A5 B5 - | C6 - C6 C6 C6 - . .`) },
    bass: { voice: 'tuba', pat: 'R.l.', vol: 0.55 },
    comp: [{ voice: 'uke', pat: '.x.x', vol: 0.18 }],
    drums: [['kick', 'x.x.', 0.45], ['brush', '.x.x', 0.6], ['bell', '....|....|....|..x.', 0.35], ['shaker', 'xxxxxxxx', 0.35]],
  },
  noite: {
    name: 'Noite do Tobias', icon: '🌙', mood: 'Estrelas e mistério', bpm: 88, gain: 0.96, reverb: 0.5,
    chords: chords('Em C G D Em C Am B7'),
    lead: { voice: 'musicbox', alt: 'flute', vol: 0.5, notes: bars(`
      B5 - - - G5 - E5 - | C6 - - - G5 - - - | B5 - - - D6 - B5 - | A5 - - - - - . . |
      G5 - A5 - B5 - E6 - | E6 - - - C6 - G5 - | A5 - - - C6 - A5 - | B5 - - - D#5 - . .`) },
    bass: { voice: 'upright', pat: 'R---5---', vol: 0.45 },
    comp: [{ voice: 'pad', pat: 'x-------', vol: 0.16 }, { voice: 'pizz', pat: '12345432', vol: 0.16, center: 62 }],
    drums: [['shaker', '..x...x.', 0.35], ['tick', 'x.......', 0.3]],
  },
  chuva: {
    name: 'Chuva de Ovos', icon: '🥚', mood: 'Pingos a cair', bpm: 144, gain: 0.77,
    chords: chords('D Bm G A D Bm G A'),
    lead: { voice: 'marimba', alt: 'pizz', vol: 0.6, notes: bars(`
      A5 F#5 D5 . A5 F#5 D5 . | B5 F#5 D5 . B5 F#5 D5 . | B5 G5 D5 . B5 G5 D5 . | C#6 A5 E5 . C#6 A5 E5 . |
      D6 A5 F#5 . D6 A5 F#5 . | D6 B5 F#5 . D6 B5 F#5 . | G5 . B5 . D6 . B5 . | A5 . C#6 . E6 - . .`) },
    bass: { voice: 'bass', pat: 'R..R..5.', vol: 0.5 },
    comp: [{ voice: 'uke', pat: '..x...x.', vol: 0.16 }],
    drums: [['kick', 'x..x..x.', 0.45], ['clap', '....x...', 0.4], ['wood', 'x.x..x.x..x.x..x', 0.35], ['shaker', 'xxxxxxxx', 0.35]],
  },
  dourada: {
    name: 'Hora Dourada', icon: '🟡', mood: 'Disco com brilho', bpm: 118, gain: 0.67,
    chords: chords('Em7 A7 Em7 A7 Cmaj7 D Em7 B7'),
    lead: { voice: 'strings', alt: 'brass', vol: 0.6, notes: bars(`
      B5 - - G5 - - E5 - | A5 - - G5 - - E5 - | B5 - - D6 - - B5 - | C#6 - - A5 - - . . |
      E6 - - D6 B5 - G5 - | F#5 - A5 - D6 - - - | B5 - - G5 E5 - G5 - | F#5 - D#5 - B4 - . .`) },
    bass: { voice: 'bass', pat: 'R8R8R8R8', vol: 0.52 },
    comp: [{ voice: 'uke', pat: '..x...x...xx..x.', vol: 0.14, center: 64 }],
    drums: [['kick', 'x.x.x.x.', 0.6], ['clap', '..x...x.', 0.45], ['open', '.x.x.x.x', 0.4], ['bell', 'x.......|........', 0.2]],
  },
  novela: {
    name: 'Intervalo da Novela', icon: '💔', mood: 'Drama de telenovela', bpm: 100, gain: 0.88, reverb: 0.35,
    chords: chords('Am Dm G C F Bm7b5 E7 Am'),
    lead: { voice: 'strings', alt: 'accordion', vol: 0.65, notes: bars(`
      E5 - - - C6 - B5 A5 | A5 - - - F5 - - - | D5 - - - B5 - A5 G5 | G5 - - - E5 - - - |
      C5 - - - A5 - G5 F5 | F5 - - - D5 - - - | E5 - G#5 - B5 - D6 - | C6 - - - A5 - . .`) },
    bass: { voice: 'upright', pat: 'R--55-8-', vol: 0.5 },
    comp: [{ voice: 'piano', pat: '12342343', vol: 0.24, center: 58 }],
    drums: [['conga', '..x...xx', 0.4], ['shaker', 'x.xxx.xx', 0.35], ['rim', '...x....', 0.3]],
  },
  visita: {
    name: 'Visita Surpresa', icon: '🎁', mood: 'Fanfarra de festa', bpm: 124, gain: 0.76,
    chords: chords('Bb F C7 F Bb F C7 F'),
    lead: { voice: 'brass', alt: 'flute', vol: 0.5, notes: bars(`
      F5 . F5 F5 Bb5 - D6 - | C6 - A5 - F5 - . . | E5 . E5 E5 G5 - Bb5 - | A5 - C6 - F5 - . . |
      D6 - - Bb5 F5 - Bb5 - | C6 - - A5 F5 - A5 - | G5 - Bb5 - E5 - G5 - | F5 - F5 F5 F5 - . .`) },
    bass: { voice: 'tuba', pat: 'R.l.R.l.', vol: 0.55 },
    comp: [{ voice: 'piano', pat: '..x...x.', vol: 0.18 }],
    drums: [['kick', 'x...x...', 0.5], ['snare', '..x...x.|..x.xxx.', 0.4], ['crash', 'x...|....|....|....', 0.35], ['hat', 'xxxxxxxx', 0.3]],
  },
};

// ── Toques curtos (tocam uma vez, por cima da música) ──────────────────
export const JINGLES = {
  apanhado: {
    name: 'Apanhado!', icon: '😹', mood: 'Trombone triste', bpm: 120, gain: 1.23, once: true, chords: chords('Gm D7'),
    lead: { voice: 'muted', vol: 0.8, notes: bars('G4 - F#4 - F4 - E4 - | Eb4 - - - - - . .') },
    bass: { voice: 'tuba', pat: 'R...|R---', vol: 0.4 },
  },
  escapaste: {
    name: 'Escapaste!', icon: '😮‍💨', mood: 'Ufa, já está', bpm: 150, gain: 1.51, once: true, chords: chords('G C'),
    lead: { voice: 'brass', vol: 0.55, notes: bars('G4 B4 D5 G5 - D5 G5 B5 | C6 - - - . . . .') },
    bass: { voice: 'bass', pat: 'R.5.|R---', vol: 0.5 }, drums: [['snare', 'xxxxxxxx|x.......', 0.3], ['crash', '....|x...', 0.4]],
  },
  raro: {
    name: 'Animal raro', icon: '🌟', mood: 'Descoberta brilhante', bpm: 138, gain: 0.87, once: true, reverb: 0.4, chords: chords('Eb F G'),
    lead: { voice: 'musicbox', vol: 0.6, notes: bars('Eb5 G5 Bb5 Eb6 Bb5 G5 Bb5 Eb6 | F5 A5 C6 F6 C6 A5 C6 F6 | G6 - - - - - . .') },
    comp: [{ voice: 'strings', pat: 'x-------', vol: 0.25 }], bass: { voice: 'bass', pat: 'R---', vol: 0.45 }, drums: [['bell', '....|....|x...', 0.4], ['crash', '....|....|x...', 0.35]],
  },
  rebirth: {
    name: 'Rebirth', icon: '✨', mood: 'Subida triunfal', bpm: 132, gain: 1, once: true, reverb: 0.35, chords: chords('C F G C'),
    lead: { voice: 'brass', vol: 0.6, notes: bars('C5 . C5 C5 E5 - G5 - | A5 - F5 - A5 - C6 - | B5 - G5 - B5 - D6 - | E6 - - - C6 - - -') },
    comp: [{ voice: 'strings', pat: 'x-------', vol: 0.25 }], bass: { voice: 'tuba', pat: 'R.R.|R.R.|R.R.|R---', vol: 0.55 },
    drums: [['tomlow', 'x.x.|x.x.|xxxx|x...', 0.5], ['snare', '........|........|xxxxxxxx|........', 0.35], ['crash', 'x...|....|....|x...', 0.45]],
  },
};
