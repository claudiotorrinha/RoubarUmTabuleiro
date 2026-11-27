// OVOS/ANIMAIS · máquina de fusão da base.
// - Dois animais iguais → o animal de raridade acima da mesma zona (Mítico + Mítico → o secreto).
// - Combinações da tabela CONFIG.hybrids → híbrido (raridade acima do pai mais raro, zona mais alta).
// - Outras misturas não funcionam (a máquina explica porquê).
// A fusão demora uns segundos (a máquina abana e deita faíscas) e usa o relógio real,
// por isso também acaba com o jogo fechado. Pequena hipótese de "fusão perfeita" (com mutação).

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { bus } from '../core/events.js';
import { uid } from '../core/rng.js';
import { mat, box } from '../world/instancing.js';
import { sellPrice } from '../animals/income.js';
import { forceMutation } from '../animals/mutations.js';
import { tierSpecies, speciesRarity } from './eggs.js';

const SIZE_ORDER = ['P', 'M', 'G', 'XL'];

export function findHybrid(a, b) {
  return CONFIG.hybrids.find((h) => (h.a === a && h.b === b) || (h.a === b && h.b === a)) ?? null;
}

/**
 * O que sai de dois animais (sem sortear mutação). Devolve null se não se misturam.
 * { kind: 'upgrade'|'hybrid', id, zone, rarity, size }
 */
export function fusionResult(a, b) {
  const order = CONFIG.rarityOrder;
  const size = SIZE_ORDER[Math.max(SIZE_ORDER.indexOf(a.size), SIZE_ORDER.indexOf(b.size))];
  const h = findHybrid(a.id, b.id);
  if (h) {
    const top = Math.max(order.indexOf(a.rarity), order.indexOf(b.rarity));
    return { kind: 'hybrid', id: h.id, zone: Math.max(a.zone, b.zone), rarity: order[Math.min(order.length - 1, top + 1)], size };
  }
  if (a.id === b.id) {
    // Um animal da raridade seguinte da mesma zona (escolhido pela posição na prateleira, para a
    // máquina mostrar o resultado antes de fundir). Dois Míticos dão o secreto.
    const r = speciesRarity(a.zone, a.id) ?? a.rarity;
    const ri = order.indexOf(r);
    if (r !== 'secreto' && order[ri + 1] && order[ri + 1] !== 'secreto') {
      const here = tierSpecies(a.zone, r), next = tierSpecies(a.zone, order[ri + 1]);
      const id = next[Math.max(0, here.indexOf(a.id)) % next.length];
      return { kind: 'upgrade', id, zone: a.zone, rarity: order[ri + 1], size };
    }
    if (r === 'mitico') return { kind: 'upgrade', id: CONFIG.zones[a.zone].secret, zone: a.zone, rarity: 'secreto', size };
    // Secreto + secreto: o mesmo, um tamanho acima
    const up = SIZE_ORDER[Math.min(SIZE_ORDER.length - 1, SIZE_ORDER.indexOf(size) + 1)];
    return { kind: 'upgrade', id: a.id, zone: a.zone, rarity: a.rarity, size: up };
  }
  return null;
}

export function fusionCost(a, b, profile) {
  return Math.round((sellPrice(a, profile) + sellPrice(b, profile)) * CONFIG.fusion.costFactor);
}

export class FusionMachine {
  constructor(ctx, pos) {
    this.ctx = ctx;
    this.pos = pos.clone();
    this.#build();
    ctx.colliders.addCentered(pos.x, pos.z, 2.6, 2.6, 2.4, { tag: 'fusion' });
  }

  get profile() { return this.ctx.profile; }
  get busy() { return !!this.profile?.fusion; }

  #build() {
    const g = new THREE.Group();
    g.position.copy(this.pos);
    const body = box(2.4, 1.8, 2.0, '#6a4c93', 0, 0, 0);
    g.add(body);
    for (const s of [-1, 1]) {
      const funnel = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.8, 12, 1, true), mat('#c0c0c0', { side: THREE.DoubleSide }));
      funnel.rotation.x = Math.PI;
      funnel.position.set(s * 0.7, 2.2, 0);
      g.add(funnel);
    }
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(0.7, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#a2d2ff', transparent: true, opacity: 0.45, emissive: '#1b3b6f' }));
    this.dome.position.set(0, 1.8, 0.4);
    g.add(this.dome);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#06d6a0' }));
    this.lamp.position.set(0, 1.2, 1.02);
    g.add(this.lamp);
    // Faíscas (reutilizadas)
    this.sparks = Array.from({ length: 14 }, () => {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: '#ffd60a' }));
      s.visible = false;
      g.add(s);
      return { mesh: s, v: new THREE.Vector3(), life: 0 };
    });
    this.group = g;
    this.ctx.scene.add(g);
  }

  /** Animal de uma referência { inv: bool, i } (cercado ou inventário). */
  animalAt(ref) {
    const p = this.profile;
    return ref.inv ? p.inventory?.[ref.i] ?? null : p.slots[ref.i]?.animal ?? null;
  }

  /**
   * Começa uma fusão com dois animais. Aceita índices do cercado (números) ou
   * referências { inv, i } (cercado ou inventário). Devolve { ok, reason }.
   */
  start(refA, refB) {
    const p = this.profile;
    const ra = typeof refA === 'number' ? { inv: false, i: refA } : refA;
    const rb = typeof refB === 'number' ? { inv: false, i: refB } : refB;
    if (this.busy) return { ok: false, reason: 'A máquina já está a trabalhar!' };
    const a = this.animalAt(ra), b = this.animalAt(rb);
    if (!a || !b || a === b) return { ok: false, reason: 'Escolhe dois animais.' };
    const res = fusionResult(a, b);
    if (!res) return { ok: false, reason: 'Estes dois não se misturam. Experimenta dois iguais ou descobre um híbrido!' };
    const cost = fusionCost(a, b, p);
    if (p.coins < cost) return { ok: false, reason: 'Não tens moedas suficientes.' };
    p.coins -= cost;
    for (const [ref, an] of [[ra, a], [rb, b]]) {
      if (ref.inv) p.inventory.splice(p.inventory.indexOf(an), 1);
      else this.ctx.hatchery.takeAnimal(ref.i);
    }
    const perfect = Math.random() < CONFIG.fusion.perfectChance * (this.perfectLuck ?? 1);
    const animal = {
      uid: uid(), id: res.id, zone: res.zone, rarity: res.rarity, size: res.size,
      mutation: perfect ? forceMutation() : null, bornAt: Date.now(), fused: true,
    };
    p.fusion = { animal, perfect, kind: res.kind, endsAt: Date.now() + CONFIG.fusion.seconds * 1000 };
    this.ctx.audio.play('fusion');
    bus.emit('fusion:start', p.fusion);
    return { ok: true };
  }

  /** Segundos que faltam (0 se não há fusão). */
  get secondsLeft() {
    const f = this.profile?.fusion;
    return f ? Math.max(0, (f.endsAt - Date.now()) / 1000) : 0;
  }

  #finish() {
    const p = this.profile, f = p.fusion;
    const out = this.pos.clone().add(new THREE.Vector3(3, 0, 0));
    let i = this.ctx.hatchery.addAnimal(f.animal, out);
    if (i < 0) {
      // Cercado cheio: vai para o inventário
      if (this.ctx.hatchery.inventoryFull) {
        if (!this.fullWarned) { this.fullWarned = true; bus.emit('toast', { text: 'A fusão acabou, mas o cercado e o inventário estão cheios! Vende alguns animais.', kind: 'bad' }); }
        return;
      }
      this.ctx.hatchery.inventory.push(f.animal);
      bus.emit('toast', { text: '🎒 O cercado está cheio: o animal da fusão foi para o inventário.', kind: '' });
      i = -1;
    }
    this.fullWarned = false;
    p.fusion = null;
    const isNew = this.ctx.hatchery.register(f.animal);
    bus.emit('fusion:done', { animal: f.animal, perfect: f.perfect, kind: f.kind, isNew, index: i });
  }

  update(dt, t) {
    const p = this.profile;
    const working = !!p?.fusion && Date.now() < p.fusion.endsAt;
    // Abanar, luz a piscar e faíscas enquanto trabalha
    this.group.position.x = this.pos.x + (working ? Math.sin(t * 40) * 0.05 : 0);
    this.group.position.z = this.pos.z + (working ? Math.cos(t * 33) * 0.04 : 0);
    this.lamp.material.color.set(working ? (Math.floor(t * 6) % 2 ? '#ff006e' : '#ffd60a') : (p?.fusion ? '#ffd60a' : '#06d6a0'));
    this.dome.material.emissive.set(working ? '#7b2cbf' : '#1b3b6f');
    for (const s of this.sparks) {
      if (s.life <= 0 && working && Math.random() < dt * 12) {
        s.life = 0.6;
        s.mesh.position.set(0, 2, 0.4);
        s.v.set((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4);
        s.mesh.visible = true;
      }
      if (s.life > 0) {
        s.life -= dt;
        s.v.y -= 9 * dt;
        s.mesh.position.addScaledVector(s.v, dt);
        if (s.life <= 0) s.mesh.visible = false;
      }
    }
    if (p?.fusion) {
      this.ctx.labels.set('fusion', this.pos.clone().setY(3.4), working ? `⚗️ ${Math.ceil(this.secondsLeft)} s` : '⚗️ Pronto!', 'label3d');
      if (!working) this.#finish();
    } else {
      this.ctx.labels.remove('fusion');
    }
  }
}
