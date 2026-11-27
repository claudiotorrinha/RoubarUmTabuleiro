// MUNDO · placas com texto desenhado em <canvas> (sem texturas externas).

import * as THREE from 'three';

/**
 * Cria uma textura com linhas de texto.
 * lines: [{ text, size?, color?, bold? }]
 */
export function textTexture(lines, { width = 512, height = 256, bg = '#fff7e0', border = '#7a4f2a', radius = 28 } = {}) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    roundRect(g, 6, 6, width - 12, height - 12, radius);
    g.fill();
    if (border) { g.lineWidth = 10; g.strokeStyle = border; g.stroke(); }
  }
  const total = lines.reduce((s, l) => s + (l.size ?? 60) * 1.15, 0);
  let y = height / 2 - total / 2;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  for (const l of lines) {
    const size = l.size ?? 60;
    g.font = `${l.bold === false ? 600 : 900} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    g.fillStyle = l.color ?? '#3a2a14';
    g.fillText(l.text, width / 2, y, width - 30);
    y += size * 1.15;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Placa num poste. Devolve um Group; a placa olha para +Z local. */
export function makeSign(lines, { w = 4, h = 2, post = 2, ...texOpts } = {}) {
  const group = new THREE.Group();
  const tex = textTexture(lines, texOpts);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.15),
    [woodMat, woodMat, woodMat, woodMat, new THREE.MeshLambertMaterial({ map: tex }), new THREE.MeshLambertMaterial({ map: tex })],
  );
  board.position.y = post + h / 2;
  board.castShadow = true;
  group.add(board);
  if (post > 0) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, post, 0.2), woodMat);
    p.position.y = post / 2;
    p.castShadow = true;
    group.add(p);
  }
  group.userData.setLines = (newLines) => {
    const t = textTexture(newLines, texOpts);
    board.material[4].map.dispose();
    board.material[4].map = t;
    board.material[5].map = t;
    board.material[4].needsUpdate = board.material[5].needsUpdate = true;
  };
  return group;
}

const woodMat = new THREE.MeshLambertMaterial({ color: '#8b5a2b' });
