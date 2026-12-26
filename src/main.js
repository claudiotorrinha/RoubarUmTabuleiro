// Arranque e orquestração do jogo. Cria os sistemas, liga os eventos e corre o ciclo.

import * as THREE from 'three';
import { CONFIG } from './config/index.js';
import { bus } from './core/events.js';
import { Loop } from './core/loop.js';
import { Input } from './core/input.js';
import { AudioSystem } from './core/audio.js';
import { MusicDirector } from './music/director.js';
import { Speech } from './core/speech.js';
import { saves, Autosave } from './state/save.js';
import { createScene } from './world/scene.js';
import { Colliders } from './world/colliders.js';
import { WorldMap, FACING_IN } from './world/map.js';
import { Base, SPAWN } from './world/base.js';
import { mat } from './world/instancing.js';
import { Player } from './player/player.js';
import { ThirdPersonCamera } from './player/camera.js';
import { Interactions } from './player/interaction.js';
import { NestManager } from './eggs/nests.js';
import { Hatchery } from './eggs/hatchery.js';
import { Zone, PlaceholderZone } from './zones/zone.js';
import { TobiasZone } from './zones/zone1-tobias.js';
import { BisavoZone } from './zones/zone2-bisavo.js';
import { AvoZone } from './zones/zone3-avo.js';
import { AvoTorrinhaZone } from './zones/zone4-avoTorrinha.js';
import { AvoBatistaZone } from './zones/zone5-avoBatista.js';
import { MaeZone } from './zones/zone6-mae.js';
import { PaiZone } from './zones/zone7-pai.js';
import { TioZone } from './zones/zone8-tio.js';
import { Pool } from './pool/pool.js';
import { Labels } from './ui/bubbles.js';
import { Hud } from './ui/hud.js';
import { Menus } from './ui/menus.js';
import { ProfileScreen } from './ui/profiles.js';
import { AvatarEditor } from './ui/avatarEditor.js';
import { openSettings } from './ui/settings.js';
import { DevPanel } from './ui/devPanel.js';
import { fmt } from './ui/dom.js';
import { preloadModels, modelFiles } from './animals/models.js';
import { checkBookRewards } from './animals/book.js';
import { FusionMachine } from './eggs/fusion.js';
import { openFusion } from './ui/fusion.js';
import { openBook } from './ui/book.js';
import { clearThumbs, animalTurntable } from './ui/thumbnails.js';
import { openInventory } from './ui/inventory.js';
import { EventManager } from './events/events.js';
import { ThiefManager } from './thieves/thieves.js';
import { Trail } from './player/trail.js';
import { openRebirth } from './ui/rebirth.js';
import { applyRebirth, rebirthCheck } from './state/rebirth.js';
import { uid } from './core/rng.js';
import { updateMutationMaterials } from './animals/mutations.js';
import { Tutorial } from './ui/tutorial.js';
import { openPortal } from './ui/portal.js';
import { tickBoosts } from './state/boosts.js';
import { totalIncome } from './animals/income.js';
import { addProgress, canClaimLogin, missionText, ensureDaily } from './state/daily.js';
import { openDaily, openLoginReward } from './ui/daily.js';
import { familyModelFiles } from './config/family.js';
import { STATION_MODELS } from './world/stations.js';
import { waitForChristmas } from './state/christmasLock.js';

// Painel de teste (F9) só no computador de desenvolvimento ou com ?dev no endereço (no site publicado os miúdos não o veem)
const DEV_TOOLS = ['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('dev');
const DROP_HOLD_SECONDS = 1;   // manter E para largar o ovo fora do cercado

/** Que classe monta cada zona. */
const ZONE_CLASSES = {
  tobias: TobiasZone, bisavo: BisavoZone, avo: AvoZone, avoTorrinha: AvoTorrinhaZone,
  avoBatista: AvoBatistaZone, mae: MaeZone, pai: PaiZone, tio: TioZone,
};

class Game {
  caughtTimer = 0;
  caughtBy = null;
  lastZoneIndex = -1;

  constructor() {
    const canvas = document.getElementById('game');
    canvas.tabIndex = 0;
    const world = createScene(canvas);
    this.world = world;

    const ctx = this.ctx = {
      scene: world.scene,
      renderer: world.renderer,
      colliders: new Colliders(),
      input: new Input(canvas),
      audio: new AudioSystem(),
      speech: new Speech(),
      labels: new Labels(world.camera),
      interactions: new Interactions(),
      profile: null,
      applySettings: () => this.applySettings(),
      save: () => this.save(),
      openMenu: (id) => this.openMenu(id),
    };
    ctx.player = new Player(ctx);
    ctx.camera = new ThirdPersonCamera(world.camera, ctx.colliders);
    ctx.base = new Base(ctx);
    ctx.map = new WorldMap(ctx);
    ctx.nests = new NestManager(ctx);
    ctx.zones = ctx.map.layouts.map((l) => {
      const Cls = l.cfg.implemented ? (ZONE_CLASSES[l.cfg.id] ?? Zone) : PlaceholderZone;
      return new Cls(ctx, l);
    });
    ctx.hatchery = new Hatchery(ctx);
    ctx.fusion = new FusionMachine(ctx, ctx.base.stations.fusion.pos);
    ctx.events = new EventManager(ctx);
    ctx.thieves = new ThiefManager(ctx);
    this.trail = new Trail(ctx);
    ctx.pool = new Pool(ctx);
    ctx.hud = new Hud(ctx, (id) => this.openMenu(id));
    ctx.menus = new Menus(ctx);
    ctx.tutorial = new Tutorial(ctx);

    this.music = new MusicDirector(ctx);
    this.avatarEditor = new AvatarEditor(ctx);
    this.profileScreen = new ProfileScreen((id) => this.start(id));
    this.devPanel = new DevPanel(ctx, {
      simulateOffline: (s) => this.simulateOffline(s),
      teleportHome: () => ctx.player.teleport(SPAWN, 0),
      teleportZone: (i) => {
        const l = ctx.map.layouts[i];
        ctx.player.teleport(l.entrance, FACING_IN);
        ctx.camera.snapBehind(ctx.player.group.rotation.y);
      },
      startEvent: (id) => ctx.events.start(id),
      spawnThief: () => { ctx.thieves.next = 0; ctx.thieves.spawn(); },
      rebirthReady: () => {
        const { row } = rebirthCheck(ctx.profile);
        if (!row) return;
        ctx.profile.coins = Math.max(ctx.profile.coins, row.coins);
        const a = { uid: uid(), id: CONFIG.zones[row.animal.zone].animals[row.animal.rarity][0], zone: row.animal.zone, rarity: row.animal.rarity, size: 'M', mutation: null, bornAt: Date.now() };
        if (ctx.hatchery.addAnimal(a, ctx.base.randomPenPoint()) < 0) ctx.hatchery.inventory.push(a);
      },
    });
    this.autosave = new Autosave(() => ctx.profile);

    this.#buildArrow();
    this.#buildStations();
    this.#wireEvents();

    window.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    window.addEventListener('pagehide', () => this.save());

    ctx.player.teleport(SPAWN, 0);
    this.loop = new Loop((dt, t) => this.update(dt, t));
    this.loop.start();
    this.profileScreen.show();
  }

  // ── Perfis ───────────────────────────────────────
  start(id) {
    const { ctx } = this;
    const profile = saves.load(id);
    const offline = saves.applyOffline(profile);
    ctx.profile = profile;
    this.loginOffered = false;   // prémio do dia: volta a aparecer para este jogador
    this.loginDelay = 2;
    this.applySettings();
    ctx.player.applyAvatar(profile.avatar);
    ctx.player.state = 'play';
    ctx.player.teleport(SPAWN, 0);
    ctx.camera.snapBehind(0);
    ctx.base.setOwner(profile.name, profile.avatar?.shirt);
    ctx.hatchery.rebuild();
    checkBookRewards(profile);       // recalcula o bónus da caderneta (sem festejar o que já era)
    ctx.map.ready = false;
    ctx.map.update(profile);
    this.profileScreen.hide();
    ctx.hud.show(true);
    ctx.audio.play('click');

    const afterStart = () => {
      this.save();
      if (offline) ctx.menus.offline(offline);
      if (!profile.tutorialDone) {
        ctx.hud.toast(`👋 Olá ${profile.name}! Bem-vindo ao Roubar um Tabuleiro!`, 'good', 5);
        ctx.tutorial.start();
      }
    };
    if (!profile.avatarDone) this.avatarEditor.open(afterStart);
    else afterStart();
  }

  switchPlayer() {
    const { ctx } = this;
    if (ctx.pool.active) ctx.pool.exit();
    ctx.events.end();
    ctx.tutorial.stop();
    ctx.thieves.reset();
    this.#returnCarriedEgg();
    ctx.player.unhide();
    this.save();
    ctx.menus.close(true);
    ctx.profile = null;
    ctx.hud.show(false);
    ctx.hud.setGuardianStatus(null);
    ctx.labels.clear();
    this.profileScreen.show();
  }

  save() {
    if (this.ctx.profile) saves.save(this.ctx.profile);
  }

  applySettings() {
    const s = this.ctx.profile?.settings;
    if (!s) return;
    this.ctx.audio.setLevels(s);
    this.ctx.speech.enabled = s.speech;
  }

  simulateOffline(seconds) {
    const p = this.ctx.profile;
    p.lastSeen = Date.now() - seconds * 1000;
    const summary = saves.applyOffline(p);
    if (summary) this.ctx.menus.offline(summary);
  }

  // ── Menus ────────────────────────────────────────
  openMenu(id) {
    const { ctx } = this;
    if (ctx.player.state !== 'play') return;
    switch (id) {
      case 'shop': ctx.menus.shop(); break;
      case 'pool': ctx.menus.pool(); break;
      case 'inventory': openInventory(ctx); break;
      case 'book': openBook(ctx, Math.min(ctx.profile.maxZone, CONFIG.zones.length - 1)); break;
      case 'fusion': openFusion(ctx, ctx.fusion); break;
      case 'rebirth': openRebirth(ctx, () => this.#doRebirth()); break;
      case 'portal': openPortal(ctx, (i) => this.#teleportTo(i)); break;
      case 'daily': openDaily(ctx); break;
      case 'switch': this.switchPlayer(); break;
      case 'settings':
        openSettings(ctx, {
          onAvatar: () => this.avatarEditor.open(() => this.save()),
          onTutorial: () => { ctx.menus.close(); ctx.profile.tutorialDone = false; ctx.tutorial.start(); },
          onImported: (p) => { ctx.menus.close(true); saves.save(p); this.start(p.id); },
          onDeleted: () => {
            const id = ctx.profile.id;
            ctx.profile = null;
            saves.remove(id);
            ctx.menus.close(true);
            ctx.hud.show(false);
            ctx.labels.clear();
            this.profileScreen.show();
          },
        });
        break;
    }
  }

  // ── Eventos ──────────────────────────────────────
  #wireEvents() {
    const { ctx } = this;
    bus.on('toast', ({ text, kind, speak }) => {
      ctx.hud.toast(text, kind);
      if (speak) ctx.speech.say(text);
    });
    bus.on('ui:animal', ({ index }) => ctx.menus.animal(index));

    bus.on('player:caught', ({ guardian, phrase, soft, haircut }) => {
      const pl = ctx.player;
      if (pl.state !== 'play') return;
      ctx.profile.stats.timesCaught++;
      // O ovo cai no chão onde foi apanhado e fica lá uns segundos (dá para voltar a buscá-lo).
      // Com a Avó (não te tira do sítio) volta ao ninho, senão apanhava-se logo outra vez.
      if (soft) this.#returnCarriedEgg();
      else {
        const carry = pl.releaseEgg();
        if (carry) ctx.nests.drop(carry, pl.pos.clone(), CONFIG.game.caughtEggSeconds);
      }
      if (soft) {
        // Apanhado "com carinho" (Avó): o ovo cai, fica mais lento, mas não volta à base.
        pl.addModifier(soft.slow, soft.seconds);
        pl.stun = 0.8;
        ctx.audio.play('caught');
        ctx.hud.showCaught(`Ó ${ctx.profile.name}! 🤗`, `${phrase} (ficaste cheio!)`, 2);
        ctx.speech.say(`Ó ${ctx.profile.name}! ${phrase}`);
        return;
      }
      pl.state = 'caught';
      this.caughtTimer = CONFIG.game.caughtAnimSeconds;
      this.caughtBy = guardian;
      this.haircut = null;
      if (haircut) {
        // Pai: vai para a cadeira de barbeiro, a cadeira roda e sai com um corte maluco
        this.haircut = haircut;
        this.caughtTimer = CONFIG.game.caughtAnimSeconds + 1.4;
        pl.teleport(haircut.seat.clone().setY(0.6));
      }
      ctx.audio.jingle('apanhado', 'caught');
      ctx.hud.showCaught(`Ó ${ctx.profile.name}! 😹`, phrase, CONFIG.game.caughtAnimSeconds + 0.4);
      ctx.speech.say(`Ó ${ctx.profile.name}! ${phrase}`);
    });

    bus.on('egg:hatched', ({ animal, isNew }) => {
      const name = CONFIG.animals[animal.id]?.name ?? animal.id;
      const r = CONFIG.rarities[animal.rarity];
      this.#hatchSound(animal);
      ctx.hud.confetti(isNew ? 90 : 40);
      if (isNew) this.#showNewAnimal(animal);
      // Os especiais (Secretos, de eventos) dizem de que zona são
      const z = CONFIG.zones[animal.zone];
      const from = animal.rarity === 'secreto' && z ? ` de ${z.icon} ${z.short}` : '';
      ctx.hud.toast(`🐣 Nasceu: ${name} (${r.label}${from})${isNew ? ' — NOVO!' : ''}`, 'good', from ? 6 : 4);
      ctx.speech.say(`Nasceu um ${name}!`);
      if (animal.mutation) {
        const m = CONFIG.mutations[animal.mutation];
        ctx.hud.toast(`✨ Mutação ${m.icon} ${m.label}! Dá x${m.mult} moedas!`, 'good', 5);
        ctx.hud.confetti(80);
        if (!isNew) ctx.hud.burst('UAU!');
      }
      this.#celebrateBook();
      this.save();
    });

    bus.on('eggs:resetWarning', ({ seconds }) => {
      ctx.audio.play('warn');
      const msg = `Os ovos vão mudar daqui a ${seconds} segundos!`;
      ctx.hud.toast(`⏰ ${msg}`, 'bad', 4);
      ctx.speech.say(msg);
    });
    bus.on('fusion:done', ({ animal, perfect, kind, isNew }) => {
      const name = CONFIG.animals[animal.id]?.name ?? animal.id;
      this.#hatchSound(animal);
      ctx.hud.confetti(isNew ? 140 : 70);
      if (isNew) this.#showNewAnimal(animal); else ctx.hud.burst(kind === 'hybrid' ? 'ZÁS!' : 'BOA!');
      ctx.hud.toast(`⚗️ Fusão: ${name}!${kind === 'hybrid' ? ' 🧬 Híbrido!' : ''}${isNew ? ' — NOVO!' : ''}`, 'good', 5);
      if (perfect) ctx.hud.toast(`✨ Fusão perfeita! ${CONFIG.mutations[animal.mutation].icon} ${CONFIG.mutations[animal.mutation].label}!`, 'good', 5);
      ctx.speech.say(`Da fusão saiu ${name}!`);
      this.#celebrateBook();
      this.save();
    });
    // Missões diárias: progresso a partir dos eventos do jogo
    bus.on('egg:picked', ({ nest }) => {
      if ((nest?.zone ?? -1) < 0) return;
      this.#missionsDone([...addProgress(ctx.profile, 'steal'), ...addProgress(ctx.profile, 'stealZone', 1, { zone: nest.zone })]);
    });
    bus.on('egg:delivered', () => this.#missionsDone(addProgress(ctx.profile, 'deliver')));
    bus.on('egg:hatched', ({ animal }) => {
      const rare = CONFIG.rarityOrder.indexOf(animal.rarity) >= CONFIG.rarityOrder.indexOf('raro');
      this.#missionsDone([...addProgress(ctx.profile, 'hatch'), ...(rare ? addProgress(ctx.profile, 'hatchRare') : [])]);
    });
    bus.on('fusion:done', () => this.#missionsDone(addProgress(ctx.profile, 'fusion')));
    bus.on('player:caught', ({ guardian }) => this.#missionsDone(addProgress(ctx.profile, 'caughtBy', 1, { zone: guardian?.layout?.index ?? -1 })));
    bus.on('models:ready', () => {
      clearThumbs();
      if (ctx.profile) ctx.hatchery.rebuild();
    });
    bus.on('eggs:reset', () => ctx.hud.toast('🔄 Reset dos Ovos! Há ovos novos nos ninhos.', 'good', 4));
  }

  /** Nasceu um animal: de Épico para cima tem um toque especial. */
  #hatchSound(animal) {
    const rare = CONFIG.rarityOrder.indexOf(animal.rarity) >= CONFIG.rarityOrder.indexOf('epico');
    if (rare) this.ctx.audio.jingle('raro', 'hatch');
    else this.ctx.audio.play('hatch');
  }

  /** Corte maluco do Pai: fica no avatar uns minutos e desbloqueia na personalização. */
  #giveCrazyHaircut() {
    const { ctx } = this;
    const p = ctx.profile;
    const styles = CONFIG.avatar.hairStyles.filter((h) => h.crazy);
    const style = styles[Math.floor(Math.random() * styles.length)];
    p.avatar.tempHaircut = { style: style.id, until: Date.now() + CONFIG.avatar.crazyHairMinutes * 60000 };
    const isNew = !p.unlocked.hair.includes(style.id);
    if (isNew) p.unlocked.hair.push(style.id);
    ctx.player.applyAvatar(p.avatar);
    ctx.hud.toast(`💇 Corte novo: ${style.label}!${isNew ? ' (já o podes escolher no Aspeto)' : ''}`, 'good', 5);
    ctx.speech.say(`Ficaste com um corte ${style.label}!`);
    this.save();
  }

  /** Destaque de um animal descoberto agora (volta 360° no ecrã). */
  #showNewAnimal(animal) {
    const { ctx } = this;
    const r = CONFIG.rarities[animal.rarity];
    const frames = animalTurntable(ctx.renderer, animal.id, { mutation: animal.mutation });
    ctx.hud.showNewAnimal(frames, {
      name: CONFIG.animals[animal.id]?.name ?? animal.id, rarity: r.label, color: r.color,
      icon: animal.mutation ? CONFIG.mutations[animal.mutation]?.icon : '',
    });
  }

  /** Avisa das missões diárias acabadas de fazer. */
  #missionsDone(list) {
    if (!list?.length || !this.ctx.profile) return;
    for (const m of list) {
      this.ctx.hud.toast(`✅ Missão feita: ${missionText(m)}! Vai ao 📋 Diário buscar o prémio.`, 'good', 5);
      this.ctx.audio.play('medal');
    }
    this.save();
  }

  /** Portal: aparece à entrada da zona i (já pago). */
  #teleportTo(i) {
    const { ctx } = this;
    const l = ctx.map.layouts[i];
    ctx.audio.play('jump');
    ctx.player.teleport(l.entrance, FACING_IN);
    ctx.camera.snapBehind(ctx.player.group.rotation.y);
    const flash = document.createElement('div');
    flash.className = 'flash';
    document.getElementById('ui').append(flash);
    setTimeout(() => flash.remove(), 1600);
    ctx.hud.burst('ZÁS!');
    ctx.hud.toast(`🌀 Chegaste a ${l.cfg.icon} ${l.cfg.name}!`, 'good', 3);
    this.save();
  }

  /** Rebirth: aplica no perfil, refaz a base, explosão de luz e confetis. */
  #doRebirth() {
    const { ctx } = this;
    if (ctx.player.carrying) this.#returnCarriedEgg();
    const rewards = applyRebirth(ctx.profile);
    if (!rewards) return;
    ctx.menus.close(true);
    ctx.labels.remove('fusion');
    ctx.hatchery.rebuild();
    ctx.player.applyAvatar(ctx.profile.avatar);
    ctx.player.teleport(SPAWN, FACING_IN);
    ctx.camera.snapBehind(FACING_IN);
    const flash = document.createElement('div');
    flash.className = 'flash';
    document.body.append(flash);
    setTimeout(() => flash.remove(), 1700);
    ctx.hud.confetti(220);
    ctx.hud.burst('UAU!');
    ctx.audio.jingle('rebirth', 'rebirth');
    const n = ctx.profile.rebirths;
    ctx.hud.toast(`✨ Rebirth ${n}! Agora as moedas valem ×${String(rewards.coinMult).replace('.', ',')}!`, 'good', 6);
    if (rewards.hat) ctx.hud.toast(`🎩 Chapéu novo: ${CONFIG.avatar.hats.find((h) => h.id === rewards.hat)?.label}!`, 'good', 6);
    if (rewards.trail) ctx.hud.toast(`✨ Rasto novo: ${CONFIG.trails[rewards.trail].label}!`, 'good', 6);
    if (rewards.floor2) ctx.hud.toast('🏢 O cercado ganhou um 2.º andar: já podes comprar o dobro dos lugares!', 'good', 7);
    for (const e of rewards.shopEggs) ctx.hud.toast(`🛒 Novo na loja: ${e}`, 'good', 6);
    ctx.speech.say(`Rebirth ${n}! As tuas moedas agora valem mais!`);
    this.save();
  }

  /** Avisa se um animal foi para o inventário para dar lugar a um ovo. */
  #announceDisplaced() {
    const a = this.ctx.hatchery.lastDisplaced;
    if (!a) return;
    const name = CONFIG.animals[a.id]?.name ?? a.id;
    this.ctx.hud.toast(`🎒 O cercado estava cheio: ${name} foi para o inventário.`, '', 4);
  }

  /** Prémios da caderneta (zona completa, todos os híbridos). */
  #celebrateBook() {
    const { ctx } = this;
    for (const r of checkBookRewards(ctx.profile)) {
      const text = r.kind === 'zone'
        ? `📖 Caderneta: completaste ${r.zone.icon} ${r.zone.short}! +${Math.round(CONFIG.book.zoneBonus * 100)}% moedas para sempre!`
        : `📖 Todos os híbridos! +${Math.round(CONFIG.book.hybridBonus * 100)}% moedas para sempre!`;
      setTimeout(() => { ctx.hud.toast(text, 'good', 7); ctx.hud.confetti(150); ctx.audio.play('medal'); ctx.speech.say(text); }, 1500);
    }
  }

  #returnCarriedEgg() {
    const carry = this.ctx.player.releaseEgg();
    if (carry) carry.nest.returnEgg(carry.egg, carry.mesh);
  }

  /** Pousa o ovo que o jogador carrega no sítio onde está (dentro do cercado). */
  #placeEggHere() {
    const { ctx } = this;
    const pl = ctx.player;
    const i = ctx.hatchery.placeEgg(pl.carrying.egg, pl.pos);
    if (i < 0) {
      ctx.hud.toast(ctx.hatchery.inventoryFull
        ? 'O cercado e o inventário estão cheios! Vende animais no inventário 🎒.'
        : 'O cercado só tem ovos! Espera que choquem ou compra mais lugares na Loja 🛒.', 'bad', 5);
      return;
    }
    const carry = pl.releaseEgg();
    carry.nest.delivered();
    bus.emit('egg:delivered', { egg: carry.egg, zone: carry.nest.zone });
    ctx.profile.stats.eggsStolen++;
    ctx.audio.play('deliver');
    ctx.hud.toast('🥚 Ovo no cercado! Espera que choque…', 'good');
    this.#announceDisplaced();
    this.save();
  }

  // ── Postos da base (tecla E) ─────────────────────
  #buildStations() {
    const { ctx } = this;
    const st = ctx.base.stations;
    ctx.interactions.add({
      id: 'station:fusion', pos: st.fusion.pos, radius: 3,
      label: () => (ctx.player.state === 'play' && !ctx.player.carrying ? 'Máquina de Fusão ⚗️' : null),
      action: () => this.openMenu('fusion'),
    });
    ctx.interactions.add({
      id: 'station:altar', pos: st.altar.pos, radius: 2.8,
      label: () => (ctx.player.state === 'play' && !ctx.player.carrying ? (rebirthCheck(ctx.profile).ok ? 'Altar de Rebirth ✨ (pronto!)' : 'Altar de Rebirth ✨') : null),
      action: () => this.openMenu('rebirth'),
    });
    ctx.interactions.add({
      id: 'station:portal', pos: st.portal.pos, radius: 2.8,
      label: () => (ctx.player.state !== 'play' ? null : ctx.player.carrying ? 'Portal 🌀 (sem ovo nas mãos!)' : 'Portal 🌀'),
      action: () => { if (!ctx.player.carrying) this.openMenu('portal'); },
    });
    ctx.interactions.add({
      id: 'station:shop', pos: st.shop.pos, radius: 2.8,
      label: () => (ctx.player.state === 'play' && !ctx.player.carrying ? 'Loja 🛒' : null),
      action: () => this.openMenu('shop'),
    });
  }

  // ── Seta para o cercado ──────────────────────────
  #buildArrow() {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 10), mat('#ffbe0b', { emissive: '#664400' }));
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.4;
    g.add(cone);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.7), mat('#ffbe0b', { emissive: '#664400' }));
    shaft.position.z = -0.3;
    g.add(shaft);
    g.visible = false;
    this.ctx.scene.add(g);
    this.arrow = g;
  }

  // ── Ciclo ────────────────────────────────────────
  update(dt, t) {
    const { ctx } = this;
    const { input, player, profile } = ctx;

    if (input.wasPressedGlobal('Escape') && ctx.menus.isOpen) ctx.menus.close();
    if (input.wasPressedGlobal('F9') && profile && DEV_TOOLS) this.devPanel.toggle();

    updateMutationMaterials(t);
    const mouse = input.consumeMouse();
    if (profile) this.#updateGameplay(dt, t);
    this.music.update(dt);
    ctx.camera.update(dt, player.pos, ctx.menus.isOpen ? { dx: 0, dy: 0, wheel: 0 } : mouse);
    ctx.labels.update();
    this.world.followSun(player.pos);
    // Anoitecer ao aproximar do Mato do Tio
    const tio = ctx.map.layouts.at(-1);
    const duskTio = Math.max(0, Math.min(1, (player.pos.z - (tio.z0 - 20)) / 25));
    this.world.setDusk(Math.max(duskTio, ctx.events.night ? 0.85 : 0));   // Noite do Tobias: noite em todo o mapa
    ctx.renderer.render(ctx.scene, this.world.camera);
    this.#watchPerformance(dt);
    input.endFrame();
  }

  /** Largar o ovo fora do cercado: só mantendo o E carregado (com barrinha por cima do jogador). */
  #updateDropHold(dt) {
    const { ctx } = this;
    const pl = ctx.player;
    if (this.dropHold == null) return;
    const holding = ctx.input.isDown('KeyE') && pl.carrying && pl.state === 'play' && !ctx.base.contains(pl.pos);
    if (!holding) {
      if (this.dropHold < 0.25 && pl.carrying) ctx.hud.toast('🥚 Para largar o ovo aqui, mantém o E carregado.', '', 2.5);
      this.dropHold = null;
      ctx.labels.remove('dropHold');
      return;
    }
    this.dropHold += dt;
    const k = Math.min(1, this.dropHold / DROP_HOLD_SECONDS);
    const bar = '▰'.repeat(Math.round(k * 6)) + '▱'.repeat(6 - Math.round(k * 6));
    ctx.labels.set('dropHold', pl.pos.clone().setY(pl.pos.y + 3), `Largar o ovo ${bar}`, 'label3d income');
    if (k >= 1) {
      ctx.nests.drop(pl.releaseEgg(), pl.pos);
      ctx.audio.play('drop');
      this.dropHold = null;
      ctx.labels.remove('dropHold');
    }
  }

  /** Média do tempo por fotograma; abaixo de ~35 fps durante uns segundos → baixa a qualidade. */
  #watchPerformance(dt) {
    if (document.hidden) return;
    this.frameAvg = (this.frameAvg ?? 1 / 60) * 0.97 + dt * 0.03;
    this.slowFor = this.frameAvg > 1 / 35 ? (this.slowFor ?? 0) + dt : 0;
    if (this.slowFor > 4) {
      this.slowFor = 0;
      this.frameAvg = 1 / 60;
      if (this.world.lowerQuality()) console.info(`Qualidade baixada para o nível ${this.world.quality}`);
    }
  }

  #updateGameplay(dt, t) {
    const { ctx } = this;
    const { input, player, profile, base, map } = ctx;
    const stateAtStart = player.state;
    profile.stats.playSeconds += dt;
    // O corte maluco do Pai passa ao fim de uns minutos
    if (profile.avatar.tempHaircut && profile.avatar.tempHaircut.until < Date.now()) {
      profile.avatar.tempHaircut = null;
      player.applyAvatar(profile.avatar);
    }

    // Missões diárias: nadar e ganhar moedas contam a cada fotograma
    if (ctx.pool.active) this.#missionsDone(addProgress(profile, 'swim', dt));
    this.#missionsDone(addProgress(profile, 'earn', totalIncome(profile) * dt));
    // Prémio do dia: aparece sozinho uns segundos depois de entrar (não durante o tutorial nem com menus abertos)
    this.loginDelay = (this.loginDelay ?? 2) - dt;
    if (this.loginDelay < 0 && !this.loginOffered && profile.tutorialDone && !ctx.menus.isOpen && player.state === 'play' && canClaimLogin(profile)) {
      this.loginOffered = true;
      openLoginReward(ctx);
    }
    // Boosts da Loja: contam só com o jogo aberto
    for (const b of tickBoosts(profile, dt)) ctx.hud.toast(`${b.icon} ${b.name} acabou.`, '', 3);
    const disguised = (profile.boosts?.disguise ?? 0) > 0;
    if (disguised) ctx.labels.set('disguise', player.pos.clone().setY(player.pos.y + 3), '🥸', 'label3d station-name');
    else ctx.labels.remove('disguise');
    player.update(dt, input, ctx.camera.yaw);
    ctx.pool.update(dt, t);

    // Apanhado: pulinho, depois volta à entrada da zona onde foi apanhado
    if (player.state === 'caught') {
      this.caughtTimer -= dt;
      const k = 1 - this.caughtTimer / CONFIG.game.caughtAnimSeconds;
      player.person.body.position.y = this.haircut ? 0 : Math.sin(Math.min(1, k) * Math.PI) * 1.5;
      if (this.caughtTimer <= 0) {
        player.person.body.position.y = 0;
        if (this.haircut) { this.#giveCrazyHaircut(); this.haircut = null; }
        player.state = 'play';
        player.teleport(this.caughtBy.layout?.entrance ?? SPAWN, FACING_IN);
        ctx.camera.snapBehind(player.group.rotation.y);
        this.caughtBy.reset();
        // O guardião vai logo buscar o ovo que caiu (senão dava para tentar outra vez sem risco)
        const g = this.caughtBy;
        const loose = ctx.nests.looseFrom(g.layout?.index ?? -1);
        if (loose && g.setState) { g.fetchTarget = loose; g.setState('fetch'); }
        this.caughtBy = null;
      }
    }

    for (const z of ctx.zones) z.update(dt, t);
    ctx.nests.update(dt, t);
    ctx.hatchery.update(dt);
    ctx.fusion.update(dt, t);
    ctx.events.update(dt, t);
    ctx.thieves.update(dt);
    this.trail.update(dt);
    ctx.tutorial.update(dt, t);
    ctx.hud.setLock(ctx.thieves.lockLeft > 0 ? `🔒 ${Math.ceil(ctx.thieves.lockLeft)} s` : null);
    base.update(dt, t);
    ctx.interactions.update(player.pos);

    // Tecla E: dentro do cercado pousa o ovo onde o jogador está; senão interage
    if (stateAtStart === 'play' && player.state === 'play' && input.wasPressed('KeyE')) {
      if (player.carrying && base.penContains(player.pos, -0.3)) this.#placeEggHere();
      else if (!ctx.interactions.trigger() && player.carrying) {
        if (base.contains(player.pos)) {
          ctx.hud.toast('🥚 Leva o ovo para dentro do cercado e carrega E!', 'bad', 3);
        } else {
          // Fora do cercado, um toque no E já não larga o ovo (era fácil perdê-lo sem querer):
          // é preciso manter o E carregado DROP_HOLD_SECONDS.
          this.dropHold = 0;
        }
      }
    }
    this.#updateDropHold(dt);

    // Seta para o cercado quando se carrega um ovo
    const showArrow = !!player.carrying && !base.penContains(player.pos);
    this.arrow.visible = showArrow;
    if (showArrow) {
      const c = base.penCenter;
      this.arrow.position.set(player.pos.x, player.pos.y + 3.3, player.pos.z);
      this.arrow.rotation.y = Math.atan2(c.x - player.pos.x, c.z - player.pos.z);
    }

    // Estado do guardião: o que te persegue tem prioridade; senão, o da zona onde estás
    const layout = map.zoneAt(player.pos);
    const chaser = ctx.zones.find((z) => z.guardian?.state === 'chase' && z.guardian.isThief());
    // Passos (baixinho), um por passada
    const stepIdx = Math.floor(player.walkPhase / Math.PI);
    if (stepIdx !== this.lastStep && player.moving && !ctx.pool.active && !player.stealth) ctx.audio.play('step');
    this.lastStep = stepIdx;
    if (ctx.pool.active) ctx.hud.setGuardianStatus(null);
    else if (chaser) ctx.hud.setGuardianStatus(chaser.status());
    else if (layout) ctx.hud.setGuardianStatus(ctx.zones[layout.index].status());
    else ctx.hud.setGuardianStatus(null);

    // Entrar numa zona: aviso se a velocidade estiver abaixo da recomendada
    const zi = layout?.index ?? -1;
    if (zi !== this.lastZoneIndex) {
      this.lastZoneIndex = zi;
      if (layout) {
        if (zi > profile.maxZone) profile.maxZone = zi;
        if (layout.belowSpeed) {
          ctx.hud.toast(`⚠️ Precisas de ⚡ ${layout.cfg.minSpeed} para roubar aqui!`, 'bad', 4);
        }
      }
    }

    // Velocidade recomendada atingida
    for (const i of map.update(profile)) {
      const z = CONFIG.zones[i];
      ctx.hud.toast(`⚡ Já és rápido para: ${z.icon} ${z.name}!`, 'good', 5);
      ctx.hud.confetti(100);
      ctx.hud.burst('BOA!');
      ctx.audio.play('unlock');
      ctx.speech.say(`Já és rápido para ${z.name}!`);
    }

    ctx.hud.update(dt);
    this.autosave.update(dt);
  }
}

// Os modelos 3D carregam antes de montar o mundo — só os essenciais (guardião da
// Zona 1, animais das zonas 1–2, ladrão); os outros carregam em segundo plano e os
// animais passam de "receita" a modelo quando chegam (evento models:ready).
// Tempo-limite: se a rede encravar, arranca na mesma com os animais feitos em código.
const MODELS_TIMEOUT_MS = 10000;
document.getElementById('boot')?.replaceChildren('A carregar os animais… 🐾');
const modelsReady = Promise.race([
  preloadModels(['animals/tobias.glb', 'animals/guaxinim.glb', ...familyModelFiles, ...STATION_MODELS], modelFiles([0, 1])),
  new Promise((resolve) => setTimeout(resolve, MODELS_TIMEOUT_MS)),
]);
// Prenda de Natal: só abre a partir de 25/12 pela hora da internet (DT-36). Os modelos vão carregando entretanto.
waitForChristmas().then(() => {
  if (!document.getElementById('boot')) {
    document.getElementById('ui').insertAdjacentHTML('afterbegin', '<div class="loading" id="boot">A carregar os animais… 🐾</div>');
  }
  return modelsReady;
}).then(() => {
  document.getElementById('boot')?.remove();
  try {
    window.game = new Game();
  } catch (err) {
    console.error(err);
    document.getElementById('ui').innerHTML = `<div class="loading">Ups! O jogo não arrancou 😕<br><small>${err.message}</small></div>`;
    return;
  }
  // Resto dos modelos em segundo plano, zona a zona (para não carregar ~50 MB de uma vez)
  (async () => {
    for (let z = 2; z < CONFIG.zones.length; z++) {
      await preloadModels([], modelFiles([z]));
      bus.emit('models:ready', { zone: z });
    }
    await preloadModels();   // o que faltar (híbridos, etc.)
    bus.emit('models:ready', {});
  })();
});

