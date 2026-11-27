// OVOS/ANIMAIS · ninhos nas zonas e o "Reset dos Ovos!" periódico.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { rollEgg, buildEggMesh, eggLabel } from './eggs.js';
import { mat } from '../world/instancing.js';
import { boostMult } from '../state/boosts.js';

const nestGeo = new THREE.TorusGeometry(0.75, 0.25, 8, 16);

export class Nest {
  egg = null;          // ovo pousado no ninho
  away = null;         // ovo que o jogador levou (volta se for apanhado)
  refill = 0;

  constructor(ctx, zone, pos, luck = 1) {
    this.ctx = ctx;
    this.zone = zone;
    this.pos = pos.clone();
    this.luck = luck;
    this.id = `nest:${zone}:${pos.x.toFixed(1)}:${pos.z.toFixed(1)}`;
    const straw = new THREE.Mesh(nestGeo, mat(luck > 1.4 ? '#d4a017' : '#c9a227'));
    straw.rotation.x = Math.PI / 2;
    straw.position.copy(pos).setY(pos.y + 0.2);
    straw.receiveShadow = true;
    straw.castShadow = true;
    ctx.scene.add(straw);
    this.straw = straw;
    this.setEgg(rollEgg(zone, luck));

    ctx.interactions.add({
      id: this.id, pos: this.pos, radius: 2.2,
      label: () => (this.egg && !ctx.player.carrying && ctx.player.state === 'play' && !ctx.player.hidden ? `Apanhar ovo (${eggLabel(this.egg)})` : null),
      action: () => this.take(),
    });
  }

  setEgg(egg) {
    if (this.mesh) this.ctx.scene.remove(this.mesh);
    this.egg = egg;
    this.mesh = egg ? buildEggMesh(egg) : null;
    if (this.mesh) {
      this.mesh.position.copy(this.pos).setY(this.pos.y + 0.55 * CONFIG.sizes[egg.size].scale);
      this.ctx.scene.add(this.mesh);
    }
  }

  take() {
    if (!this.egg) return;
    const egg = this.egg, mesh = this.mesh;
    this.egg = null;
    this.mesh = null;
    this.away = egg;
    this.ctx.player.pickUp(egg, mesh, this);
    this.ctx.audio.play('pickup');
    bus.emit('egg:picked', { egg, nest: this });
  }

  /** O jogador foi apanhado: o ovo volta ao ninho. */
  returnEgg(egg, mesh) {
    this.away = null;
    if (mesh) this.ctx.scene.remove(mesh);
    this.setEgg(egg);
  }

  /** O ovo chegou à base: o ninho volta a encher passado algum tempo. */
  delivered() {
    this.away = null;
    this.refill = CONFIG.game.nestRefillSeconds;
  }

  reroll() {
    if (this.away) return;
    this.setEgg(rollEgg(this.zone, this.luck * boostMult(this.ctx.profile, 'luck')));
    this.refill = 0;
  }

  update(dt, t) {
    // Desempenho: ninhos longe do jogador não são desenhados
    const far = Math.abs(this.ctx.player.pos.z - this.pos.z) > CONFIG.game.zoneDrawDistance;
    if (this.straw.visible === far) { this.straw.visible = !far; if (this.mesh) this.mesh.visible = !far; }
    if (far) {
      if (!this.egg && !this.away) { this.refill -= dt; if (this.refill <= 0) this.setEgg(rollEgg(this.zone, this.luck * boostMult(this.ctx.profile, 'luck'))); }
      return;
    }
    if (this.mesh && !this.mesh.visible) this.mesh.visible = true;
    if (!this.egg && !this.away) {
      this.refill -= dt;
      if (this.refill <= 0) this.setEgg(rollEgg(this.zone, this.luck * boostMult(this.ctx.profile, 'luck')));
    }
    if (this.mesh) {
      this.mesh.rotation.y += dt * 0.6;
      const halo = this.mesh.userData.halo;
      if (halo) halo.material.opacity = 0.2 + Math.sin(t * 4) * 0.1;
    }
  }
}

export class NestManager {
  nests = [];

  constructor(ctx) {
    this.ctx = ctx;
    this.resetIn = CONFIG.game.eggResetMinutes * 60;
    this.warned = false;
  }

  loose = [];          // ovos largados no chão (tecla E): voltam ao ninho passado algum tempo

  add(nest) { this.nests.push(nest); return nest; }

  /** Larga o ovo que o jogador carrega na posição indicada; volta ao ninho ao fim de `seconds`. */
  drop(carry, pos, seconds = CONFIG.game.droppedEggSeconds) {
    const { egg, mesh, nest } = carry;
    mesh.position.copy(pos).setY(0.5 * CONFIG.sizes[egg.size].scale);
    this.ctx.scene.add(mesh);
    const item = { egg, mesh, nest, time: seconds, id: `loose:${egg.uid}` };
    this.loose.push(item);
    this.ctx.interactions.add({
      id: item.id, pos: mesh.position, radius: 2,
      label: () => (!this.ctx.player.carrying && this.ctx.player.state === 'play' ? `Apanhar ovo (${eggLabel(egg)})` : null),
      action: () => {
        this.#removeLoose(item);
        this.ctx.player.pickUp(egg, mesh, nest);
        this.ctx.audio.play('pickup');
        bus.emit('egg:picked', { egg, nest });
      },
    });
  }

  /** Ovo largado que veio desta zona (o guardião vai buscá-lo). */
  looseFrom(zoneIndex) {
    return this.loose.find((l) => l.nest.zone === zoneIndex) ?? null;
  }

  /** O guardião devolveu o ovo largado ao ninho. */
  returnLoose(item) {
    this.#removeLoose(item);
    item.nest.returnEgg(item.egg, null);
  }

  #removeLoose(item) {
    this.loose = this.loose.filter((l) => l !== item);
    this.ctx.interactions.remove(item.id);
    this.ctx.labels.remove(item.id);
    this.ctx.scene.remove(item.mesh);
  }

  resetAll() {
    for (const n of this.nests) n.reroll();
    this.resetIn = CONFIG.game.eggResetMinutes * 60;
    this.warned = false;
    bus.emit('eggs:reset');
  }

  update(dt, t) {
    for (const n of this.nests) n.update(dt, t);
    for (const l of [...this.loose]) {
      l.time -= dt;
      if (l.time <= 0) {
        this.#removeLoose(l);
        l.nest.returnEgg(l.egg, null);
        continue;
      }
      // Contagem por cima do ovo no chão (quanto tempo falta para voltar ao ninho)
      l.mesh.rotation.y += dt * 1.5;
      this.ctx.labels.set(l.id, l.mesh.position.clone().setY(l.mesh.position.y + 1.1), `🥚 ${Math.ceil(l.time)} s`, 'label3d');
    }
    this.resetIn -= dt;
    if (!this.warned && this.resetIn <= CONFIG.game.eggResetWarningSeconds) {
      this.warned = true;
      bus.emit('eggs:resetWarning', { seconds: CONFIG.game.eggResetWarningSeconds });
    }
    if (this.resetIn <= 0) this.resetAll();
  }
}
