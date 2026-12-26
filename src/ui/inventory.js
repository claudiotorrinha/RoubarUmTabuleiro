// UI · Inventário: animais guardados fora do cercado (não dão moedas).
// - "Pôr os melhores na base": o cercado fica com os animais que dão mais moedas;
// - pôr um animal no cercado, vender um, ou vender todos (com confirmação).

import { CONFIG } from '../config/index.js';
import { inventoryMax } from '../state/boosts.js';
import { el, fmt, fmtRate } from './dom.js';
import { animalThumb } from './thumbnails.js';
import { animalIncome, sellPrice } from '../animals/income.js';
import { bus } from '../core/events.js';

export function openInventory(ctx) {
  const p = ctx.profile;
  const h = ctx.hatchery;
  const order = CONFIG.rarityOrder;
  const confirmFrom = order.indexOf(CONFIG.game.sellConfirmFromRarity);

  const render = () => {
    const inv = h.inventory;
    // Mostrar do que dá mais para o que dá menos (guardando o índice verdadeiro)
    const items = inv.map((a, k) => ({ a, k })).sort((x, y) => animalIncome(y.a, p) - animalIncome(x.a, p));
    const total = inv.reduce((s, a) => s + sellPrice(a, p), 0);
    const precious = inv.filter((a) => order.indexOf(a.rarity) >= confirmFrom || a.mutation).length;
    const free = h.freeSlot() >= 0;

    const cards = items.map(({ a, k }) => {
      const name = CONFIG.animals[a.id]?.name ?? a.id;
      const r = CONFIG.rarities[a.rarity];
      const m = a.mutation ? CONFIG.mutations[a.mutation] : null;
      const price = sellPrice(a, p);
      const sell = () => {
        const got = h.sellInventory(k);
        ctx.audio.play('coin');
        bus.emit('toast', { text: `Vendeste ${name} por 💰 ${fmt(got)}`, kind: 'good' });
        render();
      };
      return el('div', { class: 'book-card found' },
        el('img', { src: animalThumb(ctx.renderer, a.id, { mutation: a.mutation }) }),
        el('div', { class: 'name' }, `${m ? m.icon + ' ' : ''}${name}`),
        el('div', { class: 'rarity', style: { color: r.color } }, `${r.label} · ${a.size}`),
        el('div', { class: 'meta' }, `Daria 💰 ${fmtRate(animalIncome(a, p))}/s`),
        el('div', { class: 'row', style: { justifyContent: 'center', gap: '.362rem' } },
          el('button', {
            class: 'btn blue small', disabled: !free, title: 'Pôr no cercado',
            onclick: () => { if (h.fromInventory(k) >= 0) { ctx.audio.play('click'); render(); } },
          }, '🏠 Pôr'),
          el('button', {
            class: 'btn danger small',
            onclick: () => {
              if (order.indexOf(a.rarity) >= confirmFrom || a.mutation) ctx.menus.confirm(`Vender ${name} (${r.label}${m ? ', ' + m.label : ''}) por 💰 ${fmt(price)}?`, () => { sell(); render(); }, { danger: true, yes: 'Vender' });
              else sell();
            },
          }, `💰 ${fmt(price)}`)));
    });

    const best = el('button', {
      class: 'btn good',
      onclick: () => {
        const moved = h.bestToPen();
        ctx.audio.play(moved ? 'buy' : 'click');
        bus.emit('toast', { text: moved ? `⭐ Os melhores animais estão no cercado! (${moved} trocas)` : 'O cercado já tem os melhores animais 👍', kind: 'good' });
        render();
      },
    }, '⭐ Pôr os melhores na base');
    const sellAll = el('button', {
      class: 'btn danger', disabled: inv.length === 0,
      onclick: () => {
        const text = `Vender os ${inv.length} animais do inventário por 💰 ${fmt(total)}?` +
          (precious ? ` Atenção: ${precious} são raros ou têm mutação!` : '');
        ctx.menus.confirm(text, () => {
          const got = h.sellAllInventory();
          ctx.audio.play('coin');
          bus.emit('toast', { text: `💰 Vendeste tudo por ${fmt(got)}!`, kind: 'good' });
          render();
        }, { danger: true, yes: 'Vender todos' });
      },
    }, `💰 Vender todos (${fmt(total)})`);

    ctx.menus.open('🎒 Inventário', el('div', {},
      el('p', {}, `Tens ${inv.length} / ${inventoryMax(p)} animais guardados. Os animais do inventário não dão moedas — só os do cercado.`),
      el('div', { class: 'row', style: { justifyContent: 'center', flexWrap: 'wrap' } }, best, sellAll),
      inv.length ? el('div', { class: 'book-grid', style: { marginTop: '1.087rem' } }, cards)
        : el('p', { class: 'note' }, 'O inventário está vazio. Quando o cercado enche, os animais que dão menos vêm para aqui.')));
  };
  render();
}
