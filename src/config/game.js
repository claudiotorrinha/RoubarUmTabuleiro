// CONFIG · regras gerais do jogo (tempos, movimento, gravação, câmara).

export const game = {
  // Prenda de Natal: o jogo só abre a partir daqui, pela hora da internet (DT-36).
  // Em dezembro Portugal está em UTC+0 → meia-noite de 25/12 em Lisboa.
  unlockAt: '2026-12-25T00:00:00Z',

  autosaveSeconds: 10,
  offlineMaxHours: 2,

  // Velocidade do jogador. A "velocidade" do perfil é um número (0..1000+).
  // Metros/segundo = walkBase + sqrt(velocidade) * walkPerSqrtSpeed
  startSpeed: 10,
  walkBase: 6,
  walkPerSqrtSpeed: 0.9,
  stealthFactor: 0.45,     // Shift (furtivo)
  jumpVelocity: 8.5,
  gravity: 24,
  playerRadius: 0.45,

  // Cercado
  startSlots: 8,
  slotPriceBase: 200,
  slotPriceGrowth: 2.6,
  maxSlotsPerFloor: 16,
  inventorySlots: 60,      // animais guardados (não dão moedas)

  // Ninhos
  nestRefillSeconds: 25,
  caughtEggSeconds: 30,      // apanhado com um ovo: o ovo fica no chão, onde foi apanhado, este tempo (depois volta ao ninho)
  droppedEggSeconds: 20,     // ovo largado de propósito (manter E): volta ao ninho ao fim deste tempo
  eggResetMinutes: 10,
  eggResetWarningSeconds: 30,

  // Guardiões só "pensam" quando o jogador está a menos desta distância da zona
  guardianActiveDistance: 45,
  // Zonas mais longe do que isto (em Z) não são desenhadas (desempenho)
  zoneDrawDistance: 95,

  // Perseguição: o guardião corre como um jogador com a velocidade recomendada
  // da zona, vezes este fator. Cada zona pode ter o seu (zones[i].chaseFactor),
  // afinado com tools/balance/chase-test.js; este é só o valor por omissão.
  guardianChaseFactor: 1.0,
  // Segundos que o guardião demora a reagir ao roubo: de wakeMax (barra de sono vazia)
  // a wakeMin (barra quase cheia). Andar furtivo dá mais avanço.
  guardianWakeMin: 0.25,
  guardianWakeMax: 1.0,

  // Apanhado (volta à base, o ovo volta ao ninho)
  caughtAnimSeconds: 1.6,

  // Venda de animais: fração do rendimento de X segundos
  sellIncomeSeconds: 60,
  sellConfirmFromRarity: 'lendario',

  difficulty: {
    facil:  { label: 'Fácil',  guardianSpeed: 0.8, attention: 0.6 },
    normal: { label: 'Normal', guardianSpeed: 1.0, attention: 1.0 },
  },

  camera: {
    minDist: 4, maxDist: 16, startDist: 9,
    minPitch: 0.1, maxPitch: 1.3, startPitch: 0.45,
    sensitivity: 0.005,
  },

  // Portal da base: teleporte pago para a entrada de uma zona (só zonas para onde já se tem a
  // velocidade recomendada, e sem ovo nas mãos). Preço = o maior entre o mínimo da zona e
  // `incomeSeconds[i]` segundos do rendimento atual — as duas coisas sobem com a zona, para
  // uma zona mais difícil custar sempre mais.
  teleport: {
    minPrice: [25, 120, 400, 1500, 6000, 25000, 100000, 400000],
    incomeSeconds: [3, 6, 10, 16, 25, 40, 60, 90],
  },
};
