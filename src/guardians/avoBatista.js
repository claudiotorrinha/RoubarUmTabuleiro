// GUARDIÕES · Avô Batista. Mecânica "altura e perseguição em reta":
// persegue com o carrinho de mão — muito rápido em linha reta e lento a virar,
// por isso foge-se em zigue-zague entre as filas da horta. O espantalho "vê" o
// jogador e chama o avô. Em casa está a trabalhar na betoneira.
// Como todos os familiares, persegue quem lhe rouba um ovo (PersonGuardian).

import * as THREE from 'three';
import { PersonGuardian } from './person.js';
import { mat } from '../world/instancing.js';

export const BATISTA = {
  reaction: 0.5,
  turnRate: 1.5,          // rad/s: vira devagar com o carrinho
  straightBoost: 1.25,    // em reta vai mais depressa do que a velocidade de perseguição normal
  turnSlow: 0.35,         // a virar muito vai bem mais devagar
  calledChaseSeconds: 7,  // quando o espantalho o chama
};

function buildWheelbarrow() {
  const g = new THREE.Group();
  const tub = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 1.1), mat('#2a9d8f'));
  tub.position.set(0, 0.6, 0.95);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.12, 12), mat('#222222'));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.25, 1.55);
  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.3), mat('#8d6e63'));
    handle.position.set(0.35 * s, 0.75, 0.45);
    handle.rotation.x = 0.15;
    g.add(handle);
  }
  g.add(tub, wheel);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class AvoBatista extends PersonGuardian {
  constructor(ctx, layout, homePos) {
    super(ctx, layout, { familyKey: 'avoBatista', homePos, homeFacing: Math.PI / 2, reaction: BATISTA.reaction, catchDistance: 1.9 });
    this.cart = buildWheelbarrow();
    this.group.add(this.cart);
    this.heading = this.homeFacing;
    this.reset();
  }

  onHome() {
    this.mode = 'work';
    this.modeTime = 0;
    this.heading = this.homeFacing;
  }

  /** O espantalho viu o jogador. */
  called() {
    this.startChase(BATISTA.calledChaseSeconds, 'Pisaste-me as couves!');
  }

  onEggStolen() {
    this.heading = this.group.rotation.y;
    super.onEggStolen();
  }

  /** Com o carrinho: vira devagar, muito rápido em reta. Fora de perseguições anda normalmente. */
  travelTowards(target, speed, dt) {
    if (this.state !== 'chase' && this.state !== 'fetch') return super.travelTowards(target, speed, dt);
    const wp = this.ctx.map.waypoint(this.pos, target);
    const want = Math.atan2(wp.x - this.pos.x, wp.z - this.pos.z);
    let diff = want - this.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const maxTurn = BATISTA.turnRate * dt;
    this.heading += Math.max(-maxTurn, Math.min(maxTurn, diff));
    const align = Math.cos(diff);
    const v = speed * (align > 0.92 ? BATISTA.straightBoost : align > 0.4 ? 0.7 : BATISTA.turnSlow);
    const bx = this.pos.x, bz = this.pos.z;
    this.pos.x += Math.sin(this.heading) * v * dt;
    this.pos.z += Math.cos(this.heading) * v * dt;
    this.ctx.colliders.resolve(this.pos, this.radius);
    // Bateu em algo: vira para o lado
    if (Math.hypot(this.pos.x - bx, this.pos.z - bz) < v * dt * 0.3) this.heading += (Math.random() < 0.5 ? 1 : -1) * 0.8 * dt * 4;
    this.group.rotation.y = this.heading;
    return Math.hypot(target.x - this.pos.x, target.z - this.pos.z);
  }

  status() {
    if (this.inPursuit) {
      if (this.state === 'goHome' || this.state === 'lost') return { text: '👷 O Avô Batista vai voltar para a obra', bar: 1 };
      return { text: this.isThief() ? '🛒 O Avô Batista vem de carrinho! Foge aos ziguezagues!' : '🛒 O Avô vem aí de carrinho!', bar: 1, hint: 'Em reta é muito rápido, mas vira devagar.' };
    }
    return { text: '👷 O Avô Batista está na obra', bar: 1, hint: 'Cuidado com o espantalho: se te vê, chama o avô!' };
  }

  atHome(dt) {
    this.modeTime += dt;
    this.poseStand();
    // A trabalhar na betoneira: pá para cima e para baixo
    const a = Math.sin(this.modeTime * 3);
    this.parts.armL.rotation.x = this.parts.armR.rotation.x = -0.8 + a * 0.5;
  }
}
