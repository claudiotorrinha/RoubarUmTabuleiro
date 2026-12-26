// UI · janelas (modais): Loja, Piscina, Animal, "Em breve", ganhos offline, confirmações.

import { CONFIG } from '../config/index.js';
import { eggThumb, penThumb } from './thumbnails.js';
import { el, uiRoot, fmt, fmtTime, fmtRate } from './dom.js';
import { slotPrice, maxSlots } from '../eggs/hatchery.js';
import { animalIncome, sellPrice } from '../animals/income.js';
import { equipmentMult, levelMult, levelPrice, gainPerSecond } from '../pool/pool.js';
import { scrollArea } from './scroll.js';
import { bus } from '../core/events.js';
import { uid, weightedPick } from '../core/rng.js';
import { boostLeft, buyBoost, incomePrice, inventoryMax, inventoryUpgradePrice, cooldownLeft, startCooldown } from '../state/boosts.js';

const THEMES = {
  '🛒': 'var(--yellow)', '🎒': 'var(--magenta)', '📖': 'var(--cyan)', '⚗️': 'var(--purple)', '🧪': 'var(--purple)',
  '🏊': 'var(--blue)', '🌀': 'var(--lime)', '📜': 'var(--orange)', '✨': 'rainbow', '⚙️': 'var(--orange)', '🐾': 'var(--lime)', 'Tens a certeza?': 'var(--red)',
};

export class Menus {
  current = null;
  shopTab = 'eggs';      // a Loja reabre no último separador

  constructor(ctx) {
    this.ctx = ctx;
  }

  get isOpen() { return !!this.current; }

  /**
   * Abre uma janela. `tabs`: separadores fixos por cima do conteúdo. `scrollKey`: ao voltar a desenhar
   * o mesmo menu (ex.: depois de comprar) com a mesma chave, fica no mesmo sítio do scroll.
   */
  open(title, body, { onClose = null, closable = true, tabs = null, scrollKey = title } = {}) {
    const prev = this.current;
    const redraw = prev?.title === title;
    const scrollTop = prev?.scrollKey === scrollKey ? prev.scroll.area.scrollTop : 0;
    this.close();
    // Faixa do título na cor do menu (pelo ícone do título): Loja amarelo, Mochila magenta…
    const theme = Object.entries(THEMES).find(([icon]) => String(title).startsWith(icon))?.[1] ?? 'var(--magenta)';
    const scroll = scrollArea(body);
    // Menus com cartões usam a largura do ecrã; textos e perguntas ficam numa janela mais estreita
    const wide = !!body.querySelector('.grid-items, .book-grid');
    const modal = el('div', { class: `modal ${wide ? 'wide' : ''} ${redraw ? 'redraw' : ''}`, role: 'dialog', 'aria-label': title },
      closable ? el('button', { class: 'btn close', onclick: () => this.close(), title: 'Fechar' }, '✕') : null,
      el('div', { class: 'modal-head' }, el('h2', {}, title)), tabs, scroll.root);
    if (theme === 'rainbow') modal.dataset.theme = 'rainbow';
    else modal.style.setProperty('--theme', theme);
    const backdrop = el('div', { class: 'modal-backdrop', onclick: (e) => { if (closable && e.target === backdrop) this.close(); } }, modal);
    uiRoot().append(backdrop);
    this.current = { backdrop, onClose, closable, title, scrollKey, scroll };
    this.ctx.input.enabled = false;
    scroll.start(scrollTop);
    return this.current;
  }

  close(force = false) {
    if (!this.current) return;
    if (!this.current.closable && !force) return;
    const { backdrop, onClose, scroll } = this.current;
    scroll.stop();
    backdrop.remove();
    this.current = null;
    this.ctx.input.enabled = true;
    onClose?.();
  }

  confirm(text, onYes, { yes = 'Sim', no = 'Não', danger = false } = {}) {
    this.open('Tens a certeza?', el('div', {},
      el('p', {}, text),
      el('div', { class: 'row' },
        el('button', { class: `btn ${danger ? 'danger' : 'good'}`, onclick: () => { this.close(); onYes(); } }, yes),
        el('button', { class: 'btn secondary', onclick: () => this.close() }, no))));
  }

  comingSoon(title, icon, phase) {
    this.open(`${icon} ${title}`, el('div', {},
      el('p', {}, `Isto chega na fase ${phase}! 🚧`),
      el('button', { class: 'btn', onclick: () => this.close() }, 'OK')));
  }

  // ── Loja ─────────────────────────────────────────
  // Um separador por secção: ovos, boosts temporários, cercado e mochila, chapéus, camisolas e rastos.
  shop() {
    const ctx = this.ctx;
    const buyOk = (text) => { ctx.audio.play('buy'); bus.emit('toast', { text, kind: 'good' }); render(); };
    const card = (icon, name, meta, button, extra = null) => el('div', { class: 'item-card' }, icon, el('div', { class: 'name' }, name), meta ? el('div', { class: 'meta' }, meta) : null, extra, button);
    const priceBtn = (price, onBuy, { disabled = false, label = null } = {}) => el('button', {
      class: 'btn good small', disabled: disabled || ctx.profile.coins < price, onclick: onBuy,
    }, label ?? `💰 ${fmt(price)}`);
    const icon = (ch) => el('div', { class: 'icon' }, ch);
    const sizeWeights = () => Object.fromEntries(Object.entries(CONFIG.sizes).map(([k, s]) => [k, s.chance]));

    const render = () => {
      const p = ctx.profile;

      // Ovos (os das zonas seguintes aparecem quando já se tem a velocidade da zona)
      const eggs = CONFIG.shop.eggs.filter((it) => (!it.rebirth || p.rebirths >= it.rebirth) && (!it.speedUnlock || p.speed >= CONFIG.zones[it.zone].minSpeed));
      const eggCards = eggs.map((it) => card(
        el('img', { class: 'icon-img', src: eggThumb(ctx.renderer, it.zone, it.rarity), alt: '' }), it.name,
        `${CONFIG.rarities[it.rarity].label} · vai direto para o cercado`,
        priceBtn(it.price, () => {
          const egg = { uid: uid(), zone: it.zone, rarity: it.rarity, size: weightedPick(sizeWeights()) };
          if (ctx.hatchery.placeEgg(egg, ctx.base.randomPenPoint()) < 0) { bus.emit('toast', { text: 'Não há lugar no cercado nem na mochila!', kind: 'bad' }); return; }
          p.coins -= it.price;
          buyOk(`🥚 ${it.name} no cercado!`);
        })));

      // Boosts temporários
      // Não se acumulam: ativo → não dá para comprar; depois de acabar há uma espera (cooldown)
      const clock = (s) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
      const boostCards = CONFIG.shop.boosts.map((b) => {
        const left = boostLeft(p, b.id), wait = cooldownLeft(p, b.id);
        const dur = b.seconds >= 60 ? `${b.seconds / 60} min` : `${b.seconds} s`;
        const label = left > 0 ? `Ativo · ${clock(left)}` : wait > 0 ? `⏳ ${clock(wait)}` : null;
        return card(icon(b.icon), b.name, `${b.text} · ${dur} · espera ${b.cooldown / 60} min`,
          priceBtn(incomePrice(p, b), () => { if (buyBoost(p, b.id)) buyOk(`${b.icon} ${b.name}!`); }, { disabled: left > 0 || wait > 0, label }));
      });

      // Cercado e mochila
      const slotP = slotPrice(p), full = p.slotsCount >= maxSlots(p);
      const eggsInPen = p.slots.filter((s) => s?.kind === 'egg').length;
      const hatchP = incomePrice(p, CONFIG.shop.hatchNow);
      const hatchWait = cooldownLeft(p, 'hatchNow');
      const invP = inventoryUpgradePrice(p);
      const penCards = [
        card(el('img', { class: 'icon-img', src: penThumb(ctx.renderer), alt: '' }), 'Mais um lugar no cercado', `Cabem ${p.slotsCount} ovos/animais`,
          priceBtn(slotP, () => { if (ctx.hatchery.buySlot()) buyOk('Mais um lugar no cercado! 🎉'); }, { disabled: full, label: full ? 'Cheio' : null })),
        card(icon('⚡'), 'Choco rápido', eggsInPen ? `Os ${eggsInPen} ovos do cercado chocam já` : 'Não há ovos no cercado',
          priceBtn(hatchP, () => { p.coins -= hatchP; ctx.hatchery.hatchAllNow(); startCooldown(p, 'hatchNow', CONFIG.shop.hatchNow.cooldown); buyOk('⚡ Os ovos vão chocar já!'); },
            { disabled: !eggsInPen || hatchWait > 0, label: hatchWait > 0 ? `⏳ ${clock(hatchWait)}` : null })),
        card(icon('🎒'), 'Mochila maior', `+${CONFIG.shop.inventoryUpgrade.slots} lugares (tens ${inventoryMax(p)})`,
          priceBtn(invP ?? 0, () => { p.coins -= invP; p.inventoryBonus = (p.inventoryBonus ?? 0) + CONFIG.shop.inventoryUpgrade.slots; buyOk('🎒 A mochila ficou maior!'); }, { disabled: invP == null, label: invP == null ? 'Máximo' : null })),
        card(icon('💰'), 'Vender animais', `${ctx.hatchery.inventory.length} na mochila`,
          el('button', { class: 'btn blue small', onclick: () => ctx.openMenu?.('inventory') }, 'Abrir mochila')),
      ];

      // Cosméticos (sem efeito no jogo)
      const owned = (ok) => (ok ? el('div', { class: 'owned' }, 'JÁ É TEU ✔') : null);
      const hatCards = CONFIG.avatar.hats.filter((h) => h.shop).map((h) => {
        const has = p.unlocked.hats.includes(h.id);
        return card(icon(h.icon ?? '🎩'), h.label, 'Chapéu', has ? null : priceBtn(h.shop, () => { p.coins -= h.shop; p.unlocked.hats.push(h.id); buyOk(`🎩 ${h.label}! Escolhe-o no Aspeto.`); }), owned(has));
      });
      const shirtCards = CONFIG.avatar.shopShirts.map((sh) => {
        const has = p.unlocked.shirts?.includes(sh.color);
        return card(el('div', { class: 'swatch-big', style: { background: sh.color } }), sh.label, 'Cor de camisola',
          has ? null : priceBtn(sh.price, () => { p.coins -= sh.price; (p.unlocked.shirts ??= []).push(sh.color); buyOk(`👕 ${sh.label}! Escolhe-a no Aspeto.`); }), owned(has));
      });
      const trailCards = Object.entries(CONFIG.trails).filter(([, t]) => t.shop).map(([id, t]) => {
        const has = p.unlocked.trails.includes(id);
        return card(icon('✨'), `Rasto: ${t.label}`, 'Fica atrás de ti quando corres',
          has ? null : priceBtn(t.shop, () => { p.coins -= t.shop; p.unlocked.trails.push(id); buyOk(`✨ Rasto ${t.label}! Escolhe-o no Aspeto.`); }), owned(has));
      });

      const sections = {
        eggs: ['🥚', 'Ovos', eggCards],
        boosts: ['⚡', 'Boosts', boostCards],
        pen: ['🐾', 'Cercado', penCards],
        hats: ['🎩', 'Chapéus', hatCards],
        shirts: ['👕', 'Camisolas', shirtCards],
        trails: ['✨', 'Rastos', trailCards],
      };
      const tabs = el('div', { class: 'tabs' }, Object.entries(sections).map(([id, [ic, label]]) =>
        el('button', { class: this.shopTab === id ? 'on' : '', onclick: () => { ctx.audio.play('click'); this.shopTab = id; render(); } },
          el('span', { class: 'ico' }, ic), label)));
      this.open('🛒 Loja', el('div', {}, el('div', { class: 'grid-items' }, sections[this.shopTab][2])), { tabs, scrollKey: `shop-${this.shopTab}` });
    };
    render();
  }

  // ── Piscina ──────────────────────────────────────
  pool() {
    const L = CONFIG.pool.levels;
    const buy = (price, apply, text) => {
      const p = this.ctx.profile;
      if (p.coins < price) return;
      p.coins -= price;
      apply(p);
      this.ctx.audio.play('buy');
      bus.emit('toast', { text, kind: 'good' });
      render();
    };
    const render = () => {
      const p = this.ctx.profile;
      const lvl = p.pool.level ?? 0;
      const maxed = lvl >= L.max;
      const lp = levelPrice(p);
      const upgrade = el('div', { class: 'item-card wide' },
        el('div', { class: 'icon' }, '🏊'),
        el('div', { class: 'name' }, L.names[lvl]),
        el('div', { class: 'meta' }, maxed ? 'Nível máximo!' : `Próximo: ${L.names[lvl + 1]} (x${String(1 + (lvl + 1) * L.levelBonus).replace('.', ',')})`),
        el('button', {
          class: 'btn good small', disabled: maxed || p.coins < lp,
          onclick: () => buy(lp, (pp) => { pp.pool.level = lvl + 1; }, `🏊 Piscina melhorada: ${L.names[lvl + 1]}!`),
        }, maxed ? '✔' : `Melhorar · 💰 ${fmt(lp)}`));
      const items = CONFIG.pool.shop.map((it) => {
        const owned = p.pool.equipment.includes(it.id);
        return el('div', { class: 'item-card' },
          el('div', { class: 'icon' }, it.icon),
          el('div', { class: 'name' }, it.name),
          el('div', { class: 'meta' }, `x${String(it.mult).replace('.', ',')} velocidade`),
          el('button', {
            class: `btn small ${owned ? 'secondary' : 'good'}`, disabled: owned || p.coins < it.price,
            onclick: () => buy(it.price, (pp) => pp.pool.equipment.push(it.id), `Compraste: ${it.name} ${it.icon}`),
          }, owned ? 'Já tens ✔' : `💰 ${fmt(it.price)}`));
      });
      const body = el('div', {},
        el('p', {}, `Dentro de água ganhas ⚡ ${gainPerSecond(p).toFixed(2).replace('.', ',')} por segundo `,
          el('span', { style: { color: 'var(--ink-soft)' } }, `(piscina x${levelMult(p).toFixed(2).replace('.', ',')} · equipamento x${equipmentMult(p).toFixed(2).replace('.', ',')})`)),
        el('h3', {}, 'Melhorar a piscina'), el('div', { class: 'grid-items' }, upgrade),
        el('h3', {}, 'Equipamento'), el('div', { class: 'grid-items' }, items),
        el('p', { style: { color: 'var(--ink-soft)' } }, `Já nadaste ${fmtTime(p.pool.swimSeconds ?? 0)}.`));
      this.open('🏊 Piscina', body);
    };
    render();
  }

  // ── Animal ───────────────────────────────────────
  animal(index) {
    const p = this.ctx.profile;
    const slot = p.slots[index];
    if (slot?.kind !== 'animal') return;
    const a = slot.animal;
    const r = CONFIG.rarities[a.rarity];
    const name = CONFIG.animals[a.id]?.name ?? a.id;
    const price = sellPrice(a, p);
    const order = CONFIG.rarityOrder;
    const needsConfirm = order.indexOf(a.rarity) >= order.indexOf(CONFIG.game.sellConfirmFromRarity);
    const doSell = () => {
      const got = this.ctx.hatchery.sell(index);
      this.ctx.audio.play('coin');
      bus.emit('toast', { text: `Vendeste ${name} por 💰 ${fmt(got)}`, kind: 'good' });
      this.close();
    };
    this.open(name, el('div', {},
      el('p', {}, el('b', { style: { color: r.color } }, r.label), ` · tamanho ${a.size} · ${CONFIG.zones[a.zone].icon} ${CONFIG.zones[a.zone].short}`),
      el('p', {}, `Dá 💰 ${fmtRate(animalIncome(a, p))} por segundo.`),
      el('div', { class: 'row' },
        el('button', { class: 'btn danger', onclick: () => {
          if (needsConfirm) this.confirm(`Vender ${name} (${r.label}) por 💰 ${fmt(price)}?`, doSell, { danger: true, yes: 'Vender' });
          else doSell();
        } }, `Vender por 💰 ${fmt(price)}`),
        el('button', { class: 'btn blue', disabled: this.ctx.hatchery.inventoryFull, onclick: () => {
          if (this.ctx.hatchery.toInventory(index)) { bus.emit('toast', { text: `🎒 ${name} foi para o inventário.`, kind: '' }); this.close(); }
        } }, '🎒 Guardar'),
        el('button', { class: 'btn secondary', onclick: () => this.close() }, 'Fechar'))));
  }

  // ── Enquanto estiveste fora… ─────────────────────
  offline(summary) {
    this.open('Enquanto estiveste fora…', el('div', {},
      el('p', {}, `Estiveste fora ${fmtTime(summary.seconds)}.`),
      summary.coins > 0 ? el('p', { style: { fontSize: '2.356rem' } }, `Os teus animais juntaram 💰 ${fmt(summary.coins)}!`) : null,
      summary.cappedSeconds < summary.seconds ? el('p', { style: { color: 'var(--ink-soft)' } }, `(Conta no máximo ${CONFIG.game.offlineMaxHours} h.)`) : null,
      summary.readyEggs > 0 ? el('p', {}, `🐣 ${summary.readyEggs} ovo(s) prontos a chocar!`) : null,
      el('button', { class: 'btn good', onclick: () => this.close() }, 'Boa! 🎉')));
    this.ctx.speech.say(summary.coins > 0 ? `Enquanto estiveste fora, os teus animais juntaram ${Math.floor(summary.coins)} moedas!` : 'Bem-vindo de volta!');
  }
}
