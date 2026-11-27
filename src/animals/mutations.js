// OVOS/ANIMAIS · mutações: sorteio ao chocar e aspeto (substitui os materiais do animal).

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';

/**
 * Sorteia uma mutação (ou null). `luck` multiplica todas as chances; `boosts`
 * multiplica as de uma mutação (ex.: { dourado: 6 } na Hora Dourada).
 */
export function rollMutation(luck = 1, { includeEvent = false, boosts = {} } = {}) {
  const r = Math.random();
  let acc = 0;
  // Das mais raras para as mais comuns
  const list = Object.entries(CONFIG.mutations)
    .filter(([, m]) => includeEvent || !m.event)
    .sort((a, b) => a[1].chance - b[1].chance);
  for (const [id, m] of list) {
    acc += m.chance * luck * (boosts[id] ?? 1);
    if (r < acc) return id;
  }
  return null;
}

/** Mutação garantida (fusão perfeita): escolhe pelas chances relativas. */
export function forceMutation() {
  const list = Object.entries(CONFIG.mutations).filter(([, m]) => !m.event && m.chance > 0);
  const total = list.reduce((s, [, m]) => s + m.chance, 0);
  let r = Math.random() * total;
  for (const [id, m] of list) { r -= m.chance; if (r <= 0) return id; }
  return list[0][0];
}

// Materiais partilhados (o arco-íris e o estrelado animam-se em updateMutationMaterials)
const materials = {
  dourado: new THREE.MeshStandardMaterial({ color: '#ffc933', metalness: 1, roughness: 0.25, emissive: '#3d2a00' }),
  diamante: new THREE.MeshStandardMaterial({ color: '#bdf4ff', metalness: 0.2, roughness: 0.02, emissive: '#1b5a6e', transparent: true, opacity: 0.88 }),
  arcoiris: new THREE.MeshStandardMaterial({ color: '#ff0000', metalness: 0.3, roughness: 0.35, emissive: '#330000' }),
  bolo: new THREE.MeshStandardMaterial({ color: '#ffafcc', roughness: 0.8, emissive: '#3a1020' }),
  estrelado: new THREE.MeshStandardMaterial({ color: '#1d2d6b', metalness: 0.5, roughness: 0.3, emissive: '#2b2d8f' }),
};

/** Aplica o aspeto de uma mutação a um animal construído (buildAnimal). */
export function applyMutation(built, mutation) {
  const m = materials[mutation];
  if (!m) return;
  built.group.traverse((o) => {
    if (!o.isMesh || o.userData.keepMaterial) return;
    // Os híbridos têm planos de corte próprios: clonar para manter o corte
    if (o.material?.clippingPlanes?.length) {
      const c = m.clone();
      c.clippingPlanes = o.material.clippingPlanes;
      o.material = c;
    } else {
      o.material = m;
    }
  });
  if (mutation === 'estrelado' || mutation === 'diamante') {
    // Brilhos à volta
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: mutation === 'estrelado' ? '#ffe066' : '#ffffff' }));
      s.userData.orbit = i * 2.1;
      s.userData.keepMaterial = true;
      s.position.y = 1.2;
      built.rig.add(s);
    }
  }
}

/** Anima as cores partilhadas (chamar uma vez por frame). */
export function updateMutationMaterials(t) {
  materials.arcoiris.color.setHSL((t * 0.25) % 1, 0.85, 0.55);
  materials.arcoiris.emissive.setHSL((t * 0.25) % 1, 0.8, 0.12);
  materials.estrelado.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.3;
}

export function mutationLabel(id) {
  const m = CONFIG.mutations[id];
  return m ? `${m.icon} ${m.label}` : '';
}
