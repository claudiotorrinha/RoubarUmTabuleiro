// PISCINA · piscina 3D ao lado da base. Sem minijogo: basta entrar na água
// (a andar) para nadar e ganhar velocidade automaticamente. A loja melhora
// a piscina (níveis) e vende equipamento; tudo multiplica o ganho.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { mat, box } from '../world/instancing.js';

const P = CONFIG.pool;
const CENTER = new THREE.Vector3(-33, 0, 0);
const HALF_LEN = 6.5, HALF_W = 4;      // piscina pequena: 13 x 8 m

export function equipmentMult(profile) {
  return P.shop.filter((i) => profile.pool.equipment.includes(i.id)).reduce((m, i) => m * i.mult, 1);
}

export function levelMult(profile) {
  return 1 + (profile.pool.level ?? 0) * P.levels.levelBonus;
}

export function levelPrice(profile) {
  const lvl = profile.pool.level ?? 0;
  return P.levels.prices?.[lvl] ?? Math.round(P.levels.priceBase * Math.pow(P.levels.priceGrowth, lvl));
}

/** Velocidade (⚡) ganha por segundo dentro de água. */
export function gainPerSecond(profile) {
  return P.gainPerSecond * (1 + profile.speed * P.gainPerSpeed) * levelMult(profile) * equipmentMult(profile);
}

export class Pool {
  active = false;     // o jogador está dentro de água

  constructor(ctx) {
    this.ctx = ctx;
    this.#build();
    this.#buildUI();
  }

  #build() {
    const g = new THREE.Group();
    this.ctx.scene.add(g);
    g.add(box(HALF_LEN * 2 + 6, 0.3, HALF_W * 2 + 6, '#e0e7ef', CENTER.x, 0, CENTER.z));
    const water = new THREE.Mesh(new THREE.BoxGeometry(HALF_LEN * 2, 0.2, HALF_W * 2),
      new THREE.MeshStandardMaterial({ color: '#3fa7d6', transparent: true, opacity: 0.8, roughness: 0.1, metalness: 0.1 }));
    water.position.set(CENTER.x, 0.3, CENTER.z);
    g.add(water);
    this.water = water;
    for (const z of [-1.4, 1.4]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, HALF_LEN * 2, 6), mat(z > 0 ? '#ffd166' : '#ef476f'));
      rope.rotation.z = Math.PI / 2;
      rope.position.set(CENTER.x, 0.42, z);
      g.add(rope);
    }
    // Com um ovo nas mãos não se entra na água
    this.ctx.colliders.addCentered(CENTER.x, CENTER.z, HALF_LEN * 2, HALF_W * 2, 1.2,
      { noStand: true, tag: 'pool', enabled: () => !!this.ctx.player.carrying });
    this.#buildLifeguard(g, CENTER.x + HALF_LEN + 2.5, HALF_W + 2.5);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), mat('#e9d8a6'));
    path.rotation.x = -Math.PI / 2;
    path.position.set(-24, 0.025, 0);
    g.add(path);
  }

  #buildUI() {
    const el = document.createElement('div');
    el.className = 'pool-ui hidden';
    el.innerHTML = `<div class="stats"><span class="title">🏊 A nadar!</span><span class="gain"></span><span class="mult"></span></div>
      <div class="hint">Fica na água para ganhares velocidade · melhora a piscina na loja 🏊</div>`;
    document.getElementById('ui').appendChild(el);
    this.ui = { root: el, gain: el.querySelector('.gain'), mult: el.querySelector('.mult') };
  }

  inWater(pos, margin = 0) {
    return Math.abs(pos.x - CENTER.x) < HALF_LEN - margin && Math.abs(pos.z - CENTER.z) < HALF_W - margin;
  }

  enter() {
    const pl = this.ctx.player;
    this.active = true;
    pl.swimming = true;
    this.lastWhole = Math.floor(this.ctx.profile.speed);
    this.ctx.audio.play('splash');
    this.ui.root.classList.remove('hidden');
    bus.emit('pool:enter');
  }

  exit() {
    const pl = this.ctx.player;
    this.active = false;
    pl.swimming = false;
    pl.person.body.rotation.x = 0;
    pl.person.body.position.y = 0;
    this.ui.root.classList.add('hidden');
    bus.emit('pool:exit');
  }

  /** Chamado depois de player.update (para a pose de natação ganhar à de andar). */
  /** Cadeira de nadador-salvador com guarda-sol e boias (em vez de placa). */
  #buildLifeguard(g, x, z) {
    const W = '#ffffff', R = '#e63946';
    for (const [dx, dz] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) g.add(box(0.12, 2.2, 0.12, W, x + dx, 0, z + dz));
    for (const y of [0.7, 1.4]) g.add(box(1.3, 0.08, 0.08, R, x, y, z + 0.5));      // degraus
    g.add(box(1.4, 0.12, 1.2, R, x, 2.2, z));                                           // assento
    g.add(box(1.4, 1.0, 0.12, W, x, 2.3, z - 0.55));                                    // encosto
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), mat('#dddddd'));
    pole.position.set(x + 0.55, 3.4, z - 0.4);
    g.add(pole);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 8, 1, true), new THREE.MeshLambertMaterial({ color: '#ffbe0b', side: THREE.DoubleSide }));
    umbrella.position.set(x + 0.55, 4.6, z - 0.4);
    umbrella.castShadow = true;
    g.add(umbrella);
    // Boias penduradas e uma no chão
    for (const [bx, by, bz, rx] of [[x - 0.75, 1.6, z, Math.PI / 2], [x + 0.75, 1.6, z, Math.PI / 2], [x - 1.6, 0.12, z + 1.2, 0]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.12, 8, 18), mat('#ff6b35'));
      ring.position.set(bx, by, bz);
      ring.rotation.set(rx === 0 ? Math.PI / 2 : 0, rx ? Math.PI / 2 : 0, 0);
      ring.castShadow = true;
      g.add(ring);
    }
    this.ctx.colliders.addCentered(x, z, 1.4, 1.2, 2.4, { tag: 'pool' });
  }

  update(dt, t) {
    const pp = this.ctx.player.pos;
    if (this.ctx.profile && !this.active && Math.hypot(pp.x - CENTER.x, pp.z - CENTER.z) < HALF_LEN + 6) {
      this.ctx.labels.set('poolName', new THREE.Vector3(CENTER.x, 3, CENTER.z), '🏊 Piscina · entra na água!', 'label3d station-name');
    } else this.ctx.labels.remove('poolName');
    const pl = this.ctx.player, p = this.ctx.profile;
    const canSwim = pl.state === 'play' && !pl.carrying;
    if (!this.active && canSwim && this.inWater(pl.pos, 0.4)) this.enter();
    else if (this.active && (!canSwim || !this.inWater(pl.pos, -0.3))) this.exit();
    if (!this.active) return;

    const gain = gainPerSecond(p);
    p.speed += gain * dt;
    p.pool.swimSeconds += dt;
    const whole = Math.floor(p.speed);
    if (whole > this.lastWhole) {
      this.lastWhole = whole;
      this.ctx.labels.set('pool:gain', pl.pos.clone().setY(2.2), '+1 ⚡', 'label3d income');
      this.gainLabelTime = 0.9;
      this.ctx.audio.play('good');
    }
    if (this.gainLabelTime > 0) {
      this.gainLabelTime -= dt;
      this.ctx.labels.set('pool:gain', pl.pos.clone().setY(2.2 + (0.9 - this.gainLabelTime)), '+1 ⚡', 'label3d income');
      if (this.gainLabelTime <= 0) this.ctx.labels.remove('pool:gain');
    }

    // Pose de natação: deitado, com braçadas
    const parts = pl.person.parts, body = pl.person.body;
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.15 + Math.sin(t * 3) * 0.04;
    const a = t * (pl.moving ? 6 : 2.5);
    parts.armL.rotation.x = a;
    parts.armR.rotation.x = a + Math.PI;
    parts.legL.rotation.x = Math.sin(t * 10) * 0.4;
    parts.legR.rotation.x = -Math.sin(t * 10) * 0.4;

    this.ui.gain.textContent = `+${gain.toFixed(2).replace('.', ',')} ⚡/s`;
    this.ui.mult.textContent = `x${(levelMult(p) * equipmentMult(p)).toFixed(2).replace('.', ',')}`;
  }
}
