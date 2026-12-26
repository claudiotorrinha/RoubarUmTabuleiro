// UI · Diário: prémio por entrar (calendário de 7 dias) e missões diárias.

import { CONFIG } from '../config/index.js';
import { el, fmt } from './dom.js';
import { uid } from '../core/rng.js';
import { boostLeft, incomePrice } from '../state/boosts.js';
import {
  ensureDaily, missionText, missionReward, isDone, claimMission, claimBonus,
  canClaimLogin, loginIndex, takeLogin,
} from '../state/daily.js';

/** Dá um boost grátis (soma tempo ao que já houver). */
function giveBoost(profile, id) {
  const b = CONFIG.shop.boosts.find((x) => x.id === id);
  if (!b) return null;
  profile.boosts ??= {};
  profile.boosts[id] = boostLeft(profile, id) + b.seconds;
  return b;
}

/** Aplica um prémio de entrada (moedas, boost e/ou ovo). Devolve o texto do que deu. */
function applyLoginReward(ctx, r) {
  const p = ctx.profile;
  const got = [];
  if (r.coins) { const c = incomePrice(p, r.coins); p.coins += c; got.push(`💰 ${fmt(c)}`); }
  if (r.boost) { const b = giveBoost(p, r.boost); if (b) got.push(`${b.icon} ${b.name}`); }
  if (r.egg) {
    const zone = Math.min(p.maxZone ?? 0, CONFIG.zones.length - 1);
    const egg = { uid: uid(), zone, rarity: r.egg, size: 'M' };
    if (ctx.hatchery.placeEgg(egg, ctx.base.randomPenPoint()) >= 0) got.push(`🥚 Ovo ${CONFIG.rarities[r.egg].label} de ${CONFIG.zones[zone].icon} ${CONFIG.zones[zone].short} no cercado`);
    else { const c = incomePrice(p, { min: 1000, incomeSeconds: 300 }); p.coins += c; got.push(`💰 ${fmt(c)} (o cercado estava cheio)`); }
  }
  return got.join(' + ');
}

const celebrate = (ctx, word = 'BOA!') => { ctx.audio.play('medal'); ctx.hud.confetti(90); ctx.hud.burst(word); };

/** Prémio por entrar hoje: calendário de 7 dias com o de hoje para receber. */
export function openLoginReward(ctx, onDone = null) {
  const p = ctx.profile;
  const render = () => {
    const today = loginIndex(p);
    const can = canClaimLogin(p);
    const cards = CONFIG.daily.loginRewards.map((r, i) => {
      const past = i < today || (i === today && !can);
      const isToday = i === today && can;
      return el('div', { class: `item-card login-day ${isToday ? 'today' : ''} ${past ? 'past' : ''}` },
        el('div', { class: 'meta' }, `Dia ${i + 1}`),
        el('div', { class: 'icon' }, past ? '✅' : r.icon),
        el('div', { class: 'name' }, r.label));
    });
    ctx.menus.open('🎁 Prémio do dia', el('div', {},
      el('p', {}, can ? 'Entraste hoje! Recebe o teu prémio. Volta amanhã para o seguinte — o 7.º dia é o melhor!' : 'Já recebeste o prémio de hoje. Volta amanhã! 😄'),
      el('div', { class: 'grid-items login-grid' }, cards),
      can ? el('button', { class: 'btn good', style: { width: '100%', marginTop: '1.269rem', fontSize: '2.175rem' }, onclick: () => {
        const r = takeLogin(p);
        if (!r) return;
        const text = applyLoginReward(ctx, r);
        celebrate(ctx, 'BOA!');
        ctx.hud.toast(`🎁 Prémio do dia: ${text}`, 'good', 6);
        ctx.speech.say('Prémio do dia!');
        ctx.save?.();
        ctx.menus.close();   // fecha e chama onDone
      } }, 'RECEBER! 🎁') : null),
      { onClose: onDone });
  };
  render();
}

/** Menu Diário: missões de hoje (com prémios) e o prémio por entrar. */
export function openDaily(ctx) {
  const p = ctx.profile;
  const render = () => {
    const d = ensureDaily(p);
    const rows = d.missions.map((m, i) => {
      const done = isDone(m);
      const pct = Math.round((m.progress / m.target) * 100);
      const prog = m.type === 'earn' ? `${fmt(Math.floor(m.progress))} / ${m.label}` : `${Math.floor(m.progress)} / ${m.target}`;
      return el('div', { class: `mission ${m.claimed ? 'claimed' : done ? 'done' : ''}` },
        el('div', { class: 'm-text' }, missionText(m)),
        el('div', { class: 'm-bar' }, el('div', { style: { width: `${pct}%` } })),
        el('div', { class: 'm-foot' },
          el('span', {}, m.claimed ? 'Feita ✔' : prog),
          m.claimed ? null : el('button', {
            class: 'btn good small', disabled: !done,
            onclick: () => { const c = claimMission(p, i); if (c) { celebrate(ctx, 'BOA!'); ctx.hud.toast(`✅ Missão: +💰 ${fmt(c)}`, 'good'); ctx.save?.(); render(); } },
          }, done ? `RECEBER 💰 ${fmt(missionReward(p, m))}` : `💰 ${fmt(missionReward(p, m))}`)));
    });
    const allClaimed = d.missions.every((m) => m.claimed);
    const b = CONFIG.daily.allBonus;
    const bonusBoost = CONFIG.shop.boosts.find((x) => x.id === b.boost);
    const bonus = el('div', { class: `mission bonus ${d.bonusClaimed ? 'claimed' : allClaimed ? 'done' : ''}` },
      el('div', { class: 'm-text' }, `⭐ Faz as ${d.missions.length} missões: 💰 ${fmt(incomePrice(p, b))} + ${bonusBoost.icon} ${bonusBoost.name}`),
      el('div', { class: 'm-foot' },
        el('span', {}, d.bonusClaimed ? 'Recebido ✔' : `${d.missions.filter((m) => m.claimed).length} / ${d.missions.length}`),
        d.bonusClaimed ? null : el('button', {
          class: 'btn good small', disabled: !allClaimed,
          onclick: () => {
            const r = claimBonus(p);
            if (!r) return;
            giveBoost(p, r.boost);
            celebrate(ctx, 'UAU!');
            ctx.hud.toast(`⭐ Bónus do dia: +💰 ${fmt(r.coins)} e ${bonusBoost.icon} ${bonusBoost.name}!`, 'good', 6);
            ctx.save?.();
            render();
          },
        }, 'RECEBER ⭐')));
    ctx.menus.open('📋 Diário', el('div', {},
      canClaimLogin(p) ? el('button', { class: 'btn blue', style: { width: '100%', marginBottom: '1.087rem' }, onclick: () => openLoginReward(ctx, render) }, '🎁 Tens um prémio do dia por receber!') : null,
      el('p', {}, 'Missões de hoje (há novas todos os dias):'),
      el('div', { class: 'missions' }, rows, bonus),
      el('p', { class: 'note' }, `Prémio por entrar: dia ${loginIndex(p) + (canClaimLogin(p) ? 1 : 0) || CONFIG.daily.loginRewards.length} de ${CONFIG.daily.loginRewards.length}. Se faltares um dia não perdes a sequência.`)));
  };
  render();
}
