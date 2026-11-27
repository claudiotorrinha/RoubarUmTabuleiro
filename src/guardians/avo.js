// GUARDIÕES · Avó. Mecânica "Come mais um bocadinho!": não castiga ninguém.
// Se apanha o jogador dá-lhe um abraço e um bolo: o ovo cai (volta ao ninho) e o
// jogador fica "cheio" (mais lento uns segundos), mas não volta à entrada da zona.
// Vai atrás de quem lhe rouba ovos e de quem lhe tira os bolos.
// Em casa, mexe a panela no fogão e de vez em quando vai à mesa e volta.

import * as THREE from 'three';
import { PersonGuardian } from './person.js';
import { bus } from '../core/events.js';
import { pick } from '../core/rng.js';

export const AVO = {
  reaction: 0.45,
  fullSlow: 0.5,          // "cheio": velocidade x0.5…
  fullSeconds: 5,         // …durante 5 s
  strollEvery: [10, 16],  // de quantos em quantos segundos vai à mesa
  cakeChaseSeconds: 6,
};

const HUG_TEXTS = ['Come mais um bocadinho! 🍰', 'Anda cá dar um beijinho à avó! 😘', 'Queres comer mais qualquer coisa? 🥧'];

export class Avo extends PersonGuardian {
  constructor(ctx, layout, homePos, tablePos) {
    super(ctx, layout, { familyKey: 'avo', homePos, homeFacing: Math.PI / 2, reaction: AVO.reaction });   // virada para o fogão
    this.tablePos = tablePos.clone();
    this.reset();
  }

  onHome() {
    this.mode = 'cook';
    this.modeTime = 0;
    this.strollIn = AVO.strollEvery[0] + Math.random() * (AVO.strollEvery[1] - AVO.strollEvery[0]);
  }

  /** Abraço + bolo: o ovo volta ao ninho e o jogador fica cheio (sem voltar à base). */
  onCatch() {
    const text = pick(HUG_TEXTS).replaceAll('{nome}', this.ctx.profile.name);
    this.say(text, 2.5, { speak: false });
    bus.emit('player:caught', { guardian: this, phrase: text, soft: { slow: AVO.fullSlow, seconds: AVO.fullSeconds } });
    this.setState('lost');
  }

  /** Alguém tirou um bolo. */
  cakeTaken() {
    this.startChase(AVO.cakeChaseSeconds, 'Esse bolo é para o lanche! 🍰');
  }

  status() {
    if (this.inPursuit) {
      if (this.state === 'goHome' || this.state === 'lost') return { text: '👵 A Avó vai voltar para o fogão', bar: 1 };
      return { text: this.isThief() ? '🤗 A Avó quer o ovo… e dar-te um abraço! Foge!' : '🤗 A Avó vem aí com um bolo!', bar: 1 };
    }
    return { text: '🍲 A Avó está a cozinhar', bar: 1, hint: 'Os bolos dão velocidade… mas a Avó vai atrás de ti!' };
  }

  atHome(dt) {
    this.modeTime += dt;
    this.poseStand();
    if (this.mode === 'cook') {
      // Mexer a panela
      this.parts.armR.rotation.x = -1.2 + Math.sin(this.modeTime * 5) * 0.25;
      this.parts.armR.rotation.z = Math.cos(this.modeTime * 5) * 0.2;
      this.parts.armL.rotation.x = 0;
      this.parts.legL.rotation.x = this.parts.legR.rotation.x = 0;
      if (this.modeTime > this.strollIn) { this.mode = 'toTable'; this.modeTime = 0; }
    } else if (this.mode === 'toTable') {
      const left = this.travelTowards(this.tablePos, 2.4, dt);
      this.walkAnim(dt, 2.4);
      if (left < 0.4 || this.modeTime > 12) { this.mode = 'atTable'; this.modeTime = 0; }
    } else if (this.mode === 'atTable') {
      this.parts.armL.rotation.x = this.parts.armR.rotation.x = -0.8;
      if (this.modeTime > 2.5) { this.mode = 'back'; this.modeTime = 0; }
    } else if (this.mode === 'back') {
      const left = this.travelTowards(this.home, 2.4, dt);
      this.walkAnim(dt, 2.4);
      if (left < 0.3 || this.modeTime > 12) this.reset();
    }
  }
}

export function buildCake() {
  const g = new THREE.Group();
  const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 16), m('#ffffff'));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), m('#c9844a'));
  base.position.y = 0.18;
  const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 16), m('#ffafcc'));
  icing.position.y = 0.36;
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m('#d00000'));
  cherry.position.y = 0.48;
  g.add(plate, base, icing, cherry);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
