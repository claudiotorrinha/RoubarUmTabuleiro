// ZONAS · Zona 3 — A Cozinha da Avó. Forno, bolos a arrefecer, tabuleiros,
// sacos de farinha, frigorífico e mesa com toalha aos quadrados.
// Bolos espalhados dão velocidade (mas a Avó vai atrás de quem os tira).
// Obstáculos: farinha no chão (escorrega) e tabuleiros quentes (abrandam).

import * as THREE from 'three';
import { Zone } from './zone.js';
import { Avo, buildCake } from '../guardians/avo.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

export const CAKES = { boost: 1.6, boostSeconds: 6, respawnSeconds: 25, radius: 1.2 };

function checkerTexture(a = '#e63946', b = '#ffffff', n = 8) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const s = 128 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class AvoZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildDecor();
    this.#buildHazards();
    this.guardian = new Avo(ctx, layout, layout.toWorld(17, -18), layout.toWorld(3, -4));
    this.#buildCakes();

    this.addNest(-18, 10, 1);
    this.addNest(-18, -12, 1);
    this.addNest(-6, 19, 1.1);
    this.addNest(-6, -19, 1.1);
    this.addNest(11, 12, 1.3);
    this.addNest(20, 6, 1.6);
    this.addNest(13, -12, 1.6);
  }

  #buildDecor() {
    // Bancadas ao longo das paredes laterais
    this.solid(4, 23, 30, 2.4, 1.0, '#f1faee');
    this.solid(4, -23, 30, 2.4, 1.0, '#f1faee');
    for (const v of [23, -23]) this.solid(4, v, 30, 2.5, 0.12, '#adb5bd', { y: 1.0, collide: false });   // tampo

    // Forno/fogão com panela (perto do lugar da Avó)
    this.solid(18, -22.6, 3, 2.8, 1.4, '#343a40');
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 0.6, 14), mat('#adb5bd'));
    this.place(pot, 18, -22.4, 1.7);

    // Frigorífico
    this.solid(22, 20.5, 2.4, 2.8, 3.2, '#e9ecef', { blockCamera: true });
    this.solid(21, 20.5, 0.1, 0.25, 1.2, '#868e96', { y: 1.6, collide: false });

    // Mesa com toalha aos quadrados e cadeiras
    const table = this.solid(3, -1, 6, 4, 1.0, '#8d5524');
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.05, 6.6),
      new THREE.MeshStandardMaterial({ map: checkerTexture(), roughness: 0.9 }));
    this.place(cloth, 3, -1, 1.03);
    table.castShadow = true;
    for (const [u, v] of [[-1.5, -1], [7.5, -1], [3, 2.8], [3, -4.8]]) this.solid(u, v, 1, 1, 0.6, '#a0522d');

    // Bolos a arrefecer em cima da bancada (decorativos)
    for (const u of [-6, -2, 2]) this.place(buildCake(), u, 22.8, 1.12);

    // Sacos de farinha
    for (const [u, v] of [[-16, 20], [-13, 20.5], [-15, -21]]) {
      const sack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.9), mat('#f8f4e3'));
      this.place(sack, u, v, 0.7);
      const p = this.layout.toWorld(u, v);
      this.ctx.colliders.addCentered(p.x, p.z, 1.4, 1.4, 1.4);
    }
  }

  #buildHazards() {
    const flour = (pl) => {
      pl.slip(3.2, 0.6);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Escorregaste na farinha! 💨', kind: 'bad' });
    };
    for (const [u, v] of [[-10, 6], [4, 10], [-2, -12], [12, -2]]) this.addPatch(u, v, 3, 3, '#fdfdfd', flour);

    const hot = (pl) => {
      pl.addModifier(0.6, 1.5);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Ai, que quente! 🔥', kind: 'bad' });
    };
    for (const [u, v] of [[-14, -4], [8, 17], [16, 4]]) {
      this.addPatch(u, v, 1.6, 2.4, '#d00000', hot, { y: 0.06 });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.6), mat('#6c757d', { emissive: '#5a0f00' }));
      this.place(tray, u, v, 0.08).castShadow = false;
    }
  }

  #buildCakes() {
    this.cakes = [[-18, 0], [-4, 14], [-8, -8], [9, 6], [16, -14]].map(([u, v]) => {
      const mesh = buildCake();
      this.place(mesh, u, v, 0);
      return { pos: this.layout.toWorld(u, v), mesh, respawn: 0 };
    });
  }

  updateHazards(dt, t) {
    const pl = this.ctx.player;
    for (const c of this.cakes) {
      if (!c.mesh.visible) {
        c.respawn -= dt;
        if (c.respawn <= 0) c.mesh.visible = true;
        continue;
      }
      c.mesh.rotation.y += dt;
      c.mesh.position.y = Math.sin(t * 3 + c.pos.x) * 0.05;
      if (pl.state !== 'play' || pl.hidden) continue;
      if (Math.hypot(pl.pos.x - c.pos.x, pl.pos.z - c.pos.z) < CAKES.radius) {
        c.mesh.visible = false;
        c.respawn = CAKES.respawnSeconds;
        pl.addModifier(CAKES.boost, CAKES.boostSeconds);
        this.ctx.audio.play('good');
        bus.emit('toast', { text: '🍰 Bolo! Estás mais rápido!', kind: 'good' });
        this.guardian.cakeTaken();
      }
    }
  }
}
