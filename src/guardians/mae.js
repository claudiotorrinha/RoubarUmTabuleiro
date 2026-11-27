// GUARDIÕES · Mãe. Mecânica "Olhos nas costas": deteta o jogador num raio à
// volta dela, mesmo de costas — só a roupa estendida tapa a vista. Anda pela
// casa a fazer tarefas. O aspirador robô avisa-a se tocar no jogador.
// Como todos os familiares, persegue quem lhe rouba um ovo (PersonGuardian).

import { PersonGuardian } from './person.js';

export const MAE = {
  reaction: 0.35,
  senseRadius: 7.5,     // "olhos nas costas": raio à volta dela
  walkSpeed: 2.4,
  pauseSeconds: [2, 4],
  seenChaseSeconds: 6,
  robotChaseSeconds: 7,
};

/** Os segmentos [a, b] (XZ) cruzam-se? */
function segCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (Math.abs(d) < 1e-9) return false;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d;
  const u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

export class Mae extends PersonGuardian {
  /** chores: pontos (Vector3) por onde passa a fazer tarefas; curtains: segmentos de roupa estendida [{ax,az,bx,bz}]. */
  constructor(ctx, layout, chores, curtains) {
    super(ctx, layout, { familyKey: 'mae', homePos: chores[0], homeFacing: Math.PI, reaction: MAE.reaction });
    this.chores = chores;
    this.curtains = curtains;
    this.reset();
  }

  onHome() {
    this.mode = 'pause';
    this.modeTime = 0;
    this.pauseFor = 2;
    this.choreIndex = this.choreIndex ?? 0;
  }

  /** A linha entre a Mãe e o jogador passa por roupa estendida? */
  viewBlocked(p) {
    return this.curtains.some((c) => segCross(this.pos.x, this.pos.z, p.x, p.z, c.ax, c.az, c.bx, c.bz));
  }

  /** O aspirador robô tocou no jogador. */
  robotAlarm() {
    this.startChase(MAE.robotChaseSeconds, 'Já fizeste os trabalhos de casa?');
  }

  status() {
    if (this.inPursuit) {
      if (this.state === 'goHome' || this.state === 'lost') return { text: '🧺 A Mãe voltou às tarefas', bar: 1 };
      return { text: this.isThief() ? '😠 A Mãe quer o ovo! Foge para a base!' : '😠 A Mãe vem aí!', bar: 1 };
    }
    return { text: '🧺 A Mãe está a arrumar a casa', bar: 1, hint: 'Ela tem olhos nas costas! Esconde-te atrás da roupa estendida.' };
  }

  atHome(dt) {
    const pl = this.player;
    this.modeTime += dt;
    // Olhos nas costas: raio à volta, a roupa estendida tapa
    if (this.playerAvailable() && this.distToPlayer() < MAE.senseRadius * this.difficulty.attention && !this.viewBlocked(pl.pos)) {
      this.startChase(MAE.seenChaseSeconds, this.randomPhrase());
      return;
    }
    if (this.mode === 'pause') {
      this.poseStand();
      this.parts.armL.rotation.x = this.parts.armR.rotation.x = -0.7 + Math.sin(this.modeTime * 4) * 0.2;  // a dobrar roupa
      if (this.modeTime > this.pauseFor) {
        this.choreIndex = (this.choreIndex + 1) % this.chores.length;
        this.mode = 'walk';
        this.modeTime = 0;
      }
    } else {
      const target = this.chores[this.choreIndex];
      const left = this.travelTowards(target, MAE.walkSpeed, dt);
      this.walkAnim(dt, MAE.walkSpeed);
      if (left < 0.5 || this.modeTime > 15) {
        this.mode = 'pause';
        this.modeTime = 0;
        this.pauseFor = MAE.pauseSeconds[0] + Math.random() * (MAE.pauseSeconds[1] - MAE.pauseSeconds[0]);
      }
    }
  }
}
