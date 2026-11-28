// CONFIG · piscina. Sem minijogo: enquanto o jogador está dentro de água ganha
// velocidade automaticamente. A loja melhora a piscina e vende equipamento.
//
// Velocidade ganha por segundo = gainPerSecond * (1 + velocidade * gainPerSpeed)
//                                * multiplicador da piscina * equipamento (tudo acumulável)
// Afinado com tools/balance/ (DT-21): o jogador simulado chega à Zona 8 por volta das 5 h
// e as compras ficam espalhadas pelo jogo (as últimas são objetivos para depois do fim).

export const pool = {
  gainPerSecond: 0.028,        // subiu com os preços mais exponenciais (DT-34), para o fim continuar nas ~5 h
  gainPerSpeed: 0,            // 0 = o ganho não cresce com a velocidade (senão dispara no fim)
  swimSpeedFactor: 0.55,       // a nadar anda-se mais devagar do que a pé

  // Melhorias da piscina (níveis). Cada nível soma levelBonus ao multiplicador.
  levels: {
    max: 10,
    levelBonus: 0.3,
    // Preço de cada nível (o 1.º custa prices[0]…)
    prices: [3000, 14000, 69000, 330000, 1600000, 7600000, 37000000, 180000000, 850000000, 4100000000],   // ×4,8 por nível (DT-34)
    names: ['Piscina de plástico', 'Piscina do quintal', 'Piscina com escadinhas', 'Piscina com trampolim',
      'Piscina com escorrega', 'Piscina aquecida', 'Piscina com ondas', 'Piscina olímpica',
      'Parque aquático', 'Parque aquático gigante', 'Oceano privado'],
  },

  // Equipamento: cada peça multiplica a velocidade ganha (acumulável).
  shop: [
    { id: 'touca',      name: 'Touca',      icon: '🧢', price: 4000,    mult: 1.1 },
    { id: 'oculos',     name: 'Óculos',     icon: '🥽', price: 26000,    mult: 1.1 },
    { id: 'bracadeiras', name: 'Braçadeiras', icon: '🦺', price: 170000, mult: 1.15 },
    { id: 'snorkel',    name: 'Snorkel',    icon: '🤿', price: 1100000,   mult: 1.15 },
    { id: 'barbatanas', name: 'Barbatanas', icon: '🦶', price: 7100000,  mult: 1.2 },
    { id: 'prancha',    name: 'Prancha',    icon: '🏄', price: 46000000,  mult: 1.2 },
    { id: 'fato',       name: 'Fato de natação', icon: '🩱', price: 300000000, mult: 1.25 },
    { id: 'motor',      name: 'Motor de hélice', icon: '🚤', price: 2000000000, mult: 1.3 },
  ],
};
