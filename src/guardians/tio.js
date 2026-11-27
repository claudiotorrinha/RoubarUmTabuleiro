// GUARDIÕES · Tio (boss final). O mais rápido e o mais atento de todos.
// - Ralhete: grita ("Ó PEDRO!!") e a onda de som empurra o jogador para trás.
// - Partidas: espalha armadilhas pelo mato (a zona trata delas: cascas de banana,
//   baldes de água, almofadas de pum, buzinas).
// - Atazanar: aparece de surpresa atrás de um arbusto ("BUH!").
// - Paciência: barra que desce a cada ovo roubado; quanto mais irritado, mais
//   rápido e mais partidas faz. Volta a encher com o tempo.
// Os arbustos escondem o jogador (a não ser que o Tio esteja mesmo ao lado).
// Como todos os familiares, persegue quem lhe rouba um ovo (PersonGuardian).

import * as THREE from 'three';
import { PersonGuardian } from './person.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

export const TIO = {
  reaction: 0.25,
  patienceLossPerEgg: 35,
  patienceRegen: 4,             // por segundo
  angerSpeed: 0.45,             // +45% de velocidade com a paciência a zero
  sightRadius: 13, sightHalfAngle: 0.7,
  hearRadius: 8,
  bushSeeThrough: 4,            // dentro de um arbusto, só te vê se estiver a menos disto
  shout: { radius: 11, push: 6, cooldown: 8 },
  boo: { cooldown: 22, chancePerSecond: 0.35, nearBush: 4.5 },
  prankEvery: 9,                // segundos (menos quando está irritado)
  prankWalkSpeed: 4.5,          // a ir pôr partidas pelo mato
  seenChaseSeconds: 7,
};

export class Tio extends PersonGuardian {
  patience = 100;

  /** bushes: [{ pos, radius }]; onPrank(anger): a zona põe uma armadilha. */
  constructor(ctx, layout, homePos, bushes, onPrank) {
    super(ctx, layout, { familyKey: 'tio', homePos, homeFacing: Math.PI, reaction: TIO.reaction, spotRadius: 18, catchDistance: 1.6 });
    this.bushes = bushes;
    this.onPrank = onPrank;
    this.shoutCooldown = 3;
    this.booCooldown = 10;
    this.prankIn = 4;
    this.reset();
  }

  get anger() { return 1 - this.patience / 100; }

  get chaseSpeed() { return super.chaseSpeed * (1 + TIO.angerSpeed * this.anger); }

  /** O jogador está escondido num arbusto (e o Tio não está mesmo ao lado)? */
  concealed() {
    const p = this.player.pos;
    return this.distToPlayer() > TIO.bushSeeThrough && this.bushes.some((b) => Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < b.radius);
  }

  playerAvailable() { return super.playerAvailable() && !this.concealed(); }
  thiefReachable() { return super.thiefReachable() && !this.concealed(); }

  onHome() {
    this.mode = 'computer';
    this.modeTime = 0;
  }

  onEggStolen() {
    this.patience = Math.max(0, this.patience - TIO.patienceLossPerEgg);
    super.onEggStolen();
  }

  /** Ralhete: balão enorme e onda de som que empurra o jogador. */
  #shout() {
    const pl = this.player;
    this.shoutCooldown = TIO.shout.cooldown * (1 - 0.4 * this.anger);
    this.say(`Ó ${this.ctx.profile.name.toUpperCase()}!!`, 1.8, { cls: 'bubble big' });
    this.ctx.audio.play('caught');
    const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
    pl.slide = { vx: (dx / d) * TIO.shout.push / 0.5, vz: (dz / d) * TIO.shout.push / 0.5, time: 0.5 };
    pl.stun = Math.max(pl.stun, 0.6);
    this.#wave();
    bus.emit('toast', { text: '📢 O ralhete do Tio empurrou-te!', kind: 'bad' });
  }

  #wave() {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32),
      new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.9 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(this.pos).setY(1.5);
    this.ctx.scene.add(ring);
    let t = 0;
    const grow = () => {
      t += 1 / 60;
      ring.scale.setScalar(1 + t * 22);
      ring.material.opacity = Math.max(0, 0.9 - t * 1.6);
      if (t < 0.6) requestAnimationFrame(grow); else { this.ctx.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); }
    };
    grow();
  }

  /** "BUH!": aparece atrás do arbusto mais perto do jogador. */
  #boo(bush) {
    const pl = this.player;
    const dx = bush.pos.x - pl.pos.x, dz = bush.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1;
    // do outro lado do arbusto (em relação ao jogador)
    this.pos.set(bush.pos.x + (dx / d) * (bush.radius + 0.6), 0, bush.pos.z + (dz / d) * (bush.radius + 0.6));
    this.ctx.colliders.resolve(this.pos, this.radius);
    this.faceTowards(pl.pos, 1, 100);
    this.say('BUH! 👻', 1.6, { cls: 'bubble big' });
    this.ctx.audio.play('warn');
    pl.stun = Math.max(pl.stun, 0.7);
    this.booCooldown = TIO.boo.cooldown;
    this.startChase(5, null);
  }

  status() {
    const bar = this.patience / 100;
    if (this.inPursuit) {
      if (this.state === 'goHome' || this.state === 'lost') return { text: '🌲 O Tio voltou para o covil', bar, hint: 'Paciência do Tio' };
      return { text: this.isThief() ? '😡 O Tio quer o ovo! FOGE!' : '😡 O Tio vem aí!', bar, hint: 'Paciência do Tio' };
    }
    if (this.away) return { text: '😈 O Tio saiu do covil para pregar partidas!', bar, hint: 'É agora: os melhores ovos estão no covil!' };
    return { text: '💻 O Tio está no covil', bar, hint: `Paciência do Tio${this.anger > 0.5 ? ' — está MUITO irritado!' : ''}` };
  }

  update(dt, active) {
    // A paciência volta a encher com o tempo, mesmo longe
    this.patience = Math.min(100, this.patience + TIO.patienceRegen * dt);
    super.update(dt, active);
  }

  think(dt) {
    // Partidas acontecem também durante perseguições
    this.shoutCooldown -= dt;
    this.booCooldown -= dt;
    this.prankIn -= dt;
    if (this.prankIn <= 0) {
      this.prankIn = TIO.prankEvery * (1 - 0.6 * this.anger);
      this.onPrank(this.anger);
    }
    // Ralhete só quando está no covil (empurra o intruso para trás, para longe dele)
    if (this.shoutCooldown <= 0 && !this.inPursuit && this.playerAvailable() && this.distToPlayer() < TIO.shout.radius) {
      this.#shout();
    }
    super.think(dt);
  }

  /** Sai do covil para pôr uma partida em `spot`; `done()` põe a armadilha quando lá chega. */
  goPrank(spot, done) {
    this.mode = 'prank';
    this.modeTime = 0;
    this.prankTarget = spot;
    this.prankDone = done;
    this.say('Hehehe… 😈', 1.4, { speak: false });
  }

  /** Está a pôr partidas pelo mato (o covil fica vazio: é a altura de roubar os melhores ovos!). */
  get away() { return this.mode === 'prank' || this.mode === 'back'; }

  atHome(dt) {
    const pl = this.player;
    this.modeTime += dt;
    if (this.mode === 'prank' || this.mode === 'back') {
      this.poseStand();
      const target = this.mode === 'prank' ? this.prankTarget : this.home;
      const left = this.travelTowards(target, TIO.prankWalkSpeed, dt);
      this.walkAnim(dt, TIO.prankWalkSpeed);
      if (this.mode === 'prank' && (left < 1 || this.modeTime > 15)) {
        this.prankDone?.();
        this.mode = 'back';
        this.modeTime = 0;
      } else if (this.mode === 'back' && (left < 1.6 || this.modeTime > 20)) {
        this.reset();
        return;
      }
    } else {
      this.poseSit(0.6);
      this.parts.armL.rotation.x = this.parts.armR.rotation.x = -1.2 + Math.sin(this.modeTime * 16) * 0.06;   // a teclar
      // Olha de vez em quando para os lados (é o mais atento)
      this.parts.head.rotation.y = Math.sin(this.modeTime * 0.8) * 0.8;
    }
    const att = this.difficulty.attention;
    if (!this.playerAvailable()) return;
    const d = this.distToPlayer();
    // Vê em frente (cone largo, rodando a cabeça) e ouve barulho
    const look = this.group.rotation.y + this.parts.head.rotation.y;
    let diff = Math.atan2(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) - look;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const sees = d < TIO.sightRadius * att && Math.abs(diff) < TIO.sightHalfAngle;
    const hears = d < TIO.hearRadius * att && pl.noise >= 1;
    if (sees || hears) { this.startChase(TIO.seenChaseSeconds, this.randomPhrase()); return; }
    // BUH!: o jogador está perto de um arbusto (sem estar lá dentro)
    if (this.booCooldown <= 0 && Math.random() < TIO.boo.chancePerSecond * dt) {
      const p = pl.pos;
      const bush = this.bushes.find((b) => {
        const db = Math.hypot(p.x - b.pos.x, p.z - b.pos.z);
        return db > b.radius && db < b.radius + TIO.boo.nearBush;
      });
      if (bush) this.#boo(bush);
    }
  }
}

/** Covil: mesa com computadores e ecrãs a piscar. Devolve os ecrãs (para piscar). */
export function buildLairDesk() {
  const g = new THREE.Group();
  const desk = new THREE.Mesh(new THREE.BoxGeometry(5, 0.15, 1.6), mat('#3d2b1f'));
  desk.position.y = 1;
  g.add(desk);
  for (const x of [-2.2, 2.2]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1, 1.4), mat('#3d2b1f'));
    leg.position.set(x, 0.5, 0);
    g.add(leg);
  }
  const screens = [];
  [[-1.6, 0.9], [0, 1.1], [1.6, 0.9], [-0.8, 2.1], [0.8, 2.1]].forEach(([x, y], i) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), mat('#111111'));
    frame.position.set(x, 1.1 + y * 0.9, 0.5);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.75), new THREE.MeshBasicMaterial({ color: '#00ff88' }));
    scr.position.set(0, 0, -0.05);
    scr.rotation.y = Math.PI;
    frame.add(scr);
    screens.push(scr);
    g.add(frame);
    if (i < 3) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.8), mat('#212529'));
      tower.position.set(x, 0.4, -0.3);
      g.add(tower);
    }
  });
  g.traverse((o) => { if (o.isMesh && o.material.type !== 'MeshBasicMaterial') o.castShadow = true; });
  return { group: g, screens };
}
