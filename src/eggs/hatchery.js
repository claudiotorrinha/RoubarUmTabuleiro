// OVOS/ANIMAIS · cercado da base. Os ovos ficam onde o jogador os pousa e chocam
// com contagem; os animais passeiam dentro da vedação e mostram quanto dão por
// segundo. O rendimento entra direto nas moedas (sem botão de recolher).
//
// O perfil guarda `slots` (capacidade = slotsCount); cada slot tem a posição
// { x, z } dentro do cercado.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { uid, rand } from '../core/rng.js';
import { buildEggMesh, animalIdForEgg } from './eggs.js';
import { buildAnimal } from '../animals/builder.js';
import { IdleAnimator } from '../animals/idle.js';
import { animalIncome, totalIncome, sellPrice } from '../animals/income.js';
import { fmt, fmtRate } from '../ui/dom.js';
import { rollMutation, applyMutation } from '../animals/mutations.js';
import { inventoryMax } from '../state/boosts.js';

const WANDER = { speedMin: 0.7, speedMax: 1.4, waitMin: 1, waitMax: 4 };
const NAME_DISTANCE = 6;        // a que distância do jogador aparece o nome do animal
const POP_SECONDS = 0.55;       // animal a "saltar" do ovo
const COIN_POP_EVERY = 2.2;     // de quanto em quanto tempo um animal mostra "+moedas"
const shellGeo = new THREE.BoxGeometry(0.22, 0.05, 0.16);

/** Sobe depressa, passa um bocadinho e volta (0→1). */
function easeOutBack(k) { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }

export function slotPrice(profile) {
  const g = CONFIG.game;
  return Math.round(g.slotPriceBase * Math.pow(g.slotPriceGrowth, profile.slotsCount - g.startSlots));
}

export function maxSlots(profile) {
  // 2.º andar a partir do rebirth 3 (fase 5)
  return CONFIG.game.maxSlotsPerFloor * (profile.rebirths >= 3 ? 2 : 1);
}

export class Hatchery {
  views = [];     // por slot: { content, idle, kind, built, walk }
  #coinAcc = 0;
  #shells = [];   // bocados de casca a voar
  #coinPops = []; // "+moedas" a subir
  #coinPopTimer = 0;
  #coinPopId = 0;

  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
  }

  get profile() { return this.ctx.profile; }
  get base() { return this.ctx.base; }

  /** Reconstrói tudo a partir do perfil atual. */
  rebuild() {
    for (let i = 0; i < this.views.length; i++) this.#clearView(i);
    this.group.clear();
    this.views = [];
    for (let i = 0; i < this.profile.slotsCount; i++) {
      this.views.push({ content: null, idle: null, kind: null });
      this.#refreshSlot(i);
    }
  }

  #clearView(i) {
    const view = this.views[i];
    if (view?.content) this.group.remove(view.content);
    this.ctx.labels.remove(`slot:${i}`);
    this.ctx.labels.remove(`name:${i}`);
    this.ctx.interactions.remove(`slot:${i}`);
  }

  /** Garante que o slot tem posição dentro do cercado (perfis antigos não tinham). */
  #ensurePos(slot) {
    if (slot.x == null || slot.z == null) {
      const p = this.base.randomPenPoint();
      slot.x = p.x; slot.z = p.z;
    }
  }

  #refreshSlot(i) {
    const view = this.views[i];
    const slot = this.profile.slots[i];
    this.#clearView(i);
    view.content = null; view.idle = null; view.built = null; view.walk = null;
    view.kind = slot?.kind ?? null;
    if (!slot) return;
    this.#ensurePos(slot);
    if (slot.kind === 'egg') {
      const m = buildEggMesh(slot.egg);
      m.position.set(slot.x, 0.5 * CONFIG.sizes[slot.egg.size].scale, slot.z);
      view.content = m;
    } else {
      const recipe = CONFIG.animals[slot.animal.id] ?? { name: slot.animal.id };
      const built = buildAnimal(recipe);
      // À escala: o tamanho vem do modelo (CONFIG.animals[].model.size, ver animalSizes.js); P/M/G/XL multiplica
      const scale = CONFIG.sizes[slot.animal.size].scale * (recipe.model || recipe.hybrid ? 1 : 1.3);
      built.group.position.set(slot.x, 0, slot.z);
      built.group.scale.setScalar(scale);
      built.group.rotation.y = rand(0, Math.PI * 2);
      if (slot.animal.mutation) applyMutation(built, slot.animal.mutation);
      view.content = built.group;
      view.built = built;
      view.idle = new IdleAnimator(built, 0);
      view.labelY = (built.height ?? 1.2) * scale + 0.45;
      view.scale = scale;
      view.margin = Math.max(1.5, (recipe.model?.size ?? 1.2) * scale * 0.5);   // os grandes passeiam longe da vedação
      view.walk = { target: null, wait: rand(0, 2), speed: rand(WANDER.speedMin, WANDER.speedMax) };
      this.ctx.interactions.add({
        id: `slot:${i}`, pos: built.group.position, radius: 2,
        label: () => (this.ctx.player.state === 'play' ? 'Ver animal' : null),
        action: () => bus.emit('ui:animal', { index: i }),
      });
    }
    this.group.add(view.content);
  }

  freeSlot() { return this.profile.slots.findIndex((s) => s == null); }

  // ── Inventário: animais guardados (não dão moedas) ─────────────
  get inventory() { return (this.profile.inventory ??= []); }
  get inventoryFull() { return this.inventory.length >= inventoryMax(this.profile); }

  /** Índice do animal do cercado que dá menos moedas (ou -1). */
  #worstPenAnimal() {
    let worst = -1, low = Infinity;
    this.profile.slots.forEach((s, i) => {
      if (s?.kind !== 'animal') return;
      const v = animalIncome(s.animal, this.profile);
      if (v < low) { low = v; worst = i; }
    });
    return worst;
  }

  /** Guarda no inventário o animal do espaço i. */
  toInventory(i) {
    if (this.inventoryFull) return null;
    const a = this.takeAnimal(i);
    if (a) this.inventory.push(a);
    return a;
  }

  /** Põe no cercado o animal k do inventário. Devolve o índice do espaço ou -1. */
  fromInventory(k, pos = null) {
    const a = this.inventory[k];
    if (!a) return -1;
    const i = this.addAnimal(a, pos ?? this.base.randomPenPoint());
    if (i >= 0) this.inventory.splice(k, 1);
    return i;
  }

  /**
   * Põe na base os animais que dão mais moedas (cercado + inventário), deixando os
   * ovos onde estão. Devolve quantos animais trocaram de sítio.
   */
  bestToPen() {
    const p = this.profile;
    const penIdx = p.slots.map((s, i) => (s?.kind === 'animal' ? i : -1)).filter((i) => i >= 0);
    const room = p.slots.filter((s) => s?.kind !== 'egg').length;     // espaços para animais
    const all = [...penIdx.map((i) => p.slots[i].animal), ...this.inventory];
    all.sort((a, b) => animalIncome(b, p) - animalIncome(a, p));
    const keep = new Set(all.slice(0, room).map((a) => a.uid));
    let moved = 0;
    for (const i of penIdx) if (!keep.has(p.slots[i].animal.uid)) { this.inventory.push(this.takeAnimal(i)); moved++; }
    for (let k = this.inventory.length - 1; k >= 0; k--) {
      if (keep.has(this.inventory[k].uid) && this.freeSlot() >= 0) { this.fromInventory(k); moved++; }
    }
    return moved;
  }

  sellInventory(k) {
    const a = this.inventory[k];
    if (!a) return 0;
    const price = sellPrice(a, this.profile);
    this.inventory.splice(k, 1);
    this.profile.coins += price;
    return price;
  }

  sellAllInventory() {
    let total = 0;
    for (const a of this.inventory) total += sellPrice(a, this.profile);
    this.inventory.length = 0;
    this.profile.coins += total;
    return total;
  }

  /**
   * Pousa um ovo no cercado na posição dada. Se não houver espaço livre, o animal
   * que dá menos moedas vai para o inventário (this.lastDisplaced). Devolve o índice ou -1.
   */
  placeEgg(egg, pos) {
    this.lastDisplaced = null;
    if (this.freeSlot() < 0) {
      const w = this.#worstPenAnimal();
      if (w >= 0 && !this.inventoryFull) this.lastDisplaced = this.toInventory(w);
    }
    const i = this.freeSlot();
    if (i < 0) return -1;
    const p = this.base.clampToPen(pos.clone(), 1);
    const now = Date.now();
    const secs = CONFIG.rarities[egg.rarity].hatchSeconds;
    this.profile.slots[i] = { kind: 'egg', egg, placedAt: now, hatchAt: now + secs * 1000, x: p.x, z: p.z };
    this.#refreshSlot(i);
    return i;
  }

  hatch(i) {
    const slot = this.profile.slots[i];
    if (slot?.kind !== 'egg') return;
    const egg = slot.egg;
    // Ovos de eventos podem já trazer a mutação (Bolo, Estrelado); senão sorteia (com bónus de eventos)
    const mutation = egg.mutation ?? rollMutation(this.mutationLuck, { boosts: this.ctx.events?.mutationBoosts ?? {} });
    const animal = { uid: uid(), id: animalIdForEgg(egg), zone: egg.zone, rarity: egg.rarity, size: egg.size, mutation, bornAt: Date.now() };
    this.profile.slots[i] = { kind: 'animal', animal, x: slot.x, z: slot.z };
    const isNew = this.register(animal);
    this.profile.stats.hatched++;
    this.#refreshSlot(i);
    this.views[i].pop = 0;
    this.views[i].content.scale.setScalar(0.01);
    this.#burstShell(slot.x, slot.z, CONFIG.sizes[egg.size].scale, CONFIG.rarities[egg.rarity].color);
    bus.emit('egg:hatched', { animal, index: i, pos: new THREE.Vector3(slot.x, 0, slot.z), isNew });
  }

  /** Sorte extra de mutação (eventos, fase 5). */
  mutationLuck = 1;

  /** Regista o animal na caderneta. Devolve true se é a primeira vez. */
  register(animal) {
    const col = this.profile.collection;
    const c = col[animal.id] ?? { count: 0, firstAt: Date.now(), mutations: [] };
    c.mutations ??= [];
    const isNew = c.count === 0;
    c.count++;
    if (animal.mutation && !c.mutations.includes(animal.mutation)) c.mutations.push(animal.mutation);
    col[animal.id] = c;
    return isNew;
  }

  /** Tira um animal do cercado (ex.: entra na máquina de fusão). Devolve o animal. */
  takeAnimal(i) {
    const slot = this.profile.slots[i];
    if (slot?.kind !== 'animal') return null;
    this.profile.slots[i] = null;
    this.#refreshSlot(i);
    return slot.animal;
  }

  /** Põe um animal no cercado (ex.: saiu da fusão). Devolve o índice ou -1. */
  addAnimal(animal, pos) {
    const i = this.freeSlot();
    if (i < 0) return -1;
    const p = this.base.clampToPen(pos.clone(), 1.5);
    this.profile.slots[i] = { kind: 'animal', animal, x: p.x, z: p.z };
    this.#refreshSlot(i);
    return i;
  }

  /** Choca já todos os ovos (modo de teste F9). */
  hatchAllNow() {
    this.profile.slots.forEach((s) => { if (s?.kind === 'egg') s.hatchAt = 0; });
  }

  sell(i) {
    const slot = this.profile.slots[i];
    if (slot?.kind !== 'animal') return 0;
    const price = sellPrice(slot.animal, this.profile);
    this.profile.coins += price;
    this.profile.slots[i] = null;
    this.#refreshSlot(i);
    return price;
  }

  buySlot() {
    const p = this.profile;
    const price = slotPrice(p);
    if (p.slotsCount >= maxSlots(p) || p.coins < price) return false;
    p.coins -= price;
    p.slotsCount++;
    p.slots.push(null);
    this.views.push({ content: null, idle: null, kind: null });
    return true;
  }

  #wander(view, slot, dt) {
    const g = view.content, w = view.walk;
    view.idle.setMoving(w.wait <= 0);
    if (w.wait > 0) { w.wait -= dt; return; }
    if (!w.target) w.target = this.base.randomPenPoint(Math.min(view.margin ?? 1.5, 10));
    const dx = w.target.x - g.position.x, dz = w.target.z - g.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.2) {
      w.target = null;
      w.wait = rand(WANDER.waitMin, WANDER.waitMax);
      w.speed = rand(WANDER.speedMin, WANDER.speedMax);
      return;
    }
    const step = Math.min(d, w.speed * dt);
    g.position.x += (dx / d) * step;
    g.position.z += (dz / d) * step;
    const want = Math.atan2(dx, dz);
    let diff = want - g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    g.rotation.y += diff * Math.min(1, dt * 5);
    slot.x = g.position.x;
    slot.z = g.position.z;
  }

  /** Casca do ovo a partir-se: bocadinhos que saltam e caem. */
  #burstShell(x, z, size, color) {
    const m = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: color, emissiveIntensity: 0.25 });
    for (let k = 0; k < 10; k++) {
      const mesh = new THREE.Mesh(shellGeo, m);
      const a = (k / 10) * Math.PI * 2;
      mesh.position.set(x, 0.5 * size, z);
      mesh.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      this.group.add(mesh);
      this.#shells.push({ mesh, life: 1.1, v: new THREE.Vector3(Math.cos(a) * rand(1.5, 3), rand(3, 5.5), Math.sin(a) * rand(1.5, 3)), spin: rand(-8, 8) });
    }
  }

  #updateEffects(dt) {
    for (let k = this.#shells.length - 1; k >= 0; k--) {
      const s = this.#shells[k];
      s.life -= dt;
      s.v.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.v, dt);
      if (s.mesh.position.y < 0.03) { s.mesh.position.y = 0.03; s.v.set(s.v.x * 0.5, Math.abs(s.v.y) * 0.3, s.v.z * 0.5); }
      s.mesh.rotation.x += s.spin * dt;
      s.mesh.scale.setScalar(Math.min(1, s.life * 3));
      if (s.life <= 0) { this.group.remove(s.mesh); this.#shells.splice(k, 1); }
    }
    // "+moedas" a subir por cima de um animal ao acaso, para se ver que estão a render
    this.#coinPopTimer -= dt;
    if (this.#coinPopTimer <= 0) {
      this.#coinPopTimer = COIN_POP_EVERY;
      const idx = this.views.map((v, i) => (v.idle ? i : -1)).filter((i) => i >= 0);
      if (idx.length) {
        const i = idx[Math.floor(Math.random() * idx.length)];
        const v = this.views[i], a = this.profile.slots[i].animal;
        const amount = animalIncome(a, this.profile) * COIN_POP_EVERY;
        this.#coinPops.push({ id: `coinpop:${this.#coinPopId++}`, pos: v.content.position.clone().setY(v.labelY + 0.6), life: 1.3, text: `+${fmt(Math.max(1, Math.round(amount)))} 💰` });
      }
    }
    for (let k = this.#coinPops.length - 1; k >= 0; k--) {
      const c = this.#coinPops[k];
      c.life -= dt;
      c.pos.y += dt * 1.4;
      if (c.life <= 0) { this.ctx.labels.remove(c.id); this.#coinPops.splice(k, 1); continue; }
      this.ctx.labels.set(c.id, c.pos, c.text, 'label3d coin-pop');
    }
  }

  update(dt) {
    const p = this.profile;
    if (!p) return;
    const now = Date.now();
    this.#updateEffects(dt);

    // Rendimento direto para as moedas (inteiros, para o contador não piscar decimais)
    this.#coinAcc += totalIncome(p) * dt;
    if (this.#coinAcc >= 1) {
      const whole = Math.floor(this.#coinAcc);
      p.coins += whole;
      this.#coinAcc -= whole;
    }

    for (let i = 0; i < this.views.length; i++) {
      const slot = p.slots[i];
      const view = this.views[i];
      if ((slot?.kind ?? null) !== view.kind) this.#refreshSlot(i);
      if (slot?.kind === 'egg') {
        const left = (slot.hatchAt - now) / 1000;
        if (left <= 0) { this.hatch(i); continue; }
        const total = CONFIG.rarities[slot.egg.rarity].hatchSeconds;
        const urgency = 1 - Math.min(1, left / total);
        if (view.content) view.content.rotation.z = Math.sin(now / (120 - urgency * 80)) * (0.05 + urgency * 0.2);
        this.ctx.labels.set(`slot:${i}`, view.content.position.clone().setY(2.1), `🥚 ${Math.ceil(left)} s`, 'label3d');
      } else if (slot?.kind === 'animal' && view.idle) {
        if (view.pop != null) {
          view.pop += dt;
          const k = Math.min(1, view.pop / POP_SECONDS);
          view.content.scale.setScalar(view.scale * Math.max(0.01, easeOutBack(k)));
          view.content.rotation.y += dt * 9 * (1 - k);
          if (k >= 1) view.pop = null;
        }
        this.#wander(view, slot, dt);
        view.idle.update(dt);
        const pos = view.content.position;
        const a = slot.animal;
        this.ctx.labels.set(`slot:${i}`, new THREE.Vector3(pos.x, view.labelY, pos.z), `${fmtRate(animalIncome(a, p))}/s`, 'label3d income');
        // Nome só quando o jogador está perto, com a cor da mutação (se tiver) ou da raridade
        const pl = this.ctx.player.pos;
        if (Math.hypot(pl.x - pos.x, pl.z - pos.z) < NAME_DISTANCE) {
          const name = `${CONFIG.animals[a.id]?.name ?? a.id}${a.mutation ? ' ' + (CONFIG.mutations[a.mutation]?.icon ?? '') : ''}`;
          this.ctx.labels.set(`name:${i}`, new THREE.Vector3(pos.x, view.labelY + 0.55, pos.z), name, `label3d animal-name ${a.mutation ? 'mut-' + a.mutation : 'rar-' + a.rarity}`);
        } else this.ctx.labels.remove(`name:${i}`);
      }
    }
  }
}
