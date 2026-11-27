// ZONAS · Zona 2 — A Sala de Costura da Bisavó. Máquina de costura, cesto,
// carrinhos de linhas gigantes, alfineteiros, retalhos, secretária com o diário.
// Obstáculos: linhas esticadas no chão (prendem e abrandam) e carrinhos a rolar.

import * as THREE from 'three';
import { Zone } from './zone.js';
import { Bisavo } from '../guardians/bisavo.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

const FABRIC = ['#e5989b', '#b5838d', '#ffcdb2', '#9d8189', '#a2d2ff', '#cdb4db'];

/** Carrinho de linhas: cilindro com abas (centrado na origem, eixo ao longo de X). */
function spool(r, len, color) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, len * 0.8, 16), mat(color));
  const wood = mat('#d4a373');
  const a = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len * 0.1, 16), wood);
  const b = a.clone();
  a.position.y = len * 0.45; b.position.y = -len * 0.45;
  g.add(core, a, b);
  for (const m of g.children) { m.castShadow = true; m.receiveShadow = true; }
  return g;
}

export class BisavoZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildDecor();
    this.#buildThreads();
    this.#buildRollingSpools();

    this.guardian = new Bisavo(ctx, layout, layout.toWorld(10.8, 0));   // secretária a meio da sala

    // Ninhos: os perto da secretária têm mais sorte.
    this.addNest(-9, 11, 1);
    this.addNest(-9, -11, 1);
    this.addNest(-3, 3, 1.1);
    this.addNest(5, 19, 1.2);
    this.addNest(5, -19, 1.2);
    this.addNest(17, 20, 1.6);       // cantos do fundo (atrás da Bisavó)
    this.addNest(17, -20, 1.6);
  }

  #buildDecor() {
    // Tapete
    const rug = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 20), mat('#7f5539'));
    this.place(rug, 0, 0, 0.03).castShadow = false;

    // Secretária com o diário e o candeeiro; cadeira da Bisavó atrás
    this.solid(8, 0, 2.2, 5, 1.1, '#6f4518');
    const diary = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.7), mat('#8338ec'));
    this.place(diary, 8, 0.4, 1.17);
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1, 8), mat('#444444'));
    this.place(lampPole, 8.2, -1.8, 1.6);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8a3', side: THREE.DoubleSide }));
    this.place(shade, 8.2, -1.8, 2.15).castShadow = false;
    this.solid(11.2, 0, 1.3, 1.4, 0.6, '#9c6644', { collide: false });                 // assento
    this.solid(12, 0, 0.3, 1.4, 2.2, '#9c6644', { collide: false });                  // costas

    // Máquina de costura numa mesa
    this.solid(6, -21.5, 5, 3, 1.1, '#bc6c25');
    const machine = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 0.8), mat('#1d3557'));
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.6), mat('#1d3557'));
    arm.position.set(0.6, 0.6, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.6), mat('#1d3557'));
    top.position.set(0, 1.05, 0);
    machine.add(base, arm, top);
    this.place(machine, 6, -21.5, 1.1);

    // Cesto de costura com novelos
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 1.1, 14, 1, true), mat('#b08968', { side: THREE.DoubleSide }));
    this.place(basket, -10, 20, 0.55);
    const bp = this.layout.toWorld(-10, 20);
    this.ctx.colliders.addCentered(bp.x, bp.z, 2.6, 2.6, 1.1);

    // Carrinhos de linhas gigantes (sólidos, servem de esconderijo da vista)
    [[-11, -6, '#e63946'], [0, 12, '#457b9d'], [9, -9, '#2a9d8f'], [-4, -15, '#f4a261']].forEach(([u, v, c]) => {
      const s = spool(1.1, 2.4, c);
      this.place(s, u, v, 1.2);
      const p = this.layout.toWorld(u, v);
      this.ctx.colliders.addCentered(p.x, p.z, 2.2, 2.2, 2.4);
    });

    // Alfineteiros gigantes (com alfinetes)
    for (const [u, v] of [[-18, 0], [10, 21]]) {
      const cushion = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), mat('#d62828'));
      cushion.scale.y = 0.7;
      this.place(cushion, u, v, 0.9);
      for (let i = 0; i < 6; i++) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), mat('#adb5bd'));
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(FABRIC[i]));
        head.position.y = 0.6;
        pin.add(head);
        pin.rotation.set(Math.cos(i) * 0.6, 0, Math.sin(i) * 0.6);
        this.place(pin, u + Math.cos(i * 1.1) * 0.5, v + Math.sin(i * 1.1) * 0.5, 1.6);
      }
      const p = this.layout.toWorld(u, v);
      this.ctx.colliders.addCentered(p.x, p.z, 2.4, 2.4, 1.8);
    }

    // Retalhos de tecido no chão (decorativos)
    [[-20, 14], [-6, 22], [12, 14], [-20, -18], [2, -6]].forEach(([u, v], i) => {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.03, 1.8), mat(FABRIC[i % FABRIC.length]));
      this.place(patch, u, v, 0.04).rotation.y = i * 0.7;
    });
  }

  #buildThreads() {
    // Linhas esticadas no chão: prendem e abrandam
    const slow = (pl) => {
      pl.addModifier(0.5, 1.5);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Prendeste-te numa linha! 🧵', kind: 'bad' });
    };
    // (linhas curtas: são obstáculos para contornar ou saltar, não paredes)
    this.addPatch(-6, -12, 0.35, 10, '#e63946', slow);
    this.addPatch(3, 8, 0.35, 8, '#3a86ff', slow);
    this.addPatch(-14, 15, 0.35, 8, '#ffbe0b', slow);
  }

  #buildRollingSpools() {
    // Carrinhos de linhas a rolar para a frente e para trás (ao longo de u)
    const make = (c) => {
      const holder = new THREE.Group();
      const s = spool(0.6, 1.2, c);
      s.rotation.z = Math.PI / 2;          // eixo ao longo de X (rola ao longo de Z)
      holder.add(s);
      return holder;
    };
    this.addRoller(make('#ff006e'), [-20, -5], [14, -5], 0.3, { radius: 0.6, toast: 'Ups! Um carrinho de linhas! 🧵' });
    this.addRoller(make('#8338ec'), [-20, 17], [10, 17], 0.24, { radius: 0.6, toast: 'Ups! Um carrinho de linhas! 🧵', phase: 2 });
  }
}
