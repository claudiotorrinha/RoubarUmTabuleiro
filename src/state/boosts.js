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

/** Segundos de espera até se poder comprar de novo (boost ou 'hatchNow'). */
export function cooldownLeft(profile, id) {
  return Math.max(0, profile?.cooldowns?.[id] ?? 0);
}

/** Pode comprar agora? { ok, reason: 'active' | 'cooldown' | 'coins' } */
export function boostStatus(profile, id) {
  const d = def(id);
  if (boostLeft(profile, id) > 0) return { ok: false, reason: 'active' };
  if (cooldownLeft(profile, id) > 0) return { ok: false, reason: 'cooldown' };
  if (profile.coins < incomePrice(profile, d)) return { ok: false, reason: 'coins' };
  return { ok: true };
}

/** Compra um boost (não se acumula: só quando não está ativo nem em espera). Devolve true se comprou. */
export function buyBoost(profile, id) {
  const d = def(id);
  if (!d || !boostStatus(profile, id).ok) return false;
  profile.coins -= incomePrice(profile, d);
  profile.boosts ??= {};
  profile.boosts[id] = d.seconds;
  return true;
}

/** Começa a espera de uma coisa (ex.: choco rápido). */
export function startCooldown(profile, id, seconds) {
  profile.cooldowns ??= {};
  profile.cooldowns[id] = seconds;
}

/** Desconta o tempo dos boosts ativos e das esperas. Devolve os boosts que acabaram agora (para avisar). */
export function tickBoosts(profile, dt) {
  const ended = [];
  for (const [id, left] of Object.entries(profile.boosts ?? {})) {
    if (left <= 0) continue;
    profile.boosts[id] = left - dt;
    if (profile.boosts[id] <= 0) {
      profile.boosts[id] = 0;
      const d = def(id);
      if (d?.cooldown) startCooldown(profile, id, d.cooldown);   // espera até poder comprar outro
      ended.push(d);
    }
  }
  for (const [id, left] of Object.entries(profile.cooldowns ?? {})) if (left > 0) profile.cooldowns[id] = Math.max(0, left - dt);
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
