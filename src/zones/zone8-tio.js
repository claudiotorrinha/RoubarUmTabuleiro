// ZONAS · Zona 8 — O Mato do Tio (boss final). Mato cerrado ao anoitecer, arbustos
// altos (escondem), troncos caídos (saltar), lama (abranda) e, no meio, o covil do
// Tio com computadores e ecrãs a piscar. Os melhores ninhos estão dentro do covil.
// Partidas do Tio: cascas de banana, baldes de água, almofadas de pum e buzinas.

import * as THREE from 'three';
import { Zone } from './zone.js';
import { Tio, buildLairDesk } from '../guardians/tio.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

const TRAPS = { max: 6, lifeSeconds: 45, radius: 0.9 };
// Sítios possíveis para as partidas (caminhos entre arbustos), em u, v
const TRAP_SPOTS = [[-18, 0], [-12, -10], [-12, 10], [-6, 0], [-4, -16], [-4, 16], [2, -8], [2, 8], [6, -18], [6, 18], [-20, -18], [-20, 18], [0, 0], [-10, 20]];

export class TioZone extends Zone {
  traps = [];

  constructor(ctx, layout) {
    super(ctx, layout);
    this.bushes = this.#buildMato();
    this.#buildLair();
    this.#buildHazards();
    this.guardian = new Tio(ctx, layout, layout.toWorld(17.6, 0), this.bushes, (anger) => this.#prank(anger));

    this.addNest(-20, 8, 1);
    this.addNest(-14, -20, 1.1);
    this.addNest(-2, 22, 1.2);
    this.addNest(4, -12, 1.3);
    this.addNest(13, -4, 2.0);       // dentro do covil
    this.addNest(13, 4, 2.0);        // dentro do covil
    this.addNest(21, -3.5, 1.8);     // dentro do covil, atrás da mesa
  }

  #buildMato() {
    const bushes = [];
    const leaf = new THREE.IcosahedronGeometry(1, 0);
    const bushAt = (u, v, r) => {
      const g = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(leaf, mat(i % 2 ? '#2d6a4f' : '#1b4332', { flatShading: true }));
        const a = i * 1.26;
        m.position.set(Math.cos(a) * r * 0.45, 0.9 + (i % 2) * 0.6, Math.sin(a) * r * 0.45);
        m.scale.setScalar(r * 0.75);
        g.add(m);
      }
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.place(g, u, v, 0);
      bushes.push({ pos: this.layout.toWorld(u, v), radius: r * 0.8 });
    };
    // Arbustos altos (o jogador pode entrar neles para se esconder: não são sólidos)
    [[-16, -5, 2], [-16, 14, 2.2], [-10, -20, 2], [-8, 6, 2.4], [-2, -10, 2.2], [-1, 18, 2],
     [4, 2, 2], [6, -22, 1.8], [8, 13, 2.2], [-22, 22, 1.8], [-22, -12, 1.8], [22, 18, 2], [22, -18, 2]]
      .forEach(([u, v, r]) => bushAt(u, v, r));

    // Troncos caídos (sólidos baixos: é preciso saltar)
    for (const [u, v, len, rot] of [[-12, 0, 8, 0], [-4, -4, 6, 1.2], [0, 12, 7, 0.4], [-20, -2, 5, 1.5]]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, len, 10), mat('#6f4518'));
      log.rotation.set(0, 0, Math.PI / 2);
      const holder = new THREE.Group();
      holder.add(log);
      log.position.y = 0.4;
      this.place(holder, u, v, 0).rotation.y = rot;
      // Caixa de colisão aproximada (alinhada aos eixos)
      const p = this.layout.toWorld(u, v);
      const w = Math.abs(Math.cos(rot)) * len + 0.8, d = Math.abs(Math.sin(rot)) * len + 0.8;
      this.ctx.colliders.addCentered(p.x, p.z, w, d, 0.8);
    }
    // Árvores escuras à volta (decoração)
    for (const [u, v] of [[-23, 0], [-23, 10], [-18, -23], [0, -23], [0, 23], [-12, 23], [10, -23], [10, 23]]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 3, 6), mat('#3d2b1f'));
      this.place(trunk, u, v, 1.5);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2, 4, 7), mat('#1b4332', { flatShading: true }));
      this.place(crown, u, v, 4.5);
      const p = this.layout.toWorld(u, v);
      this.ctx.colliders.addCentered(p.x, p.z, 0.9, 0.9, 5);
    }
    return bushes;
  }

  #buildLair() {
    // Covil: paliçada de troncos com entrada virada para o corredor (-u)
    const wall = (u, v, du, dv) => this.solid(u, v, du, dv, 2.2, '#5c4033', { blockCamera: false });
    wall(17, 8, 12, 0.6);      // lado +v
    wall(17, -8, 12, 0.6);     // lado -v
    wall(23, 0, 0.6, 16);      // fundo
    wall(11, 5.5, 0.6, 5);     // frente (com abertura no meio)
    wall(11, -5.5, 0.6, 5);
    // Mesa com computadores (ecrãs virados para o Tio, que olha para a entrada)
    const { group, screens } = buildLairDesk();
    this.place(group, 16, 0, 0).rotation.y = Math.PI;
    const p = this.layout.toWorld(16, 0);
    this.ctx.colliders.addCentered(p.x, p.z, 5, 1.6, 1.1);
    this.screens = screens;
    // Cadeira do Tio
    this.solid(17.8, 0, 1.2, 1.2, 0.6, '#212529', { collide: false });
  }

  #buildHazards() {
    const mud = (pl) => {
      pl.addModifier(0.55, 2);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Lama! Estás todo sujo! 🟤', kind: 'bad' });
    };
    for (const [u, v] of [[-14, 6], [-6, -16], [2, 14], [6, -6], [-20, 16]]) this.addPatch(u, v, 3.2, 3.2, '#4a3222', mud, { cooldown: 2.5 });
  }

  // ── Partidas ─────────────────────────────────────
  /** O Tio quer pregar uma partida: se estiver no covil, vai lá pô-la a pé; senão aparece logo. */
  #prank(anger) {
    this.traps = this.traps.filter((t) => t.alive);
    if (this.traps.length >= TRAPS.max) return;
    const spot = this.#freeSpot();
    if (!spot) return;
    const g = this.guardian;
    if (!g.inPursuit && g.mode === 'computer') g.goPrank(spot, () => this.#placeTrap(spot, anger));
    else if (g.inPursuit) this.#placeTrap(spot, anger);
  }

  #freeSpot() {
    const pl = this.ctx.player;
    const free = TRAP_SPOTS
      .map(([u, v]) => this.layout.toWorld(u, v))
      .filter((p) => !this.traps.some((t) => t.alive && t.pos.distanceTo(p) < 1) && p.distanceTo(pl.pos) > 3);
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  #placeTrap(pos, anger) {
    this.traps = this.traps.filter((t) => t.alive);
    if (this.traps.length >= TRAPS.max) return;
    const pl = this.ctx.player;
    const kinds = ['banana', 'bucket', 'pum', 'horn'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const mesh = this.#trapMesh(kind);
    mesh.position.copy(pos);
    this.group.add(mesh);
    this.traps.push({ kind, pos, mesh, life: TRAPS.lifeSeconds, alive: true });
    if (this.layout.contains(pl.pos, 4) && anger > 0.4) bus.emit('toast', { text: '😈 O Tio está a preparar partidas!', kind: 'bad' });
  }

  #trapMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'banana') {
      const peel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 6, 12, Math.PI), mat('#ffd60a'));
      peel.rotation.x = -Math.PI / 2;
      peel.position.y = 0.08;
      g.add(peel);
    } else if (kind === 'bucket') {
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 5), mat('#6f4518'));
        post.position.set(s * 1.1, 1.4, 0);
        g.add(post);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.08), mat('#6f4518'));
      bar.position.y = 2.8;
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.5, 10), mat('#3a86ff'));
      bucket.position.y = 2.5;
      g.add(bar, bucket);
    } else if (kind === 'pum') {
      const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), mat('#ff70a6'));
      cushion.scale.y = 0.3;
      cushion.position.y = 0.12;
      g.add(cushion);
    } else {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 10, 1, true), mat('#ffbe0b', { side: THREE.DoubleSide }));
      horn.rotation.z = Math.PI / 2;
      horn.position.y = 0.3;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat('#d00000'));
      bulb.position.set(-0.35, 0.3, 0);
      g.add(horn, bulb);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  #trigger(trap) {
    const pl = this.ctx.player;
    trap.alive = false;
    this.group.remove(trap.mesh);
    switch (trap.kind) {
      case 'banana':
        pl.slip(3.6, 0.7);
        bus.emit('toast', { text: 'Uma casca de banana! 🍌', kind: 'bad' });
        this.ctx.audio.play('bad');
        break;
      case 'bucket':
        pl.addModifier(0.5, 2.5);
        pl.stun = Math.max(pl.stun, 0.6);
        bus.emit('toast', { text: 'SPLASH! Um balde de água! 💦', kind: 'bad' });
        this.ctx.audio.play('splash');
        break;
      case 'pum':
        bus.emit('toast', { text: 'PRRRT! Uma almofada de pum! 💨 O Tio ouviu!', kind: 'bad' });
        this.ctx.audio.play('bad');
        pl.noise = 2;
        this.guardian.startChase(5, 'Ahahah! 😂');
        break;
      case 'horn':
        pl.stun = Math.max(pl.stun, 0.9);
        bus.emit('toast', { text: 'BUZINAAA! 📯 Que susto!', kind: 'bad' });
        this.ctx.audio.play('warn');
        break;
    }
  }

  updateHazards(dt, t) {
    // Ecrãs do covil a piscar
    this.screens.forEach((s, i) => s.material.color.setHSL(((t * 0.3 + i * 0.17) % 1), 0.9, Math.floor(t * 4 + i) % 3 ? 0.45 : 0.25));
    const pl = this.ctx.player;
    for (const trap of this.traps) {
      if (!trap.alive) continue;
      trap.life -= dt;
      if (trap.life <= 0) { trap.alive = false; this.group.remove(trap.mesh); continue; }
      if (pl.state === 'play' && !pl.hidden && pl.pos.y < 0.5 && Math.hypot(pl.pos.x - trap.pos.x, pl.pos.z - trap.pos.z) < TRAPS.radius) this.#trigger(trap);
    }
  }
}
