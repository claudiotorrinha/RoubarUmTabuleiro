// ZONAS · Zona 1 — O Ninho do Tobias. Sala acolhedora com mantas, almofadas,
// cestos, novelos, caixas de cartão (para esconder) e arranhador.

import * as THREE from 'three';
import { Zone } from './zone.js';
import { Tobias } from '../guardians/tobias.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

const YARN_COLORS = ['#e63946', '#4cc9f0', '#f72585', '#80ed99', '#ffbe0b'];

export class TobiasZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildDecor();
    this.#buildHideBoxes();
    this.#buildYarnBalls();

    this.guardian = new Tobias(ctx, layout, layout.toWorld(17, 0));

    // Ninhos: os perto do Tobias têm mais sorte (ovos mais raros).
    this.addNest(-15, 9, 1);
    this.addNest(-15, -9, 1);
    this.addNest(-5, 17, 1.1);
    this.addNest(-5, -17, 1.1);
    this.addNest(5, 5, 1.3);
    this.addNest(12, 9, 1.8);
    this.addNest(12, -9, 1.8);
  }

  #buildDecor() {
    // Tapetes
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 0.05, 32), mat('#e9c46a'));
    this.place(rug, -2, 0, 0.04).castShadow = false;
    const rug2 = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.05, 32), mat('#a8dadc'));
    this.place(rug2, 17, 0, 0.05).castShadow = false;

    // Sofá encostado à parede lateral
    this.solid(-2, 22.5, 11, 3, 1.1, '#6d597a');
    this.solid(-2, 24, 11, 1, 2.4, '#6d597a', { collide: false });
    for (const u of [-7.5, 3.5]) this.solid(u, 22.5, 1, 3, 1.6, '#5a4864', { collide: false });

    // Estante
    this.solid(8, -24, 8, 1.2, 3.6, '#8d6e63', { blockCamera: true });
    for (let i = 0; i < 6; i++) this.solid(5 + i * 1.1, -23.4, 0.6, 0.4, 0.8, YARN_COLORS[i % 5], { y: 1.5, collide: false });

    // Cestos com novelos
    for (const [u, v] of [[-18, 20], [20, 18], [20, -18]]) {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 1, 12, 1, true), mat('#b08968', { side: THREE.DoubleSide }));
      this.place(basket, u, v, 0.5);
      this.ctx.colliders.addCentered(this.layout.toWorld(u, v).x, this.layout.toWorld(u, v).z, 2, 2, 1);
      for (let i = 0; i < 3; i++) {
        const y = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mat(YARN_COLORS[(i + u) & 3]));
        this.place(y, u + (i - 1) * 0.5, v + (i % 2) * 0.4, 0.9);
      }
    }

    // Almofadas (decorativas)
    for (const [u, v, c] of [[-10, 20, '#f4acb7'], [-14, 21, '#9d8189'], [6, 20, '#ffcad4'], [21, 6, '#cdb4db'], [21, -6, '#bde0fe']]) {
      const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), mat(c));
      pillow.scale.set(1.2, 0.45, 1.2);
      this.place(pillow, u, v, 0.35);
    }

    // Arranhador
    this.solid(-16, -18, 1.6, 1.6, 0.3, '#a0785a');
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 3.4, 10), mat('#d6b98c'));
    this.place(post, -16, -18, 1.9);
    this.ctx.colliders.addCentered(this.layout.toWorld(-16, -18).x, this.layout.toWorld(-16, -18).z, 0.8, 0.8, 3.6);
    this.solid(-16, -18, 2.4, 2.4, 0.3, '#a0785a', { y: 3.6, collide: false });

    // Candeeiro de pé
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), mat('#444444'));
    this.place(lampPole, 22, 22, 2);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8a3', side: THREE.DoubleSide }));
    this.place(shade, 22, 22, 4.2).castShadow = false;
  }

  #buildHideBoxes() {
    this.hideSpots = [];
    for (const [u, v] of [[-8, 11], [3, -12], [9, 15], [-12, -2]]) {
      const p = this.layout.toWorld(u, v);
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 2.2), mat('#c8a165'));
      body.position.y = 0.85;
      g.add(body);
      for (const [x, z, ry] of [[1.25, 0, 0], [-1.25, 0, 0], [0, 1.25, Math.PI / 2], [0, -1.25, Math.PI / 2]]) {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.1), mat('#b08850'));
        flap.position.set(x, 1.72, z);
        flap.rotation.y = ry;
        flap.rotation.z = x ? (x > 0 ? -0.6 : 0.6) : 0;
        flap.rotation.x = z ? (z > 0 ? 0.6 : -0.6) : 0;
        g.add(flap);
      }
      this.place(g, u, v);
      body.castShadow = true;
      this.ctx.colliders.addCentered(p.x, p.z, 2.2, 2.2, 1.7);
      const spot = { pos: p.clone(), exit: this.layout.toWorld(u - 2.2, v), id: `hide:${u}:${v}`, mesh: g };
      this.hideSpots.push(spot);
      this.ctx.interactions.add({
        id: spot.id, pos: spot.pos, radius: 2.6,
        label: () => {
          const pl = this.ctx.player;
          if (pl.state !== 'play') return null;
          if (pl.hidden === spot) return 'Sair da caixa';
          return pl.hidden ? null : 'Esconder na caixa 📦';
        },
        action: () => {
          const pl = this.ctx.player;
          if (pl.hidden === spot) pl.unhide();
          else { pl.hide(spot); this.ctx.audio.play('drop'); }
        },
      });
    }
  }

  #buildYarnBalls() {
    // Novelos a rolar para trás e para a frente (obstáculos)
    this.yarns = [
      { a: [-7, -18], b: [-7, 18], speed: 0.35, color: '#e63946' },
      { a: [-20, -4], b: [8, -4], speed: 0.28, color: '#4cc9f0' },
      { a: [7, -20], b: [7, 20], speed: 0.22, color: '#80ed99' },
    ].map((y, i) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), mat(y.color));
      // "Fio" à volta do novelo
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 20), mat('#ffffff'));
      mesh.add(ring);
      mesh.castShadow = true;
      mesh.position.copy(this.layout.toWorld(y.a[0], y.a[1], 0.6));   // começa no sítio certo
      this.group.add(mesh);
      return { ...y, mesh, phase: i * 1.7, cooldown: 0 };
    });
  }

  updateHazards(dt, t) {
    const pl = this.ctx.player;
    for (const y of this.yarns) {
      const k = (Math.sin(t * y.speed * 2 + y.phase) + 1) / 2;
      const p = this.layout.toWorld(y.a[0] + (y.b[0] - y.a[0]) * k, y.a[1] + (y.b[1] - y.a[1]) * k, 0.6);
      const prev = y.mesh.position.clone();
      y.mesh.position.copy(p);
      const moved = p.distanceTo(prev);
      y.mesh.rotation.x += moved / 0.6;
      y.cooldown -= dt;
      if (pl.state !== 'play' || pl.hidden || y.cooldown > 0 || pl.pos.y > 1.1) continue;
      const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.05) {
        y.cooldown = 1.5;
        const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0;
        pl.pos.x += nx * 2;
        pl.pos.z += nz * 2;
        this.ctx.colliders.resolve(pl.pos, 0.45);
        pl.stun = 0.7;
        pl.noise = 1.5;
        this.ctx.audio.play('bad');
        bus.emit('toast', { text: 'Ups! Tropeçaste num novelo! 🧶', kind: 'bad' });
      }
    }

    // Sair da caixa ao mexer
    if (pl.hidden && this.hideSpots.includes(pl.hidden)) {
      const input = this.ctx.input;
      if (input.wasPressed('KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight')) pl.unhide();
    }
  }
}
