// LADRÕES · de vez em quando um guaxinim mascarado tenta levar um animal da base.
// Defesas: o cadeado (cúpula de energia, 60 s + 10 s por rebirth, com recarga) ou
// apanhá-lo (tocar-lhe) antes de fugir. Desligado no "Modo calmo" (Definições).
// Para ser justo: só aparece com o jogador perto da base, e leva um dos animais que dão menos.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { rand } from '../core/rng.js';
import { buildAnimal } from '../animals/builder.js';
import { animalIncome, totalIncome } from '../animals/income.js';
import { mat } from '../world/instancing.js';
import { fmt } from '../ui/dom.js';

const RACCOON = {
  name: 'Guaxinim',
  model: { file: 'animals/guaxinim.glb', size: 1.0 },   // créditos em assets/CREDITS.md
  body: { shape: 'capsule', size: [0.55, 0.5, 0.8], color: '#8d99ae' },
  head: { shape: 'sphere', size: [0.5, 0.45, 0.45], color: '#adb5bd' },
  ears: { type: 'round', color: '#495057' }, snout: { type: 'nose', color: '#212529' },
  tail: { type: 'fluffy', color: '#495057' }, legs: 4, legColor: '#495057',
};

function buildThief() {
  const built = buildAnimal(RACCOON);
  // Saco de ladrão às costas
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat('#d4a373'));
  bag.position.set(0, built.fromModel ? 0.9 : 0.95, -0.35);
  built.rig.add(bag);
  built.group.scale.setScalar(1.6);
  if (built.fromModel) return built;
  // Versão feita em código: máscara de ladrão
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.05), mat('#111111'));
  mask.position.set(0, 0.06, 0.22);
  built.head.add(mask);
  return built;
}

export class ThiefManager {
  thief = null;
  next = CONFIG.thieves.firstAfterMinutes * 60;
  lockLeft = 0;          // cadeado ativo (s)
  lockCooldown = 0;      // recarga (s)

  constructor(ctx) {
    this.ctx = ctx;
    this.#buildDome();
    const st = ctx.base.stations.lock;
    ctx.interactions.add({
      id: 'station:lock', pos: st.pos, radius: 2.8,
      label: () => {
        if (this.ctx.player.state !== 'play') return null;
        if (this.lockLeft > 0) return `🔒 Cadeado ativo (${Math.ceil(this.lockLeft)} s)`;
        if (this.lockCooldown > 0) return `🔒 A recarregar (${Math.ceil(this.lockCooldown)} s)`;
        return `Ativar o cadeado 🔒 (${this.lockSeconds} s)`;
      },
      action: () => this.activateLock(),
    });
  }

  get lockSeconds() {
    return CONFIG.lock.seconds + CONFIG.lock.perRebirthSeconds * (this.ctx.profile?.rebirths ?? 0);
  }

  #buildDome() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(CONFIG.lock.radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#4cc9f0', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
    m.visible = false;
    this.ctx.scene.add(m);
    this.dome = m;
  }

  activateLock() {
    if (this.lockLeft > 0 || this.lockCooldown > 0) return;
    this.lockLeft = this.lockSeconds;
    this.dome.visible = true;
    this.ctx.audio.play('medal');
    bus.emit('toast', { text: `🔒 Cadeado ativo durante ${this.lockSeconds} s! Os ladrões não entram.`, kind: 'good' });
  }

  /** Troca de jogador: sem ladrão nem cadeado. */
  reset() {
    this.#remove();
    this.lockLeft = 0;
    this.lockCooldown = 0;
    this.dome.visible = false;
    this.next = CONFIG.thieves.firstAfterMinutes * 60;
  }

  /** Começa um assalto já (modo de teste F9). */
  spawn() {
    if (this.thief) return;
    const h = this.ctx.hatchery, p = this.ctx.profile;
    const animals = p.slots.map((s, i) => (s?.kind === 'animal' ? { i, v: animalIncome(s.animal, p) } : null)).filter(Boolean);
    if (!animals.length) return;
    animals.sort((a, b) => a.v - b.v);
    const pool = animals.slice(0, Math.max(1, Math.ceil(animals.length / 2)));   // um dos que dão menos
    const target = pool[Math.floor(Math.random() * pool.length)].i;
    const side = Math.random() < 0.5 ? -1 : 1;
    const start = new THREE.Vector3(side * 34, 0, 34);
    const built = buildThief();
    built.group.position.copy(start);
    this.ctx.scene.add(built.group);
    this.thief = {
      built, pos: built.group.position, start, target, state: 'in', time: 0, carried: null,
      route: [new THREE.Vector3(side * 6, 0, 27), new THREE.Vector3(0, 0, 21), new THREE.Vector3(0, 0, 7), new THREE.Vector3(0, 0, 3)], wp: 0,   // entra pelo portão do cercado
    };
    this.ctx.audio.play('warn');
    bus.emit('toast', { text: '🦝 Um ladrão vem aí para a base! Apanha-o ou ativa o cadeado 🔒!', kind: 'bad' });
    this.ctx.speech.say('Um ladrão vem aí para a base!');
  }

  #remove() {
    if (!this.thief) return;
    this.ctx.scene.remove(this.thief.built.group);
    this.ctx.labels.remove('thief');
    this.thief = null;
    this.next = rand(CONFIG.thieves.everyMinutes[0], CONFIG.thieves.everyMinutes[1]) * 60;
  }

  #moveTo(target, dt) {
    const th = this.thief;
    const dx = target.x - th.pos.x, dz = target.z - th.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.01) {
      const step = Math.min(d, CONFIG.thieves.speed * dt);
      th.pos.x += (dx / d) * step;
      th.pos.z += (dz / d) * step;
      th.built.group.rotation.y = Math.atan2(dx, dz);
    }
    th.built.rig.position.y = Math.abs(Math.sin(th.time * 12)) * 0.12;
    return d;
  }

  #caught() {
    const th = this.thief, p = this.ctx.profile;
    if (th.carried) {
      // devolve o animal ao cercado (ou ao inventário)
      if (this.ctx.hatchery.addAnimal(th.carried, this.ctx.base.randomPenPoint()) < 0) this.ctx.hatchery.inventory.push(th.carried);
    }
    const reward = Math.max(10, Math.round(totalIncome(p) * 30 * CONFIG.thieves.reward));
    p.coins += reward;
    this.ctx.audio.play('medal');
    this.ctx.hud.confetti(80);
    bus.emit('toast', { text: `🦝 Apanhaste o ladrão!${th.carried ? ' O animal voltou ao cercado.' : ''} +💰 ${fmt(reward)}`, kind: 'good' });
    this.ctx.speech.say('Apanhaste o ladrão!');
    this.#remove();
  }

  update(dt) {
    const p = this.ctx.profile;
    if (!p) return;
    // Cadeado
    if (this.lockLeft > 0) {
      this.lockLeft -= dt;
      this.dome.material.opacity = 0.1 + Math.sin(performance.now() / 300) * 0.04;
      if (this.lockLeft <= 0) { this.dome.visible = false; this.lockCooldown = CONFIG.lock.cooldownSeconds; bus.emit('toast', { text: '🔒 O cadeado desligou-se.', kind: '' }); }
    } else if (this.lockCooldown > 0) this.lockCooldown -= dt;

    if (!this.thief) {
      if (p.settings.calm) return;                         // Modo calmo: sem ladrões
      this.next -= dt;
      if (this.next > 0) return;
      const pl = this.ctx.player;
      const near = Math.hypot(pl.pos.x, pl.pos.z) < CONFIG.thieves.maxPlayerDistance && pl.state === 'play';
      const enough = p.slots.filter((s) => s?.kind === 'animal').length >= CONFIG.thieves.minAnimals;
      if (near && enough) this.spawn(); else this.next = 30;   // tenta outra vez daqui a pouco
      return;
    }

    const th = this.thief, pl = this.ctx.player;
    th.time += dt;
    this.ctx.labels.set('thief', th.pos.clone().setY(2.8), th.state === 'steal' ? `🦝 a roubar… ${Math.ceil(CONFIG.thieves.stealSeconds - th.time)}` : '🦝', 'bubble');
    if (pl.state === 'play' && Math.hypot(pl.pos.x - th.pos.x, pl.pos.z - th.pos.z) < CONFIG.thieves.catchDistance) { this.#caught(); return; }

    const inDome = this.lockLeft > 0 && Math.hypot(th.pos.x, th.pos.z) < CONFIG.lock.radius + 0.6;
    switch (th.state) {
      case 'in': {
        if (inDome) { th.state = 'blocked'; th.time = 0; this.ctx.labels.set('thief', th.pos.clone().setY(2.8), '🦝 Grrr! 😾', 'bubble'); break; }
        const slot = p.slots[th.target];
        if (slot?.kind !== 'animal') { th.state = 'out'; break; }          // o animal já não está lá
        const goal = th.wp < th.route.length ? th.route[th.wp] : this.ctx.hatchery.views[th.target]?.content?.position;
        if (!goal) { th.state = 'out'; break; }
        const d = this.#moveTo(goal, dt);
        if (th.wp < th.route.length) { if (d < 0.6) th.wp++; }
        else if (d < 1.2) { th.state = 'steal'; th.time = 0; }
        break;
      }
      case 'steal':
        if (th.time >= CONFIG.thieves.stealSeconds) {
          const a = this.ctx.hatchery.takeAnimal(th.target);
          if (a) {
            th.carried = a;
            const name = CONFIG.animals[a.id]?.name ?? a.id;
            bus.emit('toast', { text: `🦝 O ladrão agarrou o ${name}! Apanha-o antes que fuja!`, kind: 'bad' });
            this.ctx.audio.play('bad');
          }
          th.state = 'out';
          th.wp = th.route.length - 1;
        }
        break;
      case 'blocked':
        if (th.time > 2) th.state = 'out';
        break;
      case 'out': {
        const goal = th.wp >= 0 ? th.route[th.wp] : th.start;
        const d = this.#moveTo(goal, dt);
        if (th.wp >= 0) { if (d < 0.6) th.wp--; }
        else if (d < 0.8) {
          if (th.carried) {
            const name = CONFIG.animals[th.carried.id]?.name ?? th.carried.id;
            bus.emit('toast', { text: `😢 O ladrão fugiu com o ${name}…`, kind: 'bad' });
          }
          this.#remove();
        }
        break;
      }
    }
  }
}
