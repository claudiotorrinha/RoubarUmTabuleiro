// JOGADOR · rasto atrás do jogador (estrelas, arco-íris, fogo), desbloqueado com rebirths.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';

const COUNT = 48;

export class Trail {
  #i = 0;
  #timer = 0;

  constructor(ctx) {
    this.ctx = ctx;
    const geo = new THREE.OctahedronGeometry(0.13);
    this.parts = Array.from({ length: COUNT }, () => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }));
      m.visible = false;
      ctx.scene.add(m);
      return { mesh: m, life: 0 };
    });
  }

  update(dt) {
    const pl = this.ctx.player;
    const id = this.ctx.profile?.avatar.trail;
    const def = id ? CONFIG.trails[id] : null;
    this.#timer -= dt;
    if (def && pl.moving && pl.state === 'play' && !pl.swimming && this.#timer <= 0) {
      this.#timer = 0.04;
      const p = this.parts[this.#i++ % COUNT];
      p.life = 0.9;
      p.mesh.visible = true;
      p.mesh.material.color.set(def.colors[Math.floor(Math.random() * def.colors.length)]);
      p.mesh.position.set(pl.pos.x + (Math.random() - 0.5) * 0.5, pl.pos.y + 0.25 + Math.random() * 0.4, pl.pos.z + (Math.random() - 0.5) * 0.5);
    }
    for (const p of this.parts) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.mesh.position.y += dt * 0.6;
      p.mesh.rotation.y += dt * 5;
      p.mesh.material.opacity = Math.max(0, p.life / 0.9);
      p.mesh.scale.setScalar(0.5 + p.life);
      if (p.life <= 0) p.mesh.visible = false;
    }
  }
}
