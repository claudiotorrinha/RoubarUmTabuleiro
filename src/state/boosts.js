// ESTADO · boosts temporários comprados na Loja (velocidade, moedas, sorte, disfarce).
// profile.boosts = { id: segundosQueFaltam }; contam só com o jogo aberto (tickBoosts).

import { CONFIG } from '../config/index.js';
import { totalIncome } from '../animals/income.js';

const def = (id) => CONFIG.shop.boosts.find((b) => b.id === id);

/** Segundos que faltam do boost (0 se não está ativo). */
export function boostLeft(profile, id) {
  return Math.max(0, profile?.boosts?.[id] ?? 0);
}

/** Multiplicador do boost (1 se não está ativo). */
export function boostMult(profile, id) {
  return boostLeft(profile, id) > 0 ? (def(id)?.mult ?? 1) : 1;
}

/** Preço de um boost ou ajuda: o maior entre o mínimo e uns segundos do rendimento (sem boosts). */
export function incomePrice(profile, { min, incomeSeconds }) {
  return Math.max(min, Math.round(totalIncome(profile, { boosts: false }) * incomeSeconds));
}

/** Compra (ou prolonga) um boost. Devolve true se comprou. */
export function buyBoost(profile, id) {
  const d = def(id);
  const price = incomePrice(profile, d);
  if (!d || profile.coins < price) return false;
  profile.coins -= price;
  profile.boosts ??= {};
  profile.boosts[id] = boostLeft(profile, id) + d.seconds;
  return true;
}

/** Desconta o tempo dos boosts ativos. Devolve os que acabaram agora (para avisar). */
export function tickBoosts(profile, dt) {
  const ended = [];
  for (const [id, left] of Object.entries(profile.boosts ?? {})) {
    if (left <= 0) continue;
    profile.boosts[id] = left - dt;
    if (profile.boosts[id] <= 0) { profile.boosts[id] = 0; ended.push(def(id)); }
  }
  return ended.filter(Boolean);
}

/** Lugares da mochila (base + melhorias compradas). */
export function inventoryMax(profile) {
  return CONFIG.game.inventorySlots + (profile.inventoryBonus ?? 0);
}

/** Preço da próxima melhoria da mochila (null se já está no máximo). */
export function inventoryUpgradePrice(profile) {
  const u = CONFIG.shop.inventoryUpgrade;
  const n = Math.round((profile.inventoryBonus ?? 0) / u.slots);
  return n >= u.max ? null : Math.round(u.base * Math.pow(u.growth, n));
}
