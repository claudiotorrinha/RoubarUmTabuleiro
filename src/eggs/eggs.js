// OVOS/ANIMAIS · sortear ovos e desenhá-los (cores/padrão da zona, brilho da raridade).

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { weightedPick, uid } from '../core/rng.js';

/**
 * Sorteia um ovo para uma zona. `luck` > 1 favorece raridades altas
 * (ninhos perto do guardião). Secretos só com allowSecret (eventos).
 */
export function rollEgg(zone, luck = 1, { allowSecret = false } = {}) {
  const weights = {};
  CONFIG.rarityOrder.forEach((key, i) => {
    const r = CONFIG.rarities[key];
    if (key === 'secreto' && !allowSecret) return;
    weights[key] = (key === 'secreto' ? 1 : r.chance) * Math.pow(luck, i);
  });
  const sizeWeights = Object.fromEntries(Object.entries(CONFIG.sizes).map(([k, s]) => [k, s.chance]));
  return { uid: uid(), zone, rarity: weightedPick(weights), size: weightedPick(sizeWeights) };
}

/** Animais de uma raridade numa zona (lista). */
export function tierSpecies(zone, rarity) {
  const z = CONFIG.zones[zone];
  return rarity === 'secreto' ? [z.secret] : (z.animals[rarity] ?? []);
}

/** Todos os animais normais de uma zona (sem o secreto), da raridade mais baixa para a mais alta. */
export function zoneSpecies(zone) {
  const z = CONFIG.zones[zone];
  return CONFIG.rarityOrder.filter((r) => r !== 'secreto').flatMap((r) => z.animals[r] ?? []);
}

/** Raridade "natural" de um animal na sua zona (ou null). */
export function speciesRarity(zone, id) {
  const z = CONFIG.zones[zone];
  if (z.secret === id) return 'secreto';
  return CONFIG.rarityOrder.find((r) => z.animals[r]?.includes(id)) ?? null;
}

/** Id do animal que sai de um ovo: a raridade escolhe a "prateleira" e sai um animal dela ao calhas. */
export function animalIdForEgg(egg) {
  const list = tierSpecies(egg.zone, egg.rarity);
  return list[Math.floor(Math.random() * list.length)];
}

// ── Aspeto ────────────────────────────────────────────
const texCache = new Map();
function eggTexture(zone) {
  if (texCache.has(zone)) return texCache.get(zone);
  const [base, pattern] = CONFIG.zones[zone].eggColors;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = pattern;
  // Padrão: riscas em zigue-zague + pintas
  g.beginPath();
  for (let x = 0; x <= 128; x += 16) g.lineTo(x, 60 + (x / 16 % 2 ? 10 : -10));
  for (let x = 128; x >= 0; x -= 16) g.lineTo(x, 72 + (x / 16 % 2 ? 10 : -10));
  g.fill();
  for (let i = 0; i < 10; i++) {
    g.beginPath();
    g.arc((i * 37) % 128, (i * 53) % 50 + (i % 2 ? 0 : 80), 6, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(zone, tex);
  return tex;
}

const eggGeo = new THREE.SphereGeometry(0.5, 18, 14);
eggGeo.scale(0.75, 1, 0.75);
const haloGeo = new THREE.SphereGeometry(0.62, 16, 12);
haloGeo.scale(0.8, 1, 0.8);

export function buildEggMesh(egg) {
  const rarity = CONFIG.rarities[egg.rarity];
  const size = CONFIG.sizes[egg.size];
  const group = new THREE.Group();
  const m = new THREE.Mesh(eggGeo, new THREE.MeshStandardMaterial({
    map: eggTexture(egg.zone), roughness: 0.5, metalness: 0.05,
    emissive: new THREE.Color(rarity.color), emissiveIntensity: rarity.glow * 0.35,
  }));
  m.castShadow = true;
  group.add(m);
  if (rarity.glow > 0) {
    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({
      color: rarity.color, transparent: true, opacity: 0.15 + rarity.glow * 0.15, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    group.add(halo);
    group.userData.halo = halo;
  }
  group.scale.setScalar(size.scale);
  group.userData.egg = egg;
  return group;
}

export function eggLabel(egg) {
  const r = CONFIG.rarities[egg.rarity];
  const m = egg.mutation ? ` ${CONFIG.mutations[egg.mutation]?.icon ?? ''}` : '';
  return `${r.label} · ${CONFIG.sizes[egg.size].label}${m}`;
}
