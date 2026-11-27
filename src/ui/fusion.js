// UI · Máquina de fusão: escolher 2 animais do cercado, ver o que sai e quanto custa.

import { CONFIG } from '../config/index.js';
import { el, fmt, fmtRate } from './dom.js';
import { animalThumb } from './thumbnails.js';
import { fusionResult, fusionCost } from '../eggs/fusion.js';
import { animalIncome } from '../animals/income.js';
import { isFound } from '../animals/book.js';
import { bus } from '../core/events.js';

export function openFusion(ctx, machine) {
  const p = ctx.profile;
  let sel = [];
  let timer = 0;

  const render = () => {
    clearInterval(timer);
    if (machine.busy) {
      const f = p.fusion;
      const left = Math.ceil(machine.secondsLeft);
      const known = isFound(p, f.animal.id);
      ctx.menus.open('⚗️ Máquina de Fusão', el('div', {},
        el('div', { class: 'fusion-result' },
          el('img', { src: animalThumb(ctx.renderer, f.animal.id, { silhouette: true }) }),
          el('span', {}, left > 0 ? `A misturar… ${left} s ⚡` : 'Pronto! Vai ver ao cercado 🎉')),
        el('p', { class: 'note' }, known ? 'Já conheces este animal…' : 'O que será? 🤔')));
      timer = setInterval(() => { if (!ctx.menus.isOpen) clearInterval(timer); else if (Math.ceil(machine.secondsLeft) !== left) render(); }, 300);
      return;
    }

    // Animais do cercado e do inventário (chave 'p3' / 'i5')
    const animals = [
      ...p.slots.map((s, i) => (s?.kind === 'animal' ? { key: `p${i}`, ref: { inv: false, i }, a: s.animal } : null)).filter(Boolean),
      ...(p.inventory ?? []).map((a, i) => ({ key: `i${i}`, ref: { inv: true, i }, a })),
    ];
    const byKey = Object.fromEntries(animals.map((x) => [x.key, x]));
    sel = sel.filter((k) => byKey[k]);
    const cards = animals.map(({ key: i, ref, a }) => {
      const name = CONFIG.animals[a.id]?.name ?? a.id;
      const r = CONFIG.rarities[a.rarity];
      const m = a.mutation ? CONFIG.mutations[a.mutation] : null;
      return el('div', {
        class: `book-card fusion-pick ${sel.includes(i) ? 'sel' : ''}`,
        onclick: () => {
          if (sel.includes(i)) sel = sel.filter((x) => x !== i);
          else sel = [...sel.slice(-1), i];
          render();
        },
      },
        el('img', { src: animalThumb(ctx.renderer, a.id, { mutation: a.mutation }) }),
        el('div', { class: 'name' }, `${m ? m.icon + ' ' : ''}${name}`),
        el('div', { class: 'rarity', style: { color: r.color } }, `${r.label} · ${a.size}`),
        el('div', { class: 'meta' }, `${ref.inv ? '🎒 ' : '🏠 '}💰 ${fmtRate(animalIncome(a, p))}/s`));
    });

    let preview = el('p', { class: 'note' }, 'Escolhe dois animais. Dois iguais dão um animal mais raro; algumas misturas dão híbridos secretos! 🧬');
    let action = null;
    if (sel.length === 2) {
      const a = byKey[sel[0]].a, b = byKey[sel[1]].a;
      const res = fusionResult(a, b);
      if (!res) {
        preview = el('p', {}, '🙅 Estes dois não se misturam. Experimenta dois iguais ou descobre um híbrido!');
      } else {
        const known = isFound(p, res.id);
        const name = known ? CONFIG.animals[res.id]?.name : (res.kind === 'hybrid' ? '??? Híbrido novo!' : '??? Animal novo!');
        const cost = fusionCost(a, b, p);
        preview = el('div', { class: 'fusion-result' },
          el('img', { src: animalThumb(ctx.renderer, res.id, { silhouette: !known }) }),
          el('div', {}, el('div', {}, name), el('div', { class: 'note', style: { color: CONFIG.rarities[res.rarity].color } }, `${CONFIG.rarities[res.rarity].label} · ${res.size}`)));
        action = el('button', {
          class: 'btn good', disabled: p.coins < cost,
          onclick: () => {
            const r = machine.start(byKey[sel[0]].ref, byKey[sel[1]].ref);
            if (!r.ok) { bus.emit('toast', { text: r.reason, kind: 'bad' }); return; }
            sel = [];
            render();
          },
        }, `⚗️ Fundir · 💰 ${fmt(cost)}`);
      }
    }
    ctx.menus.open('⚗️ Máquina de Fusão', el('div', {},
      animals.length < 2 ? el('p', {}, 'Precisas de pelo menos 2 animais (no cercado ou no inventário).') : el('div', { class: 'book-grid' }, cards),
      preview, action ? el('div', { class: 'row', style: { justifyContent: 'center' } }, action) : null,
      el('p', { class: 'note' }, `Há ${Math.round(CONFIG.fusion.perfectChance * 100)}% de hipótese de "fusão perfeita": o animal sai com mutação! ✨`)));
  };
  render();
}
