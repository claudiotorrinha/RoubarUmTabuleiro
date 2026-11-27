// MUNDO · decoração das zonas que não mexe na jogabilidade: padrão do chão (textura
// desenhada em canvas a partir da cor da zona) e janelas/quadros nas paredes laterais.

import * as THREE from 'three';
import { mat, box } from './instancing.js';

const TILE_M = 4;   // cada repetição da textura cobre 4 m

function shade(hex, k) {
  const c = new THREE.Color(hex);
  return `#${c.offsetHSL(0, 0, k).getHexString()}`;
}

/** Textura do chão: 'planks' | 'checker' | 'tiles' | 'carpet' | 'carpetGrid' | 'dirt' | 'grass'. */
export function floorTexture(pattern, color, sizeM) {
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, n, n);
  const rnd = mulberry(pattern.length * 97 + n);
  switch (pattern) {
    case 'planks': {            // soalho: tábuas compridas desencontradas
      const rows = 8, h = n / rows;
      for (let r = 0; r < rows; r++) {
        g.fillStyle = shade(color, (rnd() - 0.5) * 0.08);
        g.fillRect(0, r * h, n, h);
        g.fillStyle = shade(color, -0.12);
        g.fillRect(0, r * h, n, 2);
        const off = (r % 2) * n / 2 + rnd() * 40;
        for (const x of [off % n, (off + n / 2) % n]) g.fillRect(x, r * h, 2, h);
      }
      break;
    }
    case 'checker': {           // azulejos aos quadrados (cozinha)
      const k = 4, s = n / k;
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
        g.fillStyle = (i + j) % 2 ? shade(color, 0.1) : shade(color, -0.16);
        g.fillRect(i * s, j * s, s, s);
      }
      break;
    }
    case 'tiles': {             // mosaico claro com juntas
      const k = 4, s = n / k;
      g.fillStyle = shade(color, -0.1);
      for (let i = 0; i <= k; i++) { g.fillRect(i * s - 1, 0, 3, n); g.fillRect(0, i * s - 1, n, 3); }
      break;
    }
    case 'carpet': {            // alcatifa com bolinhas
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        g.fillStyle = shade(color, (i + j) % 2 ? 0.07 : -0.05);
        g.beginPath();
        g.arc(i * 32 + 16, j * 32 + 16, 5, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'carpetGrid': {        // placas de alcatifa (escritório)
      const k = 4, s = n / k;
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
        g.fillStyle = shade(color, (i + j) % 2 ? 0.04 : -0.03);
        g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      }
      break;
    }
    case 'dirt':
    case 'grass': {             // pintinhas de terra / ervas
      for (let i = 0; i < 900; i++) {
        g.fillStyle = shade(color, (rnd() - 0.5) * (pattern === 'grass' ? 0.2 : 0.16));
        const x = rnd() * n, y = rnd() * n;
        if (pattern === 'grass') g.fillRect(x, y, 2, 5);
        else g.fillRect(x, y, 3, 3);
      }
      break;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(sizeM[0] / TILE_M, sizeM[1] / TILE_M);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const ART = ['#ffbe0b', '#3a86ff', '#ff006e', '#8338ec', '#06d6a0', '#fb5607'];

/**
 * Janelas e quadros nas duas paredes laterais de uma zona interior (só decoração:
 * sem colisões, encostados à parede, acima da altura do jogador).
 * x = posição das paredes (±), z0..z1 = troço da zona.
 */
export function wallDecor(group, xWall, z0, z1, wallColor) {
  const rnd = mulberry(Math.round(z0));
  const frameColor = shade(wallColor, -0.35);
  for (const s of [-1, 1]) {
    const x = s * (xWall - 0.33);
    let i = 0;
    for (let z = z0 + 7; z < z1 - 5; z += 9, i++) {
      const d = new THREE.Group();
      d.position.set(x, 0, z);
      d.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;     // virado para o meio da zona
      if (i % 2 === 0) {
        // Janela: moldura, vidro azul-céu, cruzeta e parapeito
        d.add(box(2.2, 1.7, 0.08, frameColor, 0, 1.45, 0));
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.4), new THREE.MeshBasicMaterial({ color: '#bfe6ff' }));
        glass.position.set(0, 2.3, 0.05);
        d.add(glass);
        d.add(box(0.08, 1.4, 0.04, frameColor, 0, 1.6, 0.07));
        d.add(box(1.9, 0.08, 0.04, frameColor, 0, 2.26, 0.07));
        d.add(box(2.4, 0.1, 0.25, frameColor, 0, 1.38, 0.1));
      } else {
        // Quadro com um "desenho" simples (sol/montanha às cores)
        const w = 1.2 + rnd() * 0.6, h = 0.9 + rnd() * 0.4;
        d.add(box(w + 0.16, h + 0.16, 0.06, '#7a4f2a', 0, 1.9 - (h + 0.16) / 2 + 0.4, 0));
        const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(ART[Math.floor(rnd() * ART.length)]));
        art.position.set(0, 2.3, 0.04);
        d.add(art);
        const blob = new THREE.Mesh(new THREE.CircleGeometry(h * 0.22, 16), mat('#fff3b0'));
        blob.position.set(-w * 0.2, 2.3 + h * 0.15, 0.05);
        d.add(blob);
        const hill = new THREE.Mesh(new THREE.CircleGeometry(w * 0.45, 3), mat(shade(ART[Math.floor(rnd() * ART.length)], -0.15)));
        hill.position.set(w * 0.15, 2.3 - h * 0.25, 0.05);
        hill.rotation.z = Math.PI / 2;
        hill.scale.y = 0.5;
        d.add(hill);
      }
      d.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      group.add(d);
    }
    // Rodapé ao longo da parede
    const skirting = box(0.08, 0.25, z1 - z0, shade(wallColor, -0.25), x + s * 0.02, 0, (z0 + z1) / 2);
    skirting.castShadow = false;
    group.add(skirting);
  }
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
