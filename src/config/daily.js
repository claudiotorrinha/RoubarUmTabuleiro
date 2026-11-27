// CONFIG · missões diárias e prémio por entrar todos os dias.
// Os prémios em moedas acompanham o rendimento (para valerem a pena em qualquer fase):
// moedas = max(min, rendimento sem boosts × incomeSeconds).

export const daily = {
  // 3 missões por dia, sorteadas (sempre as mesmas para o mesmo jogador no mesmo dia)
  missionsPerDay: 3,
  missions: [
    { type: 'steal', text: (m) => `Rouba ${m.target} ovos`, target: [3, 5, 8], reward: { min: 150, incomeSeconds: 90 } },
    { type: 'stealZone', text: (m, z) => `Rouba ${m.target} ovos em ${z.icon} ${z.short}`, target: [2, 3, 5], reward: { min: 200, incomeSeconds: 120 } },
    { type: 'deliver', text: (m) => `Pousa ${m.target} ovos no cercado`, target: [3, 5, 8], reward: { min: 150, incomeSeconds: 100 } },
    { type: 'hatch', text: (m) => `Choca ${m.target} animais`, target: [3, 5, 8], reward: { min: 150, incomeSeconds: 90 } },
    { type: 'hatchRare', text: (m) => `Choca ${m.target === 1 ? '1 animal Raro' : `${m.target} animais Raros`} ou melhores`, target: [1, 2, 3], reward: { min: 250, incomeSeconds: 150 } },
    { type: 'swim', text: (m) => `Nada ${m.target} segundos na piscina`, target: [30, 60, 90], reward: { min: 100, incomeSeconds: 60 } },
    { type: 'earn', text: (m) => `Ganha ${m.label} moedas`, target: [240, 480, 900], reward: { min: 150, incomeSeconds: 90 } },   // target = segundos de rendimento
    { type: 'fusion', text: () => 'Faz uma fusão', target: [1, 1, 1], reward: { min: 300, incomeSeconds: 150 }, minHatched: 12 },   // só quando já há animais para fundir
    { type: 'caughtBy', text: (m, z) => `Deixa-te apanhar pelo guardião de ${z.icon} ${z.short} 😹`, target: [1, 1, 1], reward: { min: 100, incomeSeconds: 45 } },
  ],
  // Bónus por fazer as 3 missões do dia
  allBonus: { min: 500, incomeSeconds: 300, boost: 'luck' },

  // Prémio por entrar: um por dia, num ciclo de 7 dias (não se perde a sequência se faltar um dia)
  loginRewards: [
    { icon: '💰', label: 'Moedas', coins: { min: 200, incomeSeconds: 120 } },
    { icon: '🧃', label: 'Poção de velocidade', boost: 'speed' },
    { icon: '💰', label: 'Moedas', coins: { min: 500, incomeSeconds: 240 } },
    { icon: '🥚', label: 'Ovo Épico', egg: 'epico' },
    { icon: '💸', label: 'Duplicador de moedas', boost: 'coins' },
    { icon: '💰', label: 'Muitas moedas', coins: { min: 1500, incomeSeconds: 480 } },
    { icon: '🌟', label: 'Ovo Lendário + Amuleto da sorte', egg: 'lendario', boost: 'luck' },
  ],
};
