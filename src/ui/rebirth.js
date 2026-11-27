// UI · Altar de rebirth: requisitos, "Vais perder isto" e "Vais ganhar isto" (com ícones
// grandes, para o João perceber), botão com confirmação.

import { CONFIG } from '../config/index.js';
import { el, fmt } from './dom.js';
import { rebirthCheck, rebirthLosses } from '../state/rebirth.js';

export function openRebirth(ctx, onRebirth) {
  const p = ctx.profile;
  const { row, coinsOk, animal, ok } = rebirthCheck(p);
  if (!row) {
    ctx.menus.open('✨ Rebirth', el('div', {}, el('p', { style: { fontSize: '22px' } }, `Já fizeste os ${CONFIG.rebirths.length} rebirths! És uma lenda! 🏆`)));
    return;
  }
  const n = p.rebirths + 1;
  const zone = CONFIG.zones[row.animal.zone];
  const rar = CONFIG.rarities[row.animal.rarity];
  const loss = rebirthLosses(p);
  const hat = row.hat ? CONFIG.avatar.hats.find((h) => h.id === row.hat) : null;
  const trail = row.trail ? CONFIG.trails[row.trail] : null;
  const newEggs = CONFIG.shop.eggs.filter((e) => e.rebirth === n);

  const big = (icon, text, good = true) => el('div', { class: `rb-item ${good ? 'gain' : 'lose'}` }, el('span', { class: 'rb-icon' }, icon), el('span', {}, text));
  const req = (okk, text) => el('div', { class: `rb-req ${okk ? 'ok' : ''}` }, okk ? '✅' : '❌', ' ', text);

  ctx.menus.open(`✨ Rebirth ${n} de ${CONFIG.rebirths.length}`, el('div', { class: 'rebirth' },
    el('h3', {}, 'Precisas de:'),
    req(coinsOk, `💰 ${fmt(row.coins)} moedas (tens ${fmt(p.coins)})`),
    req(!!animal, `🐾 1 animal ${rar.label} (ou melhor) de ${zone.icon} ${zone.short}`),
    el('div', { class: 'rb-cols' },
      el('div', {},
        el('h3', {}, '😢 Vais perder isto'),
        big('💰', `${fmt(loss.coins)} moedas`, false),
        big('🐾', `${loss.animals} animais`, false),
        big('🥚', `${loss.eggs} ovos`, false)),
      el('div', {},
        el('h3', {}, '🎉 Vais ganhar isto'),
        big('💰', `Moedas ×${String(row.coinMult).replace('.', ',')} para sempre`),
        big('🟫', '+1 lugar no cercado'),
        big('🔒', `Cadeado +${CONFIG.lock.perRebirthSeconds} s`),
        hat ? big('🎩', `Chapéu: ${hat.label}`) : null,
        trail ? big('✨', `Rasto: ${trail.label}`) : null,
        newEggs.length ? big('🛒', `Novo na loja: ${newEggs.map((e) => e.name).join(', ')}`) : null,
        row.floor2 ? big('🏢', '2.º andar no cercado (o dobro dos lugares possíveis)') : null)),
    el('p', { class: 'note' }, '✅ Ficas com: a velocidade ⚡, a caderneta 📖, a piscina 🏊, os chapéus e os lugares do cercado.'),
    el('div', { class: 'row', style: { justifyContent: 'center' } },
      el('button', {
        class: 'btn good', disabled: !ok, style: { fontSize: '22px' },
        onclick: () => ctx.menus.confirm(`Fazer o Rebirth ${n}? Vais perder as moedas e os animais, mas ficas com moedas ×${String(row.coinMult).replace('.', ',')}!`, () => onRebirth(), { yes: '✨ Sim, rebirth!' }),
      }, ok ? '✨ Fazer Rebirth!' : 'Ainda não dá…'))));
}
