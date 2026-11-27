// ESTADO · missões diárias e prémio por entrar (lógica pura; a UI está em ui/daily.js).
// profile.daily = { date, missions: [{ type, target, progress, zone?, label?, claimed }], bonusClaimed }
// profile.login = { lastDate, step }   (step = quantos prémios de entrada já recebeu)

import { CONFIG } from '../config/index.js';
import { incomePrice } from './boosts.js';
import { fmt } from '../ui/dom.js';

/** Data de hoje (hora local) como "AAAA-MM-DD". */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Gerador pseudo-aleatório a partir de um texto (mesmas missões para o mesmo jogador e dia). */
function seeded(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

const def = (type) => CONFIG.daily.missions.find((m) => m.type === type);

/** Garante que o perfil tem as missões de hoje (sorteia novas quando muda o dia). */
export function ensureDaily(profile) {
  const date = today();
  if (profile.daily?.date === date) return profile.daily;
  const rnd = seeded(`${profile.id}:${date}`);
  const tier = Math.min(2, Math.floor((profile.maxZone ?? 0) / 3) + (profile.rebirths > 0 ? 1 : 0));
  const pool = CONFIG.daily.missions.filter((m) => (profile.stats?.hatched ?? 0) >= (m.minHatched ?? 0));
  const picked = [];
  while (picked.length < CONFIG.daily.missionsPerDay && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const missions = picked.map((m) => {
    const mission = { type: m.type, target: m.target[tier], progress: 0, claimed: false };
    if (m.type === 'stealZone' || m.type === 'caughtBy') mission.zone = Math.floor(rnd() * ((profile.maxZone ?? 0) + 1));
    if (m.type === 'earn') {
      // alvo em moedas = segundos de rendimento de agora (com um mínimo)
      mission.target = Math.max(300, Math.round(incomePrice(profile, { min: 0, incomeSeconds: m.target[tier] })));
      mission.label = fmt(mission.target);
    }
    return mission;
  });
  profile.daily = { date, missions, bonusClaimed: false };
  return profile.daily;
}

/** Texto de uma missão. */
export function missionText(m) {
  return def(m.type)?.text(m, CONFIG.zones[m.zone ?? 0]) ?? m.type;
}

/** Prémio em moedas de uma missão. */
export function missionReward(profile, m) {
  return incomePrice(profile, def(m.type).reward);
}

export const isDone = (m) => m.progress >= m.target;

/**
 * Soma progresso às missões de hoje do tipo dado. `zone` filtra as missões de uma zona.
 * Devolve as missões que ficaram feitas agora (para avisar).
 */
export function addProgress(profile, type, amount = 1, { zone = null } = {}) {
  const d = ensureDaily(profile);
  const done = [];
  for (const m of d.missions) {
    if (m.type !== type || m.claimed || isDone(m)) continue;
    if (m.zone != null && zone !== m.zone) continue;
    m.progress = Math.min(m.target, m.progress + amount);
    if (isDone(m)) done.push(m);
  }
  return done;
}

/** Quantos prémios há por receber (missões feitas + bónus + entrada de hoje). */
export function pendingCount(profile) {
  const d = ensureDaily(profile);
  let n = d.missions.filter((m) => isDone(m) && !m.claimed).length;
  if (!d.bonusClaimed && d.missions.every((m) => m.claimed)) n++;
  if (canClaimLogin(profile)) n++;
  return n;
}

/** Recebe o prémio de uma missão feita. Devolve as moedas (0 se não deu). */
export function claimMission(profile, i) {
  const m = ensureDaily(profile).missions[i];
  if (!m || m.claimed || !isDone(m)) return 0;
  const coins = missionReward(profile, m);
  profile.coins += coins;
  m.claimed = true;
  return coins;
}

/** Bónus por fazer todas as missões do dia: moedas + um boost. Devolve { coins, boost } ou null. */
export function claimBonus(profile) {
  const d = ensureDaily(profile);
  if (d.bonusClaimed || !d.missions.every((m) => m.claimed)) return null;
  const b = CONFIG.daily.allBonus;
  const coins = incomePrice(profile, b);
  profile.coins += coins;
  d.bonusClaimed = true;
  return { coins, boost: b.boost };
}

// ── Prémio por entrar ────────────────────────────────────────────

export function canClaimLogin(profile) {
  return (profile.login?.lastDate ?? null) !== today();
}

/** Qual é o prémio de hoje (índice no ciclo de 7). */
export function loginIndex(profile) {
  return (profile.login?.step ?? 0) % CONFIG.daily.loginRewards.length;
}

/** Marca o prémio de hoje como recebido e devolve-o (quem chama aplica moedas/boost/ovo). */
export function takeLogin(profile) {
  if (!canClaimLogin(profile)) return null;
  const reward = CONFIG.daily.loginRewards[loginIndex(profile)];
  profile.login = { lastDate: today(), step: (profile.login?.step ?? 0) + 1 };
  return reward;
}
