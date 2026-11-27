// MUNDO · a base do jogador: cercado com vedação (os ovos ficam onde o jogador
// os pousa e os animais passeiam lá dentro) e os postos (fusão, cadeado, loja, altar) — ver world/stations.js.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { instanced, mat, box } from './instancing.js';
import { buildEggMesh } from '../eggs/eggs.js';
import { buildShop, buildAltar, buildLock, buildPortal } from './stations.js';
import { rebirthCheck } from '../state/rebirth.js';
import { rand } from '../core/rng.js';

export const SPAWN = new THREE.Vector3(0, 0, 14);
const STATION_NAME_DISTANCE = 7;

/** Cercado dentro da base (retângulo em XZ) com o portão virado para o corredor (+Z). */
export const PEN = { minX: -11, maxX: 11, minZ: -18, maxZ: 5, gateHalf: 2.5 };

export class Base {
  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    this.half = CONFIG.mapLayout.baseHalf;
    this.stations = {
      fusion: { pos: new THREE.Vector3(-15, 0, -15), icon: '⚗️', name: 'Máquina de Fusão', active: true },
      lock:   { pos: new THREE.Vector3(15, 0, -15), icon: '🔒', name: 'Cadeado', active: true },
      shop:   { pos: new THREE.Vector3(15, 0, 0), icon: '🛒', name: 'Loja', active: true },
      altar:  { pos: new THREE.Vector3(-15, 0, 0), icon: '✨', name: 'Altar de Rebirth', active: true },
      portal: { pos: new THREE.Vector3(15, 0, 14), icon: '🌀', name: 'Portal', active: true },
    };
    this.#build();
  }

  get penCenter() { return new THREE.Vector3((PEN.minX + PEN.maxX) / 2, 0, (PEN.minZ + PEN.maxZ) / 2); }

  penContains(pos, margin = 0) {
    return pos.x > PEN.minX - margin && pos.x < PEN.maxX + margin && pos.z > PEN.minZ - margin && pos.z < PEN.maxZ + margin;
  }

  /** Ponto ao acaso dentro do cercado (para os animais passearem). */
  randomPenPoint(margin = 1.5) {
    return new THREE.Vector3(rand(PEN.minX + margin, PEN.maxX - margin), 0, rand(PEN.minZ + margin, PEN.maxZ - margin));
  }

  /** Puxa um ponto para dentro do cercado. */
  clampToPen(pos, margin = 1) {
    pos.x = Math.min(PEN.maxX - margin, Math.max(PEN.minX + margin, pos.x));
    pos.z = Math.min(PEN.maxZ - margin, Math.max(PEN.minZ + margin, pos.z));
    return pos;
  }

  contains(pos, margin = 0) {
    return Math.abs(pos.x) < this.half + margin && Math.abs(pos.z) < this.half + margin;
  }

  #build() {
    const g = this.group, h = this.half;
    const colliders = this.ctx.colliders;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(h * 2, h * 2), mat('#a7d98b'));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    floor.receiveShadow = true;
    g.add(floor);

    // Vedação com aberturas para a estrada (+Z) e para a piscina (-X)
    const posts = [];
    for (let s = -h; s <= h; s += 2) {
      if (Math.abs(s) > 6) posts.push([s, h]);       // frente (abertura para a estrada)
      posts.push([s, -h]);                            // trás
      posts.push([h, s]);                             // direita
      if (Math.abs(s) > 6) posts.push([-h, s]);       // esquerda (abertura para a piscina)
    }
    g.add(instanced(new THREE.BoxGeometry(0.3, 1.2, 0.3), mat('#ffffff'), posts.length, (i, d) => {
      d.position.set(posts[i][0], 0.6, posts[i][1]);
    }));
    const rails = [
      [0, h, h * 2, 0.15, 'z', true], [0, -h, h * 2, 0.15, 'z'],
      [h, 0, 0.15, h * 2, 'x'], [-h, 0, 0.15, h * 2, 'x', true],
    ];
    for (const [x, z, w, d, , gap] of rails) {
      if (gap) {
        const seg = h - 6;
        const isFront = d < 1;
        for (const s of [-1, 1]) {
          const cx = isFront ? s * (6 + seg / 2) : x;
          const cz = isFront ? z : s * (6 + seg / 2);
          const ww = isFront ? seg : w, dd = isFront ? d : seg;
          g.add(box(ww, 0.15, dd, '#ffffff', cx, 0.8, cz));
          colliders.addCentered(cx, cz, Math.max(ww, 0.4), Math.max(dd, 0.4), 1.2, { tag: 'fence' });
        }
      } else {
        g.add(box(w, 0.15, d, '#ffffff', x, 0.8, z));
        colliders.addCentered(x, z, Math.max(w, 0.4), Math.max(d, 0.4), 1.2, { tag: 'fence' });
      }
    }

    // Entrada da base: dois mastros com bandeiras na cor da camisola do jogador
    this.flags = [];
    for (const sx of [-1, 1]) {
      const x = sx * 7.2, z = h + 0.6;
      g.add(box(0.7, 0.5, 0.7, '#d9d9d9', x, 0, z));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 8), mat('#eeeeee'));
      pole.position.set(x, 3.5, z);
      pole.castShadow = true;
      g.add(pole);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat('#ffd60a'));
      knob.position.set(x, 6.55, z);
      g.add(knob);
      const flag = new THREE.Group();
      flag.position.set(x, 5.6, z);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 0.04), new THREE.MeshLambertMaterial({ color: '#457b9d' }));
      cloth.position.x = -sx * 0.98;
      cloth.castShadow = true;
      flag.add(cloth);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.05), mat('#ffffff'));
      stripe.position.x = -sx * 0.98;
      flag.add(stripe);
      g.add(flag);
      this.flags.push({ flag, cloth, phase: sx });
    }

    this.#buildPen();

    // Postos da base: estruturas sem placas (o nome aparece quando o jogador se aproxima)
    const builders = { shop: buildShop, altar: buildAltar, lock: buildLock, portal: buildPortal };
    this.structures = {};
    for (const [key, st] of Object.entries(this.stations)) {
      if (!builders[key]) continue;          // a máquina de fusão é montada por eggs/fusion.js
      const s = builders[key]();
      const yaw = st.pos.x > 0 ? -Math.PI / 2 : Math.PI / 2;    // de frente para o cercado
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      // um pouco para trás, para o jogador chegar ao raio de interação pela frente
      const back = 0.6;
      s.group.position.set(st.pos.x - sin * back, 0, st.pos.z - cos * back);
      s.group.rotation.y = yaw;
      g.add(s.group);
      for (const [lx, lz, w, d, h] of s.solids) {
        const wx = s.group.position.x + lx * cos + lz * sin, wz = s.group.position.z - lx * sin + lz * cos;
        colliders.addCentered(wx, wz, d, w, h, { tag: 'station' });     // rodado 90°: largura ↔ fundo
      }
      this.structures[key] = s;
    }
  }

  /** Animações dos postos e nome a flutuar quando o jogador está perto. */
  update(dt, t) {
    const ctx = this.ctx;
    this.readyTimer = (this.readyTimer ?? 0) - dt;
    if (this.readyTimer <= 0 && ctx.profile) {
      this.readyTimer = 0.5;
      this.altarReady = rebirthCheck(ctx.profile).ok;
      const shirt = ctx.profile.avatar?.shirt;      // o jogador pode mudar o aspeto: as bandeiras acompanham
      if (shirt && shirt !== this.flagColor) { this.flagColor = shirt; this.setOwner(ctx.profile.name, shirt); }
    }
    const th = ctx.thieves;
    this.structures.shop?.update(dt, t);
    this.structures.altar?.update(dt, t, { ready: this.altarReady });
    this.structures.lock?.update(dt, t, { active: th?.lockLeft > 0, cooldown: th?.lockCooldown > 0 });
    this.structures.portal?.update(dt, t);
    const pl = ctx.player?.pos;
    for (const f of this.flags) f.flag.rotation.y = Math.sin(t * 2.2 + f.phase) * 0.25;
    const atGate = pl && ctx.profile && Math.abs(pl.x) < 12 && Math.abs(pl.z - this.half) < 9;
    if (atGate) ctx.labels.set('baseName', new THREE.Vector3(0, 2.6, this.half + 0.6), `🏠 Base do ${this.ownerName ?? ''}`, 'label3d station-name');
    else ctx.labels.remove('baseName');
    for (const [key, st] of Object.entries(this.stations)) {
      const near = pl && ctx.profile && Math.hypot(pl.x - st.pos.x, pl.z - st.pos.z) < STATION_NAME_DISTANCE;
      if (near) ctx.labels.set(`stationName:${key}`, st.pos.clone().setY(3.6), `${st.icon} ${st.name}`, 'label3d station-name');
      else ctx.labels.remove(`stationName:${key}`);
    }
  }

  /** Dono da base: as bandeiras ficam da cor da camisola dele e o nome aparece à entrada. */
  setOwner(name, color = '#457b9d') {
    this.ownerName = name;
    for (const f of this.flags) f.cloth.material.color.set(color);
  }

  #buildPen() {
    const g = this.group, colliders = this.ctx.colliders;
    const w = PEN.maxX - PEN.minX, d = PEN.maxZ - PEN.minZ, c = this.penCenter;
    // Chão de palha
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('#e9c46a'));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(c.x, 0.035, c.z);
    floor.receiveShadow = true;
    g.add(floor);
    // Vedação de madeira (postes + 2 travessas), com portão aberto à frente
    const posts = [];
    const gate = (x) => Math.abs(x - c.x) < PEN.gateHalf;
    for (let x = PEN.minX; x <= PEN.maxX + 0.01; x += 1.5) {
      posts.push([x, PEN.minZ]);
      if (!gate(x)) posts.push([x, PEN.maxZ]);
    }
    for (let z = PEN.minZ + 1.5; z < PEN.maxZ; z += 1.5) { posts.push([PEN.minX, z]); posts.push([PEN.maxX, z]); }
    g.add(instanced(new THREE.BoxGeometry(0.28, 1.5, 0.28), mat('#8b5a2b'), posts.length, (i, o) => {
      o.position.set(posts[i][0], 0.75, posts[i][1]);
    }));
    const rail = (x, z, ww, dd) => {
      for (const y of [0.55, 1.15]) g.add(box(ww, 0.14, dd, '#a0703c', x, y, z));
      colliders.addCentered(x, z, Math.max(ww, 0.4), Math.max(dd, 0.4), 1.5, { tag: 'pen' });
    };
    rail(c.x, PEN.minZ, w, 0.14);
    rail(PEN.minX, c.z, 0.14, d);
    rail(PEN.maxX, c.z, 0.14, d);
    const seg = (w / 2) - PEN.gateHalf;
    for (const s of [-1, 1]) rail(c.x + s * (PEN.gateHalf + seg / 2), PEN.maxZ, seg, 0.14);
    // Portão: dois postes altos com um ovo gigante em cima de cada um
    for (const sx of [-1, 1]) {
      const x = c.x + sx * (PEN.gateHalf + 0.2), z = PEN.maxZ;
      g.add(box(0.5, 1.7, 0.5, '#6b4226', x, 0, z));
      g.add(box(0.7, 0.15, 0.7, '#8b5a2b', x, 1.7, z));
      const egg = buildEggMesh({ zone: sx < 0 ? 0 : 2, rarity: sx < 0 ? 'lendario' : 'epico', size: 'G' });
      egg.position.set(x, 2.4, z);
      g.add(egg);
      colliders.addCentered(x, z, 0.5, 0.5, 2, { tag: 'fence' });
    }
  }

}
