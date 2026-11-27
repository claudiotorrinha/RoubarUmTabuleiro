// MUNDO · renderer, cena, câmara e a única luz direcional com sombras (DT-09).

import * as THREE from 'three';

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;   // híbridos (cabeça de um animal + corpo de outro)
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const sky = new THREE.Color('#8fd3ff');
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 90, 260);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);

  // Luz ambiente sem sombras + uma direcional com sombras que segue o jogador.
  const hemi = new THREE.HemisphereLight('#ffffff', '#6a8f4e', 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff4dd', 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = 45;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 160 });
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  const offset = new THREE.Vector3(30, 60, 20);
  function followSun(pos) {
    sun.position.copy(pos).add(offset);
    sun.target.position.copy(pos);
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Anoitecer (Mato do Tio): k = 0 (dia) .. 1 (anoitecer)
  const daySky = sky.clone(), duskSky = new THREE.Color('#3b2f5c');
  const dayHemi = hemi.intensity, daySun = sun.intensity;
  let dusk = 0;
  function setDusk(k) {
    if (Math.abs(k - dusk) < 0.002) return;
    dusk = k;
    sky.copy(daySky).lerp(duskSky, k);
    scene.fog.color.copy(sky);
    hemi.intensity = dayHemi * (1 - 0.55 * k);
    sun.intensity = daySun * (1 - 0.6 * k);
    sun.color.set('#fff4dd').lerp(new THREE.Color('#ff9e6d'), k);
  }

  /**
   * Qualidade automática: se o computador não aguenta, baixa um degrau.
   * 0 = tudo; 1 = resolução 1x; 2 = sombras mais simples e pequenas; 3 = sem sombras.
   */
  let quality = 0;
  function lowerQuality() {
    if (quality >= 3) return false;
    quality++;
    if (quality === 1) { renderer.setPixelRatio(1); resize(); }
    if (quality === 2) {
      renderer.shadowMap.type = THREE.PCFShadowMap;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose(); sun.shadow.map = null;
    }
    if (quality === 3) { renderer.shadowMap.enabled = false; sun.castShadow = false; }
    scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
    return true;
  }

  return { renderer, scene, camera, sun, hemi, followSun, sky, setDusk, lowerQuality, get quality() { return quality; } };
}
