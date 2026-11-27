// UI · Portal da base: escolher uma zona e pagar para aparecer à entrada dela.
// Só zonas para onde já se tem a velocidade recomendada (semáforo verde).

import { CONFIG } from '../config/index.js';
import { el, fmt } from './dom.js';
import { totalIncome } from '../animals/income.js';

/** Preço do teleporte para a zona i (mínimo da zona ou uns segundos de rendimento). */
export function teleportPrice(profile, i) {
  const T = CONFIG.game.teleport;
  const secs = T.incomeSeconds[i] ?? T.incomeSeconds.at(-1);
  return Math.max(T.minPrice[i] ?? T.minPrice.at(-1), Math.round(totalIncome(profile, { boosts: false }) * secs));
}

export function openPortal(ctx, onGo) {
  const p = ctx.profile;
  const cards = CONFIG.zones.map((z, i) => {
    const slow = p.speed < z.minSpeed;
    const price = teleportPrice(p, i);
    return el('div', { class: 'item-card' },
      el('div', { class: 'icon' }, z.icon),
      el('div', { class: 'name' }, z.name),
      el('div', { class: 'meta' }, slow ? `🔒 Precisas de ⚡ ${z.minSpeed}` : `⚡ ${z.minSpeed} ✔`),
      el('button', {
        class: 'btn good small', disabled: slow || p.coins < price,
        onclick: () => { if (p.coins >= price && !slow) { p.coins -= price; ctx.menus.close(); onGo(i); } },
      }, slow ? 'Bloqueada' : `💰 ${fmt(price)}`));
  });
  ctx.menus.open('🌀 Portal', el('div', {},
    el('p', {}, 'Paga e aparece logo à entrada da zona! Para voltar à base, tens de ir a pé (com o ovo 😉).'),
    el('div', { class: 'grid-items' }, cards)));
}
