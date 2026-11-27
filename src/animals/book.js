// OVOS/ANIMAIS · caderneta: o que já foi descoberto e os prémios por completar.
// Completar todos os animais normais de uma zona dá +CONFIG.book.zoneBonus ao
// multiplicador de moedas; todos os híbridos dão +hybridBonus (permanente).

import { CONFIG } from '../config/index.js';
import { zoneSpecies } from '../eggs/eggs.js';

export function isFound(profile, id) {
  return (profile.collection[id]?.count ?? 0) > 0;
}

/** Resumo da caderneta para o menu. */
export function bookSummary(profile) {
  const zones = CONFIG.zones.map((z, i) => {
    const all = zoneSpecies(i);
    const found = all.filter((id) => isFound(profile, id)).length;
    return { index: i, zone: z, found, total: all.length, complete: found === all.length, secretFound: isFound(profile, z.secret) };
  });
  const hybridsFound = CONFIG.hybrids.filter((h) => isFound(profile, h.id)).length;
  return { zones, hybridsFound, hybridsTotal: CONFIG.hybrids.length, hybridsComplete: hybridsFound === CONFIG.hybrids.length };
}

/** Bónus total de moedas da caderneta (ex.: 0.3 = +30%). */
export function bookBonus(profile) {
  const s = bookSummary(profile);
  return s.zones.filter((z) => z.complete).length * CONFIG.book.zoneBonus + (s.hybridsComplete ? CONFIG.book.hybridBonus : 0);
}

/**
 * Atualiza profile.bookBonus e devolve os prémios novos (para festejar):
 * [{ kind: 'zone', zone } | { kind: 'hybrids' }].
 */
export function checkBookRewards(profile) {
  profile.bookRewards ??= [];
  const s = bookSummary(profile);
  const fresh = [];
  for (const z of s.zones) {
    const key = `zone:${z.zone.id}`;
    if (z.complete && !profile.bookRewards.includes(key)) { profile.bookRewards.push(key); fresh.push({ kind: 'zone', zone: z.zone }); }
  }
  if (s.hybridsComplete && !profile.bookRewards.includes('hybrids')) { profile.bookRewards.push('hybrids'); fresh.push({ kind: 'hybrids' }); }
  profile.bookBonus = bookBonus(profile);
  return fresh;
}
