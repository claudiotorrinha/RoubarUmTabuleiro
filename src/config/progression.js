// CONFIG · mutações, fusões/híbridos, loja de ovos e caderneta (fase 4).

// Mutações: chance ao chocar (eventos podem aumentar), multiplicador de moedas e aspeto.
// event: true -> só aparecem em eventos (fase 5).
export const mutations = {
  dourado:   { label: 'Dourado',   icon: '🟡', mult: 2,   chance: 0.04 },
  diamante:  { label: 'Diamante',  icon: '💎', mult: 3,   chance: 0.015 },
  arcoiris:  { label: 'Arco-íris', icon: '🌈', mult: 5,   chance: 0.004 },
  bolo:      { label: 'Bolo',      icon: '🎂', mult: 2.5, chance: 0, event: true },
  estrelado: { label: 'Estrelado', icon: '⭐', mult: 4,   chance: 0, event: true },
};

// Fusão: preço = (preço de venda dos dois) * costFactor; demora `seconds`;
// "fusão perfeita" (resultado com mutação) com perfectChance.
export const fusion = {
  seconds: 6,
  costFactor: 0.6,
  perfectChance: 0.08,
};

// Híbridos: combinações específicas (a ordem dos pais não importa). head/body dizem que
// animal dá a parte de cima e a de baixo. Raridade = uma acima do pai mais raro; zona = a mais alta.
export const hybrids = [
  { id: 'gatabelha',        name: 'Gatabelha',          a: 'gatinhoRonrom',     b: 'abelhaDocinha',      head: 'gatinhoRonrom',      body: 'abelhaDocinha' },
  { id: 'pinguimPedreiro',  name: 'Pinguim Pedreiro',   a: 'pinguimPatinador',  b: 'castorTrolha',       head: 'pinguimPatinador',   body: 'castorTrolha' },
  { id: 'grifo',            name: 'Grifo',              a: 'leaoJuba',          b: 'periquitoTagarela',  head: 'periquitoTagarela',  body: 'leaoJuba' },
  { id: 'leaoPermanente',   name: 'Leão Permanente',    a: 'canicheCabeleireiro', b: 'leaoJuba',         head: 'leaoJuba',           body: 'canicheCabeleireiro' },
  { id: 'galidragao',       name: 'Galidragão',         a: 'galinhaPedres',     b: 'dragaoDoMato',       head: 'galinhaPedres',      body: 'dragaoDoMato' },
  { id: 'vacoala',          name: 'Vacoala',            a: 'vacaLeiteira',      b: 'coalaAbracinhos',    head: 'coalaAbracinhos',    body: 'vacaLeiteira' },
  { id: 'porcofante',       name: 'Porcofante',         a: 'porquinhoGuloso',   b: 'elefanteTrombinhas', head: 'elefanteTrombinhas', body: 'porquinhoGuloso' },
  { id: 'tigrelho',         name: 'Tigrelho',           a: 'tigreRabugento',    b: 'coelhoCenoura',      head: 'coelhoCenoura',      body: 'tigreRabugento' },
  { id: 'pandinguim',       name: 'Pandinguim',         a: 'pandaDoComando',    b: 'pinguimPatinador',   head: 'pandaDoComando',     body: 'pinguimPatinador' },
  { id: 'javamster',        name: 'Javamster',          a: 'hamsterBochechas',  b: 'javaliResmungao',    head: 'hamsterBochechas',   body: 'javaliResmungao' },
  { id: 'peixepato',        name: 'Peixe-Pato',         a: 'peixinhoDourado',   b: 'patinhoBanheira',    head: 'patinhoBanheira',    body: 'peixinhoDourado' },
  { id: 'ratirafa',         name: 'Ratirafa',           a: 'girafaPescocuda',   b: 'ratinhoQueijeiro',   head: 'ratinhoQueijeiro',   body: 'girafaPescocuda' },
  { id: 'abelhaDaSeda',     name: 'Abelha-da-Seda',     a: 'bichoDaSeda',       b: 'abelhaDocinha',      head: 'abelhaDocinha',      body: 'bichoDaSeda' },
  { id: 'coelhuru',         name: 'Coelhuru',           a: 'coelhoCenoura',     b: 'canguruBolsinhas',   head: 'coelhoCenoura',      body: 'canguruBolsinhas' },
  { id: 'gatocornio',       name: 'Gatocórnio',         a: 'tobiasCosmico',     b: 'unicornioEstrelado', head: 'tobiasCosmico',      body: 'unicornioEstrelado' },
  { id: 'canicoEspetado',   name: 'Caniço Espetado',    a: 'canicheCabeleireiro', b: 'ouricoAlfineteiro', head: 'ouricoAlfineteiro', body: 'canicheCabeleireiro' },
  { id: 'elefixe',          name: 'Elefixe',            a: 'elefanteTrombinhas', b: 'peixinhoDourado',   head: 'elefanteTrombinhas', body: 'peixinhoDourado' },
  { id: 'vacassaro',        name: 'Vacássaro',          a: 'vacaLeiteira',      b: 'periquitoTagarela',  head: 'periquitoTagarela',  body: 'vacaLeiteira' },
];

// Loja de ovos da base (para os dias de azar): ovos comuns das zonas 1–2.
// O ovo comprado vai direto para o cercado. size: null = tamanho sorteado.
export const shop = {
  eggs: [
    { id: 'ovoTobias', name: 'Ovo do Tobias', zone: 0, rarity: 'comum', price: 600 },
    { id: 'ovoBisavo', name: 'Ovo da Bisavó', zone: 1, rarity: 'comum', price: 4000 },
    // Desbloqueados com rebirths (rebirth: n = a partir do rebirth n)
    { id: 'ovoAvo', name: 'Ovo da Avó', zone: 2, rarity: 'raro', price: 75000, rebirth: 1 },
    { id: 'ovoTorrinha', name: 'Ovo do Avô Torrinha', zone: 3, rarity: 'raro', price: 600000, rebirth: 3 },
    { id: 'ovoBatista', name: 'Ovo do Avô Batista', zone: 4, rarity: 'raro', price: 5000000, rebirth: 5 },
    { id: 'ovoMae', name: 'Ovo da Mãe', zone: 5, rarity: 'raro', price: 40000000, rebirth: 7 },
    { id: 'ovoPai', name: 'Ovo do Pai', zone: 6, rarity: 'raro', price: 300000000, rebirth: 9 },
    // Ovos comuns das zonas seguintes: aparecem quando se tem a velocidade recomendada da zona (speedUnlock)
    { id: 'ovoComumAvo', name: 'Ovo da Avó', zone: 2, rarity: 'comum', price: 40000, speedUnlock: true },
    { id: 'ovoComumTorrinha', name: 'Ovo do Avô Torrinha', zone: 3, rarity: 'comum', price: 80000, speedUnlock: true },
    { id: 'ovoComumBatista', name: 'Ovo do Avô Batista', zone: 4, rarity: 'comum', price: 300000, speedUnlock: true },
    { id: 'ovoComumMae', name: 'Ovo da Mãe', zone: 5, rarity: 'comum', price: 800000, speedUnlock: true },
    { id: 'ovoComumPai', name: 'Ovo do Pai', zone: 6, rarity: 'comum', price: 3000000, speedUnlock: true },
    { id: 'ovoComumTio', name: 'Ovo do Tio', zone: 7, rarity: 'comum', price: 8000000, speedUnlock: true },
  ],
  // Boosts temporários (contam só com o jogo aberto). Preço = o maior entre `min` e
  // `incomeSeconds` segundos do rendimento atual (sem contar boosts).
  // Não se acumulam (não se compra outro igual enquanto está ativo) e, quando acabam,
  // há `cooldown` segundos de espera até se poder comprar de novo.
  boosts: [
    { id: 'speed', icon: '🧃', name: 'Poção de velocidade', text: 'Andas x1,2', mult: 1.2, seconds: 120, min: 50000, incomeSeconds: 300, cooldown: 600 },   // x1,5 valia saltar 2–3 zonas; x1,2 vale ~1
    { id: 'coins', icon: '💸', name: 'Duplicador de moedas', text: 'Moedas x2', mult: 2, seconds: 300, min: 100000, incomeSeconds: 270, cooldown: 600 },   // < 300 s de rendimento extra: não é dinheiro grátis
    { id: 'luck', icon: '🍀', name: 'Amuleto da sorte', text: 'Ovos mais raros nos ninhos', mult: 1.8, seconds: 300, min: 75000, incomeSeconds: 300, cooldown: 600 },
    { id: 'disguise', icon: '🥸', name: 'Disfarce', text: 'Os guardiões não te veem', seconds: 20, min: 3000000, incomeSeconds: 900, cooldown: 900 }   // forte: milhões e 15 min de espera,
  ],
  // Ajudas para o cercado
  hatchNow: { min: 2000, incomeSeconds: 90, cooldown: 300 },   // 5 min de espera entre usos               // choco rápido: todos os ovos do cercado chocam já
  inventoryUpgrade: { slots: 10, base: 10000, growth: 3, max: 10 },   // +10 lugares na mochila (preço cresce)
};

// Caderneta: completar os 5 animais normais de uma zona dá +zoneBonus ao multiplicador
// de moedas (permanente); completar todos os híbridos dá +hybridBonus.
export const book = {
  zoneBonus: 0.1,
  hybridBonus: 0.25,
};
