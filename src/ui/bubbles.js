// UI · etiquetas e balões de fala presos a posições 3D (projetadas para o ecrã).

import * as THREE from 'three';
import { uiRoot } from './dom.js';

const v = new THREE.Vector3();

export class Labels {
  #items = new Map();   // id -> { el, pos, text, cls }

  constructor(camera, maxDistance = 60) {
    this.camera = camera;
    this.maxDistance = maxDistance;
    this.layer = document.createElement('div');
    this.layer.className = 'labels-layer';
    uiRoot().appendChild(this.layer);
  }

  set(id, pos, text, cls = 'label3d') {
    let it = this.#items.get(id);
    if (!it) {
      const el = document.createElement('div');
      this.layer.appendChild(el);
      it = { el, pos: new THREE.Vector3(), text: null, cls: null };
      this.#items.set(id, it);
    }
    it.pos.copy(pos);
    if (it.text !== text) { it.el.textContent = text; it.text = text; }
    if (it.cls !== cls) { it.el.className = cls; it.cls = cls; }
  }

  remove(id) {
    const it = this.#items.get(id);
    if (!it) return;
    it.el.remove();
    this.#items.delete(id);
  }

  clear() { for (const id of [...this.#items.keys()]) this.remove(id); }

  update() {
    const w = window.innerWidth, h = window.innerHeight;
    for (const it of this.#items.values()) {
      const dist = it.pos.distanceTo(this.camera.position);
      v.copy(it.pos).project(this.camera);
      const visible = v.z < 1 && dist < this.maxDistance && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
      it.el.style.display = visible ? '' : 'none';
      if (!visible) continue;
      it.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
      it.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
    }
  }
}
