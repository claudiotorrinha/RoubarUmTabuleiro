// CONFIG · raridades e tamanhos de ovos.

// Ordem importa: do mais comum ao mais raro.
// chance: probabilidade base (os Secretos só aparecem em eventos -> chance 0).
// income: moedas/s base de um animal desta raridade (zona 1, tamanho M=1).
// hatchSeconds: tempo de choque.
// carrySlow: multiplicador de velocidade ao carregar um ovo desta raridade.
export const rarities = {
  comum:    { label: 'Comum',    color: '#9aa5b1', glow: 0.0, chance: 60, income: 1,   hatchSeconds: 5,   carrySlow: 1.00 },
  raro:     { label: 'Raro',     color: '#3fa7ff', glow: 0.2, chance: 25, income: 3,   hatchSeconds: 15,  carrySlow: 0.97 },
  epico:    { label: 'Épico',    color: '#a855f7', glow: 0.4, chance: 10, income: 8,   hatchSeconds: 40,  carrySlow: 0.94 },
  lendario: { label: 'Lendário', color: '#f5a524', glow: 0.7, chance: 4,  income: 20,  hatchSeconds: 90,  carrySlow: 0.90 },
  mitico:   { label: 'Mítico',   color: '#ff3d6e', glow: 1.0, chance: 1,  income: 50,  hatchSeconds: 180, carrySlow: 0.86 },
  secreto:  { label: 'Secreto',  color: '#22e3c4', glow: 1.4, chance: 0,  income: 150, hatchSeconds: 240, carrySlow: 0.82 },
};

export const rarityOrder = ['comum', 'raro', 'epico', 'lendario', 'mitico', 'secreto'];

// Tamanhos dos ovos: chance de sorteio, multiplicador de rendimento,
// escala visual e multiplicador de velocidade ao carregar.
export const sizes = {
  P:  { label: 'P',  chance: 40, income: 1.0, scale: 0.8, carrySlow: 0.92 },
  M:  { label: 'M',  chance: 35, income: 1.5, scale: 1.0, carrySlow: 0.84 },
  G:  { label: 'G',  chance: 20, income: 2.2, scale: 1.25, carrySlow: 0.74 },
  XL: { label: 'XL', chance: 5,  income: 3.5, scale: 1.55, carrySlow: 0.62 },
};
