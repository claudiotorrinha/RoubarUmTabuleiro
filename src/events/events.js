// EVENTOS · a cada 8–12 min de jogo começa um evento (faixa no topo + contagem):
// Fornada da Avó, Noite do Tobias, Chuva de Ovos, Hora Dourada, Intervalo da Novela,
// Visita Surpresa. Os animais Secretos e as mutações Bolo/Estrelado só aparecem aqui.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { rand, pick, uid, weightedPick } from '../core/rng.js';
import { rollEgg, buildEggMesh, eggLabel } from '../eggs/eggs.js';
import { buildCake } from '../guardians/avo.js';
import { buildPerson } from '../player/avatar.js';

const E = () => CONFIG.events;
const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const sizeWeights = () => Object.fromEntries(Object.entries(CONFIG.sizes).map(([k, s]) => [k, s.chance]));

export class EventManager {
  active = null;           // { id, cfg, left, ... }
  next = E().firstAfterMinutes * 60;

  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
  }

  /** Bónus de mutação ao chocar (Hora Dourada). */
  get mutationBoosts() { return this.active?.id === 'dourada' ? { dourado: this.active.cfg.douradoLuck } : {}; }
  /** Intervalo da Novela: sem guardiões. */
  get guardiansOff() { return this.active?.id === 'novela'; }
  /** Noite do Tobias: fica de noite em todo o mapa. */
  get night() { return this.active?.id === 'noite'; }

  /** Zonas onde vale a pena pôr coisas (até uma depois da mais longe que o jogador já visitou). */
  #zonesInPlay() {
    const max = Math.min(CONFIG.zones.length - 1, (this.ctx.profile?.maxZone ?? 0) + 1);
    return Array.from({ length: max + 1 }, (_, i) => i);
  }

  #randomPointIn(zone) {
    const L = this.ctx.map.layouts[zone];
    for (let k = 0; k < 20; k++) {
      const p = L.toWorld(rand(-L.half + 3, L.half - 3), rand(-L.halfWidth + 3, L.halfWidth - 3));
      if (this.ctx.colliders.groundHeight(p.x, p.z, 0.6, 5) < 0.3) return p;
    }
    return L.toWorld(0, 0);
  }

  // ── Ciclo ─────────────────────────────────────
  start(id = null) {
    if (this.active) this.end();
    const types = E().types;
    id ??= pick(Object.keys(types));
    const cfg = types[id];
    this.active = { id, cfg, left: rand(cfg.seconds[0], cfg.seconds[1]), items: [] };
    this.#starters[id]?.();
    // Onde apareceram os ovos especiais (zonas), para se saber para onde ir
    const where = this.active.zones?.length ? ` Onde: ${this.active.zones.map((zi) => `${CONFIG.zones[zi].icon} ${CONFIG.zones[zi].short}`).join(', ')}.` : '';
    const text = `${cfg.icon} ${cfg.name}! ${cfg.text}${where}`;
    this.ctx.hud.toast(text, 'good', where ? 9 : 6);
    this.ctx.hud.confetti(60);
    this.ctx.audio.play('medal');
    this.ctx.speech.say(`${cfg.name}! ${cfg.text}`);
    bus.emit('event:start', { id });
  }

  end() {
    const a = this.active;
    if (!a) return;
    this.#enders[a.id]?.();
    for (const it of a.items) this.#removeItem(it);
    this.active = null;
    this.ctx.hud.setBanner(null);
    this.next = rand(E().everyMinutes[0], E().everyMinutes[1]) * 60;
    bus.emit('event:end', { id: a.id });
  }

  update(dt, t) {
    if (!this.ctx.profile) return;
    if (!this.active) {
      this.next -= dt;
      if (this.next <= 0) this.start();
      return;
    }
    const a = this.active;
    a.left -= dt;
    const where = a.zones?.length ? ` · ${a.zones.map((zi) => CONFIG.zones[zi].icon).join(' ')}` : '';
    this.ctx.hud.setBanner(`${a.cfg.icon} ${a.cfg.name} · ${fmtClock(Math.max(0, a.left))}${where}`);
    // Estrela por cima dos ninhos com ovos Secretos (vê-se de longe)
    if (a.id === 'noite') for (const n of this.ctx.nests.nests) {
      const id = `secretNest:${n.id}`;
      if (n.eventSecret && n.egg?.rarity === 'secreto') this.ctx.labels.set(id, n.pos.clone().setY(n.pos.y + 2.2), '⭐ SECRETO', 'label3d station-name');
      else this.ctx.labels.remove(id);
    }
    this.#updaters[a.id]?.(dt, t);
    if (a.left <= 0) this.end();
  }

  #removeItem(it) {
    if (it.mesh) this.group.remove(it.mesh);
    if (it.interaction) this.ctx.interactions.remove(it.interaction);
    if (it.label) this.ctx.labels.remove(it.label);
  }

  // ── Eventos ───────────────────────────────────
  #starters = {
    fornada: () => {
      const a = this.active, cfg = a.cfg;
      const zones = this.#zonesInPlay();
      for (let i = 0; i < cfg.cakes; i++) {
        const p = i % 4 === 0 ? new THREE.Vector3(rand(-18, 18), 0, rand(8, 20)) : this.#randomPointIn(pick(zones));
        const mesh = buildCake();
        mesh.position.copy(p);
        mesh.scale.setScalar(1.3);
        this.group.add(mesh);
        a.items.push({ kind: 'cake', mesh, pos: p });
      }
      // Ovos com a mutação Bolo nos ninhos
      for (const n of this.ctx.nests.nests) {
        if (n.egg && Math.random() < cfg.boloEggShare) { n.egg.mutation = 'bolo'; n.eventMarked = true; }
      }
    },
    noite: () => {
      const cfg = this.active.cfg;
      // Ninhos com ovos Secretos (1 por zona em jogo)
      for (const zi of this.#zonesInPlay()) {
        const free = this.ctx.nests.nests.filter((n) => n.zone === zi && !n.away);
        if (free.length) (this.active.zones ??= []).push(zi);
        for (let k = 0; k < cfg.secretNestsPerZone && free.length; k++) {
          const n = free.splice(Math.floor(Math.random() * free.length), 1)[0];
          n.setEgg({ uid: uid(), zone: zi, rarity: 'secreto', size: weightedPick(sizeWeights()), mutation: Math.random() < cfg.estreladoChance ? 'estrelado' : undefined });
          n.eventSecret = true;
        }
      }
    },
    chuva: () => {
      const a = this.active;
      const zones = this.#zonesInPlay();
      a.zones = zones;
      for (let i = 0; i < a.cfg.eggs; i++) {
        const zone = pick(zones);
        const p = i % 5 === 0 ? new THREE.Vector3(rand(-15, 15), 0, rand(8, 20)) : this.#randomPointIn(zone);
        const egg = rollEgg(zone, 1.3);
        const mesh = buildEggMesh(egg);
        mesh.position.set(p.x, 30 + rand(0, 20), p.z);
        this.group.add(mesh);
        a.items.push({ kind: 'skyEgg', mesh, pos: p, egg, landed: false, delay: rand(0, 6) });
      }
    },
    novela: () => {
      for (const z of this.ctx.zones) {
        if (!z.guardian) continue;
        z.guardian.reset();
        z.guardian.group.visible = false;
        this.ctx.labels.remove(z.guardian.bubbleId);
      }
    },
    visita: () => {
      const a = this.active;
      // Só familiares de zonas onde o jogador já foi (não traz ovos de zonas à frente)
      const zones = this.#zonesInPlay().filter((z) => z >= 1 && z <= (this.ctx.profile?.maxZone ?? 0));
      const zone = zones.length ? pick(zones) : 1;
      const key = CONFIG.zones[zone].guardian;
      const look = CONFIG.family[key];
      const person = buildPerson({ ...look }, 1.15);
      const pos = new THREE.Vector3(6, 0, 15);
      person.group.position.copy(pos);
      person.group.rotation.y = Math.PI;
      // ovo especial nas mãos
      const egg = Math.random() < a.cfg.secretChance
        ? { uid: uid(), zone, rarity: 'secreto', size: weightedPick(sizeWeights()) }
        : { uid: uid(), zone, rarity: weightedPick({ epico: 75, lendario: 22, mitico: 3 }), size: weightedPick(sizeWeights()) };
      const eggMesh = buildEggMesh(egg);
      eggMesh.position.set(0, 1.55, 0.55);
      person.group.add(eggMesh);
      person.parts.armL.rotation.x = person.parts.armR.rotation.x = -1.2;
      this.group.add(person.group);
      const item = { kind: 'visitor', mesh: person.group, pos, egg, eggMesh, name: look.name, interaction: 'event:visit', label: 'event:visit' };
      a.items.push(item);
      this.ctx.labels.set(item.label, pos.clone().setY(3.2), `🎁 ${look.name}`, 'bubble');
      this.ctx.interactions.add({
        id: item.interaction, pos, radius: 2.8,
        label: () => (item.egg && this.ctx.player.state === 'play' && !this.ctx.player.carrying ? `Receber o ovo de ${look.name} 🎁 (${eggLabel(egg)})` : null),
        action: () => {
          if (this.ctx.hatchery.placeEgg(item.egg, this.ctx.base.randomPenPoint()) < 0) {
            bus.emit('toast', { text: 'Não há lugar no cercado nem no inventário!', kind: 'bad' });
            return;
          }
          person.group.remove(eggMesh);
          item.egg = null;
          this.ctx.audio.play('deliver');
          this.ctx.hud.confetti(80);
          this.ctx.labels.set(item.label, pos.clone().setY(3.2), 'Toma, é para ti! 😊', 'bubble');
          bus.emit('toast', { text: `🎁 ${look.name} deu-te um ovo ${eggLabel(egg)}! Já está no cercado.`, kind: 'good' });
          this.ctx.speech.say(`${look.name} deu-te um ovo especial!`);
          a.left = Math.min(a.left, 4);
        },
      });
    },
  };

  #updaters = {
    fornada: (dt, t) => {
      const pl = this.ctx.player, cfg = this.active.cfg;
      for (const it of this.active.items) {
        if (it.kind !== 'cake' || it.taken) continue;
        it.mesh.rotation.y += dt;
        if (pl.state === 'play' && Math.hypot(pl.pos.x - it.pos.x, pl.pos.z - it.pos.z) < 1.4) {
          it.taken = true;
          this.group.remove(it.mesh);
          pl.addModifier(cfg.cakeBoost, cfg.cakeBoostSeconds);
          this.ctx.audio.play('good');
          bus.emit('toast', { text: '🧁 Bolo da Avó! Mais rápido!', kind: 'good' });
        }
      }
    },
    chuva: (dt) => {
      for (const it of this.active.items) {
        if (it.kind !== 'skyEgg' || it.landed) continue;
        if (it.delay > 0) { it.delay -= dt; continue; }
        it.mesh.position.y -= dt * 18;
        it.mesh.rotation.y += dt * 4;
        const ground = 0.5 * CONFIG.sizes[it.egg.size].scale;
        if (it.mesh.position.y <= ground) {
          it.mesh.position.y = ground;
          it.landed = true;
          this.ctx.audio.play('drop');
          this.#makeSkyEggPickup(it);
        }
      }
    },
  };

  #enders = {
    fornada: () => {
      for (const n of this.ctx.nests.nests) if (n.eventMarked) { if (n.egg?.mutation === 'bolo') delete n.egg.mutation; n.eventMarked = false; }
    },
    noite: () => {
      for (const n of this.ctx.nests.nests) {
        this.ctx.labels.remove(`secretNest:${n.id}`);
        if (n.eventSecret) { n.eventSecret = false; if (n.egg?.rarity === 'secreto') n.reroll(); }
      }
    },
    novela: () => {
      for (const z of this.ctx.zones) if (z.guardian) { z.guardian.reset(); z.guardian.group.visible = true; }
      bus.emit('toast', { text: '📺 A novela acabou: os familiares voltaram!', kind: 'bad' });
    },
  };

  /** Ovo caído do céu: apanha-se como um ovo de ninho, mas ninguém o persegue. */
  #makeSkyEggPickup(it) {
    const id = `event:sky:${it.egg.uid}`;
    it.interaction = id;
    const self = this;
    // "Ninho" sem dono: zona -1 (nenhum guardião é o dono deste ovo)
    const pseudoNest = {
      id, zone: -1, pos: it.pos, luck: 1,
      delivered() {},
      returnEgg(egg, mesh) { if (mesh) mesh.parent?.remove(mesh); },
    };
    this.ctx.interactions.add({
      id, pos: it.mesh.position, radius: 2,
      label: () => (!this.ctx.player.carrying && this.ctx.player.state === 'play' ? `Apanhar ovo do céu (${eggLabel(it.egg)})` : null),
      action: () => {
        self.ctx.interactions.remove(id);
        self.group.remove(it.mesh);
        it.mesh = null;
        it.interaction = null;
        self.ctx.player.pickUp(it.egg, buildEggMesh(it.egg), pseudoNest);
        self.ctx.audio.play('pickup');
      },
    });
  }
}
