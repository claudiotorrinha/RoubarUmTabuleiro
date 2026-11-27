// MUNDO · colisões em caixas alinhadas aos eixos (DT-08).
// Cada caixa: { minX, maxX, minZ, maxZ, bottom, top, enabled?: () => bool, tag }

const STEP = 0.35;

export class Colliders {
  boxes = [];
  cameraBlockers = [];   // meshes que a câmara não atravessa

  add(box) {
    const b = { bottom: 0, top: 3, ...box };
    this.boxes.push(b);
    return b;
  }

  /** Caixa a partir do centro (x,z), largura w (X), profundidade d (Z) e altura. */
  addCentered(x, z, w, d, top = 3, extra = {}) {
    return this.add({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top, ...extra });
  }

  remove(box) {
    const i = this.boxes.indexOf(box);
    if (i >= 0) this.boxes.splice(i, 1);
  }

  #active(b) { return !b.enabled || b.enabled(); }

  /** Altura do chão por baixo de um círculo (para aterrar em cima de caixas). */
  groundHeight(x, z, r, y) {
    let g = 0;
    for (const b of this.boxes) {
      if (!this.#active(b) || b.noStand) continue;
      if (b.top > y + STEP) continue;
      if (x + r * 0.6 < b.minX || x - r * 0.6 > b.maxX || z + r * 0.6 < b.minZ || z - r * 0.6 > b.maxZ) continue;
      if (b.top > g) g = b.top;
    }
    return g;
  }

  /** Empurra um círculo (pos.x, pos.z, raio r, altura h) para fora das caixas. Devolve true se colidiu. */
  resolve(pos, r, h = 1.7) {
    let hit = false;
    for (const b of this.boxes) {
      if (!this.#active(b)) continue;
      if (pos.y >= b.top - STEP || pos.y + h <= b.bottom) continue;
      const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      let dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        pos.x += (dx / d) * (r - d);
        pos.z += (dz / d) * (r - d);
      } else {
        // Centro dentro da caixa: sair pelo lado mais próximo.
        const pen = [
          [pos.x - b.minX + r, -1, 0], [b.maxX - pos.x + r, 1, 0],
          [pos.z - b.minZ + r, 0, -1], [b.maxZ - pos.z + r, 0, 1],
        ].sort((a, c) => a[0] - c[0])[0];
        pos.x += pen[1] * pen[0];
        pos.z += pen[2] * pen[0];
      }
    }
    return hit;
  }
}
