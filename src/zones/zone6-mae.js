// ZONAS · Zona 6 — A Casa da Mãe. Roupa estendida (tapa a vista), cesto da roupa,
// máquina de lavar, aspirador robô, quarto desarrumado com brinquedos e a mochila
// com os TPC em cima da mesa.
// Obstáculos: peças de Lego (saltitar 1 s, "AI!"), chão acabado de lavar (escorrega).

import * as THREE from 'three';
import { Zone } from './zone.js';
import { Mae } from '../guardians/mae.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

const CLOTHES = ['#ff8fab', '#90e0ef', '#ffd166', '#b5e48c', '#cdb4db', '#f4a261'];
const ROBOT = { speed: 2.6, radius: 0.55 };

export class MaeZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildDecor();
    const curtains = this.#buildLaundry();
    this.#buildHazards();
    this.#buildRobot();

    const chores = [[14, -18], [-2, 18], [8, 12], [-14, -16], [16, 6]].map(([u, v]) => layout.toWorld(u, v));
    this.guardian = new Mae(ctx, layout, chores, curtains);

    this.addNest(-18, 0, 1);
    this.addNest(-12, 20, 1.1);
    this.addNest(-6, -8, 1.1);
    this.addNest(3, 4, 1.3);          // atrás da roupa estendida
    this.addNest(20, 20, 1.5);        // no quarto desarrumado
    this.addNest(21, -12, 1.6);
    this.addNest(10, -2, 1.4);
  }

  #buildDecor() {
    // Máquina de lavar e cesto da roupa
    this.solid(14, -22.5, 2, 2, 1.8, '#f8f9fa');
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 18), mat('#90e0ef'));
    door.rotation.x = Math.PI / 2;
    this.place(door, 14, -21.45, 1.0).rotation.set(0, 0, Math.PI / 2);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.65, 0.9, 12, 1, true), mat('#d4a373', { side: THREE.DoubleSide }));
    this.place(basket, 10, -21, 0.45);
    const bp = this.layout.toWorld(10, -21);
    this.ctx.colliders.addCentered(bp.x, bp.z, 1.6, 1.6, 0.9);

    // Mesa com a mochila dos TPC
    this.solid(8, 15, 4, 2.4, 1.0, '#a98467');
    this.solid(8, 15, 0.9, 1.2, 0.8, '#e63946', { y: 1.0, collide: false });     // mochila
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.6), mat('#3a86ff'));
    this.place(book, 9.4, 15, 1.04);

    // Quarto desarrumado (canto do fundo): cama e brinquedos
    this.solid(21, 21.5, 4.5, 3, 0.8, '#457b9d');
    this.solid(23, 21.5, 0.6, 3, 1.5, '#1d3557', { collide: false });
    for (let i = 0; i < 9; i++) {
      const toy = new THREE.Mesh(i % 3 ? new THREE.BoxGeometry(0.5, 0.5, 0.5) : new THREE.SphereGeometry(0.3, 10, 8), mat(CLOTHES[i % CLOTHES.length]));
      this.place(toy, 14 + (i % 3) * 2.2, 14 + Math.floor(i / 3) * 2.6, 0.27).rotation.y = i;
    }
    // Sofá e estante
    this.solid(-14, -22, 6, 2.4, 1.0, '#6d597a');
    this.solid(-20, 22.5, 6, 1.2, 3, '#8d6e63', { blockCamera: true });
  }

  /** Estendais com roupa: tapam a vista da Mãe. Devolve os segmentos (XZ) que tapam. */
  #buildLaundry() {
    const curtains = [];
    const line = (u0, u1, v) => {
      const a = this.layout.toWorld(u0, v), b = this.layout.toWorld(u1, v);
      curtains.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z });
      for (const u of [u0, u1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), mat('#adb5bd'));
        this.place(post, u, v, 1.3);
      }
      const rope = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, Math.abs(u1 - u0)), mat('#ffffff'));
      this.place(rope, (u0 + u1) / 2, v, 2.5);
      // Lençóis e camisolas penduradas (sem buracos: tapam mesmo a vista)
      const n = Math.round(Math.abs(u1 - u0) / 1.6);
      for (let i = 0; i < n; i++) {
        const w = Math.abs(u1 - u0) / n;
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.9, w * 0.98), mat(CLOTHES[(((i + Math.round(v)) % CLOTHES.length) + CLOTHES.length) % CLOTHES.length]));
        this.place(cloth, Math.min(u0, u1) + w * (i + 0.5), v, 1.5);
        cloth.castShadow = true;
      }
    };
    line(-8, 6, 2);
    line(-8, 6, -4);
    line(-16, -6, 10);
    return curtains;
  }

  #buildHazards() {
    const lego = (pl) => {
      pl.stun = 1;
      if (pl.onGround) { pl.velY = 5; pl.onGround = false; }
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'AI! Pisaste uma peça de Lego! 🧱', kind: 'bad' });
    };
    const legoColors = ['#e63946', '#ffbe0b', '#3a86ff', '#06d6a0'];
    [[-12, 4], [0, 12], [12, 0], [18, 14], [-4, -16], [6, -10]].forEach(([u, v], i) => {
      this.addPatch(u, v, 0.9, 0.9, '#000000', lego, { cooldown: 1.5, opacity: 0 });
      const brick = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.3), mat(legoColors[i % 4]));
      this.place(brick, u, v, 0.13).rotation.y = i;
    });
    const wet = (pl) => {
      pl.slip(3.4, 0.6);
      this.ctx.audio.play('splash');
      bus.emit('toast', { text: 'Chão acabado de lavar! Escorregaste! 🧽', kind: 'bad' });
    };
    for (const [u, v] of [[-18, -8], [4, -18], [16, -6]]) {
      this.addPatch(u, v, 3.5, 3.5, '#caf0f8', wet, { opacity: 0.7 });
      const sign = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), mat('#ffd60a'));
      this.place(sign, u - 2, v, 0.4);
    }
  }

  #buildRobot() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(ROBOT.radius, ROBOT.radius, 0.22, 20), mat('#343a40'));
    body.position.y = 0.13;
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#06d6a0' }));
    light.position.set(0, 0.26, 0.3);
    g.add(body, light);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.robot = { mesh: this.place(g, -10, -10, 0), heading: 0.7, light, cooldown: 0 };
  }

  updateHazards(dt, t) {
    const r = this.robot, m = r.mesh, pl = this.ctx.player;
    // Anda em frente e muda de direção quando bate (como os aspiradores verdadeiros)
    const bx = m.position.x, bz = m.position.z;
    m.position.x += Math.sin(r.heading) * ROBOT.speed * dt;
    m.position.z += Math.cos(r.heading) * ROBOT.speed * dt;
    this.ctx.colliders.resolve(m.position, ROBOT.radius, 0.3);
    const moved = Math.hypot(m.position.x - bx, m.position.z - bz);
    if (moved < ROBOT.speed * dt * 0.5 || !this.layout.contains(m.position, -1)) {
      r.heading += Math.PI * (0.5 + Math.random());
      if (!this.layout.contains(m.position, -1)) { m.position.x = bx; m.position.z = bz; }
    }
    m.rotation.y = r.heading;
    r.light.material.color.set(Math.floor(t * 2) % 2 ? '#06d6a0' : '#80ffdb');
    r.cooldown -= dt;
    if (r.cooldown > 0 || pl.state !== 'play' || pl.hidden) return;
    if (Math.hypot(pl.pos.x - m.position.x, pl.pos.z - m.position.z) < ROBOT.radius + 0.5) {
      r.cooldown = 6;
      r.light.material.color.set('#ff006e');
      this.ctx.labels.set('robot', m.position.clone().setY(1.3), 'BIP BIP! 🚨', 'bubble');
      setTimeout(() => this.ctx.labels.remove('robot'), 1500);
      this.ctx.audio.play('warn');
      bus.emit('toast', { text: '🤖 O aspirador robô chamou a Mãe!', kind: 'bad' });
      this.guardian.robotAlarm();
    }
  }
}
