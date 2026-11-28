// UI · miniaturas 3D dos animais (caderneta, fusão). Cada animal é desenhado uma
// vez para uma textura pequena com o renderer do jogo e guardado como imagem.
// Os animais por descobrir aparecem em silhueta preta.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { buildAnimal } from '../animals/builder.js';
import { applyMutation } from '../animals/mutations.js';
import { buildEggMesh } from '../eggs/eggs.js';

const SIZE = 160;
const cache = new Map();
const rigs = new Map();   // um "estúdio" por tamanho de imagem (160 px nas miniaturas, maior no destaque)

function setup(SIZE) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a9bb0', 1.4));
  const sun = new THREE.DirectionalLight('#ffffff', 1.4);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const silhouette = new THREE.MeshBasicMaterial({ color: '#2b2f3a' });
  const rig = { scene, camera, target, canvas, silhouette, size: SIZE, pixels: new Uint8Array(SIZE * SIZE * 4) };
  rigs.set(SIZE, rig);
  return rig;
}

/** Esquece as miniaturas (quando chegam modelos novos). */
export function clearThumbs() { cache.clear(); }

/** Devolve um dataURL com a miniatura do animal. */
export function animalThumb(renderer, id, { mutation = null, silhouette = false } = {}) {
  const key = `${id}|${mutation ?? ''}|${silhouette ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const built = buildAnimal(CONFIG.animals[id] ?? { name: id });
  if (mutation) applyMutation(built, mutation);
  built.group.rotation.y = -0.6;
  return objectThumb(renderer, key, built.group, { silhouette, before: () => built.updateClip?.() });
}

/**
 * Volta 360° do animal: `frames` imagens com o animal a rodar (enquadramento fixo).
 * Usa-se como flipbook no destaque de "animal novo". Fica em cache.
 */
export function animalTurntable(renderer, id, { mutation = null, frames = 16, size = 320 } = {}) {
  const key = `turn|${id}|${mutation ?? ''}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const built = buildAnimal(CONFIG.animals[id] ?? { name: id });
  if (mutation) applyMutation(built, mutation);
  // enquadramento pela esfera envolvente (igual em todos os ângulos)
  built.group.updateMatrixWorld(true);
  const sphere = new THREE.Box3().setFromObject(built.group, true).getBoundingSphere(new THREE.Sphere());
  const frame = { c: sphere.center.clone(), dist: sphere.radius / Math.sin(THREE.MathUtils.degToRad(15)) * 0.8 };
  // A 1.ª imagem já; as outras uma por fotograma (gerar todas de uma vez engasgava o jogo ~0,25 s).
  // A lista vai crescendo e quem a mostra usa as que já existem.
  const list = [];
  const renderFrame = (i) => {
    built.group.rotation.y = (i / frames) * Math.PI * 2;
    list.push(objectThumb(renderer, `${key}|${i}`, built.group, { frame, size, before: () => built.updateClip?.() }));
  };
  renderFrame(0);
  let i = 1;
  const step = () => { if (i < frames) { renderFrame(i++); requestAnimationFrame(step); } };
  requestAnimationFrame(step);
  cache.set(key, list);
  return list;
}

/** Miniatura de um ovo (com o padrão da zona e o brilho da raridade). */
export function eggThumb(renderer, zone, rarity) {
  const key = `egg|${zone}|${rarity}`;
  if (cache.has(key)) return cache.get(key);
  const egg = buildEggMesh({ zone, rarity, size: 'M' });
  egg.rotation.set(0.15, -0.5, 0);
  return objectThumb(renderer, key, egg);
}

/** Miniatura de um bocadinho de vedação com um "+" (comprar lugar no cercado). */
export function penThumb(renderer) {
  const key = 'pen';
  if (cache.has(key)) return cache.get(key);
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: '#8b5a2b' });
  for (const x of [-1, 0, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1, 0.18), wood); p.position.set(x, 0.5, 0); g.add(p); }
  for (const y of [0.35, 0.75]) { const r = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.1), wood); r.position.set(0, y, 0); g.add(r); }
  const straw = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 1.2), new THREE.MeshLambertMaterial({ color: '#e9c46a' }));
  straw.position.set(0, 0, 0.5);
  g.add(straw);
  const green = new THREE.MeshLambertMaterial({ color: '#06d6a0', emissive: '#03543f' });
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.25), green), v = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 0.25), green);
  for (const m of [h, v]) { m.position.set(0.7, 1.45, 0.4); g.add(m); }
  g.rotation.y = -0.4;
  return objectThumb(renderer, key, g);
}

/** Desenha um objeto 3D para uma imagem (com fundo transparente) e guarda-a em cache. */
function objectThumb(renderer, key, object, { silhouette = false, before = null, frame = null, size = SIZE } = {}) {
  const rig = rigs.get(size) ?? setup(size);
  const { scene, camera, target, canvas, pixels } = rig;
  const SIZE = size;
  scene.add(object);
  object.updateMatrixWorld(true);
  before?.();
  // Enquadramento: pela caixa do objeto, ou fixo (para uma volta 360° não "abanar")
  let c, dist;
  if (frame) ({ c, dist } = frame);
  else {
    const box = new THREE.Box3().setFromObject(object, true);
    c = box.getCenter(new THREE.Vector3());
    const r = box.getSize(new THREE.Vector3()).length() / 2;
    dist = r / Math.sin(THREE.MathUtils.degToRad(15)) * 0.95;
  }
  camera.position.set(c.x + dist * 0.35, c.y + dist * 0.35, c.z + dist * 0.87);
  camera.lookAt(c);
  scene.overrideMaterial = silhouette ? rig.silhouette : null;

  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearAlpha();
  const prevColor = renderer.getClearColor(new THREE.Color());
  renderer.setRenderTarget(target);
  renderer.setClearColor('#000000', 0);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevColor, prevClear);
  scene.remove(object);

  // Copiar para um canvas (as linhas vêm de baixo para cima)
  const g = canvas.getContext('2d');
  const img = g.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    img.data.set(pixels.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4);
  }
  g.putImageData(img, 0, 0);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}
