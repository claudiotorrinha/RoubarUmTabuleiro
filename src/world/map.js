// MUNDO · um único corredor que sai da base (+Z). Cada zona é um troço do
// corredor, separado do seguinte por uma parede com uma abertura larga.
// Não há portões: a velocidade de cada zona é só recomendada (o guardião
// corre à proporção dela). O conteúdo de cada zona é montado em src/zones/.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { instanced, mat, box } from './instancing.js';
import { makeSign } from './signs.js';
import { floorTexture, wallDecor } from './decor.js';
import { rand, clamp } from '../core/rng.js';

/** Rotação Y de quem olha para o fundo do corredor (+Z). */
export const FACING_IN = 0;

export class ZoneLayout {
  constructor(index) {
    const L = CONFIG.mapLayout;
    this.index = index;
    this.cfg = CONFIG.zones[index];
    this.half = L.zoneLength / 2;           // metade do comprimento (u)
    this.halfWidth = L.corridorHalf;        // metade da largura (v)
    this.z0 = L.firstZoneZ + index * L.zoneLength;
    this.cx = 0;
    this.cz = this.z0 + this.half;
    this.center = new THREE.Vector3(this.cx, 0, this.cz);
    this.entrance = this.toWorld(-this.half + 3, 0);
    this.belowSpeed = true;
  }

  /**
   * Coordenadas locais: u = da entrada (-half) para o fundo (+half), ao longo de +Z;
   * v = de um lado ao outro do corredor (-halfWidth..halfWidth).
   */
  toWorld(u, v, y = 0) {
    return new THREE.Vector3(this.cx - v, y, this.cz + u);
  }

  /** Rotação Y para um objeto cuja frente (+Z local) deve olhar para o fundo da zona. */
  get facingInward() { return FACING_IN; }

  contains(pos, margin = 0) {
    return Math.abs(pos.x - this.cx) < this.halfWidth + margin && Math.abs(pos.z - this.cz) < this.half + margin;
  }
}

export class WorldMap {
  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    const L = CONFIG.mapLayout;
    this.layouts = CONFIG.zones.map((_, i) => new ZoneLayout(i));
    // Passagens que um guardião tem de usar para seguir o jogador pelo corredor.
    this.doors = [
      { z: L.baseHalf, open: L.baseOpenHalf },
      ...this.layouts.map((l) => ({ z: l.z0, open: L.dividerOpenHalf })),
    ];
    this.#buildGround();
    this.#buildCorridor();
    for (const layout of this.layouts) this.#buildZone(layout);
    this.#buildScenery();
  }

  get lastZ() { return this.layouts.at(-1).z0 + CONFIG.mapLayout.zoneLength; }

  #buildGround() {
    const L = CONFIG.mapLayout;
    const length = this.lastZ + 140;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, length), mat('#7cc46b'));
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = length / 2 - 90;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Caminho curto da base até à Zona 1
    const gap = L.firstZoneZ - L.baseHalf;
    const path = new THREE.Mesh(new THREE.PlaneGeometry(L.baseOpenHalf * 2, gap + 1), mat('#e9d8a6'));
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.025, L.baseHalf + gap / 2);
    path.receiveShadow = true;
    this.group.add(path);
  }

  #wall(x, z, w, d, color) {
    const hgt = CONFIG.mapLayout.wallHeight;
    const m = box(w, hgt, d, color, x, 0, z);
    this.group.add(m);
    this.ctx.colliders.cameraBlockers.push(m);
    this.ctx.colliders.addCentered(x, z, w, d, hgt + 50, { tag: 'wall', noStand: true });
    return m;
  }

  #buildCorridor() {
    const L = CONFIG.mapLayout;
    const t = 0.6, W = L.corridorHalf;
    // Paredes laterais e do fundo, troço a troço (cada zona com a sua cor)
    for (const l of this.layouts) {
      for (const s of [-1, 1]) this.#wall(s * W, l.cz, t, L.zoneLength + t, l.cfg.wall);
    }
    this.#wall(0, this.lastZ, W * 2 + t, t, this.layouts.at(-1).cfg.wall);
    // Ligar a vedação da base à entrada do corredor
    const gap = L.firstZoneZ - L.baseHalf;
    for (const s of [-1, 1]) this.#wall(s * (L.baseOpenHalf + 0.3), L.baseHalf + gap / 2, t, gap, '#f3e6cf');
  }

  #buildZone(layout) {
    const L = CONFIG.mapLayout;
    const { cfg, cz, z0 } = layout;
    const g = new THREE.Group();
    this.group.add(g);

    // Chão com padrão (soalho, azulejos, alcatifa, terra…) e, nas zonas interiores, janelas e quadros
    const floorMat = cfg.floorPattern
      ? new THREE.MeshLambertMaterial({ map: floorTexture(cfg.floorPattern, cfg.floor, [L.corridorHalf * 2, L.zoneLength]) })
      : mat(cfg.floor);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(L.corridorHalf * 2, L.zoneLength), floorMat);
    if (cfg.floorPattern && !['dirt', 'grass'].includes(cfg.floorPattern)) wallDecor(g, L.corridorHalf, z0, z0 + L.zoneLength, cfg.wall);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.03, cz);
    floor.receiveShadow = true;
    g.add(floor);

    // Parede de entrada da zona com uma abertura larga ao meio
    const t = 0.6, W = L.corridorHalf, open = L.dividerOpenHalf, hgt = L.wallHeight;
    const seg = W - open;
    for (const s of [-1, 1]) this.#wall(s * (open + seg / 2), z0, seg, t, cfg.wall);
    // Pilares de cada lado da abertura (sem viga por cima: tapava a câmara à entrada)
    for (const s of [-1, 1]) {
      g.add(box(1.2, hgt + 1.6, 1.2, '#8b5a2b', s * (open + 0.6), 0, z0));
      g.add(box(1.5, 0.5, 1.5, cfg.wall, s * (open + 0.6), hgt + 1.6, z0));
    }

    // Semáforos no cimo dos pilares (verde = já és rápido para esta zona, vermelho = ainda não).
    // O nome e a velocidade recomendada aparecem a flutuar quando o jogador se aproxima.
    layout.lights = [];
    for (const s of [-1, 1]) {
      const x = s * (open + 0.6), y = hgt + 2.1;
      g.add(box(0.7, 1.5, 0.7, '#2b2d42', x, y, z0));
      const lamps = {};
      for (const [k, dy, on] of [['red', 1.08, '#ff3b3b'], ['green', 0.42, '#2ee66b']]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color: on }));
        m.position.set(x, y + dy, z0 - 0.36);   // virado para quem vem da base
        g.add(m);
        const back = m.clone();
        back.material = m.material;
        back.position.z = z0 + 0.36;
        g.add(back);
        lamps[k] = m.material;
      }
      layout.lights.push(lamps);
    }
    layout.labelPos = new THREE.Vector3(0, hgt + 3.6, z0);   // por cima dos semáforos

    if (!cfg.implemented) {
      const soon = makeSign([{ text: '🚧 Em breve! 🚧', size: 70 }, { text: cfg.short, size: 50, bold: false }], { w: 6, h: 3, post: 1.5 });
      soon.position.copy(layout.toWorld(0, 0));
      soon.rotation.y = Math.PI;
      g.add(soon);
    }
    layout.group = g;
  }

  #isFree(x, z, pad = 3) {
    const L = CONFIG.mapLayout;
    if (Math.abs(x) < L.corridorHalf + pad && z > L.baseHalf - pad && z < this.lastZ + pad) return false;
    if (Math.abs(x) < L.baseHalf + pad + 34 && Math.abs(z) < L.baseHalf + pad) return false; // base + piscina
    return true;
  }

  #buildScenery() {
    const tufts = [];
    while (tufts.length < 1400) {
      const x = rand(-200, 200), z = rand(-80, this.lastZ + 40);
      if (this.#isFree(x, z, 0.5)) tufts.push([x, z]);
    }
    this.group.add(instanced(new THREE.ConeGeometry(0.25, 0.6, 4), mat('#5aa04a'), tufts.length, (i, d) => {
      d.position.set(tufts[i][0], 0.3, tufts[i][1]);
      d.rotation.y = rand(0, Math.PI);
      d.scale.setScalar(rand(0.7, 1.4));
    }, { shadows: false }));

    const trees = [];
    while (trees.length < 160) {
      const x = rand(-190, 190), z = rand(-80, this.lastZ + 60);
      if (this.#isFree(x, z, 5)) trees.push([x, z, rand(0.8, 1.5)]);
    }
    this.group.add(instanced(new THREE.CylinderGeometry(0.35, 0.45, 2.4, 6), mat('#7a5230'), trees.length, (i, d) => {
      d.position.set(trees[i][0], 1.2 * trees[i][2], trees[i][1]);
      d.scale.setScalar(trees[i][2]);
    }));
    this.group.add(instanced(new THREE.IcosahedronGeometry(1.8, 0), mat('#3f9b4b', { flatShading: true }), trees.length, (i, d) => {
      d.position.set(trees[i][0], 3.6 * trees[i][2], trees[i][1]);
      d.scale.setScalar(trees[i][2]);
      d.rotation.y = i;
      return i % 3 === 0 ? '#d8ffb0' : null;
    }));
  }

  /**
   * Próximo ponto para quem vai de `from` para `to` pelo corredor: se pelo meio
   * houver uma parede entre zonas, devolve o centro da abertura; senão `to`.
   */
  waypoint(from, to) {
    const dir = Math.sign(to.z - from.z);
    if (!dir) return to;
    const doors = this.doors
      .filter((d) => (d.z - from.z) * dir > 0.3 && (to.z - d.z) * dir > 0.3)
      .sort((a, b) => (a.z - b.z) * dir);
    const door = doors[0];
    if (!door) return to;
    const k = (door.z - from.z) / (to.z - from.z);
    const x = from.x + (to.x - from.x) * k;
    const lim = door.open - 1.2;
    if (Math.abs(x) <= lim) return to;
    return new THREE.Vector3(clamp(x, -lim, lim), 0, door.z);
  }

  /** Atualiza a velocidade recomendada. Devolve índices das zonas cuja velocidade foi atingida agora. */
  update(profile) {
    const newly = [];
    for (const l of this.layouts) {
      const below = profile.speed < l.cfg.minSpeed;
      if (below !== l.belowSpeed) {
        if (!below && l.index > 0 && this.ready) newly.push(l.index);
        l.belowSpeed = below;
      }
    }
    this.ready = true;
    this.#updateEntrances(profile);
    return newly;
  }

  /** Semáforos das entradas e nome da zona a flutuar quando o jogador está perto. */
  #updateEntrances(profile) {
    const pl = this.ctx.player.pos;
    for (const l of this.layouts) {
      const ok = !l.belowSpeed;
      for (const lamps of l.lights ?? []) {
        lamps.red.color.set(ok ? '#4a1f1f' : '#ff3b3b');
        lamps.green.color.set(ok ? '#2ee66b' : '#1f3a26');
      }
      const id = `zoneName:${l.index}`;
      const near = Math.abs(pl.z - l.z0) < 12 && Math.abs(pl.x) < 14;
      if (near) {
        const speed = l.cfg.minSpeed > 0 ? `⚡ ${l.cfg.minSpeed}` : 'Para começar!';
        this.ctx.labels.set(id, l.labelPos, `${l.cfg.icon} ${l.cfg.name}
${speed}`, `label3d zone-name ${ok ? 'ok' : 'slow'}`);
      } else this.ctx.labels.remove(id);
    }
  }

  zoneAt(pos) {
    return this.layouts.find((l) => l.contains(pos)) ?? null;
  }
}
