// GUARDIÕES · Avô Torrinha. Mecânica "Sai da frente da televisão!":
// - sentado na poltrona a ver documentários; a faixa iluminada entre a poltrona
//   e a TV é a sua vista: quem passar lá é apanhado;
// - quando muda de canal, a cor e a largura da faixa mudam;
// - "INTERVALO!": levanta-se e dá uma volta pela sala à procura do neto para o
//   levar à natação; se o vir por perto, vai atrás dele.
// Como todos os familiares, persegue quem lhe rouba um ovo (PersonGuardian).

import { PersonGuardian } from './person.js';
import { bus } from '../core/events.js';

export const AVO_TORRINHA = {
  reaction: 0.4,
  channelSeconds: 8,
  channels: [
    { color: '#4cc9f0', width: 4 },     // documentário do mar
    { color: '#80ed99', width: 6 },     // savana
    { color: '#ffd166', width: 3 },     // deserto
    { color: '#f72585', width: 7.5 },   // noticiário
  ],
  breakEvery: [22, 32],   // segundos entre intervalos
  breakSeconds: 12,
  patrolSpeed: 3.2,
  sightRadius: 9,
  breakChaseSeconds: 6,
};

export class AvoTorrinha extends PersonGuardian {
  constructor(ctx, layout, seatPos, seatFacing, patrol, beam) {
    super(ctx, layout, { familyKey: 'avoTorrinha', homePos: seatPos, homeFacing: seatFacing, reaction: AVO_TORRINHA.reaction });
    this.patrol = patrol;          // pontos (Vector3) da volta no intervalo
    this.beam = beam;              // { setChannel(ch), contains(pos), setVisible(on) }
    this.channel = 0;
    this.channelTime = 0;
    this.reset();
  }

  onHome() {
    this.mode = 'watch';
    this.modeTime = 0;
    const [a, b] = AVO_TORRINHA.breakEvery;
    this.breakIn = a + Math.random() * (b - a);
    this.beam.setVisible(true);
  }

  status() {
    if (this.inPursuit) {
      if (this.state === 'goHome' || this.state === 'lost') return { text: '📺 O Avô vai voltar para a poltrona', bar: 1 };
      return { text: this.isThief() ? '🏊 O Avô quer o ovo! Foge para a base!' : '🏊 O Avô vem aí! Foge!', bar: 1 };
    }
    if (this.mode === 'break') return { text: '⏸️ INTERVALO! O Avô anda à tua procura!', bar: 1 - this.modeTime / AVO_TORRINHA.breakSeconds };
    return { text: '📺 O Avô está a ver televisão', bar: 1 - this.modeTime / this.breakIn, hint: 'Não passes pela luz da televisão!' };
  }

  onEggStolen() {
    this.beam.setVisible(false);
    this.poseStand();
    super.onEggStolen();
  }

  #nextChannel() {
    this.channel = (this.channel + 1) % AVO_TORRINHA.channels.length;
    this.beam.setChannel(AVO_TORRINHA.channels[this.channel]);
    if (this.playerAvailable()) this.say('📺 *clic*', 1, { speak: false });
  }

  atHome(dt) {
    const pl = this.player;
    this.modeTime += dt;
    this.channelTime += dt;
    if (this.channelTime > AVO_TORRINHA.channelSeconds) { this.channelTime = 0; this.#nextChannel(); }

    if (this.mode === 'watch') {
      this.poseSit(0.7);
      this.parts.armL.rotation.x = this.parts.armR.rotation.x = -0.6;
      if (this.playerAvailable() && this.beam.contains(pl.pos)) {
        this.say('Sai da frente da televisão! 📺', 2.2, { speak: false });
        this.onCatch();
        return;
      }
      if (this.modeTime > this.breakIn) {
        this.mode = 'break';
        this.modeTime = 0;
        this.patrolIndex = 0;
        this.beam.setVisible(false);
        this.poseStand();
        if (this.layout.contains(pl.pos, 6)) {
          bus.emit('toast', { text: '⏸️ INTERVALO! O Avô levantou-se!', kind: 'bad', speak: false });
          this.ctx.audio.play('warn');
        }
        this.say('Despacha-te que vamos chegar atrasados!', 2.5);
      }
    } else if (this.mode === 'break') {
      const target = this.patrol[this.patrolIndex % this.patrol.length];
      const left = this.travelTowards(target, AVO_TORRINHA.patrolSpeed, dt);
      this.walkAnim(dt, AVO_TORRINHA.patrolSpeed);
      if (left < 0.6) this.patrolIndex++;
      if (this.playerAvailable() && this.distToPlayer() < AVO_TORRINHA.sightRadius) {
        this.startChase(AVO_TORRINHA.breakChaseSeconds, 'Não te esqueças do equipamento!');
        return;
      }
      if (this.modeTime > AVO_TORRINHA.breakSeconds) this.setState('goHome');
    }
  }
}
