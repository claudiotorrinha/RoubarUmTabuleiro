// OVOS/ANIMAIS · animação idle: saltinhos, rodopios de vez em quando e piscar de olhos.

import { rand } from '../core/rng.js';

export class IdleAnimator {
  constructor(built, baseYaw = 0) {
    this.b = built;
    this.baseYaw = baseYaw;
    this.phase = rand(0, 10);
    this.nextSpin = rand(4, 12);
    this.spin = 0;
    this.nextBlink = rand(1, 4);
    this.blink = 0;
  }

  /** A passear (true) ou parado: troca a animação andar/parado se o modelo as tiver. */
  setMoving(on) {
    this.moving = on;
    this.b.setMoving?.(on);
  }

  update(dt) {
    const { rig, eyes, float, mixer, animated } = this.b;
    this.phase += dt;
    mixer?.update(dt);
    // Modelos com animações próprias não saltitam (a animação já mexe o corpo)
    const hop = animated ? 0 : Math.abs(Math.sin(this.phase * 3)) * (this.moving ? 0.18 : 0.08);
    rig.position.y = float ? 0.15 + Math.sin(this.phase * 2) * 0.12 : hop;
    rig.scale.y = 1 - (float || animated ? 0 : (0.18 - hop) * 0.4);

    this.nextSpin -= dt;
    if (this.nextSpin <= 0 && this.spin <= 0) { this.spin = 1; this.nextSpin = rand(6, 14); }
    if (this.spin > 0) {
      this.spin -= dt * 1.4;
      rig.rotation.y = this.baseYaw + (1 - Math.max(0, this.spin)) * Math.PI * 2;
    } else {
      rig.rotation.y = this.baseYaw + Math.sin(this.phase * 0.7) * 0.3;
    }

    this.b.updateClip?.();
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) { this.blink = 0.15; this.nextBlink = rand(2, 5); }
    const open = this.blink > 0 ? 0.1 : 1;
    if (this.blink > 0) this.blink -= dt;
    for (const e of eyes) e.scale.y = open * (e.userData.sy ?? (e.userData.sy = e.scale.y));

    for (const c of rig.children) {
      if (c.userData.orbit != null) {
        const a = c.userData.orbit + this.phase * 1.5;
        c.position.x = Math.cos(a) * 0.4;
        c.position.z = Math.sin(a) * 0.4;
        c.rotation.y += dt * 3;
      }
    }
  }
}
