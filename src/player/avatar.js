// JOGADOR · personagem em blocos (usado pelo avatar do jogador e pelos familiares).
// A frente da personagem é +Z local.

import * as THREE from 'three';
import { mat } from '../world/instancing.js';

function part(w, h, d, color, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/**
 * look: { skin, shirt, pants, hair, hairColor, hat?, glasses?, beard?, helmet?, apron? }
 * Devolve { group, parts, setLook(look) }.
 */
export function buildPerson(look, scale = 1) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(scale);
  group.add(body);

  const parts = {};
  // Pernas e braços com pivô na anca/ombro para animar.
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(0.17 * s, 0.72, 0);
    part(0.28, 0.72, 0.3, look.pants, 0, -0.36, 0, leg);
    body.add(leg);
    parts[s < 0 ? 'legL' : 'legR'] = leg;

    const arm = new THREE.Group();
    arm.position.set(0.47 * s, 1.42, 0);
    part(0.22, 0.66, 0.24, look.shirt, 0, -0.3, 0, arm);
    part(0.2, 0.14, 0.22, look.skin, 0, -0.68, 0, arm);
    body.add(arm);
    parts[s < 0 ? 'armL' : 'armR'] = arm;
  }
  parts.torso = part(0.72, 0.74, 0.42, look.shirt, 0, 1.09, 0, body);

  const head = new THREE.Group();
  head.position.set(0, 1.47, 0);
  body.add(head);
  parts.head = head;
  part(0.56, 0.56, 0.52, look.skin, 0, 0.3, 0, head);
  parts.eyes = [];
  for (const s of [-1, 1]) {
    parts.eyes.push(part(0.08, 0.1, 0.02, '#1d2433', 0.12 * s, 0.34, 0.265, head));
  }
  part(0.16, 0.04, 0.02, '#b5523b', 0, 0.17, 0.265, head); // boca

  const extras = new THREE.Group();   // cabelo, chapéu, óculos, barba…
  const bodyExtras = new THREE.Group();   // gola da camisola
  body.add(bodyExtras);
  head.add(extras);

  const setLook = (l) => {
    look = { ...look, ...l };
    // Cores da roupa
    parts.torso.material = mat(look.shirt);
    for (const a of [parts.armL, parts.armR]) a.children[0].material = mat(look.shirt);
    for (const g of [parts.legL, parts.legR]) g.children[0].material = mat(look.pants);
    extras.clear();
    bodyExtras.clear();
    buildHair(extras, look.hair, look.hairColor);
    if (look.glasses) buildGlasses(extras, typeof look.glasses === 'string' ? look.glasses : undefined);
    if (look.collar) part(0.46, 0.09, 0.46, look.collar, 0, 1.42, 0.01, bodyExtras);   // gola à volta do pescoço
    if (look.beard) part(0.5, 0.2, 0.1, look.hairColor, 0, 0.1, 0.25, extras);
    if (look.helmet) buildHelmet(extras, look.helmet);
    else if (look.hat && look.hat !== 'nenhum') buildHat(extras, look.hat, look.shirt);
    if (look.apron) part(0.6, 0.6, 0.04, look.apron, 0, -0.35, 0.23, extras);
  };
  setLook(look);

  return { group, body, parts, setLook, get look() { return look; } };
}

function buildHair(g, style, color) {
  switch (style) {
    case 'careca':
      break;
    case 'franja':
      part(0.6, 0.14, 0.56, color, 0, 0.62, 0, g);
      part(0.6, 0.14, 0.06, color, 0, 0.5, 0.27, g);                        // franja direita na testa
      for (const s of [-1, 1]) part(0.06, 0.24, 0.5, color, 0.3 * s, 0.48, -0.02, g);
      part(0.58, 0.3, 0.06, color, 0, 0.44, -0.27, g);
      break;
    case 'despenteado':
      part(0.6, 0.14, 0.56, color, 0, 0.62, 0, g);
      [[-0.18, 0.08, 0.5], [0.02, 0.15, -0.4], [0.2, 0.04, 0.7], [-0.05, -0.12, -0.6], [0.16, -0.15, 0.3], [-0.2, -0.08, -0.2]].forEach(([x, z, r]) => {
        const tuft = part(0.16, 0.14, 0.16, color, x, 0.74, z, g);           // tufos em todas as direções
        tuft.rotation.set(r * 0.6, r, r * 0.5);
      });
      part(0.5, 0.08, 0.06, color, 0.04, 0.55, 0.28, g);
      break;
    case 'espetado':
      part(0.58, 0.12, 0.54, color, 0, 0.6, 0, g);
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), mat(color));
        spike.position.set(-0.2 + i * 0.1, 0.78, (i % 2) * 0.1 - 0.05);
        g.add(spike);
      }
      break;
    case 'comprido':
      part(0.6, 0.16, 0.56, color, 0, 0.62, 0, g);
      part(0.6, 0.62, 0.14, color, 0, 0.3, -0.26, g);
      for (const s of [-1, 1]) part(0.08, 0.5, 0.5, color, 0.3 * s, 0.32, -0.02, g);
      break;
    case 'apanhado':
      part(0.6, 0.16, 0.56, color, 0, 0.62, 0, g);
      { const bun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat(color)); bun.position.set(0, 0.72, -0.22); g.add(bun); }
      break;
    case 'grisalho':
      for (const s of [-1, 1]) part(0.08, 0.25, 0.4, color, 0.3 * s, 0.42, -0.05, g);
      part(0.58, 0.18, 0.1, color, 0, 0.42, -0.26, g);
      break;
    case 'moicano':
      part(0.14, 0.34, 0.6, color, 0, 0.74, 0, g);
      break;
    case 'tigela':
      part(0.66, 0.22, 0.62, color, 0, 0.6, 0, g);
      part(0.66, 0.2, 0.08, color, 0, 0.5, 0.29, g);
      for (const s of [-1, 1]) part(0.08, 0.34, 0.6, color, 0.33 * s, 0.44, 0, g);
      part(0.66, 0.4, 0.08, color, 0, 0.4, -0.3, g);
      break;
    case 'carecaBrilhante': {
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#ffe0c2', metalness: 0.6, roughness: 0.1, emissive: '#553311' }));
      shine.position.set(0, 0.56, 0);
      shine.scale.set(0.95, 0.5, 0.9);
      g.add(shine);
      break;
    }
    case 'crista':
      ['#e63946', '#ffbe0b', '#06d6a0', '#3a86ff', '#8338ec'].forEach((c, i) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), mat(c));
        spike.position.set(0, 0.8, 0.22 - i * 0.11);
        spike.rotation.x = -0.25 + i * 0.12;
        g.add(spike);
      });
      break;
    case 'algodao':
      for (let i = 0; i < 7; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(i % 2 ? '#ffafcc' : '#a2d2ff'));
        puff.position.set(Math.cos(i) * 0.2, 0.72 + (i % 3) * 0.09, Math.sin(i) * 0.2);
        g.add(puff);
      }
      break;
    case 'curto':
    default:
      part(0.6, 0.16, 0.56, color, 0, 0.62, 0, g);
      part(0.6, 0.3, 0.1, color, 0, 0.46, -0.24, g);
      break;
  }
}

function buildHat(g, hat, color) {
  if (hat === 'bone') {
    part(0.62, 0.18, 0.58, color, 0, 0.66, 0, g);
    part(0.5, 0.05, 0.3, color, 0, 0.6, 0.38, g);
  } else if (hat === 'gorro') {
    part(0.62, 0.28, 0.58, '#264653', 0, 0.68, 0, g);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat('#ffffff'));
    pom.position.set(0, 0.9, 0);
    g.add(pom);
  } else if (hat === 'coroa') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10, 1, true), mat('#ffc933', { side: THREE.DoubleSide, emissive: '#4a3500' }));
    ring.position.set(0, 0.7, 0);
    g.add(ring);
    for (let i = 0; i < 5; i++) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), mat('#ffc933'));
      const a = (i / 5) * Math.PI * 2;
      tip.position.set(Math.cos(a) * 0.28, 0.86, Math.sin(a) * 0.28);
      g.add(tip);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), mat('#e63946'));
    gem.position.set(0, 0.72, 0.31);
    g.add(gem);
  } else if (hat === 'cartola') {
    part(0.8, 0.04, 0.76, '#111111', 0, 0.62, 0, g);
    part(0.46, 0.5, 0.44, '#111111', 0, 0.88, 0, g);
    part(0.47, 0.08, 0.45, '#9d0208', 0, 0.7, 0, g);
  } else if (hat === 'pirata') {
    part(0.9, 0.22, 0.4, '#1d1d1d', 0, 0.72, 0, g);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat('#ffffff'));
    skull.position.set(0, 0.74, 0.21);
    g.add(skull);
  } else if (hat === 'viking') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#adb5bd', { emissive: '#222222' }));
    dome.position.set(0, 0.6, 0);
    g.add(dome);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), mat('#fff1d0'));
      horn.position.set(0.36 * s, 0.82, 0);
      horn.rotation.z = -0.7 * s;
      g.add(horn);
    }
  } else if (hat === 'mago') {
    part(0.8, 0.04, 0.76, '#3c096c', 0, 0.62, 0, g);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 12), mat('#5a189a'));
    cone.position.set(0, 1.02, 0);
    cone.rotation.z = 0.15;
    g.add(cone);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), mat('#ffe066'));
    star.position.set(0.05, 1.0, 0.2);
    g.add(star);
  } else if (hat === 'astronauta') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.35, roughness: 0.05 }));
    helmet.position.set(0, 0.3, 0);
    g.add(helmet);
    part(0.7, 0.08, 0.66, '#f8f9fa', 0, -0.02, 0, g);
  } else if (hat === 'cowboy') {
    part(0.95, 0.04, 0.85, '#8b5a2b', 0, 0.62, 0, g);
    part(0.5, 0.26, 0.46, '#8b5a2b', 0, 0.76, 0, g);
    part(0.51, 0.06, 0.47, '#3d2412', 0, 0.66, 0, g);
  } else if (hat === 'chef') {
    part(0.6, 0.12, 0.56, '#ffffff', 0, 0.64, 0, g);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat('#ffffff'));
    puff.scale.set(1, 0.8, 1);
    puff.position.set(0, 0.95, 0);
    g.add(puff);
  } else if (hat === 'orelhasGato') {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), mat('#ff70a6'));
      ear.position.set(0.2 * s, 0.74, 0);
      ear.rotation.y = Math.PI / 4;
      g.add(ear);
    }
  } else if (hat === 'helice') {
    part(0.62, 0.16, 0.58, '#ffbe0b', 0, 0.66, 0, g);
    part(0.04, 0.12, 0.04, '#333333', 0, 0.8, 0, g);
    const prop = new THREE.Group();
    prop.position.set(0, 0.9, 0);
    prop.add(part(0.6, 0.03, 0.08, '#e63946', 0, 0, 0, new THREE.Group()));
    prop.add(part(0.08, 0.03, 0.6, '#3a86ff', 0, 0, 0, new THREE.Group()));
    prop.children.forEach((c) => { c.onBeforeRender = () => { prop.rotation.y = performance.now() / 120; }; });
    g.add(prop);
  } else if (hat === 'aureola') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 24), new THREE.MeshBasicMaterial({ color: '#fff3b0' }));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.95, 0);
    g.add(halo);
  }
}

function buildGlasses(g, color = '#222222') {
  for (const s of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 18), mat(color));   // aros redondos
    lens.position.set(0.13 * s, 0.34, 0.28);
    g.add(lens);
    part(0.02, 0.02, 0.26, color, 0.27 * s, 0.36, 0.15, g);                                // hastes
  }
  part(0.07, 0.022, 0.02, color, 0, 0.36, 0.28, g);
}

function buildHelmet(g, color) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(color));
  dome.position.set(0, 0.6, 0);
  g.add(dome);
  part(0.8, 0.04, 0.8, color, 0, 0.6, 0.02, g);
}

/** Animação de andar: amount 0 (parado) .. 1 (a correr). */
export function animateWalk(parts, phase, amount) {
  const a = Math.sin(phase) * 0.7 * amount;
  parts.legL.rotation.x = a;
  parts.legR.rotation.x = -a;
  parts.armL.rotation.x = -a;
  parts.armR.rotation.x = a;
}
