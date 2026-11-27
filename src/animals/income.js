// Rendimento dos animais: base da raridade × zona × tamanho × mutação × rebirth × caderneta.

import { CONFIG } from '../config/index.js';

export function rebirthMultiplier(profile) {
  const row = CONFIG.rebirths[profile.rebirths - 1];
  return row?.coinMult ?? 1;
}

export function animalIncome(animal, profile) {
  const r = CONFIG.rarities[animal.rarity]?.income ?? 1;
  const z = CONFIG.zones[animal.zone]?.incomeMult ?? 1;
  const s = CONFIG.sizes[animal.size]?.income ?? 1;
  const m = animal.mutation ? (CONFIG.mutations?.[animal.mutation]?.mult ?? 1) : 1;
  return r * z * s * m * rebirthMultiplier(profile) * (1 + (profile.bookBonus ?? 0));
}

export function totalIncome(profile, { boosts = true } = {}) {
  let sum = 0;
  for (const slot of profile.slots) if (slot?.kind === 'animal') sum += animalIncome(slot.animal, profile);
  // Duplicador de moedas da Loja (boost temporário)
  if (boosts && (profile.boosts?.coins ?? 0) > 0) sum *= CONFIG.shop.boosts.find((b) => b.id === 'coins')?.mult ?? 1;
  return sum;
}

export function sellPrice(animal, profile) {
  return Math.max(1, Math.round(animalIncome(animal, profile) * CONFIG.game.sellIncomeSeconds));
}
