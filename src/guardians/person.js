// GUARDIÕES · familiar (pessoa em blocos). Base comum das zonas 2–8:
// - boneco a partir de CONFIG.family (placeholders até haver o aspeto real);
// - poses sentado/de pé e animação de andar;
// - perseguição ao ladrão (regra geral do jogo): quando lhe roubam um ovo, reage,
//   persegue pelo corredor até apanhar o jogador ou ele chegar à base, vai buscar
//   ovos largados e volta ao seu lugar;
// - perseguições "normais" (sem ovo) dentro da zona, por uns segundos.
// Cada familiar implementa a sua mecânica em `home(dt)` (o que faz quando está no seu lugar).

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { Guardian } from './guardian.js';
import { buildPerson, animateWalk } from '../player/avatar.js';
import { buildModelPerson } from './modelPerson.js';

const GUARDIAN_SCALE = 2.7;   // escala dos familiares (o boneco do jogador tem escala 1)
const CHASE_STATES = new Set(['alert', 'chase', 'fetch', 'lost', 'goHome']);

export class PersonGuardian extends Guardian {
  walkPhase = 0;
  chasingThief = false;
  chaseUntil = 0;           // perseguição sem ovo: segundos que faltam

  /**
   * opts: { familyKey, homePos, homeFacing, scale, reaction, catchDistance, returnSpeed, spotRadius }
   */
  constructor(ctx, layout, opts) {
    const look = CONFIG.family[opts.familyKey];
    // Gigantes: pelo menos o dobro da altura do jogador (~2,2 m) — o mais baixo (Bisavó) fica com ~4,8 m
    const scale = opts.scale ?? GUARDIAN_SCALE;
    super(ctx, layout, { name: look.name, phrases: layout.cfg.phrases, radius: 0.6, headHeight: 2.05 * scale * (look.heightMult ?? 1) + 0.9 });
    this.opts = { reaction: 0.45, catchDistance: 1.5, returnSpeed: 9.6, spotRadius: 14, ...opts, scale };
    // Modelo 3D (pack CUTES) se estiver carregado; senão, o boneco de blocos
    this.person = (look.model && buildModelPerson(look, this.opts.scale * (look.heightMult ?? 1))) || buildPerson({ ...look }, this.opts.scale * (look.heightMult ?? 1));
    this.group.add(this.person.group);
    this.home = opts.homePos.clone();
    this.homeFacing = opts.homeFacing ?? Math.PI;
  }

  get parts() { return this.person.parts; }
  get busy() { return CHASE_STATES.has(this.state); }
  /** O guardião está ocupado com uma perseguição/regresso (a mecânica da zona fica em pausa). */
  get inPursuit() { return CHASE_STATES.has(this.state); }

  reset() {
    this.pos.copy(this.home);
    this.group.rotation.y = this.homeFacing;
    this.chasingThief = false;
    this.chaseUntil = 0;
    this.setState('home');
    this.onHome?.();
  }

  // ── Poses ─────────────────────────────────────────
  poseStand() {
    const p = this.parts;
    this.person.body.position.y = 0;
    p.legL.rotation.x = p.legR.rotation.x = 0;
    p.head.rotation.x = 0;
    p.armL.rotation.z = p.armR.rotation.z = 0;
  }

  poseSit(seatY = 0.55) {
    const p = this.parts;
    this.person.body.position.y = seatY - 0.72 * this.opts.scale;
    p.legL.rotation.x = p.legR.rotation.x = -Math.PI / 2;
  }

  walkAnim(dt, speed) {
    this.walkPhase += dt * speed * 1.6;
    if (this.person.isModel) { animateWalk(this.parts, 0, 0); this.movedSpeed = speed; }   // o modelo tem animação própria
    else animateWalk(this.parts, this.walkPhase, Math.min(1, speed / 4));
  }

  update(dt, active) {
    this.movedSpeed = 0;
    super.update(dt, active);
    if (this.person.isModel) {
      this.person.setGait(this.movedSpeed);
      this.person.update(dt);
    }
  }

  // ── Perseguições ──────────────────────────────────
  onEggStolen() {
    if (this.state === 'chase' || this.state === 'alert') { this.chasingThief = true; return; }
    this.chasingThief = true;
    this.setState('alert');
    this.say(this.randomPhrase(), 1.8);
    this.ctx.audio.play('warn');
  }

  /** Começa uma perseguição sem ovo (ex.: tirou um bolo, foi visto) durante `seconds`. */
  startChase(seconds, text = null) {
    if (this.inPursuit) return;
    this.chasingThief = false;
    this.chaseUntil = seconds;
    this.setState('alert');
    if (text) this.say(text, 1.8);
  }

  /** O que acontece ao apanhar (por omissão: volta à entrada da zona). A Avó muda isto. */
  onCatch() { this.catchPlayer(); }

  /** Trata dos estados de perseguição. Devolve true se tratou do frame. */
  pursue(dt) {
    const pl = this.player;
    switch (this.state) {
      case 'alert':
        this.poseStand();
        this.faceTowards(pl.pos, dt);
        if (this.stateTime > this.opts.reaction) this.setState('chase');
        return true;
      case 'chase': {
        const loose = this.ctx.nests.looseFrom(this.layout.index);
        if (this.chasingThief && !this.isThief() && loose) {
          this.fetchTarget = loose;
          this.setState('fetch');
          this.say('O meu ovo!', 1.5, { speak: false });
          return true;
        }
        if (this.isThief()) this.chasingThief = true;
        const can = this.chasingThief ? this.thiefReachable() : this.playerAvailable();
        this.chaseUntil -= dt;
        if (!can || (!this.chasingThief && this.chaseUntil <= 0)) {
          const safe = this.chasingThief && pl.state === 'play' && !pl.hidden && this.ctx.base.contains(pl.pos, 0.5);
          this.say(safe ? 'Ai, escapaste-me!' : '❓', 1.6, { speak: false });
          this.setState('lost');
          return true;
        }
        const speed = this.chaseSpeed * (this.chasingThief ? 1 : 0.85);
        this.travelTowards(pl.pos, speed, dt);
        this.walkAnim(dt, speed);
        if (this.distToPlayer() < this.opts.catchDistance) this.onCatch();
        return true;
      }
      case 'fetch': {
        const item = this.fetchTarget;
        if (!item || !this.ctx.nests.loose.includes(item)) {
          if (this.isThief()) { this.chasingThief = true; this.setState('chase'); } else this.setState('goHome');
          return true;
        }
        const left = this.travelTowards(item.mesh.position, this.chaseSpeed, dt);
        this.walkAnim(dt, this.chaseSpeed);
        if (left < 1.3) {
          this.ctx.nests.returnLoose(item);
          this.say('Este é meu! 😊', 1.6, { speak: false });
          this.setState('goHome');
        }
        return true;
      }
      case 'lost':
        animateWalk(this.parts, 0, 0);
        if (this.stateTime > 1.4) this.setState('goHome');
        return true;
      case 'goHome': {
        if (this.stateTime > 1 && this.thiefReachable() && this.distToPlayer() < this.opts.spotRadius) {
          this.chasingThief = true;
          this.setState('alert');
          this.say('Ah, estás aí!', 1.2, { speak: false });
          return true;
        }
        const left = this.travelTowards(this.home, this.opts.returnSpeed, dt);
        this.walkAnim(dt, this.opts.returnSpeed);
        // o lugar pode estar dentro de um móvel (cadeira, poltrona): perto chega; e se encravar, volta ao lugar
        if (left < 1.6 || this.homeStuck(left, dt)) this.reset();
        return true;
      }
    }
    return false;
  }

  think(dt) {
    if (this.pursue(dt)) return;
    this.atHome(dt);
  }

  /** Mecânica própria do familiar quando está no seu lugar (estado 'home' e sub-estados). */
  atHome(dt) {}

  status() { return null; }
}
