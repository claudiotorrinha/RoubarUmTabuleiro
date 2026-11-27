// CONFIG · ponto único de acesso a todos os valores de equilíbrio.
// Para afinar o jogo, mexer só nos ficheiros desta pasta.

import { game } from './game.js';
import { rarities, rarityOrder, sizes } from './rarities.js';
import { zones, mapLayout } from './zones.js';
import { animals as baseAnimals, renamedAnimals } from './animals.js';
import { pool } from './pool.js';
import { family } from './family.js';
import { avatar, profiles } from './avatar.js';
import { mutations, fusion, hybrids, shop, book } from './progression.js';
import { events, thieves, lock, rebirths, rebirthKeeps, trails } from './live.js';
import { realSizes, gameSize } from './animalSizes.js';
import { daily } from './daily.js';

// Tamanho de cada animal no jogo a partir do tamanho real (à escala, ver animalSizes.js)
for (const [id, real] of Object.entries(realSizes)) {
  const a = baseAnimals[id];
  if (a?.model) a.model.size = gameSize(real);
  if (a) a.realSize = real;
}

// Os híbridos também são animais (nome + "receita" de cabeça/corpo de dois pais).
const animals = {
  ...baseAnimals,
  ...Object.fromEntries(hybrids.map((h) => [h.id, { name: h.name, hybrid: { head: h.head, body: h.body } }])),
};

export const CONFIG = Object.freeze({
  game, rarities, rarityOrder, sizes, zones, mapLayout, animals, pool, family, avatar, profiles,
  mutations, fusion, hybrids, shop, book,
  events, thieves, lock, rebirths, rebirthKeeps, trails, renamedAnimals, daily,
});
