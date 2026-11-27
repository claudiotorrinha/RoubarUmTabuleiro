// ZONAS · Zona 5 — A Obra e a Horta do Avô Batista.
// Metade obra (v < 0): andaimes (os melhores ovos estão lá em cima — é preciso
// saltar), tijolos, betoneira, carrinho de mão, sacos de cimento.
// Metade horta (v > 0): filas de couves para fugir aos ziguezagues, abóboras,
// tomateiros, regador e o espantalho que chama o avô.
// Obstáculos: cimento fresco (abranda), poças do regador (escorrega), betoneira a rodar.

import * as THREE from 'three';
import { Zone } from './zone.js';
import { AvoBatista } from '../guardians/avoBatista.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

const SCARECROW = { range: 12, halfAngle: 0.55, sweep: 1.1, sweepSpeed: 0.5, cooldown: 8 };

export class AvoBatistaZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildObra();
    this.#buildHorta();
    this.#buildHazards();
    this.guardian = new AvoBatista(ctx, layout, layout.toWorld(-4, -15.5));

    // Ninhos: no chão, e os melhores no cimo dos andaimes
    this.addNest(-18, -8, 1);
    this.addNest(-18, 8, 1);
    this.addNest(-4, 11, 1.1);          // entre filas da horta
    this.addNest(8, 19, 1.2);
    this.addNest(20, 0, 1.3);
    this.addNest(-12, -18, 1.6, 2.4);   // andaime pequeno
    this.addNest(13, -18, 2.0, 3.6);    // cimo do andaime grande
  }

  /** Andaime: caixa sólida (pode-se subir) com aspeto de estrutura de tubos e tábuas. */
  #scaffold(u, v, du, dv, top) {
    const p = this.layout.toWorld(u, v);
    this.ctx.colliders.addCentered(p.x, p.z, dv, du, top);
    const g = new THREE.Group();
    const pole = new THREE.CylinderGeometry(0.07, 0.07, top, 6);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const m = new THREE.Mesh(pole, mat('#adb5bd'));
      m.position.set(sv * (dv / 2 - 0.1), top / 2, su * (du / 2 - 0.1));
      g.add(m);
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(dv, 0.18, du), mat('#c08552'));
    plank.position.y = top - 0.09;
    g.add(plank);
    // Travessas em X
    for (const s of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.05, Math.hypot(top, dv), 0.05), mat('#ced4da'));
      brace.position.set(0, top / 2, s * (du / 2 - 0.1));
      brace.rotation.z = Math.atan2(dv, top) * s;
      g.add(brace);
    }
    this.place(g, u, v, 0);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }

  #buildObra() {
    // Escada de tijolos → andaime 1 → andaime 2 (cada degrau ≤ 1,2 m: dá para saltar)
    this.solid(7, -10.5, 3, 3, 1.2, '#bc4749');                 // tijolos
    this.#scaffold(7, -15, 4, 4, 2.4);
    this.#scaffold(13, -18, 4, 4, 3.6);
    this.solid(-8, -12, 3, 3, 1.2, '#bc4749');
    this.#scaffold(-12, -18, 4, 4, 2.4);
    // Paletes de tijolos e sacos de cimento (decoração sólida)
    for (const [u, v] of [[0, -22], [18, -8], [-18, -20]]) this.solid(u, v, 2, 1.6, 0.9, '#a4161a');
    for (const [u, v] of [[3, -6], [-14, -5], [20, -20]]) this.solid(u, v, 1.2, 0.8, 0.5, '#e9ecef');
    // Betoneira (o tambor roda)
    this.solid(-4, -19, 2.4, 2.4, 0.8, '#495057');
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1.8, 14), mat('#f77f00'));
    drum.rotation.x = 0.6;
    this.mixer = this.place(drum, -4, -19, 1.7);
    // Carrinho de mão parado
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 1.2), mat('#2a9d8f'));
    this.place(cart, -10, -2, 0.5);
  }

  #buildHorta() {
    // Filas de couves (sebes baixas: dá para saltar, mas é melhor fugir entre elas)
    const cabbage = new THREE.SphereGeometry(0.45, 10, 8);
    for (const v of [5, 9, 13, 17, 21]) {
      this.solid(1, v, 28, 1.2, 0.35, '#6b4423');                         // terra
      const p0 = this.layout.toWorld(1, v);
      this.ctx.colliders.addCentered(p0.x, p0.z, 1.2, 28, 0.8);
      for (let u = -12; u <= 14; u += 1.6) {
        const c = new THREE.Mesh(cabbage, mat(v % 8 === 5 ? '#80b918' : '#55a630'));
        c.scale.y = 0.8;
        this.place(c, u, v, 0.6);
      }
    }
    // Abóboras e tomateiros
    for (const [u, v] of [[-18, 14], [-17, 20], [20, 12]]) {
      const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), mat('#f77f00'));
      pumpkin.scale.y = 0.75;
      this.place(pumpkin, u, v, 0.5);
      const p = this.layout.toWorld(u, v);
      this.ctx.colliders.addCentered(p.x, p.z, 1.4, 1.4, 1);
    }
    for (let u = 18; u <= 22; u += 2) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 5), mat('#7f5539'));
      this.place(stake, u, 20, 0.9);
      const tomato = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat('#d00000'));
      this.place(tomato, u + 0.2, 20, 1.2);
    }
    // Regador
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.6, 10), mat('#3a86ff'));
    this.place(can, -6, 3, 0.3);

    // Espantalho (roda devagar à procura do jogador)
    const s = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), mat('#7f5539'));
    post.position.y = 1.5;
    const arms = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.1), mat('#7f5539'));
    arms.position.y = 2.2;
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.4), mat('#bc4749'));
    shirt.position.y = 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat('#e9c46a'));
    head.position.y = 2.75;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 10), mat('#8d6e63'));
    hat.position.y = 3.15;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.05), mat('#1d2433'));
    eye.position.set(0, 2.8, 0.33);
    s.add(post, arms, shirt, head, hat, eye);
    this.scarecrow = this.place(s, -20, 12, 0);
    const sp = this.layout.toWorld(-20, 12);
    this.ctx.colliders.addCentered(sp.x, sp.z, 0.5, 0.5, 3);
    this.scarecrowBase = 0;    // olha para o fundo da zona (+Z do mundo)
    this.scarecrowCooldown = 0;
  }

  #buildHazards() {
    const cement = (pl) => {
      pl.addModifier(0.5, 2);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Cimento fresco! Que pegajoso! 🧱', kind: 'bad' });
    };
    for (const [u, v] of [[-14, -12], [2, -14], [16, -4]]) this.addPatch(u, v, 3, 3, '#adb5bd', cement);
    const puddle = (pl) => {
      pl.slip(3, 0.6);
      this.ctx.audio.play('splash');
      bus.emit('toast', { text: 'Escorregaste numa poça! 💦', kind: 'bad' });
    };
    for (const [u, v] of [[-8, 3], [10, 7], [-15, 23]]) this.addPatch(u, v, 2.2, 1.6, '#4cc9f0', puddle, { opacity: 0.8 });
  }

  updateHazards(dt, t) {
    this.mixer.rotation.y += dt * 2.5;
    // Espantalho a rodar a cabeça (o corpo todo, para simplificar)
    const yaw = this.scarecrowBase + Math.sin(t * SCARECROW.sweepSpeed) * SCARECROW.sweep;
    this.scarecrow.rotation.y = yaw;
    this.scarecrowCooldown -= dt;
    const g = this.guardian, pl = this.ctx.player;
    if (this.scarecrowCooldown > 0 || g.inPursuit || !g.playerAvailable()) return;
    const sp = this.scarecrow.position;
    const dx = pl.pos.x - sp.x, dz = pl.pos.z - sp.z;
    const d = Math.hypot(dx, dz);
    if (d > SCARECROW.range * this.difficultyAttention) return;
    let diff = Math.atan2(dx, dz) - yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) < SCARECROW.halfAngle) {
      this.scarecrowCooldown = SCARECROW.cooldown;
      this.ctx.labels.set('scarecrow', sp.clone().setY(3.8), 'AVÔÔÔ! 📢', 'bubble');
      setTimeout(() => this.ctx.labels.remove('scarecrow'), 1800);
      this.ctx.audio.play('warn');
      bus.emit('toast', { text: '👀 O espantalho viu-te e chamou o avô!', kind: 'bad' });
      g.called();
    }
  }

  get difficultyAttention() { return this.guardian.difficulty.attention; }
}
