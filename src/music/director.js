// MÚSICA · decide o que toca em cada momento (DT-39):
// perseguição > ladrão > evento > piscina > zona > base; sem jogador escolhido, o ecrã inicial.

const PLACE_DELAY = 0.8;        // s num sítio novo antes de trocar (não salta à entrada das zonas)
const CHASE_LINGER = 1.5;       // s que a perseguição continua depois de o guardião desistir
const ESCAPE_MIN_CHASE = 2.5;   // só há "Escapaste!" se a perseguição durou pelo menos isto
const HEAR_CHASE = 25;          // m: também se ouve um guardião a correr aqui perto
const NEAR = 5, FAR = 20;       // m: a música acelera entre estas distâncias
const FASTEST = 1.35;

export class MusicDirector {
  #want = null;
  #wantTime = 0;
  #chaseTime = 0;
  #linger = 0;
  #hadEgg = false;

  constructor(ctx) { this.ctx = ctx; }

  update(dt) {
    const id = this.#pick(dt), { audio } = this.ctx;
    if (id !== this.#want) { this.#want = id; this.#wantTime = 0; } else this.#wantTime += dt;
    if (id === audio.song) return;
    const urgent = id === 'perseguicao' || id === 'ladrao' || id === 'inicio' || audio.song === 'inicio' || !audio.song;
    if (urgent || this.#wantTime >= PLACE_DELAY) audio.music(id, id === 'perseguicao' ? 0.25 : 1);
  }

  #pick(dt) {
    const { ctx } = this, { profile, player } = ctx;
    if (!profile) { this.#chaseTime = this.#linger = 0; return 'inicio'; }
    if (this.#chase(dt)) return 'perseguicao';
    if (ctx.thieves.thief) return 'ladrao';
    if (ctx.events.active) return ctx.events.active.id;
    if (ctx.pool.active) return 'piscina';
    return ctx.map.zoneAt(player.pos)?.cfg.id ?? 'base';
  }

  /** Há perseguição? Acerta também o andamento e festeja quando o jogador escapa com o ovo. */
  #chase(dt) {
    const { ctx } = this, { player, audio } = ctx;
    if (player.state === 'caught') { this.#chaseTime = this.#linger = 0; this.#hadEgg = false; return false; }
    let near = Infinity, mine = false;
    for (const { guardian: g } of ctx.zones) {
      if (g?.state !== 'chase') continue;
      const d = g.distToPlayer?.() ?? Infinity, thief = g.isThief();
      if (thief || d < HEAR_CHASE) near = Math.min(near, d);
      mine ||= thief;
    }
    if (near < Infinity) {
      this.#linger = CHASE_LINGER;
      if (mine) { this.#chaseTime += dt; this.#hadEgg = !!player.carrying; }
      const k = Math.max(0, Math.min(1, (FAR - near) / (FAR - NEAR)));
      audio.setTempo(1 + (FASTEST - 1) * k);
      return true;
    }
    if (this.#linger > 0) {
      this.#linger -= dt;
      if (this.#linger > 0) return true;
      if (this.#hadEgg && this.#chaseTime >= ESCAPE_MIN_CHASE) audio.jingle('escapaste');
      this.#chaseTime = 0;
      this.#hadEgg = false;
    }
    return false;
  }
}
