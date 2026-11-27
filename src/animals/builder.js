// OVOS/ANIMAIS · construtor genérico: monta um animal a partir de uma "receita" (DT-10).
// A frente do animal é +Z local; a base fica em y = 0.

import * as THREE from 'three';
import { mat } from '../world/instancing.js';
import { instantiateModel } from './models.js';
import { applyMutation } from './mutations.js';
import { CONFIG } from '../config/index.js';

const HYBRID_CUT = 0.52;   // altura relativa onde a cabeça de um pai encontra o corpo do outro

/**
 * Híbrido: parte de cima do animal `head` + parte de baixo do animal `body`,
 * cortadas com planos de recorte (funciona com modelos e com receitas).
 */
function buildHybrid(recipe) {
  const head = buildAnimal(CONFIG.animals[recipe.hybrid.head] ?? { name: recipe.hybrid.head });
  const body = buildAnimal(CONFIG.animals[recipe.hybrid.body] ?? { name: recipe.hybrid.body });
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  const height = (o) => new THREE.Box3().setFromObject(o, true).max.y;
  // Os pais podem ter tamanhos muito diferentes (à escala): a cabeça acompanha o tamanho do corpo
  const hBody = height(body.group);
  head.group.scale.multiplyScalar(hBody / Math.max(0.01, height(head.group)));
  const hHead = height(head.group);
  const cut = hBody * HYBRID_CUT;
  head.group.position.y = cut - hHead * HYBRID_CUT;
  rig.add(body.group, head.group);

  const keepAbove = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const keepBelow = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const clip = (obj, plane) => obj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.clippingPlanes = [plane];
    o.material.clipShadows = true;
  });
  clip(head.group, keepAbove);
  clip(body.group, keepBelow);

  const wp = new THREE.Vector3(), ws = new THREE.Vector3();
  const updateClip = () => {
    rig.updateWorldMatrix(true, false);
    wp.setFromMatrixPosition(rig.matrixWorld);
    rig.getWorldScale(ws);
    const y = wp.y + cut * ws.y;
    keepAbove.constant = -y;
    keepBelow.constant = y;
  };
  return {
    group, rig, head: head.head ?? head.group, eyes: [...head.eyes, ...body.eyes], float: body.float,
    animated: head.animated || body.animated,
    mixer: (head.mixer || body.mixer) ? { update: (dt) => { head.mixer?.update(dt); body.mixer?.update(dt); } } : null,
    setMoving: (on) => { head.setMoving?.(on); body.setMoving?.(on); },
    updateClip, fromModel: head.fromModel || body.fromModel, height: hBody,
  };
}

const geo = {
  sphere: new THREE.SphereGeometry(0.5, 16, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  capsule: new THREE.CapsuleGeometry(0.5, 0.6, 6, 12),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
};

function shapeMesh(shape, size, color) {
  const m = new THREE.Mesh(geo[shape] ?? geo.sphere, mat(color));
  if (shape === 'capsule') {
    // Cápsula deitada ao longo de Z (altura total da geometria = 1.6).
    m.rotation.x = Math.PI / 2;
    m.scale.set(size[0], size[2] / 1.6, size[1]);
  } else {
    m.scale.set(size[0], size[1], size[2]);
  }
  m.castShadow = true;
  return m;
}

/** Receita de recurso para animais ainda sem receita: cores a partir do nome. */
function fallbackRecipe(name = '?') {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const c1 = `hsl(${hue}, 60%, 60%)`, c2 = `hsl(${(hue + 40) % 360}, 55%, 45%)`;
  return {
    body: { shape: 'sphere', size: [0.55, 0.5, 0.65], color: c1 },
    head: { shape: 'sphere', size: [0.42, 0.4, 0.4], color: c1 },
    ears: { type: h % 2 ? 'round' : 'cat', color: c2 }, snout: { type: 'nose', color: c2 },
    tail: { type: 'thin', color: c2 }, legs: 4, legColor: c2,
  };
}

/**
 * @returns {{ group: THREE.Group, eyes: THREE.Mesh[], float: boolean, body: THREE.Object3D }}
 */
export function buildAnimal(recipe) {
  if (recipe?.hybrid) return buildHybrid(recipe);
  // Modelo .glb, se houver e tiver carregado (ver animals/models.js)
  if (recipe?.model) {
    const m = instantiateModel(recipe.model);
    if (m) {
      const group = new THREE.Group();
      const rig = new THREE.Group();
      group.add(rig);
      rig.add(m.root);
      const head = new THREE.Group();
      head.position.y = m.height;
      rig.add(head);
      const built = { group, rig, eyes: [], float: !!recipe.float, head, mixer: m.mixer, setMoving: m.setMoving, animated: !!m.mixer, fromModel: true, height: m.height };
      if (recipe.look) applyMutation(built, recipe.look);   // aspeto fixo (ex.: Galinha dos Ovos de Ouro)
      return built;
    }
  }
  const r = recipe?.body ? recipe : { ...fallbackRecipe(recipe?.name), name: recipe?.name };
  const group = new THREE.Group();
  const rig = new THREE.Group();       // tudo menos a sombra; é o que salta/roda
  group.add(rig);

  const [bw, bh, bd] = r.body.size;
  const legH = r.legs ? 0.22 : 0;
  const bodyY = legH + bh / 2 + (r.float ? 0.35 : 0);

  const body = shapeMesh(r.body.shape, r.body.size, r.body.color);
  body.position.y = bodyY;
  rig.add(body);

  // Cabeça à frente e em cima do corpo
  const [hw, hh, hd] = r.head.size;
  const head = new THREE.Group();
  head.position.set(0, bodyY + bh * 0.35, bd * 0.42);
  rig.add(head);
  if (hw > 0.05) head.add(shapeMesh(r.head.shape, r.head.size, r.head.color));

  // Olhos (para piscar)
  const eyes = [];
  const eyeColor = r.eyeColor ?? '#1d2433';
  const eyeHost = hw > 0.05 ? head : body;
  const ex = hw > 0.05 ? hw * 0.22 : bw * 0.25;
  const ez = hw > 0.05 ? hd * 0.46 : 0.45;
  const ey = hw > 0.05 ? hh * 0.1 : 0.1;
  for (const s of [-1, 1]) {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat('#ffffff'));
    white.position.set(ex * s, ey, ez);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(eyeColor));
    pupil.position.set(0, 0, 0.045);
    white.add(pupil);
    if (eyeHost === body) {
      // olhos no corpo (peixes): compensar a escala do corpo
      white.scale.set(1 / bw, 1 / bh, 1 / bd);
      white.position.set(ex * s / bw, ey / bh, ez);
    }
    eyeHost.add(white);
    eyes.push(white);
  }

  // Orelhas
  const ears = r.ears?.type ?? 'none';
  if (ears !== 'none' && hw > 0.05) {
    for (const s of [-1, 1]) {
      let e;
      if (ears === 'cat') {
        e = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), mat(r.ears.color));
        e.position.set(hw * 0.3 * s, hh * 0.5, 0);
      } else if (ears === 'round') {
        e = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), mat(r.ears.color));
        e.rotation.x = Math.PI / 2;
        e.position.set(hw * 0.38 * s, hh * 0.42, -0.02);
      } else if (ears === 'long') {
        e = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 4, 8), mat(r.ears.color));
        e.position.set(hw * 0.25 * s, hh * 0.7, -0.02);
      }
      if (e) { e.castShadow = true; head.add(e); }
    }
  }

  // Focinho / bico
  const snout = r.snout?.type ?? 'none';
  if (snout === 'beak') {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), mat(r.snout.color));
    b.rotation.x = Math.PI / 2;
    b.position.set(0, -0.02, hd * 0.55);
    head.add(b);
  } else if (snout === 'nose' && hw > 0.05) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(r.snout.color));
    n.position.set(0, -hh * 0.05, hd * 0.5);
    head.add(n);
  }
  if (r.cheeks && hw > 0.05) {
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(r.cheeks));
      c.position.set(hw * 0.38 * s, -hh * 0.15, hd * 0.25);
      head.add(c);
    }
  }

  // Cauda
  const tail = r.tail?.type ?? 'none';
  if (tail !== 'none') {
    let t;
    if (tail === 'thin') {
      t = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.55, 6), mat(r.tail.color));
      t.position.set(0, bodyY + 0.15, -bd * 0.55);
      t.rotation.x = -0.8;
    } else if (tail === 'fluffy') {
      t = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat(r.tail.color));
      t.position.set(0, bodyY, -bd * 0.5);
    } else if (tail === 'fin') {
      t = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 4), mat(r.tail.color));
      t.position.set(0, bodyY, -bd * 0.58);
      t.rotation.x = Math.PI / 2;
      t.scale.set(0.3, 1, 1.2);
    }
    if (t) { t.castShadow = true; rig.add(t); }
  }

  // Patas
  if (r.legs) {
    const legPositions = r.legs === 2
      ? [[-0.1, 0], [0.1, 0]]
      : [[-bw * 0.3, bd * 0.28], [bw * 0.3, bd * 0.28], [-bw * 0.3, -bd * 0.28], [bw * 0.3, -bd * 0.28]];
    for (const [x, z] of legPositions) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, legH + 0.08, 6), mat(r.legColor ?? r.body.color));
      l.position.set(x, legH / 2, z);
      l.castShadow = true;
      rig.add(l);
    }
  }

  // Asas
  if (r.wings) {
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), mat(r.wings));
      w.scale.set(0.08, bh * 0.6, bd * 0.7);
      w.position.set(bw * 0.5 * s, bodyY, 0);
      w.rotation.z = 0.2 * s;
      rig.add(w);
    }
  }

  // Acessórios
  addAccessory(r, head, rig, hh, bodyY + bh / 2);

  // Sombra "falsa" para animais que flutuam
  return { group, rig, eyes, float: !!r.float, head };
}

function addAccessory(r, head, rig, hh, topY) {
  const color = r.accessoryColor ?? '#e63946';
  switch (r.accessory) {
    case 'bow': {
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), mat(color));
        b.rotation.z = (Math.PI / 2) * s;
        b.position.set(0.07 * s, -hh * 0.5, 0.12);
        head.add(b);
      }
      break;
    }
    case 'cheese': {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 3), mat(color));
      c.position.set(0.2, 0.08, 0.35);
      c.rotation.y = 0.4;
      rig.add(c);
      break;
    }
    case 'crown': {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.12, 6, 1, true), mat(color, { side: THREE.DoubleSide }));
      c.position.set(0, hh * 0.6, 0);
      head.add(c);
      break;
    }
    case 'stars': {
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color }));
        s.position.set(Math.cos(i * 2.1) * 0.35, topY + 0.35, Math.sin(i * 2.1) * 0.35);
        s.userData.orbit = i * 2.1;
        rig.add(s);
      }
      break;
    }
  }
}
