// JOGADOR · coisas com que se interage com a tecla E (ninhos, caixas, piscina, placa…).
// Cada interação: { id, pos: Vector3 | () => Vector3, radius, label: () => string|null, action: () => void, priority? }

const tmpPos = { x: 0, z: 0 };

export class Interactions {
  #items = new Map();
  current = null;

  add(item) { this.#items.set(item.id, { radius: 2, priority: 0, ...item }); }
  remove(id) { this.#items.delete(id); }
  clear(prefix) {
    for (const id of [...this.#items.keys()]) if (!prefix || id.startsWith(prefix)) this.#items.delete(id);
  }

  /** Escolhe a interação disponível mais próxima do jogador. */
  update(playerPos) {
    let best = null, bestScore = Infinity;
    for (const it of this.#items.values()) {
      const p = typeof it.pos === 'function' ? it.pos() : it.pos;
      if (!p) continue;
      // Coisas em altura (ex.: ninho no cimo de um andaime) só se apanham lá em cima.
      if (Math.abs((playerPos.y ?? 0) - (p.y ?? 0)) > 1.6) continue;
      tmpPos.x = p.x - playerPos.x;
      tmpPos.z = p.z - playerPos.z;
      const d = Math.hypot(tmpPos.x, tmpPos.z);
      if (d > it.radius) continue;
      const label = it.label();
      if (!label) continue;
      const score = d - it.priority * 10;
      if (score < bestScore) { bestScore = score; best = { item: it, label }; }
    }
    this.current = best;
    return best;
  }

  trigger() {
    if (!this.current) return false;
    this.current.item.action();
    return true;
  }
}
