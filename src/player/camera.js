// JOGADOR · câmara em 3.ª pessoa (botão direito roda, roda faz zoom) sem atravessar paredes.

import * as THREE from 'three';
import { CONFIG } from '../config/index.js';
import { clamp } from '../core/rng.js';

const ray = new THREE.Raycaster();
const target = new THREE.Vector3();
const dir = new THREE.Vector3();
const desired = new THREE.Vector3();

export class ThirdPersonCamera {
  override = null;    // função (camera, dt) para vistas especiais (piscina, editor de avatar)

  constructor(camera, colliders) {
    const c = CONFIG.game.camera;
    this.camera = camera;
    this.colliders = colliders;
    this.yaw = Math.PI;
    this.pitch = c.startPitch;
    this.dist = c.startDist;
    this.currentDist = c.startDist;
  }

  update(dt, focus, mouse) {
    if (this.override) { this.override(this.camera, dt); return; }
    const c = CONFIG.game.camera;
    this.yaw -= mouse.dx * c.sensitivity;
    this.pitch = clamp(this.pitch + mouse.dy * c.sensitivity, c.minPitch, c.maxPitch);
    this.dist = clamp(this.dist + mouse.wheel * 1.2, c.minDist, c.maxDist);

    target.copy(focus).setY(focus.y + 1.6);
    dir.set(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch),
    );

    // Encurtar a distância se houver parede entre o jogador e a câmara.
    let d = this.dist;
    ray.set(target, dir);
    ray.far = this.dist;
    const hits = ray.intersectObjects(this.colliders.cameraBlockers, false);
    if (hits.length) d = Math.max(1.2, hits[0].distance - 0.4);
    // Aproximar rápido, afastar devagar (evita "saltos").
    this.currentDist = d < this.currentDist ? d : this.currentDist + (d - this.currentDist) * Math.min(1, dt * 4);

    desired.copy(target).addScaledVector(dir, this.currentDist);
    this.camera.position.copy(desired);
    this.camera.lookAt(target);
  }

  /** Coloca a câmara atrás de uma direção (ângulo de facing do jogador). */
  snapBehind(facing) { this.yaw = facing + Math.PI; }
}
