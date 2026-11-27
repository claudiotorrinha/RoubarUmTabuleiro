// GUARDIÕES · Bisavó. Mecânica "A Bisavó está a olhar!" (jogo da estátua):
// escreve no diário de cabeça baixa; a caneta para (aviso de 1 s) e ela levanta
// os olhos. Quem se mexer dentro da sala enquanto ela olha é apanhado.
// Como todos os familiares, persegue quem lhe rouba um ovo (PersonGuardian).

import { PersonGuardian } from './person.js';

export const BISAVO = {
  writeMin: 4, writeMax: 8,   // segundos a escrever
  warnSeconds: 1,             // a caneta para
  lookSeconds: 2.6,           // a olhar
  graceSeconds: 0.15,         // tempo para reagir ao início do olhar
  reaction: 0.5,              // reação ao roubo
};

export class Bisavo extends PersonGuardian {
  constructor(ctx, layout, seatPos) {
    super(ctx, layout, { familyKey: 'bisavo', homePos: seatPos, homeFacing: Math.PI, reaction: BISAVO.reaction });
    this.reset();
  }

  onHome() {
    this.mode = 'write';
    this.modeTime = 0;
    this.writeFor = this.#rand(BISAVO.writeMin, BISAVO.writeMax);
  }

  #rand(a, b) { return a + Math.random() * (b - a); }

  status() {
    if (this.inPursuit) {
      return { text: this.isThief() ? '😠 A Bisavó quer o ovo! Foge para a base!' : '😠 A Bisavó vem aí!', bar: 1 };
    }
    switch (this.mode) {
      case 'write': return { text: '✍️ A Bisavó está a escrever no diário', bar: 1 - this.modeTime / this.writeFor, hint: 'Anda agora! Quando a caneta parar, fica quieto.' };
      case 'warn': return { text: '✋ A caneta parou! Fica quieto!', bar: 0.05 };
      case 'look': return { text: '👀 A Bisavó está a olhar! Não te mexas!', bar: 0 };
    }
    return null;
  }

  atHome(dt) {
    const pl = this.player;
    const att = this.difficulty.attention;
    this.poseSit(0.6);
    this.modeTime += dt;
    const head = this.parts.head;
    switch (this.mode) {
      case 'write':
        head.rotation.x = 0.55;
        this.parts.armR.rotation.x = -1.1 + Math.sin(this.modeTime * 12) * 0.12;   // a escrever
        this.parts.armL.rotation.x = -0.9;
        if (this.modeTime > this.writeFor) {
          this.mode = 'warn'; this.modeTime = 0;
          if (this.playerAvailable()) this.ctx.audio.play('warn');
        }
        break;
      case 'warn':
        head.rotation.x = 0.3;
        this.parts.armR.rotation.x = -1.1;
        if (this.modeTime > BISAVO.warnSeconds) {
          this.mode = 'look'; this.modeTime = 0;
          this.say('👀', BISAVO.lookSeconds * att, { speak: false });
        }
        break;
      case 'look':
        head.rotation.x = 0;
        this.faceTowards(pl.pos, dt, 3);
        if (this.modeTime > BISAVO.graceSeconds && this.playerAvailable() && pl.moving) {
          this.onCatch();
          return;
        }
        if (this.modeTime > BISAVO.lookSeconds * att) {
          this.mode = 'write'; this.modeTime = 0;
          this.writeFor = this.#rand(BISAVO.writeMin, BISAVO.writeMax);
          this.group.rotation.y = this.homeFacing;
        }
        break;
    }
  }
}
