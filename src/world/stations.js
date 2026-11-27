// MUNDO · estruturas dos postos da base (sem placas): banca da Loja, Altar de Rebirth e
// Cadeado gigante. Cada uma é um grupo em coordenadas locais com a frente virada para +Z;
// a Base roda-o para ficar de frente para o cercado. Pessoas do pack CUTES (lojista,
// segurança) dão vida aos postos; se o modelo não carregar, o posto funciona na mesma.
//
// Cada builder devolve { group, update(dt, t, state) , solids: [[x, z, w, d, h], …] (locais) }.

import * as THREE from 'three';
import { box, mat } from './instancing.js';
import { instantiateModel } from '../animals/models.js';
import { buildEggMesh } from '../eggs/eggs.js';

export const STATION_MODELS = ['people/shopkeeper.glb', 'people/guard.glb'];

/** Pessoa CUTES em pé (a mexer-se no "Idle"), com ~2,3 m de altura. */
function npc(file, height = 2.3) {
  const inst = instantiateModel({ file, size: 1, idle: 'Idle' });
  if (!inst) return null;
  inst.root.scale.multiplyScalar(height / inst.height);
  return inst;
}

function cyl(r, h, color, x, y, z, extra = {}, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, extra.rBottom ?? r, h, seg), extra.material ?? mat(color));
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ── Loja: banca de mercado ───────────────────────────────────────────
export function buildShop() {
  const g = new THREE.Group();
  const WOOD = '#a0623a', WOOD_LIGHT = '#c98b55';
  // Balcão
  g.add(box(3.4, 1.0, 0.8, WOOD, 0, 0, 0.9));
  g.add(box(3.6, 0.1, 1.0, WOOD_LIGHT, 0, 1.0, 0.9));
  for (let i = 0; i < 4; i++) g.add(box(0.06, 0.8, 0.02, '#7a4a2a', -1.2 + i * 0.8, 0.1, 1.31));   // tábuas da frente
  // Postes e telhado de lona às riscas (inclinado para a frente)
  for (const [x, z, h] of [[-1.65, 1.25, 2.5], [1.65, 1.25, 2.5], [-1.65, -1.3, 2.9], [1.65, -1.3, 2.9]]) g.add(box(0.16, h, 0.16, WOOD, x, 0, z));
  const awning = new THREE.Group();
  awning.position.set(0, 2.72, 0);
  awning.rotation.x = 0.16;
  const stripes = 7, sw = 3.8 / stripes;
  for (let i = 0; i < stripes; i++) {
    const c = i % 2 ? '#ffffff' : '#e63946';
    const s = box(sw, 0.08, 3.2, c, -1.9 + sw * (i + 0.5), 0, 0);
    awning.add(s);
    // franja da frente (bandeirolas)
    const f = box(sw * 0.8, 0.28, 0.04, c, -1.9 + sw * (i + 0.5), -0.28, 1.6);
    awning.add(f);
  }
  g.add(awning);
  // Prateleira de trás com ovos
  g.add(box(3.2, 0.08, 0.5, WOOD_LIGHT, 0, 1.35, -1.15));
  g.add(box(3.2, 0.08, 0.5, WOOD_LIGHT, 0, 2.0, -1.15));
  const eggs = [];
  const rar = ['comum', 'raro', 'epico', 'comum', 'lendario', 'raro', 'comum', 'mitico'];
  rar.forEach((r, i) => {
    const e = buildEggMesh({ zone: i % 3, rarity: r, size: 'P' });
    e.scale.multiplyScalar(0.55);
    e.position.set(-1.3 + (i % 4) * 0.85, i < 4 ? 1.65 : 2.3, -1.15);
    g.add(e);
    eggs.push(e);
  });
  // Cesto com ovos no balcão e caixa registadora
  g.add(cyl(0.42, 0.3, '#c68642', -0.9, 1.1, 0.9, { rBottom: 0.32 }));
  for (let i = 0; i < 3; i++) {
    const e = buildEggMesh({ zone: i, rarity: ['comum', 'raro', 'comum'][i], size: 'P' });
    e.scale.multiplyScalar(0.45);
    e.position.set(-1.05 + i * 0.16, 1.5, 0.85 + (i % 2) * 0.12);
    g.add(e);
  }
  g.add(box(0.6, 0.35, 0.45, '#3d5a80', 0.9, 1.1, 0.85));
  g.add(box(0.5, 0.06, 0.3, '#98c1d9', 0.9, 1.45, 0.78));
  const coin = cyl(0.14, 0.05, '#ffd60a', 0.5, 1.1, 1.05, { material: new THREE.MeshStandardMaterial({ color: '#ffd60a', metalness: 0.7, roughness: 0.3 }) });
  coin.rotation.x = Math.PI / 2;
  g.add(coin);
  // Lanterna pendurada
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe08a' }));
  lantern.position.set(1.2, 2.3, 1.1);
  g.add(lantern);
  // Lojista atrás do balcão
  const keeper = npc('people/shopkeeper.glb', 2.2);
  if (keeper) { keeper.root.position.set(0, 0, -0.3); g.add(keeper.root); }

  return {
    group: g,
    solids: [[0, 0.9, 3.6, 1.0, 1.1], [0, -0.6, 3.4, 1.8, 2.9]],
    update(dt, t) {
      keeper?.mixer?.update(dt);
      lantern.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
      eggs.forEach((e, i) => { e.rotation.y = Math.sin(t * 1.5 + i) * 0.25; });
    },
  };
}

// ── Altar de Rebirth ─────────────────────────────────────────────────
export function buildAltar() {
  const g = new THREE.Group();
  const STONE = '#b8b5c8', MARBLE = '#ece6ff';
  g.add(cyl(1.95, 0.22, STONE, 0, 0, 0, {}, 32));
  g.add(cyl(1.5, 0.22, '#cfcbe0', 0, 0.22, 0, {}, 32));
  g.add(box(0.9, 1.0, 0.9, MARBLE, 0, 0.44, 0));
  g.add(box(1.1, 0.12, 1.1, '#d6ccff', 0, 1.44, 0));
  // Colunas com orbes
  const orbs = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const x = Math.cos(a) * 1.7, z = Math.sin(a) * 1.7;
    g.add(cyl(0.16, 2.0, MARBLE, x, 0.22, z, {}, 12));
    g.add(box(0.42, 0.14, 0.42, STONE, x, 2.22, z));
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: '#c77dff' }));
    orb.position.set(x, 2.55, z);
    g.add(orb);
    orbs.push(orb);
  }
  // Cristal a flutuar, anel e faíscas a orbitar
  const crystalMat = new THREE.MeshStandardMaterial({ color: '#b388ff', emissive: '#7b2cbf', emissiveIntensity: 0.8, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.92 });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), crystalMat);
  crystal.scale.y = 1.6;
  g.add(crystal);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 8, 40), new THREE.MeshBasicMaterial({ color: '#e0aaff' }));
  g.add(ring);
  const sparks = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd60a' : '#ffffff' }));
    g.add(s);
    return s;
  });
  const glow = new THREE.PointLight('#c77dff', 1.2, 7, 2);
  glow.position.set(0, 2.3, 0);
  g.add(glow);

  return {
    group: g,
    solids: [[0, 0, 1.1, 1.1, 1.6], ...[0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0.4, 0.4, 2.4]; })],
    /** state.ready = já dá para fazer rebirth: brilha e roda mais. */
    update(dt, t, state = {}) {
      const k = state.ready ? 1 : 0;
      const sp = 1 + k * 1.5;
      crystal.position.y = 2.25 + Math.sin(t * 2) * 0.12;
      crystal.rotation.y += dt * 1.2 * sp;
      ring.position.y = crystal.position.y;
      ring.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.4, 0, t * 0.8 * sp);
      crystalMat.emissiveIntensity = 0.6 + k * 0.8 + Math.sin(t * 4) * 0.2;
      glow.intensity = 0.8 + k * 1.6 + Math.sin(t * 4) * 0.3;
      sparks.forEach((s, i) => {
        const a = t * (1.2 + k) + (i / sparks.length) * Math.PI * 2;
        s.position.set(Math.cos(a) * 1.15, crystal.position.y + Math.sin(a * 2) * 0.35, Math.sin(a) * 1.15);
        s.rotation.y += dt * 4;
      });
      orbs.forEach((o, i) => o.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.15 + k * 0.25));
    },
  };
}

// ── Cadeado gigante com segurança ────────────────────────────────────
export function buildLock() {
  const g = new THREE.Group();
  g.add(box(2.3, 0.4, 2.0, '#9a9a9a', 0, 0, 0));
  g.add(box(2.1, 0.06, 1.8, '#b5b5b5', 0, 0.4, 0));
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcf3f', metalness: 0.25, roughness: 0.35, emissive: '#000000' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 0.75), gold);
  body.position.set(0, 0.46 + 0.675, 0);
  body.castShadow = true;
  g.add(body);
  // Buraco da fechadura
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), mat('#2b2b2b'));
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, 1.25, 0.39);
  g.add(hole);
  g.add(box(0.1, 0.3, 0.05, '#2b2b2b', 0, 0.92, 0.39));
  // Argola (sobe quando está aberto, desce quando está ativo)
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 12, 28, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#d9dde3', metalness: 0.85, roughness: 0.25 }));
  shackle.castShadow = true;
  g.add(shackle);
  // Luz de estado no plinto
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshBasicMaterial({ color: '#06d6a0' }));
  lamp.position.set(0.85, 0.6, 0.75);
  g.add(lamp);
  // Chave gigante a flutuar
  const key = new THREE.Group();
  const keyMat = new THREE.MeshStandardMaterial({ color: '#ffd60a', metalness: 0.3, roughness: 0.35 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), keyMat);
  bow.position.x = -0.45;
  key.add(bow);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), keyMat);
  key.add(shaft);
  for (const x of [0.22, 0.32]) { const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), keyMat); tooth.position.set(x, -0.1, 0); key.add(tooth); }
  key.position.set(-1.25, 2.1, 0.5);
  g.add(key);
  // Segurança
  const guard = npc('people/guard.glb', 2.3);
  if (guard) { guard.root.position.set(1.55, 0, -0.35); guard.root.rotation.y = -0.3; g.add(guard.root); }

  let lift = 0.4;
  return {
    group: g,
    solids: [[0, 0, 2.3, 2.0, 2.4]],
    /** state.active (cadeado ligado) / state.cooldown (a recarregar). */
    update(dt, t, state = {}) {
      guard?.mixer?.update(dt);
      const want = state.active ? 0 : 0.4;
      lift += (want - lift) * Math.min(1, dt * 6);
      shackle.position.set(0, 1.81 + lift, 0);
      lamp.material.color.set(state.active ? '#4cc9f0' : state.cooldown ? '#ff9f1c' : '#06d6a0');
      gold.emissive.set(state.active ? '#1b4b5a' : '#2a1d00');
      key.visible = !state.active;
      key.position.y = 2.1 + Math.sin(t * 2) * 0.12;
      key.rotation.y = t * 1.4;
    },
  };
}

// ── Portal (teleporte pago para as zonas) ────────────────────────────
export function buildPortal() {
  const g = new THREE.Group();
  const STONE = '#8d8aa3';
  g.add(cyl(1.7, 0.25, STONE, 0, 0, 0, {}, 28));
  g.add(cyl(1.35, 0.15, '#b8b5c8', 0, 0.25, 0, {}, 28));
  // Arco de pedra (anel em pé) com runas a brilhar
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.22, 10, 32), mat('#6d6a85'));
  ring.position.y = 1.75;
  ring.castShadow = true;
  g.add(ring);
  const runes = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.5), new THREE.MeshBasicMaterial({ color: '#3dff7a' }));
    r.position.set(Math.cos(a) * 1.25, 1.75 + Math.sin(a) * 1.25, 0);
    r.rotation.z = a;
    g.add(r);
    runes.push(r);
  }
  // Remoinho: disco com espiral desenhada em canvas, a rodar
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, '#3dff7a'); grad.addColorStop(0.75, '#00d1ff'); grad.addColorStop(1, '#7b2cff');
  x.fillStyle = grad; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 5;
  for (let k = 0; k < 4; k++) { x.beginPath(); for (let t = 0; t < 1; t += 0.02) { const a = k * Math.PI / 2 + t * 6; x.lineTo(64 + Math.cos(a) * t * 60, 64 + Math.sin(a) * t * 60); } x.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const swirlMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), swirlMat);
  swirl.position.y = 1.75;
  g.add(swirl);
  // Faíscas a subir
  const sparks = Array.from({ length: 10 }, (_, i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: i % 2 ? '#3dff7a' : '#00d1ff' }));
    g.add(s);
    return { s, a: Math.random() * Math.PI * 2, t: Math.random() };
  });
  const glow = new THREE.PointLight('#3dff7a', 1, 6, 2);
  glow.position.set(0, 1.75, 0.6);
  g.add(glow);
  return {
    group: g,
    solids: [[-1.25, 0, 0.45, 0.6, 3], [1.25, 0, 0.45, 0.6, 3]],
    update(dt, t) {
      swirl.rotation.z -= dt * 2.4;
      swirl.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
      runes.forEach((r, i) => r.material.color.setHSL(0.36 + 0.1 * Math.sin(t * 2 + i), 1, 0.55));
      glow.intensity = 0.9 + Math.sin(t * 4) * 0.3;
      for (const p of sparks) {
        p.t = (p.t + dt * 0.5) % 1;
        p.s.position.set(Math.cos(p.a + t) * 1.4, 0.3 + p.t * 3.2, Math.sin(p.a + t) * 0.5);
        p.s.scale.setScalar(1 - p.t);
      }
    },
  };
}
