// ESTADO · modelo do perfil de um jogador (serializável) + migrações (ver DT-07).

import { CONFIG } from '../config/index.js';

export const PROFILE_VERSION = 3;

export function createProfile(id) {
  const base = CONFIG.profiles.find((p) => p.id === id);
  return {
    version: PROFILE_VERSION,
    id,
    name: base?.name ?? id,
    createdAt: Date.now(),
    lastSeen: Date.now(),

    avatarDone: false,
    avatar: {
      shirt: base?.defaultShirt ?? CONFIG.avatar.shirts[0],
      hair: 'curto',
      hairColor: CONFIG.avatar.hairColors[0],
      glasses: null,            // cor dos óculos (ou null)
      collar: null,             // cor da gola da camisola (ou null)
      hat: 'nenhum',
      ...(base?.avatar ?? {}),  // aspeto de início de cada um (CONFIG.profiles)
      trail: null,
      tempHaircut: null,        // corte maluco do Pai (fase 3): { style, until }
    },
    unlocked: { hats: ['nenhum', 'bone', 'gorro'], hair: ['curto', 'espetado', 'comprido', 'careca', 'franja', 'despenteado'], trails: [], shirts: [] },

    coins: 50,
    speed: CONFIG.game.startSpeed,
    rebirths: 0,
    maxZone: 0,                 // índice da zona mais longe onde já entrou

    slotsCount: CONFIG.game.startSlots,
    slots: Array(CONFIG.game.startSlots).fill(null),

    pool: { equipment: [], level: 0, swimSeconds: 0 },
    collection: {},             // animalId -> { count, firstAt, mutations: [] }
    bookRewards: [],            // prémios da caderneta já dados ('zone:<id>', 'hybrids')
    bookBonus: 0,               // multiplicador extra de moedas da caderneta (0.1 = +10%)
    fusion: null,               // fusão em curso: { animal, perfect, kind, endsAt }
    inventory: [],              // animais guardados fora do cercado (não dão moedas)
    inventoryBonus: 0,          // lugares extra da mochila comprados na Loja
    boosts: {},                 // boosts da Loja ativos: { id: segundos que faltam }
    cooldowns: {},              // esperas até poder comprar de novo: { id: segundos }

    settings: { sound: true, soundVol: 'medio', music: true, musicVol: 'medio', speech: false, difficulty: 'normal', calm: false },
    stats: { eggsStolen: 0, timesCaught: 0, hatched: 0, playSeconds: 0 },
    tutorialDone: false,
  };
}

/** Completa campos em falta e converte versões antigas. Nunca lança erro. */
export function migrate(data, id) {
  const fresh = createProfile(id);
  if (!data || typeof data !== 'object') return fresh;
  const merged = deepMerge(fresh, data);
  merged.id = id;
  // Animais que mudaram de nome/id (catálogo novo)
  const ren = CONFIG.renamedAnimals ?? {};
  const fix = (a) => { if (a && ren[a.id]) a.id = ren[a.id]; };
  for (const s of merged.slots ?? []) if (s?.kind === 'animal') fix(s.animal);
  for (const a of merged.inventory ?? []) fix(a);
  if (merged.fusion?.animal) fix(merged.fusion.animal);
  for (const [oldId, newId] of Object.entries(ren)) {
    if (merged.collection?.[oldId]) { merged.collection[newId] ??= merged.collection[oldId]; delete merged.collection[oldId]; }
  }
  // v1 → v2: as moedas passam a ser recolhidas automaticamente; a piscina deixa de ter minijogo.
  if (merged.pendingCoins) merged.coins += Math.floor(merged.pendingCoins);
  delete merged.pendingCoins;
  delete merged.pool.bestTime; delete merged.pool.lengths; delete merged.pool.medals;
  // v2 → v3: músicas novas; a música vinha desligada de origem, passa a ligada (uma vez).
  if ((data.version ?? 1) < 3) merged.settings.music = true;
  // Penteados novos que todos têm de início (perfis antigos guardavam a lista antiga)
  for (const h of fresh.unlocked.hair) if (!merged.unlocked.hair.includes(h)) merged.unlocked.hair.push(h);
  // Garantir que o array de espaços tem o tamanho certo.
  merged.slots = Array.from({ length: merged.slotsCount }, (_, i) => merged.slots?.[i] ?? null);
  merged.version = PROFILE_VERSION;
  return merged;
}

function deepMerge(target, source) {
  for (const [k, v] of Object.entries(source)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
      deepMerge(target[k], v);
    } else {
      target[k] = v;
    }
  }
  return target;
}

export function countAnimals(profile) {
  return profile.slots.filter((s) => s?.kind === 'animal').length;
}
