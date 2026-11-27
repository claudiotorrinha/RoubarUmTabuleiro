// MUNDO · ajudas para InstancedMesh (elementos repetidos: relva, postes, etc.).

import * as THREE from 'three';

const dummy = new THREE.Object3D();

/**
 * Cria um InstancedMesh com `count` instâncias. `place(i, dummy)` define
 * posição/rotação/escala de cada uma; pode devolver uma cor (opcional).
 */
export function instanced(geometry, material, count, place, { shadows = true } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const colors = [];
  for (let i = 0; i < count; i++) {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    colors[i] = place(i, dummy);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  // A cor por instância multiplica a do material: as instâncias sem cor ficam a branco (= cor do material).
  if (colors.some(Boolean)) {
    const white = new THREE.Color(1, 1, 1);
    colors.forEach((c, i) => mesh.setColorAt(i, c ? new THREE.Color(c) : white));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  return mesh;
}

/** Cache de materiais Lambert por cor, para não repetir materiais iguais. */
const matCache = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return matCache.get(key);
}

/** Mesh de caixa com sombras, posicionada pela base (y = chão). */
export function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
