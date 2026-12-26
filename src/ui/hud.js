// UI · HUD: jogador, moedas, moedas/s, velocidade, rebirths, evento; aviso da tecla E;
// estado do guardião; avisos (toasts); "Apanhado!"; confetis; botões dos menus.

import { el, uiRoot, fmt, fmtRate, steadyText } from './dom.js';
import { CONFIG } from '../config/index.js';
import { pendingCount } from '../state/daily.js';

const MAX_TOASTS = 2;   // mais do que isto tapa o boneco
const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
import { totalIncome } from '../animals/income.js';
import { eggLabel } from '../eggs/eggs.js';

export class Hud {
  #throttle = 0;

  constructor(ctx, onMenu) {
    this.ctx = ctx;
    const pill = (icon) => {
      const val = el('span');
      const sub = el('span', { class: 'sub' });
      return { node: el('div', { class: 'pill' }, icon, val, sub), val, sub };
    };
    this.p = {
      player: pill(''), coins: pill('💰'), rate: pill('💰'), speed: pill('⚡'), rebirth: pill('🔁'),
    };
    this.p.player.face = el('span', { style: { width: '2.356rem', height: '2.356rem', borderRadius: '50%', display: 'inline-block' } });
    this.p.player.node.prepend(this.p.player.face);

    for (const [k, x] of Object.entries(this.p)) x.node.classList.add(`st-${k}`);   // cor de cada estatística
    // Linhas fixas: os números mudam muitas vezes por segundo e não podem fazer saltar os contadores
    const row = (...keys) => el('div', { class: 'hud-row' }, keys.map((k) => this.p[k].node));
    this.top = el('div', { class: 'hud-top' }, row('player', 'speed', 'rebirth'), row('coins', 'rate'));
    this.banner = el('div', { class: 'event-banner hidden' });
    this.guardian = el('div', { class: 'guardian-status hidden' },
      el('div', { class: 'gtext' }), el('div', { class: 'bar' }, el('div')), el('div', { class: 'ghint', style: { fontSize: '1.375rem', opacity: .85, marginTop: '.362rem' } }));
    this.prompt = el('div', { class: 'prompt hidden' });
    this.carry = el('div', { class: 'carry-info hidden' });
    this.toasts = el('div', { class: 'toasts' });
    this.caught = el('div', { class: 'caught hidden' });

    const menu = [
      ['daily', '📋', 'Diário', 'Missões e prémio do dia'], ['shop', '🛒', 'Loja', 'Loja'], ['inventory', '🎒', 'Mochila', 'Inventário'], ['book', '📖', 'Caderneta', 'Caderneta'], ['fusion', '🧪', 'Fusão', 'Máquina de fusão'],
      ['pool', '🏊', 'Piscina', 'Piscina'], ['rebirth', '✨', 'Rebirth', 'Rebirth'],
    ];
    // Longe dos botões do jogo, para não se carregar sem querer
    const corner = [['settings', '⚙️', 'Opções', 'Definições'], ['switch', '👥', 'Trocar', 'Trocar de jogador']];
    // Ícone com o nome por baixo (sempre visível: os mais novos não precisam de adivinhar)
    const buttons = (list) => list.map(([id, icon, short, title]) =>
      el('button', { class: 'btn secondary', title, onclick: () => { ctx.audio.play('click'); onMenu(id); } },
        el('span', { class: 'ico' }, icon), el('span', { class: 'name' }, short), id === 'daily' ? (this.dailyBadge = el('span', { class: 'badge hidden' })) : null));
    this.menu = el('div', { class: 'hud-menu' }, buttons(menu));
    this.corner = el('div', { class: 'hud-menu hud-corner' }, buttons(corner));

    this.boostRow = el('div', { class: 'boost-row' });
    this.lockPill = el('div', { class: 'lock-pill hidden' });
    // Três colunas em cima e uma pilha em baixo: nada fica por cima de nada, seja qual for o ecrã
    this.left = el('div', { class: 'hud-left' }, this.top, this.boostRow);   // o cartão do tutorial entra aqui
    this.root = el('div', { class: 'hud hidden' }, this.left,
      el('div', { class: 'hud-center' }, this.banner, this.guardian, this.lockPill), this.corner,
      el('div', { class: 'hud-bottom' }, this.prompt, this.carry, this.menu), this.caught);
    uiRoot().append(this.root, this.toasts);
  }

  show(on) { this.root.classList.toggle('hidden', !on); }

  update(dt) {
    this.#throttle -= dt;
    if (this.#throttle > 0) return;
    this.#throttle = 0.1;
    const { profile, player, interactions } = this.ctx;
    if (!profile) return;
    this.p.player.val.textContent = profile.name;
    this.p.player.face.style.background = profile.avatar.shirt;
    const coins = fmt(profile.coins);
    if (coins !== this.p.coins.val.textContent) {
      // pulinho quando as moedas sobem muito (compras e festas), não a cada segundo
      if (profile.coins - (this.lastCoins ?? profile.coins) > Math.max(10, totalIncome(profile) * 2)) {
        this.p.coins.node.classList.remove('bump'); void this.p.coins.node.offsetWidth; this.p.coins.node.classList.add('bump');
      }
      steadyText(this.p.coins.val, coins);
    }
    this.lastCoins = profile.coins;
    steadyText(this.p.rate.val, `+${fmtRate(totalIncome(profile))}/s`);
    steadyText(this.p.speed.val, profile.speed.toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
    steadyText(this.p.rebirth.val, profile.rebirths);
    // Prémios do Diário por receber (missões feitas, bónus, prémio de entrada)
    const pend = pendingCount(profile);
    this.dailyBadge.classList.toggle('hidden', pend === 0);
    if (pend) this.dailyBadge.textContent = pend;
    // Boosts ativos (ícone + tempo)
    const active = CONFIG.shop.boosts.filter((b) => (profile.boosts?.[b.id] ?? 0) > 0);
    const txt = active.map((b) => `${b.icon} ${fmtClock(profile.boosts[b.id])}`).join('|');
    if (txt !== this.boostTxt) {
      this.boostTxt = txt;
      this.boostRow.replaceChildren(...active.map((b) => {
        const pill = el('div', { class: 'boost-pill', title: b.name });
        steadyText(pill, `${b.icon} ${fmtClock(profile.boosts[b.id])}`);
        return pill;
      }));
    }

    // Aviso da tecla E
    const cur = interactions.current;
    if (player.carrying && player.state === 'play' && this.ctx.base.penContains(player.pos, -0.3)) {
      this.prompt.innerHTML = '';
      this.prompt.append(el('kbd', {}, 'E'), 'Pousar o ovo aqui 🥚');
      this.prompt.classList.remove('hidden');
    } else if (cur && player.state === 'play') {
      this.prompt.innerHTML = '';
      this.prompt.append(el('kbd', {}, 'E'), cur.label);
      this.prompt.classList.remove('hidden');
    } else if (player.carrying && player.state === 'play') {
      this.prompt.innerHTML = '';
      this.prompt.append(el('kbd', {}, 'E'), 'Largar ovo');
      this.prompt.classList.remove('hidden');
    } else {
      this.prompt.classList.add('hidden');
    }

    // Ovo carregado
    if (player.carrying) {
      this.carry.textContent = `🥚 ${eggLabel(player.carrying.egg)} — leva-o para a base! 🏠`;
      this.carry.classList.remove('hidden');
    } else {
      this.carry.classList.add('hidden');
    }
  }

  setGuardianStatus(st) {
    if (!st) { this.guardian.classList.add('hidden'); return; }
    this.guardian.classList.remove('hidden');
    this.guardian.querySelector('.gtext').textContent = st.text;
    this.guardian.querySelector('.bar > div').style.width = `${Math.round(st.bar * 100)}%`;
    this.guardian.querySelector('.ghint').textContent = st.hint ?? '';
  }

  /** Indicador do cadeado ativo (ou null para esconder). */
  setLock(text) {
    this.lockPill.classList.toggle('hidden', !text);
    if (text) steadyText(this.lockPill, text);
  }

  setBanner(text) {
    this.banner.classList.toggle('hidden', !text);
    if (text) steadyText(this.banner, text);
  }

  toast(text, kind = '', seconds = 2.8) {
    const t = el('div', { class: `toast ${kind}` }, text);
    this.toasts.append(t);
    while (this.toasts.children.length > MAX_TOASTS) this.toasts.firstChild.remove();
    setTimeout(() => t.remove(), seconds * 1000);
  }

  showCaught(title, phrase, seconds) {
    this.caught.innerHTML = '';
    this.caught.append(el('div', { class: 'card' }, el('div', { class: 'big' }, title), el('div', { class: 'phrase' }, phrase)));
    this.caught.classList.remove('hidden');
    setTimeout(() => this.caught.classList.add('hidden'), seconds * 1000);
  }

  /**
   * Destaque de animal NOVO: só o animal a rodar ao centro (flipbook de imagens, sem fundo),
   * com o nome e a raridade na cor da raridade. Não bloqueia o jogo (sem cliques) e some em ~2,6 s.
   */
  showNewAnimal(frames, { name, rarity, color, icon = '' }) {
    this.newAnimal?.remove();
    clearInterval(this.newAnimalTimer);
    const img = el('img', { src: frames[0], alt: name });
    // Só o animal a rodar (sem cartão nem fundo), com "NOVO!", o nome e a raridade na cor da raridade
    const box = el('div', { class: 'new-animal' },
      el('div', { class: 'na-wrap' },
        img,
        el('div', { class: 'na-tag' }, 'NOVO!'),
        el('div', { class: 'na-name' }, `${name}${icon ? ' ' + icon : ''}`),
        el('div', { class: 'na-rarity' }, rarity)));
    box.style.setProperty('--rar', color);
    uiRoot().append(box);
    this.newAnimal = box;
    let i = 0;
    this.newAnimalTimer = setInterval(() => { i = (i + 1) % frames.length; img.src = frames[i]; }, 55);   // frames pode ainda estar a crescer
    setTimeout(() => { clearInterval(this.newAnimalTimer); box.remove(); if (this.newAnimal === box) this.newAnimal = null; }, 2600);
  }

  /** Onomatopeia grande ao centro ("UAU!", "BOA!", "NOVO!"), estilo anúncio japonês. */
  burst(text) {
    const b = el('div', { class: 'burst' }, el('div', { class: 'star' }, text));
    uiRoot().append(b);
    setTimeout(() => b.remove(), 1300);
  }

  confetti(count = 80) {
    const colors = ['#ffe600', '#ff2e88', '#00d1ff', '#3dff7a', '#ff7a00', '#7b2cff'];
    for (let i = 0; i < count; i++) {
      const c = el('div', { class: `confetti c${i % 3}`, style: {
        left: `${Math.random() * 100}vw`, background: colors[i % colors.length],
        animationDuration: `${1.8 + Math.random() * 1.6}s`, animationDelay: `${Math.random() * 0.4}s`,
        transform: `rotate(${Math.random() * 360}deg)`,
      } });
      uiRoot().append(c);
      setTimeout(() => c.remove(), 4000);
    }
  }
}
