// UI · Caderneta: um separador por zona (animais agrupados por raridade + secreto) e um para os híbridos.
// Animais por descobrir aparecem em silhueta "?". Mostra prémios por completar.

import { CONFIG } from '../config/index.js';
import { el } from './dom.js';
import { animalThumb } from './thumbnails.js';
import { bookSummary, isFound } from '../animals/book.js';

export function openBook(ctx, startTab = 0) {
  const p = ctx.profile;
  let tab = startTab;

  const card = (id, { label = null, hint = null, rarity = null, secret = false } = {}) => {
    const found = isFound(p, id);
    const c = p.collection[id];
    const name = CONFIG.animals[id]?.name ?? id;
    const r = rarity ? CONFIG.rarities[rarity] : null;
    return el('div', { class: `book-card ${found ? 'found' : 'missing'}` },
      el('img', { src: animalThumb(ctx.renderer, id, { silhouette: !found }), alt: found ? name : '?' }),
      el('div', { class: 'name' }, found ? name : '???'),
      r ? el('div', { class: 'rarity', style: { color: r.color } }, secret ? `⭐ ${r.label}` : r.label) : null,
      label ? el('div', { class: 'meta' }, label) : null,
      found ? el('div', { class: 'meta' }, `x${c.count}${c.mutations?.length ? '  ' + c.mutations.map((m) => CONFIG.mutations[m]?.icon ?? '').join('') : ''}`) : null,
      !found && hint ? el('div', { class: 'meta hint' }, hint) : null);
  };

  const render = () => {
    const s = bookSummary(p);
    const tabs = el('div', { class: 'tabs icons' },
      ...CONFIG.zones.map((z, i) => el('button', {
        class: `${tab === i ? 'on' : ''} ${s.zones[i].complete ? 'done' : ''}`, title: z.name,
        onclick: () => { tab = i; render(); },
      }, z.icon)),
      el('button', { class: `${tab === 'hybrids' ? 'on' : ''} ${s.hybridsComplete ? 'done' : ''}`, title: 'Híbridos', onclick: () => { tab = 'hybrids'; render(); } }, '🧬'));

    let body;
    if (tab === 'hybrids') {
      const cards = CONFIG.hybrids.map((h) => {
        const both = isFound(p, h.a) && isFound(p, h.b);
        const parents = `${CONFIG.animals[h.a]?.name ?? '?'} + ${CONFIG.animals[h.b]?.name ?? '?'}`;
        return card(h.id, { label: isFound(p, h.id) ? parents : null, hint: both ? `Pista: ${parents}` : 'Mistura dois animais…' });
      });
      body = el('div', {},
        el('p', {}, `🧬 Híbridos: ${s.hybridsFound} / ${s.hybridsTotal}. Só se obtêm na máquina de fusão. `,
          el('b', {}, s.hybridsComplete ? `Completo! +${Math.round(CONFIG.book.hybridBonus * 100)}% moedas ✔` : `Completa para ganhar +${Math.round(CONFIG.book.hybridBonus * 100)}% moedas.`)),
        el('div', { class: 'book-grid' }, cards));
    } else {
      const z = CONFIG.zones[tab];
      const info = s.zones[tab];
      // Um grupo por raridade, com título na cor da raridade e quantos já tens
      const tier = (r, ids, opts = {}) => {
        const R = CONFIG.rarities[r];
        const got = ids.filter((id) => isFound(p, id)).length;
        return el('div', { class: 'book-tier' },
          el('h4', { style: { color: R.color } }, `${opts.secret ? '⭐ ' : ''}${R.label}`, el('span', { class: `count ${got === ids.length ? 'done' : ''}` }, ` ${got} / ${ids.length}${got === ids.length ? ' ✔' : ''}`)),
          el('div', { class: 'book-grid' }, ids.map((id) => card(id, { rarity: r, ...opts }))));
      };
      const tiers = CONFIG.rarityOrder.filter((r) => r !== 'secreto' && z.animals[r]?.length).map((r) => tier(r, z.animals[r]));
      tiers.push(tier('secreto', [z.secret], { secret: true, hint: 'Só aparece em eventos' }));
      body = el('div', {},
        el('p', {}, `${z.icon} ${z.name}: ${info.found} / ${info.total}. `,
          el('b', {}, info.complete ? `Completa! +${Math.round(CONFIG.book.zoneBonus * 100)}% moedas ✔` : `Completa para ganhar +${Math.round(CONFIG.book.zoneBonus * 100)}% moedas para sempre.`)),
        el('div', { class: 'book-tiers' }, tiers));
    }
    const total = Math.round((p.bookBonus ?? 0) * 100);
    ctx.menus.open('📖 Caderneta', el('div', {}, body,
      el('p', { class: 'note' }, `Bónus da caderneta: +${total}% moedas.`)), { tabs, scrollKey: `book-${tab}` });
  };
  render();
}
