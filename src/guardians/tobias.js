// GUARDIÕES · Tobias, o gato siamês. Mecânica: furtividade (barra de sono).
// Correr perto dele enche a barra; andar devagar (Shift) não. Se acordar,
// persegue o jogador uns segundos dentro da zona, boceja e volta a dormir.
// Se lhe roubarem um ovo, acorda e persegue o ladrão pelo corredor até o apanhar
// ou o ladrão chegar à base. Se o ladrão largar o ovo, vai buscá-lo ao chão.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { Guardian } from './guardian.js';
import { buildAnimal } from '../animals/builder.js';
import { mat } from '../world/instancing.js';

export const TOBIAS = {
  hearRadius: 14,        // até onde ouve
  spotRadius: 18,        // a regressar, volta a perseguir o ladrão se o vir a esta distância
  noiseRate: 90,         // pontos de sono por segundo (ruído máximo, mesmo ao lado)
  decay: 6,              // a barra desce sozinha
  chaseSeconds: 6,       // acordado só com barulho: desiste ao fim deste tempo
  noiseChaseFactor: 0.8, // acordado só com barulho é mais lento do que a perseguir um ladrão
  // A velocidade de perseguição vem da zona (Guardian.chaseSpeed).
  returnSpeed: 9,
  catchDistance: 1.4,
  scale: 3.7,           // gigante: ~2x a altura do jogador
};

const RECIPE = {
  name: 'Tobias',
  model: { file: 'animals/tobias.glb', size: 1.3, yaw: 0 },   // siamês (créditos em assets/CREDITS.md)
  body: { shape: 'capsule', size: [0.55, 0.5, 0.9], color: '#f3e5c8' },
  head: { shape: 'sphere', size: [0.55, 0.5, 0.5], color: '#f3e5c8' },
  ears: { type: 'cat', color: '#4a3426' }, snout: { type: 'nose', color: '#2b1d14' },
  tail: { type: 'thin', color: '#4a3426' }, legs: 4, legColor: '#4a3426',
  eyeColor: '#2f80ed',
};

export class Tobias extends Guardian {
  sleepBar = 0;   // 0..100

  constructor(ctx, layout, bedPos) {
    super(ctx, layout, { name: 'Tobias', phrases: layout.cfg.phrases, radius: 0.9, headHeight: 5.3 });
    this.bed = bedPos.clone();
    const built = buildAnimal(RECIPE);
    this.built = built;
    // Máscara escura no focinho (siamês) — só na versão feita com primitivas
    if (!built.fromModel) {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat('#4a3426'));
      mask.scale.set(1.2, 0.9, 0.6);
      mask.position.set(0, -0.06, 0.2);
      built.head.add(mask);
    }
    built.group.scale.setScalar(TOBIAS.scale);
    this.group.add(built.group);
    // Manta
    const blanket = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 0.25, 20), mat('#b56576'));
    blanket.position.copy(bedPos).setY(0.12);
    blanket.receiveShadow = true;
    ctx.scene.add(blanket);
    this.reset();
  }

  reset() {
    this.pos.copy(this.bed);
    this.group.rotation.y = Math.PI; // de frente para a entrada da zona
    this.setState('sleep');
    this.sleepBar = 20;
  }

  status() {
    const labels = {
      sleep: '😴 Tobias está a dormir',
      waking: this.isThief() ? '😾 O Tobias viu-te a roubar!' : '😾 O Tobias acordou!',
      chase: this.isThief() ? '😾 O Tobias quer o ovo! Foge para a base!' : '😾 Foge! O Tobias acordou!',
      fetch: '😼 O Tobias vai buscar o ovo',
      confused: '❓ O Tobias perdeu-te',
      yawn: '🥱 O Tobias está a bocejar',
      return: '🥱 O Tobias vai dormir',
    };
    return {
      text: labels[this.state],
      bar: this.state === 'sleep' ? this.sleepBar / 100 : 1,
      hint: this.state === 'sleep' ? 'Anda devagar (Shift) perto dele!' : null,
    };
  }

  get busy() { return this.state !== 'sleep'; }

  /** Roubaram um ovo desta zona: acorda (mais devagar se a barra de sono estiver baixa). */
  onEggStolen() {
    if (this.state === 'chase' || this.state === 'waking') return;
    const g = CONFIG.game;
    this.wakeDelay = g.guardianWakeMax - (g.guardianWakeMax - g.guardianWakeMin) * (this.sleepBar / 100);
    this.setState('waking');
    this.say(this.randomPhrase(), 1.5);
    this.ctx.audio.play('meow');
  }

  /** Volta a perseguir o ladrão se o vir por perto (ex.: saiu da caixa). */
  #spotThief() {
    if (this.thiefReachable() && this.distToPlayer() < TOBIAS.spotRadius) {
      this.wakeDelay = 0.3;
      this.setState('waking');
      this.say('😾 Ah-ha!', 1.2, { speak: false });
      return true;
    }
    return false;
  }

  think(dt) {
    const pl = this.player;
    const d = this.distToPlayer();
    const att = this.difficulty.attention;

    switch (this.state) {
      case 'sleep': {
        if (this.sleepBar >= 100) {
          this.wakeDelay = 0.4;
          this.setState('waking');
          this.say(this.randomPhrase(), 1.5);
          this.ctx.audio.play('meow');
          break;
        }
        let gain = 0;
        if (this.playerAvailable() && d < TOBIAS.hearRadius && pl.noise >= 0.3) {
          gain = pl.noise * (1 - d / TOBIAS.hearRadius) * TOBIAS.noiseRate * att;
        }
        this.sleepBar = Math.max(0, Math.min(100, this.sleepBar + (gain - TOBIAS.decay) * dt));
        break;
      }
      case 'waking':
        this.faceTowards(pl.pos, dt);
        if (this.stateTime > (this.wakeDelay ?? 0.4)) {
          this.chasingThief = this.isThief();
          this.setState('chase');
        }
        break;
      case 'chase': {
        // O ladrão largou o ovo: vai buscá-lo
        const loose = this.ctx.nests.looseFrom(this.layout.index);
        if (this.chasingThief && !this.isThief() && loose) {
          this.fetchTarget = loose;
          this.setState('fetch');
          this.say('😼 O meu ovo!', 1.5, { speak: false });
          break;
        }
        if (this.isThief()) this.chasingThief = true;
        const canChase = this.chasingThief ? this.thiefReachable() : this.playerAvailable();
        if (!canChase) {
          const safe = this.chasingThief && pl.state === 'play' && !pl.hidden && this.ctx.base.contains(pl.pos, 0.5);
          this.setState('confused');
          this.say(safe ? '😾 Grrr… escapaste!' : '❓', 1.6, { speak: false });
          break;
        }
        const speed = this.chaseSpeed * (this.chasingThief ? 1 : TOBIAS.noiseChaseFactor);
        this.travelTowards(pl.pos, speed, dt);
        if (this.distToPlayer() < TOBIAS.catchDistance) { this.catchPlayer(); break; }
        if (!this.chasingThief && this.stateTime > TOBIAS.chaseSeconds) this.setState('yawn');
        break;
      }
      case 'fetch': {
        const item = this.fetchTarget;
        if (!item || !this.ctx.nests.loose.includes(item)) {
          // O jogador voltou a apanhar o ovo (ou o ovo já voltou sozinho ao ninho)
          if (this.isThief()) { this.chasingThief = true; this.setState('chase'); }
          else this.setState('return');
          break;
        }
        const left = this.travelTowards(item.mesh.position, this.chaseSpeed, dt);
        if (left < 1.3) {
          this.ctx.nests.returnLoose(item);
          this.ctx.audio.play('meow');
          this.say('😼 Este é meu!', 1.6, { speak: false });
          this.setState('return');
        }
        break;
      }
      case 'confused':
        if (this.stateTime > 1.5) this.setState('yawn');
        break;
      case 'yawn':
        if (this.#spotThief()) break;
        if (!this.yawned) { this.say('🥱 Aaaauuu…', 1.8, { speak: false }); this.yawned = true; }
        if (this.stateTime > 2) { this.yawned = false; this.setState('return'); }
        break;
      case 'return': {
        if (this.stateTime > 1 && this.#spotThief()) break;
        const left = this.travelTowards(this.bed, TOBIAS.returnSpeed, dt);
        if (left < 0.3 || this.homeStuck(left, dt)) { this.reset(); this.sleepBar = 30; }
        break;
      }
    }
  }

  update(dt, active) {
    super.update(dt, active);
    this.idleLabel = this.state === 'sleep' ? (Math.floor(this.stateTime * 1.5) % 3 === 0 ? 'Z' : Math.floor(this.stateTime * 1.5) % 3 === 1 ? 'Zz' : 'Zzz') : null;

    // Pose: enrolado a dormir vs. de pé
    const { rig, head, eyes } = this.built;
    const asleep = this.state === 'sleep';
    const t = this.stateTime;
    if (this.built.fromModel) {
      // Modelo: deita-se de lado para dormir
      rig.rotation.z += ((asleep ? 1.4 : 0) - rig.rotation.z) * Math.min(1, dt * 5);
    } else {
      rig.scale.y += ((asleep ? 0.7 : 1) - rig.scale.y) * Math.min(1, dt * 6);
    }
    head.rotation.x = asleep ? 0.5 : 0;
    for (const e of eyes) e.scale.y = asleep ? 0.12 : (this.state === 'yawn' ? 0.4 : 1);
    if (asleep) rig.position.y = (this.built.fromModel ? 0.12 : 0) + Math.sin(t * 2) * 0.02;       // respira
    else if (this.state === 'chase' || this.state === 'fetch') rig.position.y = Math.abs(Math.sin(t * 14)) * 0.12;
    else rig.position.y = 0;
  }
}
