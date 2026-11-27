// ESTADO · rebirth: requisitos (moedas + um animal), o que se perde e o que se ganha.
// Perde: moedas, animais (cercado e inventário), ovos e fusão em curso.
// Mantém: velocidade, caderneta, cosméticos, piscina e lugares do cercado (CONFIG.rebirthKeeps).
// Ganha: multiplicador de moedas, +1 lugar, +10 s de cadeado, chapéu/rasto, ovos novos na loja,
// e o 2.º andar no cercado a partir do rebirth 3.

import { CONFIG } from '../config/index.js';
import { animalIncome } from '../animals/income.js';

export function nextRebirth(profile) {
  return CONFIG.rebirths[profile.rebirths] ?? null;
}

/** Procura um animal que cumpra o requisito (o que dá menos moedas, para não gastar o melhor). */
export function findRequiredAnimal(profile, req) {
  const order = CONFIG.rarityOrder;
  const ok = (a) => a.zone === req.zone && order.indexOf(a.rarity) >= order.indexOf(req.rarity);
  const cands = [
    ...profile.slots.map((s, i) => (s?.kind === 'animal' && ok(s.animal) ? { inv: false, i, a: s.animal } : null)).filter(Boolean),
    ...(profile.inventory ?? []).map((a, i) => (ok(a) ? { inv: true, i, a } : null)).filter(Boolean),
  ];
  cands.sort((x, y) => animalIncome(x.a, profile) - animalIncome(y.a, profile));
  return cands[0] ?? null;
}

export function rebirthCheck(profile) {
  const row = nextRebirth(profile);
  if (!row) return { row: null, ok: false };
  const coinsOk = profile.coins >= row.coins;
  const animal = findRequiredAnimal(profile, row.animal);
  return { row, coinsOk, animal, ok: coinsOk && !!animal };
}

/** O que se perde (para o ecrã "Vais perder isto"). */
export function rebirthLosses(profile) {
  const animals = profile.slots.filter((s) => s?.kind === 'animal').length + (profile.inventory?.length ?? 0);
  const eggs = profile.slots.filter((s) => s?.kind === 'egg').length;
  return { coins: profile.coins, animals, eggs };
}

/** Faz o rebirth no perfil (sem mexer em 3D). Devolve as recompensas dadas. */
export function applyRebirth(profile) {
  const { row, ok } = rebirthCheck(profile);
  if (!ok) return null;
  const keep = CONFIG.rebirthKeeps;
  profile.rebirths++;
  profile.coins = 50;
  profile.slotsCount = (keep.slots ? profile.slotsCount : CONFIG.game.startSlots) + 1;
  profile.slots = Array(profile.slotsCount).fill(null);
  profile.inventory = [];
  profile.fusion = null;
  if (!keep.speed) profile.speed = CONFIG.game.startSpeed;
  const rewards = { coinMult: row.coinMult, slot: 1, lockSeconds: CONFIG.lock.perRebirthSeconds, hat: row.hat ?? null, trail: row.trail ?? null, floor2: !!row.floor2 };
  if (row.hat && !profile.unlocked.hats.includes(row.hat)) { profile.unlocked.hats.push(row.hat); profile.avatar.hat = row.hat; }
  if (row.trail && !profile.unlocked.trails.includes(row.trail)) { profile.unlocked.trails.push(row.trail); profile.avatar.trail = row.trail; }
  rewards.shopEggs = CONFIG.shop.eggs.filter((e) => e.rebirth === profile.rebirths).map((e) => e.name);
  return rewards;
}
