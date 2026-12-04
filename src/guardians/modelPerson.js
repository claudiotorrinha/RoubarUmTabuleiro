// GUARDIÕES · familiar feito a partir de um modelo .glb (pack CUTES, ver DT-25).
// Tem a mesma "interface" que o boneco de blocos (buildPerson): { group, body, parts },
// para as mecânicas das zonas continuarem a mexer em parts.armR.rotation.x, etc.
//
// - parts.armL/armR/legL/legR/head são grupos invisíveis (pivôs) no corpo; a cada
//   fotograma, depois da animação do modelo, as mãos/pés/cabeça do esqueleto são
//   rodados à volta desses pivôs (estes bonecos têm mãos e pés a flutuar, sem braços).
// - Cores: todos os modelos usam a mesma textura-paleta (8×4 células); trocar uma cor
//   é mudar as coordenadas UV dos vértices de uma célula para outra.
// - Acessórios (óculos, barba, capacete, avental) presos ao osso da cabeça/corpo.

import * as THREE from 'three';
import { instantiateModel } from '../animals/models.js';
import { mat } from '../world/instancing.js';

const COLS = 8, ROWS = 4;
const HEIGHT = 2.05;                // altura no "espaço do corpo" (o boneco de blocos mede ~2,05)
const ARM_LEN = 0.68, LEG_LEN = 0.72;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();

/**
 * Muda a cor de partes do modelo trocando a célula da paleta.
 * rule: { from:[col,row], to:[col,row], bone?, top?, mesh? } — mesh: só nessa malha (ex.: os olhos são outra malha).
 */
function recolor(root, rules) {
  if (!rules?.length) return;
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.geometry = o.geometry.clone();
    const g = o.geometry, uv = g.attributes.uv, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, nrm = g.attributes.normal;
    const bones = o.skeleton.bones.map((b) => b.name);
    const nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), n = new THREE.Vector3();
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      const col = Math.min(COLS - 1, Math.floor(u * COLS)), row = Math.min(ROWS - 1, Math.floor(v * ROWS));
      for (const r of rules) {
        if (r.from[0] !== col || r.from[1] !== row) continue;
        if (r.mesh && o.name !== r.mesh) continue;
        if (r.bone || r.top) {
          let best = 0;
          for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, best)) best = k;
          const bone = bones[si.getComponent(i, best)];
          if (r.bone && bone !== r.bone) continue;
          if (r.top && (bone !== 'Head' || n.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize().y < 0.7)) continue;   // "para cima" no mundo
        }
        uv.setXY(i, u + (r.to[0] - col) / COLS, v + (r.to[1] - row) / ROWS);
        break;
      }
    }
    uv.needsUpdate = true;
  });
}

/** Caixa (no espaço do corpo) dos vértices presos sobretudo a um osso. */
function boneBox(root, body, boneName) {
  const box = new THREE.Box3();
  const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const idx = o.skeleton.bones.findIndex((b) => b.name === boneName);
    const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
    for (let i = 0; i < si.count; i++) {
      let best = 0;
      for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, best)) best = k;
      if (si.getComponent(i, best) !== idx) continue;
      o.getVertexPosition(i, _v);
      _v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      box.expandByPoint(_v);
    }
  });
  return box;
}

/** Grupo preso a um osso mas com os eixos e a escala do corpo (para pôr acessórios). */
function holderOn(bone, body, at) {
  const h = new THREE.Group();
  bone.add(h);
  const boneWorld = bone.matrixWorld, bodyWorld = body.matrixWorld;
  // posição: o ponto `at` (espaço do corpo) no espaço do osso
  h.position.copy(at).applyMatrix4(bodyWorld).applyMatrix4(new THREE.Matrix4().copy(boneWorld).invert());
  const bq = new THREE.Quaternion(), bs = new THREE.Vector3(), cq = new THREE.Quaternion(), cs = new THREE.Vector3();
  boneWorld.decompose(new THREE.Vector3(), bq, bs);
  bodyWorld.decompose(new THREE.Vector3(), cq, cs);
  h.quaternion.copy(bq).invert().multiply(cq);
  h.scale.set(cs.x / bs.x, cs.y / bs.y, cs.z / bs.z);
  return h;
}

function box(w, h, d, color, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/**
 * look.model: { file, recolor?, glasses?, beard?, helmet?, apron?, height? }
 * Devolve null se o modelo não estiver carregado (usa-se o boneco de blocos).
 */
export function buildModelPerson(look, scale = 1) {
  const cfg = look.model;
  const inst = instantiateModel({ file: cfg.file, size: 1, idle: 'Idle', walk: 'Walk' });
  if (!inst) return null;
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(scale);
  group.add(body);
  const root = inst.root;
  root.scale.setScalar((cfg.height ?? HEIGHT) / inst.height);
  body.add(root);
  group.updateMatrixWorld(true);
  recolor(root, cfg.recolor);

  const bones = {};
  root.traverse((o) => { if (o.isBone) bones[o.name.replace(/[.\s]/g, '')] = o; });   // o GLTFLoader tira os pontos (Hand.L → HandL)

  // Pivôs (no espaço do corpo) a partir da pose inicial
  const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
  const local = (b) => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const parts = {};
  const limbs = [];
  const hands = [bones.HandL, bones.HandR].sort((a, b) => local(a).x - local(b).x);   // L = x negativo (como o boneco de blocos)
  const feet = [bones.FootL, bones.FootR].sort((a, b) => local(a).x - local(b).x);
  [['armL', hands[0], ARM_LEN], ['armR', hands[1], ARM_LEN], ['legL', feet[0], LEG_LEN], ['legR', feet[1], LEG_LEN]].forEach(([name, bone, len]) => {
    const p = local(bone);
    const pivot = new THREE.Group();
    pivot.position.set(p.x, p.y + len, p.z);
    body.add(pivot);
    parts[name] = pivot;
    limbs.push({ pivot, bone });
  });
  const head = new THREE.Group();
  head.position.copy(local(bones.Head));
  body.add(head);
  parts.head = head;

  // Acessórios
  const hb = boneBox(root, body, 'Head');
  const hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
  const hh = holderOn(bones.Head, body, hc);
  const front = hs.z / 2;
  if (cfg.glasses) {
    const c = cfg.glasses === true ? '#1d2433' : cfg.glasses;
    for (const s of [-1, 1]) {
      const fr = box(hs.x * 0.3, hs.y * 0.2, 0.03, c, s * hs.x * 0.2, hs.y * (cfg.eyeY ?? 0.02), front + 0.02, hh);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(hs.x * 0.22, hs.y * 0.13, 0.02), new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.35 }));
      lens.position.set(0, 0, 0.012);
      fr.add(lens);
    }
    box(hs.x * 0.12, 0.04, 0.03, c, 0, hs.y * (cfg.eyeY ?? 0.02), front + 0.02, hh);
  }
  if (cfg.beard) {
    box(hs.x * 0.8, hs.y * 0.17, 0.05, cfg.beard, 0, -hs.y * 0.38, front + 0.02, hh);
    for (const sx of [-1, 1]) box(hs.x * 0.08, hs.y * 0.3, 0.05, cfg.beard, sx * hs.x * 0.36, -hs.y * 0.22, front + 0.02, hh);   // patilhas
  }
  if (cfg.helmet) {
    box(hs.x * 1.08, hs.y * 0.22, hs.z * 1.08, cfg.helmet, 0, hs.y * 0.5, 0, hh);
    box(hs.x * 1.2, hs.y * 0.04, hs.z * 1.25, cfg.helmet, 0, hs.y * 0.4, 0.04, hh);
  }
  if (cfg.apron) {
    const bb = boneBox(root, body, 'Body');
    const bc = bb.getCenter(new THREE.Vector3()), bsz = bb.getSize(new THREE.Vector3());
    const bh = holderOn(bones.Body, body, bc);
    box(bsz.x * 0.75, bsz.y * 0.85, 0.03, cfg.apron, 0, -bsz.y * 0.05, bsz.z / 2 + 0.02, bh);
  }

  // Andar/correr/parado (animações do modelo)
  const { mixer, actions } = inst;
  let gait = 'idle';
  const setGait = (speed) => {
    if (!mixer) return;
    const want = speed < 0.3 ? 'idle' : 'walk';
    if (want !== gait) inst.setMoving(want === 'walk');
    gait = want;
    if (actions.walk) actions.walk.timeScale = Math.max(0.6, Math.min(2.2, speed / 2.6));
  };

  // Depois da animação: rodar mãos/pés à volta dos pivôs e a cabeça
  const bodyQ = new THREE.Quaternion();
  // Pose de repouso dos ossos mexidos à mão: repõe-se antes da animação, para as
  // rotações extra não se acumularem em ossos que a animação não toca.
  const touched = [...limbs.map((l) => l.bone), bones.Head].map((b) => ({ b, p: b.position.clone(), q: b.quaternion.clone() }));
  const update = (dt) => {
    for (const t of touched) { t.b.position.copy(t.p); t.b.quaternion.copy(t.q); }
    mixer?.update(dt);
    group.updateMatrixWorld(true);
    const bodyInv = new THREE.Matrix4().copy(body.matrixWorld).invert();
    body.getWorldQuaternion(bodyQ);
    for (const { pivot, bone } of limbs) {
      const r = pivot.rotation;
      if (!r.x && !r.y && !r.z) continue;
      // posição animada (espaço do corpo) → rodada à volta do pivô → volta ao espaço do pai do osso
      bone.getWorldPosition(_v).applyMatrix4(bodyInv).sub(pivot.position).applyEuler(r).add(pivot.position);
      _v.applyMatrix4(body.matrixWorld);
      bone.parent.worldToLocal(_v);
      bone.position.copy(_v);
      // e a mão/pé roda com o "braço"
      bone.parent.getWorldQuaternion(_q2);
      _q.setFromEuler(r);
      bone.getWorldQuaternion(_q3);
      const w = bodyQ.clone().multiply(_q).multiply(bodyQ.clone().invert()).multiply(_q3);
      bone.quaternion.copy(_q2.invert().multiply(w));
    }
    const hr = head.rotation;
    if (hr.x || hr.y || hr.z) {
      const hbone = bones.Head;
      hbone.parent.getWorldQuaternion(_q2);
      hbone.getWorldQuaternion(_q);
      const w = bodyQ.clone().multiply(new THREE.Quaternion().setFromEuler(hr)).multiply(bodyQ.clone().invert()).multiply(_q);
      hbone.quaternion.copy(_q2.invert().multiply(w));
    }
  };

  return { group, body, parts, isModel: true, setGait, update };
}
