// OVOS/ANIMAIS · modelos .glb (DT-16). Carrega uma vez cada ficheiro declarado
// em CONFIG.animals[*].model, e dá cópias normalizadas: a maior dimensão fica
// com `size` metros, a base em y = 0, centrado, e a frente virada para +Z.
// Se um modelo não carregar, buildAnimal usa a receita feita com primitivas.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from '../config/index.js';

const BASE_URL = './assets/models/';
const cache = new Map();   // file -> { scene, animations } | null (falhou)

/** Ficheiros de modelo usados pelos animais de uma lista de zonas (ou de todas). */
export function modelFiles(zoneIndexes = null) {
  const files = new Set();
  const add = (id) => { const f = CONFIG.animals[id]?.model?.file; if (f) files.add(f); };
  if (zoneIndexes == null) { for (const a of Object.values(CONFIG.animals)) if (a.model?.file) files.add(a.model.file); }
  else for (const i of zoneIndexes) { const z = CONFIG.zones[i]; Object.values(z.animals).flat().forEach(add); add(z.secret); }
  return files;
}

/**
 * Carrega modelos (por omissão, todos os do CONFIG + extra). Nunca rejeita: o que
 * falhar fica de fora (usa-se a receita). Ficheiros já carregados não se repetem.
 */
export function preloadModels(extra = [], files = null) {
  files = new Set([...(files ?? modelFiles()), ...extra].filter((f) => !cache.has(f)));
  const loader = new GLTFLoader();
  return Promise.all([...files].map((file) => new Promise((resolve) => {
    loader.load(BASE_URL + file, (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        // Alguns ficheiros trazem pesos de esqueleto inválidos (NaN) em poucos vértices:
        // estragam as medidas (tamanho NaN → modelo invisível). Esses vértices ficam presos ao 1.º osso.
        const sw = o.geometry?.attributes?.skinWeight;
        if (sw) for (let i = 0; i < sw.count; i++) {
          if ([sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)].some(Number.isNaN)) sw.setXYZW(i, 1, 0, 0, 0);
        }
      });
      cache.set(file, { scene: gltf.scene, animations: gltf.animations });
      resolve();
    }, undefined, (err) => {
      console.warn(`Modelo ${file} não carregou; uso a receita.`, err);
      cache.set(file, null);
      resolve();
    });
  })));
}

export function hasModel(file) { return !!cache.get(file); }

/**
 * Cópia pronta a usar de um modelo.
 * Devolve { root, mixer, actions, setMoving } ou null se não estiver carregado.
 */
export function instantiateModel({ file, size = 1.2, yaw = 0, idle = null, walk = null, horn = false }) {
  const src = cache.get(file);
  if (!src) return null;
  const model = cloneSkinned(src.scene);
  model.rotation.y = yaw;

  // Normalizar tamanho e posição (com o yaw já aplicado)
  const holder = new THREE.Group();
  holder.add(model);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder, true);
  const dims = box.getSize(new THREE.Vector3());
  const s = size / Math.max(dims.x, dims.y, dims.z, 1e-6);
  model.scale.multiplyScalar(s);
  holder.updateMatrixWorld(true);
  box.setFromObject(holder, true);
  const c = box.getCenter(new THREE.Vector3());
  model.position.x -= c.x;
  model.position.z -= c.z;
  model.position.y -= box.min.y;

  // Corno de unicórnio (para o cavalo branco): à frente e em cima
  if (horn) {
    const h = box.max.y - box.min.y;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(size * 0.04, size * 0.22, 10), new THREE.MeshStandardMaterial({ color: '#ffe8a3', emissive: '#6b4f00', roughness: 0.3 }));
    cone.position.set(0, h * 0.93, (box.max.z - c.z) * 0.62);
    cone.rotation.x = 0.6;
    cone.userData.keepMaterial = false;
    holder.add(cone);
  }

  // Animações (se existirem)
  let mixer = null;
  const actions = {};
  if (src.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    // Nome exato primeiro (sem o prefixo "Armature|"), depois "contém" — senão "Idle" apanhava "Idle_HitReact"
    const base = (n) => n.split('|').pop().toLowerCase();
    const find = (part) => part && (src.animations.find((a) => base(a.name) === part.toLowerCase())
      ?? src.animations.find((a) => a.name.toLowerCase().includes(part.toLowerCase())));
    const idleClip = find(idle) ?? src.animations[0];
    const walkClip = find(walk);
    actions.idle = mixer.clipAction(idleClip);
    if (walkClip) actions.walk = mixer.clipAction(walkClip);
    actions.idle.play();
  }
  let moving = false;
  const setMoving = (on) => {
    if (on === moving || !actions.walk) return;
    moving = on;
    const [from, to] = on ? [actions.idle, actions.walk] : [actions.walk, actions.idle];
    to.reset().play();
    from.crossFadeTo(to, 0.25, false);
  };
  return { root: holder, mixer, actions, setMoving, height: box.max.y - box.min.y };
}
