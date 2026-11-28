// CONFIG · fase 5: eventos, ladrões, cadeado e rebirth.

// ── Eventos ─────────────────────────────────────────────────────────
// Um evento a cada 8–12 min de jogo, com faixa no topo e contagem decrescente.
export const events = {
  firstAfterMinutes: 4,
  everyMinutes: [8, 12],
  types: {
    fornada: {
      name: 'Fornada da Avó', icon: '🧁', seconds: [120, 180],
      text: 'Chovem bolos por todo o mapa! E há ovos com a mutação Bolo!',
      cakes: 24, cakeBoost: 1.5, cakeBoostSeconds: 8,
      boloEggShare: 0.4,          // fração dos ninhos que passam a ter ovos com mutação Bolo
    },
    noite: {
      name: 'Noite do Tobias', icon: '🌙', seconds: [120, 180],
      text: 'Ficou de noite! Há ninhos com animais SECRETOS!',
      secretNestsPerZone: 1, estreladoChance: 0.2,
    },
    chuva: {
      name: 'Chuva de Ovos', icon: '🥚', seconds: [120, 150],
      text: 'Estão a cair ovos do céu! Apanha-os — ninguém te persegue por estes!',
      eggs: 16,
    },
    dourada: {
      name: 'Hora Dourada', icon: '🟡', seconds: [120, 180],
      text: 'Muito mais hipótese de animais Dourados!',
      douradoLuck: 6,             // a chance de Dourado fica 6 vezes maior ao chocar
    },
    novela: {
      name: 'Intervalo da Novela', icon: '📺', seconds: [60, 60],
      text: 'Os familiares foram todos ver a novela! 1 minuto sem guardiões!',
    },
    visita: {
      name: 'Visita Surpresa', icon: '🎁', seconds: [120, 150],
      text: 'Um familiar veio à base com um ovo especial! Vai buscá-lo!',
      rarities: ['epico', 'lendario', 'mitico'], secretChance: 0.1,
    },
  },
};

// ── Ladrões ────────────────────────────────────────────────────────
// Um guaxinim mascarado tenta levar um animal da base (desligado no "Modo calmo").
export const thieves = {
  firstAfterMinutes: 6,
  everyMinutes: [6, 10],
  minAnimals: 3,             // só aparece se houver pelo menos 3 animais no cercado
  maxPlayerDistance: 140,    // só aparece se o jogador estiver perto (base ou zonas 1–2) para poder defender
  speed: 5.5,                // m/s (o jogador é sempre mais rápido)
  stealSeconds: 3,           // tempo a "agarrar" o animal
  catchDistance: 1.6,
  reward: 0.5,               // apanhar o ladrão dá moedas = rendimento do cercado × 30 s × reward
};

// ── Cadeado ────────────────────────────────────────────────────────
// Cúpula de energia à volta da base que os ladrões não atravessam.
export const lock = {
  seconds: 60,
  perRebirthSeconds: 10,
  cooldownSeconds: 180,
  radius: 30,
};

// ── Rebirth ────────────────────────────────────────────────────────
// Cada linha: preço em moedas + um animal (da zona indicada, com pelo menos esta raridade).
// Recompensas: multiplicador de moedas, +1 lugar no cercado, +10 s de cadeado, chapéu
// e/ou rasto exclusivo, ovos novos na loja (shop.eggs com rebirth: n), 2.º andar no rebirth 3.
// Afinado com tools/balance/ (DT-22).
export const rebirths = [
  { coins: 60000,       animal: { zone: 1, rarity: 'lendario' }, coinMult: 1.5, hat: 'coroa' },
  { coins: 300000,      animal: { zone: 2, rarity: 'lendario' }, coinMult: 2,   trail: 'estrelas' },
  { coins: 1200000,     animal: { zone: 3, rarity: 'lendario' }, coinMult: 2.5, hat: 'cartola', floor2: true },
  { coins: 4000000,     animal: { zone: 3, rarity: 'mitico' },   coinMult: 3,   hat: 'pirata' },
  { coins: 12000000,    animal: { zone: 4, rarity: 'lendario' }, coinMult: 3.5, trail: 'arcoiris' },
  { coins: 35000000,    animal: { zone: 4, rarity: 'mitico' },   coinMult: 4,   hat: 'viking' },
  { coins: 100000000,   animal: { zone: 5, rarity: 'lendario' }, coinMult: 5,   hat: 'mago' },
  { coins: 300000000,   animal: { zone: 5, rarity: 'mitico' },   coinMult: 6,   trail: 'fogo' },
  { coins: 900000000,   animal: { zone: 6, rarity: 'lendario' }, coinMult: 7,   hat: 'astronauta' },
  { coins: 2500000000,  animal: { zone: 6, rarity: 'mitico' },   coinMult: 8,   hat: 'aureola' },
];

// O que se mantém num rebirth (o resto — moedas, animais, ovos, inventário — perde-se).
export const rebirthKeeps = { speed: true, collection: true, cosmetics: true, pool: true, slots: true };

// Rastos (efeito atrás do jogador) desbloqueados por rebirth.
export const trails = {
  estrelas: { label: 'Estrelas', colors: ['#ffe066', '#ffffff'] },
  arcoiris: { label: 'Arco-íris', colors: ['#e63946', '#ffbe0b', '#06d6a0', '#3a86ff', '#8338ec'] },
  fogo: { label: 'Fogo', colors: ['#ff6b00', '#ffd60a', '#d00000'] },
  // À venda na Loja
  bolhas: { label: 'Bolhas', colors: ['#a2d2ff', '#ffffff', '#bde0fe'], shop: 1000000 },
  coracoes: { label: 'Corações', colors: ['#ff2e88', '#ff9ecf'], shop: 8000000 },
  folhas: { label: 'Folhas', colors: ['#3dff7a', '#2a9d8f', '#ffe600'], shop: 60000000 },
};
