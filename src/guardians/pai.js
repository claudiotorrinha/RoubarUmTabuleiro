// GUARDIÕES · Pai. Muda de atividade em ciclo (ícone por cima da cabeça, aviso 3 s antes):
// - 🎮 consola: sentado no sofá, só vê quem passar mesmo ao lado; quando perde
//   ("PERDI!") atira-se para trás e olha à volta durante 3 s;
// - 💻 portátil em reunião: não se levanta, mas a webcam vê a zona atrás dele
//   (o ecrã mostra-a em tempo real); correr/saltar perto dele = "Shhh!" (3.º aviso = apanhado);
// - ✂️ hora de cortar o cabelo: levanta-se com a máquina e persegue ativamente.
// Quando apanha: cadeira de barbeiro, a cadeira roda e o jogador sai com um corte maluco.
// Como todos os familiares, persegue quem lhe rouba um ovo (PersonGuardian).

import * as THREE from 'three';
import { PersonGuardian } from './person.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

export const PAI = {
  reaction: 0.35,
  cycle: ['game', 'laptop', 'haircut'],
  seconds: { game: 15, laptop: 15, haircut: 10 },
  warnSeconds: 3,
  icons: { game: '🎮', laptop: '💻', haircut: '✂️' },
  walkSpeed: 4,
  game: { sideRadius: 3, lostEvery: [5, 9], lostSeconds: 3, lostRadius: 10 },
  laptop: { camRange: 20, camHalfAngle: 0.42, noiseRadius: 9, maxWarnings: 3, warnCooldown: 1.2 },
};

function buildClippers() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.14), mat('#343a40'));
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.16), mat('#ced4da'));
  blade.position.y = -0.27;
  g.add(body, blade);
  return g;
}

export class Pai extends PersonGuardian {
  /** spots: { game: {pos, facing}, laptop: {pos, facing}, haircut: {pos, facing} }; webcam: { origin, dir } (XZ) */
  constructor(ctx, layout, spots, webcam, barberSeat) {
    super(ctx, layout, { familyKey: 'pai', homePos: spots.game.pos, homeFacing: spots.game.facing, reaction: PAI.reaction });
    this.spots = spots;
    this.webcam = webcam;
    this.barberSeat = barberSeat.clone();
    this.cycleIndex = 0;
    this.clippers = buildClippers();
    this.clippers.position.set(0, -0.7, 0.15);
    this.parts.armR.add(this.clippers);
    this.cape = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.05), mat('#ffffff'));
    this.cape.position.set(0, 1.0, -0.26);
    this.person.body.add(this.cape);
    this.idleClass = 'bubble icon';
    this.reset();
  }

  get cycleMode() { return PAI.cycle[this.cycleIndex]; }

  #spot(mode) { return this.spots[mode]; }

  onHome() {
    this.mode = this.cycleMode;
    this.modeTime = 0;
    this.warnings = 0;
    this.warnCooldown = 0;
    this.lostIn = this.#rand(...PAI.game.lostEvery);
    this.lostTime = 0;
    const s = this.#spot(this.mode);
    this.home.copy(s.pos);
    this.homeFacing = s.facing;
    this.group.rotation.y = s.facing;
    this.clippers.visible = this.cape.visible = this.mode === 'haircut';
  }

  #rand(a, b) { return a + Math.random() * (b - a); }

  /** Passa para a atividade seguinte: vai a andar até ao sítio dela. */
  #advance() {
    this.cycleIndex = (this.cycleIndex + 1) % PAI.cycle.length;
    const s = this.#spot(this.cycleMode);
    this.home.copy(s.pos);
    this.homeFacing = s.facing;
    this.mode = 'moving';
    this.modeTime = 0;
    this.clippers.visible = this.cape.visible = this.cycleMode === 'haircut';
    if (this.cycleMode === 'haircut') this.say('Está na hora de cortar esse cabelo! ✂️', 2.5);
  }

  /** Apanhou: vai à cadeira de barbeiro e sai com um corte maluco (ver main.js). */
  onCatch() {
    const phrase = this.randomPhrase();
    this.say(phrase, 2.5, { speak: false });
    bus.emit('player:caught', { guardian: this, phrase, haircut: { seat: this.barberSeat } });
  }

  /** Está o jogador na imagem da webcam (cone atrás do Pai)? */
  inWebcam(p) {
    const { origin, dir } = this.webcam;
    const dx = p.x - origin.x, dz = p.z - origin.z;
    const d = Math.hypot(dx, dz);
    if (d > PAI.laptop.camRange || d < 0.5) return false;
    const cos = (dx * dir.x + dz * dir.z) / d;
    return cos > Math.cos(PAI.laptop.camHalfAngle);
  }

  status() {
    if (this.inPursuit) {
      if (this.state === 'goHome' || this.state === 'lost') return { text: '👨 O Pai vai voltar ao que estava a fazer', bar: 1 };
      return { text: this.isThief() ? '😠 O Pai quer o ovo! Foge para a base!' : '✂️ O Pai quer cortar-te o cabelo! Foge!', bar: 1 };
    }
    const left = PAI.seconds[this.cycleMode] - this.modeTime;
    const warn = this.mode !== 'moving' && left < PAI.warnSeconds ? ' — vai mudar!' : '';
    switch (this.mode) {
      case 'game':
        return this.lostTime > 0
          ? { text: '😫 PERDI! O Pai está a olhar à volta!', bar: 0 }
          : { text: `🎮 O Pai está a jogar consola${warn}`, bar: left / PAI.seconds.game, hint: 'Só te vê se passares mesmo ao lado dele.' };
      case 'laptop':
        return { text: `💻 O Pai está numa reunião${warn}`, bar: left / PAI.seconds.laptop, hint: `Não passes atrás dele (a webcam vê!) e não corras. Avisos: ${this.warnings}/${PAI.laptop.maxWarnings}` };
      case 'haircut':
        return { text: `✂️ Hora de cortar o cabelo!${warn}`, bar: left / PAI.seconds.haircut, hint: 'É a fase mais perigosa!' };
      case 'moving':
        return { text: `${PAI.icons[this.cycleMode]} O Pai está a mudar de atividade`, bar: 1 };
    }
    return null;
  }

  update(dt, active) {
    super.update(dt, active);
    // Ícone da atividade por cima da cabeça (a piscar 3 s antes de mudar)
    if (this.inPursuit) { this.idleLabel = null; return; }
    const left = PAI.seconds[this.cycleMode] - this.modeTime;
    this.idleLabel = PAI.icons[this.cycleMode];
    this.idleClass = this.mode !== 'moving' && left < PAI.warnSeconds ? 'bubble icon blink' : 'bubble icon';
  }

  atHome(dt) {
    const pl = this.player;
    const avail = this.playerAvailable();
    const d = this.distToPlayer();
    this.modeTime += dt;

    if (this.mode === 'moving') {
      this.poseStand();
      this.person.body.rotation.x = 0;
      const left = this.travelTowards(this.home, PAI.walkSpeed, dt);
      this.walkAnim(dt, PAI.walkSpeed);
      if (left < 1.6) this.reset();
      return;
    }

    const modeLeft = PAI.seconds[this.mode] - this.modeTime;
    if (modeLeft <= PAI.warnSeconds && modeLeft + dt > PAI.warnSeconds && this.layout.contains(pl.pos, 2)) {
      bus.emit('toast', { text: `⚠️ O Pai vai mudar de atividade: ${PAI.icons[PAI.cycle[(this.cycleIndex + 1) % PAI.cycle.length]]}`, kind: 'bad' });
    }
    if (modeLeft <= 0) { this.#advance(); return; }

    switch (this.mode) {
      case 'game': {
        this.poseSit(0.6);
        this.parts.armL.rotation.x = this.parts.armR.rotation.x = -1.1 + Math.sin(this.modeTime * 14) * 0.05;  // comando
        if (this.lostTime > 0) {
          this.lostTime -= dt;
          this.person.body.rotation.x = -0.35;
          this.parts.head.rotation.y = Math.sin(this.lostTime * 3) * 0.9;
          if (avail && d < PAI.game.lostRadius) { this.person.body.rotation.x = 0; this.startChase(5, 'Estás de castigo!'); return; }
          if (this.lostTime <= 0) { this.person.body.rotation.x = 0; this.parts.head.rotation.y = 0; }
        } else {
          this.lostIn -= dt;
          if (this.lostIn <= 0) {
            this.lostIn = this.#rand(...PAI.game.lostEvery);
            this.lostTime = PAI.game.lostSeconds;
            this.say('PERDI! 😫', 1.5);
          }
        }
        if (avail && d < PAI.game.sideRadius) { this.person.body.rotation.x = 0; this.startChase(5, 'Pergunta à tua mãe!'); }
        break;
      }
      case 'laptop': {
        this.poseSit(0.6);
        this.parts.armL.rotation.x = this.parts.armR.rotation.x = -1.2;
        this.warnCooldown -= dt;
        if (avail && this.inWebcam(pl.pos)) {
          this.say('Apanhei-te na câmara! 📷', 2, { speak: false });
          this.onCatch();
          return;
        }
        if (avail && d < PAI.laptop.noiseRadius && pl.noise >= 1 && this.warnCooldown <= 0) {
          this.warnings++;
          this.warnCooldown = PAI.laptop.warnCooldown;
          this.ctx.audio.play('warn');
          if (this.warnings >= PAI.laptop.maxWarnings) { this.onCatch(); return; }
          this.say(`Shhh, estou numa reunião! (${this.warnings}/${PAI.laptop.maxWarnings})`, 1.8);
        }
        break;
      }
      case 'haircut': {
        this.poseStand();
        if (avail) {
          // Persegue até ao fim desta fase; depois vai para o sofá (próxima atividade)
          const remaining = Math.max(1, modeLeft);
          this.cycleIndex = (this.cycleIndex + 1) % PAI.cycle.length;
          const s = this.#spot(this.cycleMode);
          this.home.copy(s.pos);
          this.homeFacing = s.facing;
          this.startChase(remaining, null);
          return;
        }
        // Sem ninguém por perto: espera na barbearia a estalar a máquina
        this.parts.armR.rotation.x = -1.3 + Math.sin(this.modeTime * 10) * 0.1;
        break;
      }
    }
  }
}
