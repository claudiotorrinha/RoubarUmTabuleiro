// UI · Tutorial guiado do primeiro jogo de cada perfil.
// Passos: apanhar um ovo na casa do Tobias → levá-lo ao cercado → pousá-lo (E) →
// esperar que choque → ir nadar à piscina. Mostra um cartão com o passo, um farol 3D
// por cima do sítio certo e uma seta por cima do jogador a apontar para lá.
// Avança sozinho com os eventos do jogo; dá para saltar ou repetir (Definições).

import * as THREE from 'three';
import { bus } from '../core/events.js';
import { el } from './dom.js';
import { mat } from '../world/instancing.js';

const POOL = new THREE.Vector3(-33, 0, 0);

const STEPS = [
  { id: 'egg', text: 'Vai à casa do Tobias e apanha um ovo: chega ao ninho e carrega E.', say: 'Vai à casa do Tobias e apanha um ovo. Anda devagar para ele não acordar!' },
  { id: 'pen', text: 'Leva o ovo para o cercado da base. Segue a seta amarela!', say: 'Agora leva o ovo para o cercado!' },
  { id: 'place', text: 'Dentro do cercado, carrega E para pousar o ovo.', say: 'Carrega E para pousar o ovo.' },
  { id: 'hatch', text: 'Espera um bocadinho: o ovo vai chocar!', say: 'Espera que o ovo choque.' },
  { id: 'pool', text: 'Os animais dão moedas sozinhos! Agora vai nadar à piscina para ficares mais rápido.', say: 'Os animais dão moedas sozinhos. Agora vai nadar à piscina para ficares mais rápido!' },
];

export class Tutorial {
  step = -1;

  constructor(ctx) {
    this.ctx = ctx;
    this.#buildBeacon();
    this.#buildPointer();
    this.card = el('div', { class: 'tutorial hidden' });
    document.getElementById('ui').append(this.card);

    bus.on('egg:picked', ({ nest }) => { if (this.step === 0 && nest?.zone >= 0) this.#go(1); });
    bus.on('egg:hatched', () => { if (this.step >= 0 && this.step <= 3) this.#go(4); });
    bus.on('pool:enter', () => { if (this.step === 4) this.finish(true); });
  }

  get active() { return this.step >= 0; }

  /** Começa (ou recomeça) no passo que faz sentido para o perfil. */
  start() {
    const p = this.ctx.profile;
    const hasEgg = p.slots.some((s) => s?.kind === 'egg');
    this.#go(p.stats.hatched > 0 ? 4 : hasEgg ? 3 : 0);
  }

  stop() {
    this.step = -1;
    this.card.classList.add('hidden');
    this.beacon.visible = false;
    this.pointer.visible = false;
  }

  /** Acaba o tutorial (completo ou saltado). */
  finish(done) {
    const p = this.ctx.profile;
    this.stop();
    if (!p) return;
    p.tutorialDone = true;
    if (done) {
      const msg = `Muito bem, ${p.name}! Quanto mais rápido fores, mais longe consegues roubar. Boa sorte!`;
      this.ctx.hud.toast(`🎉 ${msg}`, 'good', 7);
      this.ctx.hud.confetti(100);
      this.ctx.audio.play('medal');
      this.ctx.speech.say(msg);
    }
  }

  #go(i) {
    this.step = i;
    const s = STEPS[i];
    this.card.classList.remove('hidden');
    this.card.replaceChildren(
      el('div', { class: 'tut-step' }, `Passo ${i + 1} de ${STEPS.length}`),
      el('div', { class: 'tut-text' }, s.text),
      el('button', { class: 'tut-skip', onclick: () => this.finish(false) }, 'Saltar tutorial'));
    this.card.classList.remove('pop');
    void this.card.offsetWidth;          // recomeça a animação
    this.card.classList.add('pop');
    if (i > 0) this.ctx.audio.play('good');
    this.ctx.speech.say(s.say);
  }

  #buildBeacon() {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 12), mat('#ffbe0b', { emissive: '#996600' }));
    cone.rotation.x = Math.PI;              // a apontar para baixo
    g.add(cone);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffbe0b', transparent: true, opacity: 0.8 }));
    this.ring.rotation.x = Math.PI / 2;
    g.add(this.ring);
    g.visible = false;
    this.beaconCone = cone;
    this.beacon = g;
    this.ctx.scene.add(g);
  }

  #buildPointer() {
    const g = new THREE.Group();
    const m = mat('#ffbe0b', { emissive: '#664400' });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 10), m);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.4;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.7), m);
    shaft.position.z = -0.3;
    g.add(cone, shaft);
    g.visible = false;
    this.pointer = g;
    this.ctx.scene.add(g);
  }

  /** Onde o jogador deve ir agora (ou null). */
  #target() {
    const { ctx } = this;
    const pl = ctx.player;
    switch (STEPS[this.step]?.id) {
      case 'egg': {
        let best = null, bd = Infinity;
        for (const n of ctx.nests.nests) {
          if (n.zone !== 0 || !n.egg) continue;
          const d = n.pos.distanceToSquared(pl.pos);
          if (d < bd) { bd = d; best = n.pos; }
        }
        return best;
      }
      case 'pen': case 'place': return ctx.base.penCenter;
      case 'pool': return POOL;
      default: return null;
    }
  }

  update(dt, t) {
    if (!this.active) return;
    const { ctx } = this;
    const pl = ctx.player;
    const id = STEPS[this.step].id;

    // Passos que dependem do sítio onde o jogador está
    if (id === 'pen' && !pl.carrying) this.#go(0);                         // perdeu o ovo
    else if (id === 'pen' && ctx.base.penContains(pl.pos)) this.#go(2);
    else if (id === 'place') {
      if (!pl.carrying) this.#go(ctx.profile.slots.some((s) => s?.kind === 'egg') ? 3 : 0);
      else if (!ctx.base.penContains(pl.pos, 1)) this.#go(1);
    }

    const target = this.#target();
    this.beacon.visible = !!target && STEPS[this.step].id !== 'place';
    if (target) {
      const bob = Math.sin(t * 4) * 0.35;
      this.beacon.position.set(target.x, (target.y ?? 0), target.z);
      this.beaconCone.position.y = 3.2 + bob;
      this.ring.scale.setScalar(1 + (t % 1) * 0.4);
      this.ring.material.opacity = 0.8 * (1 - (t % 1));
      this.ring.position.y = 0.15;
    }
    // Seta por cima do jogador (quando leva um ovo, a seta do cercado do jogo já aparece)
    const far = target && Math.hypot(target.x - pl.pos.x, target.z - pl.pos.z) > 4;
    this.pointer.visible = !!far && !pl.carrying && pl.state === 'play';
    if (this.pointer.visible) {
      this.pointer.position.set(pl.pos.x, pl.pos.y + 3.3, pl.pos.z);
      this.pointer.rotation.y = Math.atan2(target.x - pl.pos.x, target.z - pl.pos.z);
    }
  }
}
