// GUARDIÕES · classe base. Cada guardião concreto implementa think(dt).
// Trata de: balões de fala, apanhar o jogador, mover-se com colisões (seguindo
// as aberturas do corredor), perseguir quem rouba um ovo da zona e estado para o HUD.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { pick } from '../core/rng.js';

const tmp = new THREE.Vector3();

export class Guardian {
  state = 'idle';
  stateTime = 0;
  bubbleTime = 0;

  constructor(ctx, layout, { name, phrases, radius = 0.7, headHeight = 2.4 }) {
    this.ctx = ctx;
    this.layout = layout;
    this.name = name;
    this.phrases = phrases;
    this.radius = radius;
    this.headHeight = headHeight;
    this.group = new THREE.Group();
    ctx.scene.add(this.group);
    this.pos = this.group.position;
    this.bubbleId = `bubble:${layout.index}`;
  }

  get difficulty() {
    return CONFIG.game.difficulty[this.ctx.profile.settings.difficulty] ?? CONFIG.game.difficulty.normal;
  }

  get player() { return this.ctx.player; }

  distToPlayer() {
    const p = this.player.pos;
    return Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
  }

  /**
   * O jogador está dentro da zona e visível (não escondido, não a nadar…).
   * Quem foge com um ovo de OUTRA zona é ignorado: não dá para parar a meio de uma
   * fuga, e seria injusto ser apanhado pela Bisavó a fugir do Avô Batista.
   */
  playerAvailable() {
    const pl = this.player;
    if (pl.carrying && pl.carrying.nest.zone !== this.layout.index) return false;
    if (this.disguised()) return false;
    return pl.state === 'play' && !pl.hidden && this.layout.contains(pl.pos, -0.5);
  }

  /** Disfarce da Loja ativo: os guardiões não veem o jogador. */
  disguised() { return (this.ctx.profile?.boosts?.disguise ?? 0) > 0; }

  /** O jogador leva um ovo desta zona. */
  isThief() {
    return this.player.carrying?.nest.zone === this.layout.index;
  }

  /** Pode continuar a perseguir o ladrão: visível e fora da base (a base é segura). */
  thiefReachable() {
    const pl = this.player;
    return this.isThief() && !this.disguised() && pl.state === 'play' && !pl.hidden && !this.ctx.base.contains(pl.pos, 0.5);
  }

  /**
   * Velocidade de perseguição: a de um jogador com a velocidade recomendada da zona,
   * vezes guardianChaseFactor. Quem tem menos velocidade é apanhado depressa.
   */
  get chaseSpeed() {
    const g = CONFIG.game;
    const v = g.walkBase + Math.sqrt(Math.max(this.layout.cfg.minSpeed, g.startSpeed)) * g.walkPerSqrtSpeed;
    return v * (this.layout.cfg.chaseFactor ?? g.guardianChaseFactor) * this.difficulty.guardianSpeed;
  }

  /** Está ocupado (acordado a perseguir/regressar): continua a pensar mesmo longe da zona. */
  get busy() { return false; }

  /** Chamado quando o jogador apanha um ovo desta zona. */
  onEggStolen() {}

  /** Anda em direção a um ponto passando pelas aberturas do corredor. Devolve a distância até ao ponto final. */
  travelTowards(target, speed, dt) {
    const wp = this.ctx.map.waypoint(this.pos, target);
    this.moveTowards(wp, speed, dt);
    return Math.hypot(target.x - this.pos.x, target.z - this.pos.z);
  }

  /**
   * A voltar para casa sem se aproximar (encravado num móvel, por exemplo): true ao fim de
   * 2,5 s sem ganhar 0,5 m. Quem chama põe o guardião logo no seu lugar.
   */
  homeStuck(left, dt) {
    if (this.stateTime < dt * 1.5 || this.homeBest == null || left < this.homeBest - 0.5) { this.homeBest = left; this.homeStall = 0; return false; }
    this.homeStall += dt;
    return this.homeStall > 2.5;
  }

  setState(s) {
    // Começou a perseguir: "!" para o jogador saber que foi visto
    if (s === 'chase' && this.state !== 'chase' && this.ctx.player?.state === 'play') this.ctx.audio?.play('alert');
    this.state = s;
    this.stateTime = 0;
  }

  /** Mostra um balão de fala (e lê em voz alta se essa opção estiver ligada). */
  say(text, seconds = 2.5, { speak = true, cls = 'bubble' } = {}) {
    const t = text.replaceAll('{nome}', this.ctx.profile.name);
    this.bubble = { text: t, cls };
    this.bubbleTime = seconds;
    if (speak) this.ctx.speech.say(t);
  }

  randomPhrase() { return pick(this.phrases).replaceAll('{nome}', this.ctx.profile.name); }

  /**
   * Anda em direção a um ponto. Devolve a distância restante.
   * Desvio simples: se um móvel não o deixa avançar, contorna-o para o lado
   * durante uns instantes (sem pathfinding).
   */
  moveTowards(target, speed, dt) {
    tmp.set(target.x - this.pos.x, 0, target.z - this.pos.z);
    const d = tmp.length();
    if (d > 0.01) {
      tmp.multiplyScalar(1 / d);
      if (this.detour > 0) {
        this.detour -= dt;
        const s = this.detourSide;
        const x = tmp.x, z = tmp.z;
        tmp.set(x * 0.3 - z * s, 0, z * 0.3 + x * s).normalize();
      }
      const step = Math.min(d, speed * dt);
      const bx = this.pos.x, bz = this.pos.z;
      this.pos.x += tmp.x * step;
      this.pos.z += tmp.z * step;
      this.ctx.colliders.resolve(this.pos, this.radius);
      const moved = Math.hypot(this.pos.x - bx, this.pos.z - bz);
      // Encravado: avançou menos de 30% do previsto durante 0,25 s
      this.stuckTime = moved < step * 0.3 && step > 0.001 ? (this.stuckTime ?? 0) + dt : 0;
      if (this.stuckTime > 0.25 && !(this.detour > 0)) {
        this.detourSide = this.detourSide === 1 ? -1 : 1;
        this.detour = 0.8;
        this.stuckTime = 0;
      }
      this.faceTowards(this.pos.clone().add(tmp), dt);
    }
    return d;
  }

  faceTowards(target, dt, rate = 10) {
    const want = Math.atan2(target.x - this.pos.x, target.z - this.pos.z);
    let diff = want - this.group.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.group.rotation.y += diff * Math.min(1, dt * rate);
  }

  /** Apanhou o jogador: o jogo trata da animação, do ovo e do regresso à entrada. */
  catchPlayer() {
    const phrase = this.randomPhrase();
    this.say(phrase, 2.5, { speak: false });
    bus.emit('player:caught', { guardian: this, phrase });
  }

  /** Chamado quando o jogador reaparece à entrada, para o guardião voltar ao normal. */
  reset() {}

  /** Texto e barra (0..1) para o HUD quando o jogador está na zona. */
  status() { return null; }

  update(dt, active) {
    if (active) this.think(dt);
    this.stateTime += dt;
    if (this.bubbleTime > 0) {
      this.bubbleTime -= dt;
      this.ctx.labels.set(this.bubbleId, tmp.copy(this.pos).setY(this.pos.y + this.headHeight), this.bubble.text, this.bubble.cls);
      if (this.bubbleTime <= 0) this.ctx.labels.remove(this.bubbleId);
    } else if (this.idleLabel) {
      this.ctx.labels.set(this.bubbleId, tmp.copy(this.pos).setY(this.pos.y + this.headHeight), this.idleLabel, this.idleClass ?? 'bubble zzz');
    } else {
      this.ctx.labels.remove(this.bubbleId);
    }
  }

  think() {}
}
