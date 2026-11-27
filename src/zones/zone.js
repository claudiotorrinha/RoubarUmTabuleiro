// ZONAS · classe base. Cada zona monta o seu cenário, ninhos e guardião,
// e só "pensa" quando o jogador está perto (DT-09).

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { mat } from '../world/instancing.js';
import { Nest } from '../eggs/nests.js';
import { bus } from '../core/events.js';

export class Zone {
  guardian = null;
  nests = [];

  constructor(ctx, layout) {
    this.ctx = ctx;
    this.layout = layout;
    this.index = layout.index;
    this.cfg = layout.cfg;
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    bus.on('egg:picked', ({ nest }) => { if (nest.zone === this.index) this.guardian?.onEggStolen(nest); });
  }

  /**
   * Caixa sólida em coordenadas locais da zona: centro (u, v), tamanho du (ao longo
   * de u, da entrada para o fundo) x dv (de lado a lado) x h. Devolve o mesh.
   */
  solid(u, v, du, dv, h, color, { y = 0, blockCamera = false, collide = true } = {}) {
    const p = this.layout.toWorld(u, v);
    const w = dv, d = du;   // u → Z do mundo, v → X do mundo (ver ZoneLayout.toWorld)
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(p.x, y + h / 2, p.z);
    m.castShadow = true;
    m.receiveShadow = true;
    this.group.add(m);
    if (collide) this.ctx.colliders.addCentered(p.x, p.z, w, d, y + h, { bottom: y });
    if (blockCamera) this.ctx.colliders.cameraBlockers.push(m);
    return m;
  }

  /** Mesh decorativo numa posição local. */
  place(mesh, u, v, y = 0) {
    const p = this.layout.toWorld(u, v, y);
    mesh.position.copy(p);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  addNest(u, v, luck = 1, y = 0) {
    const nest = this.ctx.nests.add(new Nest(this.ctx, this.index, this.layout.toWorld(u, v, y), luck));
    this.nests.push(nest);
    return nest;
  }

  /**
   * Mancha no chão (coordenadas locais, centro u,v e tamanho du x dv). Quando o
   * jogador pisa, chama onStep(player) (com intervalo `cooldown`). Devolve o mesh.
   */
  addPatch(u, v, du, dv, color, onStep, { cooldown = 1.2, y = 0.045, opacity = 1 } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(dv, du),
      opacity < 1 ? new THREE.MeshStandardMaterial({ color, transparent: true, opacity }) : mat(color));
    m.rotation.x = -Math.PI / 2;
    const p = this.layout.toWorld(u, v, y);
    m.position.copy(p);
    m.receiveShadow = true;
    this.group.add(m);
    (this.patches ??= []).push({ x: p.x, z: p.z, hx: dv / 2, hz: du / 2, onStep, cooldown, timer: 0, mesh: m });
    return m;
  }

  /**
   * Objeto que rola entre dois pontos locais a e b (como os novelos do Tobias):
   * empurra e atordoa o jogador.
   */
  addRoller(mesh, a, b, speed, { radius = 0.7, toast = 'Ups! 💫', phase = 0 } = {}) {
    mesh.castShadow = true;
    mesh.position.copy(this.layout.toWorld(a[0], a[1], radius));   // começa no sítio certo (não na origem do mapa)
    this.group.add(mesh);
    (this.rollers ??= []).push({ mesh, a, b, speed, radius, toast, phase, cooldown: 0 });
  }

  #updatePatches(dt) {
    const pl = this.ctx.player;
    for (const p of this.patches ?? []) {
      p.timer -= dt;
      if (p.timer > 0 || pl.state !== 'play' || pl.hidden || pl.pos.y > 0.3) continue;
      if (Math.abs(pl.pos.x - p.x) < p.hx && Math.abs(pl.pos.z - p.z) < p.hz) {
        p.timer = p.cooldown;
        p.onStep(pl);
      }
    }
  }

  #updateRollers(dt, t) {
    const pl = this.ctx.player;
    for (const r of this.rollers ?? []) {
      const k = (Math.sin(t * r.speed * 2 + r.phase) + 1) / 2;
      const p = this.layout.toWorld(r.a[0] + (r.b[0] - r.a[0]) * k, r.a[1] + (r.b[1] - r.a[1]) * k, r.radius);
      const moved = p.distanceTo(r.mesh.position);
      r.mesh.position.copy(p);
      r.mesh.rotation.x += moved / r.radius;
      r.cooldown -= dt;
      if (pl.state !== 'play' || pl.hidden || r.cooldown > 0 || pl.pos.y > r.radius * 1.6) continue;
      const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d < r.radius + 0.45) {
        r.cooldown = 1.5;
        const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0;
        pl.pos.x += nx * 2;
        pl.pos.z += nz * 2;
        this.ctx.colliders.resolve(pl.pos, 0.45);
        pl.stun = 0.7;
        pl.noise = 1.5;
        this.ctx.audio.play('bad');
        bus.emit('toast', { text: r.toast, kind: 'bad' });
      }
    }
  }

  isActive() {
    const p = this.ctx.player.pos;
    return Math.hypot(p.x - this.layout.cx, p.z - this.layout.cz) < CONFIG.game.guardianActiveDistance;
  }

  update(dt, t) {
    // Desempenho: não desenhar o recheio de zonas longe do jogador (o invólucro do mapa fica)
    const far = Math.abs(this.ctx.player.pos.z - this.layout.cz) > CONFIG.game.zoneDrawDistance;
    if (this.group.visible === far) this.group.visible = !far;
    const noGuardians = !!this.ctx.events?.guardiansOff;   // Intervalo da Novela
    if (this.guardian && !noGuardians) {
      if (this.guardian.group.visible === far && !this.guardian.busy) this.guardian.group.visible = !far;
      if (this.guardian.busy) this.guardian.group.visible = true;
    }
    const active = this.isActive();
    if (!noGuardians) this.guardian?.update(dt, active || !!this.guardian?.busy);
    if (active) {
      if (noGuardians) { this.#updatePatches(dt); this.#updateRollers(dt, t); return; }   // sem partidas nem espantalhos
      this.#updatePatches(dt);
      this.#updateRollers(dt, t);
      this.updateHazards?.(dt, t);
    }
  }

  /** Estado do guardião para o HUD (só quando o jogador está dentro da zona). */
  status() { return this.guardian?.status() ?? null; }
}

/** Zonas das fases seguintes: só o troço do corredor (placa + "Em breve"). */
export class PlaceholderZone extends Zone {}
