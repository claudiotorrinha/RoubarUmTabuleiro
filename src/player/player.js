// JOGADOR · movimento, salto, furtividade, carregar ovo, esconder, atordoado.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { buildPerson, animateWalk } from './avatar.js';
import { boostMult } from '../state/boosts.js';

const tmp = new THREE.Vector3();

export class Player {
  state = 'play';        // 'play' | 'caught' | 'frozen'
  swimming = false;      // dentro de água na piscina (ver Pool)
  velY = 0;
  onGround = true;
  walkPhase = 0;
  noise = 0;             // 0 parado · ~0.3 furtivo · 1 a correr · picos ao saltar/aterrar
  moving = false;
  stealth = false;
  carrying = null;       // { egg, mesh, nest }
  hidden = null;         // caixa onde está escondido
  stun = 0;
  modifiers = [];        // [{ mult, time }] efeitos temporários de velocidade

  constructor(ctx) {
    this.ctx = ctx;
    this.person = buildPerson({ skin: CONFIG.avatar.skin, pants: CONFIG.avatar.pants, shirt: '#457b9d', hair: 'curto', hairColor: '#2b1d14' });
    this.group = this.person.group;
    this.pos = this.group.position;
    ctx.scene.add(this.group);
    this.carryAnchor = new THREE.Group();
    this.carryAnchor.position.set(0, 2.45, 0);
    this.group.add(this.carryAnchor);
  }

  applyAvatar(avatar) {
    this.person.setLook({
      shirt: avatar.shirt, hair: avatar.tempHaircut?.style ?? avatar.hair,
      hairColor: avatar.hairColor, hat: avatar.hat, glasses: avatar.glasses ?? null, collar: avatar.collar ?? null,
    });
  }

  /** Velocidade de andar em m/s, com ovo, furtividade e efeitos. */
  get walkSpeed() {
    const g = CONFIG.game;
    const p = this.ctx.profile;
    let v = (g.walkBase + Math.sqrt(Math.max(0, p.speed)) * g.walkPerSqrtSpeed) * boostMult(p, 'speed');   // poção de velocidade
    if (this.carrying) {
      const e = this.carrying.egg;
      v *= CONFIG.sizes[e.size].carrySlow * CONFIG.rarities[e.rarity].carrySlow;
    }
    for (const m of this.modifiers) v *= m.mult;
    if (this.stealth) v *= g.stealthFactor;
    if (this.swimming) v *= CONFIG.pool.swimSpeedFactor;
    return v;
  }

  teleport(p, facing = null) {
    this.pos.copy(p);
    this.velY = 0;
    if (facing != null) this.group.rotation.y = facing;
  }

  addModifier(mult, time) { this.modifiers.push({ mult, time }); }

  /** Escorrega na direção para onde está virado: `dist` metros em `time` segundos, sem controlo. */
  slip(dist = 3, time = 0.6) {
    const yaw = this.group.rotation.y;
    this.slide = { vx: Math.sin(yaw) * dist / time, vz: Math.cos(yaw) * dist / time, time };
    this.stun = Math.max(this.stun, time);
  }

  update(dt, input, camYaw) {
    for (const m of this.modifiers) m.time -= dt;
    this.modifiers = this.modifiers.filter((m) => m.time > 0);
    this.noise = Math.max(0, this.noise - dt * 4);

    if (this.state === 'caught') {
      // Animação engraçada: rodopia e dá um pulinho.
      this.group.rotation.y += dt * 14;
      return;
    }
    if (this.state !== 'play') return;

    if (this.hidden) {
      this.moving = false;
      animateWalk(this.person.parts, 0, 0);
      return;
    }

    // Direção a partir do teclado, relativa à câmara.
    let f = 0, r = 0;
    if (input.isDown('KeyW', 'ArrowUp')) f += 1;
    if (input.isDown('KeyS', 'ArrowDown')) f -= 1;
    if (input.isDown('KeyD', 'ArrowRight')) r += 1;
    if (input.isDown('KeyA', 'ArrowLeft')) r -= 1;
    this.stealth = input.isDown('ShiftLeft', 'ShiftRight');

    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
    let mx = fwdX * f + rightX * r, mz = fwdZ * f + rightZ * r;
    const len = Math.hypot(mx, mz);
    this.moving = len > 0.01 && this.stun <= 0;

    if (this.stun > 0) this.stun -= dt;
    // Escorregar (farinha, jornais…): desliza sem controlo durante slide.time
    if (this.slide?.time > 0) {
      this.slide.time -= dt;
      this.pos.x += this.slide.vx * dt;
      this.pos.z += this.slide.vz * dt;
      this.group.rotation.y += dt * 8;
    }
    if (this.moving) {
      mx /= len; mz /= len;
      const v = this.walkSpeed;
      this.pos.x += mx * v * dt;
      this.pos.z += mz * v * dt;
      const target = Math.atan2(mx, mz);
      let diff = target - this.group.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.group.rotation.y += diff * Math.min(1, dt * 14);
      this.walkPhase += dt * v * 1.6;
      this.noise = Math.max(this.noise, this.stealth ? 0.25 : 1);
    }

    // Salto e gravidade
    const g = CONFIG.game;
    if (input.wasPressed('Space') && this.onGround && this.stun <= 0) {
      this.velY = g.jumpVelocity;
      this.onGround = false;
      this.noise = Math.max(this.noise, 1.5);
      this.ctx.audio.play('jump');
    }
    this.velY -= g.gravity * dt;
    this.pos.y += this.velY * dt;

    const cols = this.ctx.colliders;
    cols.resolve(this.pos, g.playerRadius);
    const ground = cols.groundHeight(this.pos.x, this.pos.z, g.playerRadius, this.pos.y);
    if (this.pos.y <= ground) {
      if (!this.onGround && this.velY < -6) this.noise = Math.max(this.noise, 1.5);
      this.pos.y = ground;
      this.velY = 0;
      this.onGround = true;
    } else if (this.pos.y > ground + 0.05) {
      this.onGround = false;
    }

    animateWalk(this.person.parts, this.walkPhase, this.moving ? (this.stealth ? 0.4 : 1) : 0);
    if (this.carrying) {
      // Braços para cima a segurar o ovo
      this.person.parts.armL.rotation.x = this.person.parts.armR.rotation.x = -2.8;
    }
  }

  // ── Ovo ───────────────────────────────────────────
  pickUp(egg, mesh, nest) {
    this.carrying = { egg, mesh, nest };
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    this.carryAnchor.add(mesh);
  }

  releaseEgg() {
    const c = this.carrying;
    if (!c) return null;
    this.carryAnchor.remove(c.mesh);
    this.carrying = null;
    return c;
  }

  // ── Esconder ──────────────────────────────────────
  hide(spot) {
    this.hidden = spot;
    this.lastVisiblePos = this.pos.clone();
    this.group.visible = false;
    this.pos.copy(spot.pos).setY(0);
  }

  unhide() {
    if (!this.hidden) return;
    const spot = this.hidden;
    this.hidden = null;
    this.group.visible = true;
    tmp.copy(spot.exit ?? this.lastVisiblePos);
    this.pos.copy(tmp);
  }

  get worldHead() { return tmp.copy(this.pos).setY(this.pos.y + 2.2); }
}
